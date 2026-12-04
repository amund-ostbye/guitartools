"use client";

import { useState } from "react";
import { getChord, qualityLabel, romanNumeralFor } from "@/lib/music";

// Kvinthjulet med klokken fra C: C G D A E B F# Db Ab Eb Bb F
const MAJORS = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
// Relative mollakkorder i samme sektor: Am Em Bm F#m C#m G#m D#m Bbm Fm Cm Gm Dm
const MINORS = [
  "Am", "Em", "Bm", "F#m", "C#m", "G#m", "D#m", "Bbm", "Fm", "Cm", "Gm", "Dm",
];

const SIZE = 340;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R_OUT = 150;
const R_MID = 100;
const R_IN = 55;

function polar(r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  // Rund av til 3 desimaler: Math.cos/sin kan variere i siste ulp mellom
  // JS-motorer (Node vs nettleser), og da blir path-d ulik -> hydration mismatch.
  const x = Math.round((CX + r * Math.cos(rad)) * 1000) / 1000;
  const y = Math.round((CY + r * Math.sin(rad)) * 1000) / 1000;
  return [x, y];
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

type Mode = "add" | "tonic";

type Props = {
  chords: string[]; // akkorder som ligger i progresjonen
  tonic: string; // valgt toneart (1'er)
  onAddChord: (symbol: string) => void;
  onSelectTonic: (symbol: string) => void;
};

export default function CircleOfFifths({
  chords,
  tonic,
  onAddChord,
  onSelectTonic,
}: Props) {
  const [mode, setMode] = useState<Mode>("add");
  const tonicChord = getChord(tonic);
  const inProgression = (s: string) =>
    chords.some((c) => getChord(c)?.symbol === s);
  const isTonic = (s: string) => getChord(s)?.symbol === tonicChord?.symbol;

  const renderRing = (
    symbols: string[],
    rOuter: number,
    rInner: number,
    major: boolean,
  ) =>
    symbols.map((symbol, i) => {
      const a0 = i * 30 + 2;
      const a1 = (i + 1) * 30 - 2;
      const mid = (a0 + a1) / 2;
      // akkordnavn ligger YTTERST i ringen, romertall-badge INNERST — da overlapper de ikke
      const labelR = rOuter - (major ? 14 : 12);
      const badgeR = rInner + 12;
      const [lx, ly] = polar(labelR, mid);
      const numeral = romanNumeralFor(symbol, tonic);
      const [bx, by] = polar(badgeR, mid);
      const active = inProgression(symbol);
      const tonicActive = isTonic(symbol);

      let fillCls: string;
      if (tonicActive) fillCls = "fill-zinc-700 dark:fill-zinc-500";
      else if (major)
        fillCls = active
          ? "fill-green-700 dark:fill-green-800"
          : "fill-green-600 hover:fill-green-500 dark:fill-green-700 dark:hover:fill-green-600";
      else
        fillCls = active
          ? "fill-green-400 dark:fill-green-700"
          : "fill-green-200 hover:fill-green-300 dark:fill-green-900 dark:hover:fill-green-800";

      const textCls = major || tonicActive
        ? "fill-white"
        : "fill-zinc-700 dark:fill-zinc-200";

      return (
        <g key={symbol}>
          <path
            d={segment(rOuter, rInner, a0, a1)}
            onClick={() =>
              mode === "add" ? onAddChord(symbol) : onSelectTonic(symbol)
            }
            strokeWidth={3}
            className={`cursor-pointer transition-colors ${fillCls} stroke-white dark:stroke-zinc-950`}
          >
            <title>
              {mode === "add"
                ? `${symbol} — legg til i progresjonen`
                : `${symbol} — sett som toneart (1'er)`}
            </title>
          </path>
          <text
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="central"
            className={`pointer-events-none font-semibold ${
              major ? "text-sm" : "text-xs"
            } ${active && !tonicActive ? "underline" : ""} ${textCls}`}
          >
            {symbol}
          </text>
          {numeral && (
            <g className="pointer-events-none">
              <circle
                cx={bx}
                cy={by}
                r={10}
                className="fill-amber-200 dark:fill-amber-800"
              />
              <text
                x={bx}
                y={by}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-zinc-800 text-[9px] font-bold dark:fill-amber-100"
              >
                {numeral}
              </text>
            </g>
          )}
        </g>
      );
    });

  return (
    <section className="flex flex-col items-center gap-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-sm font-medium">Kvinthjul</h2>

      {/* switch: hva klikk på hjulet skal gjøre */}
      <div className="flex overflow-hidden rounded-lg border border-zinc-300 text-xs dark:border-zinc-700">
        {(
          [
            { id: "add", label: "Legg til i progresjon" },
            { id: "tonic", label: "Velg som 1'er" },
          ] as { id: Mode; label: string }[]
        ).map((opt) => (
          <button
            key={opt.id}
            onClick={() => setMode(opt.id)}
            className={`px-3 py-1.5 transition-colors ${
              mode === opt.id
                ? "bg-zinc-900 font-semibold text-white dark:bg-white dark:text-black"
                : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-72 w-72 sm:h-80 sm:w-80">
        {renderRing(MAJORS, R_OUT, R_MID, true)}
        {renderRing(MINORS, R_MID, R_IN, false)}
        <circle
          cx={CX}
          cy={CY}
          r={R_IN - 10}
          className="fill-white stroke-zinc-200 dark:fill-zinc-900 dark:stroke-zinc-800"
        />
        <text
          x={CX}
          y={CY - 8}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-zinc-800 text-xl font-bold dark:fill-zinc-100"
        >
          {tonicChord?.symbol ?? tonic}
        </text>
        <text
          x={CX}
          y={CY + 14}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-zinc-400 text-[11px] dark:fill-zinc-500"
        >
          {tonicChord ? qualityLabel(tonicChord) : ""}
        </text>
      </svg>

      <p className="max-w-60 text-center text-xs text-zinc-500 dark:text-zinc-400">
        {mode === "add"
          ? "Klikk en akkord for å legge den til i progresjonen."
          : `Klikk en akkord for å sette toneart — nå: ${tonic}${
              tonicChord ? ` (${qualityLabel(tonicChord)})` : ""
            }.`}
      </p>
    </section>
  );
}
