import { test, expect } from '@playwright/test';

test.use({ baseURL: process.env.FRONTEND_URL || 'http://127.0.0.1:8000' });
test.beforeEach(async ({ page }) => {
    page.on('pageerror', (error) => {
        throw error;
    });
    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();
});
const action = (p, name) =>
    p
        .locator('[data-action="' + name + '"]')
        .first()
        .click();
const nav = (p, name) => p.locator('nav a[href="#' + name + '"]').click();
const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('me.state.v1')));
async function setupQuiz(p, type = 'Written Answer', count = 1) {
    await nav(p, 'Quiz');
    await p.locator('.tabs label').filter({ hasText: type }).click();
    await p.selectOption('[name=amount]', 'Custom');
    await p.fill('[name=count]', String(count));
    await p.uncheck('[name=shuffle]');
}
test('vocabulary validates, persists and supports filters and deletion', async ({ page: p }) => {
    await nav(p, 'Vocabulary');
    await action(p, 'add');
    await p.fill('[name=word]', ' write ');
    await p.fill('[name=meaning]', 'Menulis');
    await p.click('#editor .primary');
    await expect(p.locator('#editor .error')).toContainText('already exists');
    await p.fill('[name=word]', 'Dance');
    await p.fill('[name=meaning]', 'Menari');
    await p.click('#editor summary');
    await p.selectOption('#editor [name=type]', 'Noun');
    await expect(p.locator('#verbs')).toBeHidden();
    await p.selectOption('#editor [name=type]', 'Verb');
    await p.click('[name=again]');
    await expect(p.locator('[name=word]')).toHaveValue('');
    await p.keyboard.press('Escape');
    await p.reload();
    await p.fill('[name=query]', 'dance');
    await expect(p.locator('tbody tr')).toHaveCount(1);
    await p.locator('[data-action^="edit:"]').first().click();
    await p.fill('[name=word]', 'Dancing');
    await p.click('#editor .primary');
    await p.selectOption('[name=sort]', 'Alphabetical A–Z');
    await expect(p.locator('.word').first()).toHaveText('Achieve');
    await action(p, 'next');
    await action(p, 'prev');
    await p.fill('[name=query]', 'Dancing');
    await p.check('[name=all]');
    await action(p, 'delete');
    await action(p, 'confirm');
    expect((await state(p)).words).toHaveLength(48);
});
test('written answer accepts case and spaces, preserves score and schedules review', async ({ page: p }) => {
    await setupQuiz(p, 'Written Answer', 2);
    await p.click('#config button');
    await p.fill('[name=answer]', '  MENJELAJAHI ');
    await p.keyboard.press('Enter');
    await expect(p.locator('.feedback')).toContainText('Correct');
    await p.keyboard.press('Enter');
    await p.fill('[name=answer]', 'beran');
    await p.keyboard.press('Enter');
    await expect(p.locator('.feedback')).toContainText('Incorrect');
    await p.keyboard.press('Enter');
    await expect(p.locator('.prompt')).toHaveText('1 / 2');
    await action(p, 'mistakes');
    await action(p, 'flip');
    await action(p, 'rate:Good');
    await expect(p.locator('main')).toContainText('Review complete');
    const { words } = await state(p);
    expect(words[0].correct).toBe(1);
    expect(words[1].wrong).toBe(1);
    expect(words[1].due - words[1].last).toBe(259200000);
});
test('quiz bounds, verb forms and exit confirmation', async ({ page: p }) => {
    await setupQuiz(p, 'Verb Forms', 99);
    await p.click('#config button');
    await expect(p.locator('#config .error')).toContainText('fewer');
    await p.fill('[name=count]', '1');
    await p.click('#config button');
    await action(p, 'exit');
    await p.keyboard.press('Escape');
    await p.fill('[name=past]', 'explored');
    await p.fill('[name=part]', 'explored');
    await p.keyboard.press('Enter');
    await expect(p.locator('.feedback')).toContainText('Correct');
    await p.keyboard.press('Enter');
    await action(p, 'retry');
    await action(p, 'exit');
    await action(p, 'confirm');
    await expect(p.locator('#config')).toBeVisible();
});
test('reset, empty state, import validation, alternatives and preferences', async ({ page: p }) => {
    await nav(p, 'Settings');
    await action(p, 'wipe');
    await action(p, 'confirm');
    await nav(p, 'Dashboard');
    await expect(p.locator('main')).toContainText('Add your first word');
    await nav(p, 'Settings');
    await p.setInputFiles('#file', {
        name: 'test.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from(
            'English Word,Indonesian Meaning,Alternative Meanings\nTake,Mengambil,Ambil\nTake,X,Y\n',
        ),
    });
    await expect(p.locator('dialog')).toContainText('already exists');
    await action(p, 'apply');
    await setupQuiz(p, 'Multiple Choice');
    await p.click('#config button');
    await expect(p.locator('#config .error')).toContainText('Written Answer');
    await p.locator('.tabs label').filter({ hasText: 'Written Answer' }).click();
    await p.click('#config button');
    await p.fill('[name=answer]', 'ambil');
    await p.keyboard.press('Enter');
    await expect(p.locator('.feedback')).toContainText('Correct');
    await p.keyboard.press('Enter');
    await nav(p, 'Settings');
    await p.selectOption('[name=language]', 'Bahasa Indonesia');
    await p.locator('.tabs label').filter({ hasText: 'Dark' }).click();
    await p.fill('[name=name]', 'Ayu');
    await p.click('#prefs button');
    await p.reload();
    await expect(p.locator('html')).toHaveClass(/dark/);
    await expect(p.locator('h1')).toHaveText('Pengaturan');
    await nav(p, 'Dashboard');
    await expect(p.locator('h1')).toContainText('Ayu');
});
test('responsive routes have no horizontal scrolling', async ({ page: p }) => {
    for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
        await p.setViewportSize({ width, height: width === 768 ? 390 : 844 });
        for (const name of ['Dashboard', 'Vocabulary', 'Quiz', 'Review', 'Progress', 'Settings']) {
            await p.locator('nav a[href="#' + name + '"]').evaluate((el) => el.click());
            await expect(p.getByTestId(name)).toBeVisible();
            expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        }
    }
});
test('timer skips once and history reopens the saved result', async ({ page: p }) => {
    await p.clock.install();
    await setupQuiz(p, 'Multiple Choice');
    await p.click('#config summary');
    await p.selectOption('[name=timer]', '15');
    await p.click('#config button');
    await expect(p.locator('.choice')).toHaveCount(4);
    await p.clock.fastForward(16000);
    await expect(p.locator('.feedback')).toContainText('Skipped');
    await p.click('#question button.primary');
    await nav(p, 'Progress');
    await p.locator('[data-action^="history:"]').first().click();
    await expect(p.locator('.prompt')).toHaveText('0 / 1');
    await expect(p.locator('main')).toContainText('1 Skipped');
});
test('direct review route, keyboard reveal, due time and daily word persistence', async ({ page: p }) => {
    const daily = await p.locator('.daily h3').innerText();
    await p.goto('/#Review');
    await p.reload();
    await p.locator('.flash').press('Enter');
    await action(p, 'rate:Easy');
    const w = (await state(p)).words.find((word) => word.id === 's6');
    expect(w.due - w.last).toEqual(604800000);
    await nav(p, 'Dashboard');
    await expect(p.locator('.daily h3')).toHaveText(daily);
    await action(p, 'add');
    await expect(p.locator('[name=word]')).toBeFocused();
    await p.keyboard.press('Escape');
    await expect(p.locator('[data-action=add]').first()).toBeFocused();
});
test('reverse translation reaches mastery and an error takes priority', async ({ page: p }) => {
    await setupQuiz(p, 'Written Answer');
    await p.selectOption('[name=direction]', 'Indonesian to English');
    await p.click('#config button');
    for (let i = 0; i < 6; i++) {
        await expect(p.locator('.prompt')).toHaveText('Menjelajahi');
        await p.fill('[name=answer]', i === 5 ? 'wrong' : 'Explore');
        await p.keyboard.press('Enter');
        await p.keyboard.press('Enter');
        if (i === 4) {
            await nav(p, 'Vocabulary');
            await expect(p.locator('tbody tr').first()).toContainText('Mastered');
            await nav(p, 'Progress');
            await p.locator('[data-action^="history:"]').first().click();
        }
        if (i !== 5) await action(p, 'retry');
    }
    await nav(p, 'Vocabulary');
    await expect(p.locator('tbody tr').first()).toContainText('Needs Review');
    await p.click('#filters summary');
    await p.selectOption('[name=status]', 'Mastered');
    await expect(p.locator('tbody')).not.toContainText('Explore');
    await p.fill('[name=query]', 'zyyyzz');
    await expect(p.locator('#results')).toContainText('No matching words');
});
test('mobile CSV and JSON export, sample removal and reduced motion', async ({ page: p }) => {
    await p.setViewportSize({ width: 320, height: 640 });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.click('header a[href="#Settings"]');
    for (const name of ['csv', 'json']) {
        const download = p.waitForEvent('download');
        await action(p, name);
        expect((await download).suggestedFilename()).toMatch(new RegExp(name + '$'));
    }
    await action(p, 'samples');
    await expect(p.locator('dialog')).toBeInViewport();
    await action(p, 'confirm');
    await nav(p, 'Vocabulary');
    await action(p, 'add');
    await expect(p.locator('dialog')).toHaveCSS('animation-name', 'none');
    await p.fill('[name=word]', '<script>');
    await p.fill('[name=meaning]', 'Tulisan');
    await p.click('#editor .primary');
    await expect(p.locator('tbody tr')).toHaveCount(1);
    await expect(p.locator('.word')).toHaveText('<script>');
});
