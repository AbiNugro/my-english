export const day = (offset = 0, time = Date.now()) => {
    const date = new Date(time);
    date.setDate(date.getDate() + offset);
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-');
};
export const percent = (n, d) => (d ? Math.round((n / d) * 100) : 0);
export const accuracy = (w) => percent(w.correct, w.attempts);
export const status = (w) =>
    w.failed || (w.due && w.due <= Date.now())
        ? 'Needs Review'
        : w.run >= 5 && w.correct / w.attempts >= 0.8
          ? 'Mastered'
          : w.attempts
            ? 'Learning'
            : 'New';
export const stats = () => ({
    attempts: 0,
    correct: 0,
    wrong: 0,
    run: 0,
    failed: false,
    last: 0,
    due: 0,
    lastWrong: 0,
    learned: false,
});
export function practice(w, ok, now = Date.now()) {
    w.attempts++;
    w.last = now;
    w.failed = !ok;
    w.run = ok ? w.run + 1 : 0;
    if (ok) w.correct++;
    else {
        w.wrong++;
        w.lastWrong = now;
        w.learned = false;
    }
    w.due = now + (ok ? Math.min(w.run, 7) * 86400000 : 600000);
}
export function streaks(events) {
    const days = [...new Set(events.map((e) => day(0, e.time)))].sort();
    let longest = 0,
        current = 0,
        previous;
    for (const d of days) {
        current = previous === day(-1, d + 'T12:00') ? current + 1 : 1;
        longest = Math.max(longest, current);
        previous = d;
    }
    return [previous >= day(-1) ? current : 0, longest];
}
export const totals = (events) =>
    events.reduce(
        (a, e) => ({
            correct: a.correct + (e.correct || 0),
            count: a.count + (e.rows?.length || 0),
            seconds: a.seconds + e.seconds,
        }),
        { correct: 0, count: 0, seconds: 0 },
    );
