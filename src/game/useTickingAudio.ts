import { useEffect, useRef } from "react";

/**
 * Gera, via Web Audio API, um ambiente sonoro persistente:
 *  - tic-tac de relógio (cuja velocidade depende de `tempo`)
 *  - vento sussurrado (ruído rosa filtrado)
 *  - grilos discretos
 *
 * Sem assets externos. Iniciado após primeiro clique do usuário.
 */
export function useAmbientAudio(enabled: boolean, tempo: number) {
  const ctxRef = useRef<AudioContext | null>(null);
  const tickTimerRef = useRef<number | null>(null);
  const tempoRef = useRef(tempo);

  useEffect(() => {
    tempoRef.current = tempo;
  }, [tempo]);

  useEffect(() => {
    if (!enabled) return;
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const ctx: AudioContext = new AC();
    ctxRef.current = ctx;

    // === Vento (ruído filtrado) ===
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "lowpass";
    windFilter.frequency.value = 350;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.045;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();

    // LFO no vento para "respirar"
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.15;
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(windGain.gain);
    lfo.start();

    // === Tic-tac ===
    const playTick = (high: boolean) => {
      const c = ctxRef.current;
      if (!c) return;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "square";
      osc.frequency.value = high ? 1800 : 1200;
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.05);
      osc.connect(g).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.06);
    };

    let tickHigh = false;
    const scheduleTick = () => {
      playTick(tickHigh);
      tickHigh = !tickHigh;
      const interval = 1000 / tempoRef.current; // tempo = ticks/segundo
      tickTimerRef.current = window.setTimeout(scheduleTick, interval);
    };
    scheduleTick();

    // === Grilos esporádicos ===
    const cricket = () => {
      const c = ctxRef.current;
      if (!c) return;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.value = 4200 + Math.random() * 400;
      g.gain.setValueAtTime(0, c.currentTime);
      g.gain.linearRampToValueAtTime(0.03, c.currentTime + 0.02);
      g.gain.linearRampToValueAtTime(0, c.currentTime + 0.08);
      osc.connect(g).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.1);
    };
    const cricketTimer = window.setInterval(() => {
      if (Math.random() < 0.6) {
        cricket();
        setTimeout(cricket, 120);
        setTimeout(cricket, 240);
      }
    }, 1800);

    return () => {
      if (tickTimerRef.current) window.clearTimeout(tickTimerRef.current);
      window.clearInterval(cricketTimer);
      noise.stop();
      lfo.stop();
      ctx.close();
      ctxRef.current = null;
    };
  }, [enabled]);

  // Toca um som curto de feedback (acerto/erro)
  const playFeedback = (kind: "right" | "wrong") => {
    const c = ctxRef.current;
    if (!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    if (kind === "right") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(990, c.currentTime + 0.18);
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.2, c.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.4);
      osc.connect(g).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.42);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, c.currentTime + 0.3);
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.22, c.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5);
      osc.connect(g).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.52);
    }
  };

  return { playFeedback };
}