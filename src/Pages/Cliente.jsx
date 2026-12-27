import './Cliente.css';
import { Huella } from '../Tarjeta';
import Cartilla from '../Cartilla';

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
  const mascotas = datos.pet.split(',').map((m) => m.trim()).filter(Boolean);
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
            <div className="cliente-pet" key={i}><Huella /> <strong>{m}</strong></div>
          ))}
        </div>

        <div style={{ margin: '12px 0 20px' }}><Cartilla sellos={sellos} /></div>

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
