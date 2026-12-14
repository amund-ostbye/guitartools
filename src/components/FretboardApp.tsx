"use client";

import { useCallback, useMemo, useState } from "react";

import { useLocalStorageState } from "@/lib/useLocalStorage";
import Fretboard, { type DisplayMode } from "./Fretboard";
import ProgressionPlayer from "./ProgressionPlayer";
import TabFetcher from "./TabFetcher";
import CircleOfFifths from "./CircleOfFifths";
import {
  analyzeProgression,
  colorForInterval,
  formatInterval,
  getChord,
  parseProgression,
  qualityLabel,
  scaleLabel,
  scaleNotesFor,
  scalesForChord,
  type ChordInfo,
} from "@/lib/music";
import { playNote } from "@/lib/sound";

const QUICK_CHORDS = ["D", "A", "G", "Bm", "Em", "C", "Am", "E"];

const MODES: { id: DisplayMode; label: string }[] = [
  { id: "note", label: "Notenavn" },
  { id: "interval", label: "Intervall" },
  { id: "both", label: "Begge" },
];

export default function FretboardApp() {
  // progresjon og innstillinger lagres i localStorage slik at de overlever refresh (GUITA-9)
  const [input, setInput] = useLocalStorageState("guitartools.input", "D");
  const [progressionText, setProgressionText] = useLocalStorageState(
    "guitartools.progression",
    "D A G Bm",
  );
  const [tonic, setTonic] = useLocalStorageState("guitartools.tonic", "C"); // toneart (1'er) valgt i kvinthjulet
  const [scaleType, setScaleType] = useLocalStorageState<string | null>(
    "guitartools.scaleType",
    null,
  ); // valgt skala
  const [displayMode, setDisplayMode] = useLocalStorageState<DisplayMode>(
    "guitartools.displayMode",
    "both",
  );
  // aktiv akkord fra progresjonsspilleren — styrer halsen mens den spiller
  const [activeChord, setActiveChord] = useState<ChordInfo | null>(null);
  const handleActiveChord = useCallback(
    (chord: ChordInfo | null) => setActiveChord(chord),
    [],
  );
  const chord = useMemo(() => activeChord ?? getChord(input), [activeChord, input]);
  // passende skalaer for gjeldende akkord + ev. valgt skala
  const scaleOptions = useMemo(
    () => (chord ? scalesForChord(chord.symbol) : []),
    [chord],
  );
  const effectiveScale =
    scaleType && scaleOptions.includes(scaleType) ? scaleType : null;
  const scaleNotes = useMemo(
    () => (chord && effectiveScale ? scaleNotesFor(chord.root, effectiveScale) : null),
    [chord, effectiveScale],
  );
  const progressionChords = useMemo(
    () => parseProgression(progressionText),
    [progressionText],
  );
  const analysis = useMemo(
    () => analyzeProgression(progressionChords),
    [progressionChords],
  );
  // klikk på kvinthjulet -> legg akkorden til på slutten av progresjonen
  const addChord = useCallback(
    (symbol: string) => {
      setProgressionText((prev) =>
        prev.trim() ? `${prev.trim()} ${symbol}` : symbol,
      );
    },
    [setProgressionText],
  );
  // velg som 1'er -> sett toneart og vis akkorden på halsen
  const selectTonic = useCallback(
    (symbol: string) => {
      setTonic(symbol);
      setInput(symbol);
    },
    [setTonic, setInput],
  );

  return (
    <div className="flex w-full max-w-5xl flex-col gap-6">
      {/* akkordvelger */}
      <div className="flex flex-col gap-3">
        <label htmlFor="chord-input" className="text-sm font-medium">
          Velg akkord
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="chord-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="f.eks. D, Bm, F#maj7"
            className="w-32 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
          {QUICK_CHORDS.map((c) => (
            <button
              key={c}
              onClick={() => {
                setInput(c);
                addChord(c);
              }}
              title="Velg akkord og legg til i progresjonen"
              className={`rounded-md border px-2 py-1 font-mono text-xs transition-colors ${
                input === c
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black"
                  : "border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Klikk på en akkord for å vise den på halsen og legge den til i
          progresjonen.
        </p>
        {!chord && (
          <p className="text-sm text-red-600 dark:text-red-400">
            {input.trim().split(/[\s,]+/).filter(Boolean).length > 1
              ? `«${input.trim()}» er flere akkorder — bruk Progresjon-feltet under for en hel kordgang.`
              : `Fant ikke akkorden «{input}» — prøv f.eks. D, Bm, F#maj7 eller C/G.`}
          </p>
        )}
      </div>

      {/* progresjonsspiller + kvinthjul side om side */}
      <div className="flex w-full max-w-5xl flex-wrap items-start gap-4">
        <div className="min-w-[300px] flex-1">
          <ProgressionPlayer
            onActiveChordChange={handleActiveChord}
            progressionText={progressionText}
            onProgressionTextChange={setProgressionText}
          />
        </div>
        <CircleOfFifths
          chords={progressionChords}
          tonic={tonic}
          onAddChord={addChord}
          onSelectTonic={selectTonic}
        />
      </div>

      {/* analyse av progresjonen */}
      {analysis && (
        <section className="flex w-full max-w-5xl flex-col gap-1 rounded-xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-sm font-medium">Analyse av progresjonen</h2>
          <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {progressionChords.join(" – ")}
          </p>
          {analysis.key ? (
            <p>
              Går i <b>{analysis.key.tonic} {analysis.key.mode}</b>{" "}
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                ({analysis.numerals.map((n) => n ?? "?").join(" – ")})
              </span>
            </p>
          ) : (
            <p>Fant ingen entydig toneart for alle akkordene.</p>
          )}
          {analysis.scales.length > 0 && analysis.key && (
            <p>
              Skalaer som passer over alle akkordene:{" "}
              <b>
                {analysis.scales
                  .map((s) => `${analysis.key!.tonic} ${scaleLabel(s)}`)
                  .join(", ")}
              </b>
            </p>
          )}
        </section>
      )}

      {/* hent akkorder fra ultimate guitar */}
      <TabFetcher
        onChordSelect={setInput}
        onUseProgression={(seq) => setProgressionText(seq.join(" "))}
        activeSymbol={chord?.symbol ?? null}
      />

      {/* visningsmodus + skalavelger */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Vis på halsen:</span>
        <div className="flex overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setDisplayMode(mode.id)}
              className={`px-3 py-1.5 text-sm transition-colors ${
                displayMode === mode.id
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-black"
                  : "bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          Skala
          <select
            value={effectiveScale ?? ""}
            onChange={(e) => setScaleType(e.target.value || null)}
            disabled={!chord}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value="">Ingen</option>
            {scaleOptions.map((t) => (
              <option key={t} value={t}>
                {chord?.root} {scaleLabel(t)}
              </option>
            ))}
          </select>
          {scaleNotes && (
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              {scaleNotes.join(" ")}
            </span>
          )}
        </label>
      </div>

      {/* gjeldende akkord, stor og tydelig */}
      {chord && (
        <div className="flex flex-col items-center gap-1">
          <span className="text-6xl font-bold tracking-tight">
            {chord.symbol}
          </span>
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            {qualityLabel(chord)}
          </span>
          <div className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1">
            {chord.notes.map((note, i) => (
              <span
                key={note}
                className="inline-flex items-center gap-1.5 text-sm"
              >
                <span
                  className="inline-block h-3 w-3 rounded-full"
                  style={{ backgroundColor: colorForInterval(chord.intervals[i]) }}
                />
                {note} · {formatInterval(chord.intervals[i])}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* gripebrettet */}
      <Fretboard
        chord={chord}
        displayMode={displayMode}
        onNoteClick={(note) => void playNote(note)}
        scaleNotes={scaleNotes}
      />

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#ef4444]" /> rot (1)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#3b82f6]" /> ters (3)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#f59e0b]" /> kvint (5)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-zinc-500 bg-white/70 dark:bg-zinc-900/70" />{" "}
          skala-tone
        </span>
        <span className="ml-auto">Klikk på en prikk for å høre noten 🔊</span>
      </div>
    </div>
  );
}
