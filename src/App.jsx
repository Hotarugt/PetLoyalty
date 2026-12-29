import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import './App.css';
import Icono from './Icono';
import Cartilla from './Cartilla';
import { dia } from './Ficha';
import Mascotas, { Avatar, mascotasDe } from './Mascotas';
import { Huella } from './Tarjeta';
import Cliente from './Pages/Cliente';
import { sb, listar, guardarCliente, guardarMascotas, avanzar, tarjeta } from './db';

const token = new URLSearchParams(window.location.search).get('c');

function TarjetaPublica() {
  const [c, setC] = useState(undefined);
  useEffect(() => { tarjeta(token).then(setC).catch(() => setC(null)); }, []);
  if (c === undefined) {
    return (
      <div className="esqueleto" role="status" aria-label="Cargando tu tarjeta">
        <i /><i className="grande" /><i />
      </div>
    );
  }
  if (!c) return <p className="aviso">No pudimos abrir la tarjeta. Pide ayuda en la clínica.</p>;
  return <Cliente cliente={{ ...c, token }} />;
}

function Login() {
  const [error, setError] = useState('');
  async function entrar(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await sb.auth.signInWithPassword({
      email: f.get('email'), password: f.get('password'),
    });
    if (error) setError('Correo o contraseña incorrectos.');
  }
  return (
    <form className="caja login" onSubmit={entrar}>
      <h1>Veterinaria Caleb</h1>
      <input name="email" type="email" placeholder="Correo" required />
      <input name="password" type="password" placeholder="Contraseña" required />
      <button className="btn">Entrar</button>
      {error && <p>{error}</p>}
    </form>
  );
}

const SUB = {
  Dashboard: 'Resumen de tu programa de fidelidad',
  Clientes: 'Administra tus clientes y sus mascotas',
  Tarjetas: 'Consulta y gestiona las cartillas de fidelidad',
  Recompensas: 'Premios pendientes y entregados',
  Historial: 'Todos los sellos y canjes',
  'Configuración': 'Tu cuenta y tus datos',
};
const Confeti = () => (
  <div className="confeti" aria-hidden="true">
    {Array.from({ length: 24 }, (_, i) => (
      <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 60}ms` }} />
    ))}
  </div>
);
const MENU = [['Dashboard', 'inicio'], ['Clientes', 'clientes'], ['Tarjetas', 'tarjeta'], ['Recompensas', 'premio'], ['Historial', 'reloj'], ['Configuración', 'ajustes']];
const fecha = (h) => (h.tipo ? new Date(h.fecha).toLocaleString('es-GT') : h.fechaCanje || h.fecha);
const Barra = ({ n }) => <div className="barra"><i style={{ width: `${(n / 9) * 100}%` }} /></div>;

function Movimientos({ lista }) {
  if (!lista.length) return <p>Todavía no hay movimientos.</p>;
  return lista.map((h, i) => (
    <div className="mov" key={i}>
      <div>
        <strong>{h.cliente || (h.tipo === 'sello' ? `Sello ${h.sello} de 9` : 'Premio canjeado')}</strong>
        <small>Tarjeta #{h.numero} · {h.empleado || 'Sin registro'}</small>
      </div>
      <small>{fecha(h)}</small>
    </div>
  ));
}

function Panel({ usuario }) {
  const [clientes, setClientes] = useState([]);
  const [pagina, setPagina] = useState('Dashboard');
  const [busqueda, setBusqueda] = useState('');
  const [form, setForm] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [vista, setVista] = useState(null);
  const [qr, setQr] = useState(null);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [alternado, setAlternado] = useState(false);
  const [elegido, setElegido] = useState(null);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3000);
    return () => clearTimeout(t);
  }, [aviso]);

  const cargar = useCallback(
    () => listar().then(setClientes).catch((e) => setError(e.message)), []);
  useEffect(() => { cargar(); }, [cargar]);

  async function hacer(accion) {
    setOcupado(true);
    setError('');
    let bien = true;
    try { await accion(); } catch (e) { bien = false; setError(e.message); }
    await cargar();
    setOcupado(false);
    return bien;
  }

  function sello(c) {
    const canje = c.stamps >= 9;
    setConfirmar({
      c,
      texto: canje ? `¿Ya entregaste la pipeta a ${c.name}?` : `¿Agregar un sello a ${c.name}?`,
    });
  }

  async function aceptar() {
    const { c } = confirmar;
    setConfirmar(null);
    if (!(await hacer(() => avanzar(c)))) return;
    const lleno = c.stamps === 8;
    const texto = c.stamps >= 9
      ? `Premio entregado a ${c.name}`
      : lleno ? `¡Premio listo para ${c.name}!` : `Sello agregado a ${c.name}`;
    setAviso({ texto, fiesta: lleno, id: Date.now() });
  }

  async function mostrarQr(c) {
    const enlace = `${window.location.origin}/?c=${c.token}`;
    setQr({ c, enlace, img: await QRCode.toDataURL(enlace, { width: 600 }) });
  }

  function enviar(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    hacer(async () => {
      await guardarCliente({
        id: form.id, name: f.get('name').trim(),
        pet: f.get('pet').trim(), phone: f.get('phone').trim(),
      });
      setForm(null);
      setAviso({ texto: 'Cliente guardado', id: Date.now() });
    });
  }

  if (vista) return <Cliente cliente={vista === 'demo' ? null : vista} onBack={() => { setVista(null); cargar(); }} />;

  const ir = (p) => { setAlternado(false); setPagina(p); setPerfil(null); setBusqueda(''); };
  const actual = clientes.find((c) => c.id === perfil);
  const listos = clientes.filter((c) => c.stamps >= 9);
  const movimientos = clientes
    .flatMap((c) => (c.historial || []).map((h) => ({ ...h, cliente: `${c.name} · ${h.tipo === 'sello' ? `sello ${h.sello}` : 'canje'}` })))
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const lista = clientes.filter((c) =>
    `${c.name} ${c.pet} ${c.phone}`.toLowerCase().includes(busqueda.toLowerCase()));

  const botonSello = (c) => (
    <button className="btn" disabled={ocupado} onClick={() => sello(c)}>
      {c.stamps >= 9 ? 'Canjear' : '+ Sello'}
    </button>
  );
  const fila = (c) => (
    <div className="cliente-row" key={c.id}>
      <div><strong>{c.name}</strong><small>{c.pet} · {c.phone}</small></div>
      <div className="avance"><small>{c.stamps} / 9</small><Barra n={c.stamps} /></div>
      <span className={c.stamps >= 9 ? 'estado listo' : 'estado'}>{c.stamps >= 9 ? 'Premio listo' : 'En curso'}</span>
      <button onClick={() => setPerfil(c.id)}>Ver perfil</button>
      {botonSello(c)}
    </div>
  );
  const tc = clientes.find((c) => c.id === elegido) || clientes[0];
  const ultima = tc && (tc.historial || []).filter((h) => h.tipo === 'sello').pop();
  const respaldo = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(clientes, null, 2)], { type: 'application/json' }));
    a.download = 'clientes-caleb.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const limite = new Date(Date.now() + 30 * 864e5).toLocaleDateString('en-CA');
  const recordatorios = clientes
    .flatMap((c) => mascotasDe(c).flatMap((m) => (m.registros || [])
      .filter((r) => r.proxima && r.proxima <= limite)
      .map((r) => ({ ...r, c, mascota: m.nombre }))))
    .sort((a, b) => a.proxima.localeCompare(b.proxima));
  const whatsapp = (r) => {
    const n = (r.c.phone || '').replace(/\D/g, '');
    const texto = `Hola ${r.c.name}, te recordamos: ${r.detalle} de ${r.mascota} el ${dia(r.proxima)}. Veterinaria Caleb.`;
    return `https://wa.me/${n.length === 8 ? `502${n}` : n}?text=${encodeURIComponent(texto)}`;
  };
  const buscador = (
    <input placeholder="Buscar cliente, mascota o teléfono"
      value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
  );

  return (
    <div className={alternado ? 'panel v2 alternado' : 'panel v2'}>
      <aside>
        <div className="marca">
          <Huella />
          <div>Veterinaria<b>Caleb</b></div>
        </div>
        <nav>
          {MENU.map(([p, icono]) => (
            <button key={p} className={pagina === p ? 'activo' : ''} onClick={() => ir(p)}>
              <Icono n={icono} /> {p}
            </button>
          ))}
        </nav>
        <div className="firma">
          <Huella />
          <strong><em>Pet</em>Loyalty</strong>
          <small>by Hotaru Studio</small>
        </div>
      </aside>

      <main>
        <div className="barra-top">
          <button className="hamburguesa" aria-label="Menú" onClick={() => setAlternado(!alternado)}>☰</button>
          <button className="empleado" onClick={() => ir('Configuración')}>
            <span><Icono n="persona" /></span> Empleado ⌄
          </button>
        </div>
        <div className="contenido">
        <header className="fila">
          <div className="titulo">
            <span className="titulo-icono"><Icono n={MENU.find((m) => m[0] === pagina)[1]} /></span>
            <div>
              <h1>{actual ? actual.name : pagina}</h1>
              <p>{SUB[pagina]}</p>
            </div>
          </div>
          {(actual || pagina === 'Dashboard' || pagina === 'Clientes') && (
            <div>
              <button onClick={() => setVista(actual || clientes[0] || 'demo')}>Vista del cliente</button>
              <button className="btn" onClick={() => setForm({})}>+ Nuevo cliente</button>
            </div>
          )}
        </header>
        {!sb && <p className="alerta">Modo de prueba: los datos solo se guardan en este navegador.</p>}
        {sb && usuario && <button className="salir-movil" onClick={() => sb.auth.signOut()}>Cerrar sesión</button>}
        {error && <p className="alerta">{error}</p>}

        {actual && (
          <>
            <button onClick={() => setPerfil(null)}>← Volver</button>
            <section className="caja">
              <p>{actual.phone}<br />{actual.pet}</p>
              <div className="cartilla-admin">
                <p><strong>Tarjeta #{actual.cardNumber}</strong></p>
                <Cartilla sellos={actual.stamps} />
              </div>
              <div className="acciones">
                {botonSello(actual)}
                <button onClick={() => setForm(actual)}>Editar cliente</button>
                {sb
                  ? <button onClick={() => mostrarQr(actual)}>QR personal</button>
                  : <small>El QR se activa al conectar la base de datos.</small>}
              </div>
            </section>
            <Mascotas key={actual.id} cliente={actual} ocupado={ocupado}
              onGuardar={(lista) => hacer(() => guardarMascotas(actual.id, lista))} />
            <section className="caja">
              <h2>Historial</h2>
              <Movimientos lista={[...(actual.historial || [])].reverse()} />
            </section>
          </>
        )}

        {!actual && pagina === 'Dashboard' && (
          <div className="stats">
            <div className="caja">Total de clientes<b>{clientes.length}</b></div>
            <div className="caja">Sellos activos<b>{clientes.reduce((s, c) => s + c.stamps, 0)}</b></div>
            <div className="caja">Premios pendientes<b>{listos.length}</b></div>
          </div>
        )}

        {!actual && (pagina === 'Dashboard' || pagina === 'Clientes') && (
          <section className="caja">
            <h2>{pagina === 'Dashboard' ? 'Clientes recientes' : 'Todos los clientes'}</h2>
            {buscador}
            {(pagina === 'Dashboard' && !busqueda ? lista.slice(-5).reverse() : lista).map(fila)}
            {!lista.length && (
              <div className="vacio">
                <Icono n="huella" />
                <p>{busqueda ? 'No encontramos coincidencias.' : 'Todavía no hay clientes.'}</p>
                {!busqueda && <button className="btn" onClick={() => setForm({})}>Crear el primero</button>}
              </div>
            )}
          </section>
        )}

        {!actual && pagina === 'Dashboard' && (
          <>
            <section className="caja">
              <h2>Recordatorios (vencidos y próximos 30 días)</h2>
              {!recordatorios.length && <p>No hay fechas pendientes.</p>}
              {recordatorios.map((r) => (
                <div className="mov" key={`${r.c.id}-${r.id}`}>
                  <div><strong>{r.mascota}: {r.detalle}</strong><small>{r.c.name} · {dia(r.proxima)}</small></div>
                  <a href={whatsapp(r)} target="_blank" rel="noreferrer">Enviar WhatsApp</a>
                </div>
              ))}
            </section>
            <section className="banner">
              <h2>9 sellos = 1 pipeta gratis</h2>
              <p>Pequeños premios. Grandes vínculos.</p>
            </section>
            <section className="caja">
              <h2>Actividad reciente</h2>
              <Movimientos lista={movimientos.slice(0, 5)} />
            </section>
          </>
        )}

        {!actual && pagina === 'Tarjetas' && !tc && (
          <section className="caja vacio">
            <p>Todavía no hay cartillas.</p>
            <button className="btn" onClick={() => setForm({})}>+ Nuevo cliente</button>
          </section>
        )}

        {!actual && pagina === 'Tarjetas' && tc && (
          <>
            {clientes.length > 1 && <select aria-label="Cliente" value={tc.id} onChange={(e) => setElegido(Number(e.target.value))}>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>}
            <div className="dos">
              <article className="mini">
                <div className="quien">
                  <span className="foto"><Avatar m={mascotasDe(tc)[0]} /></span>
                  <div><strong>{tc.name}</strong><small>📞 {tc.phone || 'Sin teléfono'}</small></div>
                  <span className="activo-chip"><Huella /> Cliente Activo</span>
                </div>
                <Cartilla sellos={tc.stamps} />
              </article>
              <div>
                <section className="mini acciones-panel">
                  <h2>ⓘ Acciones</h2>
                  <button className="btn" disabled={ocupado || tc.stamps >= 9} onClick={() => sello(tc)}>+ Agregar Sello</button>
                  <button disabled={ocupado || tc.stamps < 9} onClick={() => sello(tc)}><Icono n="premio" /> Registrar Canje</button>
                  <button onClick={() => setPerfil(tc.id)}><Icono n="reloj" /> Ver Historial</button>
                  <button disabled={ocupado} onClick={async () => {
                    if (await hacer(async () => {})) setAviso({ texto: 'Datos actualizados', id: Date.now() });
                  }}>⟳ Actualizar</button>
                </section>
                <section className="mini">
                  <h2>Información del Cliente</h2>
                  <dl>
                    <dt>Mascotas:</dt><dd>{tc.pet}</dd>
                    <dt>Cartilla Actual:</dt><dd>{tc.stamps} de 9 sellos</dd>
                    <dt>Estado:</dt><dd><span className="activo-chip">{tc.stamps >= 9 ? 'Premio listo' : 'Activa'}</span></dd>
                    <dt>Última compra:</dt>
                    <dd>{ultima ? new Date(ultima.fecha).toLocaleDateString('es-GT') : 'Sin registro'}</dd>
                  </dl>
                </section>
              </div>
            </div>
          </>
        )}

        {!actual && pagina === 'Historial' && (
          <section className="caja"><Movimientos lista={movimientos} /></section>
        )}

        {!actual && pagina === 'Configuración' && (
          <section className="caja acciones-panel">
            <p>Sesión: <strong>{usuario}</strong></p>
            <p>Premio: <strong>1 pipeta gratis con 9 sellos</strong></p>
            <button onClick={respaldo}>Descargar respaldo de clientes</button>
            {sb && <button onClick={() => sb.auth.signOut()}>Cerrar sesión</button>}
          </section>
        )}

        {!actual && pagina === 'Recompensas' && (
          <>
            <section className="caja">
              <h2>Pendientes de entrega</h2>
              {listos.length ? listos.map(fila) : <p>No hay premios pendientes.</p>}
            </section>
            <section className="caja">
              <h2>Premios entregados</h2>
              <Movimientos lista={movimientos.filter((h) => h.tipo !== 'sello')} />
            </section>
          </>
        )}
        </div>
      </main>

      {confirmar && (
        <div className="fondo">
          <div className="caja modal" role="alertdialog" aria-label={confirmar.texto}>
            <h2>{confirmar.texto}</h2>
            <button className="btn" autoFocus onClick={aceptar}>Confirmar</button>
            <button onClick={() => setConfirmar(null)}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="toast-zona" role="status">
        {aviso && <div className="toast" key={aviso.id}>{aviso.texto}</div>}
      </div>
      {aviso?.fiesta && <Confeti key={aviso.id} />}

      {form && (
        <div className="fondo">
          <form className="caja modal" onSubmit={enviar}>
            <h2>{form.id ? 'Editar cliente' : 'Nuevo cliente'}</h2>
            <input name="name" placeholder="Nombre del cliente" defaultValue={form.name} required pattern=".*\S.*" />
            {form.id
              ? <input type="hidden" name="pet" value={form.pet} />
              : <input name="pet" placeholder="Nombre de la mascota" required pattern=".*\S.*" />}
            <input name="phone" type="tel" placeholder="Teléfono (opcional)" defaultValue={form.phone} />
            <button className="btn" disabled={ocupado}>Guardar</button>
            <button type="button" onClick={() => setForm(null)}>Cancelar</button>
          </form>
        </div>
      )}

      {qr && (
        <div className="fondo">
          <div className="caja modal">
            <h2>QR de {qr.c.name}</h2>
            <img src={qr.img} alt="Código QR de la tarjeta" />
            <a className="btn" href={qr.img} download={`qr-${qr.c.id}.png`}>Descargar QR</a>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Tu tarjeta de Veterinaria Caleb: ${qr.enlace}`)}`} target="_blank" rel="noreferrer">Enviar por WhatsApp</a>
            <a href={qr.enlace} target="_blank" rel="noreferrer">Abrir tarjeta</a>
            <button onClick={() => setQr(null)}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [sesion, setSesion] = useState(undefined);
  useEffect(() => {
    if (!sb) return;
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (token) return <TarjetaPublica />;
  if (sb && sesion === undefined) return <p className="aviso">Cargando…</p>;
  if (sb && !sesion) return <Login />;
  return <Panel usuario={sesion?.user.email || 'Administrador'} />;
}
