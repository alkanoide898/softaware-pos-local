import { useId } from 'react';

const HEART_PATH =
  'M32 47.5 C 20.6 39.5, 14 32, 14 24.3 C 14 17.6, 19 13.4, 24.3 13.4 C 27.9 13.4, 30.6 15.3, 32 18.4 C 33.4 15.3, 36.1 13.4, 39.7 13.4 C 45 13.4, 50 17.6, 50 24.3 C 50 32, 43.4 39.5, 32 47.5 Z';

/**
 * Marca original de Puka y Garu Sushi: un corazón onigiri (arroz + alga nori)
 * con carita kawaii sobre un sello rojo cereza. Se usa en login, navbar y favicon.
 */
export function BrandMark({ className = 'w-10 h-10', title }) {
  const uid = useId().replace(/[:]/g, '');
  const bgId = `bm-bg-${uid}`;
  const heartClipId = `bm-heart-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff6b7f" />
          <stop offset="1" stopColor="#d41438" />
        </linearGradient>
        <clipPath id={heartClipId}>
          <path d={HEART_PATH} />
        </clipPath>
      </defs>

      <rect x="1.5" y="1.5" width="61" height="61" rx="19" fill={`url(#${bgId})`} />
      <circle cx="49" cy="14" r="10" fill="#fff" opacity=".1" />

      {/* Sombra de la pegatina */}
      <path d={HEART_PATH} fill="#2a1a22" transform="translate(0,1.5)" />
      <path d={HEART_PATH} fill="#fff8ef" />

      {/* Alga nori envolviendo la base del corazón */}
      <g clipPath={`url(#${heartClipId})`}>
        <rect x="10" y="37" width="44" height="15" fill="#2a1a22" />
        <rect x="14" y="40" width="10" height="2.2" rx="1.1" fill="#fff" opacity=".2" />
        <path d={HEART_PATH} fill="none" stroke="#2a1a22" strokeWidth="2.4" />
      </g>

      {/* Carita kawaii */}
      <circle cx="26.3" cy="28" r="2.2" fill="#2a1a22" />
      <circle cx="37.7" cy="28" r="2.2" fill="#2a1a22" />
      <circle cx="27.1" cy="27.2" r=".7" fill="#fff" />
      <circle cx="38.5" cy="27.2" r=".7" fill="#fff" />
      <path d="M28.6 32 Q 32 35.4 35.4 32" fill="none" stroke="#2a1a22" strokeWidth="2.1" strokeLinecap="round" />
      <ellipse cx="21.6" cy="31.6" rx="2.4" ry="1.5" fill="#ff8fa0" opacity=".85" />
      <ellipse cx="42.4" cy="31.6" rx="2.4" ry="1.5" fill="#ff8fa0" opacity=".85" />
    </svg>
  );
}
