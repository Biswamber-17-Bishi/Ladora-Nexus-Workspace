import { useEffect, useRef, useState } from "react";

/**
 * Push-to-talk dictation hook (browser Web Speech API).
 *
 * - Appends recognized speech to the text that existed when recording
 *   started (so the transcript can be reviewed/edited before sending).
 * - Streams a live RMS level history for the waveform visualization.
 * - Surfaces permission/service errors as human-readable messages.
 *
 * Not full-duplex: the user explicitly starts and stops recording.
 */

const BAR_COUNT = 24;

export const dictationSupported = () =>
  typeof window !== "undefined" &&
  !!(window.SpeechRecognition || window.webkitSpeechRecognition);

export default function useDictation({ getValue, onTranscript, lang } = {}) {
  const [listening, setListening] = useState(false);
  const [levels, setLevels] = useState(() => Array(BAR_COUNT).fill(0));
  const [error, setError] = useState("");

  const recRef = useRef(null);
  const baseRef = useRef("");
  const finalRef = useRef("");
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const frameRef = useRef(0);
  const cbRef = useRef({ getValue, onTranscript, lang });

  useEffect(() => {
    cbRef.current = { getValue, onTranscript, lang };
  });

  const teardownAudio = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    frameRef.current = 0;
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {
      /* already stopped */
    }
    streamRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  };

  const startVisual = (stream) => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);

      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.min(1, Math.sqrt(sum / data.length) * 4);
        // Throttle state updates to ~20fps to keep renders cheap
        frameRef.current += 1;
        if (frameRef.current % 3 === 0) {
          setLevels((prev) => [...prev.slice(1), rms]);
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      /* visualization is optional */
    }
  };

  const stop = () => {
    try {
      recRef.current?.stop();
    } catch {
      /* not started */
    }
    recRef.current = null;
    setListening(false);
    setLevels(Array(BAR_COUNT).fill(0));
    teardownAudio();
  };

  const start = async () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || recRef.current) return;
    setError("");

    // Mic permission first — a denial here is the most common failure.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      startVisual(stream);
    } catch {
      setError("Microphone access denied. Allow the microphone for this site and try again.");
      teardownAudio();
      return;
    }

    const rec = new SR();
    rec.lang = cbRef.current.lang || navigator.language || "en-US";
    rec.continuous = true;
    rec.interimResults = true;

    baseRef.current = cbRef.current.getValue?.() || "";
    finalRef.current = "";

    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalRef.current += r[0].transcript;
        else interim += r[0].transcript;
      }
      const base = baseRef.current;
      const sep = base && !/\s$/.test(base) ? " " : "";
      cbRef.current.onTranscript?.(`${base}${sep}${finalRef.current}${interim}`);
    };

    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setError("Microphone access denied. Allow the microphone for this site and try again.");
        stop();
      } else if (e.error === "no-speech") {
        setError("No speech detected.");
        stop();
      } else if (e.error === "network") {
        setError("Speech service is unavailable (network error).");
        stop();
      } else if (e.error !== "aborted") {
        setError(`Speech input error: ${e.error}.`);
        stop();
      }
    };

    rec.onend = () => {
      setListening(false);
      teardownAudio();
      recRef.current = null;
    };

    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Could not start speech recognition.");
      stop();
    }
  };

  const toggle = () => {
    if (recRef.current) stop();
    else start();
  };

  // Unmount cleanup (no setState here)
  useEffect(
    () => () => {
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close()?.catch?.(() => {});
    },
    []
  );

  return { listening, levels, error, toggle, stop, supported: dictationSupported() };
}
