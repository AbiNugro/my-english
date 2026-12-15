import { stats, practice } from './progress';
import { directions, types, question } from './quizEngine';
export const defaults = {
    name: 'Alex Morgan',
    language: 'English',
    theme: 'System',
    direction: directions[0],
    type: types[0],
    amount: 10,
    daily: 10,
    target: 2,
    sound: false,
    feedback: true,
};
const source = `Explore|Menjelajahi|Explored|Explored|We explore the city on foot.
Brave|Berani|Adjective
Discover|Menemukan|Discovered|Discovered
Journey|Perjalanan|Noun
Quickly|Dengan cepat|Adverb
Achieve|Mencapai|Achieved|Achieved|You can achieve your goals with practice.
Write|Menulis|Wrote|Written|I write a journal every day.
Speak|Berbicara|Spoke|Spoken|We speak English at home.
Understand|Memahami|Understood|Understood
Remember|Mengingat|Remembered|Remembered
Forget|Melupakan|Forgot|Forgotten
Improve|Meningkatkan|Improved|Improved|Reading can improve your vocabulary.
Go|Pergi|Went|Gone
Eat|Makan|Ate|Eaten
Learn|Belajar|Learned|Learned
Carry|Membawa|Carried|Carried
Build|Membangun|Built|Built
Grow|Tumbuh|Grew|Grown
Take|Mengambil|Took|Taken
Give|Memberi|Gave|Given
Hold|Memegang|Held|Held
Run|Berlari|Ran|Run
Walk|Berjalan|Walked|Walked
Ask|Bertanya|Asked|Asked
Answer|Menjawab|Answered|Answered
Drink|Minum|Drank|Drunk
Sleep|Tidur|Slept|Slept
Choose|Memilih|Chose|Chosen
Think|Berpikir|Thought|Thought
Teach|Mengajar|Taught|Taught
Study|Mempelajari|Studied|Studied
Listen|Mendengarkan|Listened|Listened
Open|Membuka|Opened|Opened
Close|Menutup|Closed|Closed
Wait|Menunggu|Waited|Waited
Enjoy|Menikmati|Enjoyed|Enjoyed
Promise|Berjanji|Promised|Promised
Believe|Percaya|Believed|Believed
Begin|Memulai|Began|Begun
Break|Memecahkan|Broke|Broken
Bring|Membawakan|Brought|Brought
Buy|Membeli|Bought|Bought
Catch|Menangkap|Caught|Caught
Drive|Mengemudi|Drove|Driven
Feel|Merasa|Felt|Felt
Meet|Bertemu|Met|Met
Leave|Meninggalkan|Left|Left
Keep|Menyimpan|Kept|Kept`;
export function initial(sample = true) {
    const state = { words: [], events: [], prefs: { ...defaults }, daily: {} };
    if (!sample) return state;
    const now = Date.now(),
        hour = 3600000;
    state.words = source.split('\n').map((line, i) => {
        const [word, meaning, v2, part = '', example = ''] = line.split('|');
        return {
            ...stats(),
            id: 's' + i,
            word,
            meaning,
            example,
            part,
            past: part ? v2 : '',
            type: part ? 'Verb' : v2,
            kind: part ? (v2.endsWith('ed') ? 'Regular' : 'Irregular') : '',
            level: ['Easy', 'Medium', 'Hard'][i % 3],
            sample: true,
            created: now - (i < 6 ? i * 2 : 170 + i * 9) * hour,
        };
    });
    const pool = state.words.slice(6);
    [16, 25, 12, 20, 30, 20, 10].forEach((n, i) => {
        const time = now - (6 - i) * 24 * hour;
        const config = { type: types[i % 2], direction: directions[i % 3] };
        const rows = Array.from({ length: n }, (_, j) => {
            const word = pool[j < 10 ? j : 10 + ((j - 10 + i * 4) % 32)];
            const q = question(word, pool, {
                ...config,
                direction: config.direction === directions[2] ? directions[j % 2] : config.direction,
            });
            const ok = (j >= 3 && j % 7 !== 5) || j === 5;
            practice(word, ok, time);
            return {
                ...q,
                ok,
                answer: ok
                    ? q.valid[0]
                    : (q.options?.find((value) => !q.valid.includes(value)) ??
                      (q.direction === directions[0] ? 'Melihat' : 'Look')),
            };
        });
        state.events.unshift({
            sample: true,
            time,
            seconds: n * 9,
            rows,
            correct: rows.filter((r) => r.ok).length,
            ...config,
        });
        for (let k = 0; k < [8, 14, 6, 12, 17, 9, 6][i]; k++)
            state.events.unshift({ sample: true, time, seconds: 12, review: pool[k].id });
    });
    state.daily = { date: new Date().toDateString(), id: 's5' };
    return state;
}
