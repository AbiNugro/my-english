import { db } from './storage';
const system = matchMedia('(prefers-color-scheme: dark)');
export function applyTheme() {
    document.documentElement.classList.toggle(
        'dark',
        db.prefs.theme === 'Dark' || (db.prefs.theme === 'System' && system.matches),
    );
}
system.onchange = applyTheme;
