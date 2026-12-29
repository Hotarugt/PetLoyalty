import { useState } from 'react';
import './Cliente.css';
import Ficha, { dia } from '../Ficha';
import { subirFoto } from '../db';
import { Huella } from '../Tarjeta';
import Cartilla from '../Cartilla';
import { Avatar, mascotasDe, detalle, reducir } from '../Mascotas';

// Cambia aquí el WhatsApp de la clínica (502 + número, sin espacios).
const WHATSAPP = '';

const DEMO = {
  id: 482, name: 'Sofía Martínez', pet: 'Luna, Max', stamps: 6,
  historial: [],
};

function Cliente({ cliente, onBack }) {
  const datos = cliente || DEMO;
  const sellos = datos.stamps;
  const faltan = 9 - sellos;
  const historial = (datos.historial || []).filter((h) => h.tipo !== 'sello');
  const [fotos, setFotos] = useState({});
  const [aviso, setAviso] = useState('');
  const mascotas = mascotasDe(datos).map((m, i) => (fotos[i] ? { ...m, foto: fotos[i] } : m));
  const proximas = mascotas
    .flatMap((m) => (m.registros || []).filter((r) => r.proxima).map((r) => ({ ...r, nombre: m.nombre })))
    .filter((r) => r.proxima >= new Date().toLocaleDateString('en-CA'))
    .sort((a, b) => a.proxima.localeCompare(b.proxima));

  async function cambiarFoto(e, i) {
    const archivo = e.target.files[0];
    if (!archivo) return;
    try {
      const foto = await reducir(archivo);
      if (cliente) await subirFoto(datos, i, foto, mascotas);
      setFotos((f) => ({ ...f, [i]: foto }));
      setAviso('Foto guardada');
    } catch {
      setAviso('No se pudo guardar la foto. Prueba con una JPG o PNG.');
    }
  }
  const codigo = `CLB-${String(datos.id).slice(-5).padStart(5, '0')}`;

  return (
    <div className="cliente-app">
      <main className="cliente-content">
        {faltan === 0 && (
          <div className="confeti" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 60}ms` }} />
            ))}
          </div>
        )}
        <header className="cliente-brand">
          <div className="cliente-logo"><Huella /></div>
          <div>
            <strong>Veterinaria Caleb</strong>
            <span>PetLoyalty · Tu cuidado tiene premio</span>
          </div>
        </header>

        <h1>¡Hola, {datos.name.split(' ')[0]}!</h1>
        <p className="cliente-sub">{datos.name}</p>

        <div className="cliente-pets">
          {mascotas.map((m, i) => (
            <div className="cliente-pet" key={i}>
              <label className="subir">
                <Avatar m={m} />
                <span>{m.foto ? 'Cambiar' : 'Subir foto'}</span>
                <input type="file" accept="image/*" aria-label={`Foto de ${m.nombre}`} onChange={(e) => cambiarFoto(e, i)} />
              </label>
              <div><strong>{m.nombre}</strong><small>{detalle(m)}</small></div>
            </div>
          ))}
        </div>

        <div style={{ margin: '12px 0 20px' }}><Cartilla sellos={sellos} /></div>

        {aviso && <p className="cliente-sub" role="status">{aviso}</p>}

        {proximas.length > 0 && (
          <>
            <h3>Próximas fechas</h3>
            {proximas.map((r) => (
              <div className="cliente-fila" key={r.id}>
                <div><strong>{r.nombre}: {r.detalle}</strong></div>
                <em>{dia(r.proxima)}</em>
              </div>
            ))}
          </>
        )}

        <h3>Mis mascotas</h3>
        {mascotas.map((m, i) => (
          <details key={i}>
            <summary>Ficha de {m.nombre}</summary>
            <Ficha mascota={m} />
          </details>
        ))}

        <h3>Tarjetas anteriores</h3>
        {historial.length === 0 && <p className="cliente-sub">Aún no hay tarjetas canjeadas.</p>}
        {historial.map((item) => (
          <div className="cliente-fila" key={item.numero}>
            <div>
              <strong>Tarjeta #{item.numero}</strong>
              <span>{item.tipo ? new Date(item.fecha).toLocaleDateString('es-GT') : item.fechaCanje || item.fecha}</span>
            </div>
            <em>{item.estado || 'Premio canjeado'}</em>
          </div>
        ))}

        <section className="cliente-id">
          <div>
            <small>ID DE CLIENTE</small>
            <b>{codigo}</b>
          </div>
          <div>
            <strong>Verificación en clínica</strong>
            <span>Muestra tu ID al pagar</span>
          </div>
        </section>

        {WHATSAPP && (
          <a className="cliente-boton" href={`https://wa.me/${WHATSAPP}`}>
            Contactar por WhatsApp
          </a>
        )}

        {onBack && (
          <button className="cliente-volver" onClick={onBack}>
            ← Volver al administrador
          </button>
        )}
      </main>
    </div>
  );
}

export default Cliente;
