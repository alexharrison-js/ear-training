// src/EarTrainer/ui/AudioSettingsPanel.jsx
import React from "react";
import { INSTRUMENTS } from "../constants";
import { Checkbox } from "./Primitives";

export function AudioSettingsPanel({ audioSettings, updateAudio }) {
  const {
    enabledInstruments,
    randomizeInstruments,
    masterVolume = 1.0,
  } = audioSettings;
  const toggle = (id) => {
    if (randomizeInstruments) return;
    const next = enabledInstruments.includes(id)
      ? enabledInstruments.filter((i) => i !== id)
      : [...enabledInstruments, id];
    if (next.length === 0) return;
    updateAudio({ enabledInstruments: next });
  };
  const pct = ((masterVolume - 0.5) / 2.5) * 100;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 4,
          }}
        >
          <span
            style={{
              fontSize: 9,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              fontWeight: 700,
              color: "var(--text-secondary)",
            }}
          >
            Volume
          </span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            {Math.round(masterVolume * 100)}%
          </span>
        </div>
        <input
          type="range"
          min="0.5"
          max="3.0"
          step="0.1"
          value={masterVolume}
          onChange={(e) =>
            updateAudio({ masterVolume: Number(e.target.value) })
          }
          className="w-full cursor-pointer appearance-none"
          style={{
            height: 6,
            borderRadius: 3,
            border: "1.5px solid var(--ink)",
            background: `linear-gradient(to right, var(--lime-electric) ${pct}%, var(--muted-light) ${pct}%)`,
          }}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 9,
            color: "var(--text-muted)",
            marginTop: 2,
          }}
        >
          <span>50%</span>
          <span>normal</span>
          <span>300%</span>
        </div>
      </div>
      <Checkbox
        label="Randomize from all instruments"
        sub="Each note picks a random instrument"
        checked={randomizeInstruments}
        onChange={(v) => updateAudio({ randomizeInstruments: v })}
      />
      {!randomizeInstruments && (
        <div className="pl-1">
          <div className="text-[9px] uppercase tracking-[0.16em] text-amber-200/30 mb-1.5">
            Active instruments
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0">
            {INSTRUMENTS.map((inst) => (
              <Checkbox
                key={inst.id}
                label={inst.label}
                checked={enabledInstruments.includes(inst.id)}
                onChange={() => toggle(inst.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}