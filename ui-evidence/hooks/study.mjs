export default async function prepare({ page, screen }) {
    const action = (name) =>
        page
            .locator('[data-action="' + name + '"]')
            .first()
            .click();
    if (screen.id === 'dark') await action('theme');
    if (screen.id === 'add') await action('add');
    if (['session', 'results'].includes(screen.id)) {
        await page.selectOption('[name=amount]', '5');
        await page.uncheck('[name=shuffle]');
        await page.locator('#config button').click();
        if (screen.id === 'results') {
            for (const meaning of ['Menjelajahi', 'Berani', 'Menemukan', 'Perjalanan', null]) {
                if (meaning) {
                    await page.locator('.choice').filter({ hasText: meaning }).first().click();
                    await page.locator('#question button.primary').click();
                } else await action('skip');
                await page.locator('#question button.primary').click();
            }
        }
    }
}
