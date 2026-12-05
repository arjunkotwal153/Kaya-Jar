const HF = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";
const ASSETS = {
  heroPoster: "hf_20261203_110247_1c233d48-f978-443f-b68a-6f1085fb7098.png",
  clipA: "hf_20261203_120117_9e31ff2f-d21c-4974-966e-41a3a6fb618a.mp4",
  clipB: "hf_20261203_120121_343934eb-b6e7-448d-a3a3-c5ed272a4ce8.mp4",
  fallbackA: "hf_20261203_110520_af03bfb7-b779-46ab-bf3a-d5153167e9cb.mp4",
  fallbackB: "hf_20261203_110524_30f8b3f6-b9ee-47e6-8146-a3eef7d87e11.mp4",
  story: "hf_20261203_110526_347468cc-5a8d-4f36-b0c7-4fb8c9aaed48.mp4",
  storyPoster: "hf_20261203_110405_4bf4c657-74df-4f8c-86a6-9b1183e7d58a.png",
  chunks: "hf_20261203_110558_92470c32-4ba7-4f45-a855-64eddfb0a0b8.png"
};
const flavours = [
  { name: "Classic", description: "Fresh coconut milk and eggs, stirred until silky.", glow: "#e0a85c", ink: "#ebbe7c", model: "classic" },
  { name: "Pandan", description: "Fresh pandan leaves, stirred in for a soft green perfume.", glow: "#86bc52", ink: "#aed482", model: "pandan" },
  { name: "Gula Melaka", description: "Dark palm sugar, cooked low until deep and glossy.", glow: "#b0612c", ink: "#d9965e", model: "gula", longName: true },
  { name: "Coffee", description: "Slow-roasted kopi beans folded into silky kaya.", glow: "#8a5534", ink: "#cfa07a", model: "coffee" },
  { name: "Salted", description: "A pinch of sea salt over fresh coconut cream.", glow: "#ede3cc", ink: "#f4eddf", model: "salted" },
  { name: "Ube", description: "Purple yam, cooked low until smooth and velvety.", glow: "#8c4fd4", ink: "#be92f2", model: "ube" }
];
const flavourGlowColors = flavours.map(({ glow }) => [
  parseInt(glow.slice(1, 3), 16),
  parseInt(glow.slice(3, 5), 16),
  parseInt(glow.slice(5, 7), 16)
]);
const $ = (selector) => document.querySelector(selector);
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
const easeInOutCubic = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = (t, s = 1.15) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mediaUrl = (file) => `${HF}${file}`;
const imageUrl = (file, width) => `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(mediaUrl(file))}&w=${width}&q=85`;
const modelUrl = (key) => `https://cdn.jsdelivr.net/gh/MahumSamar/kalapa-jars@v1/jar-${key}.glb`;

const stage = $("#stage");
const heroImg = $("#heroImg");
const heroA = $("#heroVideoA");
const heroB = $("#heroVideoB");
const story = $("#story");
const storyVid = $("#storyVid");
const bg = $("#bg");
const canvasA = $("#dissA");
const canvasB = $("#dissB");
const fallbackJar = $("#jarFallback");
const nav = $("#nav");
const hint = $("#hint");
const orbit = $("#orbit");
const orbitBack = $("#orbitBack");
const car = $("#car");
const storyUI = $("#storyUI");
const toast = $("#toast");

heroImg.src = imageUrl(ASSETS.heroPoster, 1920);
heroA.src = mediaUrl(ASSETS.clipA);
heroB.src = mediaUrl(ASSETS.clipB);
storyVid.poster = imageUrl(ASSETS.storyPoster, 1920);
$("#chunks").style.backgroundImage = `url("${imageUrl(ASSETS.chunks, 2048)}")`;

let heroP = 0;
let heroTarget = 0;
let T = 0;
let Tt = 0;
let transitionFrom = 0;
let transitionStartedAt = 0;
let transitionDurationMs = 0;
let lastFrame = performance.now();
let animationFrame = 0;
let lastWheel = 0;
let lastStep = 0;
let recentPeak = 0;
let queuedStep = 0;
let touchStartY = null;
let touchTotal = 0;
let toastTimer = 0;
let currentVideo = null;
let videoSource = 0;
let lastVideoSeekAt = 0;
let threeStarted = false;
let secondClipPreloading = false;
let THREE = null;
let GLTFLoader = null;
let MeshoptDecoder = null;
let RoomEnvironment = null;
let orbitLayout = null;
let lastStageColor = "";
let lastRenderedState = null;
let lastAnnouncedState = -1;
let modelsReady = false;
let renderer = null;
let scene = null;
let camera = null;
let pmrem = null;
let jarGroups = [];
let dissolves = { a: null, b: null };

async function initThree() {
  if (threeStarted) return;
  threeStarted = true;
  try {
    const [threeModule, loaderModule, meshoptModule, environmentModule] = await Promise.all([
      import("three"),
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/libs/meshopt_decoder.module.js"),
      import("three/addons/environments/RoomEnvironment.js")
    ]);
    THREE = threeModule;
    GLTFLoader = loaderModule.GLTFLoader;
    MeshoptDecoder = meshoptModule.MeshoptDecoder;
    RoomEnvironment = environmentModule.RoomEnvironment;
    renderer = new THREE.WebGLRenderer({ canvas: $("#gl"), alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(18, innerWidth / innerHeight, .1, 100);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    const light = new THREE.DirectionalLight(0xffffff, .9);
    light.position.set(-3, 5, 6);
    scene.add(light);
    pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
    renderer.setSize(innerWidth, innerHeight, false);
    $("#gl").style.visibility = "hidden";
    loadModels();
  } catch (error) {
    console.warn("3D renderer unavailable; using the lightweight jar illustration.", error);
    $("#gl").style.visibility = "hidden";
    fallbackJar.classList.add("is-visible");
      }
}

function normalizeModel(model) {
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 1 / Math.max(size.y, .001);
  model.position.sub(center);
  model.scale.multiplyScalar(scale);
  model.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = false;
    node.receiveShadow = false;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    node.material = materials.map((material) => {
      const copy = material.clone();
      copy.roughness = Math.max(copy.roughness || 0, .45);
      if (copy.color) copy.userData.baseColor = copy.color.clone();
      return copy;
    });
    if (node.material.length === 1) node.material = node.material[0];
  });
  return size.x * scale;
}

async function loadModels() {
  if (!renderer) return;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  for (let i = 0; i < flavours.length; i++) {
    try {
      const gltf = await loader.loadAsync(modelUrl(flavours[i].model));
      const root = new THREE.Group();
      const content = gltf.scene;
      const width = normalizeModel(content);
      root.add(content);
      root.userData.aspect = width || .735;
      root.userData.warmed = false;
      root.visible = true;
      scene.add(root);
      jarGroups[i] = root;
      try {
        await renderer.compileAsync(scene, camera);
        renderer.render(scene, camera);
      } catch (error) {
        console.warn(`Could not prewarm the ${flavours[i].name} 3D jar; it will compile when first shown.`, error);
      }
      root.visible = false;
      root.userData.warmed = true;
      lastRenderedState = null;
      await new Promise((resolve) => requestAnimationFrame(resolve));
    } catch (error) {
      console.warn(`Could not load the ${flavours[i].name} 3D jar; the illustration fallback remains available.`, error);
    }
  }
  modelsReady = jarGroups.some(Boolean);
  if (modelsReady) fallbackJar.classList.remove("is-visible");
  scheduleAnimation();
}

function resize() {
  lastRenderedState = null;
  if (renderer && camera) {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  for (const canvas of [canvasA, canvasB]) {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
  }
  if (orbitBack.dataset.size) updateOrbitRing(parseFloat(orbitBack.dataset.size));
  dissolves.a = createDissolve();
  dissolves.b = createDissolve();
  layoutOrbit();
  renderDissolve(canvasA, dissolves.a, 0, "#f6f3ee", innerWidth / 2, innerHeight / 2, "a");
  renderDissolve(canvasB, dissolves.b, 0, "#e7dfd2", innerWidth / 2, innerHeight / 2, "b");
  scheduleAnimation();
}

function createDissolve() {
  const cell = Math.max(9, Math.round(.012 * innerWidth));
  const cols = Math.ceil(innerWidth / cell);
  const rows = Math.ceil(innerHeight / cell);
  let seed = 7;
  const thresholds = new Float32Array(cols * rows);
  const centerX = innerWidth / 2;
  const centerY = innerHeight * (isPortraitMobile() ? .4 : .455);
  const maxDist = Math.max(
    Math.hypot(centerX, centerY),
    Math.hypot(innerWidth - centerX, centerY),
    Math.hypot(centerX, innerHeight - centerY),
    Math.hypot(innerWidth - centerX, innerHeight - centerY)
  );
  for (let i = 0; i < thresholds.length; i++) {
    seed = seed * 16807 % 2147483647;
    const x = i % cols;
    const y = Math.floor(i / cols);
    const px = x * cell + cell / 2;
    const py = y * cell + cell / 2;
    thresholds[i] = .6 * (Math.hypot(px - centerX, py - centerY) / maxDist) + .4 * (seed / 2147483647);
  }
  const surface = document.createElement("canvas");
  surface.width = cols;
  surface.height = rows;
  const surfaceContext = surface.getContext("2d", { alpha: true });
  const image = surfaceContext.createImageData(cols, rows);
  const pixels = image.data;
  return { cell, cols, rows, thresholds, surface, surfaceContext, image, pixels, lastKey: "" };
}

function renderDissolve(canvas, cache, progress, color, cx, cy, key) {
  if (!cache) return;
  const p = reduceMotion ? (progress >= .5 ? 1 : 0) : progress;
  const cacheKey = `${key}:${p.toFixed(3)}:${color}:${Math.round(cx)}:${Math.round(cy)}`;
  if (cache.lastKey === cacheKey) return;
  cache.lastKey = cacheKey;
  const ctx = canvas.getContext("2d");
  const ratio = Math.min(devicePixelRatio || 1, 1.5);
  canvas.style.visibility = p > 0 && p < 1 ? "visible" : "hidden";
  if (p <= 0 || p >= 1) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  const hex = color.slice(1);
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  const { cols, thresholds, surfaceContext, image, pixels, surface } = cache;
  for (let i = 0; i < thresholds.length; i++) {
    const offset = i * 4;
    const alpha = thresholds[i] < p ? 255 : 0;
    pixels[offset] = red;
    pixels[offset + 1] = green;
    pixels[offset + 2] = blue;
    pixels[offset + 3] = alpha;
  }
  surfaceContext.putImageData(image, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(surface, 0, 0, canvas.width, canvas.height);
}

function scheduleAnimation() {
  if (!animationFrame) animationFrame = requestAnimationFrame(animate);
}

function updateOrbitRing(radius) {
  const size = radius * 2 + 4;
  orbitBack.style.width = `${size}px`;
  orbitBack.style.height = `${size}px`;
  orbitBack.style.left = `${innerWidth / 2}px`;
  orbitBack.style.top = `${innerHeight * (innerWidth < 820 ? .4 : .455)}px`;
  orbitBack.style.transform = "translate(-50%, -50%)";
  orbitBack.dataset.size = String(radius);
}

function isPortraitMobile() {
  return innerWidth < 820 && innerHeight > innerWidth;
}

function layoutOrbit() {
  const mobile = isPortraitMobile();
  const unit = mobile ? Math.min(innerWidth / 390, innerHeight / 844) : Math.min(innerWidth / 1440, innerHeight / 900);
  const radius = mobile ? 210 * unit : 420 * unit * .64;
  const centerY = innerHeight * (mobile ? .4 : .455);
  updateOrbitRing(radius);
  const title = $("#orbit h1");
  const subtitle = $(".orbit-subtitle");
  const titleTop = centerY + radius + 58 * unit;
  title.style.top = `${titleTop}px`;
  subtitle.style.top = `${titleTop + title.offsetHeight + 10 * unit}px`;

  const desktopPositions = [[-1.14, -.5], [1.05, -.78], [-1.12, .5], [1.13, .42], [.5, 1.02]];
  const mobilePositions = [[-.48, -1.32], [.52, -1.16], [-.5, 1.2], [.5, 1.36], [0, 1.56]];
  const callouts = [...document.querySelectorAll(".callout")];
  callouts.forEach((element, index) => {
    const [x, y] = (mobile ? mobilePositions : desktopPositions)[index];
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const anchorX = innerWidth / 2 + x * radius;
    const anchorY = centerY + y * radius;
    const left = x < 0
      ? clamp(anchorX, 8 + width, innerWidth - 8)
      : x === 0
        ? clamp(anchorX, 8 + width / 2, innerWidth - 8 - width / 2)
        : clamp(anchorX, 8, innerWidth - 8 - width);
    const top = clamp(anchorY, 8 + height / 2, innerHeight - 8 - height / 2);
    element.style.left = `${left}px`;
    element.style.top = `${top}px`;
    element.style.transform = `translate(${x < 0 ? "-100%" : x === 0 ? "-50%" : "0"}, -50%)`;
  });

  const crops = [[117, 395, 533, 556], [775, 322, 513, 650], [1425, 439, 521, 518], [345, 1126, 556, 585], [1124, 1141, 565, 585]];
  const chunkPositions = [[-.62, -.6], [.6, -.62], [.98, .1], [.66, .66], [-.7, .62]];
  const chunks = [...document.querySelectorAll(".chunk")];
  chunks.forEach((element, index) => {
    const [x, y] = chunkPositions[index];
    const crop = crops[index];
    element.style.backgroundImage = $("#chunks").style.backgroundImage;
    element.style.backgroundSize = `${2048 / crop[2] * 100}% ${2048 / crop[3] * 100}%`;
    element.style.backgroundPosition = `${crop[0] / (2048 - crop[2]) * 100}% ${crop[1] / (2048 - crop[3]) * 100}%`;
    element.style.left = `${innerWidth / 2 + x * radius}px`;
    element.style.top = `${centerY + y * radius}px`;
  });
  orbitLayout = { mobile, unit, radius, centerY, callouts, chunks };
}

function setHeroFrame(progress) {
  if (progress >= .42 && !secondClipPreloading) {
    secondClipPreloading = true;
    heroB.preload = "auto";
    heroB.load();
  }
  const isSecond = progress > .66;
  const video = isSecond ? heroB : heroA;
  const mapped = isSecond ? (progress - .66) / .34 : progress / .66;
  const clip = isSecond ? 1 : 0;
  if (currentVideo !== video) {
    if (currentVideo) {
      currentVideo.classList.remove("is-visible");
      currentVideo.pause();
    }
    currentVideo = video;
    video.preload = "auto";
    currentVideo.classList.add("is-visible");
    currentVideo.pause();
    video.playbackRate = 1;
  }
  if (video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
    const targetTime = clamp(mapped, 0, 1) * Math.max(0, video.duration - .04);
    const now = performance.now();
    const timeError = targetTime - video.currentTime;
    if (timeError > .045) {
      try {
        const rate = clamp(timeError * 3, .25, 1.5);
        if (Math.abs(video.playbackRate - rate) > .06) video.playbackRate = rate;
        if (video.paused && video.readyState >= 2) video.play().catch(() => {});
      } catch (error) {
        console.debug("The browser is still preparing the hero video.", error);
      }
    } else if (timeError < -.045) {
      video.pause();
      if (!video.seeking && now - lastVideoSeekAt >= 1000 / 20) {
        try {
          video.currentTime = targetTime;
          lastVideoSeekAt = now;
        } catch (error) {
          console.debug("The browser is still preparing the reversed hero frame.", error);
        }
      }
    } else {
      video.pause();
      if (Math.abs(video.playbackRate - 1) > .01) video.playbackRate = 1;
    }
    if (video.readyState < 2) {
      heroImg.classList.add("is-visible");
    } else {
      heroImg.classList.remove("is-visible");
    }
  } else {
    heroImg.classList.add("is-visible");
  }
  if (clip !== videoSource) {
    videoSource = clip;
    lastVideoSeekAt = 0;
  }
}

function animationIsActive() {
  const heroMoving = T === 0 && Tt === 0 && Math.abs(heroP - heroTarget) > .001;
  const videoCatchingUp = T === 0 && Tt === 0 && currentVideo && !currentVideo.paused;
  const transitioning = T !== Tt;
  const orbitBobbing = !reduceMotion && T === Tt && T > 1.1 && T < 2.35;
  return heroMoving || videoCatchingUp || transitioning || orbitBobbing || queuedStep !== 0;
}

function transitionDuration(from, to) {
  if (reduceMotion) return .25;
  if ((from === 1 && to === 2) || (from === 2 && to === 3)) return from === 1 ? 1.8 : 1.6;
  if (from >= 3 && from < 8 && to > from) return .75;
  if (from > 3 && from <= 8 && to < from) return .75;
  if (from === 8 && to === 9 || from === 9 && to === 8) return 2;
  if (from === 0 && to === 1 || from === 1 && to === 0) return 1.2;
  return 1.2;
}

function requestStep(direction) {
  if (!direction) return;
  const now = performance.now();
  if (T !== Tt) {
    queuedStep = direction;
    scheduleAnimation();
    return;
  }
  const cooldown = T >= 3 && T <= 8 ? 1100 : 350;
  if (now - lastStep < cooldown) {
    queuedStep = direction;
    scheduleAnimation();
    return;
  }
  const next = clamp(Math.round(T) + direction, 0, 9);
  if (next === T) {
    queuedStep = 0;
    return;
  }
  if (T === 1 && next === 0) heroTarget = .97;
  if (T === 0 && next === 1 && heroP < .985) {
    heroTarget = 1;
    scheduleAnimation();
    return;
  }
  transitionFrom = T;
  transitionStartedAt = now;
  transitionDurationMs = transitionDuration(Math.floor(T), next) * 1000;
  Tt = next;
  lastStep = now;
  queuedStep = 0;
  updateAnnouncement(next);
  scheduleAnimation();
}

function updateAnnouncement(state) {
  if (state === lastAnnouncedState) return;
  lastAnnouncedState = state;
  const names = ["Hero", "Lid", "Ingredients", "Classic", "Pandan", "Gula Melaka", "Coffee", "Salted", "Ube", "Our story"];
  $("#stateAnnouncement").textContent = `${names[state]} section`;
}

function handleWheel(event) {
  event.preventDefault();
  let delta = event.deltaY;
  if (event.deltaMode === 1) delta *= 40;
  if (event.deltaMode === 2) delta *= innerHeight;
  if (T === 0 && Tt === 0) {
    heroTarget = clamp(heroTarget + delta / 2400, 0, 1);
    scheduleAnimation();
    lastWheel = performance.now();
    recentPeak = Math.max(recentPeak * .9, Math.abs(delta));
    return;
  }
  const now = performance.now();
  const newGesture = now - lastWheel > 180 || Math.abs(delta) > Math.max(14, 1.8 * recentPeak) || now - lastStep > 1500;
  recentPeak = Math.max(recentPeak * .9, Math.abs(delta));
  lastWheel = now;
  if (newGesture && Math.abs(delta) > 8) requestStep(delta > 0 ? 1 : -1);
}

function handleKey(event) {
  const down = ["ArrowDown", "PageDown", " "].includes(event.key);
  const up = ["ArrowUp", "PageUp"].includes(event.key);
  if (!down && !up) {
    if (event.key === "Escape") closeMenu();
    return;
  }
  event.preventDefault();
  const direction = down ? 1 : -1;
  if (T === 0 && Tt === 0) {
    heroTarget = clamp(heroTarget + direction * .16, 0, 1);
    scheduleAnimation();
  }
  else requestStep(direction);
}

function handleTouchStart(event) {
  if (event.target.closest("button, a")) return;
  touchStartY = event.touches[0].clientY;
  touchTotal = 0;
}
function handleTouchMove(event) {
  if (touchStartY === null) return;
  event.preventDefault();
  const y = event.touches[0].clientY;
  const delta = touchStartY - y;
  touchStartY = y;
  if (T === 0 && Tt === 0) {
    heroTarget = clamp(heroTarget + delta * 2.4 / 2400, 0, 1);
    scheduleAnimation();
  }
  else {
    touchTotal += delta;
    if (Math.abs(touchTotal) >= 70) {
      requestStep(touchTotal > 0 ? 1 : -1);
      touchTotal = 0;
    }
  }
}
function handleTouchEnd() { touchStartY = null; touchTotal = 0; }

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

function openMenu() {
  $("#menuPanel").classList.add("is-open");
  $("#menuPanel").setAttribute("aria-hidden", "false");
  $("#menuToggle").setAttribute("aria-expanded", "true");
}
function closeMenu() {
  $("#menuPanel").classList.remove("is-open");
  $("#menuPanel").setAttribute("aria-hidden", "true");
  $("#menuToggle").setAttribute("aria-expanded", "false");
}

function updateHero() {
  if (T === 0 && Tt === 0) {
    const progress = 1 - Math.exp(-7 * dt);
    heroP += (heroTarget - heroP) * progress;
    if (Math.abs(heroTarget - heroP) < .001) heroP = heroTarget;
    if (heroTarget >= 1 && heroP > .985) {
      transitionFrom = T;
      transitionStartedAt = performance.now();
      transitionDurationMs = transitionDuration(0, 1) * 1000;
      Tt = 1;
      lastStep = performance.now();
      currentVideo?.pause();
      updateAnnouncement(1);
    } else {
      setHeroFrame(heroP);
    }
  }
}

let dt = 0;
function updateBackground() {
  let color = "#ded5c4";
  if (T > .45 && T <= 1) color = "#f6f3ee";
  else if (T > 1 && T <= 2.35) color = "#eee8dc";
  else if (T > 2.35 && T <= 8.45) color = "#17130a";
  else if (T > 8.45) color = "#e7dfd2";
  if (color !== lastStageColor) {
    bg.style.backgroundColor = color;
    lastStageColor = color;
  }
}

function updateDissolves() {
  const centerY = innerHeight * (isPortraitMobile() ? .4 : .455);
  const whiteP = easeInOutCubic(seg(T, 0, .45));
  const darkP = easeInOutCubic(seg(T, 2, 2.35));
  const creamP = easeInOutCubic(seg(T, 8, 8.45));
  const aP = T <= .45 ? whiteP : T <= 2.35 ? darkP : 0;
  const aColor = T <= .45 ? "#f6f3ee" : "#17130a";
  renderDissolve(canvasA, dissolves.a, aP, aColor, innerWidth / 2, centerY, "a");
  renderDissolve(canvasB, dissolves.b, creamP, "#e7dfd2", innerWidth / 2, centerY, "b");
}

function setReveal(element, progress, distance = 14, blur = 0) {
  const eased = easeOutCubic(clamp(progress, 0, 1));
  element.style.opacity = String(eased);
  element.style.filter = blur ? `blur(${(1 - eased) * blur}px)` : "none";
  const centered = element.matches("#orbit h1, .orbit-subtitle, #car h2, .car-subtitle, .controls");
  element.style.transform = `${centered ? "translateX(-50%) " : ""}translateY(${(1 - eased) * distance}px)`;
}

function updateOrbit(timeSeconds) {
  const visible = T > 1 && T < 2.35;
  orbit.style.visibility = visible ? "visible" : "hidden";
  orbit.style.opacity = visible ? String(1 - seg(T, 2, 2.2)) : "0";
  const layout = orbitLayout;
  if (!layout) return;
  const title = $("#orbit h1");
  const subtitle = $(".orbit-subtitle");
  const titleP = seg(T, 1.05, 1.5);
  setReveal(title, titleP, 10, 10);
  setReveal(subtitle, seg(T, 1.12, 1.55), 8, 8);
  layout.callouts.forEach((el, i) => {
    const p = seg(T, 1.22 + .12 * i, 1.48 + .12 * i);
    el.style.opacity = String(easeOutCubic(p));
    el.style.filter = `blur(${(1 - p) * 6}px)`;
  });
  const rotations = [14, -22, 8, -12, 18];
  layout.chunks.forEach((el, i) => {
    const p = seg(T, 1.12 + .05 * i, 1.35 + .05 * i);
    el.style.opacity = String(easeOutCubic(p));
    const bob = reduceMotion ? 0 : Math.sin(2.1 * timeSeconds + 1.7 * i) * 4;
    const idleRotation = reduceMotion ? 0 : Math.sin(1.6 * timeSeconds + i) * 4;
    el.style.transform = `translate(-50%, -50%) translateY(${bob}px) rotate(${rotations[i] + idleRotation}deg) scale(${lerp(.6, 1, easeOutBack(p, 1.6))})`;
  });
  orbitBack.style.opacity = String(easeOutCubic(seg(T, 1.1, 1.4)) * (1 - seg(T, 2, 2.2)));
}

function updateCarousel() {
  const visible = T > 2.3 && T < 8.5;
  car.style.visibility = visible ? "visible" : "hidden";
  const fadeOut = 1 - seg(T, 8, 8.25);
  car.style.opacity = visible ? String(fadeOut) : "0";
  const title = $("#car h2");
  const sub = $(".car-subtitle");
  setReveal(title, seg(T, 2.55, 2.95) * fadeOut, 14, 6);
  setReveal(sub, seg(T, 2.6, 3) * fadeOut, 14, 0);
  const k = Math.min(Math.floor(Math.max(0, T - 3)), 4);
  const frac = T >= 8 ? 1 : clamp(T - 3 - k, 0, 1);
  const position = T >= 8 ? 5 : k + easeOutQuart(frac);
  const nearest = clamp(Math.round(position), 0, 5);
  const flavour = flavours[nearest];
  const textOpacity = seg(T, 2.65, 3) * fadeOut * (1 - Math.sin(Math.PI * frac));
  if ($("#flavourName").textContent !== flavour.name) $("#flavourName").textContent = flavour.name;
  $("#flavourName").style.color = flavour.ink;
  $("#flavourName").style.opacity = String(textOpacity);
  $("#flavourName").style.filter = `blur(${(1 - textOpacity) * 4}px)`;
  if ($("#flavourDescription").textContent !== flavour.description) $("#flavourDescription").textContent = flavour.description;
  $("#flavourDescription").style.opacity = String(textOpacity);
  $("#flavourDescription").style.pointerEvents = T >= 3 && T <= 8 ? "auto" : "none";
  const controlsP = seg(T, 2.7, 3.05) * fadeOut;
  setReveal($(".controls"), controlsP, 14, 0);
  $(".controls").style.pointerEvents = T >= 3 && T <= 8 ? "auto" : "none";
  const firstIndex = Math.floor(position);
  const secondIndex = Math.min(5, Math.ceil(position));
  const mix = position - Math.floor(position);
  const firstGlow = flavourGlowColors[firstIndex];
  const secondGlow = flavourGlowColors[secondIndex];
  const glow = firstGlow.map((channel, index) => Math.round(lerp(channel, secondGlow[index], mix)));
  const glowElement = $("#glow");
  const glowStyle = `radial-gradient(closest-side, #${glow.map((channel) => channel.toString(16).padStart(2, "0")).join("")}, transparent)`;
  if (glowElement.style.background !== glowStyle) glowElement.style.background = glowStyle;
  if (glowElement.style.width !== `${Math.max(120, innerWidth * .38)}px`) glowElement.style.width = `${Math.max(120, innerWidth * .38)}px`;
  if (glowElement.style.height !== `${Math.max(50, innerHeight * .11)}px`) glowElement.style.height = `${Math.max(50, innerHeight * .11)}px`;
  if (glowElement.style.left !== `${innerWidth / 2}px`) glowElement.style.left = `${innerWidth / 2}px`;
  if (glowElement.style.top !== `${innerHeight * .66}px`) glowElement.style.top = `${innerHeight * .66}px`;
  if (glowElement.style.transform !== "translate(-50%, -50%)") glowElement.style.transform = "translate(-50%, -50%)";
  const glowOpacity = String(seg(T, 2.5, 3) * (1 - seg(T, 8, 8.3)) * .8);
  if (glowElement.style.opacity !== glowOpacity) glowElement.style.opacity = glowOpacity;
}

function updateStory() {
  const visible = T > 8.4;
  story.style.visibility = visible ? "visible" : "hidden";
  story.style.opacity = String(easeOutCubic(seg(T, 8.45, 8.7)));
  storyUI.style.visibility = visible ? "visible" : "hidden";
  storyUI.style.opacity = visible ? "1" : "0";
  if (T > 8.4 && storyVid.dataset.started !== "true") {
    storyVid.dataset.started = "true";
    storyVid.src = mediaUrl(ASSETS.story);
    storyVid.play().catch((error) => console.info("Story video is unavailable; its poster remains visible.", error));
  } else if (T <= 8.4 && storyVid.dataset.started === "true") {
    storyVid.pause();
    storyVid.dataset.started = "false";
  }
  const elements = [$(".story-copy h2"), $(".story-script"), $(".story-paragraph"), $(".story-rule"), ...document.querySelectorAll(".stats div"), $("#shopNow")];
  elements.forEach((element, index) => {
    const p = seg(T, 8.55 + .035 * index, 8.8 + .03 * index);
    setReveal(element, p, index === 0 ? 0 : 16, index === 0 ? 10 : 0);
  });
}

function worldPerPixel() {
  return 2 * 10 * Math.tan(THREE.MathUtils.degToRad(9)) / innerHeight;
}
function poseForState(state) {
  const mobile = isPortraitMobile();
  const u = mobile ? Math.min(innerWidth / 390, innerHeight / 844) : Math.min(innerWidth / 1440, innerHeight / 900);
  const centerY = innerHeight * (mobile ? .43 : .45);
  const heroHeight = innerHeight * (mobile ? .42 : .5);
  const orbitHeight = (mobile ? 210 : 420) * u;
  const carHeight = (mobile ? 230 : 340) * u;
  let pose = { x: innerWidth / 2, y: centerY, h: carHeight, rz: 0 };
  if (state <= 1) pose = { x: innerWidth * .4995, y: innerHeight * .67, h: heroHeight, rz: 0 };
  else if (state <= 2) {
    const t = easeInOutCubic(seg(state, 1, 1.4));
    pose = { x: lerp(innerWidth * .4995, innerWidth / 2, t), y: lerp(innerHeight * .67, innerHeight * (mobile ? .4 : .455), t), h: lerp(heroHeight, orbitHeight, t), rz: lerp(0, -15, t) };
  } else if (state < 3) {
    const t = easeInOutCubic(seg(state, 2.2, 2.8));
    pose = { x: innerWidth / 2, y: lerp(innerHeight * (mobile ? .4 : .455), centerY, t), h: lerp(orbitHeight, carHeight, t), rz: lerp(-15, 0, t) };
  }
  return pose;
}

function updateJars() {
  if (!renderer || !scene || !camera) {
    const pose = poseForState(T);
    fallbackJar.classList.toggle("is-visible", T > .45 && T < 8.45);
    fallbackJar.style.left = `${pose.x}px`;
    fallbackJar.style.top = `${pose.y}px`;
    fallbackJar.style.setProperty("--jar-scale", "1");
    fallbackJar.style.setProperty("--jar-tilt", `${pose.rz}deg`);
    return;
  }
  const transition = T <= 2 ? T : T;
  const mobile = isPortraitMobile();
  const u = mobile ? Math.min(innerWidth / 390, innerHeight / 844) : Math.min(innerWidth / 1440, innerHeight / 900);
  const centerPose = poseForState(transition);
  const carY = innerHeight * (mobile ? .43 : .45);
  const carHeight = (mobile ? 230 : 340) * u;
  const inCarousel = T >= 2.3 && T <= 8.45;
  const k = Math.min(Math.floor(Math.max(0, T - 3)), 4);
  const frac = T >= 8 ? 1 : clamp(T - 3 - k, 0, 1);
  const pos = T >= 8 ? 5 : k + easeOutQuart(frac);
  let anyVisible = false;
  for (let i = 0; i < flavours.length; i++) {
    const root = jarGroups[i];
    if (!root || !root.userData.warmed) continue;
    let x = centerPose.x;
    let y = centerPose.y;
    let height = centerPose.h;
    let rotation = centerPose.rz;
    let dim = 1;
    let spin = 0;
    if (inCarousel) {
      const d = i - pos;
      const abs = Math.abs(d);
      const slots = mobile ? [0, .62, 1.05, 1.4, 1.7, 2] : [0, .17, .29, .39, .475, .55];
      const slot = slots[Math.min(5, Math.floor(abs))];
      const nextSlot = slots[Math.min(5, Math.ceil(abs))];
      const offset = lerp(slot, nextSlot, abs - Math.floor(abs)) * (mobile ? .55 * innerWidth : innerWidth);
      const scaleStops = [1, .68, .64, .6, .57, .54];
      const scale = lerp(scaleStops[Math.min(5, Math.floor(abs))], scaleStops[Math.min(5, Math.ceil(abs))], abs - Math.floor(abs));
      x = innerWidth / 2 + Math.sign(d) * offset;
      y = carY - (1 - scale) * carHeight * .06;
      height = carHeight * scale;
      rotation = -Math.sign(d) * (12 * Math.min(abs, 1) + 2 * Math.max(abs - 1, 0));
      dim = Math.max(.18, lerp(1, .3, clamp(abs, 0, 1)) - .04 * Math.max(abs - 1, 0));
      spin = -Math.PI * 2 * (1 - easeOutQuart(frac)) - clamp(d * .22, -.5, .5);
      if (Math.abs(d) < .5) rotation += Math.sin(Math.PI * 2 * frac) * (1 - frac) * 5;
      if (T < 3) {
        const entry = easeOutQuart(seg(T, 2.3 + .06 * i, 3));
        x = lerp(innerWidth * 1.25, innerWidth / 2 + Math.sign(d) * offset, entry);
        spin += (1 - entry) * Math.PI * 2;
        dim = lerp(.35, dim, entry);
      }
    }
    if (T <= .45) {
      root.visible = false;
      continue;
    }
    if (T > 8.45) {
      root.visible = false;
      continue;
    }
    root.position.set((x - innerWidth / 2) * worldPerPixel(), (innerHeight / 2 - y) * worldPerPixel(), 0);
    root.scale.setScalar(height * worldPerPixel());
    root.rotation.set(0, spin, THREE.MathUtils.degToRad(rotation));
    if (root.userData.lastDim !== dim) {
      root.traverse((node) => {
        if (!node.isMesh) return;
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((material) => {
          if (material.userData.baseColor) material.color.copy(material.userData.baseColor).multiplyScalar(dim);
        });
      });
      root.userData.lastDim = dim;
    }
    root.visible = (i === 0 && T <= 3) || inCarousel;
    anyVisible ||= root.visible;
  }
  const activeIndex = clamp(Math.round(pos), 0, 5);
  const fallbackVisible = !jarGroups[activeIndex] && T > .45 && T < 8.45;
  fallbackJar.classList.toggle("is-visible", fallbackVisible);
  const active = flavours[activeIndex];
  fallbackJar.style.left = `${centerPose.x}px`;
  fallbackJar.style.top = `${centerPose.y}px`;
  fallbackJar.style.setProperty("--jar-scale", inCarousel ? String(lerp(1, .66, Math.min(1, Math.abs(pos))) * .8) : "1");
  fallbackJar.style.setProperty("--jar-tilt", `${inCarousel ? (pos < 2 ? -10 : 10) : centerPose.rz}deg`);
  const lidProgress = easeOutBack(seg(T, .45, .85), 1.15);
  fallbackJar.style.setProperty("--lid-offset", `${T < 1 ? -(1 - lidProgress) * innerHeight * .55 : 0}px`);
  const label = $(".jar-label span");
  const labelText = active.name === "Gula Melaka" ? "GULA MELAKA" : active.name.toUpperCase();
  if (label.textContent !== labelText) label.textContent = labelText;
  $("#gl").style.visibility = anyVisible ? "visible" : "hidden";
  if (anyVisible && !(T === 2 && Tt === 2 && lastRenderedState === 2)) {
    renderer.render(scene, camera);
    lastRenderedState = T;
  }
}

function animate(now) {
  animationFrame = 0;
  dt = Math.min(.1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  updateHero();
  if (T !== Tt) {
    const progress = clamp((now - transitionStartedAt) / transitionDurationMs, 0, 1);
    T = lerp(transitionFrom, Tt, easeInOutCubic(progress));
    if (progress === 1) T = Tt;
  }
  if (!threeStarted && T >= 1) initThree();
  updateBackground();
  updateDissolves();
  updateOrbit(now / 1000);
  updateCarousel();
  updateStory();
  updateJars();
  const heroVisible = T < .45;
  heroImg.classList.toggle("is-visible", heroVisible && (!currentVideo || currentVideo.readyState < 2));
  if (!heroVisible) {
    heroA.classList.remove("is-visible");
    heroB.classList.remove("is-visible");
  }
  nav.style.opacity = String(1 - seg(T, 0, .3));
  hint.style.opacity = T === 0 ? String(.6 * (1 - seg(heroP, 0, .06))) : "0";
  if (T === Tt && queuedStep && now - lastStep >= (T >= 3 && T <= 8 ? 1100 : 350)) {
    const queued = queuedStep;
    queuedStep = 0;
    requestStep(queued);
  }
  if (animationIsActive()) scheduleAnimation();
}

function bindEvents() {
  stage.addEventListener("wheel", handleWheel, { passive: false });
  window.addEventListener("keydown", handleKey);
  stage.addEventListener("touchstart", handleTouchStart, { passive: true });
  stage.addEventListener("touchmove", handleTouchMove, { passive: false });
  stage.addEventListener("touchend", handleTouchEnd, { passive: true });
  window.addEventListener("resize", resize);
  $("#prevFlavour").addEventListener("click", () => { if (T >= 3 && T <= 8 && T === Tt) requestStep(-1); });
  $("#nextFlavour").addEventListener("click", () => { if (T >= 3 && T <= 8 && T === Tt) requestStep(1); });
  $("#addToBasket").addEventListener("click", () => showToast(`${flavours[clamp(Math.round(T - 3), 0, 5)].name} added to your basket.`));
  $("#shopNow").addEventListener("click", () => {
    T = Tt = 3;
    transitionFrom = T;
    updateAnnouncement(3);
    showToast("Choose a flavour to add to your basket.");
    scheduleAnimation();
  });
  $("#menuToggle").addEventListener("click", () => $("#menuPanel").classList.contains("is-open") ? closeMenu() : openMenu());
  $("#menuPanel").addEventListener("click", (event) => {
    const button = event.target.closest("[data-go]");
    if (!button) return;
    T = Tt = Number(button.dataset.go);
    transitionFrom = T;
    if (T === 0) heroP = heroTarget = 0;
    updateAnnouncement(T);
    closeMenu();
    scheduleAnimation();
  });
  heroA.addEventListener("error", () => {
    if (heroA.dataset.fallback !== "true") {
      heroA.dataset.fallback = "true";
      heroA.src = mediaUrl(ASSETS.fallbackA);
    }
  });
  heroB.addEventListener("error", () => {
    if (heroB.dataset.fallback !== "true") {
      heroB.dataset.fallback = "true";
      heroB.src = mediaUrl(ASSETS.fallbackB);
    }
  });
  heroImg.addEventListener("error", () => heroImg.classList.remove("is-visible"));
}

resize();
bindEvents();
scheduleAnimation();
document.fonts.ready.then(() => {
  layoutOrbit();
  scheduleAnimation();
});
