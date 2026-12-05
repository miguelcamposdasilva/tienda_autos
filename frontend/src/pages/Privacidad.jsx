// src/pages/Privacidad.jsx
// Política de privacidad exigida por la Ley 19.628 (art. 4) y la Ley 21.719 (vigente desde el 01-12-2026)
import React from 'react';
import { Link } from 'react-router-dom';

export default function Privacidad() {
  return (
    <div className="auth-container">
      <div className="auth-card privacidad" style={{ maxWidth: '760px', textAlign: 'left' }}>
        <h2>Política de Privacidad</h2>
        <p>Última actualización: diciembre de 2026.</p>

        <h3>1. Responsable del tratamiento</h3>
        <p>Automarket SpA, Región Metropolitana, Chile. Contacto: privacidad@automarket.cl.</p>

        <h3>2. Datos que recolectamos</h3>
        <ul>
          <li>Registro de cuenta: nombre, correo electrónico y contraseña (almacenada solo como hash).</li>
          <li>Solicitud de cotización: nombre, correo, celular, vehículo de interés y sucursal.</li>
        </ul>

        <h3>3. Finalidad</h3>
        <p>Gestionar tu cuenta, responder tus cotizaciones y contactarte sobre el vehículo solicitado. No vendemos ni cedemos tus datos a terceros.</p>

        <h3>4. Base de licitud</h3>
        <p>Tu consentimiento expreso, otorgado al marcar la casilla en los formularios de registro y cotización. Puedes revocarlo en cualquier momento.</p>

        <h3>5. Conservación y seguridad</h3>
        <p>Los datos se almacenan en servidores con acceso restringido, contraseñas cifradas con bcrypt y controles de acceso por rol. Las cotizaciones se conservan por un máximo de 12 meses.</p>

        <h3>6. Tus derechos</h3>
        <p>Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición y portabilidad desde <Link to="/mi-cuenta">Mi cuenta</Link> o escribiendo a privacidad@automarket.cl.</p>
      </div>
    </div>
  );
}
