import { initial } from './sample';
const key = 'me.state.v1';
let blocked = false;
function warn() {
    document.querySelector('#warning').textContent =
        'Local storage unavailable. Export JSON before closing. / Penyimpanan lokal gagal. Ekspor JSON sebelum menutup.';
}
function load() {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return initial();
        const s = JSON.parse(raw);
        if (s.prefs && Array.isArray(s.words) && Array.isArray(s.events)) return s;
        throw Error();
    } catch {
        blocked = true;
        warn();
        return initial(false);
    }
}
export const db = load();
export function save() {
    try {
        if (blocked) return;
        localStorage.setItem(key, JSON.stringify(db));
        localStorage.setItem('me.theme', db.prefs.theme);
        document.querySelector('#warning').textContent = '';
    } catch {
        warn();
    }
}
save();
