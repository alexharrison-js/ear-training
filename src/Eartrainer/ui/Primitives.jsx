// src/EarTrainer/ui/Primitives.jsx
import React, { useState } from "react";

export function Select({ label, value, onChange, options }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {label && (
        <span
          style={{
            color: "var(--text-secondary)",
            fontSize: 9,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            fontWeight: 700,
          }}
        >
          {label}
        </span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          background: "var(--select-bg)",
          border: "2px solid var(--select-border)",
          color: "var(--select-text)",
          borderRadius: "var(--border-radius-sm)",
          padding: "5px 10px",
          fontSize: 12,
          cursor: "pointer",
          appearance: "none",
          outline: "none",
          fontWeight: 600,
          boxShadow: "2px 2px 0 var(--ink)",
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Toggle({ label, sub, checked, onChange }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 12px",
      }}
    >
      <div>
        {label && (
          <div
            style={{
              color: "var(--text-primary)",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {label}
          </div>
        )}
        {sub && (
          <div
            style={{ color: "var(--text-muted)", fontSize: 10, marginTop: 1 }}
          >
            {sub}
          </div>
        )}
      </div>
      <button
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        style={{
          position: "relative",
          flexShrink: 0,
          marginLeft: 12,
          width: 40,
          height: 22,
          borderRadius: 11,
          border: "2px solid var(--ink)",
          cursor: "pointer",
          background: checked ? "var(--toggle-on)" : "var(--toggle-off)",
          boxShadow: "2px 2px 0 var(--ink)",
          transition: "background 0.15s",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: checked ? 20 : 2,
            width: 14,
            height: 14,
            borderRadius: "50%",
            background: "var(--white)",
            border: "1.5px solid var(--ink)",
            transition: "left 0.15s",
          }}
        />
      </button>
    </div>
  );
}

export function Checkbox({ label, sub, checked, onChange }) {
  return (
    <label
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 8,
        cursor: "pointer",
        userSelect: "none",
        padding: "3px 0",
      }}
      onClick={() => onChange(!checked)}
    >
      <span
        style={{
          position: "relative",
          flexShrink: 0,
          width: 16,
          height: 16,
          marginTop: 1,
          borderRadius: 4,
          border: "2px solid var(--ink)",
          background: checked ? "var(--lime-electric)" : "var(--white)",
          boxShadow: "1.5px 1.5px 0 var(--ink)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "background 0.1s",
        }}
      >
        {checked && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <polyline
              points="1.5,5 4,7.5 8.5,2"
              stroke="var(--ink)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      <div>
        <span
          style={{
            color: "var(--text-primary)",
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          {label}
        </span>
        {sub && (
          <div
            style={{ color: "var(--text-muted)", fontSize: 10, marginTop: 1 }}
          >
            {sub}
          </div>
        )}
      </div>
    </label>
  );
}

export function ConfirmButton({
  label,
  confirmLabel = "Are you sure?",
  onConfirm,
  className = "",
}) {
  const [asking, setAsking] = useState(false);
  if (asking)
    return (
      <div style={{ display: "flex", gap: 4 }}>
        <button
          onClick={() => {
            onConfirm();
            setAsking(false);
          }}
          style={{
            flex: 1,
            padding: "4px 10px",
            borderRadius: 8,
            fontSize: 10,
            fontWeight: 700,
            background: "var(--wrong)",
            color: "var(--ink)",
            border: "2px solid var(--ink)",
            boxShadow: "2px 2px 0 var(--ink)",
            cursor: "pointer",
          }}
        >
          {confirmLabel}
        </button>
        <button
          onClick={() => setAsking(false)}
          style={{
            padding: "4px 10px",
            borderRadius: 8,
            fontSize: 10,
            fontWeight: 600,
            background: "var(--white)",
            color: "var(--text-secondary)",
            border: "2px solid var(--ink)",
            boxShadow: "2px 2px 0 var(--ink)",
            cursor: "pointer",
          }}
        >
          Cancel
        </button>
      </div>
    );
  return (
    <button
      onClick={() => setAsking(true)}
      style={{
        fontSize: 10,
        fontWeight: 600,
        color: "var(--text-muted)",
        background: "none",
        border: "none",
        cursor: "pointer",
        textDecoration: "underline",
      }}
      className={className}
    >
      {label}
    </button>
  );
}