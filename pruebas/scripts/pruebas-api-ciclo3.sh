#!/usr/bin/env bash
# Ciclo 3 (EFT): re-test de los incidentes de la evaluación 2 contra la API real (entorno Docker local).
# Uso (Git Bash, con "docker compose up -d" corriendo):
#   bash pruebas/scripts/pruebas-api-ciclo3.sh | tee pruebas/evidencias/ciclo3/pruebas-api-ciclo3.txt
# IMPORTANTE: ejecutar SOLO contra el entorno propio de laboratorio.

API=${API:-http://localhost:3000}
WEB=${WEB:-http://localhost:8080}
JSON='Content-Type: application/json'

titulo() { echo; echo "=================================================================="; echo "$1"; echo "=================================================================="; }
pedir() { echo "\$ $*"; "$@" -s -w "\n-> HTTP %{http_code}\n"; }

echo "Ejecución: $(date '+%Y-%m-%d %H:%M:%S')  |  API: $API"

titulo "Preparación: obtener tokens ADMIN y USER (registro con consentimiento)"
ADMIN_TOKEN=$(curl -s -X POST "$API/api/login" -H "$JSON" -d '{"email":"admin@automarket.com","password":"admin123"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
pedir curl -X POST "$API/api/register" -H "$JSON" -d '{"nombre":"Usuario Prueba","email":"usuario.prueba@mail.com","password":"clave123","consentimiento":true}'
USER_TOKEN=$(curl -s -X POST "$API/api/login" -H "$JSON" -d '{"email":"usuario.prueba@mail.com","password":"clave123"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
echo "Token ADMIN obtenido: ${ADMIN_TOKEN:0:25}..."
echo "Token USER  obtenido: ${USER_TOKEN:0:25}..."

titulo "SEG-01 Contraseñas almacenadas con hash (REQ-SEG-01) - regresión"
docker compose exec -T db mysql -uroot -pautomarket_root -e "SELECT id, email, password, role, consentimiento_en FROM db_tienda_autos.users" 2>/dev/null

titulo "SEG-02a Eliminar auto SIN token (REQ-SEG-02) - esperado 401"
pedir curl -X DELETE "$API/api/autos/5"
titulo "SEG-02b Crear auto con token de USER (REQ-SEG-02) - esperado 403"
pedir curl -X POST "$API/api/autos" -H "$JSON" -H "Authorization: Bearer $USER_TOKEN" -d '{"marca":"Hack","modelo":"X","annio":2024,"precio":1,"stock":1}'

titulo "SEG-03 Token ADMIN falsificado (firmado con otro secreto) (REQ-SEG-03) - esperado 401"
FALSO=$(node -e 'const c=require("crypto");const b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");const h=b({alg:"HS256",typ:"JWT"}),p=b({id:99,role:"ADMIN"});console.log(h+"."+p+"."+c.createHmac("sha256","secreto-atacante").update(h+"."+p).digest("base64url"))')
pedir curl -X DELETE "$API/api/autos/1" -H "Authorization: Bearer $FALSO"

titulo "SEG-04 Inyección SQL en login (REQ-SEG-04) - esperado 401"
pedir curl -X POST "$API/api/login" -H "$JSON" -d "{\"email\":\"' OR '1'='1' -- \",\"password\":\"x\"}"

titulo "SEG-05 Fuerza bruta: 10 intentos fallidos seguidos sobre usuario.prueba (REQ-SEG-05) - esperado 429 desde el 6.º"
for i in $(seq 1 10); do curl -s -o /dev/null -w "%{http_code} " -X POST "$API/api/login" -H "$JSON" -d '{"email":"usuario.prueba@mail.com","password":"intento'$i'"}'; done; echo
echo "Intento 11 con la contraseña CORRECTA (debe seguir bloqueado):"
pedir curl -i -X POST "$API/api/login" -H "$JSON" -d '{"email":"usuario.prueba@mail.com","password":"clave123"}'

titulo "SEG-06 Manejo de errores: registrar email duplicado (REQ-SEG-06) - esperado 409 genérico"
pedir curl -X POST "$API/api/register" -H "$JSON" -d '{"nombre":"Dup","email":"admin@automarket.com","password":"123456","consentimiento":true}'
titulo "SEG-06b JSON mal formado - esperado 400 sin traza"
pedir curl -X POST "$API/api/login" -H "$JSON" -d '{"email":'

titulo "SEG-07 Cabeceras de seguridad y CORS (REQ-SEG-07)"
echo "\$ curl -I $WEB/"; curl -s -I "$WEB/"
echo "\$ curl -I -H 'Origin: https://sitio-malicioso.com' $API/api/autos"; curl -s -I -H "Origin: https://sitio-malicioso.com" "$API/api/autos" | grep -iE "^HTTP|access-control|x-powered-by|x-frame|content-security"
echo "-> Sin Access-Control-Allow-Origin = origen externo no autorizado"

titulo "SEG-08 Contenedor backend sin root y credenciales (REQ-SEG-08)"
echo "\$ docker compose exec backend whoami"; docker compose exec -T backend whoami
grep -nE "user:|password:|JWT_SECRET" backend/server.js docker-compose.yml

titulo "CP-12 Regla de negocio: precio y stock negativos, año 1800 (REQ-FUNC-09) - esperado 400"
pedir curl -X POST "$API/api/autos" -H "$JSON" -H "Authorization: Bearer $ADMIN_TOKEN" -d '{"marca":"Test","modelo":"Invalido","annio":1800,"precio":-5000,"stock":-3}'

titulo "CP-11 CRUD con token ADMIN (REQ-FUNC-08) - esperado 200"
pedir curl -X PUT "$API/api/autos/5" -H "$JSON" -H "Authorization: Bearer $ADMIN_TOKEN" -d '{"marca":"Toyota","modelo":"Prius Híbrido","annio":2024,"precio":24990000,"stock":6,"imagen":"/hibrido_ecologico.webp","descripcion":"Híbrido de bajo consumo."}'

titulo "CP-13 Cotización con consentimiento (REQ-FUNC-10) - esperado 201"
pedir curl -X POST "$API/api/cotizaciones" -H "$JSON" -d '{"nombre":"Ana Prueba","email":"ana@mail.com","celular":"912345678","autoDeseado":"SUV","sucursal":"Maipú","consentimiento":true}'
titulo "CP-13b Cotización SIN consentimiento (REQ-LEG-01) - esperado 400"
pedir curl -X POST "$API/api/cotizaciones" -H "$JSON" -d '{"nombre":"Ana Prueba","email":"ana@mail.com","celular":"912345678","autoDeseado":"SUV","sucursal":"Maipú"}'
titulo "CP-13c Equipo comercial consulta cotizaciones con token ADMIN - esperado 200"
pedir curl "$API/api/cotizaciones" -H "Authorization: Bearer $ADMIN_TOKEN"

titulo "LEG-03 Derechos del titular (REQ-LEG-03): acceso, rectificación y supresión"
echo "-- Nuevo usuario para no depender del bloqueo de SEG-05"
curl -s -X POST "$API/api/register" -H "$JSON" -d '{"nombre":"Titular Prueba","email":"titular.prueba@mail.com","password":"clave123","consentimiento":true}' >/dev/null
TIT_TOKEN=$(curl -s -X POST "$API/api/login" -H "$JSON" -d '{"email":"titular.prueba@mail.com","password":"clave123"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
pedir curl "$API/api/me" -H "Authorization: Bearer $TIT_TOKEN"
pedir curl -X PUT "$API/api/me" -H "$JSON" -H "Authorization: Bearer $TIT_TOKEN" -d '{"nombre":"Titular Rectificado"}'
pedir curl -X DELETE "$API/api/me" -H "Authorization: Bearer $TIT_TOKEN"
pedir curl -X POST "$API/api/login" -H "$JSON" -d '{"email":"titular.prueba@mail.com","password":"clave123"}'
echo "-> 401 tras la supresión: la cuenta ya no existe"

titulo "Limpieza: eliminar datos de prueba"
docker compose exec -T db mysql -uroot -pautomarket_root -e "DELETE FROM db_tienda_autos.autos WHERE marca='Test'; DELETE FROM db_tienda_autos.users WHERE email IN ('usuario.prueba@mail.com','titular.prueba@mail.com'); DELETE FROM db_tienda_autos.cotizaciones WHERE nombre='Ana Prueba';" 2>/dev/null && echo "OK"
