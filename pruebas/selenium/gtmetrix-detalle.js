// Inspecciona el reporte de GTmetrix: enlaces de descarga (HAR) y filas del waterfall.
import { Builder, By } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const REPORTE = process.argv[2];
const opciones = new chrome.Options().windowSize({ width: 1400, height: 1100 })
    .addArguments('--headless=new', '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
const driver = await new Builder().forBrowser('chrome').setChromeOptions(opciones).build();
try {
    await driver.get(`${REPORTE}#waterfall`);
    await driver.sleep(8000);
    const enlaces = await driver.executeScript(
        "return [...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => /har|pdf|download|resources|screenshot|video/i.test(h))");
    console.log('ENLACES', JSON.stringify([...new Set(enlaces)], null, 1));
    const filas = await driver.executeScript(
        "return [...document.querySelectorAll('[class*=waterfall] tr, .net-row, table tr')].map(t => t.innerText.replace(/\\s+/g,' ').trim()).filter(Boolean).slice(0,40)");
    console.log('FILAS', JSON.stringify(filas, null, 1));
} finally {
    await driver.quit();
}
