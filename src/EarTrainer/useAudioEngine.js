// src/EarTrainer/useAudioEngine.js
import { useState, useRef, useCallback, useEffect } from "react";
import { AUDIO_DEFAULTS, INSTRUMENTS } from "./constants";
import { LS_AUDIO, lsGet, lsSet } from "./storage";
import { midiToSampleName, freqFromMidi, randItem, BASE } from "./theory";

export function useAudioEngine() {
  const ctxRef = useRef(null);
  const bufferCache = useRef({});
  const noiseBufferCache = useRef(null);
  const sustainVoices = useRef([]);
  const activeVoices = useRef([]);
  const interferenceVoices = useRef([]);

  const [audioSettings, setAudioSettings] = useState(() =>
    lsGet(LS_AUDIO, AUDIO_DEFAULTS),
  );
  useEffect(() => lsSet(LS_AUDIO, audioSettings), [audioSettings]);

  const updateAudio = useCallback(
    (patch) => setAudioSettings((p) => ({ ...p, ...patch })),
    [],
  );

  const enabledInstruments = audioSettings.enabledInstruments?.length
    ? audioSettings.enabledInstruments
    : ["acoustic_grand_piano"];
  const randomizeInstruments = audioSettings.randomizeInstruments;
  const masterVolume = audioSettings.masterVolume ?? 1.0;

  const pickInstrument = useCallback(() => {
    if (randomizeInstruments) return randItem(INSTRUMENTS).id;
    if (enabledInstruments.length === 1) return enabledInstruments[0];
    return randItem(enabledInstruments);
  }, [randomizeInstruments, enabledInstruments]);

  const getCtx = useCallback(async () => {
    if (ctxRef.current?.state === "closed") ctxRef.current = null;
    if (!ctxRef.current)
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended" || ctx.state === "interrupted") {
      try {
        await ctx.resume();
      } catch (e) {
        try {
          await ctx.close();
        } catch {}
        ctxRef.current = new (
          window.AudioContext || window.webkitAudioContext
        )();
        await ctx.resume();
      }
    }
    return ctxRef.current;
  }, []);

  useEffect(() => {
    const resume = async () => {
      if (ctxRef.current && ctxRef.current.state !== "running")
        try {
          await ctxRef.current.resume();
        } catch {}
    };
    const onVis = () => {
      if (document.visibilityState === "visible") resume();
    };
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("touchstart", resume, { passive: true });
    document.addEventListener("click", resume);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("touchstart", resume);
      document.removeEventListener("click", resume);
    };
  }, []);

  const getBuffer = useCallback(async (ctx, inst, targetMidi) => {
    const key = `${inst}_${targetMidi}`;
    if (bufferCache.current[key])
      return { buffer: bufferCache.current[key], detune: 0 };
    const offsets = [0, -1, 1, -2, 2];
    for (const off of offsets) {
      const midi = targetMidi + off;
      const ck = `${inst}_${midi}`;
      if (off !== 0 && bufferCache.current[ck])
        return { buffer: bufferCache.current[ck], detune: -off * 100 };
      if (off === 0) {
        const url = `${BASE}/samples/${inst}-mp3/${midiToSampleName(midi)}.mp3`;
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const buf = await ctx.decodeAudioData(await res.arrayBuffer());
          bufferCache.current[ck] = buf;
          return { buffer: buf, detune: 0 };
        } catch {
          continue;
        }
      }
    }
    return null;
  }, []);

  const playSynth = useCallback(
    (ctx, midi, { duration = 1.4, delay = 0, gain = 0.22 } = {}) => {
      const startAt = ctx.currentTime + delay;
      const freq = freqFromMidi(midi);
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      [
        { ratio: 1, type: "sine", level: 1 },
        { ratio: 1, type: "triangle", level: 0.35, detune: 4 },
        { ratio: 2, type: "sine", level: 0.12 },
        { ratio: 3, type: "sine", level: 0.05 },
      ].forEach((p) => {
        const osc = ctx.createOscillator();
        osc.type = p.type;
        osc.frequency.value = freq * p.ratio;
        if (p.detune) osc.detune.value = p.detune;
        const g = ctx.createGain();
        g.gain.value = p.level;
        osc.connect(g);
        g.connect(master);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.1);
      });
      master.gain.setValueAtTime(0, startAt);
      master.gain.linearRampToValueAtTime(gain, startAt + 0.015);
      master.gain.exponentialRampToValueAtTime(gain * 0.55, startAt + 0.25);
      master.gain.setValueAtTime(
        gain * 0.55,
        startAt + Math.max(0.25, duration - 0.35),
      );
      master.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    },
    [],
  );

  const playNote = useCallback(
    async (
      midi,
      { duration = 1.4, delay = 0, gain = 0.22, inst = null } = {},
    ) => {
      const ctx = await getCtx();
      const instId = inst || pickInstrument();
      const result = await getBuffer(ctx, instId, midi);
      const amplifiedGain = Math.min(gain * masterVolume, 2.0);

      const startAt = ctx.currentTime + delay;

      if (!result) {
        playSynth(ctx, midi, { duration, delay, gain: amplifiedGain });
        return;
      }

      const { buffer, detune } = result;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (detune) source.detune.value = detune;

      const master = ctx.createGain();
      master.gain.value = 0;
      source.connect(master);
      master.connect(ctx.destination);

      master.gain.setValueAtTime(0, startAt);
      master.gain.linearRampToValueAtTime(amplifiedGain, startAt + 0.02);
      master.gain.setValueAtTime(
        amplifiedGain,
        startAt + Math.max(0.02, duration - 0.3),
      );
      master.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

      const voice = {
        source,
        gainNode: master,
        startAt,
        endAt: startAt + duration,
      };
      activeVoices.current.push(voice);
      source.onended = () => {
        activeVoices.current = activeVoices.current.filter((v) => v !== voice);
      };

      source.start(startAt);
      source.stop(startAt + duration + 0.1);
    },
    [getCtx, getBuffer, pickInstrument, playSynth, masterVolume],
  );

  const playChord = useCallback(
    (midiNotes, { stagger = 0, ...opts } = {}) => {
      let t = 0;
      midiNotes.forEach((midi) => {
        playNote(midi, { ...opts, delay: t });
        t += stagger;
      });
    },
    [playNote],
  );

  const stopSustain = useCallback(
    async (fadeSeconds = 0.25) => {
      if (!ctxRef.current) return;
      const ctx = await getCtx();
      const now = ctx.currentTime;
      sustainVoices.current.forEach(({ source, gainNode }) => {
        try {
          gainNode.gain.cancelScheduledValues(now);
          gainNode.gain.setValueAtTime(gainNode.gain.value, now);
          gainNode.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
          source.stop(now + fadeSeconds + 0.05);
        } catch {}
      });
      sustainVoices.current = [];
    },
    [getCtx],
  );

  const stopAll = useCallback(
    async (fadeSeconds = 0.08) => {
      if (!ctxRef.current) return;
      const ctx = await getCtx();
      const now = ctx.currentTime;
      activeVoices.current.forEach(({ source, gainNode }) => {
        try {
          gainNode.gain.cancelScheduledValues(now);
          gainNode.gain.setValueAtTime(gainNode.gain.value, now);
          gainNode.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
          source.stop(now + fadeSeconds + 0.05);
        } catch {}
      });
      activeVoices.current = [];
    },
    [getCtx],
  );

  const sustainChord = useCallback(
    async (midiNotes, { gain = 0.18, stagger = 0 } = {}) => {
      const ctx = await getCtx();
      await stopSustain(0.05);
      let t = 0;
      for (const midi of midiNotes) {
        const instId = pickInstrument();
        const result = await getBuffer(ctx, instId, midi);
        const startAt = ctx.currentTime + t;
        const master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        if (result) {
          const src = ctx.createBufferSource();
          src.buffer = result.buffer;
          if (result.detune) src.detune.value = result.detune;
          src.loop = false;
          src.connect(master);
          src.start(startAt);
          master.gain.setValueAtTime(0, startAt);
          master.gain.linearRampToValueAtTime(gain, startAt + 0.02);
          sustainVoices.current.push({ source: src, gainNode: master });
        } else {
          playSynth(ctx, midi, { duration: 6, delay: t, gain });
        }
        t += stagger;
      }
    },
    [getCtx, getBuffer, pickInstrument, stopSustain, playSynth],
  );

  const getNoiseBuffer = useCallback(async (ctx) => {
    if (noiseBufferCache.current) return noiseBufferCache.current;
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBufferCache.current = buf;
    return buf;
  }, []);

  const playWhiteNoise = useCallback(
    async ({ duration = 1.2, volume = 0.5 } = {}) => {
      const ctx = await getCtx();
      const buf = await getNoiseBuffer(ctx);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 6000;

      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);

      const now = ctx.currentTime;
      const fadeIn = 0.08;
      const fadeOut = 0.15;
      const clampedVol = Math.max(0, Math.min(1, volume)) * 0.6;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(clampedVol, now + fadeIn);
      g.gain.setValueAtTime(
        clampedVol,
        now + Math.max(fadeIn, duration - fadeOut),
      );
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      const voice = { source: src, gainNode: g };
      interferenceVoices.current.push(voice);
      src.onended = () => {
        interferenceVoices.current = interferenceVoices.current.filter(
          (v) => v !== voice,
        );
      };

      src.start(now);
      src.stop(now + duration + 0.05);
    },
    [getCtx, getNoiseBuffer],
  );

  const playShepherdTone = useCallback(
    async ({ duration = 1.2, volume = 0.5 } = {}) => {
      const ctx = await getCtx();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      const now = ctx.currentTime;
      const fadeIn = 0.08;
      const fadeOut = 0.15;
      const clampedVol = Math.max(0, Math.min(1, volume)) * 0.35;
      master.gain.setValueAtTime(0, now);
      master.gain.linearRampToValueAtTime(clampedVol, now + fadeIn);
      master.gain.setValueAtTime(
        clampedVol,
        now + Math.max(fadeIn, duration - fadeOut),
      );
      master.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      const baseFreq = 130.81;
      const numLayers = 6;
      const startFreq = baseFreq;
      const endFreq = baseFreq * 2;
      const oscillators = [];

      for (let i = 0; i < numLayers; i++) {
        const oct = Math.pow(2, i);
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(startFreq * oct, now);
        osc.frequency.exponentialRampToValueAtTime(
          endFreq * oct,
          now + duration,
        );

        const g = ctx.createGain();
        g.gain.value = 0;

        const phase = i / numLayers;
        const steps = 24;
        for (let s = 0; s <= steps; s++) {
          const t = (s / steps) * duration;
          const local = (t / duration + phase) % 1;
          const env = Math.sin(local * Math.PI);
          g.gain.setValueAtTime(Math.max(0.0001, env * 0.6), now + t);
        }

        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + duration + 0.05);
        oscillators.push({ osc, g });
      }

      const voice = { oscillators, gainNode: master };
      interferenceVoices.current.push(voice);
      const cleanupId = setTimeout(() => {
        interferenceVoices.current = interferenceVoices.current.filter(
          (v) => v !== voice,
        );
      }, (duration + 0.2) * 1000);
      voice.cleanupId = cleanupId;
    },
    [getCtx],
  );

  const stopInterference = useCallback(async () => {
    if (!ctxRef.current) return;
    const ctx = await getCtx();
    const now = ctx.currentTime;
    interferenceVoices.current.forEach((v) => {
      try {
        if (v.gainNode) {
          v.gainNode.gain.cancelScheduledValues(now);
          v.gainNode.gain.setValueAtTime(v.gainNode.gain.value, now);
          v.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        }
        if (v.source) {
          v.source.stop(now + 0.1);
        }
        if (v.oscillators) {
          v.oscillators.forEach(({ osc }) => {
            try {
              osc.stop(now + 0.1);
            } catch {}
          });
        }
        if (v.cleanupId) clearTimeout(v.cleanupId);
      } catch {}
    });
    interferenceVoices.current = [];
  }, [getCtx]);

  const playInterference = useCallback(
    async ({ type = "wn", duration = 1.2, volume = 0.5 } = {}) => {
      if (type === "st") {
        return playShepherdTone({ duration, volume });
      }
      return playWhiteNoise({ duration, volume });
    },
    [playWhiteNoise, playShepherdTone],
  );

  return {
    playNote,
    playChord,
    sustainChord,
    stopSustain,
    stopAll,
    audioSettings,
    updateAudio,
    playInterference,
    stopInterference,
  };
}