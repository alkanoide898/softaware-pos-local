import { useId } from 'react';

/**
 * Ilustración original de las mascotas del local:
 * - Puka: la anfitriona alegre de rodete doble, vestido rojo y corazón en el delantal.
 * - Garu: el pequeño ninja de capucha oscura, cinta roja y brazos cruzados.
 * - Un maki roll amistoso completa la escena.
 * Es arte propio de estilo kawaii inspirado en el nombre del local, no reproduce
 * personajes ni ilustraciones de terceros.
 */
export function PukaGaruSticker({ className = 'w-full h-auto', title }) {
  const uid = useId().replace(/[:]/g, '');
  const softId = `pg-soft-${uid}`;

  return (
    <svg
      viewBox="0 0 420 320"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <filter id={softId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#9d1531" floodOpacity=".18" />
        </filter>
      </defs>

      {/* Halo blush con anillo punteteado */}
      <circle cx="210" cy="160" r="132" fill="#ffe4e8" opacity=".75" />
      <circle
        cx="210"
        cy="160"
        r="132"
        fill="none"
        stroke="#ffc7cf"
        strokeWidth="3"
        strokeDasharray="3 12"
        strokeLinecap="round"
      />

      {/* Corazones y destellos flotantes */}
      <g fill="#e11d3f">
        <path d="M72 84 c-8-6-14-11-14-18 0-5 4-8 8-8 3 0 5 1.5 6 4 1-2.5 3-4 6-4 4 0 8 3 8 8 0 7-6 12-14 18z" />
        <path
          d="M338 190 c-6-4.5-10-8-10-13.5 0-3.8 3-6 6-6 2.2 0 3.7 1.1 4.5 3 0.8-1.9 2.3-3 4.5-3 3 0 6 2.2 6 6 0 5.5-4 9-10 13.5z"
          opacity=".75"
        />
      </g>
      <g fill="none" strokeLinecap="round">
        <path d="M352 86 v12 M346 92 h12" stroke="#ffc857" strokeWidth="5" />
        <path d="M58 170 v9 M53.5 174.5 h9" stroke="#ff9daa" strokeWidth="4" />
        <path d="M328 140 v8 M324 144 h8" stroke="#ffc857" strokeWidth="4" />
      </g>

      {/* ===== PUKA ===== */}
      <g filter={`url(#${softId})`}>
        {/* Rodetes y moño */}
        <circle cx="112" cy="82" r="23" fill="#2a1a22" stroke="#2a1a22" strokeWidth="4" />
        <circle cx="188" cy="82" r="23" fill="#2a1a22" stroke="#2a1a22" strokeWidth="4" />
        <g fill="#e11d3f" stroke="#2a1a22" strokeWidth="4" strokeLinejoin="round">
          <path d="M96 68 C 88 60, 80 62, 80 69 C 80 76, 88 78, 96 72 Z" />
          <path d="M96 68 C 102 59, 110 60, 111 66 C 112 73, 104 76, 96 72 Z" />
        </g>
        <circle cx="96" cy="70" r="5" fill="#ff5a70" stroke="#2a1a22" strokeWidth="3.5" />
        <circle cx="188" cy="92" r="11" fill="#2a1a22" />
        <circle cx="188" cy="92" r="5" fill="#e11d3f" stroke="#2a1a22" strokeWidth="2.5" />

        {/* Cabello, orejas y cara */}
        <circle cx="150" cy="128" r="51" fill="#2a1a22" />
        <circle cx="101" cy="132" r="9" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="4" />
        <circle cx="199" cy="132" r="9" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="4" />
        <circle cx="150" cy="128" r="46" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="4.5" />
        <path
          d="M104 124 C 100 86, 124 66, 150 66 C 176 66, 200 86, 196 124 C 187 109, 174 105, 162 111 C 156 100, 142 100, 135 111 C 123 105, 112 110, 104 124 Z"
          fill="#2a1a22"
          stroke="#2a1a22"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M124 88 C 132 79, 145 76, 156 78" fill="none" stroke="#ff9daa" strokeWidth="4" strokeLinecap="round" opacity=".65" />

        {/* Ojos, cejas, rubor y sonrisa */}
        <ellipse cx="131" cy="131" rx="6.5" ry="8.5" fill="#2a1a22" />
        <ellipse cx="169" cy="131" rx="6.5" ry="8.5" fill="#2a1a22" />
        <circle cx="133" cy="128" r="2.5" fill="#fff" />
        <circle cx="171" cy="128" r="2.5" fill="#fff" />
        <path d="M122 116 Q 130 112 138 116" fill="none" stroke="#2a1a22" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M162 116 Q 170 112 178 116" fill="none" stroke="#2a1a22" strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="119" cy="145" rx="8" ry="4.5" fill="#ff8fa0" opacity=".8" />
        <ellipse cx="181" cy="145" rx="8" ry="4.5" fill="#ff8fa0" opacity=".8" />
        <path d="M142 146 Q 150 155 158 146 Z" fill="#bd1434" stroke="#2a1a22" strokeWidth="3.5" strokeLinejoin="round" />

        {/* Vestido rojo */}
        <path
          d="M128 171 C 124 192, 118 212, 114 236 C 128 242, 172 242, 186 236 C 182 212, 176 192, 172 171 Z"
          fill="#e11d3f"
          stroke="#2a1a22"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />

        {/* Brazo saludando */}
        <path d="M129 176 C 112 170, 100 158, 94 146" fill="none" stroke="#2a1a22" strokeWidth="17" strokeLinecap="round" />
        <path d="M129 176 C 112 170, 100 158, 94 146" fill="none" stroke="#e11d3f" strokeWidth="10" strokeLinecap="round" />
        <circle cx="92" cy="142" r="11" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="4" />

        {/* Brazo hacia Garu */}
        <path d="M171 176 C 183 180, 191 186, 196 190" fill="none" stroke="#2a1a22" strokeWidth="17" strokeLinecap="round" />
        <path d="M171 176 C 183 180, 191 186, 196 190" fill="none" stroke="#e11d3f" strokeWidth="10" strokeLinecap="round" />
        <circle cx="199" cy="192" r="10" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="4" />

        {/* Cuello y corazón del delantal */}
        <path
          d="M134 172 C 138 184, 162 184, 166 172 L 158 170 C 156 175, 144 175, 142 170 Z"
          fill="#fff8ef"
          stroke="#2a1a22"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M150 208 c-7-5-11-8.5-11-13 0-3.5 2.7-5.8 5.8-5.8 2.2 0 4 1.1 5.2 3 1.2-1.9 3-3 5.2-3 3.1 0 5.8 2.3 5.8 5.8 0 4.5-4 8-11 13z"
          fill="#fff8ef"
          stroke="#2a1a22"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Piernas y zapatos */}
        <rect x="131" y="238" width="13" height="14" rx="6" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="4" />
        <rect x="156" y="238" width="13" height="14" rx="6" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="4" />
        <ellipse cx="135" cy="254" rx="13" ry="8" fill="#2a1a22" />
        <ellipse cx="165" cy="254" rx="13" ry="8" fill="#2a1a22" />
      </g>

      {/* ===== GARU ===== */}
      <g filter={`url(#${softId})`}>
        {/* Cintas de la cinta roja */}
        <path
          d="M306 104 C 324 94, 340 96, 353 86 C 348 101, 336 109, 316 112 Z"
          fill="#e11d3f"
          stroke="#2a1a22"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M308 112 C 326 116, 340 124, 350 138 C 334 134, 322 128, 310 120 Z"
          fill="#e11d3f"
          stroke="#2a1a22"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Cuerpo del ninja */}
        <path
          d="M249 169 C 245 190, 241 212, 238 236 C 254 243, 286 243, 302 236 C 299 212, 295 190, 291 169 Z"
          fill="#2f2738"
          stroke="#2a1a22"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <rect x="251" y="238" width="14" height="13" rx="6" fill="#2f2738" stroke="#2a1a22" strokeWidth="4" />
        <rect x="275" y="238" width="14" height="13" rx="6" fill="#2f2738" stroke="#2a1a22" strokeWidth="4" />
        <ellipse cx="255" cy="254" rx="13" ry="8" fill="#2a1a22" />
        <ellipse cx="285" cy="254" rx="13" ry="8" fill="#2a1a22" />

        {/* Cinturón rojo */}
        <rect x="239" y="198" width="62" height="12" rx="5" fill="#e11d3f" stroke="#2a1a22" strokeWidth="4" />
        <circle cx="301" cy="206" r="7" fill="#e11d3f" stroke="#2a1a22" strokeWidth="3.5" />

        {/* Brazos cruzados */}
        <path d="M251 180 C 264 192, 278 194, 290 188" fill="none" stroke="#2a1a22" strokeWidth="19" strokeLinecap="round" />
        <path d="M251 180 C 264 192, 278 194, 290 188" fill="none" stroke="#2f2738" strokeWidth="12" strokeLinecap="round" />
        <path d="M290 180 C 277 192, 262 194, 249 188" fill="none" stroke="#2a1a22" strokeWidth="19" strokeLinecap="round" />
        <path d="M290 180 C 277 192, 262 194, 249 188" fill="none" stroke="#3a3145" strokeWidth="12" strokeLinecap="round" />
        <circle cx="248" cy="189" r="8" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="3.5" />
        <circle cx="291" cy="189" r="8" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="3.5" />

        {/* Capucha y rostro */}
        <circle cx="270" cy="126" r="48" fill="#2f2738" stroke="#2a1a22" strokeWidth="4.5" />
        <rect x="238" y="107" width="64" height="36" rx="17" fill="#ffe0cf" stroke="#2a1a22" strokeWidth="4" />
        <ellipse cx="256" cy="126" rx="5.5" ry="7" fill="#2a1a22" />
        <ellipse cx="284" cy="126" rx="5.5" ry="7" fill="#2a1a22" />
        <circle cx="257.8" cy="123.5" r="2" fill="#fff" />
        <circle cx="285.8" cy="123.5" r="2" fill="#fff" />
        <path d="M247 115 L 260 118" stroke="#2a1a22" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M293 115 L 280 118" stroke="#2a1a22" strokeWidth="3.5" strokeLinecap="round" />

        {/* Cinta roja y nudo */}
        <path
          d="M224 101 C 244 91, 296 91, 316 101 L 316 111 C 296 101, 244 101, 224 111 Z"
          fill="#e11d3f"
          stroke="#2a1a22"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M238 100 C 250 96, 266 95, 280 96" fill="none" stroke="#ff9daa" strokeWidth="3.5" strokeLinecap="round" opacity=".8" />
        <circle cx="315" cy="106" r="8" fill="#ff5a70" stroke="#2a1a22" strokeWidth="3.5" />
        <path d="M240 156 C 248 162, 258 166, 270 167" fill="none" stroke="#4a4058" strokeWidth="4" strokeLinecap="round" opacity=".8" />
      </g>

      {/* Maki roll amistoso */}
      <g filter={`url(#${softId})`}>
        <circle cx="210" cy="276" r="24" fill="#2a1a22" stroke="#2a1a22" strokeWidth="4.5" />
        <circle cx="210" cy="276" r="16.5" fill="#fff8ef" />
        <circle cx="210" cy="276" r="7.5" fill="#ff8fa0" stroke="#e11d3f" strokeWidth="2" />
        <circle cx="201" cy="272" r="2.2" fill="#2a1a22" />
        <circle cx="219" cy="272" r="2.2" fill="#2a1a22" />
        <path d="M205.5 279 Q 210 282.5 214.5 279" fill="none" stroke="#2a1a22" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Corazón entre los dos */}
      <g transform="translate(194 52) rotate(-8)">
        <path
          d="M16 30 C 4 21.5, 0 16, 0 10.5 C 0 5.5, 3.6 2, 8 2 C 11 2, 14 3.8, 16 6.8 C 18 3.8, 21 2, 24 2 C 28.4 2, 32 5.5, 32 10.5 C 32 16, 28 21.5, 16 30 Z"
          fill="#fff8ef"
          stroke="#2a1a22"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M7 9.5 C 7.5 7, 9.5 6, 11.5 6" fill="none" stroke="#ffb3bd" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g fill="#fff8ef" stroke="#2a1a22" strokeWidth="3">
        <path d="M118 52 c-5-3.5-8-6-8-9.5 0-2.8 2-4.5 4.3-4.5 1.7 0 3 0.8 3.7 2.2 0.7-1.4 2-2.2 3.7-2.2 2.3 0 4.3 1.7 4.3 4.5 0 3.5-3 6-8 9.5z" />
        <path d="M282 48 c-4-2.8-6-4.8-6-7.5 0-2.2 1.6-3.6 3.5-3.6 1.3 0 2.3 0.6 2.5 1.7 0.6-1.1 1.6-1.7 3-1.7 1.9 0 3.5 1.4 3.5 3.6 0 2.7-2.4 4.7-6.5 7.5z" />
      </g>
    </svg>
  );
}
