import { fields, validate } from './validation';
export function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
        new Blob([text], { type: name.endsWith('csv') ? 'text/csv;charset=utf-8' : 'application/json' }),
    );
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function exportCsv(words) {
    const quote = (s) =>
        '"' +
        String(s ?? '')
            .replace(/^([=+@\-\t\r])/, "'$1")
            .replaceAll('"', '""') +
        '"';
    download(
        'vocabulary.csv',
        '\uFEFF' +
            [Object.values(fields), ...words.map((w) => Object.keys(fields).map((k) => w[k]))]
                .map((row) => row.map(quote).join(','))
                .join('\r\n'),
    );
}
function parse(text) {
    let rows = [],
        row = [],
        cell = '',
        inside = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '"') {
            if (inside && text[i + 1] === '"') {
                cell += '"';
                i++;
            } else inside = !inside;
        } else if (!inside && (c === ',' || c === '\n')) {
            row.push(cell.trim());
            cell = '';
            if (c === '\n') {
                if (row.some(Boolean)) rows.push(row);
                row = [];
            }
        } else cell += c;
    }
    if (inside) throw Error();
    return rows;
}
export function preview(text, words) {
    const [head, ...rows] = parse(text + '\n');
    const keys = head.map((l) =>
        Object.keys(fields).find((k) => [fields[k].toLowerCase(), k].includes(l.toLowerCase())),
    );
    if (!keys.includes('word') || !keys.includes('meaning') || !rows.length) throw Error();
    const seen = [...words];
    return rows.map((row) => {
        const item = {};
        keys.forEach((k, i) => {
            if (k) item[k] = row[i] || '';
        });
        item.type ||= 'Verb';
        if (item.type !== 'Verb') item.past = item.part = item.kind = '';
        const issue = row.length !== head.length ? 'Invalid row' : validate(item, seen);
        if (!issue) seen.push(item);
        return { item, issue };
    });
}
