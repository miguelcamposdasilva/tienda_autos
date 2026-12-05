// src/pages/MiCuenta.jsx
// Ejercicio de los derechos del titular (Ley 21.719): acceso, rectificación, supresión y portabilidad
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function MiCuenta() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [nombre, setNombre] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const authHeaders = { Authorization: `Bearer ${user?.token}` };

  useEffect(() => {
    fetch('/api/me', { headers: authHeaders })
      .then(async (res) => {
        if (res.status === 401) {
          logout();
          navigate('/login');
          return;
        }
        const data = await res.json();
        setDatos(data);
        setNombre(data.nombre || '');
      })
      .catch(() => setError('No se pudo conectar con el servidor.'));
  }, []);

  const handleActualizar = async (e) => {
    e.preventDefault();
    setMensaje('');
    setError('');
    const res = await fetch('/api/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ nombre }),
    });
    const data = await res.json();
    if (res.ok) setMensaje(data.message);
    else setError(data.message);
  };

  // Portabilidad: descarga de los datos personales en formato JSON
  const handleDescargar = () => {
    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mis-datos-automarket.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEliminar = async () => {
    if (!window.confirm('¿Seguro que quieres eliminar tu cuenta y tus datos personales? Esta acción no se puede deshacer.')) return;
    const res = await fetch('/api/me', { method: 'DELETE', headers: authHeaders });
    const data = await res.json();
    if (res.ok) {
      logout();
      navigate('/');
    } else {
      setError(data.message);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Mi cuenta</h2>
        {error && <div className="error-msg" role="alert">{error}</div>}
        {mensaje && <div className="success-msg" role="status">{mensaje}</div>}

        {datos && (
          <>
            <p><strong>Correo:</strong> {datos.email}</p>
            <p><strong>Rol:</strong> {datos.role}</p>
            <p><strong>Consentimiento otorgado:</strong> {datos.consentimiento_en ? new Date(datos.consentimiento_en).toLocaleString('es-CL') : 'No registrado'}</p>

            <form onSubmit={handleActualizar}>
              <div className="input-group">
                <label htmlFor="nombre">Nombre</label>
                <input id="nombre" className="form-input" value={nombre} onChange={(e) => setNombre(e.target.value)} required minLength="3" />
              </div>
              <button type="submit" className="btn-submit">Actualizar datos</button>
            </form>

            <button type="button" className="btn-submit" style={{ background: '#333' }} onClick={handleDescargar}>
              Descargar mis datos (JSON)
            </button>
            {datos.role !== 'ADMIN' && (
              <button type="button" className="btn-submit" style={{ background: '#8b0000' }} onClick={handleEliminar}>
                Eliminar mi cuenta
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
