import { status } from './progress';
export const intervals = { Again: 10, Hard: 1440, Good: 4320, Easy: 10080 };
export function schedule(w, rating) {
    w.last = Date.now();
    w.due = w.last + intervals[rating] * 60000;
    w.learned = ['Good', 'Easy'].includes(rating);
    if (w.learned) w.failed = false;
}
export const modes = [
    'Due now',
    'Frequently Incorrect',
    'Recently Incorrect',
    'Not Yet Mastered',
    'New Vocabulary',
    'All Vocabulary',
];
export function deck(words, mode) {
    switch (mode) {
        case modes[0]:
            return words.filter((w) => status(w) === 'Needs Review');
        case modes[1]:
            return words.filter((w) => w.wrong >= 2).sort((a, b) => b.wrong - a.wrong);
        case modes[2]:
            return words
                .filter((w) => w.lastWrong > Date.now() - 7 * 86400000)
                .sort((a, b) => b.lastWrong - a.lastWrong);
        case modes[3]:
            return words.filter((w) => status(w) !== 'Mastered');
        case modes[4]:
            return words.filter((w) => status(w) === 'New');
        default:
            return [...words];
    }
}
