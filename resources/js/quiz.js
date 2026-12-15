import { db, save } from './storage';
import { directions, types, eligible, question, accepts, shuffle } from './quizEngine';
import { categories, levels, statuses, normalize } from './validation';
import { practice, percent } from './progress';
import {
    card,
    btn,
    submit,
    select,
    input,
    check,
    tabs,
    bar,
    esc,
    errorBox,
    error,
    table,
    duration,
    toast,
} from './ui';
import { t } from './language';
export let session = null,
    result = null;
let timer, update;
export function clearQuiz() {
    clearInterval(timer);
    session = null;
    result = null;
}
export const amounts = [5, 10, 20, 30, 'All', 'Custom'];
export function config() {
    const p = db.prefs;
    return `<div class="narrow"><h1>${t('Quiz')}</h1>${card(
        'Quiz setup',
        `<form id="config" class="stack">
 <fieldset><legend>${t('Quiz Type')}</legend>${tabs('type', types, p.type)}</fieldset>
 <div id="direction">${select('direction', 'Translation Direction', directions, p.direction)}</div>
 <div class="pair">${select('amount', 'Number of Questions', amounts, amounts.includes(p.amount) ? p.amount : 'Custom')}<div id="custom">${input('count', 'Custom Amount', Number(p.amount) || 5, 'type="number" min="1"')}</div></div>
 <details><summary>${t('Filters & timer')}</summary><div class="pair pt-4">${select('category', 'Word Type', categories, '', 'All Vocabulary')}${select('level', 'Difficulty', levels, '', 'All')}${select('status', 'Status', statuses, '', 'All')}${select('timer', 'Timer per question (s)', ['Off', 15, 30, 60])}</div></details>
 ${check('shuffle', 'Shuffle Questions', true)}<p id="available" role="status"></p>${errorBox}${submit('Start Quiz')}</form>`,
    )}</div>`;
}
export function bindQuiz(render) {
    update = render;
    const f = document.querySelector('#config');
    if (f) {
        const sync = () => {
            const c = Object.fromEntries(new FormData(f));
            if (c.type === types[2]) c.category = '';
            const n = eligible(db.words, c).length;
            f.querySelector('#direction').hidden = c.type === types[2];
            f.querySelector('#custom').hidden = f.elements.count.disabled = c.amount !== 'Custom';
            f.elements.category.disabled = c.type === types[2];
            if (c.type === types[2]) f.elements.category.value = '';
            for (const option of f.elements.amount.options) option.disabled = Number(option.value) > n;
            if (f.elements.amount.selectedOptions[0]?.disabled) f.elements.amount.value = 'All';
            f.querySelector('#available').textContent = n + ' ' + t('available words');
            f.querySelector('.error').textContent = '';
        };
        f.oninput = sync;
        sync();
        f.onsubmit = (e) => {
            e.preventDefault();
            const c = Object.fromEntries(new FormData(f));
            const list = eligible(db.words, c);
            const n =
                c.amount === 'Custom' ? Number(c.count) : c.amount === 'All' ? list.length : Number(c.amount);
            if (!n || n > list.length)
                return error(
                    f,
                    'Choose fewer questions or add vocabulary',
                    c.amount === 'Custom' ? 'count' : 'amount',
                );
            const rows = (c.shuffle ? shuffle(list) : list).slice(0, n).map((w) => question(w, db.words, c));
            if (rows.some((q) => q.options?.length < 2))
                return error(f, 'Choose Written Answer or add more distinct words');
            launch(rows, c);
        };
        return;
    }
    const form = document.querySelector('#question');
    if (!form) return;
    const q = session.rows[session.index];
    form.onsubmit = (e) => {
        e.preventDefault();
        if (q.done) return next();
        const data = new FormData(form);
        const answer =
            q.direction === types[2]
                ? [data.get('past'), data.get('part')].map((v) => v.trim()).join(' / ')
                : data.get('answer');
        if (q.direction === types[2] && (!normalize(data.get('past')) || !normalize(data.get('part'))))
            return error(form, 'Enter an answer', !normalize(data.get('past')) ? 'past' : 'part');
        if (!normalize(answer)) return error(form, 'Enter an answer', 'answer');
        answerQuestion(answer);
    };
    form.querySelector('input:not(:disabled),button[type=submit]')?.focus({ preventScroll: true });
    if (session.limit && !q.done) {
        const tick = () => {
            const left = Math.max(0, Math.ceil((session.deadline - Date.now()) / 1000));
            document.querySelector('#timer').textContent = duration(left);
            if (!left && !document.querySelector('dialog').open) answerQuestion('');
        };
        timer = setInterval(tick, 250);
        tick();
    }
}
function launch(rows, c) {
    const limit = Number(c.timer) || 0;
    session = {
        rows,
        index: 0,
        type: c.type,
        direction: c.type === types[2] ? types[2] : c.direction,
        start: Date.now(),
        limit,
        deadline: Date.now() + limit * 1000,
    };
    result = null;
    update(true);
}
function sound(ok) {
    if (!db.prefs.sound || !window.AudioContext) return;
    const ctx = new AudioContext(),
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
    osc.frequency.value = ok ? 720 : 260;
    gain.gain.value = 0.05;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
    osc.onended = () => ctx.close();
}
export function answerQuestion(answer) {
    const q = session.rows[session.index];
    if (q.done) return;
    clearInterval(timer);
    Object.assign(q, { answer, done: true, ok: accepts(q, answer) });
    if (!db.prefs.feedback) return next();
    sound(q.ok);
    update();
}
function next() {
    if (++session.index < session.rows.length) {
        session.deadline = Date.now() + session.limit * 1000;
        return update();
    }
    const { rows, type, direction, start, limit } = session;
    result = {
        rows,
        type,
        direction,
        limit,
        time: Date.now(),
        seconds: Math.round((Date.now() - start) / 1000),
        correct: rows.filter((q) => q.ok).length,
    };
    for (const q of rows) {
        const w = db.words.find((w) => w.id === q.id);
        if (w && q.answer) practice(w, q.ok);
    }
    db.events.unshift(result);
    save();
    session = null;
    update(true);
}
export function retry() {
    if (
        result.type === types[2] &&
        result.rows.some((q) => !db.words.some((w) => w.id === q.id && w.past && w.part))
    )
        return toast('Some words were deleted. Start a new quiz.');
    const rows = result.rows.map((q) =>
        question(
            db.words.find((w) => w.id === q.id),
            db.words,
            { type: result.type, direction: q.direction },
        ),
    );
    if (rows.some((q) => q.options?.length < 2))
        return toast('Choose Written Answer or add more distinct words');
    launch(rows, { ...result, timer: result.limit });
}
export function showResult(index) {
    result = db.events[index];
}
export function quiz() {
    if (result) return results();
    if (!session) return config();
    const { index, rows, limit } = session,
        q = rows[index];
    const controls = q.options
        ? q.options
              .map(
                  (v, i) =>
                      `<label class="choice"><input type="radio" name="answer" required value="${esc(v)}" ${q.answer === v ? 'checked' : ''}><span>${'ABCD'[i]}</span>${esc(v)}</label>`,
              )
              .join('')
        : q.direction === types[2]
          ? `<div class="pair">${input('past', 'Past Simple', q.answer?.split(' / ')[0], 'required')}${input('part', 'Past Participle', q.answer?.split(' / ')[1], 'required')}</div>`
          : input('answer', 'Your Answer', q.answer, 'required autocomplete="off"');
    return `<div class="narrow"><div class="between"><h1>${t('Question')} ${index + 1} / ${rows.length}</h1>${btn('exit', 'Exit Quiz', 'X', 'plain')}</div>
 ${bar(index + Number(!!q.done), rows.length, 'Quiz')}
 <form id="question" class="card stack enter mt-5"><div class="between"><b>${t(q.direction)}</b>${limit ? '<span id="timer"></span>' : ''}</div>
 <h2 id="prompt" class="prompt">${esc(q.prompt)}</h2><fieldset aria-labelledby="prompt" class="stack" ${q.done ? 'disabled' : ''}>${controls}</fieldset>${errorBox}
 ${q.done ? `<div id="feedback" class="feedback ${q.ok ? 'green' : 'orange'}" role="status">${t(q.ok ? 'Correct' : q.answer ? 'Incorrect' : 'Skipped')} · ${esc(q.valid.join(', '))}</div><button class="btn primary" type="submit" aria-describedby="feedback">${t(index === rows.length - 1 ? 'View Results' : 'Next Question')}</button>` : `<div class="between">${btn('skip', 'Skip Question', '', 'plain')}${submit('Submit Answer')}</div>`}</form></div>`;
}
function results() {
    const { rows, seconds, correct } = result,
        n = rows.length,
        skipped = rows.filter((q) => !q.answer).length;
    return `<h1>${t('Quiz Results')}</h1>${card('', `<div class="text-center">${t('Final Score')}<h2 class="prompt">${correct} / ${n}</h2>${percent(correct, n)}% ${t('Accuracy')} · ${duration(seconds)} ${t('Time Spent')}<p class="mt-2">${correct} ${t('Correct')} · ${n - correct - skipped} ${t('Incorrect')} · ${skipped} ${t('Skipped')}</p></div><div class="actions justify-center mt-6">${btn('retry', 'Retry Quiz', 'RotateCcw', 'primary')}${correct < n ? btn('mistakes', 'Review Mistakes') : ''}${btn('new', 'Start New Quiz')}${btn('Dashboard', 'Back to Dashboard')}</div>`)}
 <div id="quizresults">${card(
     'Answer review',
     table(
         ['Question', 'Your Answer', 'Correct Answer', 'Result'],
         rows.map((q) => [
             esc(q.prompt),
             esc(q.answer) || '—',
             esc(q.valid.join(', ')),
             t(q.ok ? 'Correct' : q.answer ? 'Incorrect' : 'Skipped'),
         ]),
     ),
 )}</div>`;
}
