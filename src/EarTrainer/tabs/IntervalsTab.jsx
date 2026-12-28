// src/EarTrainer/tabs/IntervalsTab.jsx
import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  INTERVALS,
  INTERVAL_UNLOCK_ORDER,
  INT_DEFAULT_PROGRESS,
} from "../constants";
import { randItem } from "../theory";
import { LS_INT, lsGet, lsSet } from "../storage";
import { Select, Checkbox, ConfirmButton } from "../ui/Primitives";

export function IntervalsTab({ audio }) {
  const { playNote } = audio;
  const [progress, setProgress] = useState(() =>
    lsGet(LS_INT, INT_DEFAULT_PROGRESS),
  );
  const [direction, setDirection] = useState(() =>
    lsGet("ear_trainer_int_dir", "both"),
  );
  const [showMnemonics, setShowMnemonics] = useState(() =>
    lsGet("ear_trainer_int_mnem", true),
  );
  const [showProgress, setShowProgress] = useState(false);
  const [round, setRound] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [lastCorrect, setLastCorrect] = useState(null);

  useEffect(() => lsSet(LS_INT, progress), [progress]);
  useEffect(() => lsSet("ear_trainer_int_dir", direction), [direction]);
  useEffect(
    () => lsSet("ear_trainer_int_mnem", showMnemonics),
    [showMnemonics],
  );

  const activeIntervals = useMemo(
    () => INTERVALS.filter((i) => progress.unlockedIntervals.includes(i.id)),
    [progress.unlockedIntervals],
  );

  const generateRound = useCallback(() => {
    if (activeIntervals.length === 0) return;
    const interval = randItem(activeIntervals);
    const rootMidi = 48 + Math.floor(Math.random() * 13);
    const actualDir =
      direction === "both"
        ? Math.random() > 0.5
          ? "asc"
          : "desc"
        : direction === "harmonic"
          ? "harmonic"
          : direction;
    const topMidi =
      actualDir === "desc"
        ? rootMidi - interval.semis
        : rootMidi + interval.semis;
    setRound({ interval, rootMidi, topMidi, dir: actualDir });
    setAnswered(false);
    setLastCorrect(null);
  }, [activeIntervals, direction]);

  useEffect(() => {
    generateRound();
  }, [progress.unlockedIntervals, direction]);

  const playRound = (r) => {
    const target = r || round;
    if (!target) return;
    if (target.dir === "harmonic") {
      playNote(target.rootMidi, { duration: 2, gain: 0.2 });
      playNote(target.topMidi, { duration: 2, gain: 0.2, delay: 0.02 });
    } else {
      playNote(target.rootMidi, { duration: 1.2, gain: 0.22 });
      playNote(target.topMidi, { duration: 1.2, gain: 0.22, delay: 0.8 });
    }
  };

  const handleGuess = (intervalId) => {
    if (answered || !round) return;
    const correct = intervalId === round.interval.id;
    setAnswered(true);
    setLastCorrect(correct);
    setProgress((prev) => {
      const stats = { ...prev.intervalStats };
      const is = stats[round.interval.id] || {
        asc: { c: 0, t: 0 },
        desc: { c: 0, t: 0 },
        harmonic: { c: 0, t: 0 },
      };
      const dk =
        round.dir === "harmonic"
          ? "harmonic"
          : round.dir === "desc"
            ? "desc"
            : "asc";
      stats[round.interval.id] = {
        ...is,
        [dk]: { c: is[dk].c + (correct ? 1 : 0), t: is[dk].t + 1 },
      };
      const sc = prev.sessionCorrect + (correct ? 1 : 0);
      const st = prev.sessionTotal + 1;
      let unlocked = [...prev.unlockedIntervals];
      if (correct && sc >= 15 && sc / st >= 0.8) {
        const nextId = INTERVAL_UNLOCK_ORDER.find(
          (id) => !unlocked.includes(id),
        );
        if (nextId) unlocked = [...unlocked, nextId];
      }
      return {
        ...prev,
        intervalStats: stats,
        sessionCorrect: sc,
        sessionTotal: st,
        unlockedIntervals: unlocked,
      };
    });
    setTimeout(() => playRound(round), 400);
  };

  const handleReset = () => {
    setProgress({ ...INT_DEFAULT_PROGRESS });
    generateRound();
  };
  const handleUnlock = (id) =>
    setProgress((prev) => ({
      ...prev,
      unlockedIntervals: [...new Set([...prev.unlockedIntervals, id])],
    }));
  const accuracy =
    progress.sessionTotal > 0
      ? Math.round((progress.sessionCorrect / progress.sessionTotal) * 100)
      : null;
  const dirLabel = {
    asc: "↑ Ascending",
    desc: "↓ Descending",
    harmonic: "Harmonic",
    both: "Both directions",
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-amber-500/20 bg-amber-950/30 p-2.5 space-y-2">
        <div className="text-[9px] uppercase tracking-[0.22em] text-amber-400/55 mb-1">
          Settings
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select
            label="Direction"
            value={direction}
            onChange={setDirection}
            options={[
              { value: "both", label: "Both" },
              { value: "asc", label: "↑ Ascending" },
              { value: "desc", label: "↓ Descending" },
              { value: "harmonic", label: "Harmonic" },
            ]}
          />
          <div className="flex flex-col gap-1">
            <span className="text-[9px] uppercase tracking-[0.18em] text-amber-200/45">
              Active
            </span>
            <div className="text-xs text-amber-100 py-1.5">
              {activeIntervals.length} of {INTERVALS.length} intervals
            </div>
          </div>
        </div>
        <Checkbox
          label="Show mnemonics"
          checked={showMnemonics}
          onChange={setShowMnemonics}
        />
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setShowProgress((p) => !p)}
            className="text-[10px] text-amber-400/60 hover:text-amber-300 transition-colors"
          >
            {showProgress ? "Hide stats ▴" : "Per-interval stats ▾"}
          </button>
          <ConfirmButton
            label="Restart training"
            confirmLabel="Yes, reset"
            onConfirm={handleReset}
            className="ml-auto"
          />
        </div>
        {showProgress && (
          <div className="space-y-1 mt-1">
            {INTERVALS.map((iv) => {
              const s = progress.intervalStats[iv.id];
              const asc = s?.asc,
                desc = s?.desc;
              const unlocked = progress.unlockedIntervals.includes(iv.id);
              return (
                <div
                  key={iv.id}
                  className={`flex items-center gap-2 py-1 px-2 rounded-lg ${unlocked ? "bg-amber-950/40" : "opacity-40"}`}
                >
                  <span className="text-[10px] font-semibold text-amber-300 w-7">
                    {iv.short}
                  </span>
                  <span className="text-[10px] text-amber-200/50 flex-1">
                    {iv.label}
                  </span>
                  <span className="text-[9px] text-amber-200/35">
                    ↑
                    {asc
                      ? `${Math.round((asc.c / Math.max(asc.t, 1)) * 100)}%`
                      : "—"}{" "}
                    ↓
                    {desc
                      ? `${Math.round((desc.c / Math.max(desc.t, 1)) * 100)}%`
                      : "—"}
                  </span>
                  {!unlocked && (
                    <button
                      onClick={() => handleUnlock(iv.id)}
                      className="text-[9px] text-amber-500/60 hover:text-amber-400 transition-colors"
                    >
                      unlock
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {accuracy !== null && (
        <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#1a1410] border border-amber-900/30">
          <span className="text-[10px] text-amber-200/40">Session</span>
          <span className="text-sm font-semibold text-amber-300">
            {accuracy}%{" "}
            <span className="text-[10px] text-amber-200/30 font-normal">
              ({progress.sessionCorrect}/{progress.sessionTotal})
            </span>
          </span>
        </div>
      )}

      {round && (
        <div className="rounded-2xl border border-amber-900/30 bg-gradient-to-b from-[#1c140f] to-[#160f0b] p-4 text-center">
          <div className="text-[9px] uppercase tracking-[0.25em] text-amber-400/45 mb-1">
            {dirLabel[round.dir]} interval — what is it?
          </div>
          <div className="flex justify-center gap-3 mb-4">
            <button
              onClick={() => playRound(round)}
              className="py-3 px-6 rounded-xl bg-amber-500 text-[#1a1208] font-semibold text-sm hover:bg-amber-400 active:scale-[0.98] transition-all shadow-[0_3px_10px_rgba(245,158,11,0.25)]"
            >
              ▸ Play interval
            </button>
            {answered && (
              <button
                onClick={() => playRound(round)}
                className="px-4 py-3 rounded-xl border border-amber-500/40 text-amber-300 text-sm hover:bg-amber-500/10"
              >
                ↺
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {activeIntervals.map((iv) => {
              const isCorrect = answered && iv.id === round.interval.id;
              const isWrong = answered && iv.id !== round.interval.id;
              return (
                <button
                  key={iv.id}
                  onClick={() => handleGuess(iv.id)}
                  disabled={answered}
                  className={`py-2 px-1 rounded-xl text-xs font-medium transition-all active:scale-95 ${
                    isCorrect
                      ? "bg-green-600 text-white shadow-[0_0_12px_rgba(34,197,94,0.4)]"
                      : isWrong
                        ? "bg-red-900/30 text-red-300/60 border border-red-900/30"
                        : "bg-[#1a1410] border border-amber-900/40 text-amber-100 hover:border-amber-500/50 hover:bg-amber-900/20 disabled:cursor-default"
                  }`}
                >
                  <div className="font-bold">{iv.short}</div>
                  <div className="text-[9px] opacity-70">{iv.label}</div>
                </button>
              );
            })}
          </div>
          {answered && (
            <div style={{ animation: "fadeIn 0.25s ease-out" }}>
              <div
                className={`text-sm font-semibold mb-1 ${lastCorrect ? "text-green-400" : "text-red-400"}`}
              >
                {lastCorrect
                  ? "✓ Correct!"
                  : "✗ That was a " + round.interval.label}
              </div>
              {showMnemonics && (
                <div className="text-[10px] text-amber-200/40 mb-3 italic">
                  "{round.interval.mnemonic}"
                </div>
              )}
              <button
                onClick={generateRound}
                className="w-full py-2.5 rounded-xl bg-amber-600/90 text-[#1a1208] font-medium text-xs hover:bg-amber-500 active:scale-[0.98] transition-all"
              >
                Next interval →
              </button>
            </div>
          )}
        </div>
      )}
      <div className="text-[10px] text-amber-200/25 text-center leading-relaxed px-2">
        Ascending and descending are distinct skills. New intervals unlock at
        ≥80% over 15 trials.
      </div>
    </div>
  );
}