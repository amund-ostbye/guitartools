"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { useLocalStorageState } from "@/lib/useLocalStorage";
import {
  chordNotesWithOctave,
  droneNotesFor,
  fullChordNotes,
  getChord,
  parseProgression,
  type ChordInfo,
} from "@/lib/music";
import {
  playBassNote,
  playChordStrum,
  playClick,
  startPad,
  stopPad,
} from "@/lib/sound";

const PRESETS = [
  "D A G Bm",
  "Fmaj7 Em7 Am7 Am7",
  "G C D Em",
  "Am F C G",
  "Em C G D",
];
type TimeSig = "2/4" | "3/4" | "4/4" | "6/8";
const TIME_SIGS: TimeSig[] = ["2/4", "3/4", "4/4", "6/8"];
// hver akkord varer én takt; antall 8-deler per takt
function eighthsPerBar(ts: TimeSig): number {
  return ts === "6/8" ? 6 : parseInt(ts, 10) * 2;
}

// Strummemønstre over 8-deler i takten: x = strum, o = myk strum, b = bass, . = pause
const PATTERNS: { id: string; label: string; steps: string }[] = [
  { id: "bar", label: "Én strum i takten", steps: "x......." },
  { id: "quarters", label: "Hver slag", steps: "x.x.x.x." },
  { id: "1and3", label: "Slag 1 og 3", steps: "x...x..." },
  { id: "ddu", label: "D-DU-UDU", steps: "x.xoxoxo" },
  { id: "boomchick", label: "Boom-chick (bass–akkord)", steps: "b.xb.xb." },
];

type StrumMode = "off" | "triad" | "full";
type SustainMode = "off" | "triad" | "full";

// Bakgrunnstoner for en akkord: drone (rot+kvint) og/eller hele akkorden med sustain
function padNotesFor(
  symbol: string,
  drone: boolean,
  sustain: SustainMode,
): string[] {
  const notes = new Set<string>();
  if (drone) droneNotesFor(symbol).forEach((n) => notes.add(n));
  if (sustain === "triad")
    chordNotesWithOctave(symbol).forEach((n) => notes.add(n));
  if (sustain === "full") fullChordNotes(symbol).forEach((n) => notes.add(n));
  return [...notes];
}

type Props = {
  // kalles hver takt med den aktive akkorden (null når spilleren er stoppet)
  onActiveChordChange: (chord: ChordInfo | null) => void;
  progressionText: string;
  onProgressionTextChange: (text: string) => void;
};

export default function ProgressionPlayer({
  onActiveChordChange,
  progressionText,
  onProgressionTextChange,
}: Props) {
  // innstillinger lagres i localStorage slik at de overlever refresh (GUITA-9)
  const [bpm, setBpm] = useLocalStorageState("guitartools.bpm", 90);
  const [click, setClick] = useLocalStorageState("guitartools.click", true);
  const [strumMode, setStrumMode] = useLocalStorageState<StrumMode>(
    "guitartools.strumMode",
    "triad",
  );
  const [pattern, setPattern] = useLocalStorageState(
    "guitartools.pattern",
    "bar",
  );
  const [timeSig, setTimeSig] = useLocalStorageState<TimeSig>(
    "guitartools.timeSig",
    "4/4",
  );
  const [swing, setSwing] = useLocalStorageState("guitartools.swing", 0);
  const [drone, setDrone] = useLocalStorageState("guitartools.drone", true);
  const [sustainMode, setSustainMode] = useLocalStorageState<SustainMode>(
    "guitartools.sustainMode",
    "off",
  );
  const [playing, setPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // parseProgression håndterer skilletegn ("D - A - G") og akkorder med "-" ("Am7-5")
  const progression = useMemo(
    () => parseProgression(progressionText),
    [progressionText],
  );
  // Progresjonen leses via ref inne i avspillingen, slik at redigering av
  // progresjonsfeltet under avspilling IKKE stopper transporten — neste takt
  // bruker bare den nye progresjonen.
  const progressionRef = useRef(progression);
  useEffect(() => {
    progressionRef.current = progression;
  }, [progression]);

  // Referanser slik at lyd-effekten ikke starter på nytt ved små endringer
  const bpmRef = useRef(bpm);
  const clickRef = useRef(click);
  const strumRef = useRef(strumMode);
  const patternRef = useRef(pattern);
  const swingRef = useRef(swing);
  const timeSigRef = useRef(timeSig);
  const droneRef = useRef(drone);
  const sustainRef = useRef(sustainMode);
  useEffect(() => {
    bpmRef.current = bpm;
    clickRef.current = click;
    strumRef.current = strumMode;
    patternRef.current = pattern;
    swingRef.current = swing;
    timeSigRef.current = timeSig;
    droneRef.current = drone;
    sustainRef.current = sustainMode;
    if (!drone && sustainMode === "off" && playing) void stopPad(); // skru av med én gang
    if (playing) {
      void import("tone").then((Tone) => {
        Tone.getTransport().bpm.value = bpm;
        Tone.getTransport().swing = swing / 100;
      });
    }
  }, [bpm, click, strumMode, pattern, swing, timeSig, drone, sustainMode, playing]);

  // Selve avspillingen: Tone.Transport gir presis timing for klikk og strum,
  // Tone.getDraw() synkroniserer React-state (aktiv akkord) med lyden.
  // Kun play/stopp (og ikke endringer underveis) får lov til å starte/stoppe
  // transporten — alle innstillinger leses via refs inne i taktsløyfen.
  useEffect(() => {
    if (!playing) return;
    let cancelled = false;
    void (async () => {
      const Tone = await import("tone");
      if (cancelled) return;
      await Tone.start();
      const transport = Tone.getTransport();
      transport.bpm.value = bpmRef.current;
      transport.swing = swingRef.current / 100;
      transport.swingSubdivision = "8n";
      transport.cancel(0);
      let eighth = 0;
      transport.scheduleRepeat((time) => {
        const prog = progressionRef.current; // alltid nyeste progresjon
        const eighths = eighthsPerBar(timeSigRef.current); // alltid nyeste taktart
        const pos = eighth % eighths;
        const barStart = pos === 0;
        const index = Math.floor(eighth / eighths) % (prog.length || 1);
        const symbol = prog[index];
        if (barStart && prog.length > 0) {
          Tone.getDraw().schedule(() => {
            setActiveIndex(index);
            onActiveChordChange(getChord(symbol));
          }, time);
          const padNotes = padNotesFor(symbol, droneRef.current, sustainRef.current);
          if (padNotes.length > 0) void startPad(padNotes, time);
        }
        // strummemønster (8-dels grid)
        const mode = strumRef.current;
        if (mode !== "off" && prog.length > 0) {
          const steps = (
            PATTERNS.find((p) => p.id === patternRef.current)?.steps ?? "x......."
          ).slice(0, eighths);
          const ch = steps[pos] ?? ".";
          if (ch === "x" || ch === "o")
            void playChordStrum(symbol, time, mode, ch === "o" ? 0.4 : 1);
          else if (ch === "b") void playBassNote(symbol, time);
        }
        // klikk på hver slag (annen 8-del), accent ved taktstart
        if (clickRef.current && pos % 2 === 0) void playClick(pos === 0, time);
        eighth += 1;
      }, "8n");
      transport.start(0);
    })();
    return () => {
      cancelled = true;
      // Merk: vi nullstiller IKKE aktiv akkord her — ved stopp gjøres det i toggle().
      void import("tone").then((Tone) => {
        Tone.getTransport().stop();
        Tone.getTransport().cancel(0);
      });
      void stopPad();
    };
  }, [playing, onActiveChordChange]);

  const toggle = () => {
    if (playing) {
      // stopp: gå tilbake til manuelt valgt akkord med én gang
      setActiveIndex(null);
      onActiveChordChange(null);
    }
    setPlaying((p) => !p);
  };

  return (
    <section className="flex w-full max-w-5xl flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="progression-input" className="text-sm font-medium">
          Progresjon:
        </label>
        <input
          id="progression-input"
          value={progressionText}
          onChange={(e) => onProgressionTextChange(e.target.value)}
          placeholder="f.eks. D A G Bm"
          className="w-52 rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
        />
        {PRESETS.map((preset) => (
          <button
            key={preset}
            onClick={() => onProgressionTextChange(preset)}
            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            {preset}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          onClick={toggle}
          disabled={!playing && progression.length === 0}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
        >
          {playing ? "■ Stopp" : "▶ Spill av"}
        </button>
        <label className="flex items-center gap-2 text-sm">
          Tempo
          <input
            type="range"
            min={60}
            max={160}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-32"
          />
          <span className="w-10 font-mono text-sm">{bpm} BPM</span>
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          Taktart
          <select
            value={timeSig}
            onChange={(e) => setTimeSig(e.target.value as TimeSig)}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            {TIME_SIGS.map((ts) => (
              <option key={ts} value={ts}>
                {ts}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          Swing
          <input
            type="range"
            min={0}
            max={70}
            value={swing}
            onChange={(e) => setSwing(Number(e.target.value))}
            className="w-24"
          />
          <span className="w-8 font-mono text-xs">{swing}%</span>
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={click}
            onChange={(e) => setClick(e.target.checked)}
          />
          Klikk (metronom)
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          Strum hver takt
          <select
            value={strumMode}
            onChange={(e) => setStrumMode(e.target.value as StrumMode)}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value="off">Av</option>
            <option value="triad">Triade</option>
            <option value="full">Full akkord</option>
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          Mønster
          <select
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            disabled={strumMode === "off"}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900"
          >
            {PATTERNS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={drone}
            onChange={(e) => setDrone(e.target.checked)}
          />
          Dronelyd (rot + kvint)
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          Sustain
          <select
            value={sustainMode}
            onChange={(e) => setSustainMode(e.target.value as SustainMode)}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value="off">Av</option>
            <option value="triad">Triade</option>
            <option value="full">Full akkord</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {progression.map((symbol, index) => (
          <span
            key={`${symbol}-${index}`}
            className={`rounded-md border px-2.5 py-1 font-mono text-sm ${
              playing && index === activeIndex
                ? "border-zinc-900 bg-zinc-900 font-bold text-white dark:border-white dark:bg-white dark:text-black"
                : "border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900"
            }`}
          >
            {symbol}
          </span>
        ))}
        {playing && activeIndex !== null && progression.length > 0 && (
          <span className="text-sm text-zinc-600 dark:text-zinc-400">
            nå spilles{" "}
            <b>{progression[activeIndex % progression.length]}</b> (
            {(activeIndex % progression.length) + 1}/{progression.length})
          </span>
        )}
      </div>
    </section>
  );
}
