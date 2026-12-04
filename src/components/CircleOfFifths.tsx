"use client";

import { getChord } from "@/lib/music";

// Kvinthjulet med klokken fra C: C G D A E B F# Db Ab Eb Bb F
const MAJORS = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
// Relative mollakkorder i samme sektor: Am Em Bm F#m C#m G#m D#m Bbm Fm Cm Gm Dm
const MINORS = [
  "Am", "Em", "Bm", "F#m", "C#m", "G#m", "D#m", "Bbm", "Fm", "Cm", "Gm", "Dm",
];

const SIZE = 240;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R_OUT = 112;
const R_MID = 74;
const R_IN = 38;

function polar(r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}

// sti for et ringsegment (annular sector) mellom to radier og to vinkler
function segment(rOuter: number, rInner: number, a0: number, a1: number): string {
  const [x0, y0] = polar(rOuter, a0);
  const [x1, y1] = polar(rOuter, a1);
  const [x2, y2] = polar(rInner, a1);
  const [x3, y3] = polar(rInner, a0);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${x0} ${y0} A${rOuter} ${rOuter} 0 ${large} 1 ${x1} ${y1} L${x2} ${y2} A${rInner} ${rInner} 0 ${large} 0 ${x3} ${y3} Z`;
}

type Props = {
  onAddChord: (symbol: string) => void;
  chords: string[]; // akkorder som allerede ligger i progresjonen
};

export default function CircleOfFifths({ onAddChord, chords }: Props) {
  const isActive = (symbol: string) =>
    chords.some((c) => getChord(c)?.symbol === symbol);

  const renderRing = (
    symbols: string[],
    rOuter: number,
    rInner: number,
    major: boolean,
  ) =>
    symbols.map((symbol, i) => {
      const a0 = i * 30 + 1.5;
      const a1 = (i + 1) * 30 - 1.5;
      const [lx, ly] = polar((rOuter + rInner) / 2, (a0 + a1) / 2);
      const active = isActive(symbol);
      const base = major
        ? "fill-amber-100 stroke-amber-300 hover:fill-amber-200 dark:fill-amber-950 dark:stroke-amber-800 dark:hover:fill-amber-900"
        : "fill-sky-100 stroke-sky-300 hover:fill-sky-200 dark:fill-sky-950 dark:stroke-sky-800 dark:hover:fill-sky-900";
      const activeCls = major
        ? "fill-amber-400 dark:fill-amber-600"
        : "fill-sky-400 dark:fill-sky-600";
      return (
        <g key={symbol}>
          <path
            d={segment(rOuter, rInner, a0, a1)}
            onClick={() => onAddChord(symbol)}
            strokeWidth={1}
            className={`cursor-pointer transition-colors ${
              active ? activeCls : base
            }`}
          >
            <title>{symbol} — klikk for å legge til i progresjonen</title>
          </path>
          <text
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="central"
            className={`pointer-events-none ${
              major ? "text-xs" : "text-[10px]"
            } ${
              active
                ? "font-bold fill-zinc-900 dark:fill-white"
                : "fill-zinc-600 dark:fill-zinc-300"
            }`}
          >
            {symbol}
          </text>
        </g>
      );
    });

  return (
    <section className="flex flex-col items-center gap-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-sm font-medium">Kvinthjul</h2>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-56 w-56 sm:h-60 sm:w-60">
        {renderRing(MAJORS, R_OUT, R_MID, true)}
        {renderRing(MINORS, R_MID, R_IN, false)}
        <circle
          cx={CX}
          cy={CY}
          r={R_IN - 6}
          className="fill-zinc-50 stroke-zinc-200 dark:fill-zinc-900 dark:stroke-zinc-800"
        />
        <text
          x={CX}
          y={CY}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-zinc-400 text-[9px] dark:fill-zinc-500"
        >
          klikk = legg til
        </text>
      </svg>
      <p className="max-w-56 text-center text-xs text-zinc-500 dark:text-zinc-400">
        Dur ytterst, moll innerst. Klikk en akkord for å legge den til i
        progresjonen.
      </p>
    </section>
  );
}
