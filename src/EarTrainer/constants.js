// src/EarTrainer/constants.js

export const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

export const DEGREE_SEMITONES = {
  1: 0,
  b2: 1,
  2: 2,
  "#2": 3,
  b3: 3,
  3: 4,
  4: 5,
  "#4": 6,
  b5: 6,
  5: 7,
  "#5": 8,
  b6: 8,
  6: 9,
  bb7: 9,
  b7: 10,
  7: 11,
  b9: 13,
  9: 14,
  "#9": 15,
  11: 17,
  "#11": 18,
  b13: 20,
  13: 21,
};

export const CHORD_TYPES = [
  { id: "maj", label: "maj", degrees: [1, 3, 5] },
  { id: "min", label: "min", degrees: [1, "b3", 5] },
  { id: "dim", label: "dim", degrees: [1, "b3", "b5"] },
  { id: "aug", label: "aug", degrees: [1, 3, "#5"] },
  { id: "maj7", label: "maj7", degrees: [1, 3, 5, 7] },
  { id: "min7", label: "min7", degrees: [1, "b3", 5, "b7"] },
  { id: "dom7", label: "7", degrees: [1, 3, 5, "b7"] },
  { id: "min7b5", label: "min7b5", degrees: [1, "b3", "b5", "b7"] },
  { id: "dim7", label: "dim7", degrees: [1, "b3", "b5", "bb7"] },
  { id: "minMaj7", label: "min(maj7)", degrees: [1, "b3", 5, 7] },
  { id: "maj9", label: "maj9", degrees: [1, 3, 5, 7, 9] },
  { id: "min9", label: "min9", degrees: [1, "b3", 5, "b7", 9] },
  { id: "dom9", label: "9", degrees: [1, 3, 5, "b7", 9] },
  { id: "dom7sharp9", label: "7#9", degrees: [1, 3, 5, "b7", "#9"] },
  { id: "dom7flat9", label: "7b9", degrees: [1, 3, 5, "b7", "b9"] },
  { id: "maj11", label: "maj11", degrees: [1, 3, 5, 7, 9, 11] },
  { id: "min11", label: "min11", degrees: [1, "b3", 5, "b7", 9, 11] },
  { id: "dom11", label: "11", degrees: [1, 3, 5, "b7", 9, 11] },
  { id: "dom7sharp11", label: "7#11", degrees: [1, 3, 5, "b7", "#11"] },
  { id: "domsharp11", label: "dom7#11", degrees: [1, 3, 5, "b7", 9, "#11"] },
  { id: "maj13", label: "maj13", degrees: [1, 3, 5, 7, 9, 13] },
  { id: "min13", label: "min13", degrees: [1, "b3", 5, "b7", 9, 13] },
  { id: "dom13", label: "13", degrees: [1, 3, 5, "b7", 9, 13] },
  {
    id: "dom13sharp11",
    label: "13#11",
    degrees: [1, 3, 5, "b7", 9, "#11", 13],
  },
  { id: "altDom", label: "7alt", degrees: [1, 3, "b5", "b7", "b9", "#9"] },
  { id: "sus4", label: "sus4", degrees: [1, 4, 5] },
  { id: "sus2", label: "sus2", degrees: [1, 2, 5] },
  { id: "dom7sus4", label: "7sus4", degrees: [1, 4, 5, "b7"] },
  { id: "add9", label: "add9", degrees: [1, 3, 5, 9] },
  { id: "six", label: "6", degrees: [1, 3, 5, 6] },
  { id: "min6", label: "min6", degrees: [1, "b3", 5, 6] },
];

export const ALL_DEGREES = [
  1,
  2,
  "b3",
  3,
  4,
  "b5",
  5,
  "#5",
  "bb7",
  6,
  "b7",
  7,
  "b9",
  9,
  "#9",
  11,
  "#11",
  13,
];

export const AP_STAGES = [
  {
    id: 1,
    label: "Stage 1",
    notes: ["F", "B"],
    desc: "F & B — tritone, maximum contrast. F is the Wong 2025 anchor.",
  },
  {
    id: 2,
    label: "Stage 2",
    notes: ["F", "B", "E", "A#"],
    desc: "+ E & A# (Bb) — semitone neighbours. E→F and Bb→B defeat relative pitch.",
  },
  {
    id: 3,
    label: "Stage 3",
    notes: ["F", "B", "E", "A#", "F#", "C"],
    desc: "+ F# & C — C introduced late to avoid C-major anchoring.",
  },
  {
    id: 4,
    label: "Stage 4",
    notes: ["F", "B", "E", "A#", "F#", "C", "G#", "D"],
    desc: "+ G# & D",
  },
  {
    id: 5,
    label: "Stage 5",
    notes: ["F", "B", "E", "A#", "F#", "C", "G#", "D", "A", "D#"],
    desc: "+ A & D# (Eb)",
  },
  {
    id: 6,
    label: "Stage 6",
    notes: [...NOTE_NAMES],
    desc: "All 12 pitch classes",
  },
  {
    id: 7,
    label: "Stage 7",
    notes: [...NOTE_NAMES],
    desc: "All 12 — multiple octaves & timbres",
  },
];

export const INTERVALS = [
  {
    id: "m2",
    semis: 1,
    label: "Minor 2nd",
    short: "m2",
    mnemonic: "Jaws theme",
  },
  {
    id: "M2",
    semis: 2,
    label: "Major 2nd",
    short: "M2",
    mnemonic: "Happy Birthday",
  },
  {
    id: "m3",
    semis: 3,
    label: "Minor 3rd",
    short: "m3",
    mnemonic: "Smoke on the Water",
  },
  {
    id: "M3",
    semis: 4,
    label: "Major 3rd",
    short: "M3",
    mnemonic: "When the Saints Go Marching In",
  },
  {
    id: "P4",
    semis: 5,
    label: "Perfect 4th",
    short: "P4",
    mnemonic: "Here Comes the Bride",
  },
  {
    id: "TT",
    semis: 6,
    label: "Tritone",
    short: "TT",
    mnemonic: "The Simpsons theme",
  },
  {
    id: "P5",
    semis: 7,
    label: "Perfect 5th",
    short: "P5",
    mnemonic: "Twinkle Twinkle",
  },
  {
    id: "m6",
    semis: 8,
    label: "Minor 6th",
    short: "m6",
    mnemonic: "The Entertainer",
  },
  {
    id: "M6",
    semis: 9,
    label: "Major 6th",
    short: "M6",
    mnemonic: "My Bonnie Lies Over the Ocean",
  },
  {
    id: "m7",
    semis: 10,
    label: "Minor 7th",
    short: "m7",
    mnemonic: "Somewhere (West Side Story)",
  },
  {
    id: "M7",
    semis: 11,
    label: "Major 7th",
    short: "M7",
    mnemonic: "Take On Me",
  },
  {
    id: "P8",
    semis: 12,
    label: "Octave",
    short: "P8",
    mnemonic: "Somewhere Over the Rainbow",
  },
];

export const INTERVAL_UNLOCK_ORDER = [
  "P5",
  "P4",
  "P8",
  "M2",
  "M3",
  "m3",
  "M6",
  "m6",
  "m7",
  "m2",
  "M7",
  "TT",
];

export const INSTRUMENTS = [
  { id: "accordion", label: "Accordion" },
  { id: "acoustic_grand_piano", label: "Grand Piano" },
  { id: "alto_sax", label: "Alto Sax" },
  { id: "baritone_sax", label: "Baritone Sax" },
  { id: "bassoon", label: "Bassoon" },
  { id: "bright_acoustic_piano", label: "Bright Piano" },
  { id: "celesta", label: "Celesta" },
  { id: "cello", label: "Cello" },
  { id: "clarinet", label: "Clarinet" },
  { id: "dulcimer", label: "Dulcimer" },
  { id: "electric_guitar_clean", label: "Clean Guitar" },
  { id: "electric_guitar_jazz", label: "Jazz Guitar" },
  { id: "electric_piano_1", label: "E. Piano 1" },
  { id: "electric_piano_2", label: "E. Piano 2" },
  { id: "english_horn", label: "English Horn" },
  { id: "flute", label: "Flute" },
  { id: "french_horn", label: "French Horn" },
  { id: "muted_trumpet", label: "Muted Trumpet" },
  { id: "oboe", label: "Oboe" },
  { id: "tenor_sax", label: "Tenor Sax" },
  { id: "trombone", label: "Trombone" },
  { id: "trumpet", label: "Trumpet" },
  { id: "viola", label: "Viola" },
  { id: "violin", label: "Violin" },
];

export const ALL_OCTAVES = [2, 3, 4, 5, 6];

export const AUDIO_DEFAULTS = {
  enabledInstruments: ["acoustic_grand_piano"],
  randomizeInstruments: false,
  masterVolume: 1.0,
};

export const AP_SETTINGS_DEFAULTS = {
  apMode: "classic",
  discFocusNotes: ["F", "B"],
  closeDistractors: false,
  enabledOctaves: [4],
  customNotesEnabled: false,
  customNotes: ["F", "B"],
  autoAdvance: false,
  playbackRepeat: false,
  transposition: "C",
  interferenceEnabled: false,
  interferenceType: "wn",
  interferenceVolume: 0.5,
  interferenceDuration: 1.2,
};

export const AP_DEFAULT_PROGRESS = {
  stageId: 1,
  sessionCorrect: 0,
  sessionTotal: 0,
  noteStats: {},
  masteredStages: [],
};

export const AP_DISC_DEFAULT = {
  pitchStats: {},
  sessionCorrect: 0,
  sessionTotal: 0,
};

export const INT_DEFAULT_PROGRESS = {
  unlockedIntervals: ["P5", "P4", "P8"],
  sessionCorrect: 0,
  sessionTotal: 0,
  intervalStats: {},
};

export const TRANSPOSITION_OFFSETS = { C: 0, Bb: 2, Eb: 9 };

export const TRANSPOSITION_LABELS = {
  C: "Concert (C)",
  Bb: "Bb instrument (tenor/soprano sax, trumpet, clarinet)",
  Eb: "Eb instrument (alto/bari sax)",
};

export const FLAT_TO_SHARP = {
  Bb: "A#",
  Eb: "D#",
  Ab: "G#",
  Db: "C#",
  Gb: "F#",
  Cb: "B",
  Fb: "E",
};