// src/EarTrainer/theory.js
import {
  NOTE_NAMES,
  DEGREE_SEMITONES,
  CHORD_TYPES,
  ALL_DEGREES,
  FLAT_TO_SHARP,
} from "./constants";

export const BASE = ((import.meta && import.meta.env && import.meta.env.BASE_URL) || "/").replace(/\/$/, "");

export function normalizeNote(n) {
  return FLAT_TO_SHARP[n] || n;
}

export function transposeLabel(concertName, offset) {
  if (offset === 0) return normalizeNote(concertName);
  const sharp = normalizeNote(concertName);
  const idx = (NOTE_NAMES.indexOf(sharp) + offset + 12) % 12;
  return NOTE_NAMES[idx];
}

export function midiToSampleName(midi) {
  const FLAT = [
    "C",
    "Db",
    "D",
    "Eb",
    "E",
    "F",
    "Gb",
    "G",
    "Ab",
    "A",
    "Bb",
    "B",
  ];
  return `${FLAT[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

export function midiFromRootAndDegree(rootMidi, degree) {
  return rootMidi + DEGREE_SEMITONES[degree];
}

export function noteNameFromMidi(midi) {
  return {
    name: NOTE_NAMES[((midi % 12) + 12) % 12],
    octave: Math.floor(midi / 12) - 1,
  };
}

export function freqFromMidi(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function degreeLabel(d) {
  return String(d);
}

export function randItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function resolveChordAndDegree(
  chordFilter,
  degreeFilter,
  allowNonChordTones,
) {
  let pool =
    chordFilter === "random"
      ? CHORD_TYPES
      : CHORD_TYPES.filter((c) => c.id === chordFilter);
  if (degreeFilter !== "random" && !allowNonChordTones)
    pool = pool.filter((c) =>
      c.degrees.some((d) => String(d) === String(degreeFilter)),
    );
  if (pool.length === 0) return null;
  const chord = randItem(pool);
  let targetDegree;
  if (degreeFilter !== "random") targetDegree = degreeFilter;
  else if (allowNonChordTones) targetDegree = randItem(ALL_DEGREES);
  else targetDegree = randItem(chord.degrees);
  return { chord, targetDegree };
}

export const VOICING_STYLES = ["close", "inverted", "spread", "drop2"];

export function buildVoicedChord(degrees, rootMidi, style, rng) {
  const base = degrees.map((d, i) => ({
    midi: midiFromRootAndDegree(rootMidi, d),
    i,
  }));
  let tagged = base.map((t) => ({ ...t }));
  const n = tagged.length;
  if (style === "inverted" && n > 1) {
    const inv = 1 + Math.floor(rng() * (n - 1));
    tagged = tagged.map((t, idx) =>
      idx < inv ? { ...t, midi: t.midi + 12 } : t,
    );
  } else if (style === "spread" && n > 2)
    tagged = tagged.map((t, idx) =>
      idx % 2 === 1 ? { ...t, midi: t.midi + 12 } : t,
    );
  else if (style === "drop2" && n > 2)
    tagged[n - 2] = { ...tagged[n - 2], midi: tagged[n - 2].midi - 12 };
  tagged.sort((a, b) => a.midi - b.midi);
  return tagged;
}