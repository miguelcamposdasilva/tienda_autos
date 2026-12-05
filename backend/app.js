// backend/app.js
// Define la aplicación Express. Recibe la conexión a BD como parámetro
// para poder reemplazarla por un mock en las pruebas unitarias.
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const BCRYPT_ROUNDS = 10;
const TOKEN_EXPIRA = '2h';
const ORIGENES_PERMITIDOS = ['http://localhost:8080', 'http://localhost:5173'];
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CELULAR_VALIDO = /^(\+?56)?9\d{8}$/;

// Reglas de negocio del inventario (REQ-FUNC-09): devuelve la lista de errores
export function validarAuto({ marca, modelo, annio, precio, stock }) {
    const errores = [];
    const anioMax = new Date().getFullYear() + 1;
    if (typeof marca !== 'string' || !marca.trim() || marca.length > 50) errores.push('marca es obligatoria (máx. 50 caracteres)');
    if (typeof modelo !== 'string' || !modelo.trim() || modelo.length > 50) errores.push('modelo es obligatorio (máx. 50 caracteres)');
    if (!Number.isInteger(Number(annio)) || annio === '' || Number(annio) < 1950 || Number(annio) > anioMax) errores.push(`annio debe estar entre 1950 y ${anioMax}`);
    if (!Number.isInteger(Number(precio)) || precio === '' || Number(precio) <= 0) errores.push('precio debe ser un entero mayor a 0');
    if (!Number.isInteger(Number(stock)) || stock === '' || Number(stock) < 0) errores.push('stock debe ser un entero mayor o igual a 0');
    return errores;
}

export function createApp(db, {
    jwtSecret,
    corsOrigins = ORIGENES_PERMITIDOS,
    maxIntentos = 5,
    ventanaMs = 15 * 60 * 1000,
    logger = console
}) {
    const app = express();

    // --- CONFIGURACIÓN SEGURA (REQ-SEG-07) ---
    app.disable('x-powered-by');
    app.use((req, res, next) => {
        res.set({
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
            'Referrer-Policy': 'no-referrer',
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
            'Cache-Control': 'no-store',
            'Cross-Origin-Resource-Policy': 'same-origin'
        });
        next();
    });
    // Solo los orígenes propios pueden consumir la API desde el navegador
    app.use(cors({ origin: corsOrigins }));
    app.use(bodyParser.json({ limit: '20kb' }));

    // Errores internos: el detalle queda en el log del servidor, nunca en la respuesta (REQ-SEG-06)
    const fallaInterna = (res, err) => {
        logger.error('[API] Error interno:', err?.code || err);
        res.status(500).json({ message: 'Error interno del servidor' });
    };

    // --- MIDDLEWARE DE SEGURIDAD ---

    // Valida el token JWT enviado en "Authorization: Bearer <token>"
    const requireAuth = (req, res, next) => {
        const [tipo, token] = (req.headers.authorization || '').split(' ');
        if (tipo !== 'Bearer' || !token) {
            return res.status(401).json({ message: "Autenticación requerida" });
        }
        try {
            req.user = jwt.verify(token, jwtSecret);
            next();
        } catch {
            res.status(401).json({ message: "Token inválido o expirado" });
        }
    };

    // El rol se toma del token firmado por el servidor, no de lo que envíe el cliente
    const requireAdmin = (req, res, next) => {
        if (req.user.role !== 'ADMIN') {
            return res.status(403).json({ message: "Acceso denegado: se requiere rol ADMIN" });
        }
        next();
    };

    // Límite de intentos fallidos por cuenta (REQ-SEG-05): 5 fallos en 15 minutos bloquean la cuenta
    const intentosFallidos = new Map();
    const bloqueoRestante = (clave) => {
        const registro = intentosFallidos.get(clave);
        if (!registro) return 0;
        const restante = registro.inicio + ventanaMs - Date.now();
        if (restante <= 0) {
            intentosFallidos.delete(clave);
            return 0;
        }
        return registro.cantidad >= maxIntentos ? restante : 0;
    };
    const registrarFallo = (clave) => {
        const registro = intentosFallidos.get(clave);
        if (registro && registro.inicio + ventanaMs > Date.now()) {
            registro.cantidad++;
        } else {
            intentosFallidos.set(clave, { cantidad: 1, inicio: Date.now() });
        }
    };

    // --- RUTAS DE AUTENTICACIÓN ---

    app.post('/api/login', (req, res) => {
        const { email, password } = req.body;
        const clave = String(email).toLowerCase();

        const restante = bloqueoRestante(clave);
        if (restante > 0) {
            res.set('Retry-After', String(Math.ceil(restante / 1000)));
            return res.status(429).json({ message: "Cuenta bloqueada temporalmente por intentos fallidos. Intenta más tarde." });
        }

        const sql = "SELECT * FROM users WHERE email = ?";

        db.query(sql, [email], async (err, result) => {
            if (err) return fallaInterna(res, err);

            const user = result[0];
            // Se compara contra el hash almacenado (bcrypt)
            const valido = user && typeof password === 'string' && await bcrypt.compare(password, user.password);
            if (!valido) {
                registrarFallo(clave);
                return res.status(401).json({ message: "Credenciales incorrectas" });
            }

            intentosFallidos.delete(clave);
            const token = jwt.sign({ id: user.id, role: user.role }, jwtSecret, { expiresIn: TOKEN_EXPIRA });
            res.json({
                message: "Login OK",
                token,
                user: { id: user.id, nombre: user.nombre, email: user.email, role: user.role }
            });
        });
    });

    app.post('/api/register', async (req, res) => {
        const { nombre, email, password, consentimiento } = req.body;
        if (typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ message: "La contraseña debe tener al menos 6 caracteres" });
        }
        if (typeof email !== 'string' || !EMAIL_VALIDO.test(email) || email.length > 100) {
            return res.status(400).json({ message: "El correo electrónico no es válido" });
        }
        if (typeof nombre !== 'string' || !nombre.trim() || nombre.length > 100) {
            return res.status(400).json({ message: "El nombre es obligatorio (máx. 100 caracteres)" });
        }
        // Ley 19.628 / Ley 21.719: el tratamiento de datos requiere consentimiento expreso
        if (consentimiento !== true) {
            return res.status(400).json({ message: "Debes aceptar la política de privacidad" });
        }
        // La contraseña nunca se guarda en texto plano
        const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        // Forzamos rol USER y registramos la fecha del consentimiento
        const sql = "INSERT INTO users (nombre, email, password, role, consentimiento_en) VALUES (?, ?, ?, 'USER', NOW())";

        db.query(sql, [nombre, email, hash], (err, result) => {
            if (err?.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: "El correo ya está registrado" });
            if (err) return fallaInterna(res, err);
            res.json({ message: "Registro exitoso" });
        });
    });

    // --- DERECHOS DEL TITULAR (Ley 21.719): acceso, rectificación y supresión ---

    app.get('/api/me', requireAuth, (req, res) => {
        const sql = "SELECT id, nombre, email, role, consentimiento_en FROM users WHERE id = ?";
        db.query(sql, [req.user.id], (err, result) => {
            if (err) return fallaInterna(res, err);
            if (result.length === 0) return res.status(404).json({ message: "Cuenta no encontrada" });
            res.json(result[0]);
        });
    });

    app.put('/api/me', requireAuth, (req, res) => {
        const { nombre } = req.body;
        if (typeof nombre !== 'string' || nombre.trim().length < 3 || nombre.length > 100) {
            return res.status(400).json({ message: "El nombre debe tener entre 3 y 100 caracteres" });
        }
        db.query("UPDATE users SET nombre = ? WHERE id = ?", [nombre.trim(), req.user.id], (err) => {
            if (err) return fallaInterna(res, err);
            res.json({ message: "Datos actualizados" });
        });
    });

    app.delete('/api/me', requireAuth, (req, res) => {
        if (req.user.role === 'ADMIN') {
            return res.status(403).json({ message: "La cuenta administradora no puede eliminarse desde este servicio" });
        }
        db.query("DELETE FROM users WHERE id = ?", [req.user.id], (err) => {
            if (err) return fallaInterna(res, err);
            res.json({ message: "Cuenta y datos personales eliminados" });
        });
    });

    // --- COTIZACIONES (REQ-FUNC-10) ---

    app.post('/api/cotizaciones', (req, res) => {
        const { nombre, email, celular, autoDeseado, sucursal, consentimiento } = req.body;
        const errores = [];
        // Los largos máximos coinciden con las columnas de la tabla (hallazgo ZAP: ER_DATA_TOO_LONG)
        if (typeof nombre !== 'string' || nombre.trim().length < 3 || nombre.length > 100) errores.push('nombre debe tener entre 3 y 100 caracteres');
        if (typeof email !== 'string' || !EMAIL_VALIDO.test(email) || email.length > 100) errores.push('email no es válido');
        if (typeof celular !== 'string' || !CELULAR_VALIDO.test(celular.replace(/\s/g, ''))) errores.push('celular debe tener el formato 9XXXXXXXX');
        if (typeof autoDeseado !== 'string' || !autoDeseado.trim() || autoDeseado.length > 100) errores.push('autoDeseado es obligatorio (máx. 100 caracteres)');
        if (typeof sucursal !== 'string' || !sucursal.trim() || sucursal.length > 50) errores.push('sucursal es obligatoria (máx. 50 caracteres)');
        if (consentimiento !== true) errores.push('debes aceptar la política de privacidad');
        if (errores.length > 0) {
            return res.status(400).json({ message: "Datos de cotización inválidos", errores });
        }

        const sql = "INSERT INTO cotizaciones (nombre, email, celular, auto_deseado, sucursal, consentimiento_en) VALUES (?, ?, ?, ?, ?, NOW())";
        db.query(sql, [nombre.trim(), email, celular.replace(/\s/g, ''), autoDeseado.trim(), sucursal.trim()], (err, result) => {
            if (err) return fallaInterna(res, err);
            res.status(201).json({ message: "Cotización registrada", id: result.insertId });
        });
    });

    app.get('/api/cotizaciones', requireAuth, requireAdmin, (req, res) => {
        db.query("SELECT * FROM cotizaciones ORDER BY creado_en DESC", (err, result) => {
            if (err) return fallaInterna(res, err);
            res.json(result);
        });
    });

    // --- RUTAS CRUD DE AUTOS (ADMIN) ---

    // 1. Obtener todos (GET)
    app.get('/api/autos', (req, res) => {
        db.query("SELECT * FROM autos", (err, result) => {
            if (err) return fallaInterna(res, err);
            res.json(result);
        });
    });

    // 2. Crear auto (POST)
    app.post('/api/autos', requireAuth, requireAdmin, (req, res) => {
        const { marca, modelo, annio, precio, stock, imagen, descripcion } = req.body;
        const errores = validarAuto(req.body);
        if (errores.length > 0) {
            return res.status(400).json({ message: "Datos del vehículo inválidos", errores });
        }
        const sql = "INSERT INTO autos (marca, modelo, annio, precio, stock, imagen, descripcion) VALUES (?,?,?,?,?,?,?)";

        db.query(sql, [marca, modelo, Number(annio), Number(precio), Number(stock), imagen, descripcion], (err, result) => {
            if (err) return fallaInterna(res, err);
            res.json({ message: "Auto creado", id: result.insertId });
        });
    });

    // 3. Actualizar auto (PUT)
    app.put('/api/autos/:id', requireAuth, requireAdmin, (req, res) => {
        const { id } = req.params;
        const { marca, modelo, annio, precio, stock, imagen, descripcion } = req.body;
        const errores = validarAuto(req.body);
        if (errores.length > 0) {
            return res.status(400).json({ message: "Datos del vehículo inválidos", errores });
        }
        const sql = "UPDATE autos SET marca=?, modelo=?, annio=?, precio=?, stock=?, imagen=?, descripcion=? WHERE id=?";

        db.query(sql, [marca, modelo, Number(annio), Number(precio), Number(stock), imagen, descripcion, id], (err, result) => {
            if (err) return fallaInterna(res, err);
            res.json({ message: "Auto actualizado" });
        });
    });

    // 4. Eliminar auto (DELETE)
    app.delete('/api/autos/:id', requireAuth, requireAdmin, (req, res) => {
        const { id } = req.params;
        db.query("DELETE FROM autos WHERE id = ?", [id], (err, result) => {
            if (err) return fallaInterna(res, err);
            res.json({ message: "Auto eliminado" });
        });
    });

    //5. Obtener un auto por ID (GET)
    app.get('/api/autos/:id', (req, res) => {
        const { id } = req.params;
        const sql = "SELECT * FROM autos WHERE id = ?";

        db.query(sql, [id], (err, result) => {
            if (err) return fallaInterna(res, err);

            if (result.length === 0) {
                return res.status(404).json({ message: "Auto no encontrado" });
            }

            // Devolvemos solo el objeto del auto, no un array
            res.json(result[0]);
        });
    });

    // Rutas inexistentes: respuesta JSON uniforme (hallazgo ZAP: Content-Type inesperado)
    app.use((req, res) => {
        res.status(404).json({ message: "Recurso no encontrado" });
    });

    // Errores no controlados (JSON mal formado, cuerpo demasiado grande, etc.) sin trazas
    app.use((err, req, res, next) => {
        const status = err.status || err.statusCode || 500;
        if (status >= 500) logger.error('[API] Error no controlado:', err.message);
        res.status(status).json({ message: status >= 500 ? 'Error interno del servidor' : 'Solicitud inválida' });
    });

    return app;
}
