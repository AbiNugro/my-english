import { db, save } from './storage';
import { initial } from './sample';
import { stats } from './progress';
import { download, exportCsv, preview } from './csv';
import { directions, types } from './quizEngine';
import {
    btn,
    submit,
    card,
    select,
    input,
    check,
    avatar,
    esc,
    errorBox,
    error,
    table,
    modal,
    dialog,
    confirmAction,
    toast,
    tabs,
} from './ui';
import { t } from './language';
import { resetList } from './vocabulary';
let pending = [];
export function settings() {
    const p = db.prefs;
    const number = 'required type="number" min="1" max="9999"';
    return `<div class="settings stack"><h1>${t('Settings')}</h1><form id="prefs" class="stack">
 ${card('Profile', `<div class="flex items-center gap-4"><div id="preview">${avatar(p.name)}</div><div class="grow">${input('name', 'Display name', p.name, 'required maxlength="40"')}</div></div>`)}
 ${card('Appearance', `<fieldset><legend class="sr-only">${t('Appearance')}</legend>${tabs('theme', ['Light', 'Dark', 'System'], p.theme)}</fieldset><div class="mt-4">${select('language', 'Language', ['English', 'Bahasa Indonesia'], p.language)}</div>`)}
 ${card('Learning Preferences', `<div class="pair">${select('direction', 'Translation Direction', directions, p.direction)}${select('type', 'Quiz Type', types, p.type)}${input('amount', 'Number of Questions', p.amount, number)}${input('daily', 'Daily Vocabulary Target', p.daily, number)}${input('target', 'Daily Quiz Target', p.target, number)}<div>${check('sound', 'Sound Effects', p.sound)}${check('feedback', 'Immediate Feedback', p.feedback)}</div></div>${errorBox}<div class="mt-4">${submit('Save changes')}</div>`)}
 </form>
 ${card(
     'Data Management',
     `<div class="stack"><div class="actions">${btn('csv', 'Export CSV', 'Download')}${btn('import', 'Import CSV', 'Upload')}${btn('json', 'Export JSON', 'Download')}</div>
 <input type="file" hidden accept=".csv" id="file"><p>${t('Use English Word and Indonesian Meaning as CSV headers.')}</p><p role="alert" id="fileError"></p>
 ${db.words.some((w) => w.sample) || db.events.some((e) => e.sample) ? `<div class="between">${t('Sample data')}${btn('samples', 'Remove sample data', 'Trash2')}</div>` : ''}
 <div class="actions">${btn('reset', 'Reset learning progress', '', 'destructive')}${btn('wipe', 'Reset all local data', '', 'danger')}</div></div>`,
 )}</div>`;
}
export function bindSettings(render) {
    const form = document.querySelector('#prefs');
    form.elements.name.oninput = (e) =>
        (document.querySelector('#preview').innerHTML = avatar(e.target.value));
    form.onsubmit = (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        data.name = data.name.trim();
        if (!data.name) return error(form, 'Enter your name', 'name');
        for (const key of ['amount', 'daily', 'target']) data[key] = Number(data[key]);
        db.prefs = { ...data, sound: !!data.sound, feedback: !!data.feedback };
        save();
        render();
        toast('Changes saved');
    };
    document.querySelector('#file').onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        e.target.value = '';
        const msg = document.querySelector('#fileError');
        msg.textContent = '';
        try {
            if (file.size > 2000000) throw Error();
            const rows = preview(await file.text(), db.words);
            pending = rows.filter((r) => !r.issue).map((r) => r.item);
            modal(
                'Import CSV',
                table(
                    ['English Word', 'Meaning', 'Status'],
                    rows.map(({ item, issue }) => [esc(item.word), esc(item.meaning), t(issue || 'Ready')]),
                ) +
                    `<div class="actions mt-4">${btn('close', 'Cancel')}${btn('apply', t('Import') + ' (' + pending.length + ')', '', 'primary', pending.length ? '' : 'disabled')}</div>`,
            );
        } catch {
            msg.textContent = t('Check CSV headers and rows. Maximum size is 2 MB.');
        }
    };
}
export function settingsAction(action, render) {
    switch (action) {
        case 'csv':
            return exportCsv(db.words);
        case 'json':
            return download('my-english.json', JSON.stringify(db, null, 2));
        case 'import':
            return document.querySelector('#file').click();
        case 'apply':
            db.words = [
                ...pending.map((w) => ({ ...stats(), ...w, id: crypto.randomUUID(), created: Date.now() })),
                ...db.words,
            ];
            pending = [];
            dialog.close();
            save();
            resetList();
            render();
            return toast('Vocabulary saved');
        case 'reset':
        case 'wipe':
        case 'samples':
            return confirmAction(
                {
                    reset: 'Reset learning progress',
                    wipe: 'Reset all local data',
                    samples: 'Remove sample data',
                }[action],
                () => {
                    if (action === 'wipe') Object.assign(db, initial(false));
                    else if (action === 'samples') {
                        const ids = new Set(db.words.filter((w) => w.sample).map((w) => w.id));
                        db.words = db.words.filter((w) => !w.sample);
                        db.events = db.events.filter((e) => !e.sample && !ids.has(e.review));
                    } else {
                        db.events = [];
                        db.words.forEach((w) => Object.assign(w, stats()));
                    }
                    save();
                    resetList();
                    render();
                    toast('Changes saved');
                },
            );
    }
}
