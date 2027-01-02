import { Box } from '@mui/material';

/**
 * Розарий, как его держат в руках: крест, подвеска из пяти бусин, медальон и круг из пяти десятков.
 * Крупные бусины «Отче наш», мелкие «Радуйся, Мария», всего 59. «Слава Отцу» читают между бусинами, на цепочке.
 */
export const INTRO = 6;
export const DECADE = 12;
export const LAST = INTRO + 5 * DECADE;

type Kind = 'cross' | 'our' | 'hail' | 'glory' | 'medal';
interface Spot {
  kind: Kind;
  x: number;
  y: number;
}
const CX = 160;
const CY = 156;
const RX = 138;
const RY = 142;
const MEDAL: Spot = { kind: 'medal', x: CX, y: CY + RY + 6 };

/** Места по порядку чтения: у каждого шага розария своё. */
const spots: Spot[] = (() => {
  const at = (kind: Kind, y: number): Spot => ({ kind, x: CX, y });
  const list = [
    at('cross', 452),
    at('our', 409),
    at('hail', 391),
    at('hail', 377),
    at('hail', 363),
    at('glory', 353.5),
    at('our', 342),
  ];
  // круг: от медальона влево вверх и по часовой стрелке
  const ring: [Kind, number][] = [];
  let way = 2.1;
  for (let d = 0; d < 5; d++) {
    if (d) {
      ring.push(['our', way]);
      way += 1.55;
    }
    for (let i = 0; i < 10; i++, way++) ring.push(['hail', way]);
    ring.push(['glory', way - 0.05]);
    way += 1.05;
  }
  const whole = way - 1 + 1.05;
  // равные шаги по длине овала
  const N = 720;
  const point = (i: number) => {
    const a = Math.PI / 2 + (i / N) * 2 * Math.PI;
    return [CX + Math.cos(a) * RX, CY + Math.sin(a) * RY];
  };
  const run = [0];
  for (let i = 1; i <= N; i++) {
    const [ax, ay] = point(i - 1);
    const [bx, by] = point(i);
    run.push(run[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  for (const [kind, w] of ring) {
    const need = (w / whole) * run[N];
    const [x, y] = point(run.findIndex((r) => r >= need));
    list.push({ kind, x, y });
  }
  return [...list, MEDAL];
})();

const COLOR: Record<Kind, [string, string, string]> = {
  cross: ['#c08a5a', '#8a5a34', '#5c3a20'],
  our: ['#b9d2ff', '#4f7fd6', '#2c4f97'],
  hail: ['#ffd9e0', '#e58398', '#b04e68'],
  glory: ['#fff3c4', '#f5bd48', '#b67f16'],
  medal: ['#fff3c4', '#e9bc55', '#a97a1f'],
};
const SIZE = { our: 8.6, hail: 5.9, glory: 3.3 };

function Crucifix() {
  return (
    <g>
      <path
        d="M154 420h12v22h20v12h-20v38h-12v-38h-20v-12h20z"
        fill="url(#rz-cross)"
        stroke="#5c3a20"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <rect x="153" y="425" width="14" height="5" rx="1" fill="#fff3c4" stroke="#a97a1f" strokeWidth=".6" />
      <g fill="none" stroke="#f3ead6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M138 446q12 1 22 5q10-4 22-5" strokeWidth="2.6" />
        <path d="M160 451v14" strokeWidth="5.4" />
        <path d="M160 466l-1 17" strokeWidth="3.4" />
      </g>
      <path d="M156 463h8l-1 6h-6z" fill="#fff" stroke="#c9b894" strokeWidth=".5" />
      <circle cx="161" cy="442.5" r="3.5" fill="#f3ead6" />
      <path d="M157.6 441.6q3.2-2.8 6.6 0" fill="none" stroke="#8a5a34" strokeWidth="1.3" />
    </g>
  );
}
function Medal() {
  const { x, y } = MEDAL;
  return (
    <g>
      <ellipse cx={x} cy={y} rx="14" ry="17" fill="url(#rz-medal)" stroke="#a97a1f" strokeWidth="1" />
      <ellipse cx={x} cy={y} rx="11" ry="14" fill="#dfe8fb" stroke="#a97a1f" strokeWidth=".7" />
      {/* Мария в синем покрове, с сиянием */}
      <circle cx={x} cy={y - 5.5} r="5.2" fill="#ffe6ad" />
      <path d={`M${x} ${y - 9.6}q4 .6 4 5q3 5 4.4 13.2q-8.4 4-16.8 0q1.4-8.2 4.4-13.2q0-4.4 4-5z`} fill="#4f7fd6" />
      <circle cx={x} cy={y - 5.3} r="2.3" fill="#f6d9bf" />
      <path d={`M${x - 1.8} ${y - 1.5}h3.6l1.2 11h-6z`} fill="#fff" />
    </g>
  );
}

/** step: сколько шагов прочитано; следующий светится. */
export function RosaryBeads({ step, label, onClick }: { step: number; label: string; onClick: () => void }) {
  const done = step > LAST;
  const now = done ? null : spots[step];
  const gold = spots
    .slice(0, Math.min(step, LAST) + 1)
    .flatMap((s, i) => (i === INTRO + 1 ? [MEDAL, s] : [s]))
    .map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`)
    .join(' ');
  return (
    <Box
      component="svg"
      viewBox="0 0 320 496"
      aria-hidden
      onClick={onClick}
      sx={{
        display: 'block',
        height: { xs: 'min(300px, 40vh)', sm: 'min(496px, 62vh)' },
        maxWidth: '100%',
        mx: 'auto',
        cursor: 'pointer',
        '@keyframes rz': { '50%': { opacity: 0.35 } },
      }}
    >
      <defs>
        {(Object.keys(COLOR) as Kind[]).map((k) => (
          <radialGradient key={k} id={'rz-' + k} cx=".36" cy=".3" r=".8">
            <stop offset="0" stopColor={COLOR[k][0]} />
            <stop offset=".5" stopColor={COLOR[k][1]} />
            <stop offset="1" stopColor={COLOR[k][2]} />
          </radialGradient>
        ))}
      </defs>
      <g fill="none" stroke="#b9ab90" strokeWidth="2">
        <ellipse cx={CX} cy={CY} rx={RX} ry={RY} />
        <path d={`M${CX} ${CY + RY}V424`} />
      </g>
      {step > 0 && <polyline points={gold} fill="none" stroke="#f5bd48" strokeWidth="4" strokeLinejoin="round" />}
      {now && now.kind !== 'cross' && now.kind !== 'medal' && (
        <circle cx={now.x} cy={now.y} r={SIZE[now.kind] + 7} fill="#ffcf5c" style={{ animation: 'rz 1.8s infinite' }} />
      )}
      {now?.kind === 'cross' && (
        <ellipse cx={CX} cy="455" rx="42" ry="44" fill="#ffe6ad" style={{ animation: 'rz 1.8s infinite' }} />
      )}
      {now?.kind === 'medal' && (
        <ellipse cx={now.x} cy={now.y} rx="22" ry="25" fill="#ffcf5c" style={{ animation: 'rz 1.8s infinite' }} />
      )}
      <Crucifix />
      {spots.map((s, i) => {
        if (s.kind === 'cross' || s.kind === 'medal') return null;
        const r = SIZE[s.kind] + (i === step ? 1.6 : 0);
        return (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={r}
            fill={`url(#rz-${s.kind})`}
            stroke={i < step ? '#f5bd48' : COLOR[s.kind][2]}
            strokeWidth={i < step ? 1.8 : 0.5}
          />
        );
      })}
      <Medal />
      <text x={CX} y={CY + 6} fill="#38405f" fontSize="19" fontWeight="600" textAnchor="middle">
        {label}
      </text>
    </Box>
  );
}

/** Что значит каждый цвет. */
export const LEGEND: [Kind, string][] = [
  ['cross', 'Символ веры'],
  ['our', 'Отче наш'],
  ['hail', 'Радуйся, Мария'],
  ['glory', 'Слава Отцу'],
];
export const Dot = ({ kind }: { kind: Kind }) => (
  <Box
    component="span"
    sx={{
      width: kind === 'our' ? 16 : kind === 'glory' ? 9 : 12,
      height: kind === 'our' ? 16 : kind === 'glory' ? 9 : 12,
      borderRadius: kind === 'cross' ? 0.5 : '50%',
      background: `radial-gradient(circle at 36% 30%, ${COLOR[kind].join(', ')})`,
      flexShrink: 0,
    }}
  />
);
