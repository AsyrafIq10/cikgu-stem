// Computer/AI Lab: "How a machine learns to recognise images".
//
// Runs fully in the browser. No photo ever leaves the phone:
//   1. MobileNet (a small network already trained on ImageNet) turns each photo into
//      256 numbers ("features").
//   2. A k-nearest-neighbours (KNN) classifier stores the features of the student's
//      examples, and labels a new photo by the votes of its 5 most similar examples.
//
// TensorFlow.js and the KNN code come from the jsDelivr CDN; the MobileNet model files
// are served by this site (public/models/), because TF Hub now redirects to short-lived
// signed URLs that can't be cached. The service worker keeps both for offline use.
// Nothing is downloaded until the student presses the Download button.

import { t, onLangChange } from "./i18n.js";
import {
  MAX_CLASSES, MIN_CLASSES, MAX_EXAMPLES, MAX_DESC, trainingCheck, chooseK, cleanDescription,
  rankConfidences, confidenceSummary, cleanName, centerSquare,
} from "./ml-helpers.js";

const CDN = "https://cdn.jsdelivr.net/npm/";
// Fixed versions + integrity hashes: the browser refuses a file that was changed.
const LIBS = [
  ["@tensorflow/tfjs-core@4.22.0/dist/tf-core.min.js", "sha384-ZVckeGw84RpbmPMzx1s9LFUqIaeIsG46rmlH/HynDuJikkmGLnTDnEmT0CrKI6Yi"],
  ["@tensorflow/tfjs-backend-cpu@4.22.0/dist/tf-backend-cpu.min.js", "sha384-gZf8Y2Jsk28VIIkZjV2+JG6Gi+OiYGFalXGsYGOyyFabJ0GwWEc2FguAPIal3tvJ"],
  ["@tensorflow/tfjs-backend-webgl@4.22.0/dist/tf-backend-webgl.min.js", "sha384-PAbE0QuTSZkDuS/hX4MEx1MZ0Nwd+mkb2Znz35ZqGDjb36klpR8/mCpykhdd7uHW"],
  ["@tensorflow/tfjs-converter@4.22.0/dist/tf-converter.min.js", "sha384-sTQbAoegStaraHP3ijlE4F66mBcvLpX2zRxhhZqVsfVTGLsKLw6X3AMEyo18XygJ"],
  ["@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js", "sha384-oBAqwJ0tv9zzKlbIZyBhhXlEvU/PMrSMqDyOHlEZVC8xWHx4yPySuS7vRikRcYFq"],
  ["@tensorflow-models/knn-classifier@1.2.6/dist/knn-classifier.min.js", "sha384-QX5hO7OKW55Yg3mgMQWqTFoY7F2+KqUVUtYQj5Stb1s0eFhCVewoJBaaJEXVbzLI"],
];
const MODEL_URL = "/models/mobilenet_v1_025/model.json"; // MobileNet v1, width 0.25: 1.9 MB
const SIZE = 224;          // MobileNet's input size
const THUMB = 64;          // thumbnail size shown in each class
const CAPTURE_MS = 200;    // "Hold to add": one photo every 200 ms
const TEST_MS = 300;       // live test: one guess every 300 ms (gentle on slow phones)

export function initMlLab() {
  const el = (id) => document.getElementById(id);
  const video = el("ml-video");
  const camBtn = el("ml-cam");
  const flipBtn = el("ml-flip");
  const camMsg = el("ml-cam-msg");
  const classesBox = el("ml-classes");
  const trainBtn = el("ml-train");
  const trainMsg = el("ml-train-msg");
  const progress = el("ml-train-progress");
  const liveBtn = el("ml-test-live");
  const testFile = el("ml-test-file");
  const testImg = el("ml-test-img");
  const result = el("ml-result");
  const resultDesc = el("ml-result-desc");
  const bars = el("ml-bars");

  let tf, model, classifier;            // set after the download
  let stream = null;                    // camera
  let camProblem = null;                // "denied" | "none" | null
  let facing = "environment";           // "environment" (back camera) or "user" (front, for selfies)
  let cameraCount = 0;                  // how many cameras the device has (known after permission)
  let classes = [newClass(), newClass()];
  let trained = false;
  let trainedCount = 0;
  let live = false;
  let lastTest = null;                  // { source: "camera" | "photo", rows }
  let trainMsgKey = null, trainMsgVars = {};
  const scratch = document.createElement("canvas"); // reused to crop frames
  scratch.width = scratch.height = SIZE;

  function newClass() {
    return { name: "", desc: "", examples: [] }; // example: { thumb, features }
  }
  const nameOf = (c, i) => cleanName(c.name, t("ai.class_default", { n: i + 1 }));

  // ---------- Download TensorFlow.js + MobileNet (only when asked) ----------
  const loadBtn = el("ml-load");
  const loadStatus = el("ml-load-status");
  loadBtn.addEventListener("click", async () => {
    loadBtn.disabled = true;
    try {
      for (let i = 0; i < LIBS.length; i++) {
        loadStatus.textContent = t("ai.loading_libs", { i: i + 1, n: LIBS.length });
        await loadScript(CDN + LIBS[i][0], LIBS[i][1]);
      }
      tf = window.tf;
      // WebGL uses the graphics chip; fall back to the (slower) CPU if it's missing.
      if (!(await tf.setBackend("webgl").catch(() => false))) await tf.setBackend("cpu");
      await tf.ready();
      loadStatus.textContent = t("ai.loading_model");
      model = await window.mobilenet.load({ version: 1, alpha: 0.25, modelUrl: MODEL_URL, inputRange: [0, 1] });
      classifier = window.knnClassifier.create();
      tf.tidy(() => model.infer(tf.zeros([SIZE, SIZE, 3]), true)); // warm-up: the first run is slow
      el("ml-load-card").hidden = true;
      el("ml-app").hidden = false;
      render();
    } catch (err) {
      console.error(err);
      loadStatus.textContent = t(navigator.onLine ? "ai.load_error" : "ai.load_offline");
      loadBtn.disabled = false;
    }
  });

  // ---------- Camera ----------
  async function startCamera() {
    camProblem = null;
    if (!navigator.mediaDevices?.getUserMedia) {
      camProblem = "none"; // old browser, or the page is not on HTTPS
      return renderCamera();
    }
    camMsg.textContent = t("ai.cam_starting");
    try {
      stream = await openCamera(facing);
      video.srcObject = stream;
      await video.play();
      cameraCount = await countCameras();
    } catch (err) {
      stream = null;
      camProblem = err.name === "NotAllowedError" || err.name === "SecurityError" ? "denied" : "none";
    }
    renderCamera();
  }

  /** "ideal": if the phone has no camera on that side, the browser gives the other one. */
  function openCamera(side) {
    return navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: side }, width: { ideal: 320 }, height: { ideal: 320 } },
      audio: false,
    });
  }

  async function countCameras() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter((d) => d.kind === "videoinput").length;
    } catch {
      return 1;
    }
  }

  /** Swap front <-> back camera. A live test keeps running on the new camera. */
  async function flipCamera() {
    if (!stream) return;
    const next = facing === "user" ? "environment" : "user";
    flipBtn.disabled = true;
    stream.getTracks().forEach((track) => track.stop()); // many phones can't open both at once
    try {
      stream = await openCamera(next);
      facing = next;
    } catch {
      stream = await openCamera(facing).catch(() => null); // go back to the camera that worked
    }
    flipBtn.disabled = false;
    if (!stream) return stopCamera();
    video.srcObject = stream;
    await video.play().catch(() => {});
    renderCamera();
  }

  flipBtn.addEventListener("click", flipCamera);

  function stopCamera() {
    stopLive();
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
    renderCamera();
  }

  camBtn.addEventListener("click", () => (stream ? stopCamera() : startCamera()));

  /** Crop the middle square of a video / image / bitmap to 224×224 on the scratch canvas. */
  function toSquare(source, w, h) {
    const { sx, sy, size } = centerSquare(w, h);
    const ctx = scratch.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(source, sx, sy, size, size, 0, 0, SIZE, SIZE);
    return scratch;
  }
  const videoFrame = () => toSquare(video, video.videoWidth, video.videoHeight);

  /** MobileNet features of a 224×224 canvas, as a plain array of 256 numbers. */
  function featuresOf(canvas) {
    return tf.tidy(() => model.infer(canvas, true).dataSync().slice());
  }

  // ---------- Adding examples ----------
  function addExample(cls, square) {
    if (cls.examples.length >= MAX_EXAMPLES) return false;
    const thumb = document.createElement("canvas");
    thumb.width = thumb.height = THUMB;
    thumb.getContext("2d").drawImage(square, 0, 0, THUMB, THUMB);
    cls.examples.push({ thumb, features: featuresOf(square) });
    return true;
  }

  async function addFiles(cls, files) {
    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;
      try {
        const bitmap = await createImageBitmap(file);
        const ok = addExample(cls, toSquare(bitmap, bitmap.width, bitmap.height));
        bitmap.close();
        if (!ok) break;
      } catch {
        // not a picture the browser can read: skip it
      }
    }
    examplesChanged();
  }

  /** Any change to the data means the model must be trained again. */
  function examplesChanged() {
    if (trained) setTrainMsg("ai.retrain");
    trained = false;
    classifier?.clearAllClasses();
    clearResult();
    render();
  }

  function clearResult() {
    stopLive();
    lastTest = null;
    result.textContent = "";
    resultDesc.textContent = "";
    bars.replaceChildren();
    testImg.hidden = true;
  }

  // ---------- Training ----------
  trainBtn.addEventListener("click", async () => {
    const check = trainingCheck(classes.map((c, i) => ({ name: nameOf(c, i), count: c.examples.length })));
    if (!check.ok) return setTrainMsg(`ai.problem_${check.problem}`);

    stopLive();
    trainBtn.disabled = true;
    classifier.clearAllClasses();
    const total = classes.reduce((sum, c) => sum + c.examples.length, 0);
    progress.hidden = false;
    progress.max = total;
    let done = 0;
    const started = performance.now();
    for (let i = 0; i < classes.length; i++) {
      for (const ex of classes[i].examples) {
        const tensor = tf.tensor1d(ex.features);
        classifier.addExample(tensor, i); // KNN keeps its own normalised copy
        tensor.dispose();
        progress.value = ++done;
        setTrainMsg("ai.training", { done, total });
        if (done % 5 === 0) await tf.nextFrame(); // let the page redraw
      }
    }
    trained = true;
    trainedCount = total;
    progress.hidden = true;
    trainBtn.disabled = false;
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    setTrainMsg(check.few.length ? "ai.trained_few" : "ai.trained", { total, seconds, names: check.few.join(", ") });
    render();
  });

  function setTrainMsg(key, vars = {}) {
    trainMsgKey = key;
    trainMsgVars = vars;
    trainMsg.textContent = t(key, vars);
  }

  // ---------- Testing ----------
  async function predict(square, source) {
    const features = tf.tensor1d(featuresOf(square));
    const res = await classifier.predictClass(features, chooseK(trainedCount));
    features.dispose();
    lastTest = { source, rows: rankConfidences(classes.map(nameOf), res.confidences) };
    renderResult();
  }

  function renderResult() {
    if (!lastTest) return;
    const [top] = lastTest.rows;
    result.textContent = t("ai.result", { name: top.name, pct: Math.round(top.value * 100) });
    // Remind everyone what that class was meant to be.
    const desc = cleanDescription(classes[top.index]?.desc);
    resultDesc.textContent = desc ? t("ai.result_desc", { name: top.name, desc }) : "";
    bars.replaceChildren(...lastTest.rows.map(({ name, value }) => {
      const row = document.createElement("div");
      row.className = "ml-bar";
      const label = document.createElement("span");
      label.textContent = name;
      const track = document.createElement("span");
      track.className = "ml-track";
      const fill = document.createElement("span");
      fill.style.width = `${Math.round(value * 100)}%`;
      track.append(fill);
      const pct = document.createElement("span");
      pct.textContent = `${Math.round(value * 100)}%`;
      row.append(label, track, pct);
      return row;
    }));
  }

  async function liveLoop() {
    if (!live) return;
    if (video.readyState >= 2) await predict(videoFrame(), "camera");
    if (live) setTimeout(liveLoop, TEST_MS);
  }
  function stopLive() {
    live = false;
    liveBtn.textContent = t("ai.test_live");
  }
  liveBtn.addEventListener("click", () => {
    if (live) return stopLive();
    if (!trained) return setTrainMsg("ai.train_first");
    if (!stream) return setTrainMsg("ai.cam_needed");
    live = true;
    testImg.hidden = true;
    liveBtn.textContent = t("ai.test_stop");
    liveLoop();
  });

  el("ml-test-photo").addEventListener("click", () => {
    if (!trained) return setTrainMsg("ai.train_first");
    testFile.click();
  });
  testFile.addEventListener("change", async () => {
    const file = testFile.files[0];
    testFile.value = "";
    if (!file) return;
    stopLive();
    try {
      const bitmap = await createImageBitmap(file);
      const square = toSquare(bitmap, bitmap.width, bitmap.height);
      bitmap.close();
      testImg.src = square.toDataURL("image/jpeg", 0.8); // shown on the page only
      testImg.hidden = false;
      await predict(square, "photo");
    } catch {
      result.textContent = t("ai.bad_photo");
    }
  });

  // ---------- Classes UI ----------
  el("ml-add-class").addEventListener("click", () => {
    if (classes.length >= MAX_CLASSES) return;
    classes.push(newClass());
    examplesChanged();
  });

  function render() {
    renderCamera();
    classesBox.replaceChildren(...classes.map(renderClass));
    el("ml-add-class").hidden = classes.length >= MAX_CLASSES;
  }

  function renderClass(cls, i) {
    const card = document.createElement("div");
    card.className = "ml-class";

    const head = document.createElement("div");
    head.className = "ml-class-head";
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 20;
    input.value = cls.name;
    input.placeholder = t("ai.class_default", { n: i + 1 });
    input.setAttribute("aria-label", t("ai.class_name", { n: i + 1 }));
    input.addEventListener("change", () => {
      cls.name = input.value;
      clearResult(); // the old result shows the old name
    });
    const count = document.createElement("span");
    count.className = "small muted";
    count.textContent = t("ai.count", { n: cls.examples.length, max: MAX_EXAMPLES });
    head.append(input, count);

    // What photos belong in this class, so anyone testing knows what it is meant to recognise.
    const desc = document.createElement("textarea");
    desc.className = "ml-class-desc";
    desc.rows = 2;
    desc.maxLength = MAX_DESC;
    desc.value = cls.desc;
    desc.placeholder = t(`ai.desc_ph_${Math.min(i + 1, 3)}`);
    desc.setAttribute("aria-label", t("ai.class_desc", { n: i + 1 }));
    desc.addEventListener("input", () => {
      cls.desc = desc.value;
      if (lastTest) renderResult();
    });

    const thumbs = document.createElement("div");
    thumbs.className = "ml-thumbs";
    thumbs.append(...cls.examples.slice(-8).map((ex) => ex.thumb));
    if (!cls.examples.length) {
      const empty = document.createElement("span");
      empty.className = "small muted";
      empty.textContent = t("ai.no_examples");
      thumbs.append(empty);
    }

    const row = document.createElement("div");
    row.className = "btn-row";

    const hold = button(t("ai.hold"), "btn");
    hold.disabled = !stream;
    hold.classList.add("ml-hold");
    let timer = null;
    const capture = () => {
      if (!stream || !addExample(cls, videoFrame())) return stop();
      count.textContent = t("ai.count", { n: cls.examples.length, max: MAX_EXAMPLES });
      thumbs.replaceChildren(...cls.examples.slice(-8).map((ex) => ex.thumb));
    };
    const stop = () => {
      if (timer === null) return;
      clearInterval(timer);
      timer = null;
      examplesChanged();
    };
    hold.addEventListener("pointerdown", (e) => {
      if (hold.disabled) return;
      hold.setPointerCapture(e.pointerId);
      capture();
      timer = setInterval(capture, CAPTURE_MS);
    });
    hold.addEventListener("pointerup", stop);
    hold.addEventListener("pointercancel", stop);
    hold.addEventListener("contextmenu", (e) => e.preventDefault()); // long-press menu on phones
    hold.addEventListener("keydown", (e) => { // keyboard: each Enter/Space adds one photo
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (stream && addExample(cls, videoFrame())) examplesChanged();
    });

    const file = document.createElement("input");
    file.type = "file";
    file.accept = "image/*";
    file.multiple = true;
    file.hidden = true;
    file.addEventListener("change", () => { addFiles(cls, [...file.files]); file.value = ""; });
    const gallery = button(t("ai.gallery"), "btn secondary");
    gallery.addEventListener("click", () => file.click());

    const clear = button(t("ai.clear"), "btn secondary");
    clear.disabled = !cls.examples.length;
    clear.addEventListener("click", () => { cls.examples = []; examplesChanged(); });

    row.append(hold, gallery, clear, file);
    if (classes.length > MIN_CLASSES) {
      const remove = button(t("ai.remove"), "btn secondary");
      remove.addEventListener("click", () => { classes = classes.filter((c) => c !== cls); examplesChanged(); });
      row.append(remove);
    }
    card.append(head, desc, thumbs, row);
    return card;
  }

  function renderCamera() {
    camBtn.textContent = t(stream ? "ai.cam_stop" : "ai.cam_start");
    flipBtn.hidden = !stream || cameraCount < 2; // laptops usually have only one camera
    flipBtn.textContent = t(facing === "user" ? "ai.cam_back" : "ai.cam_front");
    video.classList.toggle("mirror", facing === "user"); // a selfie preview feels natural mirrored
    camMsg.hidden = Boolean(stream);
    camMsg.textContent = t(camProblem ? `ai.cam_${camProblem}` : "ai.cam_off");
    classesBox.querySelectorAll(".ml-hold").forEach((b) => { b.disabled = !stream; });
  }

  function button(text, className) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.textContent = text;
    return b;
  }

  // Redraw texts built in JavaScript when the language changes.
  onLangChange(() => {
    if (!model) return;
    render();
    renderResult();
    if (trainMsgKey) trainMsg.textContent = t(trainMsgKey, trainMsgVars);
    liveBtn.textContent = t(live ? "ai.test_stop" : "ai.test_live");
  });

  // Save battery and data: stop the camera when the page is hidden.
  document.addEventListener("visibilitychange", () => { if (document.hidden && stream) stopCamera(); });

  // ---------- For "Ask Cikgu" ----------
  function getContext() {
    const items = [
      { label: t("ai.ctx_model"), key: "model", value: "MobileNet v1 0.25 features + KNN (k=5)" },
      { label: t("ai.ctx_trained"), key: "trained", value: t(trained ? "pend.yes" : "pend.no") },
    ];
    classes.forEach((c, i) => items.push({
      label: t("ai.class_default", { n: i + 1 }),
      key: `class_${i + 1}`,
      value: `${nameOf(c, i)}${cleanDescription(c.desc) ? ` (${cleanDescription(c.desc)})` : ""}: ${t("ai.count_short", { n: c.examples.length })}`,
    }));
    if (lastTest?.rows.length) {
      items.push(
        { label: t("ai.ctx_tested"), key: "tested_with", value: t(`ai.src_${lastTest.source}`) },
        { label: t("ai.ctx_prediction"), key: "prediction", value: lastTest.rows[0].name },
        { label: t("ai.ctx_result"), key: "confidence_share_of_5_neighbour_votes", value: confidenceSummary(lastTest.rows) },
      );
    }
    return items;
  }

  /** Called when the student leaves the AI tab. */
  function pause() {
    if (stream) stopCamera();
  }

  return { getContext, pause };
}

/** Add a <script> from the CDN and wait for it. */
function loadScript(src, integrity) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.integrity = integrity;
    script.crossOrigin = "anonymous"; // needed for integrity, and lets the service worker cache it
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.append(script);
  });
}
