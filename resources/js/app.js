import { db, save } from './storage';
import { applyTheme } from './theme';
import { t, locale } from './language';
import { layout, pages } from './layout';
import { dashboard, progress, changePeriod } from './dashboard';
import { vocabulary, bindList, vocabAction, findWord } from './vocabulary';
import { quiz, session, result, clearQuiz, bindQuiz, answerQuestion, retry, showResult } from './quiz';
import { review, beginReview, flip, rate } from './review';
import { settings, bindSettings, settingsAction } from './settings';
import { icon, dialog, confirmAction, confirmed, toast } from './ui';
import { modes } from './reviewEngine';

const app = document.querySelector('#app');
const route = () => (pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : pages[0]);
let page = route(),
    compact = false;
function render(top = false) {
    applyTheme();
    document.documentElement.lang = locale();
    document.title = t(page) + ' · My English';
    const previous = document.activeElement?.dataset.action;
    const content = {
        Dashboard: dashboard,
        Vocabulary: vocabulary,
        Quiz: quiz,
        Review: review,
        Progress: progress,
        Settings: settings,
    }[page]();
    app.innerHTML = layout(page, content, compact, !!session);
    if (top) {
        window.scrollTo(0, 0);
        app.querySelector('main').focus({ preventScroll: true });
    }
    if (page === 'Vocabulary') bindList();
    if (!top && previous && !dialog.open) {
        const next = app.querySelector('[data-action="' + CSS.escape(previous) + '"]');
        if (next && !next.disabled) next.focus({ preventScroll: true });
        else app.querySelector('main').focus({ preventScroll: true });
    }
    if (page === 'Quiz') bindQuiz(render);
    if (page === 'Settings') bindSettings(render);
}
function go(next, prepare) {
    dialog.close();
    clearQuiz();
    if (next === 'Review') beginReview();
    if (next === 'Dashboard') changePeriod(7);
    prepare?.();
    page = next;
    if (route() !== page) history.pushState(null, '', '#' + page);
    render(true);
}
function leave(next) {
    if (session) {
        history.replaceState(null, '', '#Quiz');
        confirmAction('Exit and discard this quiz?', () => go(next));
    } else go(next);
}
window.onhashchange = () => leave(route());
window.onbeforeunload = (e) => {
    if (session) {
        e.preventDefault();
        e.returnValue = true;
    }
};
document.addEventListener('input', (e) => {
    const form = e.target.form;
    if (!form) return;
    for (const field of form.querySelectorAll('[aria-invalid]')) {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
    }
    const error = form.querySelector('.error');
    if (error) error.textContent = '';
});
document.addEventListener('change', (e) => {
    if (e.target.name === 'period') {
        changePeriod(parseInt(e.target.value));
        render();
        app.querySelector('[name=period]').focus();
    }
    if (e.target.name === 'mode') {
        beginReview(null, e.target.value);
        render();
        app.querySelector('[name=mode]').focus();
    }
});
document.addEventListener('click', (e) => {
    const menu = document.querySelector('.profile[open]');
    if (menu && !menu.contains(e.target)) menu.open = false;
    const link = e.target.closest('a[href^="#"]');
    if (link) {
        e.preventDefault();
        leave(link.hash.slice(1));
        if (link.hasAttribute('data-history'))
            document.querySelector('main>section:last-child')?.scrollIntoView();
        return;
    }
    const button = e.target.closest('[data-action]');
    if (!button) return;
    const [a, id] = button.dataset.action.split(':');
    if (pages.includes(a)) return go(a);
    switch (a) {
        case 'close':
            return dialog.close();
        case 'confirm':
            return confirmed();
        case 'collapse':
            compact = !compact;
            app.firstElementChild.classList.toggle('compact', compact);
            return;
        case 'theme':
            db.prefs.theme = document.documentElement.classList.contains('dark') ? 'Light' : 'Dark';
            save();
            applyTheme();
            if (page === 'Settings')
                document.querySelector('[name=theme][value="' + db.prefs.theme + '"]').checked = true;
            button.innerHTML = icon(document.documentElement.classList.contains('dark') ? 'Sun' : 'Moon');
            return;
        case 'history':
            return go('Quiz', () => showResult(id));
        case 'skip':
            return answerQuestion('');
        case 'exit':
            return leave('Quiz');
        case 'retry':
            if (result.rows.some((q) => !findWord(q.id)))
                return toast('Some words were deleted. Start a new quiz.');
            return retry();
        case 'new':
            return go('Quiz');
        case 'practice':
        case 'mistakes': {
            const ids = result
                ? result.rows.filter((q) => !q.ok && findWord(q.id)).map((q) => q.id)
                : db.words
                      .filter((w) => w.wrong)
                      .sort((a, b) => b.lastWrong - a.lastWrong)
                      .map((w) => w.id);
            return go('Review', () => beginReview(ids, 'Review Mistakes'));
        }
        case 'flip':
            flip();
            render();
            app.querySelector('.flash').focus({ preventScroll: true });
            return;
        case 'allCards':
            beginReview(null, modes[5]);
            return render();
        case 'rate':
            rate(id);
            render();
            (app.querySelector('.flash') || app.querySelector('main')).focus({ preventScroll: true });
            return;
        case 'csv':
        case 'import':
        case 'apply':
        case 'json':
        case 'reset':
        case 'wipe':
        case 'samples':
            return settingsAction(a, render);
        default:
            return vocabAction(a, id, render);
    }
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelector('.profile[open]')?.removeAttribute('open');
    if (e.repeat && session && e.key === 'Enter') {
        e.preventDefault();
        return;
    }
    if (e.key === 'Enter' && session && !dialog.open && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        if (!e.repeat) document.querySelector('#question')?.requestSubmit();
    }
});
render();
