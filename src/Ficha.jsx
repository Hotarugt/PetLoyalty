import { useState } from 'react';

const TIPOS = { vacuna: 'Vacunas', cita: 'Citas', diagnostico: 'Diagnósticos' };
export const dia = (f) => (f ? f.split('-').reverse().join('/') : '');

// Sin onGuardar la ficha es de solo lectura (vista del cliente).
export default function Ficha({ mascota, ocupado, onGuardar }) {
  const [abierto, setAbierto] = useState(false);
  const registros = mascota.registros || [];
  const tipos = Object.keys(TIPOS).filter((t) => onGuardar || t !== 'diagnostico');

  async function agregar(e) {
    e.preventDefault();
    const form = e.target;
    const r = { ...Object.fromEntries(new FormData(form)), id: Date.now() };
    if (await onGuardar({ ...mascota, registros: [...registros, r] })) {
      form.reset();
      setAbierto(false);
    }
  }

  return (
    <div className="ficha">
      <p>Peso: <b>{mascota.peso || 'sin dato'}</b> · Edad aprox.: <b>{mascota.edad || 'sin dato'}</b></p>
      {tipos.map((t) => (
        <div key={t}>
          <h4>{TIPOS[t]}</h4>
          {!registros.some((r) => r.tipo === t) && <small>Sin registros.</small>}
          {registros.filter((r) => r.tipo === t).sort((a, b) => b.fecha.localeCompare(a.fecha)).map((r) => (
            <div className="registro" key={r.id}>
              <strong>{r.detalle}</strong>
              <small>{dia(r.fecha)}{r.proxima && ` · Próxima: ${dia(r.proxima)}`}</small>
              {onGuardar && (
                <button disabled={ocupado} aria-label="Borrar registro" onClick={() => {
                  if (window.confirm('¿Borrar este registro?')) {
                    onGuardar({ ...mascota, registros: registros.filter((x) => x.id !== r.id) });
                  }
                }}>×</button>
              )}
            </div>
          ))}
        </div>
      ))}
      {onGuardar && !abierto && <button className="btn" onClick={() => setAbierto(true)}>+ Agregar registro</button>}
      {abierto && (
        <form onSubmit={agregar}>
          <select name="tipo" aria-label="Tipo">
            <option value="vacuna">Vacuna</option>
            <option value="cita">Cita</option>
            <option value="diagnostico">Diagnóstico</option>
          </select>
          <input name="detalle" placeholder="Vacuna, motivo o diagnóstico" required />
          <label>Fecha<input name="fecha" type="date" required /></label>
          <label>Próxima fecha (recordatorio)<input name="proxima" type="date" /></label>
          <button className="btn" disabled={ocupado}>Guardar registro</button>
          <button type="button" onClick={() => setAbierto(false)}>Cancelar</button>
        </form>
      )}
    </div>
  );
}
