const squishBall = document.querySelector("#squishBall");
const squishMessage = document.querySelector("#squishMessage");
const continueButton = document.querySelector("#continueButton");
const enterButton = document.querySelector("#enterButton");
const musicToggle = document.querySelector("#musicToggle");
const bgmAudio = document.querySelector("#bgmAudio");
const cursorGlow = document.querySelector("#cursorGlow");
const logList = document.querySelector("#logList");
const bloomField = document.querySelector("#bloomField");
const secretStar = document.querySelector("#secretStar");
const knownTime = document.querySelector("#knownTime");
const weatherText = document.querySelector("#weatherText");
const chatConsole = document.querySelector("#chatConsole");
const miniMapLinks = document.querySelectorAll(".mini-map a");
const toast = document.querySelector("#toast");

const knownStart = new Date(Date.now() - (5 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000 + 21 * 60 * 1000));
const messages = [
  "今天开心一点了吗",
  "检测到可爱生物靠近",
  "想继续和你聊天",
  "这里暂时只对你开放",
  "今天也辛苦啦",
  "聊天欲望持续上升中",
];

let activePointer = null;
let toastTimer;
let messageIndex = 0;
let audioContext = null;
let masterGain = null;
let musicTimer = null;
let padNodes = [];
let musicPlaying = false;
let usingAudioFile = false;
let lastFlowerTime = 0;
let longPressTimer = null;

updateKnownTime();
updateWeather();
window.setInterval(updateKnownTime, 30000);

enterButton.addEventListener("click", () => {
  startMusic();
});

musicToggle.addEventListener("click", () => {
  if (musicPlaying) {
    stopMusic();
  } else {
    startMusic();
  }
});

secretStar.addEventListener("click", () => {
  showToast("这里本来什么都没有。直到你出现。");
  spawnFlower(
    bloomField.clientWidth * 0.5,
    bloomField.clientHeight * 0.42,
    true,
  );
});

squishBall.addEventListener("pointerdown", (event) => {
  activePointer = event.pointerId;
  squishBall.setPointerCapture(activePointer);
  setBallShape(1.14, 0.86, -4);

  longPressTimer = window.setTimeout(() => {
    showToast("你已经解锁隐藏区域。");
    document.querySelector("#locked").scrollIntoView({ behavior: "smooth" });
  }, 900);
});

squishBall.addEventListener("pointermove", (event) => {
  if (event.pointerId !== activePointer) {
    return;
  }

  const rect = squishBall.getBoundingClientRect();
  const offsetX = (event.clientX - rect.left) / rect.width - 0.5;
  const offsetY = (event.clientY - rect.top) / rect.height - 0.5;

  setBallShape(1 + Math.abs(offsetX) * 0.26, 1 - Math.abs(offsetY) * 0.18, offsetX * 12);
});

squishBall.addEventListener("pointerup", releaseBall);
squishBall.addEventListener("pointercancel", releaseBall);
squishBall.addEventListener("click", () => {
  squishMessage.textContent = messages[messageIndex % messages.length];
  messageIndex += 1;
  setBallShape(0.92, 1.1, 0);
  window.setTimeout(() => setBallShape(1, 1, 0), 160);
});

continueButton.addEventListener("click", () => {
  showToast("申请已提交：等待对方慢慢批准。");
});

window.addEventListener("pointermove", (event) => {
  document.body.classList.add("has-pointer");
  cursorGlow.style.transform = `translate(${event.clientX - 160}px, ${event.clientY - 160}px)`;
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) {
      return;
    }

    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      entry.target.classList.add("visible");
      if (entry.target.id === "logs") {
        logList.classList.add("is-typing");
      }
      if (entry.target.id === "chat") {
        chatConsole.classList.add("visible");
      }
      revealObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.22 },
);

document.querySelectorAll(".reveal").forEach((section) => {
  revealObserver.observe(section);
});

const mapObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      miniMapLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
      });
    });
  },
  { threshold: 0.42 },
);

document.querySelectorAll("#logs, #bloom, #squish, #chat, #locked").forEach((section) => {
  mapObserver.observe(section);
});

bloomField.addEventListener("pointermove", (event) => {
  const now = Date.now();
  if (now - lastFlowerTime < 120) {
    return;
  }

  lastFlowerTime = now;
  const rect = bloomField.getBoundingClientRect();
  spawnFlower(event.clientX - rect.left, event.clientY - rect.top);
});

const bloomObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      growStarterFlowers();
      bloomObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.35 },
);

bloomObserver.observe(bloomField);

function releaseBall(event) {
  if (event.pointerId !== activePointer) {
    return;
  }

  clearTimeout(longPressTimer);
  activePointer = null;
  setBallShape(1, 1, 0);
}

function setBallShape(scaleX, scaleY, rotate) {
  squishBall.style.setProperty("--scale-x", scaleX);
  squishBall.style.setProperty("--scale-y", scaleY);
  squishBall.style.setProperty("--rotate", `${rotate}deg`);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function updateKnownTime() {
  const diff = Date.now() - knownStart.getTime();
  const minutes = Math.floor(diff / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  knownTime.textContent = `${days}天 ${String(hours).padStart(2, "0")}小时 ${String(mins).padStart(2, "0")}分钟`;
}

function updateWeather() {
  const hour = new Date().getHours();
  if (hour >= 22 || hour < 6) {
    document.body.classList.add("night-safehouse");
    weatherText.textContent = "深夜安全屋已开启";
    return;
  }

  if (hour >= 18) {
    weatherText.textContent = "微风 · 适合继续聊天";
    return;
  }

  weatherText.textContent = "好感度天气稳定上升中";
}

function growStarterFlowers() {
  const rect = bloomField.getBoundingClientRect();
  const points = [
    [0.18, 0.7],
    [0.34, 0.54],
    [0.5, 0.66],
    [0.68, 0.48],
    [0.82, 0.68],
  ];

  points.forEach(([x, y], index) => {
    window.setTimeout(() => {
      spawnFlower(rect.width * x, rect.height * y, true);
    }, index * 260);
  });
}

function spawnFlower(x, y, gentle = false) {
  const flower = document.createElement("span");
  const size = gentle ? random(24, 42) : random(18, 34);
  const driftX = random(-44, 44);
  const driftY = random(-52, -16);
  const palette = Math.random() > 0.45
    ? ["rgba(255, 232, 163, 0.95)", "rgba(168, 216, 234, 0.9)"]
    : ["rgba(168, 216, 234, 0.95)", "rgba(255, 232, 163, 0.9)"];

  flower.className = "flower";
  flower.style.setProperty("--x", `${x}px`);
  flower.style.setProperty("--y", `${y}px`);
  flower.style.setProperty("--size", `${size}px`);
  flower.style.setProperty("--rotate", `${random(0, 180)}deg`);
  flower.style.setProperty("--drift-x", `${driftX}px`);
  flower.style.setProperty("--drift-y", `${driftY}px`);
  flower.style.setProperty("--petal", palette[0]);
  flower.style.setProperty("--core", palette[1]);

  bloomField.appendChild(flower);
  flower.addEventListener("animationend", () => flower.remove(), { once: true });
  spawnFlowerParticles(x, y);
}

function spawnFlowerParticles(x, y) {
  for (let index = 0; index < 5; index += 1) {
    const particle = document.createElement("span");
    particle.className = "flower-particle";
    particle.style.setProperty("--x", `${x}px`);
    particle.style.setProperty("--y", `${y}px`);
    particle.style.setProperty("--px", `${random(-58, 58)}px`);
    particle.style.setProperty("--py", `${random(-70, 18)}px`);
    bloomField.appendChild(particle);
    particle.addEventListener("animationend", () => particle.remove(), { once: true });
  }
}

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function startMusic() {
  if (musicPlaying) {
    return;
  }

  playAudioFile()
    .then((played) => {
      if (played) {
        usingAudioFile = true;
        setMusicState(true);
        return;
      }

      startGeneratedMusic();
    })
    .catch(() => {
      startGeneratedMusic();
    });
}

function startGeneratedMusic() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;

  if (!AudioContext || musicPlaying) {
    return;
  }

  audioContext ||= new AudioContext();
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  masterGain = audioContext.createGain();
  masterGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  masterGain.gain.exponentialRampToValueAtTime(0.16, audioContext.currentTime + 0.8);
  masterGain.connect(audioContext.destination);

  startPad();
  playMelody();
  musicTimer = window.setInterval(playMelody, 7600);

  usingAudioFile = false;
  setMusicState(true);
}

function stopMusic() {
  if (usingAudioFile) {
    bgmAudio.pause();
    bgmAudio.currentTime = 0;
    usingAudioFile = false;
    setMusicState(false);
    return;
  }

  clearInterval(musicTimer);
  musicTimer = null;

  if (masterGain) {
    masterGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.16);
  }

  window.setTimeout(() => {
    padNodes.forEach((node) => {
      if (typeof node.stop === "function") {
        node.stop();
      }
      if (typeof node.disconnect === "function") {
        node.disconnect();
      }
    });

    if (masterGain) {
      masterGain.disconnect();
    }

    padNodes = [];
    masterGain = null;
  }, 260);

  setMusicState(false);
}

async function playAudioFile() {
  if (!bgmAudio) {
    return false;
  }

  bgmAudio.volume = 0.46;
  await bgmAudio.play();
  return true;
}

function setMusicState(playing) {
  musicPlaying = playing;
  musicToggle.textContent = playing ? "BGM On" : "BGM Off";
  musicToggle.setAttribute("aria-pressed", String(playing));
}

function startPad() {
  const padFrequencies = [164.81, 196, 246.94];
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 620;
  filter.connect(masterGain);
  padNodes.push(filter);

  padFrequencies.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = index === 1 ? "triangle" : "sine";
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.045;

    oscillator.connect(gain);
    gain.connect(filter);
    oscillator.start();
    padNodes.push(oscillator, gain);
  });
}

function playMelody() {
  const sequence = [
    { note: 392, time: 0 },
    { note: 329.63, time: 0.62 },
    { note: 369.99, time: 1.24 },
    { note: 293.66, time: 2.1 },
    { note: 329.63, time: 3.0 },
    { note: 246.94, time: 4.05 },
  ];

  sequence.forEach(({ note, time }) => {
    playNote(note, audioContext.currentTime + time, 0.42);
  });
}

function playNote(frequency, start, duration) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  filter.type = "lowpass";
  filter.frequency.value = 1200;

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.18, start + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.08);
}
