// src/pages/Cotizar.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaUser, FaEnvelope, FaPhone, FaCar, FaMapMarkerAlt, FaPaperPlane } from 'react-icons/fa';

const Cotizar = () => {
  // Estado para manejar los datos del formulario
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    celular: '',
    autoDeseado: '',
    sucursal: '',
    consentimiento: false
  });
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  // La solicitud se registra en la API para el equipo comercial (REQ-FUNC-10).
  // Los datos personales no se imprimen en la consola del navegador (REQ-LEG-01).
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setExito('');

    try {
      const response = await fetch('/api/cotizaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();

      if (response.ok) {
        setExito(`¡Gracias ${formData.nombre}! Tu solicitud N° ${data.id} fue registrada y un ejecutivo te contactará pronto.`);
        setFormData({ nombre: '', email: '', celular: '', autoDeseado: '', sucursal: '', consentimiento: false });
      } else {
        setError([data.message, ...(data.errores || [])].join(': '));
      }
    } catch {
      setError('No se pudo conectar con el servidor.');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '600px' }}> {/* Un poco más ancho para cotizar */}
        
        {/* Banner Promocional */}
        <div style={{ marginBottom: '20px', borderRadius: '10px', overflow: 'hidden' }}>
          <img 
            src="https://www.nissan-cdn.net/content/dam/Nissan/cl/vehicles/kicks-play/precio/Banner%20op-2.jpg.ximg.l_12_m.smart.jpg" 
            alt="Banner Promocional" 
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>

        <h2>Solicitar Cotización</h2>
        <p style={{ color: '#bbb', marginBottom: '20px' }}>Completa tus datos y nos pondremos en contacto contigo.</p>

        {error && <div className="error-msg" role="alert">{error}</div>}
        {exito && <div className="success-msg" role="status">{exito}</div>}

        <form onSubmit={handleSubmit}>
          
          {/* Nombre */}
          <div className="input-group">
            <label htmlFor="nombre">Nombre Completo</label>
            <div className="input-wrapper">
              <FaUser className="input-icon" />
              <input 
                id="nombre" 
                name="nombre" 
                type="text" 
                className="form-input" 
                placeholder="Ej: Ana Pérez" 
                value={formData.nombre}
                onChange={handleChange}
                required 
                minLength="3" 
              />
            </div>
          </div>

          {/* Email y Celular en una fila (si la pantalla es ancha) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            
            <div className="input-group">
              <label htmlFor="email">Correo Electrónico</label>
              <div className="input-wrapper">
                <FaEnvelope className="input-icon" />
                <input 
                  id="email" 
                  name="email" 
                  type="email" 
                  className="form-input" 
                  placeholder="ana@mail.com" 
                  value={formData.email}
                  onChange={handleChange}
                  required 
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="celular">Celular</label>
              <div className="input-wrapper">
                <FaPhone className="input-icon" />
                <input 
                  id="celular" 
                  name="celular" 
                  type="tel" 
                  className="form-input" 
                  placeholder="Ej: 912345678" 
                  value={formData.celular}
                  onChange={handleChange}
                  required 
                />
              </div>
            </div>

          </div>

          {/* Auto Deseado */}
          <div className="input-group">
            <label htmlFor="autoDeseado">¿Qué auto buscas?</label>
            <div className="input-wrapper">
              <FaCar className="input-icon" />
              <input 
                id="autoDeseado" 
                name="autoDeseado" 
                type="text" 
                className="form-input" 
                placeholder="Ej: SUV Familiar, Sedán..." 
                value={formData.autoDeseado}
                onChange={handleChange}
                required 
              />
            </div>
          </div>

          {/* Sucursal */}
          <div className="input-group">
            <label htmlFor="sucursal">Sucursal de Preferencia</label>
            <div className="input-wrapper">
              <FaMapMarkerAlt className="input-icon" />
              <input 
                id="sucursal" 
                name="sucursal" 
                list="sucursales" 
                className="form-input" 
                placeholder="Selecciona una sucursal..." 
                value={formData.sucursal}
                onChange={handleChange}
                required 
              />
              <datalist id="sucursales">
                <option value="Santiago Centro" />
                <option value="Las Condes" />
                <option value="San Joaquín" />
                <option value="Providencia" />
                <option value="Maipú" />
              </datalist>
            </div>
          </div>

          {/* Consentimiento informado (Ley 19.628 art. 4 / Ley 21.719) */}
          <p className="finalidad-text">
            Usaremos tus datos solo para responder esta cotización y contactarte sobre el vehículo solicitado.
          </p>
          <label className="consent-check" htmlFor="consentimiento">
            <input
              id="consentimiento"
              name="consentimiento"
              type="checkbox"
              checked={formData.consentimiento}
              onChange={handleChange}
              required
            />
            <span>Acepto la <Link to="/privacidad">política de privacidad</Link> y el tratamiento de mis datos para esta finalidad.</span>
          </label>

          <button className="btn-submit" type="submit">
            <FaPaperPlane style={{ marginRight: '8px' }} /> Enviar Solicitud
          </button>
        </form>

        <footer style={{ marginTop: '30px', borderTop: '1px solid #444', paddingTop: '15px' }}>
          <p style={{ fontSize: '0.8rem', color: '#666' }}>
            &copy; 2026 Automarket Spa - Todos los Derechos Reservados
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Cotizar;