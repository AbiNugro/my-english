import { db, save } from './storage';
import { status, percent, day, totals, streaks } from './progress';
import { categories, statuses } from './validation';
import { wordButton, score, findWord } from './vocabulary';
import { btn, icon, card, table, badge, empty, esc, date, duration, select, bar } from './ui';
import { t, locale } from './language';
import { goals } from './layout';
let period = 7;
export function changePeriod(n) {
    period = Number(n);
}
const quizzes = () => db.events.filter((e) => e.rows);
const count = (s) => db.words.filter((w) => status(w) === s).length;
const average = () => {
    const list = quizzes();
    return list.length
        ? Math.round(list.reduce((a, e) => a + (100 * e.correct) / e.rows.length, 0) / list.length)
        : 0;
};
function overview() {
    return (
        '<div class="stats">' +
        [
            ['Total Vocabulary', db.words.length, 'BookOpen', 'blue'],
            ['Mastered Words', count('Mastered'), 'CircleCheck', 'green'],
            ['Words to Review', count('Needs Review'), 'Clock3', 'orange'],
            ['Quiz Accuracy', average() + '%', 'Target', 'violet'],
        ]
            .map(
                ([l, n, i, c]) =>
                    `<div class="card stat"><span class="tile ${c}">${icon(i, 24)}</span><div><p>${t(l)}</p><strong>${n}</strong></div></div>`,
            )
            .join('') +
        '</div>'
    );
}
function dailyWord() {
    let w = findWord(db.daily.id);
    if (!w || db.daily.date !== new Date().toDateString()) {
        const pool = db.words.filter(
            (x) => status(x) !== 'Mastered' && (!x.learned || status(x) === 'Needs Review'),
        );
        w = pool[Math.floor(Math.random() * pool.length)];
        db.daily = { id: w?.id, date: new Date().toDateString() };
        save();
    }
    return card(
        '',
        `<h2 class="flex items-center gap-2">${icon('Bookmark', 21)}${t('Word of the Day')}</h2>${
            w
                ? `
 <div class="flex flex-wrap items-center gap-3 mt-5"><h3>${esc(w.word)}</h3>${badge(w.type)}</div>
 <div class="text-lg font-medium">${esc(w.meaning)}</div>
 ${w.past || w.part ? `<p class="my-3">${esc([w.word, w.past, w.part].filter(Boolean).join(' · '))}</p>` : ''}
 ${w.example ? `<i class="mt-2">“${esc(w.example)}”</i>` : ''}
 <div class="mt-auto pt-5">${btn('learn:' + w.id, w.learned ? 'Learned' : 'Mark as Learned', 'Check', 'primary', w.learned ? 'disabled' : '')}</div>`
                : empty('Add a new word to study')
        }`,
        '',
        'daily',
    );
}
function series() {
    return Array.from({ length: period }, (_, i) => {
        const d = day(i - period + 1);
        const events = db.events.filter((e) => day(0, e.time) === d);
        const stats = totals(events);
        return {
            d,
            words: events.filter((e) => e.review).length,
            questions: stats.count,
            accuracy: percent(stats.correct, stats.count),
            growth: db.words.filter((w) => day(0, w.created) <= d).length,
        };
    });
}
function chart(title, keys, labels, control = false) {
    const data = series();
    const max =
        keys[0] === 'accuracy'
            ? 100
            : Math.max(5, Math.ceil(Math.max(...data.flatMap((d) => keys.map((k) => d[k]))) / 5) * 5);
    const legend = labels.map((l, i) => `<span><b class="series${i}"></b>${t(l)}</span>`).join('');
    return card(
        title,
        `<div class="legend">${legend}</div>
 <p class="sr-only">${data[0].d} – ${data.at(-1).d}. ${keys.map((k, j) => t(labels[j]) + ' ' + (control ? data.reduce((sum, x) => sum + x[k], 0) : data[0][k] + ' → ' + data.at(-1)[k])).join(', ')}</p><div class="plot">
 ${Array.from({ length: 6 }, (_, i) => `<div aria-hidden="true" class="gridline" style="bottom:${i * 20}%"><span>${(max * i) / 5}</span></div>`).join('')}
 ${data
     .map(({ d, ...values }, i) => {
         const label = new Date(d + 'T12:00').toLocaleDateString(
             locale(),
             period === 7 ? { weekday: 'short' } : { day: 'numeric' },
         );
         const desc = keys.map((k, j) => t(labels[j]) + ' ' + values[k]).join(', ');
         return `<div class="column" tabindex="0" role="img" aria-label="${d} · ${desc}" data-tip="${desc}">${keys.map((k, j) => `<b class="series${j}" style="height:${(100 * values[k]) / max}%"></b>`).join('')}<span>${period === 7 || i % 5 === 0 ? label : ''}</span></div>`;
     })
     .join('')}</div>`,
        control
            ? select(
                  'period',
                  '',
                  [7, 30].map((n) => n + ' days'),
                  period + ' days',
                  '',
                  'aria-label="' + t('Period') + '"',
              )
            : '',
        'chart',
    );
}
const activity = () =>
    chart('Learning Activity', ['questions', 'words'], ['Quiz questions', 'Words reviewed'], true);
function history(short) {
    const list = quizzes().slice(0, short ? 3 : undefined);
    const rows = list.map((e) => {
        const n = e.rows.length;
        return short
            ? `<button class="resultrow" data-action="history:${db.events.indexOf(e)}"><span class="tile blue">${icon(e.type === 'Multiple Choice' ? 'ListChecks' : 'Pencil')}</span><span class="grow text-left">${t(e.type)}<small>${date(e.time)}</small></span><b>${e.correct}/${n}</b>${icon('ChevronRight', 16)}</button>`
            : [
                  date(e.time),
                  t(e.type) + ' · ' + t(e.direction),
                  n,
                  e.correct + '/' + n,
                  percent(e.correct, n) + '%',
                  duration(e.seconds),
                  btn('history:' + db.events.indexOf(e), 'View Details', '', 'plain'),
              ];
    });
    return card(
        short ? 'Recent Quizzes' : 'Quiz History',
        list.length
            ? short
                ? rows.join('')
                : table(['Date', 'Mode', 'Questions', 'Score', 'Accuracy', 'Duration', 'Details'], rows)
            : empty('Take your first quiz', btn('Quiz', 'Start Quiz')),
        short ? btn('Progress', 'View all', 'ArrowRight', 'link') : '',
    );
}
export function dashboard() {
    const list = db.words.slice(0, 4);
    return `<div class="between welcome"><div><h1>${t('Welcome back')}, ${esc(db.prefs.name.split(' ')[0])}!</h1><p>${t('Ready to improve your English today?')}</p></div>
 <div class="actions">${btn('add', 'Add Vocabulary', 'Plus', 'primary')}${btn('Quiz', 'Start Quiz', 'Play')}${btn('mistakes', 'Review Mistakes', 'RotateCcw')}</div></div>
 ${overview()}<div class="split">${activity()}${dailyWord()}</div>
 <div class="split">${card(
     'Recent Vocabulary',
     list.length
         ? table(
               ['English Word', 'Meaning', 'Type', 'Status'],
               list.map((w) => [wordButton(w), esc(w.meaning), t(w.type), badge(status(w))]),
           )
         : empty('Add your first word'),
     btn('Vocabulary', 'View all', 'ArrowRight', 'link'),
 )}${history(true)}</div>
 <div class="mobile">${goals()}</div>`;
}
export function progress() {
    const [current, longest] = streaks(db.events);
    const stats = totals(db.events);
    const bad = db.words.filter((w) => w.wrong).sort((a, b) => b.wrong - a.wrong);
    const distribution = (title, labels, fn) =>
        card(
            title,
            labels
                .map(
                    (l) =>
                        `<div class="between mt-3">${t(l)}<b>${fn(l)}</b></div>${bar(fn(l), db.words.length, l)}`,
                )
                .join(''),
        );
    const answered = quizzes().reduce((sum, e) => sum + e.rows.filter((q) => q.answer).length, 0);
    return `<h1>${t('Progress')}</h1>${overview()}
 ${card(
     '',
     `<div class="grid grid-cols-2 md:grid-cols-3 gap-5">${[
         ['Learning', count('Learning')],
         ['Completed quizzes', quizzes().length],
         ['Questions answered', answered],
         ['Study time', duration(stats.seconds)],
         ['Current streak', current],
         ['Longest streak', longest],
     ]
         .map(([l, n]) => `<div><p>${t(l)}</p><b class="text-xl">${n}</b></div>`)
         .join(
             '',
         )}</div><p class="mt-5">${t('Mastered reflects five consecutive correct answers and at least 80% accuracy. It does not guarantee language proficiency.')}</p>`,
 )}
 ${activity()}<div class="pair">${chart('Quiz Accuracy', ['accuracy'], ['Accuracy (%)'])}${chart('Vocabulary growth', ['growth'], ['Total Vocabulary'])}
 ${distribution('Word Type', categories, (l) => db.words.filter((w) => w.type === l).length)}${distribution('Mastery', statuses, count)}</div>
 ${card(
     'Frequently Incorrect',
     bad.length
         ? table(
               ['English Word', 'Incorrect', 'Accuracy'],
               bad.map((w) => [wordButton(w), w.wrong, score(w)]),
           )
         : empty('No mistakes yet', btn('Quiz', 'Start Quiz')),
     bad.length ? btn('practice', 'Practice Again', 'RotateCcw') : '',
 )}
 ${history(false)}`;
}
