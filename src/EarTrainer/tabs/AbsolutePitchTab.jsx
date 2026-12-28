// src/EarTrainer/tabs/AbsolutePitchTab.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  NOTE_NAMES,
  AP_STAGES,
  ALL_OCTAVES,
  AP_SETTINGS_DEFAULTS,
  AP_DEFAULT_PROGRESS,
  AP_DISC_DEFAULT,
  TRANSPOSITION_OFFSETS,
  TRANSPOSITION_LABELS,
} from "../constants";
import {
  randItem,
  normalizeNote,
  transposeLabel,
} from "../theory";
import {
  LS_AP,
  LS_AP_SETS,
  LS_AP_DISC,
  lsGet,
  lsSet,
} from "../storage";
import { ConfirmButton } from "../ui/Primitives";
import { AudioSettingsPanel } from "../ui/AudioSettingsPanel";

export function AbsolutePitchTab({ audio }) {
  const {
    playNote,
    stopAll,
    audioSettings,
    updateAudio,
    playInterference,
    stopInterference,
  } = audio;

  const [apSettings, setApSettings] = useState(() =>
    lsGet(LS_AP_SETS, AP_SETTINGS_DEFAULTS),
  );
  useEffect(() => lsSet(LS_AP_SETS, apSettings), [apSettings]);
  const patchAP = (patch) => setApSettings((p) => ({ ...p, ...patch }));

  const apMode = apSettings.apMode;
  const discFocusNotes = apSettings.discFocusNotes?.length
    ? apSettings.discFocusNotes
    : ["F", "B"];
  const closeDistractors = apSettings.closeDistractors || false;
  const enabledOctaves = apSettings.enabledOctaves?.length
    ? apSettings.enabledOctaves
    : [4];
  const customNotesEnabled = apSettings.customNotesEnabled;
  const customNotes = apSettings.customNotes?.length
    ? apSettings.customNotes
    : ["F", "B"];
  const autoAdvance = apSettings.autoAdvance;
  const playbackRepeat = apSettings.playbackRepeat;
  const transposition = apSettings.transposition || "C";
  const txOffset = TRANSPOSITION_OFFSETS[transposition] || 0;

  const interferenceEnabled = apSettings.interferenceEnabled || false;
  const interferenceType = apSettings.interferenceType || "wn";
  const interferenceVolume = apSettings.interferenceVolume ?? 0.5;
  const interferenceDuration = apSettings.interferenceDuration ?? 1.2;

  const tx = useCallback((n) => transposeLabel(n, txOffset), [txOffset]);

  const [settingsOpen, setSettingsOpen] = useState(false);

  // --- Classic mode ---
  const [progress, setProgress] = useState(() =>
    lsGet(LS_AP, AP_DEFAULT_PROGRESS),
  );
  useEffect(() => lsSet(LS_AP, progress), [progress]);

  const [currentNote, setCurrentNote] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [lastCorrect, setLastCorrect] = useState(null);
  const [userGuess, setUserGuess] = useState(null);
  const [showNoteStats, setShowNoteStats] = useState(false);
  const [jumpStage, setJumpStage] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);

  const autoAdvanceTimer = useRef(null);

  const stopAutoLoop = useCallback(() => {
    clearTimeout(autoAdvanceTimer.current);
    autoAdvanceTimer.current = null;
    setAutoRunning(false);
    stopInterference();
  }, [stopInterference]);

  const stage =
    AP_STAGES.find((s) => s.id === progress.stageId) || AP_STAGES[0];

  const activeNotes = customNotesEnabled ? customNotes : stage.notes;
  const answerNotes = customNotesEnabled ? customNotes : stage.notes;

  const pickOctave = useCallback(
    () => randItem(enabledOctaves),
    [enabledOctaves],
  );

  const generateNote = useCallback(() => {
    if (activeNotes.length === 0) return;
    clearTimeout(autoAdvanceTimer.current);
    stopInterference();
    const noteName = randItem(activeNotes);
    const octave = pickOctave();
    const midi = NOTE_NAMES.indexOf(noteName) + (octave + 1) * 12;
    setCurrentNote({ name: noteName, midi, octave });
    setAnswered(false);
    setLastCorrect(null);
    setUserGuess(null);
    setHasPlayed(false);
  }, [activeNotes, pickOctave, stopInterference]);

  const generateAndPlay = useCallback(() => {
    if (activeNotes.length === 0) return;
    clearTimeout(autoAdvanceTimer.current);
    stopInterference();
    const noteName = randItem(activeNotes);
    const octave = pickOctave();
    const midi = NOTE_NAMES.indexOf(noteName) + (octave + 1) * 12;
    setCurrentNote({ name: noteName, midi, octave });
    setAnswered(false);
    setLastCorrect(null);
    setUserGuess(null);
    setAutoRunning(true);
    setHasPlayed(false);

    if (interferenceEnabled) {
      playInterference({
        type: interferenceType,
        duration: interferenceDuration,
        volume: interferenceVolume,
      });
      autoAdvanceTimer.current = setTimeout(() => {
        playNote(midi, { duration: 1.8, gain: 0.24 });
        setHasPlayed(true);
      }, interferenceDuration * 1000 + 120);
    } else {
      autoAdvanceTimer.current = setTimeout(() => {
        playNote(midi, { duration: 1.8, gain: 0.24 });
        setHasPlayed(true);
      }, 80);
    }
  }, [
    activeNotes,
    pickOctave,
    playNote,
    interferenceEnabled,
    interferenceType,
    interferenceDuration,
    interferenceVolume,
    playInterference,
    stopInterference,
  ]);

  const runPlaybackRepeat = useCallback(() => {
    if (activeNotes.length === 0) return;
    const noteName = randItem(activeNotes);
    const octave = pickOctave();
    const midi = NOTE_NAMES.indexOf(noteName) + (octave + 1) * 12;
    setCurrentNote({ name: noteName, midi, octave });
    setAnswered(false);
    setLastCorrect(null);
    setUserGuess(null);
    setAutoRunning(true);

    const playNoteWithInterferenceThenNext = (n) => {
      if (interferenceEnabled) {
        playInterference({
          type: interferenceType,
          duration: interferenceDuration,
          volume: interferenceVolume,
        });
        autoAdvanceTimer.current = setTimeout(() => {
          playNote(midi, { duration: 1.2, gain: 0.24 });
          autoAdvanceTimer.current = setTimeout(() => {
            if (n === 0) {
              playInterference({
                type: interferenceType,
                duration: interferenceDuration,
                volume: interferenceVolume,
              });
              autoAdvanceTimer.current = setTimeout(() => {
                playNote(midi, { duration: 1.2, gain: 0.24 });
                autoAdvanceTimer.current = setTimeout(() => {
                  runPlaybackRepeatRef.current?.();
                }, 1000);
              }, interferenceDuration * 1000 + 120);
            } else {
              runPlaybackRepeatRef.current?.();
            }
          }, 1000);
        }, interferenceDuration * 1000 + 120);
      } else {
        playNote(midi, { duration: 1.2, gain: 0.24 });
        autoAdvanceTimer.current = setTimeout(() => {
          playNote(midi, { duration: 1.2, gain: 0.24 });
          autoAdvanceTimer.current = setTimeout(() => {
            runPlaybackRepeatRef.current?.();
          }, 1000);
        }, 1000);
      }
    };

    playNoteWithInterferenceThenNext(0);
  }, [
    activeNotes,
    pickOctave,
    playNote,
    interferenceEnabled,
    interferenceType,
    interferenceDuration,
    interferenceVolume,
    playInterference,
  ]);

  const runPlaybackRepeatRef = useRef(runPlaybackRepeat);
  useEffect(() => {
    runPlaybackRepeatRef.current = runPlaybackRepeat;
  }, [runPlaybackRepeat]);

  const startAutoMode = useCallback(() => {
    if (playbackRepeat) runPlaybackRepeat();
    else generateAndPlay();
  }, [playbackRepeat, runPlaybackRepeat, generateAndPlay]);

  useEffect(() => {
    generateNote();
  }, [
    stage.id,
    enabledOctaves.join(","),
    customNotesEnabled,
    customNotes.join(","),
  ]);
  useEffect(
    () => () => {
      clearTimeout(autoAdvanceTimer.current);
      stopInterference();
    },
    [stopInterference],
  );

  const repeatNote = useCallback(() => {
    if (!currentNote) return;
    const fire = () => playNote(currentNote.midi, { duration: 1.8, gain: 0.24 });
    if (interferenceEnabled) {
      playInterference({
        type: interferenceType,
        duration: interferenceDuration,
        volume: interferenceVolume,
      });
      setTimeout(fire, interferenceDuration * 1000 + 120);
    } else {
      fire();
    }
  }, [
    currentNote,
    playNote,
    interferenceEnabled,
    interferenceType,
    interferenceDuration,
    interferenceVolume,
    playInterference,
  ]);

  const handleGuess = (guessName) => {
    if (answered || !currentNote) return;
    const correct = guessName === currentNote.name;
    setAnswered(true);
    setLastCorrect(correct);
    setUserGuess(guessName);

    if (!customNotesEnabled) {
      setProgress((prev) => {
        const noteStats = { ...prev.noteStats };
        const ns = noteStats[currentNote.name] || { correct: 0, total: 0 };
        noteStats[currentNote.name] = {
          correct: ns.correct + (correct ? 1 : 0),
          total: ns.total + 1,
        };
        const sc = prev.sessionCorrect + (correct ? 1 : 0);
        const st = prev.sessionTotal + 1;
        let newStageId = prev.stageId;
        let masteredStages = [...prev.masteredStages];
        if (
          correct &&
          sc >= 20 &&
          sc / st >= 0.9 &&
          newStageId < AP_STAGES.length &&
          !masteredStages.includes(prev.stageId)
        ) {
          masteredStages = [...masteredStages, prev.stageId];
          newStageId = Math.min(prev.stageId + 1, AP_STAGES.length);
        }
        return {
          ...prev,
          noteStats,
          sessionCorrect: sc,
          sessionTotal: st,
          stageId: newStageId,
          masteredStages,
        };
      });
    }

    if (autoAdvance && !playbackRepeat) {
      if (correct) {
        generateAndPlay();
      }
    } else if (!autoAdvance) {
      setTimeout(
        () => playNote(currentNote.midi, { duration: 1.5, gain: 0.22 }),
        300,
      );
    }
  };

  const handleReset = () => {
    setProgress({ ...AP_DEFAULT_PROGRESS });
    generateNote();
  };
  const handleJumpToStage = (id) => {
    setProgress((prev) => ({
      ...prev,
      stageId: id,
      sessionCorrect: 0,
      sessionTotal: 0,
    }));
    setJumpStage(false);
  };

  const classicAccuracy =
    progress.sessionTotal > 0
      ? Math.round((progress.sessionCorrect / progress.sessionTotal) * 100)
      : null;

  const toggleCustomNote = (note) => {
    const next = customNotes.includes(note)
      ? customNotes.filter((n) => n !== note)
      : [...customNotes, note];
    if (next.length === 0) return;
    patchAP({ customNotes: next });
  };

  const toggleOctave = (oct) => {
    const next = enabledOctaves.includes(oct)
      ? enabledOctaves.filter((o) => o !== oct)
      : [...enabledOctaves, oct].sort();
    if (next.length === 0) return;
    patchAP({ enabledOctaves: next });
  };

  // --- Discrimination mode ---
  const [discProgress, setDiscProgress] = useState(() =>
    lsGet(LS_AP_DISC, AP_DISC_DEFAULT),
  );
  useEffect(
    () => lsSet(LS_AP_DISC, discProgress),
    [discProgress],
  );

  const [discTrial, setDiscTrial] = useState(null);
  const [discAnswered, setDiscAnswered] = useState(false);
  const [discLastCorrect, setDiscLastCorrect] = useState(null);
  const [discUserGuess, setDiscUserGuess] = useState(null);
  const [discRunning, setDiscRunning] = useState(false);
  const [discHasPlayed, setDiscHasPlayed] = useState(false);
  const discTimerRef = useRef(null);

  const stopDiscLoop = useCallback(() => {
    clearTimeout(discTimerRef.current);
    discTimerRef.current = null;
    setDiscRunning(false);
    stopInterference();
  }, [stopInterference]);

  const generateDiscTrialRef = useRef(null);
  const generateDiscTrial = useCallback(
    (autoPlay = false) => {
      clearTimeout(discTimerRef.current);

      let noteName, midi;
      const octave = pickOctave();

      if (closeDistractors && discFocusNotes.length > 0) {
        const anchorName = normalizeNote(randItem(discFocusNotes));
        const anchorMidi = NOTE_NAMES.indexOf(anchorName) + (octave + 1) * 12;
        const isTarget = Math.random() < 0.5;
        if (isTarget) {
          midi = anchorMidi;
          noteName = anchorName;
        } else {
          const offset = randItem([-2, -1, 1, 2]);
          midi = anchorMidi + offset;
          noteName = NOTE_NAMES[((midi % 12) + 12) % 12];
        }
      } else {
        noteName = randItem(NOTE_NAMES);
        midi = NOTE_NAMES.indexOf(noteName) + (octave + 1) * 12;
      }

      setDiscTrial({ midi, name: noteName, octave });
      setDiscAnswered(false);
      setDiscLastCorrect(null);
      setDiscUserGuess(null);
      setDiscHasPlayed(false);

      if (!autoPlay) return;

      setDiscRunning(true);

      if (playbackRepeat) {
        const playFirst = () => {
          playInterference({
            type: interferenceType,
            duration: interferenceDuration,
            volume: interferenceVolume,
          });
          discTimerRef.current = setTimeout(() => {
            playNote(midi, { duration: 1.2, gain: 0.24 });
            setDiscHasPlayed(true);
            discTimerRef.current = setTimeout(() => {
              playInterference({
                type: interferenceType,
                duration: interferenceDuration,
                volume: interferenceVolume,
              });
              discTimerRef.current = setTimeout(() => {
                playNote(midi, { duration: 1.2, gain: 0.24 });
                setDiscHasPlayed(true);
                discTimerRef.current = setTimeout(() => {
                  generateDiscTrialRef.current?.(true);
                }, 1000);
              }, interferenceDuration * 1000 + 120);
            }, 1000);
          }, interferenceDuration * 1000 + 120);
        };
        if (interferenceEnabled) {
          playFirst();
        } else {
          discTimerRef.current = setTimeout(() => {
            playNote(midi, { duration: 1.2, gain: 0.24 });
            setDiscHasPlayed(true);
            discTimerRef.current = setTimeout(() => {
              playNote(midi, { duration: 1.2, gain: 0.24 });
              setDiscHasPlayed(true);
              discTimerRef.current = setTimeout(() => {
                generateDiscTrialRef.current?.(true);
              }, 1000);
            }, 1000);
          }, 80);
        }
      } else {
        if (interferenceEnabled) {
          playInterference({
            type: interferenceType,
            duration: interferenceDuration,
            volume: interferenceVolume,
          });
          discTimerRef.current = setTimeout(() => {
            playNote(midi, { duration: 1.2, gain: 0.24 });
            setDiscHasPlayed(true);
          }, interferenceDuration * 1000 + 120);
        } else {
          discTimerRef.current = setTimeout(() => {
            playNote(midi, { duration: 1.2, gain: 0.24 });
            setDiscHasPlayed(true);
          }, 80);
        }
      }
    },
    [
      pickOctave,
      playNote,
      closeDistractors,
      discFocusNotes,
      playbackRepeat,
      interferenceEnabled,
      interferenceType,
      interferenceDuration,
      interferenceVolume,
      playInterference,
    ],
  );

  useEffect(() => {
    generateDiscTrialRef.current = generateDiscTrial;
  }, [generateDiscTrial]);

  const repeatDiscNote = useCallback(() => {
    if (!discTrial) return;
    const fire = () => playNote(discTrial.midi, { duration: 1.2, gain: 0.24 });
    if (interferenceEnabled) {
      playInterference({
        type: interferenceType,
        duration: interferenceDuration,
        volume: interferenceVolume,
      });
      setTimeout(fire, interferenceDuration * 1000 + 120);
    } else {
      fire();
    }
  }, [
    discTrial,
    playNote,
    interferenceEnabled,
    interferenceType,
    interferenceDuration,
    interferenceVolume,
    playInterference,
  ]);

  useEffect(() => {
    if (apMode === "discrimination") {
      stopDiscLoop();
      generateDiscTrial(false);
    }
  }, [
    apMode,
    discFocusNotes.join(","),
    enabledOctaves.join(","),
    closeDistractors,
    playbackRepeat,
  ]);

  useEffect(
    () => () => {
      clearTimeout(discTimerRef.current);
      stopInterference();
    },
    [stopInterference],
  );

  const handleDiscGuess = useCallback(
    (guessValue) => {
      if (discAnswered || !discTrial) return;
      stopAll();
      clearTimeout(discTimerRef.current);
      discTimerRef.current = null;
      const actualName = discTrial.name;
      const isFocusNote = discFocusNotes.some(
        (n) => normalizeNote(n) === normalizeNote(actualName),
      );
      const correct =
        guessValue === "other"
          ? !isFocusNote
          : normalizeNote(guessValue) === normalizeNote(actualName);

      setDiscAnswered(true);
      setDiscLastCorrect(correct);
      setDiscUserGuess(guessValue);

      setDiscProgress((prev) => {
        const ps = { ...prev.pitchStats };
        const p = ps[actualName] || { correct: 0, total: 0 };
        ps[actualName] = {
          correct: p.correct + (correct ? 1 : 0),
          total: p.total + 1,
        };
        return {
          ...prev,
          pitchStats: ps,
          sessionCorrect: prev.sessionCorrect + (correct ? 1 : 0),
          sessionTotal: prev.sessionTotal + 1,
        };
      });

      if (autoAdvance) {
        if (correct) {
          generateDiscTrial(true);
        }
      }
    },
    [
      discAnswered,
      discTrial,
      discFocusNotes,
      autoAdvance,
      generateDiscTrial,
      stopAll,
    ],
  );

  const discAccuracy =
    discProgress.sessionTotal > 0
      ? Math.round(
          (discProgress.sessionCorrect / discProgress.sessionTotal) * 100,
        )
      : null;

  const toggleDiscNote = (note) => {
    const norm = normalizeNote(note);
    const current = discFocusNotes.map((n) => normalizeNote(n));
    const next = current.includes(norm)
      ? discFocusNotes.filter((n) => normalizeNote(n) !== norm)
      : [...discFocusNotes, note];
    if (next.length === 0) return;
    patchAP({ discFocusNotes: next });
  };

  return (
    <div className="space-y-3">
      {/* ── SETTINGS PANEL ── */}
      <div className="rounded-xl border border-amber-900/30 bg-[#1a1410] overflow-hidden">
        <button
          onClick={() => setSettingsOpen((o) => !o)}
          className="w-full flex items-center justify-between px-3 py-2 text-amber-200/60 hover:text-amber-200/80 transition-colors"
        >
          <span className="text-[9px] uppercase tracking-[0.22em]">
            AP settings
          </span>
          <span className="text-amber-500/60">{settingsOpen ? "▴" : "▾"}</span>
        </button>

        {settingsOpen && (
          <div className="px-3 pb-3 border-t border-amber-900/30 pt-3 space-y-4">
            <div className="space-y-2">
              <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/35">
                Training mode
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { v: "classic", l: "Multiple choice" },
                  { v: "discrimination", l: "Discrimination" },
                ].map((o) => (
                  <button
                    key={o.v}
                    onClick={() => patchAP({ apMode: o.v })}
                    className={`py-2 rounded-lg text-xs font-medium transition-all ${
                      apMode === o.v
                        ? "bg-amber-500 text-[#1a1208]"
                        : "border border-amber-900/40 text-amber-200/60 hover:bg-amber-900/20"
                    }`}
                  >
                    {o.l}
                  </button>
                ))}
              </div>
              {apMode === "discrimination" && (
                <div className="border border-amber-900/30 rounded-lg p-2.5 space-y-2">
                  <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/35">
                    Focus notes — tap to select which notes to identify
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {NOTE_NAMES.map((n) => {
                      const selected = discFocusNotes.some(
                        (fn) => normalizeNote(fn) === normalizeNote(n),
                      );
                      return (
                        <button
                          key={n}
                          onClick={() => toggleDiscNote(n)}
                          className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                            selected
                              ? "bg-amber-500 text-[#1a1208]"
                              : "border border-amber-900/40 text-amber-200/50 hover:bg-amber-900/20"
                          }`}
                        >
                          {tx(n)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[10px] text-amber-200/30">
                    {discFocusNotes.length} selected:{" "}
                    {discFocusNotes.map((n) => tx(n)).join(" · ")} · app plays a
                    note, you identify it or tap "Other"
                  </div>

                  <div className="border-t border-amber-900/30 pt-2 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-amber-100">
                        Close distractors
                      </div>
                      <div className="text-[10px] text-amber-200/30 leading-snug mt-0.5">
                        When on: plays your focus notes or ±1–2 semitone
                        neighbours only. Harder — forces fine chroma
                        discrimination. Wong 2025 protocol.
                        {closeDistractors && discFocusNotes.length > 1 && (
                          <span className="block mt-0.5 text-amber-400/50">
                            Anchor rotates through your {discFocusNotes.length}{" "}
                            focus notes.
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        patchAP({ closeDistractors: !closeDistractors })
                      }
                      role="switch"
                      aria-checked={closeDistractors}
                      className={`relative flex-shrink-0 w-9 h-5 rounded-full transition-colors duration-200 ${closeDistractors ? "bg-amber-500" : "bg-amber-900/50"}`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[#120d0a] transition-transform duration-200 ${closeDistractors ? "translate-x-4" : "translate-x-0"}`}
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-amber-900/30 pt-3 space-y-2">
              <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/35">
                Instrument transposition
              </div>
              <div className="text-[10px] text-amber-200/30 leading-snug">
                Audio always plays concert pitch. This shifts the note{" "}
                <em>labels</em> so you identify pitches by their written name on
                your instrument — e.g. on tenor sax, concert Bb displays as C.
              </div>
              <div className="space-y-1">
                {Object.entries(TRANSPOSITION_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => patchAP({ transposition: key })}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all ${
                      transposition === key
                        ? "bg-amber-500 text-[#1a1208] font-semibold"
                        : "border border-amber-900/40 text-amber-200/60 hover:bg-amber-900/20"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {transposition !== "C" && (
                <div className="text-[10px] text-amber-400/60 bg-amber-950/40 rounded-lg px-2.5 py-2 leading-snug">
                  Active: concert pitch labels shifted +{txOffset} semitone
                  {txOffset !== 1 ? "s" : ""}. Concert F shows as{" "}
                  <strong>{tx("F")}</strong> · Concert Bb shows as{" "}
                  <strong>{tx("A#")}</strong>.
                </div>
              )}
            </div>

            <div className="border-t border-amber-900/30 pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-amber-100">
                    Interference before note
                  </div>
                  <div className="text-[10px] text-amber-200/35">
                    Plays selected interference sound before each note
                  </div>
                </div>
                <button
                  onClick={() =>
                    patchAP({ interferenceEnabled: !interferenceEnabled })
                  }
                  role="switch"
                  aria-checked={interferenceEnabled}
                  className={`relative flex-shrink-0 ml-3 w-9 h-5 rounded-full transition-colors duration-200 ${interferenceEnabled ? "bg-amber-500" : "bg-amber-900/50"}`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[#120d0a] transition-transform duration-200 ${interferenceEnabled ? "translate-x-4" : "translate-x-0"}`}
                  />
                </button>
              </div>

              {interferenceEnabled && (
                <div className="pl-3 border-l-2 border-amber-900/40 space-y-3 mt-2">
                  <div>
                    <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/35 mb-1">
                      Interference type
                    </div>
                    <select
                      value={interferenceType}
                      onChange={(e) =>
                        patchAP({ interferenceType: e.target.value })
                      }
                      className="w-full rounded-lg bg-[#1a1410] border border-amber-900/40 text-amber-100 text-xs px-3 py-2 outline-none focus:border-amber-500/50"
                    >
                      <option value="wn">White Noise (wn)</option>
                      <option value="st">Shepherd Tone (st)</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-[9px] uppercase tracking-[0.16em] text-amber-200/35 mb-1">
                      <span>Interference volume</span>
                      <span className="text-amber-200/60">
                        {Math.round(interferenceVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={interferenceVolume}
                      onChange={(e) =>
                        patchAP({
                          interferenceVolume: Number(e.target.value),
                        })
                      }
                      className="w-full h-1.5 rounded-full accent-amber-500 bg-amber-900/50 appearance-none cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[9px] uppercase tracking-[0.16em] text-amber-200/35 mb-1">
                      <span>Play duration</span>
                      <span className="text-amber-200/60">
                        {interferenceDuration.toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="3"
                      step="0.1"
                      value={interferenceDuration}
                      onChange={(e) =>
                        patchAP({
                          interferenceDuration: Number(e.target.value),
                        })
                      }
                      className="w-full h-1.5 rounded-full accent-amber-500 bg-amber-900/50 appearance-none cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-amber-900/30 pt-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-amber-100">Auto-advance</div>
                  <div className="text-[10px] text-amber-200/35">
                    Correct → instant next note · Wrong → shows error, you tap
                    to continue
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (autoAdvance) stopAutoLoop();
                    patchAP({ autoAdvance: !autoAdvance });
                  }}
                  role="switch"
                  aria-checked={autoAdvance}
                  className={`relative flex-shrink-0 ml-3 w-9 h-5 rounded-full transition-colors duration-200 ${autoAdvance ? "bg-amber-500" : "bg-amber-900/50"}`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[#120d0a] transition-transform duration-200 ${autoAdvance ? "translate-x-4" : "translate-x-0"}`}
                  />
                </button>
              </div>

              {autoAdvance && (
                <div className="pl-3 border-l-2 border-amber-900/40 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs text-amber-100">Play it back</div>
                      <div className="text-[10px] text-amber-200/35">
                        Plays note · 1s · plays again · 1s · then you answer.
                        Gives you time to sing or play along before guessing.
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        patchAP({ playbackRepeat: !playbackRepeat })
                      }
                      role="switch"
                      aria-checked={playbackRepeat}
                      className={`relative flex-shrink-0 ml-3 w-9 h-5 rounded-full transition-colors duration-200 ${playbackRepeat ? "bg-amber-500" : "bg-amber-900/50"}`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[#120d0a] transition-transform duration-200 ${playbackRepeat ? "translate-x-4" : "translate-x-0"}`}
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-amber-900/30 pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-amber-100">Custom note pool</div>
                  <div className="text-[10px] text-amber-200/35">
                    Override stage — practice any notes you choose
                  </div>
                </div>
                <button
                  onClick={() =>
                    patchAP({ customNotesEnabled: !customNotesEnabled })
                  }
                  role="switch"
                  aria-checked={customNotesEnabled}
                  className={`relative flex-shrink-0 ml-3 w-9 h-5 rounded-full transition-colors duration-200 ${customNotesEnabled ? "bg-amber-500" : "bg-amber-900/50"}`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[#120d0a] transition-transform duration-200 ${customNotesEnabled ? "translate-x-4" : "translate-x-0"}`}
                  />
                </button>
              </div>
              {customNotesEnabled && (
                <div className="mt-1">
                  <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/30 mb-2">
                    Select notes to include
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {NOTE_NAMES.map((n) => (
                      <button
                        key={n}
                        onClick={() => toggleCustomNote(n)}
                        className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                          customNotes.includes(n)
                            ? "bg-amber-500 text-[#1a1208]"
                            : "border border-amber-900/40 text-amber-200/50 hover:bg-amber-900/20"
                        }`}
                      >
                        {tx(n)}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1.5 text-[10px] text-amber-200/25">
                    {customNotes.length} note
                    {customNotes.length !== 1 ? "s" : ""} selected:{" "}
                    {customNotes.map((n) => tx(n)).join(" · ")}
                    {txOffset !== 0 && (
                      <span className="text-amber-200/20">
                        {" "}
                        (shown in {transposition} pitch)
                      </span>
                    )}{" "}
                    · stage progress paused while custom is active
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-amber-900/30 pt-3 space-y-2">
              <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/35">
                Octaves
              </div>
              <div className="text-[10px] text-amber-200/25 -mt-1">
                Multiple octaves defeat pitch-height shortcuts. Start with one.
              </div>
              <div className="flex gap-1.5">
                {ALL_OCTAVES.map((oct) => (
                  <button
                    key={oct}
                    onClick={() => toggleOctave(oct)}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                      enabledOctaves.includes(oct)
                        ? "bg-amber-500 text-[#1a1208]"
                        : "border border-amber-900/40 text-amber-200/40 hover:bg-amber-900/20"
                    }`}
                  >
                    {oct}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-amber-900/30 pt-3 space-y-2">
              <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/35">
                Instrument
              </div>
              <AudioSettingsPanel
                audioSettings={audioSettings}
                updateAudio={updateAudio}
              />
            </div>

            {!customNotesEnabled && (
              <div className="border-t border-amber-900/30 pt-3 space-y-2">
                <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/35">
                  Progress
                </div>
                <button
                  onClick={() => setJumpStage((j) => !j)}
                  className="text-[10px] text-amber-400/60 hover:text-amber-300 transition-colors"
                >
                  Jump to stage ↗
                </button>
                {jumpStage && (
                  <div className="p-2 rounded-lg bg-[#120d0a] border border-amber-900/40">
                    <div className="text-[10px] text-amber-200/40 mb-2">
                      Stats reset for the new stage.
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {AP_STAGES.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => handleJumpToStage(s.id)}
                          className={`py-1.5 rounded-lg text-[10px] font-medium transition-all ${
                            s.id === progress.stageId
                              ? "bg-amber-500 text-[#1a1208]"
                              : "border border-amber-900/40 text-amber-200/60 hover:bg-amber-900/20"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <ConfirmButton
                  label="Restart all AP training"
                  confirmLabel="Yes, reset all progress"
                  onConfirm={handleReset}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── DISCRIMINATION MODE ── */}
      {apMode === "discrimination" && (
        <div className="rounded-2xl border border-amber-900/30 bg-gradient-to-b from-[#1c140f] to-[#160f0b] p-4 space-y-3">
          <div className="flex justify-between text-[10px] text-amber-200/35 px-1">
            <span>
              Session {discAccuracy !== null ? `${discAccuracy}%` : "—"} (
              {discProgress.sessionCorrect}/{discProgress.sessionTotal})
            </span>
            <button
              onClick={() => {
                stopDiscLoop();
                setDiscProgress({ ...AP_DISC_DEFAULT });
                generateDiscTrial(false);
              }}
              className="text-amber-200/25 hover:text-amber-200/50 transition-colors"
            >
              reset stats
            </button>
          </div>

          <div className="text-[9px] uppercase tracking-[0.25em] text-amber-400/45 text-center">
            {closeDistractors
              ? "Focus note or close neighbour?"
              : "What note is this?"}
            {txOffset !== 0 && (
              <span className="ml-1 normal-case tracking-normal text-amber-500/40">
                · {transposition} pitch
              </span>
            )}
          </div>

          {!autoAdvance && (
            <div className="flex justify-center gap-3">
              <button
                onClick={() => {
                  if (!discTrial) return;
                  const fire = () => {
                    playNote(discTrial.midi, { duration: 1.2, gain: 0.24 });
                    setDiscHasPlayed(true);
                  };
                  if (interferenceEnabled) {
                    playInterference({
                      type: interferenceType,
                      duration: interferenceDuration,
                      volume: interferenceVolume,
                    });
                    setTimeout(fire, interferenceDuration * 1000 + 120);
                  } else {
                    fire();
                  }
                }}
                className="py-3 px-8 rounded-xl bg-amber-500 text-[#1a1208] font-semibold text-sm hover:bg-amber-400 active:scale-[0.98] transition-all shadow-[0_3px_10px_rgba(245,158,11,0.25)]"
              >
                ▸ Hear note
              </button>
            </div>
          )}

          {autoAdvance && !discRunning && !discAnswered && (
            <button
              onClick={() => generateDiscTrial(true)}
              className="w-full py-3 rounded-xl bg-amber-500 text-[#1a1208] font-semibold text-sm hover:bg-amber-400 active:scale-[0.98] transition-all shadow-[0_3px_10px_rgba(245,158,11,0.25)]"
            >
              ▸ Start
            </button>
          )}
          {autoAdvance && discRunning && !discAnswered && (
            <div className="flex justify-end">
              <button
                onClick={stopDiscLoop}
                className="px-3 py-1.5 rounded-lg border border-amber-900/40 text-amber-200/40 text-xs hover:bg-amber-900/20"
              >
                ■ Stop
              </button>
            </div>
          )}

          {discAnswered && !discLastCorrect && (
            <div className="text-[10px] text-amber-200/40 text-center">
              Tap any option to hear it (Other plays {tx(discTrial?.name)})
            </div>
          )}

          {(!autoAdvance || (autoAdvance && discRunning) || discAnswered) && (
            <>
              <div
                className="grid gap-2"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(discFocusNotes.length + 1, 4)},1fr)`,
                }}
              >
                {discFocusNotes.map((n) => {
                  const norm = normalizeNote(n);
                  const isCorrectAnswer =
                    discAnswered &&
                    discTrial &&
                    normalizeNote(discTrial.name) === norm;
                  const wasMyGuess = discAnswered && discUserGuess === n;
                  const noteMidi =
                    NOTE_NAMES.indexOf(norm) +
                    ((discTrial?.octave ?? 4) + 1) * 12;

                  const onClick = discAnswered
                    ? () => playNote(noteMidi, { duration: 1.2, gain: 0.24 })
                    : () => handleDiscGuess(n);

                  return (
                    <button
                      key={n}
                      onClick={onClick}
                      className={`py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
                        isCorrectAnswer && discLastCorrect
                          ? "bg-green-600 text-white shadow-[0_0_10px_rgba(34,197,94,0.4)]"
                          : isCorrectAnswer && !discLastCorrect
                            ? "bg-green-600 text-white"
                            : wasMyGuess && !discLastCorrect
                              ? "bg-red-900/50 text-red-300 border border-red-800/40"
                              : discAnswered
                                ? "bg-[#1a1410] border border-amber-900/20 text-amber-200/60 hover:border-amber-500/50 hover:bg-amber-900/20"
                                : "bg-[#1a1410] border border-amber-900/40 text-amber-100 hover:border-amber-500/50 hover:bg-amber-900/20"
                      }`}
                    >
                      {tx(n)}
                    </button>
                  );
                })}
                {(() => {
                  const isOtherCorrect =
                    discAnswered &&
                    discTrial &&
                    !discFocusNotes.some(
                      (n) => normalizeNote(n) === normalizeNote(discTrial.name),
                    );
                  const wasOtherMyGuess =
                    discAnswered && discUserGuess === "other";

                  const onClick = discAnswered
                    ? () => {
                        if (discTrial) {
                          playNote(discTrial.midi, {
                            duration: 1.2,
                            gain: 0.24,
                          });
                        }
                      }
                    : () => handleDiscGuess("other");

                  return (
                    <button
                      onClick={onClick}
                      className={`py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
                        isOtherCorrect && discLastCorrect
                          ? "bg-green-600 text-white shadow-[0_0_10px_rgba(34,197,94,0.4)]"
                          : isOtherCorrect && !discLastCorrect
                            ? "bg-green-600 text-white"
                            : wasOtherMyGuess && !discLastCorrect
                              ? "bg-red-900/50 text-red-300 border border-red-800/40"
                              : discAnswered
                                ? "bg-[#1a1410] border border-amber-900/20 text-amber-200/60 hover:border-amber-500/50 hover:bg-amber-900/20 italic"
                                : "bg-[#1a1410] border border-amber-900/40 text-amber-200/60 hover:border-amber-500/50 hover:bg-amber-900/20 italic"
                      }`}
                    >
                      Other
                    </button>
                  );
                })()}
              </div>

              {/* Repeat button — discrimination mode, row below options */}
              {!playbackRepeat && !discAnswered && discTrial && discHasPlayed && (
                <div className="flex justify-center">
                  <button
                    onClick={repeatDiscNote}
                    className="py-2 px-6 rounded-xl border border-amber-500/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/10 active:scale-[0.98] transition-all"
                    aria-label="Repeat note"
                  >
                    ↺ Repeat note
                  </button>
                </div>
              )}
            </>
          )}

          {discAnswered && (
            <div
              style={{ animation: "fadeIn 0.2s ease-out" }}
              className="text-center space-y-2"
            >
              {discLastCorrect ? (
                <div className="text-sm font-semibold text-green-400">
                  ✓ Correct — {tx(discTrial?.name)}
                </div>
              ) : (
                <>
                  <div className="text-sm font-semibold text-red-400">
                    ✗ Wrong — the note was{" "}
                    <span className="text-green-400">
                      {tx(discTrial?.name)}
                    </span>
                    {discUserGuess && (
                      <span className="text-red-300/70">
                        {" "}
                        · you selected{" "}
                        {discUserGuess === "other"
                          ? "Other"
                          : tx(discUserGuess)}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => generateDiscTrial(autoAdvance)}
                    className="w-full py-2.5 rounded-xl bg-amber-600/90 text-[#1a1208] font-medium text-xs hover:bg-amber-500 active:scale-[0.98] transition-all"
                  >
                    Continue →
                  </button>
                </>
              )}
              {!autoAdvance && discLastCorrect && (
                <button
                  onClick={() => generateDiscTrial(false)}
                  className="w-full py-2.5 rounded-xl bg-amber-600/90 text-[#1a1208] font-medium text-xs hover:bg-amber-500 active:scale-[0.98] transition-all"
                >
                  Next →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── CLASSIC / CUSTOM MODE ── */}
      {apMode === "classic" && (
        <>
          {!customNotesEnabled && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-950/30 p-3">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <div className="text-[9px] uppercase tracking-[0.22em] text-amber-400/55">
                    {stage.label}
                  </div>
                  <div className="text-sm font-semibold text-amber-50">
                    {stage.desc}
                  </div>
                </div>
                <div className="text-right">
                  {classicAccuracy !== null && (
                    <div className="text-lg font-semibold text-amber-300">
                      {classicAccuracy}%
                    </div>
                  )}
                  <div className="text-[10px] text-amber-200/35">
                    {progress.sessionCorrect}/{progress.sessionTotal}
                  </div>
                </div>
              </div>
              <div className="flex gap-1 mt-2">
                {AP_STAGES.map((s) => (
                  <div
                    key={s.id}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      s.id < progress.stageId
                        ? "bg-amber-400"
                        : s.id === progress.stageId
                          ? "bg-amber-500/60"
                          : "bg-amber-900/40"
                    }`}
                  />
                ))}
              </div>
              <button
                onClick={() => setShowNoteStats((p) => !p)}
                className="mt-2 text-[10px] text-amber-400/60 hover:text-amber-300 transition-colors"
              >
                {showNoteStats ? "Hide per-note stats ▴" : "Per-note stats ▾"}
              </button>
              {showNoteStats && (
                <div className="mt-2 grid grid-cols-6 gap-1">
                  {NOTE_NAMES.map((n) => {
                    const s = progress.noteStats[n];
                    const pct =
                      s?.total > 0
                        ? Math.round((s.correct / s.total) * 100)
                        : null;
                    const isActive = activeNotes.includes(n);
                    return (
                      <div
                        key={n}
                        className={`rounded p-1 text-center ${isActive ? "bg-amber-950/60 border border-amber-800/30" : "opacity-30"}`}
                      >
                        <div className="text-[9px] font-semibold text-amber-200">
                          {tx(n)}
                        </div>
                        <div className="text-[8px] text-amber-200/50">
                          {pct !== null ? `${pct}%` : "—"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {customNotesEnabled && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2 flex items-center gap-2">
              <span className="text-amber-400 text-sm">✦</span>
              <div>
                <div className="text-xs font-semibold text-amber-300">
                  Custom note pool active
                </div>
                <div className="text-[10px] text-amber-200/40">
                  {customNotes.map((n) => tx(n)).join(" · ")} · stage progress
                  paused
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-amber-900/30 bg-gradient-to-b from-[#1c140f] to-[#160f0b] p-4 text-center">
            <div className="text-[9px] uppercase tracking-[0.25em] text-amber-400/45 mb-1">
              {playbackRepeat && autoAdvance
                ? "Play it back — listen & match on your instrument"
                : autoAdvance
                  ? "Auto-advance — what note is this?"
                  : "What note is this?"}
              {enabledOctaves.length > 1 && (
                <span className="ml-1 text-amber-200/25 normal-case tracking-normal">
                  {" "}
                  (multi-octave)
                </span>
              )}
              {txOffset !== 0 && (
                <span className="ml-1 text-amber-500/40 normal-case tracking-normal">
                  {" "}
                  · {transposition} pitch
                </span>
              )}
            </div>

            {autoAdvance && playbackRepeat ? (
              <div className="space-y-4 py-2">
                {autoRunning ? (
                  <>
                    <div className="text-4xl font-semibold text-amber-300 tracking-wide">
                      {currentNote ? tx(currentNote.name) : "—"}
                    </div>
                    <div className="text-[10px] text-amber-200/35 leading-relaxed">
                      Plays note → 1s gap → plays again → 1s gap → next note
                    </div>
                    <button
                      onClick={stopAutoLoop}
                      className="w-full py-2.5 rounded-xl border border-amber-900/40 text-amber-200/60 text-xs hover:bg-amber-900/20 transition-all"
                    >
                      ■ Stop
                    </button>
                  </>
                ) : (
                  <button
                    onClick={startAutoMode}
                    className="w-full py-3 rounded-xl bg-amber-500 text-[#1a1208] font-semibold text-sm hover:bg-amber-400 active:scale-[0.98] transition-all shadow-[0_3px_10px_rgba(245,158,11,0.25)]"
                  >
                    ▸ Start play-it-back
                  </button>
                )}
              </div>
            ) : (
              <>
                {!autoAdvance && (
                  <div className="flex justify-center gap-3 mb-4">
                    <button
                      onClick={() => {
                        if (!currentNote) return;
                        const fire = () => {
                          playNote(currentNote.midi, {
                            duration: 1.8,
                            gain: 0.24,
                          });
                          setHasPlayed(true);
                        };
                        if (interferenceEnabled) {
                          playInterference({
                            type: interferenceType,
                            duration: interferenceDuration,
                            volume: interferenceVolume,
                          });
                          setTimeout(fire, interferenceDuration * 1000 + 120);
                        } else {
                          fire();
                        }
                      }}
                      className="py-3 px-6 rounded-xl bg-amber-500 text-[#1a1208] font-semibold text-sm hover:bg-amber-400 active:scale-[0.98] transition-all shadow-[0_3px_10px_rgba(245,158,11,0.25)]"
                    >
                      ▸ Play note
                    </button>
                    {answered && (
                      <button
                        onClick={() => {
                          if (!currentNote) return;
                          if (interferenceEnabled) {
                            playInterference({
                              type: interferenceType,
                              duration: interferenceDuration,
                              volume: interferenceVolume,
                            });
                            setTimeout(
                              () =>
                                playNote(currentNote.midi, {
                                  duration: 1.8,
                                  gain: 0.24,
                                }),
                              interferenceDuration * 1000 + 120,
                            );
                          } else {
                            playNote(currentNote.midi, {
                              duration: 1.8,
                              gain: 0.24,
                            });
                          }
                        }}
                        className="px-4 py-3 rounded-xl border border-amber-500/40 text-amber-300 text-sm hover:bg-amber-500/10"
                      >
                        ↺
                      </button>
                    )}
                  </div>
                )}

                {autoAdvance && !playbackRepeat && !autoRunning && (
                  <div className="mb-4">
                    <button
                      onClick={startAutoMode}
                      className="w-full py-3 rounded-xl bg-amber-500 text-[#1a1208] font-semibold text-sm hover:bg-amber-400 active:scale-[0.98] transition-all shadow-[0_3px_10px_rgba(245,158,11,0.25)]"
                    >
                      ▸ Start auto-advance
                    </button>
                  </div>
                )}

                {autoAdvance && !playbackRepeat && autoRunning && !answered && (
                  <div className="mb-4 flex justify-end">
                    <button
                      onClick={stopAutoLoop}
                      className="px-3 py-1.5 rounded-lg border border-amber-900/40 text-amber-200/40 text-xs hover:bg-amber-900/20 transition-all"
                    >
                      ■ Stop
                    </button>
                  </div>
                )}

                {answered && (
                  <div className="text-[10px] text-amber-200/40 mb-2">
                    Tap any note to hear it
                  </div>
                )}

                <div className="grid grid-cols-4 gap-2 mb-3">
                  {answerNotes.map((n) => {
                    const midi =
                      NOTE_NAMES.indexOf(n) +
                      ((currentNote?.octave ?? 4) + 1) * 12;
                    const isCorrect = answered && n === currentNote?.name;
                    const isWrong = answered && n !== currentNote?.name;

                    const onClick = answered
                      ? () => playNote(midi, { duration: 1.5, gain: 0.22 })
                      : () => handleGuess(n);

                    return (
                      <button
                        key={n}
                        onClick={onClick}
                        className={`py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
                          isCorrect
                            ? "bg-green-600 text-white shadow-[0_0_12px_rgba(34,197,94,0.4)] hover:bg-green-500"
                            : isWrong
                              ? "bg-red-900/40 text-red-300 border border-red-800/40 opacity-80 hover:opacity-100"
                              : "bg-[#1a1410] border border-amber-900/40 text-amber-100 hover:border-amber-500/50 hover:bg-amber-900/20"
                        }`}
                      >
                        {tx(n)}
                      </button>
                    );
                  })}
                </div>

                {/* Repeat button — classic mode, row below options */}
                {!playbackRepeat && !answered && currentNote && hasPlayed && (
                  <div className="mb-3 flex justify-center">
                    <button
                      onClick={repeatNote}
                      className="py-2 px-6 rounded-xl border border-amber-500/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/10 active:scale-[0.98] transition-all"
                      aria-label="Repeat note"
                    >
                      ↺ Repeat note
                    </button>
                  </div>
                )}

                {answered && autoAdvance && !lastCorrect && (
                  <div
                    style={{ animation: "fadeIn 0.2s ease-out" }}
                    className="space-y-2"
                  >
                    <div className="text-sm font-semibold text-red-400">
                      ✗ Wrong — correct is{" "}
                      <span className="text-green-400">
                        {tx(currentNote?.name)}
                      </span>
                      {userGuess && userGuess !== currentNote?.name && (
                        <>
                          {" "}
                          · you selected{" "}
                          <span className="text-red-300">{tx(userGuess)}</span>
                        </>
                      )}
                    </div>
                    <button
                      onClick={generateAndPlay}
                      className="w-full py-2.5 rounded-xl bg-amber-600/90 text-[#1a1208] font-medium text-xs hover:bg-amber-500 active:scale-[0.98] transition-all"
                    >
                      Continue →
                    </button>
                  </div>
                )}

                {answered && !autoAdvance && (
                  <div style={{ animation: "fadeIn 0.25s ease-out" }}>
                    <div
                      className={`text-sm font-semibold mb-3 ${lastCorrect ? "text-green-400" : "text-red-400"}`}
                    >
                      {lastCorrect
                        ? "✓ Correct!"
                        : "✗ That was " + tx(currentNote?.name)}
                      {!lastCorrect && (
                        <span className="text-[10px] text-amber-200/40 block mt-0.5">
                          Note plays again — listen carefully
                        </span>
                      )}
                    </div>
                    {!customNotesEnabled &&
                      classicAccuracy !== null &&
                      progress.sessionTotal >= 5 && (
                        <div className="text-[10px] text-amber-200/40 mb-2">
                          {classicAccuracy}% over {progress.sessionTotal} trials
                          {classicAccuracy >= 90 &&
                            progress.sessionTotal >= 20 &&
                            progress.stageId < AP_STAGES.length &&
                            " · 🎉 Stage unlocking soon!"}
                        </div>
                      )}
                    <button
                      onClick={generateNote}
                      className="w-full py-2.5 rounded-xl bg-amber-600/90 text-[#1a1208] font-medium text-xs hover:bg-amber-500 active:scale-[0.98] transition-all"
                    >
                      Next note →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="text-[10px] text-amber-200/25 text-center leading-relaxed px-2">
            {customNotesEnabled
              ? "Custom mode: open AP settings to change your note pool or return to stage training."
              : "Stages unlock at ≥90% over 20 trials. Open AP settings to jump, change octaves, or build a custom note pool."}
          </div>
        </>
      )}
    </div>
  );
}