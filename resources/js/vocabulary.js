import { db, save } from './storage';
import { stats, status, accuracy } from './progress';
import { schedule } from './reviewEngine';
import { categories, kinds, levels, statuses, fields, validate, normalize } from './validation';
import { t } from './language';
import {
    btn,
    tool,
    submit,
    card,
    select,
    input,
    check,
    esc,
    modal,
    dialog,
    toast,
    confirmAction,
    table,
    errorBox,
    error,
    empty,
    badge,
    date,
    icon,
} from './ui';
const sorts = [
    'Recently Added',
    'Oldest',
    'Alphabetical A–Z',
    'Alphabetical Z–A',
    'Lowest Accuracy',
    'Highest Accuracy',
];
let page = 1,
    filters = {},
    selected = new Set();
export const findWord = (id) => db.words.find((w) => w.id === id);
export const wordButton = (w) =>
    `<button type="button" class="word" data-action="detail:${w.id}">${esc(w.word)}</button>`;
export const score = (w) => (w.attempts ? accuracy(w) + '%' : '—');
export function resetList() {
    filters = {};
    page = 1;
    selected.clear();
}
function editor(w = {}) {
    modal(
        w.id ? 'Edit Vocabulary' : 'Add Vocabulary',
        `<form id="editor" class="stack">
 ${input('word', fields.word, w.word, 'required autofocus maxlength="500" placeholder="Write"')}
 ${input('meaning', fields.meaning, w.meaning, 'required maxlength="500" placeholder="Menulis"')}
 <details><summary>${t('Additional Details')}</summary><div class="stack pt-3">
 <div class="pair">${select('type', fields.type, categories, w.type)}${select('level', fields.level, levels, w.level, 'Unspecified')}</div>
 <div id="verbs" class="stack" ${w.type && w.type !== 'Verb' ? 'hidden' : ''}><div class="pair">${input('past', 'V2 · ' + t(fields.past), w.past)}${input('part', 'V3 · ' + t(fields.part), w.part)}</div>${select('kind', fields.kind, kinds, w.kind, 'Unspecified')}</div>
 ${input('example', fields.example, w.example)}${input('alt', fields.alt, w.alt, 'placeholder="' + t('Separate with commas') + '"')}${input('notes', fields.notes, w.notes)}</div></details>
 ${errorBox}<div class="actions justify-end">${w.id ? btn('close', 'Cancel') : ''}${submit('Save')}${!w.id ? submit('Save & Add Another', '', 'again') : ''}</div></form>`,
    );
    const form = dialog.querySelector('form');
    form.elements.type.onchange = (e) => (form.querySelector('#verbs').hidden = e.target.value !== 'Verb');
    for (const field of form.querySelectorAll('input')) field.maxLength = 500;
    form.onsubmit = (e) => {
        e.preventDefault();
        const item = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
        if (item.type !== 'Verb') Object.assign(item, { past: '', part: '', kind: '' });
        const issue = validate({ ...item, id: w.id }, db.words);
        if (issue) return error(form, issue, item.word && !item.meaning ? 'meaning' : 'word');
        if (w.id) Object.assign(w, item, { sample: false });
        else db.words.unshift({ ...stats(), ...item, id: crypto.randomUUID(), created: Date.now() });
        save();
        resetList();
        if (e.submitter?.name === 'again') editor();
        else dialog.close();
        refresh();
        toast('Vocabulary saved');
    };
}
let refresh;
function details(w) {
    const data = [
        ...Object.entries(fields).map(([k, l]) => [
            l,
            ['kind', 'type', 'level'].includes(k) ? t(w[k]) : w[k],
        ]),
        ['Status', t(status(w))],
        ['Accuracy', score(w)],
        ['Attempts', w.attempts],
        ['Correct', w.correct],
        ['Incorrect', w.wrong],
        ['Correct streak', w.run],
        ['Last practiced', date(w.last, true)],
        ['Next review', date(w.due, true)],
    ];
    modal(
        'Vocabulary Details',
        `<dl>${data
            .filter(([, v]) => v || v === 0)
            .map(([l, v]) => `<div class="between py-2"><dt>${t(l)}</dt><dd>${esc(v)}</dd></div>`)
            .join(
                '',
            )}</dl>${w.sample ? badge('Sample data') : ''}<div class="actions mt-5">${btn('learn:' + w.id, w.learned ? 'Learned' : 'Mark as Learned', 'Check', 'primary')}${btn('edit:' + w.id, 'Edit', 'Pencil')}${tool('delete:' + w.id, 'Delete', 'Trash2')}</div>`,
    );
}
export function vocabAction(action, id, render) {
    refresh = render;
    const w = findWord(id);
    switch (action) {
        case 'add':
            return editor();
        case 'detail':
            return details(w);
        case 'edit':
            return editor(w);
        case 'learn':
            if (w.learned && status(w) !== 'Needs Review') return toast('Already learned');
            schedule(w, 'Good');
            db.events.unshift({ time: Date.now(), review: id, seconds: 0 });
            save();
            dialog.close();
            render();
            return toast('Marked as learned');
        case 'delete': {
            const ids = id ? [id] : [...selected];
            return confirmAction(t('Delete vocabulary') + ' (' + ids.length + ')?', () => {
                db.words = db.words.filter((x) => !ids.includes(x.id));
                save();
                resetList();
                render();
                toast('Vocabulary deleted');
            });
        }
        case 'prev':
            page--;
            break;
        case 'next':
            page++;
            break;
        case 'clear':
            resetList();
            return render();
        default:
            return;
    }
    updateList();
}
export function vocabulary() {
    return `<div class="between"><h1>${t('Vocabulary')} <small>${db.words.length}</small></h1>${btn('add', 'Add Vocabulary', 'Plus', 'primary')}</div>
 ${card(
     '',
     `<form class="toolbar" id="filters">
 <label class="search">${icon('Search')}<input name="query" type="search" aria-label="${t('Search vocabulary')}" placeholder="${t('Search vocabulary')}" value="${esc(filters.query)}"></label>
 ${select('sort', '', sorts, filters.sort, '', 'aria-label="' + t('Sort') + '"')}
 <details ${filters.type || filters.level || filters.status || filters.kind || filters.frequent ? 'open' : ''}><summary>${icon('SlidersHorizontal')}${t('Filters')}</summary>
 <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">${select('type', 'Word Type', categories, filters.type, 'All Vocabulary')}${select('kind', 'Verb Type', kinds, filters.kind, 'All')}${select('level', 'Difficulty', levels, filters.level, 'All')}${select('status', 'Status', statuses, filters.status, 'All')}${check('frequent', 'Frequently Incorrect', filters.frequent)}${btn('clear', 'Clear filters')}</div></details></form><div id="results"></div>`,
 )}`;
}
export function bindList() {
    const form = document.querySelector('#filters');
    form.oninput = () => {
        filters = Object.fromEntries(new FormData(form));
        page = 1;
        selected.clear();
        updateList();
    };
    updateList();
}
function updateList() {
    const f = filters;
    const list = db.words.filter(
        (w) =>
            ['type', 'kind', 'level'].every((k) => !f[k] || f[k] === w[k]) &&
            (!f.status || status(w) === f.status) &&
            (!f.frequent || w.wrong >= 2) &&
            normalize([w.word, w.meaning, w.alt, w.past, w.part].join(' ')).includes(normalize(f.query)),
    );
    list.sort(
        [
            (a, b) => b.created - a.created,
            (a, b) => a.created - b.created,
            (a, b) => a.word.localeCompare(b.word),
            (a, b) => b.word.localeCompare(a.word),
            (a, b) => accuracy(a) - accuracy(b),
            (a, b) => accuracy(b) - accuracy(a),
        ][Math.max(0, sorts.indexOf(f.sort))],
    );
    const rows = list.slice((page - 1) * 10, page * 10);
    const result = document.querySelector('#results');
    if (!rows.length) {
        result.innerHTML = db.words.length
            ? empty('No matching words', btn('clear', 'Clear filters'))
            : empty('Add your first word');
        return;
    }
    result.innerHTML =
        `<div class="between my-3">${check(
            'all',
            'Select page',
            rows.every((w) => selected.has(w.id)),
        )}${selected.size ? btn('delete', t('Delete') + ' (' + selected.size + ')', 'Trash2', 'danger') : '<small role="status">' + list.length + ' ' + t('words') + '</small>'}</div>` +
        table(
            ['English Word', 'Indonesian Meaning', 'Word Type', 'Status', 'Accuracy', 'Actions'],
            rows.map((w) => [
                `<div class="flex items-center"><label class="square"><input type="checkbox" name="${w.id}" aria-label="${t('Select')} ${esc(w.word)}" ${selected.has(w.id) ? 'checked' : ''}></label>${wordButton(w)}</div>`,
                esc(w.meaning),
                t(w.type),
                badge(status(w)),
                score(w),
                `<div class="flex">${tool('edit:' + w.id, 'Edit', 'Pencil')}${tool('delete:' + w.id, 'Delete', 'Trash2')}</div>`,
            ]),
        ) +
        `<div class="between pt-3">${btn('prev', 'Previous', 'ChevronLeft', '', page === 1 ? 'disabled' : '')}${page} / ${Math.ceil(list.length / 10)}${btn('next', 'Next', 'ChevronRight', '', page * 10 >= list.length ? 'disabled' : '')}</div>`;
    result.onchange = ({ target }) => {
        for (const id of target.name === 'all' ? rows.map((w) => w.id) : [target.name])
            target.checked ? selected.add(id) : selected.delete(id);
        updateList();
        result.querySelector('[name="' + target.name + '"]')?.focus();
    };
}
