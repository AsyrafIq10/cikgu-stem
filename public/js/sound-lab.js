// Sound Lab: the microphone shows a sound's wave, spectrum and pitch, and a tone
// generator plays one or two tones (beats). Everything uses the Web Audio API that is
// built into the browser: no library to download, and no sound ever leaves the device.
// The maths is in sound-signal.js (tested with node).
//
// The microphone needs HTTPS (or localhost) and the student's permission.

import { t, onLangChange } from "./i18n.js";
import {
  detectPitch, noteName, speedOfSound, wavelength, beatFrequency, rms, decibels, makeSmoother,
} from "./sound-signal.js";
import { initTubeExperiment } from "./sound-tube.js";
import { COLORS as THEME, MONO } from "./theme.js";


const FFT_SIZE = 4096;         // samples per analysis (~85 ms at 48 kHz)
const PITCH_SIZE = 2048;       // the newest samples used for pitch (~43 ms)
const PITCH_EVERY = 3;         // find the pitch every 3rd frame (~20 times a second)
const SPECTRUM_MAX_HZ = 2500;
const LEVEL_SECONDS = 3;
const SHAPE_GAIN = { sine: 1, triangle: 1, square: 0.45 }; // a square wave sounds much louder
const COLORS = { accent: THEME.accent, line: THEME.grid, text: THEME.muted, mark: THEME.warn, markLine: THEME.coral, second: THEME.sky };

/** Sets up the Sound tab. Returns { getContext, pause }. */
export function initSoundLab() {
  const el = (id) => document.getElementById(id);
  const micBtn = el("snd-mic");
  const freezeBtn = el("snd-freeze");
  const playBtn = el("snd-play");
  const status = el("snd-status");
  const inputs = {
    temp: el("snd-temp"), toneF: el("snd-tone-f"), shape: el("snd-shape"),
    volume: el("snd-vol"), beats: el("snd-beats"), beatDf: el("snd-beat-df"),
  };
  const canvases = { wave: el("snd-wave"), spec: el("snd-spec"), level: el("snd-level") };

  let audio = null;      // AudioContext, made on the first tap (browsers require a tap)
  let analyser = null;
  let micStream = null;
  let micSource = null;
  let tone = null;       // {oscs, gain} while a tone plays
  let frozen = false;
  let frame = 0;
  let running = false;
  let pitch = null;      // latest steady pitch in Hz (or null)
  let lastClarity = 0;
  let levels = [];       // {t, db} for the loudness graph
  let tube = null;       // the resonance tube experiment (below the graphs)
  let statusKey = "snd.ready";
  let statusVars = {};
  const smooth = makeSmoother(5);
  const timeData = new Float32Array(FFT_SIZE);
  const freqData = new Float32Array(FFT_SIZE / 2);

  function ensureAudio() {
    if (!audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio = new Ctx();
      analyser = audio.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.5;
    }
    audio.resume?.();
  }

  function setStatus(key, vars = {}) {
    statusKey = key;
    statusVars = vars;
    status.textContent = t(key, vars);
  }

  // ---------- Microphone ----------
  micBtn.addEventListener("click", () => (micStream ? stopMic() : startMic()));

  async function startMic() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("snd.mic_https");
      return;
    }
    ensureAudio();
    micBtn.disabled = true;
    try {
      // Switch off the phone's voice-call processing: it would change the sound we measure.
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (err) {
      micStream = null;
      micBtn.disabled = false;
      setStatus(err.name === "NotFoundError" ? "snd.no_mic" : err.name === "NotAllowedError" || err.name === "SecurityError" ? "snd.mic_denied" : "snd.mic_error");
      return;
    }
    micSource = audio.createMediaStreamSource(micStream);
    micSource.connect(analyser); // to the analyser only, never to the speaker (no echo)
    micBtn.disabled = false;
    route();
    setStatus("snd.listening");
    update();
  }

  function stopMic() {
    micSource?.disconnect();
    micStream?.getTracks().forEach((track) => track.stop());
    micStream = null;
    micSource = null;
    route();
    setStatus(tone ? "snd.tone_direct" : "snd.ready");
    update();
  }

  // ---------- Tone generator ----------
  playBtn.addEventListener("click", () => (tone ? stopTone() : startTone()));

  function toneSettings() {
    const f = parseFloat(inputs.toneF.value);
    const df = parseFloat(inputs.beatDf.value);
    return { f, f2: inputs.beats.checked ? f + df : null, shape: inputs.shape.value, volume: parseFloat(inputs.volume.value) / 100 };
  }

  function startTone() {
    ensureAudio();
    const s = toneSettings();
    const gain = audio.createGain();    // to the speaker
    gain.gain.value = 0;
    gain.connect(audio.destination);
    const monitor = audio.createGain(); // to the graphs, when the microphone is off
    const oscs = [s.f, s.f2].filter(Boolean).map((f) => {
      const osc = audio.createOscillator();
      osc.type = s.shape;
      osc.frequency.value = f;
      osc.connect(gain);
      osc.connect(monitor);
      osc.start();
      return osc;
    });
    tone = { oscs, gain, monitor };
    setVolume();
    route();
    if (!micStream) setStatus("snd.tone_direct");
    update();
  }

  function stopTone() {
    if (!tone) return;
    const { oscs, gain, monitor } = tone;
    tone = null;
    gain.gain.setTargetAtTime(0, audio.currentTime, 0.02); // fade out: no click
    oscs.forEach((osc) => osc.stop(audio.currentTime + 0.15));
    monitor.disconnect();
    setTimeout(() => gain.disconnect(), 200);
    route();
    if (!micStream) setStatus("snd.ready");
    update();
  }

  function setVolume() {
    if (!tone) return;
    const s = toneSettings();
    // Squared, so the slider feels even; two tones share the volume.
    const level = 0.5 * s.volume ** 2 * SHAPE_GAIN[s.shape] / tone.oscs.length;
    tone.gain.gain.setTargetAtTime(level, audio.currentTime, 0.02);
    // The graphs get a straight (not squared) share, so even a quiet tone shows a clear wave.
    tone.monitor.gain.setTargetAtTime((0.05 + 0.6 * s.volume) / tone.oscs.length, audio.currentTime, 0.02);
  }

  function retune() {
    const s = toneSettings();
    el("snd-tone-f-out").textContent = `${s.f} Hz`;
    el("snd-vol-out").textContent = `${Math.round(s.volume * 100)}%`;
    el("snd-beat-df-out").textContent = `${inputs.beatDf.value} Hz`;
    el("snd-beat-field").hidden = !inputs.beats.checked;
    if (tone) {
      // Adding or removing the second tone needs new oscillators; otherwise change smoothly.
      if (tone.oscs.length !== (s.f2 ? 2 : 1)) {
        stopTone();
        startTone();
        return;
      }
      tone.oscs.forEach((osc, i) => {
        osc.type = s.shape;
        osc.frequency.setTargetAtTime(i ? s.f2 : s.f, audio.currentTime, 0.01);
      });
      setVolume();
    }
    update();
  }

  for (const input of [inputs.toneF, inputs.volume, inputs.beatDf]) input.addEventListener("input", retune);
  for (const input of [inputs.shape, inputs.beats]) input.addEventListener("change", retune);
  inputs.temp.addEventListener("input", () => {
    update();
    tube.render(); // the theory to compare with depends on the temperature
  });

  /**
   * What the graphs show: the microphone when it is on. With the microphone off, the
   * tone is fed straight in, so the wave can still be seen (e.g. on a laptop with no mic).
   */
  function route() {
    if (!audio) return;
    if (tone) {
      try { tone.monitor.disconnect(analyser); } catch { /* was not connected */ }
      if (!micStream) tone.monitor.connect(analyser);
    }
    const live = Boolean(micStream || tone);
    freezeBtn.disabled = !live;
    if (!live) {
      frozen = false;
      pitch = null;
      smooth(null);
    }
    if (live && !running) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  freezeBtn.addEventListener("click", () => {
    frozen = !frozen;
    update();
  });

  // ---------- The live loop ----------
  function loop() {
    if (!micStream && !tone) {
      running = false;
      draw();
      return;
    }
    if (!frozen) {
      analyser.getFloatTimeDomainData(timeData);
      analyser.getFloatFrequencyData(freqData);
      const now = audio.currentTime;
      levels.push({ t: now, db: decibels(rms(timeData.subarray(FFT_SIZE - 512))) });
      while (levels.length && levels[0].t < now - LEVEL_SECONDS) levels.shift();

      if (frame++ % PITCH_EVERY === 0) {
        const found = detectPitch(timeData.subarray(FFT_SIZE - PITCH_SIZE), audio.sampleRate);
        lastClarity = found.clarity;
        pitch = smooth(found.frequency);
        if (micStream) {
          if (pitch) setStatus("snd.found");
          else setStatus(found.level < 0.005 ? "snd.listening" : "snd.unclear");
        }
        update();
      }
      draw();
    }
    requestAnimationFrame(loop);
  }

  // ---------- Readouts ----------
  function update() {
    const temp = clamp(parseFloat(inputs.temp.value), 0, 45, 30);
    const v = speedOfSound(temp);
    el("snd-speed").textContent = `${v.toFixed(1)} m/s`;
    micBtn.dataset.i18n = micStream ? "snd.mic_off" : "snd.mic_on";
    micBtn.textContent = t(micBtn.dataset.i18n);
    playBtn.dataset.i18n = tone ? "snd.stop" : "snd.play";
    playBtn.textContent = t(playBtn.dataset.i18n);
    freezeBtn.dataset.i18n = frozen ? "snd.unfreeze" : "snd.freeze";
    freezeBtn.textContent = t(freezeBtn.dataset.i18n);
    freezeBtn.setAttribute("aria-pressed", String(frozen));

    if (pitch) {
      const note = noteName(pitch);
      el("snd-freq").textContent = `${pitch.toFixed(1)} Hz`;
      el("snd-note").textContent = `${note.name} ${note.cents >= 0 ? "+" : ""}${note.cents}¢`;
      el("snd-lambda").textContent = formatLength(wavelength(v, pitch));
      el("snd-period").textContent = `${(1000 / pitch).toFixed(2)} ms`;
    } else {
      for (const id of ["snd-freq", "snd-note", "snd-lambda", "snd-period"]) el(id).textContent = "–";
    }

    // About the generator's tone: its wavelength, and the beats.
    const s = toneSettings();
    let info = t("snd.tone_info", { f: s.f, note: noteName(s.f).name, lambda: formatLength(wavelength(v, s.f)) });
    if (s.f2) info += " " + t("snd.beat_info", { f2: s.f2, beat: beatFrequency(s.f, s.f2) });
    el("snd-tone-info").textContent = info;
    tube?.refresh();
  }

  function formatLength(m) {
    return m >= 1 ? `${m.toFixed(2)} m` : `${(m * 100).toFixed(1)} cm`;
  }

  // ---------- Drawing ----------
  function prepare(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return null; // hidden
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = `11px ${MONO}`;
    return { ctx, w, h };
  }

  function draw() {
    drawWave();
    drawSpectrum();
    drawLevel();
  }

  // Like an oscilloscope: start at a rising zero-crossing so the wave stands still,
  // and show about 4 periods of the current pitch (5–40 ms).
  function drawWave() {
    const c = prepare(canvases.wave);
    if (!c) return;
    const { ctx, w, h } = c;
    const mid = h / 2;
    line(ctx, 0, mid, w, mid, COLORS.line);
    const live = micStream || tone;
    if (!live) return label(ctx, t("snd.no_signal"), w / 2, mid - 8, "center");

    const rate = audio.sampleRate;
    const span = Math.round(rate * clamp(pitch ? 4 / pitch : 0.02, 0.005, 0.04, 0.02));
    let start = FFT_SIZE - span - 1;
    for (let i = FFT_SIZE - span - 1; i > FFT_SIZE / 2; i--) {
      if (timeData[i - 1] < 0 && timeData[i] >= 0) { start = i; break; }
    }
    let peak = 0.02;
    for (let i = start; i < start + span; i++) peak = Math.max(peak, Math.abs(timeData[i]));
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < span; i++) {
      const x = (i / (span - 1)) * w;
      const y = mid - (timeData[start + i] / peak) * (h / 2 - 6);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
    label(ctx, `${((span / rate) * 1000).toFixed(1)} ms`, w - 4, h - 4, "right");
  }

  function drawSpectrum() {
    const c = prepare(canvases.spec);
    if (!c) return;
    const { ctx, w, h } = c;
    const pad = { bottom: 16 };
    line(ctx, 0, h - pad.bottom, w, h - pad.bottom, COLORS.line);
    for (const f of [500, 1000, 1500, 2000]) label(ctx, `${f}`, (f / SPECTRUM_MAX_HZ) * w, h - 3, "center");
    label(ctx, "Hz", w - 2, h - 3, "right");
    if (!(micStream || tone)) return;

    const binHz = audio.sampleRate / FFT_SIZE;
    const bins = Math.floor(SPECTRUM_MAX_HZ / binHz);
    const plotH = h - pad.bottom - 4;
    ctx.fillStyle = COLORS.accent;
    const barW = w / bins;
    for (let i = 1; i < bins; i++) {
      const db = Math.max(-100, Math.min(-10, freqData[i]));
      const barH = ((db + 100) / 90) * plotH;
      ctx.fillRect(i * barW, h - pad.bottom - barH, Math.max(1, barW), barH);
    }
    if (pitch && pitch < SPECTRUM_MAX_HZ) {
      const x = (pitch / SPECTRUM_MAX_HZ) * w;
      ctx.setLineDash([4, 3]);
      line(ctx, x, 0, x, h - pad.bottom, COLORS.markLine, 2);
      ctx.setLineDash([]);
      ctx.fillStyle = COLORS.mark;
      label(ctx, `f = ${pitch.toFixed(0)} Hz`, Math.min(x + 4, w - 70), 12, "left", COLORS.mark);
    }
  }

  function drawLevel() {
    const c = prepare(canvases.level);
    if (!c) return;
    const { ctx, w, h } = c;
    line(ctx, 0, h - 1, w, h - 1, COLORS.line);
    label(ctx, t("snd.level_axis"), w - 4, 12, "right");
    if (levels.length < 2) return;
    const end = levels[levels.length - 1].t;
    const x = (tt) => ((tt - (end - LEVEL_SECONDS)) / LEVEL_SECONDS) * w;
    const y = (db) => h - 2 - ((Math.max(-60, Math.min(0, db)) + 60) / 60) * (h - 8);
    ctx.strokeStyle = COLORS.second;
    ctx.lineWidth = 2;
    ctx.beginPath();
    levels.forEach((p, i) => (i ? ctx.lineTo(x(p.t), y(p.db)) : ctx.moveTo(x(p.t), y(p.db))));
    ctx.stroke();
  }

  function line(ctx, x1, y1, x2, y2, color, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function label(ctx, text, x, y, align = "left", color = COLORS.text) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    ctx.textAlign = "start";
  }

  window.addEventListener("resize", draw);
  onLangChange(() => {
    setStatus(statusKey, statusVars);
    update();
    draw();
  });

  setStatus("snd.ready");
  retune();
  draw();

  const temperature = () => clamp(parseFloat(inputs.temp.value), 0, 45, 30);
  tube = initTubeExperiment({
    getPitch: () => pitch,
    getTemp: temperature,
    getSpeed: () => speedOfSound(temperature()),
  });

  /** Turn everything off (when the student leaves the Sound tab). */
  function pause() {
    stopTone();
    if (micStream) stopMic();
  }

  // ---------- For "Ask Cikgu" ----------
  function getContext() {
    const temp = clamp(parseFloat(inputs.temp.value), 0, 45, 30);
    const v = speedOfSound(temp);
    const items = [
      { label: t("snd.temp"), key: "air_temperature", value: `${temp} °C` },
      { label: t("snd.v_title"), key: "speed_of_sound_used", value: `${v.toFixed(1)} m/s` },
      { label: t("snd.mic_label"), key: "microphone", value: t(micStream ? "pend.yes" : "pend.no") },
    ];
    if (pitch) {
      items.push(
        { label: t("snd.freq"), key: micStream ? "measured_frequency" : "frequency_of_generated_tone_seen", value: `${pitch.toFixed(1)} Hz` },
        { label: t("snd.note"), key: "nearest_note", value: noteName(pitch).name },
        { label: t("snd.lambda"), key: "wavelength_calculated", value: formatLength(wavelength(v, pitch)) },
        { label: t("snd.clarity"), key: "pitch_clarity_0_to_1", value: lastClarity.toFixed(2) },
      );
    } else {
      items.push({ label: t("snd.freq"), key: "measured_frequency", value: t("snd.none") });
    }
    const s = toneSettings();
    items.push({ label: t("snd.gen_title"), key: "tone_generator", value: tone ? `${s.f} Hz, ${s.shape}` : t("snd.off") });
    if (tone && s.f2) {
      items.push(
        { label: t("snd.beat_second"), key: "second_tone", value: `${s.f2} Hz` },
        { label: t("snd.beat_label"), key: "beat_frequency", value: `${beatFrequency(s.f, s.f2)} Hz` },
      );
    }
    return [...items, ...tube.getContext()];
  }

  return { getContext, pause };
}

function clamp(value, lo, hi, fallback) {
  return Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : fallback;
}
