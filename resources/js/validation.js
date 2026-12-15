export const normalize = (s) =>
    String(s ?? '')
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
export const categories = ['Verb', 'Noun', 'Adjective', 'Adverb', 'Other'];
export const levels = ['Easy', 'Medium', 'Hard'];
export const kinds = ['Regular', 'Irregular'];
export const statuses = ['New', 'Learning', 'Mastered', 'Needs Review'];
export const fields = {
    word: 'English Word',
    meaning: 'Indonesian Meaning',
    type: 'Word Type',
    past: 'Past Simple',
    part: 'Past Participle',
    kind: 'Verb Type',
    level: 'Difficulty',
    example: 'Example Sentence',
    notes: 'Notes',
    alt: 'Alternative Meanings',
};
export function validate(w, words) {
    if (!normalize(w.word) || !normalize(w.meaning)) return 'Enter both words';
    if (words.some((v) => (!w.id || v.id !== w.id) && normalize(v.word) === normalize(w.word)))
        return 'Word already exists';
    if (
        !categories.includes(w.type) ||
        (w.level && !levels.includes(w.level)) ||
        (w.kind && !kinds.includes(w.kind))
    )
        return 'Invalid category or level';
    if (Object.keys(fields).some((k) => w[k]?.length > 500)) return 'Maximum 500 characters per field';
    return '';
}
