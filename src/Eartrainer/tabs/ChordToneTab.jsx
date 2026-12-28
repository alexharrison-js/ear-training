// src/EarTrainer/tabs/ChordToneTab.jsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { NOTE_NAMES, CHORD_TYPES, ALL_DEGREES } from "../constants";
import {
  randItem,
  resolveChordAndDegree,
  buildVoicedChord,
  noteNameFromMidi,
  midiFromRootAndDegree,
  degreeLabel,
  VOICING_STYLES,
} from "../theory";
import { LS_CHORD, lsGet, lsSet } from "../storage";
import { Select, Checkbox, Toggle } from "../ui/Primitives";
import { AudioSettingsPanel } from "../ui/AudioSettingsPanel";

export function ChordToneTab({ audio }) {
  const {
    playNote,
    playChord,
    sustainChord,
    stopSustain,
    audioSettings,
    updateAudio,
  } = audio;

  const DEFAULTS = {
    rootName: "random",
    octave: 3,
    voicingStyle: "random",
    mode: "ascending",
    sustain: false,
    hideNotes: false,
    chordFilter: "random",
    degreeFilter: "random",
    allowNonChordTones: false,
    autoChordsBeforeTone: "2",
    autoChordsAfterTone: "0",
    autoCycleRepeats: "1",
    autoBpm: "60",
  };
  const saved = useMemo(() => lsGet(LS_CHORD, DEFAULTS), []);

  const [rootName, setRootName] = useState(saved.rootName);
  const [octave, setOctave] = useState(saved.octave);
  const [voicingStyle, setVoicingStyle] = useState(saved.voicingStyle);
  const [mode, setMode] = useState(saved.mode);
  const [sustain, setSustain] = useState(saved.sustain);
  const [hideNotes, setHideNotes] = useState(saved.hideNotes);
  const [chordFilter, setChordFilter] = useState(saved.chordFilter);
  const [degreeFilter, setDegreeFilter] = useState(saved.degreeFilter);
  const [allowNonChordTones, setAllowNonChordTones] = useState(
    saved.allowNonChordTones,
  );
  const [autoMode, setAutoMode] = useState(false);
  const [autoChordsBeforeTone, setAutoChordsBeforeTone] = useState(
    saved.autoChordsBeforeTone,
  );
  const [autoChordsAfterTone, setAutoChordsAfterTone] = useState(
    saved.autoChordsAfterTone,
  );
  const [autoCycleRepeats, setAutoCycleRepeats] = useState(
    saved.autoCycleRepeats,
  );
  const [autoBpm, setAutoBpm] = useState(saved.autoBpm);
  const [autoPhase, setAutoPhase] = useState(null);
  const [autoStatus, setAutoStatus] = useState("");
  const autoTimerRef = useRef(null);
  const [revealed, setRevealed] = useState(false);
  const [round, setRound] = useState(null);
  const [streak, setStreak] = useState(0);
  const [incompatible, setIncompatible] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    lsSet(LS_CHORD, {
      rootName,
      octave,
      voicingStyle,
      mode,
      sustain,
      hideNotes,
      chordFilter,
      degreeFilter,
      allowNonChordTones,
      autoChordsBeforeTone,
      autoChordsAfterTone,
      autoCycleRepeats,
      autoBpm,
    });
  }, [
    rootName,
    octave,
    voicingStyle,
    mode,
    sustain,
    hideNotes,
    chordFilter,
    degreeFilter,
    allowNonChordTones,
    autoChordsBeforeTone,
    autoChordsAfterTone,
    autoCycleRepeats,
    autoBpm,
  ]);

  const buildRound = useCallback(() => {
    const resolved = resolveChordAndDegree(
      chordFilter,
      degreeFilter,
      allowNonChordTones,
    );
    if (!resolved) return null;
    const { chord, targetDegree } = resolved;
    const actualRoot = rootName === "random" ? randItem(NOTE_NAMES) : rootName;
    const rootMidi = NOTE_NAMES.indexOf(actualRoot) + (octave + 1) * 12;
    const actualStyle =
      voicingStyle === "random" ? randItem(VOICING_STYLES) : voicingStyle;
    const tagged = buildVoicedChord(
      chord.degrees,
      rootMidi,
      actualStyle,
      Math.random,
    );
    const voicing = tagged.map((t) => t.midi);
    const targetMidi = midiFromRootAndDegree(rootMidi, targetDegree);
    const isChordTone = chord.degrees.some(
      (d) => String(d) === String(targetDegree),
    );
    return {
      chordType: chord,
      rootName: actualRoot,
      voicingStyleUsed: actualStyle,
      degrees: chord.degrees,
      voicing,
      targetDegree,
      targetMidi,
      isChordTone,
    };
  }, [
    chordFilter,
    degreeFilter,
    allowNonChordTones,
    rootName,
    octave,
    voicingStyle,
  ]);

  const newRound = useCallback(() => {
    stopSustain();
    const r = buildRound();
    if (!r) {
      setIncompatible(true);
      setRound(null);
      setRevealed(false);
      return;
    }
    setIncompatible(false);
    setRound(r);
    setRevealed(false);
  }, [buildRound, stopSustain]);

  useEffect(() => {
    newRound();
  }, [
    chordFilter,
    degreeFilter,
    allowNonChordTones,
    rootName,
    octave,
    voicingStyle,
  ]);

  const triggerPlayChord = useCallback(
    (r) => {
      const target = r || round;
      if (!target) return;
      const beatMs = (60 / Number(autoBpm)) * 1000;
      const duration = (beatMs * 4) / 1000;
      if (sustain)
        sustainChord(target.voicing, {
          gain: 0.16,
          stagger: mode === "ascending" ? 0.34 : 0,
        });
      else if (mode === "block")
        playChord(target.voicing, { stagger: 0, duration, gain: 0.16 });
      else playChord(target.voicing, { stagger: 0.34, duration, gain: 0.22 });
    },
    [round, autoBpm, sustain, mode, sustainChord, playChord],
  );

  const handleReveal = () => {
    if (!round) return;
    stopSustain();
    setRevealed(true);
    playNote(round.targetMidi, { duration: 1.6, gain: 0.26 });
  };
  const handleNext = (correct) => {
    if (correct === true) setStreak((s) => s + 1);
    if (correct === false) setStreak(0);
    newRound();
  };

  const stopAuto = useCallback(() => {
    clearTimeout(autoTimerRef.current);
    autoTimerRef.current = null;
    setAutoPhase(null);
    setAutoStatus("");
    stopSustain();
  }, [stopSustain]);

  const autoChordSlot = useCallback(
    (roundData, label, phaseMs, next) => {
      setAutoPhase("playing");
      setAutoStatus(label);
      triggerPlayChord(roundData);
      autoTimerRef.current = setTimeout(() => {
        stopSustain();
        setAutoPhase("silence");
        autoTimerRef.current = setTimeout(next, phaseMs);
      }, phaseMs);
    },
    [triggerPlayChord, stopSustain],
  );

  const runAutoSequence = useCallback(
    (roundData, cyclesDone) => {
      const beatMs = (60 / Number(autoBpm)) * 1000;
      const phaseMs = beatMs * 4;
      const X = Number(autoChordsBeforeTone),
        Y = Number(autoChordsAfterTone),
        Z = Number(autoCycleRepeats);
      function runSlots(count, label, after) {
        if (count === 0) {
          after();
          return;
        }
        autoChordSlot(roundData, label, phaseMs, () =>
          runSlots(count - 1, label, after),
        );
      }
      function runCycle(n) {
        if (n > Z) {
          const next = buildRound();
          if (!next) {
            stopAuto();
            return;
          }
          setRound(next);
          setRevealed(false);
          runAutoSequence(next, 1);
          return;
        }
        const cl = Z > 1 ? ` (${n}/${Z})` : "";
        runSlots(X, `chord${cl}`, () => {
          setAutoPhase("answer");
          setAutoStatus(`tone${cl}`);
          setRevealed(true);
          playNote(roundData.targetMidi, {
            duration: phaseMs / 1000,
            gain: 0.26,
          });
          autoTimerRef.current = setTimeout(() => {
            if (Y === 0) runCycle(n + 1);
            else runSlots(Y, `chord after tone${cl}`, () => runCycle(n + 1));
          }, phaseMs);
        });
      }
      runCycle(cyclesDone);
    },
    [
      autoBpm,
      autoChordsBeforeTone,
      autoChordsAfterTone,
      autoCycleRepeats,
      autoChordSlot,
      playNote,
      buildRound,
      stopAuto,
    ],
  );

  const startAuto = useCallback(() => {
    if (!round) return;
    setRevealed(false);
    runAutoSequence(round, 1);
  }, [round, runAutoSequence]);
  useEffect(() => {
    if (!autoMode) stopAuto();
  }, [autoMode, stopAuto]);
  useEffect(() => () => clearTimeout(autoTimerRef.current), []);

  const targetNoteName = round ? noteNameFromMidi(round.targetMidi) : null;
  const chordLabel = (c) =>
    rootName === "random" ? c.label : `${rootName}${c.label}`;
  const ordinalSuffix = (d) => {
    const s = String(d);
    if (s.endsWith("11") || s.endsWith("12") || s.endsWith("13")) return "th";
    if (s.endsWith("1")) return "st";
    if (s.endsWith("2")) return "nd";
    if (s.endsWith("3")) return "rd";
    return "th";
  };
  const isAutoRunning = autoPhase !== null;

  return (
    <div className="space-y-2">
      <div className="rounded-xl border border-amber-500/20 bg-amber-950/30 p-2.5">
        <div className="text-[9px] uppercase tracking-[0.22em] text-amber-400/55 mb-2">
          Practice focus
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <Select
            label="Chord type"
            value={chordFilter}
            onChange={setChordFilter}
            options={[
              { value: "random", label: "Random" },
              ...CHORD_TYPES.map((c) => ({
                value: c.id,
                label: chordLabel(c),
              })),
            ]}
          />
          <Select
            label="Target degree"
            value={String(degreeFilter)}
            onChange={(v) => setDegreeFilter(v === "random" ? "random" : v)}
            options={[
              { value: "random", label: "Random" },
              ...ALL_DEGREES.map((d) => ({
                value: String(d),
                label: degreeLabel(d),
              })),
            ]}
          />
        </div>
        <Checkbox
          label="Allow non-chord tones"
          checked={allowNonChordTones}
          onChange={setAllowNonChordTones}
        />
        {incompatible && !allowNonChordTones && (
          <div className="mt-1.5 text-[10px] text-amber-400/80 bg-amber-900/30 rounded px-2 py-1.5">
            ⚠ {degreeLabel(degreeFilter)} not in that chord type.
          </div>
        )}
      </div>

      <div className="rounded-xl border border-amber-900/30 bg-[#1a1410] overflow-hidden">
        <button
          onClick={() => setSettingsOpen((o) => !o)}
          className="w-full flex items-center justify-between px-3 py-2 text-amber-200/60 hover:text-amber-200/80 transition-colors"
        >
          <span className="text-[9px] uppercase tracking-[0.22em]">
            Playback settings
          </span>
          <span className="text-amber-500/60">{settingsOpen ? "▴" : "▾"}</span>
        </button>
        {settingsOpen && (
          <div className="px-2.5 pb-2.5 border-t border-amber-900/30 pt-2.5 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="Root"
                value={rootName}
                onChange={setRootName}
                options={[
                  { value: "random", label: "Random" },
                  ...NOTE_NAMES.map((n) => ({ value: n, label: n })),
                ]}
              />
              <Select
                label="Octave"
                value={octave}
                onChange={(v) => setOctave(Number(v))}
                options={[2, 3, 4, 5].map((o) => ({
                  value: o,
                  label: `C${o}+`,
                }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="Voicing"
                value={voicingStyle}
                onChange={setVoicingStyle}
                options={[
                  { value: "random", label: "Random" },
                  { value: "close", label: "Close" },
                  { value: "inverted", label: "Inverted" },
                  { value: "spread", label: "Spread" },
                  { value: "drop2", label: "Drop 2" },
                ]}
              />
              <Select
                label="Playback"
                value={mode}
                onChange={setMode}
                options={[
                  { value: "ascending", label: "Arpeggio" },
                  { value: "block", label: "Block" },
                ]}
              />
            </div>
            <div className="border-t border-amber-900/30 pt-1 divide-y divide-amber-900/30">
              <Toggle
                label="Sustain chord"
                checked={sustain}
                onChange={(v) => {
                  setSustain(v);
                  if (!v) stopSustain();
                }}
              />
              <Toggle
                label="Hide note names"
                sub="Chord type only · answer shows —"
                checked={hideNotes}
                onChange={setHideNotes}
              />
            </div>
            <div className="border-t border-amber-900/30 pt-2">
              <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/35 mb-2">
                Instrument
              </div>
              <AudioSettingsPanel
                audioSettings={audioSettings}
                updateAudio={updateAudio}
              />
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-amber-900/30 bg-[#1a1410] overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[9px] uppercase tracking-[0.22em] text-amber-200/60">
            Auto mode
          </span>
          <Toggle
            label=""
            checked={autoMode}
            onChange={(v) => {
              setAutoMode(v);
              if (!v) stopAuto();
            }}
          />
        </div>
        {autoMode && (
          <div className="px-2.5 pb-2.5 border-t border-amber-900/30 pt-2.5 space-y-2">
            <div className="grid grid-cols-4 gap-2">
              <Select
                label="BPM"
                value={autoBpm}
                onChange={setAutoBpm}
                options={[40, 50, 60, 70, 80, 90, 100, 120].map((b) => ({
                  value: String(b),
                  label: String(b),
                }))}
              />
              <Select
                label="Chords"
                value={autoChordsBeforeTone}
                onChange={setAutoChordsBeforeTone}
                options={[0, 1, 2, 3, 4, 6, 8].map((n) => ({
                  value: String(n),
                  label: String(n),
                }))}
              />
              <Select
                label="After"
                value={autoChordsAfterTone}
                onChange={setAutoChordsAfterTone}
                options={[0, 1, 2, 3, 4, 6, 8].map((n) => ({
                  value: String(n),
                  label: String(n),
                }))}
              />
              <Select
                label="Cycles"
                value={autoCycleRepeats}
                onChange={setAutoCycleRepeats}
                options={[1, 2, 3, 4, 6, 8].map((n) => ({
                  value: String(n),
                  label: String(n),
                }))}
              />
            </div>
            <div className="text-[10px] text-amber-200/35 leading-snug">
              {(() => {
                const X = Number(autoChordsBeforeTone),
                  Y = Number(autoChordsAfterTone),
                  Z = Number(autoCycleRepeats);
                const p = [];
                if (X > 0) p.push(`chord ×${X}`);
                p.push("tone");
                if (Y > 0) p.push(`chord ×${Y}`);
                return `[${p.join(" → ")}] × ${Z} cycle${Z !== 1 ? "s" : ""}, then next chord.`;
              })()}
            </div>
            {isAutoRunning ? (
              <div className="flex gap-2">
                <div className="flex-1 text-center py-1.5 rounded-lg bg-amber-950/40 border border-amber-800/30 text-xs text-amber-300">
                  {autoPhase === "playing"
                    ? "▸"
                    : autoPhase === "answer"
                      ? "♪"
                      : "—"}{" "}
                  {autoStatus}
                </div>
                <button
                  onClick={stopAuto}
                  className="px-3 py-1.5 rounded-lg border border-amber-900/40 text-amber-200/60 text-xs hover:bg-amber-900/20"
                >
                  Stop
                </button>
              </div>
            ) : (
              <button
                onClick={startAuto}
                disabled={!round || incompatible}
                className="w-full py-2 rounded-lg bg-amber-500 text-[#1a1208] text-xs font-semibold hover:bg-amber-400 active:scale-[0.98] transition-all disabled:opacity-30"
              >
                ▸ Start auto
              </button>
            )}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-amber-900/30 bg-gradient-to-b from-[#1c140f] to-[#160f0b] p-4">
        <div className="text-center mb-3">
          <div className="text-[9px] uppercase tracking-[0.25em] text-amber-400/45 mb-0.5">
            Now sounding
          </div>
          <div className="text-2xl font-semibold leading-tight">
            {round ? (hideNotes ? "" : round.rootName) : "—"}
            {round ? round.chordType.label : ""}
          </div>
          {round && (
            <div className="text-[10px] text-amber-200/25 mt-0.5 capitalize">
              {round.voicingStyleUsed} voicing
            </div>
          )}
        </div>
        {!isAutoRunning && (
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => triggerPlayChord(round)}
              disabled={!round}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 text-[#1a1208] font-semibold text-xs hover:bg-amber-400 active:scale-[0.98] transition-all disabled:opacity-30"
            >
              ▸ {sustain ? "Play & hold" : "Play chord"}
            </button>
            {sustain && (
              <button
                onClick={() => stopSustain()}
                className="px-4 py-2.5 rounded-xl border border-amber-500/40 text-amber-200 text-xs font-semibold hover:bg-amber-500/10"
              >
                ■
              </button>
            )}
          </div>
        )}
        <div className="text-center mb-3">
          <div className="text-[9px] uppercase tracking-[0.25em] text-amber-400/45 mb-1">
            Your turn — sing the
          </div>
          <div className="text-xl font-semibold text-amber-300">
            {round ? degreeLabel(round.targetDegree) : "…"}
            {round ? ordinalSuffix(round.targetDegree) : ""}
          </div>
        </div>
        {!isAutoRunning && !revealed && (
          <button
            onClick={handleReveal}
            disabled={!round}
            className="w-full py-2.5 rounded-xl border border-amber-500/40 text-amber-200 font-medium text-xs hover:bg-amber-500/10 active:scale-[0.98] transition-all disabled:opacity-30"
          >
            ♪ Check my answer
          </button>
        )}
        {(revealed ||
          autoPhase === "answer" ||
          autoPhase === "answersilence") &&
          targetNoteName && (
            <div
              className="mt-3 text-center"
              style={{ animation: "fadeIn 0.3s ease-out" }}
            >
              <div className="inline-flex flex-col items-center gap-1 px-4 py-2.5 rounded-xl bg-amber-950/40 border border-amber-800/30">
                <span className="text-[10px] text-amber-200/45">
                  {degreeLabel(round.targetDegree)}
                  {!round.isChordTone && (
                    <span className="ml-1 text-amber-500/70">· non-chord</span>
                  )}{" "}
                  — concert pitch
                </span>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl font-semibold text-amber-300">
                    {hideNotes ? (
                      <span className="tracking-widest text-amber-200/40">
                        —
                      </span>
                    ) : (
                      <>
                        {targetNoteName.name}
                        <span className="text-amber-200/40 text-sm ml-0.5">
                          {targetNoteName.octave}
                        </span>
                      </>
                    )}
                  </span>
                  <button
                    onClick={() =>
                      playNote(round.targetMidi, { duration: 1.6, gain: 0.26 })
                    }
                    className="text-amber-400/70 hover:text-amber-300 active:scale-90 transition-all text-base"
                    aria-label="Play again"
                  >
                    ↺
                  </button>
                </div>
              </div>
              {!isAutoRunning && (
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => handleNext(false)}
                    className="flex-1 py-2 rounded-lg border border-amber-900/40 text-amber-200/55 text-xs hover:bg-amber-900/20"
                  >
                    Missed it
                  </button>
                  <button
                    onClick={() => handleNext(true)}
                    className="flex-1 py-2 rounded-lg bg-amber-600/90 text-[#1a1208] font-medium text-xs hover:bg-amber-500"
                  >
                    Got it →
                  </button>
                </div>
              )}
            </div>
          )}
        {!revealed && !isAutoRunning && round && (
          <button
            onClick={newRound}
            className="w-full mt-2 py-1.5 text-[10px] text-amber-200/25 hover:text-amber-200/55 transition-colors"
          >
            skip
          </button>
        )}
      </div>

      <div className="flex items-center justify-center gap-1 pt-1">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className={`h-0.5 w-3.5 rounded-full ${i < streak % 8 && streak > 0 ? "bg-amber-400" : "bg-amber-900/50"}`}
          />
        ))}
        <span className="text-[10px] text-amber-300/50 ml-1 tabular-nums">
          {streak}
        </span>
      </div>
    </div>
  );
}