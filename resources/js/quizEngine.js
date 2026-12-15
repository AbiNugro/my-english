import { normalize } from './validation';
import { status } from './progress';
export const directions = ['English to Indonesian', 'Indonesian to English', 'Mixed Mode'];
export const types = ['Multiple Choice', 'Written Answer', 'Verb Forms'];
export function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
export const meanings = (w) =>
    [w.meaning, ...(w.alt || '').split(/[,;\n]/)].map((s) => s.trim()).filter(Boolean);
export const accepts = (q, value) => q.valid.some((v) => normalize(v) === normalize(value));
export function eligible(words, c) {
    const seen = new Set();
    return words.filter((w) => {
        if (c.type === 'Verb Forms' && !(w.type === 'Verb' && w.past && w.part)) return false;
        if (
            (c.category && w.type !== c.category) ||
            (c.level && w.level !== c.level) ||
            (c.status && status(w) !== c.status)
        )
            return false;
        const key = normalize(w.meaning);
        if (c.type !== 'Verb Forms' && c.direction !== directions[0] && seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}
export function question(w, words, c) {
    if (c.type === types[2])
        return { id: w.id, prompt: w.word, direction: types[2], valid: [w.past + ' / ' + w.part] };
    const direction = c.direction === directions[2] ? directions[Number(Math.random() < 0.5)] : c.direction;
    const reverse = direction === directions[1];
    const valid = reverse
        ? [
              w.word,
              ...words
                  .filter((x) => x !== w && meanings(x).some((m) => normalize(m) === normalize(w.meaning)))
                  .map((x) => x.word),
          ]
        : meanings(w);
    const q = { id: w.id, prompt: reverse ? w.meaning : w.word, direction, valid };
    if (c.type === types[0]) {
        const choices = [valid[0]];
        for (const x of shuffle(words)) {
            const answer = reverse ? x.word : x.meaning;
            if (!accepts(q, answer) && !choices.some((v) => normalize(v) === normalize(answer)))
                choices.push(answer);
            if (choices.length === 4) break;
        }
        q.options = shuffle(choices);
    }
    return q;
}
