import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
    LayoutDashboard,
    BookOpen,
    ListChecks,
    Layers,
    ChartNoAxesCombined,
    Settings,
    PanelLeft,
    Moon,
    Sun,
    Flame,
    ChevronDown,
    Plus,
    Play,
    RotateCcw,
    CircleCheck,
    Target,
    Clock3,
    ArrowRight,
    X,
    Search,
    Pencil,
    Trash2,
    ChevronLeft,
    ChevronRight,
    Bookmark,
    SlidersHorizontal,
    Check,
    Download,
    Upload,
    History,
} from 'lucide';
import { t, locale } from './language';
export const cn = (...args) => twMerge(clsx(args));
const icons = {
    LayoutDashboard,
    BookOpen,
    ListChecks,
    Layers,
    ChartNoAxesCombined,
    Settings,
    PanelLeft,
    Moon,
    Sun,
    Flame,
    ChevronDown,
    Plus,
    Play,
    RotateCcw,
    CircleCheck,
    Target,
    Clock3,
    ArrowRight,
    X,
    Search,
    Pencil,
    Trash2,
    ChevronLeft,
    ChevronRight,
    Bookmark,
    SlidersHorizontal,
    Check,
    Download,
    Upload,
    History,
};
export const esc = (s) =>
    String(s ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
export const icon = (name, size = 19) =>
    name
        ? `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[
              name
          ]
              .map(
                  ([tag, attrs]) =>
                      '<' +
                      tag +
                      ' ' +
                      Object.entries(attrs)
                          .map(([k, v]) => k + '="' + v + '"')
                          .join(' ') +
                      '/>',
              )
              .join('')}</svg>`
        : '';
export const btn = (action, label, i = '', style = '', extra = '') =>
    `<button type="button" class="${cn('btn', style)}" data-action="${esc(action)}" ${extra}>${icon(i)}${t(label)}</button>`;
export const tool = (a, l, i) => btn(a, '', i, 'plain square', `aria-label="${t(l)}" title="${t(l)}"`);
export const submit = (l, style = 'primary', name = '') =>
    `<button class="btn ${style}" name="${name}">${t(l)}</button>`;
export const input = (name, label, value = '', attrs = '') =>
    `<label>${t(label)}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
export const select = (name, label, values, current, all = '', attrs = '') =>
    `<label>${t(label)}<select name="${name}" ${attrs}>${(all ? ['', ...values] : values).map((v) => `<option value="${esc(v)}" ${String(current) === String(v) ? 'selected' : ''}>${t(v || all)}</option>`).join('')}</select></label>`;
export const check = (name, label, checked = false) =>
    `<label class="check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${t(label)}</label>`;
export const tabs = (name, values, current) =>
    `<div class="tabs">${values.map((v) => `<label><input class="sr-only" type="radio" name="${name}" value="${v}" ${v === current ? 'checked' : ''}>${t(v)}</label>`).join('')}</div>`;
export const card = (title, body, side = '', cls = '') =>
    `<section class="card ${cls}">${title ? `<div class="between mb-4"><h2>${t(title)}</h2>${side}</div>` : ''}${body}</section>`;
export const badge = (l) =>
    `<span class="badge ${{ Mastered: 'green', 'Needs Review': 'orange', Learning: 'blue' }[l] || ''}">${t(l)}</span>`;
export const bar = (n, total, l) =>
    `<progress aria-label="${t(l)}" max="${total || 1}" value="${n}"></progress>`;
export const table = (heads, rows) =>
    `<table><thead><tr>${heads.map((h) => `<th scope="col">${t(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((cells) => `<tr>${cells.map((v, i) => `<td data-label="${t(heads[i])}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
export const empty = (label, action = btn('add', 'Add Vocabulary', 'Plus', 'primary')) =>
    `<div class="empty">${icon('BookOpen', 30)}<p>${t(label)}</p>${action}</div>`;
export const errorBox = '<p class="error" role="alert"></p>';
export function error(form, msg, name) {
    const el = form.querySelector('.error');
    el.textContent = t(msg);
    el.id = form.id + '-error';
    if (name) {
        const field = form.elements[name];
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', el.id);
        field.focus();
    }
}
export const date = (time, full = false) =>
    time
        ? new Date(time).toLocaleDateString(locale(), {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              ...(full ? { hour: '2-digit', minute: '2-digit' } : {}),
          })
        : '—';
export const duration = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
export const dialog = document.querySelector('dialog');
let callback, timeout;
export function modal(title, html, danger = false) {
    const oldToast = dialog.querySelector('#toast');
    if (oldToast) document.body.append(oldToast);
    dialog.setAttribute('role', danger ? 'alertdialog' : 'dialog');
    dialog.scrollTop = 0;
    dialog.innerHTML = `<div class="between mb-5"><h2 id="modal-title">${t(title)}</h2>${tool('close', 'Close', 'X')}</div>${html}`;
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector('button')?.focus();
    dialog.querySelector('[autofocus]')?.focus();
}
export function confirmAction(label, fn) {
    callback = fn;
    modal(
        label,
        `<p>${t('This action cannot be undone.')}</p><div class="actions mt-6 justify-end">${btn('close', 'Cancel')}${btn('confirm', 'Confirm', '', 'danger')}</div>`,
        true,
    );
}
export function confirmed() {
    dialog.close();
    callback();
}
export function toast(label) {
    const el = document.querySelector('#toast');
    clearTimeout(timeout);
    (dialog.open ? dialog : document.body).append(el);
    el.textContent = t(label);
    timeout = setTimeout(() => (el.textContent = ''), 2600);
}
dialog.addEventListener('close', () => {
    const el = dialog.querySelector('#toast');
    if (el) document.body.append(el);
});
export function avatar(name) {
    return (
        '<span class="avatar">' +
        esc(
            name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase(),
        ) +
        '</span>'
    );
}
