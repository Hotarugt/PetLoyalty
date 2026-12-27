const P = {
  reloj: 'M4 12a8 8 0 108-8 8 8 0 00-7 4M4 3v5h5M12 8v5l3 2',
  ajustes: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  persona: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0z',
  inicio: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  clientes: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 016-6h2a6 6 0 016 6v1M17 4a4 4 0 010 7M22 21v-1a6 6 0 00-4-5.6',
  tarjeta: 'M3 5h18v14H3zM3 10h18',
  premio: 'M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7C9 7 7 6 7 4.500S9 2 12 7c3-5 5-4 5-2.500S15 7 12 7',
  candado: 'M6 11h12v10H6zM8.500 11V7a3.500 3.500 0 017 0v4',
  huella: 'M5 9.500v1M9 5v1.500M15 5v1.500M19 9.500v1M8 19c-2-1 0-6 4-6s6 5 4 6-3-.5-4-.5-2 1.500-4 .5z',
};

export default function Icono({ n }) {
  return (
    <svg className="icono" viewBox="0 0 24 24" aria-hidden="true">
      <path d={P[n]} />
    </svg>
  );
}
