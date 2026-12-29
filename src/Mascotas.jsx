import { useState } from 'react';
import Ilustracion from './Ilustracion';
import Ficha from './Ficha';
import './Mascotas.css';

export const mascotasDe = (c) => (c.mascotas?.length
  ? c.mascotas
  : c.pet.split(',').map((n) => ({ nombre: n.trim() })).filter((m) => m.nombre));

export const Avatar = ({ m }) => (
  <span className="avatar-mascota">
    {m?.foto ? <img src={m.foto} alt={m.nombre} /> : <Ilustracion especie={m?.especie} />}
  </span>
);

export const detalle = (m) => [m.especie, m.raza, m.edad].filter(Boolean).join(' · ');

// Recorta la foto en cuadro y la reduce para que pese poco.
export async function reducir(archivo) {
  const img = await createImageBitmap(archivo);
  const lado = Math.min(img.width, img.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 256;
  lienzo.getContext('2d').drawImage(img,
    (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 256, 256);
  return lienzo.toDataURL('image/jpeg', 0.8);
}

export default function Mascotas({ cliente, ocupado, onGuardar }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [ficha, setFicha] = useState(null);
  const lista = mascotasDe(cliente);

  async function elegirFoto(e) {
    const archivo = e.target.files[0];
    if (!archivo) return;
    try {
      const foto = await reducir(archivo);
      setForm((f) => ({ ...f, foto }));
      setError('');
    } catch {
      setError('No se pudo leer la foto. Prueba con una JPG o PNG.');
    }
  }

  const abrir = (datos, i) => { setError(''); setForm({ ...datos, i }); };
  const campo = (k, texto, extra) => (
    <input placeholder={texto} aria-label={texto} value={form[k] || ''}
      onChange={(e) => setForm({ ...form, [k]: e.target.value })} {...extra} />
  );

  async function enviar(e) {
    e.preventDefault();
    const { i, ...m } = form;
    const nombre = m.nombre.replaceAll(',', ' ').trim();
    if (!nombre) return;
    const nueva = { ...m, nombre };
    const todas = i === undefined ? [...lista, nueva] : lista.map((x, j) => (j === i ? nueva : x));
    if (await onGuardar(todas)) setForm(null);
    else setError('No se pudo guardar. Intenta con otra foto.');
  }

  return (
    <section className="caja">
      <h2>Mascotas</h2>
      <div className="perfiles">
        {lista.map((m, i) => (
          <article key={i}>
            <Avatar m={m} />
            <strong>{m.nombre}</strong>
            <small>{detalle(m) || 'Perfil sin completar'}</small>
            <button onClick={() => abrir(m, i)}>Editar</button>
            <button onClick={() => setFicha(ficha === i ? null : i)}>Ficha médica</button>
          </article>
        ))}
        <button className="nueva" onClick={() => abrir({}, undefined)}>+ Agregar mascota</button>
      </div>

      {ficha !== null && lista[ficha] && (
        <>
          <h3>Ficha de {lista[ficha].nombre}</h3>
          <Ficha key={ficha} mascota={lista[ficha]} ocupado={ocupado}
            onGuardar={(m) => onGuardar(lista.map((x, j) => (j === ficha ? m : x)))} />
        </>
      )}

      {form && (
        <div className="fondo">
          <form className="caja modal" onSubmit={enviar}>
            <h2>{form.i === undefined ? 'Nueva mascota' : 'Editar mascota'}</h2>
            <label className="subir">
              <Avatar m={form} />
              <span>{form.foto ? 'Cambiar foto' : 'Agregar foto'}</span>
              <input type="file" accept="image/*" onChange={elegirFoto} />
            </label>
            {campo('nombre', 'Nombre', { required: true })}
            <select aria-label="Especie" value={form.especie || ''}
              onChange={(e) => setForm({ ...form, especie: e.target.value })}>
              <option value="">Tipo de animal</option>
              {['Perro', 'Gato', 'Conejo', 'Ave', 'Otro'].map((x) => <option key={x}>{x}</option>)}
            </select>
            {campo('raza', 'Raza')}
            {campo('edad', 'Edad aproximada (ej. 3 años)')}
            {campo('peso', 'Peso (ej. 12 lb)')}
            {error && <p className="alerta">{error}</p>}
            <button className="btn" disabled={ocupado}>Guardar</button>
            <button type="button" onClick={() => setForm(null)}>Cancelar</button>
            {form.i !== undefined && lista.length > 1 && (
              <button type="button" disabled={ocupado} onClick={async () => {
                if (window.confirm(`¿Quitar a ${form.nombre}?`)
                  && await onGuardar(lista.filter((_, j) => j !== form.i))) setForm(null);
              }}>Quitar mascota</button>
            )}
          </form>
        </div>
      )}
    </section>
  );
}
