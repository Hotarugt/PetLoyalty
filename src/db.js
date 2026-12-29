import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY;
export const sb = url && key ? createClient(url, key) : null;

const KEY = 'petloyalty_clients';
const local = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};
const guardar = (l) => localStorage.setItem(KEY, JSON.stringify(l));
const ok = ({ data, error }) => { if (error) throw error; return data; };

export async function listar() {
  if (!sb) return local();
  return ok(await sb.from('clientes').select('*').order('id'));
}

export async function guardarCliente({ id, name, pet, phone }) {
  const datos = { name, pet, phone };
  if (sb) {
    return ok(await (id
      ? sb.from('clientes').update(datos).eq('id', id)
      : sb.from('clientes').insert(datos)));
  }
  guardar(id
    ? local().map((c) => (c.id === id ? { ...c, ...datos } : c))
    : [...local(), { ...datos, id: Date.now(), stamps: 0, cardNumber: 1, historial: [] }]);
}

// Suma un sello, o canjea si la tarjeta está llena.
export async function avanzar(c) {
  const stamps = c.stamps >= 9 ? 0 : c.stamps + 1;
  if (!sb) {
    const numero = c.cardNumber || 1;
    const mov = {
      tipo: stamps ? 'sello' : 'canje', numero, sello: stamps,
      fecha: new Date().toISOString(), empleado: 'Modo de prueba',
    };
    return guardar(local().map((x) => (x.id === c.id
      ? { ...x, stamps, cardNumber: stamps ? numero : numero + 1, historial: [...(x.historial || []), mov] }
      : x)));
  }
  // La base de datos registra fecha y empleado. Las condiciones evitan duplicados.
  const filas = ok(await sb.from('clientes').update({ stamps })
    .eq('id', c.id).eq('stamps', c.stamps).eq('cardNumber', c.cardNumber).select());
  if (!filas.length) throw new Error('La tarjeta ya había cambiado. Revisa los sellos.');
}

export async function tarjeta(token) {
  if (!sb) return null;
  return ok(await sb.rpc('ver_tarjeta', { t: token }))[0] || null;
}

export async function guardarMascotas(id, mascotas) {
  const cambios = { mascotas, pet: mascotas.map((m) => m.nombre).join(', ') };
  if (sb) return ok(await sb.from('clientes').update(cambios).eq('id', id));
  guardar(local().map((c) => (c.id === id ? { ...c, ...cambios } : c)));
}

export async function subirFoto(c, indice, foto, lista) {
  if (sb) return ok(await sb.rpc('subir_foto', { t: c.token, indice, foto }));
  await guardarMascotas(c.id, lista.map((m, i) => (i === indice ? { ...m, foto } : m)));
}
