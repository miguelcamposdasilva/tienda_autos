// Genera las capturas de los reportes de herramientas (SonarQube, ZAP, JMeter, Lighthouse) del ciclo 3.
// Uso: cd pruebas/selenium && SONAR_PASS=<clave> node capturas-evidencias.js
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const EVID = new URL('../evidencias/ciclo3/', import.meta.url);
const SALIDA = new URL('capturas/', EVID);
const archivo = (ruta) => pathToFileURL(fileURLToPath(new URL(ruta, EVID))).href;
const SONAR = process.env.SONAR_URL || 'http://localhost:9000';

const capturas = [
    { nombre: 'zap-baseline-web', url: archivo('zap/zap-baseline-web.html') },
    { nombre: 'zap-baseline-web-eval2', url: archivo('zap/zap-baseline-web-eval2.html') },
    { nombre: 'zap-api-activo', url: archivo('zap/zap-api-activo.html') },
    { nombre: 'zap-api-activo-antes', url: archivo('zap/zap-api-activo-antes.html') },
    { nombre: 'zap-api-activo-eval2', url: archivo('zap/zap-api-activo-eval2.html') },
    { nombre: 'jmeter-carga-nominal', url: archivo('jmeter/carga-nominal/index.html'), espera: 2500 },
    { nombre: 'jmeter-estres-600', url: archivo('jmeter/estres-600/index.html'), espera: 2500 },
    { nombre: 'jmeter-estres-600-tiempos', url: archivo('jmeter/estres-600/content/pages/OverTime.html'), espera: 3000 },
    { nombre: 'lighthouse-home', url: archivo('lighthouse/lighthouse-home.report.html'), espera: 2500 },
    { nombre: 'lighthouse-login', url: archivo('lighthouse/lighthouse-login.report.html'), espera: 2500 },
    { nombre: 'lighthouse-catalogo', url: archivo('lighthouse/lighthouse-catalogo.report.html'), espera: 2500 },
    { nombre: 'lighthouse-cotizar', url: archivo('lighthouse/lighthouse-cotizar.report.html'), espera: 2500 }
];

mkdirSync(SALIDA, { recursive: true });
const opciones = new chrome.Options().windowSize({ width: 1400, height: 1000 }).addArguments('--headless=new', '--allow-file-access-from-files');
const driver = await new Builder().forBrowser('chrome').setChromeOptions(opciones).build();

const guardar = async (nombre) => {
    writeFileSync(new URL(`${nombre}.png`, SALIDA), await driver.takeScreenshot(), 'base64');
    console.log('captura', nombre);
};

try {
    for (const c of capturas) {
        await driver.get(c.url);
        await driver.sleep(c.espera || 1200);
        await guardar(c.nombre);
    }

    if (process.env.SONAR_PASS) {
        await driver.get(`${SONAR}/sessions/new`);
        await driver.wait(until.elementLocated(By.css('input[name="login"], #login-input')), 20000).sendKeys('admin');
        await driver.findElement(By.css('input[name="password"], #password-input')).sendKeys(process.env.SONAR_PASS);
        await driver.findElement(By.css('button[type="submit"]')).click();
        await driver.sleep(4000);
        for (const [nombre, ruta] of [
            ['sonarqube-overview', '/dashboard?id=automarket&codeScope=overall'],
            ['sonarqube-issues', '/project/issues?id=automarket&issueStatuses=OPEN%2CCONFIRMED&impactSoftwareQualities=RELIABILITY%2CSECURITY'],
            ['sonarqube-medidas', '/component_measures?id=automarket']
        ]) {
            await driver.get(`${SONAR}${ruta}`);
            await driver.sleep(6000);
            await guardar(nombre);
        }
    }
} finally {
    await driver.quit();
}
