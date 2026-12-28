// src/App.jsx
import React, { useState, useEffect } from "react";
import { useAudioEngine } from "./EarTrainer/useAudioEngine";
import { LS_TAB, lsGet, lsSet } from "./EarTrainer/storage";
import { ChordToneTab } from "./EarTrainer/tabs/ChordToneTab";
import { AbsolutePitchTab } from "./EarTrainer/tabs/AbsolutePitchTab";
import { IntervalsTab } from "./EarTrainer/tabs/IntervalsTab";

export default function App() {
  const audio = useAudioEngine();
  const [tab, setTab] = useState(() => lsGet(LS_TAB, "ap"));
  const [theme, setTheme] = useState(() => lsGet("ear_trainer_theme", "light"));

  useEffect(() => lsSet(LS_TAB, tab), [tab]);
  useEffect(() => lsSet("ear_trainer_theme", theme), [theme]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  const tabs = [
    { id: "chord", label: "Chord Tones" },
    { id: "ap", label: "Abs. Pitch" },
    { id: "intervals", label: "Intervals" },
  ];

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center px-3 pt-3 pb-8"
      data-theme={theme}
      style={{
        fontFamily: "'Nunito','Iowan Old Style',Georgia,sans-serif",
        background: "var(--bg)",
        color: "var(--text-primary)",
      }}
    >
      <div className="w-full max-w-sm">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              gap: 6,
              padding: 4,
              background: "var(--tab-bg)",
              border: "2px solid var(--ink)",
              borderRadius: 999,
              boxShadow: "3px 3px 0 var(--ink)",
            }}
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  flex: 1,
                  padding: "7px 4px",
                  borderRadius: 999,
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: "0.03em",
                  cursor: "pointer",
                  transition: "all 0.12s",
                  border:
                    tab === t.id
                      ? "2px solid var(--ink)"
                      : "2px solid transparent",
                  background:
                    tab === t.id ? "var(--tab-active-bg)" : "transparent",
                  color:
                    tab === t.id ? "var(--ink)" : "var(--tab-inactive-text)",
                  boxShadow: tab === t.id ? "2px 2px 0 var(--ink)" : "none",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            onClick={toggleTheme}
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            style={{
              flexShrink: 0,
              width: 36,
              height: 36,
              borderRadius: 999,
              background: "var(--surface)",
              border: "2px solid var(--ink)",
              boxShadow: "2px 2px 0 var(--ink)",
              cursor: "pointer",
              fontSize: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "transform 0.15s",
            }}
            onMouseDown={(e) =>
              (e.currentTarget.style.transform = "translate(1px,1px)")
            }
            onMouseUp={(e) => (e.currentTarget.style.transform = "")}
          >
            {theme === "light" ? "🌙" : "☀️"}
          </button>
        </div>

        {tab === "chord" && <ChordToneTab audio={audio} />}
        {tab === "ap" && <AbsolutePitchTab audio={audio} />}
        {tab === "intervals" && <IntervalsTab audio={audio} />}
      </div>

      <style>{`
        @keyframes fadeIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}

        * { box-sizing: border-box; }
        button { font-family: inherit; }
        select { font-family: inherit; }
        option { background: var(--white); color: var(--ink); }

        .bg-\\[\\#120d0a\\],.bg-\\[\\#1a1410\\],.bg-\\[\\#160f0b\\],.bg-\\[\\#1c140f\\]
          { background: var(--surface) !important; }
        .from-\\[\\#1c140f\\] { --tw-gradient-from: var(--card-bg) !important; }
        .to-\\[\\#160f0b\\]   { --tw-gradient-to:   var(--card-bg) !important; }
        .bg-gradient-to-b    { background: var(--card-bg) !important; }

        .rounded-2xl,.rounded-xl {
          background: var(--card-bg);
          border: 2px solid var(--ink) !important;
          box-shadow: var(--shadow-card) !important;
        }
        .border-amber-500\\/20 {
          background: var(--card-alt-bg) !important;
          border-color: var(--ink) !important;
        }
        .overflow-hidden.rounded-xl {
          background: var(--card-bg) !important;
        }

        .text-amber-50,.text-amber-100,
        .text-amber-200\\/60,.text-amber-200\\/80
                              { color: var(--text-primary)   !important; }
        .text-amber-200\\/40,.text-amber-200\\/45,.text-amber-200\\/50
                              { color: var(--text-secondary)  !important; }
        .text-amber-200\\/25,.text-amber-200\\/30,.text-amber-200\\/35,.text-amber-200\\/20
                              { color: var(--text-muted)      !important; }
        .text-amber-300       { color: var(--text-primary)    !important; font-weight: 700; }
        .text-amber-300\\/50,.text-amber-300\\/60
                              { color: var(--text-secondary)  !important; }
        .text-amber-400,.text-amber-400\\/45,.text-amber-400\\/50,
        .text-amber-400\\/55,.text-amber-400\\/60
                              { color: var(--text-secondary)  !important; font-weight:700; text-transform:uppercase; }
        .text-amber-500\\/40,.text-amber-500\\/50,.text-amber-500\\/60,.text-amber-500\\/70
                              { color: var(--text-muted)      !important; }
        .text-green-400       { color: var(--ink)             !important; }
        .text-red-400         { color: var(--ink)             !important; }
        .text-red-300,.text-red-300\\/60
                              { color: var(--ink)             !important; }
        .text-\\[\\#1a1208\\] { color: var(--ink)             !important; }
        .text-amber-100       { color: var(--text-primary)    !important; }

        .border-amber-900\\/30,.border-amber-900\\/40,.border-amber-900\\/20,
        .border-amber-800\\/30,.border-amber-500\\/40
                              { border-color: var(--ink) !important; }
        .border-amber-700\\/60,.border-red-800\\/40,.border-red-900\\/30
                              { border-color: var(--ink) !important; }
        .border-red-900\\/30  { border-color: var(--ink) !important; }

        .bg-amber-500         { background: var(--lime-electric) !important; color: var(--ink) !important;
                                border: 2px solid var(--ink) !important; box-shadow: var(--shadow-btn) !important; }
        .bg-amber-400         { background: var(--cta-hover) !important; }
        .hover\\:bg-amber-400:hover { background: var(--cta-hover) !important; }
        .hover\\:bg-amber-500:hover { background: var(--lime-electric) !important; color: var(--ink) !important; }

        .bg-amber-600\\/90,.bg-amber-600
                              { background: var(--pink-hot) !important; color: var(--ink) !important;
                                border: 2px solid var(--ink) !important; box-shadow: var(--shadow-btn) !important; }
        .hover\\:bg-amber-500:hover { background: var(--lime-electric) !important; }

        .bg-amber-900\\/20,.bg-amber-900\\/40,.bg-amber-900\\/50,
        .bg-amber-950\\/30,.bg-amber-950\\/40,.bg-\\[\\#1a1410\\]
                              { background: var(--surface-raised) !important; }
        .bg-amber-500\\/10    { background: rgba(244,169,213,0.15) !important; }

        .bg-green-600         { background: var(--lime-electric) !important;
                                color: var(--ink) !important;
                                border-color: var(--ink) !important; }
        .bg-green-500,.hover\\:bg-green-500:hover
                              { background: var(--lime-electric) !important; color: var(--ink) !important; }
        .shadow-\\[0_0_12px_rgba\\(34\\,197\\,94\\,0\\.4\\)\\],
        .shadow-\\[0_0_14px_rgba\\(178\\,244\\,123\\,0\\.4\\)\\],
        .shadow-\\[0_0_10px_rgba\\(34\\,197\\,94\\,0\\.4\\)\\]
                              { box-shadow: 0 0 0 3px var(--lime-electric), var(--shadow-btn) !important; }

        .bg-red-900\\/40,.bg-red-900\\/30,.bg-red-900\\/50
                              { background: var(--pink-hot) !important; }
        .hover\\:bg-red-900\\/60:hover
                              { background: var(--pink-hot) !important; }

        .hover\\:bg-amber-900\\/20:hover
                              { background: var(--surface-raised) !important; }
        .hover\\:bg-amber-500\\/10:hover
                              { background: rgba(163,225,244,0.3) !important; }
        .hover\\:border-amber-500\\/50:hover
                              { border-color: var(--ink) !important; }
        .hover\\:text-amber-200\\/80:hover,.hover\\:text-amber-200\\/60:hover,
        .hover\\:text-amber-300:hover,.hover\\:text-amber-400:hover
                              { color: var(--grape) !important; }
        .hover\\:text-amber-200\\/50:hover,.hover\\:text-amber-200\\/55:hover
                              { color: var(--text-secondary) !important; }

        .bg-amber-400         { background: var(--streak-active)   !important; border-radius: 99px; }
        .bg-amber-900\\/50    { background: var(--streak-inactive)  !important; border-radius: 99px; }

        .bg-amber-500\\/60    { background: var(--progress-current) !important; }
        .bg-amber-900\\/40    { background: var(--progress-future)  !important;
                                border: 1.5px solid var(--muted-light) !important; }

        .text-amber-500\\/60  { color: var(--grape) !important; font-weight: 800; }

        .divide-amber-900\\/30>*+* { border-color: var(--muted-light) !important; }
        .border-t.border-amber-900\\/30,.border-b.border-amber-900\\/30
                              { border-color: var(--muted-light) !important; }

        .shadow-\\[0_3px_10px_rgba\\(245\\,158\\,11\\,0\\.25\\)\\],
        .shadow-\\[0_4px_14px_rgba\\(245\\,158\\,11\\,0\\.25\\)\\],
        .shadow-\\[0_4px_16px_rgba\\(250\\,242\\,112\\,0\\.3\\)\\]
                              { box-shadow: var(--shadow-cta) !important; }
        .shadow-\\[inset_0_1px_0_rgba\\(255\\,255\\,255\\,0\\.03\\)\\]
                              { box-shadow: none !important; }

        .active\\:scale-\\[0\\.98\\]:active { transform: scale(0.98) translate(1px,1px); }
        .active\\:scale-95:active          { transform: scale(0.95) translate(1px,1px); }
        .active\\:scale-90:active          { transform: scale(0.90); }

        .bg-gradient-to-b     { background: var(--card-bg) !important; }
      `}</style>
    </div>
  );
}