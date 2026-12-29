const OREJAS = {
  Perro: <path d="M14 18C4 16 4 40 13 42zM50 18c10-2 10 22 1 24z" fill="#8a5a34" />,
  Gato: <path d="M13 30L14 6l18 14zM51 30L50 6 32 20z" fill="#8a63c0" />,
  Conejo: <path d="M22 26C14 0 27-2 29 24zM42 26C50 0 37-2 35 24z" fill="#b9a8dd" />,
  Ave: <path d="M32 18l-8-13 10 6 4-9 2 17z" fill="#ffcf40" />,
};
const CARA = { Perro: '#e9b56f', Gato: '#b9a8dd', Conejo: '#f4f1fb', Ave: '#6cc3a0' };

export default function Ilustracion({ especie }) {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label={especie || 'Mascota'} width="100%" height="100%">
      {OREJAS[especie]}
      <circle cx="32" cy="37" r="20" fill={CARA[especie] || '#ffcf40'} />
      <circle cx="24" cy="33" r="3" fill="#35205c" />
      <circle cx="40" cy="33" r="3" fill="#35205c" />
      {especie === 'Ave'
        ? <path d="M26 41h12l-6 9z" fill="#f08a2c" />
        : <path d="M28 41h8l-4 4zM32 45q-3 6-8 2M32 45q3 6 8 2" fill="#35205c" stroke="#35205c" strokeWidth="1.5" />}
    </svg>
  );
}
