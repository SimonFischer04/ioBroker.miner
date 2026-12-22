// Adds a WhatToMine service (coin: Bitcoin, the default) for the given miner through the device manager's
// "Add new device" form.
//   node add-whattomine-service.js [name] [miner name] [electricity price]
const path = require('path');
const { openDeviceManager } = require(path.join(__dirname, 'admin.js'));

(async () => {
    const [name = 'WhatToMine BTC', miner = 'Avalon Nano 3S', price = '0.1'] = process.argv.slice(2);
    const { browser, page } = await openDeviceManager({ scale: 2 });
    try {
        // the "+" in the device manager toolbar
        await page.mouse.click(343, 139);
        const dialog = page.getByRole('dialog');
        await dialog.waitFor();
        await dialog.getByRole('combobox').first().click();
        await page.getByRole('option', { name: 'Service', exact: true }).click();
        await page.waitForTimeout(600);
        // comboboxes: Category, Service, Coin, Miners, ...
        await dialog.getByRole('combobox').nth(3).click();
        await page.getByRole('option', { name: miner }).click();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(600);
        // text boxes: id (generated), Name
        await dialog.getByRole('textbox').nth(1).fill(name);
        await dialog.getByLabel('Electricity price').fill(price);
        if (process.env.SCREENSHOT) {
            await page.screenshot({ path: process.env.SCREENSHOT });
        }
        await dialog.getByRole('button', { name: 'OK' }).click();
        await page.waitForTimeout(5000);
        console.log(
            (await page.locator('body').innerText()).includes(name)
                ? `added "${name}"`
                : 'device not shown, check the admin log',
        );
    } finally {
        await browser.close();
    }
})();
