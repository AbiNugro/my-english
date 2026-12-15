import { db, save } from './storage';
import { deck, modes, intervals, schedule } from './reviewEngine';
import { card, btn, select, bar, empty, esc, badge } from './ui';
import { t } from './language';
let mode = modes[0],
    ids = null,
    index = 0,
    revealed = false,
    start = Date.now(),
    counts = {};
export function beginReview(custom = null, filter = modes[0]) {
    mode = filter;
    ids = custom;
    index = 0;
    revealed = false;
    counts = {};
    start = Date.now();
}
export function review() {
    const due = deck(db.words, modes[0]).length;
    if (!ids || (!ids.length && modes.includes(mode))) ids = deck(db.words, mode).map((w) => w.id);
    const w = db.words.find((w) => w.id === ids[index]);
    const top = `<div class="between"><h1>${t('Review')}</h1><p>${due} ${t('due now')}</p></div>${select('mode', 'Review mode', customModes(), mode)}`;
    let body;
    if (!ids.length)
        body = card(
            '',
            db.words.length
                ? empty('No cards in this group', btn('allCards', 'All Vocabulary'))
                : empty('Add your first word'),
        );
    else if (!w)
        body = card(
            'Review complete',
            `<p>${index} ${t('cards reviewed')}</p>${Object.entries(counts)
                .map(([k, n]) => '<p>' + t(k) + ' · ' + n + '</p>')
                .join(
                    '',
                )}<div class="actions mt-5">${btn('allCards', 'All Vocabulary')}${btn('Dashboard', 'Back to Dashboard', '', 'primary')}</div>`,
        );
    else
        body = `<div>${index + 1} / ${ids.length}${bar(index, ids.length, 'Review')}</div><button class="card flash" data-action="flip">${badge(w.type)}<strong class="prompt">${esc(w.word)}</strong>${revealed ? `<span class="enter text-xl">${esc(w.meaning)}</span><span>${esc([w.past, w.part].filter(Boolean).join(' · '))}</span><i>${esc(w.example)}</i>` : `<span class="btn primary">${t('Show Answer')}</span>`}</button>
 ${
     revealed
         ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">${Object.keys(intervals)
               .map(
                   (l, i) =>
                       `<button class="btn flex-col" data-action="rate:${l}">${t(l)}<small>${t(['10 minutes', '1 day', '3 days', '7 days'][i])}</small></button>`,
               )
               .join('')}</div>`
         : ''
 }`;
    return '<div class="narrow stack">' + top + body + '</div>';
}
function customModes() {
    return modes.includes(mode) ? modes : [mode, ...modes];
}
export function flip() {
    revealed = !revealed;
}
export function rate(label) {
    if (!revealed) return;
    const w = db.words.find((w) => w.id === ids[index]);
    schedule(w, label);
    db.events.unshift({
        time: w.last,
        review: w.id,
        rating: label,
        seconds: Math.round((w.last - start) / 1000),
    });
    save();
    counts[label] = (counts[label] || 0) + 1;
    index++;
    start = Date.now();
    revealed = false;
}
