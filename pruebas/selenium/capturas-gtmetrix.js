// Captura las pestañas de un reporte público de GTmetrix y extrae su texto.
// Uso: cd pruebas/selenium && node capturas-gtmetrix.js <url-del-reporte>
import { mkdirSync, writeFileSync } from 'node:fs';
import { Builder } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const REPORTE = process.argv[2];
const SALIDA = new URL('../evidencias/ciclo3/gtmetrix/', import.meta.url);
mkdirSync(SALIDA, { recursive: true });

const opciones = new chrome.Options().windowSize({ width: 1400, height: 1100 })
    .addArguments('--headless=new', '--disable-blink-features=AutomationControlled',
        '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
const driver = await new Builder().forBrowser('chrome').setChromeOptions(opciones).build();

try {
    for (const pestana of ['summary', 'performance', 'structure', 'waterfall']) {
        await driver.get(`${REPORTE}#${pestana}`);
        await driver.sleep(7000);
        // Cierra el aviso de cookies y la ventana "Save this Report" para que no tapen la captura
        await driver.executeScript(`
            for (const b of document.querySelectorAll('button, a')) {
                if (/^(Accept|Close)$/.test(b.innerText.trim())) b.click();
            }`);
        await driver.sleep(1000);
        writeFileSync(new URL(`gtmetrix-${pestana}.png`, SALIDA), await driver.takeScreenshot(), 'base64');
        const texto = await driver.executeScript('return document.body.innerText');
        writeFileSync(new URL(`gtmetrix-${pestana}.txt`, SALIDA), texto);
        console.log(pestana, (await driver.getTitle()), texto.length);
    }
} finally {
    await driver.quit();
}
