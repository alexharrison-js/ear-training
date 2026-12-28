// src/EarTrainer/constants.js

export const NOTE_NAMES = [
  "C","C#","D","D#","E","F","F#","G","G#","A","A#","B",
];

export const DEGREE_SEMITONES = {
  /* ...exact same map as before... */
};

export const CHORD_TYPES = [
  /* ...exact same array... */
];

export const ALL_DEGREES = [
  /* ...exact same array... */
];

export const AP_STAGES = [
  /* ...exact same array... */
];

export const INTERVALS = [
  /* ...exact same array... */
];

export const INTERVAL_UNLOCK_ORDER = [
  /* ...exact same array... */
];

export const INSTRUMENTS = [
  /* ...exact same array... */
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