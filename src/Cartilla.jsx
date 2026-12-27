import banner from './assets/recompensa.jpg';
import './Cartilla.css';

function Huella() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="4.5" cy="10.5" rx="2.2" ry="2.8" />
      <ellipse cx="9" cy="5.5" rx="2.2" ry="3" />
      <ellipse cx="15" cy="5.5" rx="2.2" ry="3" />
      <ellipse cx="19.5" cy="10.5" rx="2.2" ry="2.8" />
      <path d="M12 11c3.5 0 7 4.5 6 7.5-.8 2.5-3.5 1.5-6 1.5s-5.2 1-6-1.5c-1-3 2.5-7.5 6-7.5z" />
    </svg>
  );
}

export default function Cartilla({ sellos }) {
  const faltan = 9 - sellos;
  return (
    <div className="cartilla">
      <div className="cartilla-top">
        <span>PROGRESO</span>
        <strong>{sellos} de 9 sellos</strong>
      </div>
      <div className="cartilla-grid">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className={i < sellos ? (i === sellos - 1 ? 'on nuevo' : 'on') : ''}>
            {i < sellos ? <Huella /> : i + 1}
          </div>
        ))}
      </div>
      <p>
        {faltan === 0
          ? '¡Ya puedes obtener tu pipeta gratis!'
          : `${faltan === 1 ? 'Falta 1 sello' : `Faltan ${faltan} sellos`} para obtener una pipeta gratis`}
      </p>
      <img src={banner} alt="Recompensa: 1 pipeta gratis" />
    </div>
  );
}
