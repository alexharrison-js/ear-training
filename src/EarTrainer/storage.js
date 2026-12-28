// src/EarTrainer/storage.js

export function lsGet(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

export function lsSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export const LS_AP = "ear_trainer_ap_v1";
export const LS_AP_SETS = "ear_trainer_ap_settings_v1";
export const LS_AP_DISC = "ear_trainer_ap_disc_v1";
export const LS_INT = "ear_trainer_intervals_v1";
export const LS_CHORD = "ear_trainer_chord_v1";
export const LS_TAB = "ear_trainer_tab_v1";
export const LS_AUDIO = "ear_trainer_audio_v1";