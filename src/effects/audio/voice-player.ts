import { AI_VOICE_PROMPTS, type Locale } from "../../data/glasses-data";

export type VoiceHandlers = {
  onStart?: () => void;
  onEnd?: () => void;
};

type Playback = {
  handlers: VoiceHandlers;
  ended: boolean;
  nodes: AudioScheduledSourceNode[];
  utterance: SpeechSynthesisUtterance | null;
};

const VOICE_DELAY = 0.12;
const VOICE_PAN = 0.25;
const VOICE_GAIN = 0.95;
const CHIME_PEAK = 0.07;

const VOICE_PREFERENCES: Record<Locale, { names: string[]; langs: string[]; lang: string }> = {
  zh: {
    names: ["Tingting", "婷婷", "Google 普通话", "Xiaoxiao"],
    langs: ["zh-cn", "zh"],
    lang: "zh-CN",
  },
  en: {
    names: ["Samantha", "Google US English", "Aria"],
    langs: ["en-us", "en"],
    lang: "en-US",
  },
};

let audioContext: AudioContext | null = null;
const bufferCache = new Map<string, Promise<AudioBuffer>>();
let current: Playback | null = null;

function getAudioContext(): AudioContext | null {
  if (audioContext) return audioContext;
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

function voiceUrl(locale: Locale, index: number) {
  return `${import.meta.env.BASE_URL}audio/voice/${locale}-${index}.m4a`;
}

function loadBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  let pending = bufferCache.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`voice fetch failed: ${response.status}`);
        return response.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data));
    pending.catch(() => bufferCache.delete(url));
    bufferCache.set(url, pending);
  }
  return pending;
}

function finish(playback: Playback) {
  if (playback.ended) return;
  playback.ended = true;
  if (current === playback) current = null;
  playback.handlers.onEnd?.();
}

function playChime(ctx: AudioContext, destination: AudioNode, start: number, playback: Playback) {
  const notes: Array<[number, number]> = [
    [1318.5, 0],
    [1760, 0.09],
  ];
  for (const [frequency, offset] of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = start + offset;
    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(CHIME_PEAK, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.21);
    osc.connect(gain).connect(destination);
    osc.start(t0);
    osc.stop(t0 + 0.24);
    playback.nodes.push(osc);
  }
}

function playBuffer(ctx: AudioContext, buffer: AudioBuffer, playback: Playback) {
  const start = ctx.currentTime + 0.02;

  const panner = ctx.createStereoPanner();
  panner.pan.value = VOICE_PAN;
  panner.connect(ctx.destination);

  playChime(ctx, panner, start, playback);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -20;
  compressor.knee.value = 18;
  compressor.ratio.value = 2.5;
  compressor.attack.value = 0.006;
  compressor.release.value = 0.22;

  const gain = ctx.createGain();
  gain.gain.value = VOICE_GAIN;

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(compressor).connect(gain).connect(panner);
  source.onended = () => finish(playback);
  source.start(start + VOICE_DELAY);
  playback.nodes.push(source);

  playback.handlers.onStart?.();
}

function waitForVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      window.clearTimeout(timer);
      resolve(synth.getVoices());
    };
    const timer = window.setTimeout(done, 1200);
    synth.addEventListener("voiceschanged", done);
  });
}

function pickVoice(voices: SpeechSynthesisVoice[], locale: Locale) {
  const prefs = VOICE_PREFERENCES[locale];
  for (const name of prefs.names) {
    const match = voices.find((voice) => voice.name.includes(name));
    if (match) return match;
  }
  for (const lang of prefs.langs) {
    const match = voices.find((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith(lang));
    if (match) return match;
  }
  return null;
}

async function speakFallback(locale: Locale, index: number, playback: Playback) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    finish(playback);
    return;
  }
  const prompts = AI_VOICE_PROMPTS[locale];
  const text = prompts[index % prompts.length];
  const voices = await waitForVoices();
  if (playback.ended) return;

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(voices, locale);
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? VOICE_PREFERENCES[locale].lang;
  utterance.rate = 0.94;
  utterance.pitch = 1;
  utterance.onend = () => finish(playback);
  utterance.onerror = () => finish(playback);
  playback.utterance = utterance;

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  playback.handlers.onStart?.();
}

export function stopVoicePrompt() {
  const playback = current;
  if (!playback) return;
  for (const node of playback.nodes) {
    node.onended = null;
    try {
      node.stop();
    } catch {
      // node already stopped
    }
  }
  playback.nodes = [];
  if (playback.utterance && typeof window !== "undefined" && "speechSynthesis" in window) {
    playback.utterance.onend = null;
    playback.utterance.onerror = null;
    window.speechSynthesis.cancel();
  }
  finish(playback);
}

export function playVoicePrompt(locale: Locale, index: number, handlers: VoiceHandlers = {}): () => void {
  stopVoicePrompt();

  const playback: Playback = { handlers, ended: false, nodes: [], utterance: null };
  current = playback;
  const stop = () => {
    if (current === playback) stopVoicePrompt();
  };

  const ctx = getAudioContext();
  if (!ctx) {
    void speakFallback(locale, index, playback);
    return stop;
  }

  const resumed = ctx.state === "suspended" ? ctx.resume() : Promise.resolve();
  Promise.all([loadBuffer(ctx, voiceUrl(locale, index)), resumed])
    .then(([buffer]) => {
      if (current !== playback || playback.ended) return;
      playBuffer(ctx, buffer, playback);
    })
    .catch(() => {
      if (current !== playback || playback.ended) return;
      void speakFallback(locale, index, playback);
    });

  return stop;
}
