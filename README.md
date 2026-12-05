# 🚗 Automarket - Plataforma de Venta de Vehículos

![Status](https://img.shields.io/badge/Status-Completado-success)
![Version](https://img.shields.io/badge/Version-1.1.0-blue)
![Tests](https://img.shields.io/badge/Unit%20tests-78%20passing-brightgreen)
![E2E](https://img.shields.io/badge/Selenium%20E2E-10%20casos-blue)
[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/miguelcamposdasilva/tienda_autos)

**Automarket** es una aplicación web Full Stack para la gestión y comercialización de vehículos. Los usuarios pueden navegar el catálogo, filtrar vehículos, gestionar un carrito y solicitar cotizaciones, mientras que los administradores cuentan con un panel privado para el CRUD del inventario.

El proyecto se desplegó en **AWS EC2** con **Nginx** como servidor web y proxy inverso, y cuenta con un entorno **Docker Compose** para ejecutarlo y probarlo de forma reproducible.

Como parte del ramo **ISY1102 Seguridad y Calidad en el Desarrollo de Software (Duoc UC)**, el sistema pasó por tres ciclos de pruebas de calidad y seguridad. El último ciclo (Evaluación Final Transversal, diciembre de 2026) incluyó pruebas unitarias, pruebas E2E con Selenium, análisis estático con SonarQube, análisis de dependencias con npm audit, escaneos DAST con OWASP ZAP, pruebas de carga y estrés con JMeter, y auditorías con Google Lighthouse y GTmetrix. En ese ciclo se corrigieron los incidentes graves detectados en la evaluación anterior y se incorporaron las exigencias de la Ley 21.719 de protección de datos personales.

---

## 🛠️ Tecnologías

### Frontend
* ![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB) **React 19 + Vite**
* **React Router DOM:** rutas públicas y privadas.
* **Context API:** estado global de autenticación (`AuthContext`) y carrito (`CartContext`).
* **CSS3 (Glassmorphism):** diseño oscuro y responsivo.

### Backend
* ![NodeJS](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white) **Node.js 22** + ![Express](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge) **Express 5** (ES Modules)
* **MySQL2:** pool de conexiones con consultas parametrizadas.
* **bcrypt:** hash de contraseñas.
* **jsonwebtoken (JWT):** sesiones firmadas y control de acceso por rol.

### Base de datos
* ![MySQL](https://img.shields.io/badge/MySQL-005C84?style=for-the-badge&logo=mysql&logoColor=white) **MySQL 8**

### Infraestructura
* ![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white) **Docker Compose:** base de datos, API, frontend y SonarQube.
* ![Nginx](https://img.shields.io/badge/Nginx-009639?style=for-the-badge&logo=nginx&logoColor=white) **Nginx:** sirve el frontend y redirige `/api` al backend.
* ![AWS](https://img.shields.io/badge/AWS-232F3E?style=for-the-badge&logo=amazon-aws&logoColor=white) **AWS EC2 (Ubuntu) + PM2:** despliegue en la nube.

### Calidad y pruebas
* **Node test runner + Supertest:** pruebas unitarias de la API.
* **Karma + Jasmine + Istanbul:** pruebas unitarias del frontend con cobertura.
* **Selenium WebDriver:** pruebas E2E automatizadas en Chrome.
* **SonarQube:** análisis estático (SAST).
* **npm audit:** análisis de dependencias (SCA).
* **OWASP ZAP:** escaneo dinámico de seguridad (DAST) pasivo y activo.
* **Apache JMeter:** pruebas de carga y estrés.
* **Google Lighthouse y GTmetrix:** rendimiento, accesibilidad y buenas prácticas.
* **GitHub Actions:** pipeline de QA y seguridad (`.github/workflows/qa-seguridad.yml`).

---

## ✨ Funcionalidades

### 👤 Usuarios (público)
* **Inicio:** autos destacados y novedades.
* **Catálogo:** listado con filtros por **nombre** y **rango de precios**.
* **Carrito:** agregar, quitar y modificar cantidades, con persistencia local.
* **Cotizar:** la solicitud se registra en la base de datos y entrega un número de seguimiento. Exige aceptar la política de privacidad.
* **Registro e inicio de sesión:** las cuentas nuevas se crean siempre con rol `USER` y requieren consentimiento expreso.
* **Política de privacidad (`/privacidad`):** finalidad, conservación y derechos sobre los datos personales.
* **Mi cuenta (`/mi-cuenta`):** el titular consulta, corrige, descarga (JSON) o elimina sus datos (Ley 21.719).

### 🛡️ Administrador (privado)
* **Login seguro:** el servidor emite un token JWT con el rol del usuario.
* **Panel de control:** CRUD de vehículos (imagen, stock, precio, descripción). Cada operación envía el token y el servidor valida el rol `ADMIN` y las reglas de negocio (precio > 0, stock ≥ 0, año válido).
* **Cotizaciones recibidas:** listado de las solicitudes de los clientes para el equipo comercial.

---

## 🔐 Seguridad

| Control | Implementación |
|---|---|
| Contraseñas | Se almacenan con **bcrypt** (10 rondas), nunca en texto plano |
| Autenticación | **JWT** firmado con `JWT_SECRET`, con expiración de 2 horas |
| Autorización | Los middlewares `requireAuth` y `requireAdmin` protegen POST, PUT y DELETE de `/api/autos` |
| Inyección SQL | Todas las consultas son parametrizadas |
| Registro | Contraseña de al menos 6 caracteres, validada en el servidor; el rol `USER` es forzado |
| Fuerza bruta | 5 intentos fallidos en 15 minutos bloquean la cuenta (HTTP 429 con `Retry-After`) |
| Validación | Reglas de negocio del inventario y formato y largo de las cotizaciones, validados en el servidor |
| Manejo de errores | Respuestas genéricas sin SQL, hashes ni trazas; el detalle queda solo en el log del servidor |
| Cabeceras | Nginx y Express envían CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy y Permissions-Policy; sin `X-Powered-By` ni versión de Nginx |
| CORS | Restringido a los orígenes de `CORS_ORIGINS` |
| Contenedores | El backend se ejecuta con el usuario `node` (sin root) |
| Dependencias | `npm audit` sin vulnerabilidades en dependencias de producción |
| Datos personales | Consentimiento expreso, política de privacidad y derechos del titular (Ley 19.628 y Ley 21.719) |

Pendientes documentados en el informe de pruebas: HTTPS en producción, eliminar los valores por defecto de las credenciales, el límite de stock en el carrito y la optimización del rendimiento del inicio.

---

## 🚀 Ejecución con Docker (recomendado)

Requisito: **Docker Desktop**.

```bash
git clone https://github.com/miguelcamposdasilva/tienda_autos.git
cd tienda_autos
docker compose up -d --build
```

| Servicio | URL |
|---|---|
| Web | http://localhost:8080 |
| API | http://localhost:3000/api/autos |
| MySQL | localhost:3307 (usuario `root`, contraseña `automarket_root`) |

La base de datos se crea automáticamente con `backend/database.sql` (esquema y usuario administrador) y `backend/seed.sql` (5 vehículos de ejemplo).

**Credencial de laboratorio:** `admin@automarket.com` / `admin123`. Úsala solo en el entorno local y cámbiala en cualquier despliegue real.

Si la base de datos se creó antes de diciembre de 2026, aplica la migración, que agrega el consentimiento y la tabla de cotizaciones sin borrar datos:

```bash
docker compose exec -T db mysql -uroot -pautomarket_root < backend/migracion-ciclo3.sql
```

Para reiniciar la base de datos desde cero:

```bash
docker compose down -v
docker compose up -d --build
```

---

## 💻 Ejecución local (sin Docker)

Requisitos: Node.js 22, MySQL 8 (o Laragon/XAMPP) y Git.

1. **Base de datos:** importa `backend/database.sql` y luego `backend/seed.sql`. Si tenías una base anterior, vuelve a importarla (la contraseña del administrador ahora se guarda con hash) o aplica `backend/migracion-ciclo3.sql`.
2. **Backend:**
   ```bash
   cd backend
   npm install
   npm start          # http://localhost:3000
   ```
   La configuración se toma de variables de entorno:

   | Variable | Valor por defecto |
   |---|---|
   | `DB_HOST` | `localhost` |
   | `DB_PORT` | `3307` |
   | `DB_USER` | `root` |
   | `DB_PASSWORD` | *(vacía)* |
   | `DB_NAME` | `db_tienda_autos` |
   | `JWT_SECRET` | aleatorio en cada arranque (las sesiones se invalidan al reiniciar) |
   | `CORS_ORIGINS` | `http://localhost:8080,http://localhost:5173` |

3. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev        # http://localhost:5173 (redirige /api a localhost:3000)
   ```

---

## 🧪 Pruebas

| Tipo | Comando | Resultado |
|---|---|---|
| Unitarias backend | `cd backend && npm test` (cobertura: `npm run test:coverage`) | 50/50, 96,5% de líneas |
| Unitarias frontend | `cd frontend && npm test` | 28/28, 100% de líneas en módulos de lógica |
| E2E | `cd pruebas/selenium && npm install && npm test` | 9/10 (falla el límite de stock del carrito, incidente abierto) |
| Análisis estático | `docker compose --profile sonar up -d sonarqube` y luego `sonar-scanner` | Quality Gate aprobado; seguridad B |
| Dependencias | `npm audit --omit=dev` en `backend` y `frontend` | 0 vulnerabilidades |
| DAST | OWASP ZAP baseline (sitio) y api-scan (API, `pruebas/zap/openapi.yaml`) | 0 alertas altas; API sin alertas |
| Carga y estrés | `pruebas/jmeter/automarket-carga.jmx` | Nominal y 300 usuarios con 0% de error |
| Lighthouse | `npx lighthouse http://localhost:8080` | Accesibilidad 95-100 en las 4 páginas |
| Seguridad de la API | `bash pruebas/scripts/pruebas-api-ciclo3.sh` | Registro en `pruebas/evidencias/ciclo3/` |

La guía paso a paso de cada prueba está en **[pruebas/README.md](pruebas/README.md)**.

> ⚠️ Las pruebas de carga y de seguridad deben ejecutarse **solo contra el entorno propio de laboratorio** (Docker local), nunca contra sistemas de terceros.

```
pruebas/
├── README.md              Guía de ejecución de todas las pruebas
├── jmeter/                Plan de carga y estrés (.jmx parametrizado)
├── scripts/               Scripts de pruebas de seguridad sobre la API (eval. 2 y ciclo 3)
├── selenium/              Pruebas E2E y scripts de capturas de evidencia
├── zap/                   Definición OpenAPI para el escaneo activo de OWASP ZAP
└── evidencias/            Resultados de la eval. 2 y, en ciclo3/, los del último ciclo
```

El pipeline `.github/workflows/qa-seguridad.yml` ejecuta estas pruebas en cada push o pull request a `main`. La etapa de SonarQube requiere definir los secretos `SONAR_TOKEN` y `SONAR_HOST_URL` en GitHub.

---

## 📡 Documentación de la API

### Autenticación

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/api/login` | Valida las credenciales con bcrypt y devuelve `{ token, user }`. El token expira en 2 h |
| POST | `/api/register` | Crea un usuario con rol `USER`. Exige contraseña de al menos 6 caracteres y `"consentimiento": true`. Responde 409 si el correo ya existe |

El login responde **429** tras 5 intentos fallidos en 15 minutos para la misma cuenta.

### Cuenta del titular

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/api/me` | Usuario autenticado | Consulta los datos propios (sin contraseña) |
| PUT | `/api/me` | Usuario autenticado | Rectifica el nombre |
| DELETE | `/api/me` | Usuario autenticado (no ADMIN) | Elimina la cuenta y los datos personales |

### Cotizaciones

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/cotizaciones` | Público | Registra una solicitud (nombre, email, celular, autoDeseado, sucursal y `"consentimiento": true`). Responde 201 con el id |
| GET | `/api/cotizaciones` | ADMIN | Lista las solicitudes recibidas |

### Vehículos

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/api/autos` | Público | Lista todos los autos |
| GET | `/api/autos/:id` | Público | Obtiene un auto (404 si no existe) |
| POST | `/api/autos` | ADMIN | Crea un auto (400 si precio ≤ 0, stock < 0 o año fuera de rango) |
| PUT | `/api/autos/:id` | ADMIN | Actualiza un auto (mismas validaciones) |
| DELETE | `/api/autos/:id` | ADMIN | Elimina un auto |

Las rutas protegidas exigen el encabezado `Authorization: Bearer <token>`. Responden **401** si falta el token o es inválido o está expirado, y **403** si el rol no es `ADMIN`.

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@automarket.com","password":"admin123"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')

curl -X DELETE http://localhost:3000/api/autos/5 -H "Authorization: Bearer $TOKEN"
```

---

## ☁️ Despliegue en AWS

El proyecto se desplegó en una instancia **EC2 t2.micro con Ubuntu**. Nginx sirve el build de React y redirige `/api` al backend, que se mantiene activo con PM2:

```nginx
server {
    listen 80;
    server_name _;

    # Frontend (React build)
    location / {
        root /home/ubuntu/tienda_autos/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Backend (API proxy)
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

En producción hay que definir como variables de entorno `JWT_SECRET` (con un valor propio y largo, nunca el de ejemplo de `docker-compose.yml`), `CORS_ORIGINS` y las credenciales de la base de datos; usar un usuario de base de datos sin privilegios de administrador, y habilitar HTTPS (por ejemplo, con Let's Encrypt). Las cabeceras de seguridad recomendadas están en `frontend/nginx.conf`.

---

## 👥 Equipo

* **Miguel Campos** - *Full Stack Developer* - [GitHub](https://github.com/miguelcamposdasilva)
* **Dario Meza** - *Full Stack Developer* - [GitHub](https://github.com/DarioMeza)
* **Benjamin Vidal** - *Full Stack Developer* - [GitHub](https://github.com/BenjaminVIs)

---
*Proyecto realizado para **Duoc UC**, 2025-2026.*
*Todos los Derechos Reservados ©*
