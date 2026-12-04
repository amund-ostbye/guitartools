import { Chord, Interval, Note, Scale } from "tonal";

// Standard stemming på gitar, fra tykk E til tynn e:
// index 0 = E2 (lavest), index 5 = E4 (tynn e, høyest)
export const STRINGS: string[] = ["E2", "A2", "D3", "G3", "B3", "E4"];
// Tykkelse per streng i samme rekkefølge (tykk E = bredest)
export const STRING_THICKNESS: number[] = [6, 5, 4, 3, 2, 1];
export const FRET_COUNT = 15;

export type ChordInfo = {
  symbol: string; // f.eks. "Bm"
  root: string; // f.eks. "B"
  notes: string[]; // akkordtonene uten oktav, f.eks. ["B", "D", "F#"]
  intervals: string[]; // intervallene relativt rot, f.eks. ["1P", "3m", "5P"]
  quality: string; // "Major" | "Minor" | ...
  type: string; // f.eks. "major seventh", "half-diminished"
};

// Genererer varianter av et akkordsymbol slik at også uvanlige skrivemåter parses:
// "AMAJ7" -> "Amaj7", "AΔ7" -> "Amaj7", "Am7-5" -> "Am7b5", "f maj 7" -> "Fmaj7"
function chordCandidates(raw: string): string[] {
  const noSpaces = raw.replace(/\s+/g, "");
  const variants = new Set<string>([noSpaces]);
  const m = noSpaces.match(/^([A-Ga-g])([#b]?)(.*)$/);
  if (m) {
    const root = m[1].toUpperCase() + m[2];
    variants.add(root + m[3]); // "fmaj7" -> "Fmaj7"
    variants.add(root + m[3].toLowerCase()); // "AMAJ7" -> "Amaj7"
  }
  for (const v of [...variants]) {
    variants.add(v.replace(/[Δ∆]/g, "maj")); // "AΔ7" -> "Amaj7"
    variants.add(v.replace(/-5$/, "b5")); // "Am7-5" -> "Am7b5"
    variants.add(v.replace(/-7$/, "m7")); // "A-7" -> "Am7"
  }
  return [...variants];
}

// Parser progresjonstekst til en liste akkordsymboler.
// Skilletegn: mellomrom, komma, og frittstående "-" / "|" (f.eks. "D - A - G").
// Bindestrek INNI en akkord (f.eks. "Am7-5", "A-7") beholdes.
export function parseProgression(text: string): string[] {
  const tokens = text.trim().split(/[\s,]+/).filter(Boolean);
  const result: string[] = [];
  for (const token of tokens) {
    if (token === "-" || token === "|") continue; // skilletegn, ikke en akkord
    if (getChord(token)) {
      result.push(token);
      continue;
    }
    // "D-A-G" uten mellomrom: del på "-" hvis alle deler er gyldige akkorder
    const parts = token.split("-").filter(Boolean);
    if (parts.length > 1 && parts.every((p) => getChord(p))) {
      result.push(...parts);
    } else {
      result.push(token); // ugyldig — beholdes slik at brukeren ser hva som feiler
    }
  }
  return result;
}

// Parser en akkordsymbol (f.eks. "D", "Bm", "F#maj7", "C/G") — null hvis ugyldig
export function getChord(input: string): ChordInfo | null {
  const raw = input.trim();
  if (!raw) return null;
  for (const candidate of chordCandidates(raw)) {
    const chord = Chord.get(candidate);
    if (!chord.empty && chord.notes.length > 0) {
      return {
        symbol: chord.symbol || candidate,
        root: chord.tonic ?? "",
        notes: chord.notes,
        intervals: chord.intervals,
        quality: chord.quality ?? "",
        type: chord.type ?? "",
      };
    }
  }
  return null;
}

// Noten (med oktav) på en streng ved et gitt bånd, f.eks. noteAt(0, 2) = "F#2"
export function noteAt(stringIndex: number, fret: number): string {
  return (
    Note.transpose(STRINGS[stringIndex], Interval.fromSemitones(fret)) ?? ""
  );
}

// Pitch class uten oktav, f.eks. "F#"
export function pitchClassOf(note: string): string {
  return Note.pitchClass(note) ?? "";
}

// Hvis noten er en akkordtone: intervallstrengen relativt rot (f.eks. "3m"), ellers null
export function intervalInChord(
  chord: ChordInfo,
  note: string,
): string | null {
  const pc = pitchClassOf(note);
  const index = chord.notes.findIndex((n) => pitchClassOf(n) === pc);
  return index >= 0 ? chord.intervals[index] : null;
}

// Kort, lesbar visning av intervall: "1P" -> "1", "3M" -> "3", "m3" -> "♭3", "5P" -> "5"
export function formatInterval(interval: string): string {
  const num = Interval.num(interval) ?? "?";
  const letters = (interval.match(/[PMmAd]+/g) ?? []).join("");
  const symbols = letters
    .replace(/m/g, "♭")
    .replace(/d/g, "♭♭")
    .replace(/A/g, "#")
    .replace(/[PM]/g, "");
  return `${symbols}${num}`;
}

// Akkordtoner med oktav i lukket posisjon rundt 3. oktav,
// f.eks. "Bm" -> ["B3", "D4", "F#4"]. Brukes til å spille akkorden.
export function chordNotesWithOctave(symbol: string): string[] {
  const chord = Chord.get(symbol);
  if (chord.empty || chord.notes.length === 0 || !chord.tonic) return [];
  const notes: string[] = [];
  let prevMidi = (Note.midi(`${chord.tonic}2`) ?? 40) + 11; // like under roten i 3. oktav
  for (const pc of chord.notes) {
    let midi = Note.midi(`${pc}3`) ?? 48;
    while (midi <= prevMidi) midi += 12; // alltid stigende rekkefølge
    const withOctave = Note.fromMidi(midi);
    if (withOctave) notes.push(withOctave);
    prevMidi = midi;
  }
  return notes;
}

// Full akkord à la gitar: seks "strenger" i mønsteret
// rot - kvint - rot - ters - kvint - rot, f.eks. "D" -> ["D2","A2","D3","F#3","A3","D4"]
export function fullChordNotes(symbol: string): string[] {
  const chord = Chord.get(symbol);
  if (chord.empty || !chord.tonic) return [];
  const third = chord.notes.find(
    (_, i) => Interval.num(chord.intervals[i]) === 3,
  );
  const fifth = chord.notes.find(
    (_, i) => Interval.num(chord.intervals[i]) === 5,
  );
  if (!third || !fifth) return chordNotesWithOctave(symbol); // fallback
  const root = chord.tonic;
  const pattern = [root, fifth, root, third, fifth, root];
  const notes: string[] = [];
  let prevMidi = (Note.midi(`${root}2`) ?? 40) - 1;
  for (const pc of pattern) {
    let midi = Note.midi(`${pc}2`) ?? 40;
    while (midi <= prevMidi) midi += 12;
    const withOctave = Note.fromMidi(midi);
    if (withOctave) notes.push(withOctave);
    prevMidi = midi;
  }
  return notes;
}

// Drone-toner: rot og kvint over 2. oktav, f.eks. "D" -> ["D2", "A2"]
export function droneNotesFor(symbol: string): string[] {
  const chord = Chord.get(symbol);
  if (chord.empty || !chord.tonic) return [];
  const rootMidi = Note.midi(`${chord.tonic}2`);
  if (rootMidi === null) return [];
  const fifthMidi = rootMidi + 7; // ren kvint over rot
  return [Note.fromMidi(rootMidi), Note.fromMidi(fifthMidi)].filter(
    (n): n is string => n !== null,
  );
}

// Passende skalaer for en akkord, basert på kvalitet/type (f.eks. dur -> dur, lydisk, miksolydisk)
export function scalesForChord(symbol: string): string[] {
  const chord = getChord(symbol);
  if (!chord) return [];
  const t = chord.type;
  if (chord.quality === "Minor")
    return ["dorian", "minor", "phrygian", "minor pentatonic"];
  if (chord.quality === "Diminished")
    return ["locrian", "half-whole diminished", "whole tone"];
  if (chord.quality === "Augmented")
    return ["whole tone", "lydian augmented"];
  if (t.includes("dominant"))
    return ["mixolydian", "lydian dominant", "major blues", "minor pentatonic"];
  if (t.includes("suspended"))
    return ["mixolydian", "major pentatonic", "minor pentatonic"];
  if (t.includes("seventh")) return ["major", "lydian", "major pentatonic"];
  return ["major", "lydian", "mixolydian", "major pentatonic"];
}

// Tonene (pitch classes) i en skala, f.eks. ("D", "major") -> ["D","E","F#","G","A","B","C#"]
export function scaleNotesFor(tonic: string, scaleType: string): string[] {
  const scale = Scale.get(`${tonic} ${scaleType}`);
  return scale.empty ? [] : scale.notes;
}

const SCALE_LABELS_NO: Record<string, string> = {
  major: "dur",
  minor: "naturlig moll",
  dorian: "dorisk",
  phrygian: "frygisk",
  lydian: "lydisk",
  mixolydian: "miksolydisk",
  locrian: "lokrisk",
  "major pentatonic": "dur-pentaton",
  "minor pentatonic": "moll-pentaton",
  "major blues": "dur-blues",
  "minor blues": "moll-blues",
  "lydian dominant": "lydisk dominant",
  "half-whole diminished": "halvhel-dim",
  "whole tone": "heltonetone",
  "lydian augmented": "lydisk forstørret",
  "harmonic minor": "harmonisk moll",
  "melodic minor": "melodisk moll",
};

export function scaleLabel(scaleType: string): string {
  return SCALE_LABELS_NO[scaleType] ?? scaleType;
}

export type KeyInfo = { tonic: string; mode: "dur" | "moll" };
export type ProgressionAnalysis = {
  key: KeyInfo | null;
  numerals: (string | null)[]; // romertall per akkord i tonearten (null = ugyldig akkord)
  scales: string[]; // skala-typer på toneartens rot som inneholder ALLE akkordtonene
};

const ALL_TONICS = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
const CANDIDATE_SCALES = [
  "major", "minor", "dorian", "phrygian", "lydian", "mixolydian", "locrian",
  "major pentatonic", "minor pentatonic", "major blues", "minor blues",
  "harmonic minor", "melodic minor", "whole tone",
];

// Analyserer en progresjon: finner toneart, romertall per akkord, og skalaer
// som passer over alle akkordene kombinert.
export function analyzeProgression(symbols: string[]): ProgressionAnalysis | null {
  const parsed = symbols.map(getChord);
  const chords = parsed.filter((c): c is ChordInfo => c !== null);
  if (chords.length === 0) return null;
  const pcs = new Set(chords.flatMap((c) => c.notes));

  // toneart: alle akkordtoner må ligge i skalaen; foretrekk første akkords rot
  const keys: KeyInfo[] = [];
  for (const tonic of ALL_TONICS) {
    for (const mode of ["dur", "moll"] as const) {
      const scalePcs = new Set(
        Scale.get(`${tonic} ${mode === "dur" ? "major" : "minor"}`).notes,
      );
      if ([...pcs].every((p) => scalePcs.has(p))) keys.push({ tonic, mode });
    }
  }
  let key: KeyInfo | null = null;
  if (keys.length > 0) {
    const firstRoot = chords[0].root;
    key =
      keys.find((k) => k.tonic === firstRoot && k.mode === "dur") ??
      keys.find((k) => k.tonic === firstRoot) ??
      keys.find((k) => k.mode === "dur") ??
      keys[0];
  }

  const tonicSymbol = key ? `${key.tonic}${key.mode === "moll" ? "m" : ""}` : "C";
  const numerals = parsed.map((c) =>
    c && key ? romanNumeralFor(c.symbol, tonicSymbol) : null,
  );

  // Skalaer rangeres etter hvor stor andel av progresjonens akkordtoner de
  // inneholder (≥70 %). Ren "alle toner må være med" er for strengt —
  // f.eks. brukes D-pentaton helt fint over D A G Bm selv uten C#/G.
  const total = pcs.size;
  const scales = key
    ? CANDIDATE_SCALES.map((st) => {
        const scalePcs = new Set(Scale.get(`${key.tonic} ${st}`).notes);
        const hits = [...pcs].filter((p) => scalePcs.has(p)).length;
        return { st, coverage: total === 0 ? 0 : hits / total };
      })
        .filter((s) => s.coverage >= 0.7)
        .sort((a, b) => b.coverage - a.coverage)
        .slice(0, 6)
        .map((s) => s.st)
    : [];

  return { key, numerals, scales };
}

// Romertall for en akkord relativt en toneart (1'er), diatonisk:
// i dur: I ii iii IV V vi vii° — i moll: i ii° III iv v VI VII
// f.eks. ("C", "Am") -> "III", ("Bm", "Am") -> "ii°", ("G", "C") -> "V".
const SEMITONE_TO_DEGREE = [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
const DEGREE_LABELS_MAJOR = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
const DEGREE_LABELS_MINOR = ["i", "ii°", "III", "iv", "v", "VI", "VII"];

export function romanNumeralFor(
  chordSymbol: string,
  tonicSymbol: string,
): string | null {
  const chord = getChord(chordSymbol);
  const tonic = getChord(tonicSymbol);
  if (!chord || !tonic) return null;
  const semis = (Note.chroma(chord.root) - Note.chroma(tonic.root) + 12) % 12;
  const labels =
    tonic.quality === "Minor" ? DEGREE_LABELS_MINOR : DEGREE_LABELS_MAJOR;
  return labels[SEMITONE_TO_DEGREE[semis]];
}

// Norsk kortform for akkordtype, f.eks. "major seventh" -> "dur7"
const TYPE_LABELS: Record<string, string> = {
  major: "dur",
  minor: "moll",
  "major seventh": "dur7",
  "minor seventh": "moll7",
  dominant: "7",
  "dominant seventh": "7",
  "dominant ninth": "9",
  "dominant thirteenth": "13",
  "major ninth": "dur9",
  "minor ninth": "moll9",
  "half-diminished": "m7♭5",
  diminished: "dim",
  "diminished seventh": "dim7",
  augmented: "aug",
  "suspended second": "sus2",
  "suspended fourth": "sus4",
  "suspended fourth seventh": "7sus4",
  "added ninth": "add9",
};

export function qualityLabel(chord: { quality: string; type: string }): string {
  return TYPE_LABELS[chord.type] ?? chord.type ?? chord.quality.toLowerCase();
}

// Farge per intervall: rot = rød, ters = blå, kvint = gul, øvrige = lilla
export function colorForInterval(interval: string): string {
  switch (Interval.num(interval)) {
    case 1:
      return "#ef4444";
    case 3:
      return "#3b82f6";
    case 5:
      return "#f59e0b";
    default:
      return "#a855f7";
  }
}
