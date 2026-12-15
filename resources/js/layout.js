import { avatar, cn, icon, tool, bar, esc } from './ui';
import { db } from './storage';
import { streaks, day } from './progress';
import { t } from './language';
export const pages = ['Dashboard', 'Vocabulary', 'Quiz', 'Review', 'Progress', 'Settings'];
const icons = ['LayoutDashboard', 'BookOpen', 'ListChecks', 'Layers', 'ChartNoAxesCombined', 'Settings'];
const brand = '<img src="/logo-myenglish.png" width="46" height="42" alt=""><span>My English</span>';
export function goals() {
    const today = db.events.filter((e) => day(0, e.time) === day());
    const words = new Set([
        ...today.map((e) => e.review).filter(Boolean),
        ...db.words.filter((w) => day(0, w.created) === day()).map((w) => w.id),
    ]).size;
    const quizzes = today.filter((e) => e.rows).length;
    return `<section class="goals"><h2 class="flex gap-2 items-center">${icon('Target')}${t('Daily Goals')}</h2>${[
        ['Vocabulary', words, db.prefs.daily],
        ['Quiz', quizzes, db.prefs.target],
    ]
        .map(
            ([l, n, m]) =>
                `<div class="between mt-4">${t(l)}<strong>${n} / ${m}</strong></div>${bar(n, m, l)}`,
        )
        .join('')}</section>`;
}
export function layout(page, content, compact, focused) {
    const name = db.prefs.name;
    return `<div class="${cn('shell', { compact, focused })}"><aside>
 <a class="brand" href="#Dashboard" aria-label="My English">${brand}</a>
 <nav>${pages.map((p, i) => `<a href="#${p}" title="${t(p)}" aria-label="${t(p)}" ${p === page ? 'aria-current="page"' : ''}>${icon(icons[i], 21)}<span>${t(p)}</span></a>`).join('')}</nav>
 <div class="sidefoot">${goals()}<p>${t('Learn. Practice. Improve.')}</p></div></aside>
 <header><div class="desktop items-center gap-3">${tool('collapse', 'Toggle sidebar', 'PanelLeft')}<strong>${t(page)}</strong></div>
 <a href="#Dashboard" class="brand mobile">${brand}</a>
 <div class="flex items-center gap-1"><a href="#Progress" class="streak">${icon('Flame', 20)} ${streaks(db.events)[0]} <span>${t('day streak')}</span></a>
 ${tool('theme', 'Switch theme', document.documentElement.classList.contains('dark') ? 'Sun' : 'Moon')}
 <a href="#Settings" class="mobile square" ${page === 'Settings' ? 'aria-current="page"' : ''} aria-label="${t('Settings')}">${icon('Settings')}</a>
 <details class="profile desktop"><summary>${avatar(name)}<b class="truncate max-w-36">${esc(name)}</b>${icon('ChevronDown', 16)}</summary>
 <div class="drop"><a href="#Settings">${icon('Settings')}${t('Settings')}</a><a href="#Progress" data-history>${icon('History')}${t('Quiz History')}</a></div></details></div></header>
 <main tabindex="-1" data-testid="${page}">${content}</main></div>`;
}
