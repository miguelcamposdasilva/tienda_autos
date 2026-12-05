// Pruebas E2E con Selenium WebDriver (Chrome) sobre el laboratorio Docker (http://localhost:8080).
// Cada caso deja una captura en pruebas/evidencias/ciclo3/selenium como evidencia de ejecución.
// Uso:  cd pruebas/selenium && npm install && npm test
//       HEADLESS=0 npm test   -> ejecuta con el navegador visible
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const BASE = process.env.BASE_URL || 'http://localhost:8080';
const API = process.env.API_URL || 'http://localhost:3000';
const CAPTURAS = new URL('../evidencias/ciclo3/selenium/', import.meta.url);
const ESPERA = 10000;
const ADMIN = { email: 'admin@automarket.com', password: 'admin123' };
const SUFIJO = Date.now();

let driver;

const capturar = async (nombre) => {
    const png = await driver.takeScreenshot();
    writeFileSync(new URL(`${nombre}.png`, CAPTURAS), png, 'base64');
};
const ir = (ruta) => driver.get(`${BASE}${ruta}`);
const escribir = async (selector, texto) => {
    const campo = await driver.wait(until.elementLocated(By.css(selector)), ESPERA);
    await campo.clear();
    await campo.sendKeys(texto);
};
const textoDe = async (selector) => (await driver.wait(until.elementLocated(By.css(selector)), ESPERA)).getText();
const aceptarAlerta = async () => {
    await driver.wait(until.alertIsPresent(), ESPERA);
    const alerta = await driver.switchTo().alert();
    const texto = await alerta.getText();
    await alerta.accept();
    return texto;
};
const iniciarSesion = async ({ email, password }) => {
    await ir('/login');
    await escribir('#email', email);
    await escribir('#password', password);
    await driver.findElement(By.css('button[type="submit"]')).click();
};
const cerrarSesion = async () => {
    await ir('/');
    await driver.executeScript('localStorage.clear()');
};

describe('Automarket - pruebas E2E con Selenium WebDriver', () => {
    before(async () => {
        mkdirSync(CAPTURAS, { recursive: true });
        const opciones = new chrome.Options().windowSize({ width: 1366, height: 900 });
        if (process.env.HEADLESS !== '0') opciones.addArguments('--headless=new');
        driver = await new Builder().forBrowser('chrome').setChromeOptions(opciones).build();
    });

    after(async () => {
        await driver?.quit();
    });

    it('SEL-01 (CP-03) Login ADMIN válido redirige al panel de administración', async () => {
        await iniciarSesion(ADMIN);
        await driver.wait(until.urlContains('/admin'), ESPERA);
        const titulo = await textoDe('.admin-header');
        await capturar('SEL-01-login-admin');
        assert.equal(titulo, 'Gestión de Inventario');
        await cerrarSesion();
    });

    it('SEL-02 (CP-04) Login con contraseña incorrecta muestra mensaje genérico y no crea sesión', async () => {
        await iniciarSesion({ email: ADMIN.email, password: 'incorrecta' });
        const error = await textoDe('.error-msg');
        await capturar('SEL-02-login-invalido');
        assert.equal(error, 'Credenciales incorrectas');
        assert.equal(await driver.executeScript("return localStorage.getItem('automarket_user')"), null);
    });

    it('SEL-03 (CP-07) El filtro del catálogo por texto muestra solo vehículos Toyota', async () => {
        await ir('/catalogo');
        await driver.wait(until.elementsLocated(By.css('.product-card')), ESPERA);
        await escribir('#busqueda', 'toyota');
        await driver.sleep(300);
        const nombres = await Promise.all((await driver.findElements(By.css('.product-card h3'))).map(e => e.getText()));
        await capturar('SEL-03-filtro-catalogo');
        assert.ok(nombres.length > 0);
        assert.ok(nombres.every(n => /toyota/i.test(n)), `resultados: ${nombres.join(', ')}`);
    });

    it('SEL-04 (CP-09 / LEG-02) Agregar un vehículo al carrito muestra el total en CLP', async () => {
        await ir('/');
        await driver.executeScript("localStorage.removeItem('carrito')");
        await ir('/catalogo');
        const tarjeta = await driver.wait(until.elementLocated(By.xpath("//article[contains(@class,'product-card')][.//h3[contains(.,'Corolla')]]")), ESPERA);
        await tarjeta.findElement(By.css('.btn-add-cart')).click();
        await ir('/carrito');
        const cuerpo = await textoDe('.admin-table');
        await capturar('SEL-04-carrito-clp');
        assert.match(cuerpo, /\$18\.990\.000/);
    });

    it('SEL-05 (CP-10) El carrito no permite superar el stock disponible (Ferrari Roma, stock 1)', async () => {
        await ir('/');
        await driver.executeScript("localStorage.removeItem('carrito')");
        await ir('/catalogo');
        const tarjeta = await driver.wait(until.elementLocated(By.xpath("//article[contains(@class,'product-card')][.//h3[contains(.,'Roma')]]")), ESPERA);
        const boton = await tarjeta.findElement(By.css('.btn-add-cart'));
        for (let i = 0; i < 3; i++) await boton.click();
        const cantidad = await driver.executeScript("return JSON.parse(localStorage.getItem('carrito'))[0].qty");
        await ir('/carrito');
        await capturar('SEL-05-carrito-stock');
        assert.ok(cantidad <= 1, `cantidad en el carrito: ${cantidad} (stock disponible: 1)`);
    });

    it('SEL-06 (CP-13 / LEG-01) La cotización exige consentimiento y queda registrada en el backend', async () => {
        await ir('/cotizar');
        await escribir('#nombre', 'Ana Selenium');
        await escribir('#email', 'ana.selenium@mail.com');
        await escribir('#celular', '912345678');
        await escribir('#autoDeseado', 'SUV Familiar');
        await escribir('#sucursal', 'Providencia');
        await driver.findElement(By.css('button[type="submit"]')).click();
        // Sin marcar la casilla, el navegador bloquea el envío (campo requerido)
        const valido = await driver.executeScript("return document.querySelector('#consentimiento').checkValidity()");
        assert.equal(valido, false);

        await driver.findElement(By.css('#consentimiento')).click();
        await driver.findElement(By.css('button[type="submit"]')).click();
        const exito = await textoDe('.success-msg');
        await capturar('SEL-06-cotizacion-registrada');
        assert.match(exito, /fue registrada/);
    });

    it('SEL-07 (CP-01 / LEG-01) Registro de usuario con consentimiento expreso', async () => {
        await ir('/registro');
        await escribir('#nombre', 'Usuario Selenium');
        await escribir('#email', `selenium.${SUFIJO}@mail.com`);
        await escribir('#password', 'clave123');
        await escribir('#confirmar', 'clave123');
        await driver.findElement(By.css('#consentimiento')).click();
        await capturar('SEL-07-registro-consentimiento');
        await driver.findElement(By.css('button[type="submit"]')).click();
        const texto = await aceptarAlerta();
        await driver.wait(until.urlContains('/login'), ESPERA);
        assert.match(texto, /Cuenta creada/);
    });

    it('SEL-08 (LEG-03) El titular consulta sus datos en "Mi cuenta"', async () => {
        await iniciarSesion({ email: `selenium.${SUFIJO}@mail.com`, password: 'clave123' });
        await driver.wait(until.urlIs(`${BASE}/`), ESPERA);
        await ir('/mi-cuenta');
        const tarjeta = await driver.wait(until.elementLocated(By.xpath("//p[contains(.,'Correo:')]")), ESPERA);
        const texto = await tarjeta.getText();
        await capturar('SEL-08-mi-cuenta');
        assert.match(texto, new RegExp(`selenium.${SUFIJO}@mail.com`));
        await cerrarSesion();
    });

    it('SEL-09 (CP-12) El panel rechaza un vehículo con precio negativo (validación en servidor)', async () => {
        await iniciarSesion(ADMIN);
        await driver.wait(until.urlContains('/admin'), ESPERA);
        await escribir('input[name="marca"]', 'Test');
        await escribir('input[name="modelo"]', 'Selenium');
        await escribir('input[name="annio"]', '1800');
        await escribir('input[name="precio"]', '-5000');
        await escribir('input[name="stock"]', '-3');
        await capturar('SEL-09-admin-datos-invalidos');
        await driver.findElement(By.css('.btn-save')).click();
        const texto = await aceptarAlerta();
        assert.match(texto, /precio debe ser un entero mayor a 0/);
        await cerrarSesion();
    });

    it('SEL-10 (SEG-05) Tras 5 intentos fallidos la cuenta queda bloqueada temporalmente', async () => {
        const email = `selenium.${SUFIJO}@mail.com`;
        for (let i = 1; i <= 6; i++) {
            await iniciarSesion({ email, password: `mala${i}` });
            await driver.wait(until.elementLocated(By.css('.error-msg')), ESPERA);
            await driver.sleep(200);
        }
        const error = await textoDe('.error-msg');
        await capturar('SEL-10-bloqueo-fuerza-bruta');
        assert.match(error, /bloqueada temporalmente/);
    });

    after(async () => {
        // Limpieza de los datos creados por la suite (entorno de laboratorio)
        const login = await fetch(`${API}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(ADMIN)
        }).catch(() => null);
        if (!login?.ok) return;
        const { token } = await login.json();
        const autos = await (await fetch(`${API}/api/autos`)).json();
        for (const auto of autos.filter(a => a.marca === 'Test')) {
            await fetch(`${API}/api/autos/${auto.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
        }
    });
});
