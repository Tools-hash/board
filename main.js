(function(){
'use strict';
const RESPONSES = {
  cryptic: [
    "THEY KNOW YOUR NAME",
    "DO NOT LOOK BEHIND YOU",
    "THREE REMAIN",
    "THE DOOR WAS NEVER CLOSED",
    "YOU BROUGHT IT WITH YOU",
    "ASK THE CHILD",
    "GRAVE GRAVE GRAVE",
    "PLEASE HELP",
    "I KNOW YOU",
    "HELL",
    "THEY KILLED MY FAMILY",
    "THE WALL",
    "SEVENTEEN YEARS",
    "IT WATCHES FROM BELOW",
    "NOT ALONE",
    "THE NAME ON THE WALL",
    "LEAVE BEFORE MIDNIGHT",
    "ONE OF YOU IS NOT REAL",
    "I HAVE ALWAYS BEEN HERE",
    "STOP ASK ME ABOUT THAT",
    "THE MIRROR SHOWS THE TRUTH",
  ],
  direct: [
    "YES",
    "NO",
    "MAYBE",
    "SOON",
    "NEVER",
    "BEWARE",
    "HELP ME",
    "RUN",
    "STAY",
    "GOODBYE",
  ],
  entity: [
    "MY NAME IS ELARA",
    "THEY CALL ME THE WATCHER",
    "I WAS HERE IN 1887",
    "I DIED IN THOSE PLACE!",
    "MY NAME DIED WITH ME",
    "CALL ME WHAT YOU WILL",
    "HELL WAS TAKEN MY SOUL",
  ],
  warning: [
    "CLOSE THE BOARD",
    "SOMETHING ELSE IS HERE",
    "DO NOT CONTINUE",
    "IT IS LISTENING",
    "STOP ASKING",
    "YOU HAVE GONE TOO FAR",
  ],
};

function pickResponse() {
  const sessionCount = state.questionCount;
  let pool;
  if (sessionCount <= 2) {
    pool = [...RESPONSES.direct, ...RESPONSES.cryptic];
  } else if (sessionCount <= 5) {
    pool = [...RESPONSES.cryptic, ...RESPONSES.entity];
  } else {
    pool = [...RESPONSES.cryptic, ...RESPONSES.warning, ...RESPONSES.entity];
  }
  if (Math.random() < 0.15) pool = RESPONSES.direct;
  return pool[Math.floor(Math.random() * pool.length)];
}

const state = {
  phase: 'ritual',
  isAnimating: false,
  questionCount: 0,
  currentResponse: '',
  boardRect: null,
  planchetteX: 0,
  planchetteY: 0,
  targetX: 0,
  targetY: 0,
};

const spiritCanvas = document.getElementById('spiritCanvas');
const sCtx = spiritCanvas.getContext('2d');
let particles = [];

function resizeSpiritCanvas() {
  spiritCanvas.width = window.innerWidth;
  spiritCanvas.height = window.innerHeight;
}

function spawnParticle(x, y) {
  particles.push({
    x, y,
    vx: (Math.random() - 0.5) * 1.2,
    vy: -0.5 - Math.random() * 1.5,
    life: 1,
    decay: 0.008 + Math.random() * 0.015,
    r: 1 + Math.random() * 3,
    color: Math.random() < 0.6 ? '#a78bfa' : '#c8922a',
  });
}

function drawParticles() {
  sCtx.clearRect(0, 0, spiritCanvas.width, spiritCanvas.height);
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy -= 0.02;
    p.life -= p.decay;

    sCtx.beginPath();
    sCtx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
    sCtx.fillStyle = p.color + Math.floor(p.life * 200).toString(16).padStart(2,'0');
    sCtx.shadowBlur = 8;
    sCtx.shadowColor = p.color;
    sCtx.fill();
    sCtx.shadowBlur = 0;
  });
}

function buildBoard() {
  const rows = [
    'ABCDEFGHIJ',
    'KLMNOPQRST',
    'UVWXYZ'
  ];

  const lrDiv = document.getElementById('letterRows');
  rows.forEach(row => {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'letter-row';
    [...row].forEach(ch => {
      const btn = document.createElement('div');
      btn.className = 'letter-btn';
      btn.textContent = ch;
      btn.dataset.char = ch;
      rowDiv.appendChild(btn);
    });
    lrDiv.appendChild(rowDiv);
  });

  const nrDiv = document.getElementById('numberRow');
  '1234567890'.split('').forEach(n => {
    const btn = document.createElement('div');
    btn.className = 'number-btn';
    btn.textContent = n;
    btn.dataset.char = n;
    nrDiv.appendChild(btn);
  });
}

function getCharPos(ch) {
  const board = document.getElementById('theBoard');
  const boardRect = board.getBoundingClientRect();
  const el = board.querySelector(`[data-char="${ch}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return {
    x: r.left - boardRect.left + r.width / 2,
    y: r.top - boardRect.top + r.height / 2,
  };
}

function getSpecialPos(special) {
  const board = document.getElementById('theBoard');
  const boardRect = board.getBoundingClientRect();
  if (special === 'YES') return { x: boardRect.width * 0.12, y: boardRect.height * 0.12 };
  if (special === 'NO')  return { x: boardRect.width * 0.88, y: boardRect.height * 0.12 };
  return { x: boardRect.width / 2, y: boardRect.height / 2 };
}

const planchette = document.getElementById('planchette');
let animFrame = null;
let plX = 0, plY = 0;

function initPlanchette() {
  const board = document.getElementById('theBoard');
  const bRect = board.getBoundingClientRect();
  const plRect = planchette.getBoundingClientRect();
  plX = bRect.width / 2 - plRect.width / 2;
  plY = bRect.height / 2 - plRect.height / 2 + 20;
  setPlanchettePos(plX, plY);
}

function setPlanchettePos(x, y) {
  planchette.style.left = x + 'px';
  planchette.style.top = y + 'px';
}

function moveTo(tx, ty, duration, onDone) {
  const startX = plX, startY = plY;
  const startTime = performance.now();

  const wobbleX = (Math.random() - 0.5) * 20;
  const wobbleY = (Math.random() - 0.5) * 20;

  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const ease = t < 0.5 ? 2*t*t : -1+(4-2*t)*t;

    const wobble = Math.sin(t * Math.PI);
    const cx = startX + (tx - startX) * ease + wobbleX * wobble * (1 - ease);
    const cy = startY + (ty - startY) * ease + wobbleY * wobble * (1 - ease);

    plX = cx; plY = cy;
    setPlanchettePos(cx, cy);

    const board = document.getElementById('theBoard');
    const bRect = board.getBoundingClientRect();
    const px = bRect.left + cx + planchette.offsetWidth / 2;
    const py = bRect.top + cy + planchette.offsetHeight / 2;
    if (Math.random() < 0.3) spawnParticle(px, py);

    if (t < 1) {
      animFrame = requestAnimationFrame(step);
    } else {
      if (onDone) onDone();
    }
  }

  if (animFrame) cancelAnimationFrame(animFrame);
  animFrame = requestAnimationFrame(step);
}

let highlightTimeout = null;

function highlightChar(ch) {
  document.querySelectorAll('.highlighted').forEach(el => el.classList.remove('highlighted'));
  const board = document.getElementById('theBoard');
  const el = board.querySelector(`[data-char="${ch}"]`);
  if (el) el.classList.add('highlighted');

  if (highlightTimeout) clearTimeout(highlightTimeout);
  highlightTimeout = setTimeout(() => {
    document.querySelectorAll('.highlighted').forEach(el => el.classList.remove('highlighted'));
  }, 600);
}

let msgQueue = [];
let typingTimer = null;
const msgContent = document.getElementById('msgContent');

function typeMessage(text, onDone) {
  if (typingTimer) clearTimeout(typingTimer);
  msgContent.textContent = '';
  let i = 0;

  function typeNext() {
    if (i < text.length) {
      msgContent.textContent += text[i];
      i++;
      typingTimer = setTimeout(typeNext, 60 + Math.random() * 40);
    } else {
      if (onDone) onDone();
    }
  }
  typeNext();
}

function spellOut(response, onComplete) {
  planchette.classList.add('active');
  msgContent.textContent = '';

  let chars = response === 'YES' || response === 'NO'
    ? [response]
    : response.split('');

  let charIndex = 0;
  let displayText = '';

  function nextChar() {
    if (charIndex >= chars.length) {
      const center = getSpecialPos('CENTER');
      const pW = planchette.offsetWidth, pH = planchette.offsetHeight;
      moveTo(center.x - pW/2, center.y - pH/2, 800, () => {
        planchette.classList.remove('active');
        if (onComplete) onComplete();
      });
      return;
    }

    const ch = chars[charIndex];
    charIndex++;

    if (ch === ' ') {
      displayText += ' ';
      msgContent.textContent = displayText;
      setTimeout(nextChar, 300);
      return;
    }

    let pos;
    if (ch === 'YES' || ch === 'NO') {
      pos = getSpecialPos(ch);
    } else {
      pos = getCharPos(ch);
    }

    if (!pos) {
      displayText += ch;
      msgContent.textContent = displayText;
      setTimeout(nextChar, 200);
      return;
    }

    const pW = planchette.offsetWidth, pH = planchette.offsetHeight;
    const targetX = pos.x - pW / 2;
    const targetY = pos.y - pH / 2;

    const dist = Math.hypot(targetX - plX, targetY - plY);
    const duration = 300 + dist * 0.8;

    moveTo(targetX, targetY, duration, () => {
      highlightChar(ch);
      displayText += ch;
      msgContent.textContent = displayText;
      playTick(ch);

      const pause = 180 + Math.random() * 200;
      setTimeout(nextChar, pause);
    });
  }

  nextChar();
}

let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playTick(ch) {
  try {
    const ac = getAudioCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const freq = ch.match(/[AEIOU]/) ? 480 : ch.match(/[0-9]/) ? 300 : 380;
    osc.frequency.value = freq + Math.random() * 40;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.06, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.00001, ac.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.1);
  } catch(e) {}
}

function playAmbient() {
  try {
    const ac = getAudioCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = 60;
    gain.gain.setValueAtTime(0, ac.currentTime);
    gain.gain.linearRampToValueAtTime(0.04, ac.currentTime + 0.5);
    gain.gain.linearRampToValueAtTime(0, ac.currentTime + 3);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 3.5);
  } catch(e) {}
}

function setPresence(level) {
  const overlay = document.getElementById('presenceOverlay');
  if (level === 0) {
    overlay.style.background = 'radial-gradient(ellipse at 50% 50%, rgba(167,139,250,0.0) 0%, transparent 100%)';
  } else if (level === 1) {
    overlay.style.background = 'radial-gradient(ellipse at 50% 50%, rgba(167,139,250,0.04) 0%, rgba(167,139,250,0.08) 100%)';
  } else {
    overlay.style.background = 'radial-gradient(ellipse at 50% 50%, rgba(167,139,250,0.08) 0%, rgba(167,139,250,0.15) 100%)';
  }
}

function askSpirits() {
  if (state.isAnimating || state.phase !== 'seance') return;
  state.isAnimating = true;
  state.questionCount++;

  const askBtn = document.getElementById('askBtn');
  askBtn.style.opacity = '0.3';
  askBtn.style.pointerEvents = 'none';

  document.getElementById('sessionStatus').textContent = 'SPIRIT IS RESPONDING...';
  setPresence(2);
  playAmbient();

  setTimeout(() => {
    const response = pickResponse();
    state.currentResponse = response;

    spellOut(response, () => {
      setPresence(1);
      state.isAnimating = false;
      askBtn.style.opacity = '1';
      askBtn.style.pointerEvents = 'auto';
      document.getElementById('sessionStatus').textContent = 'CHANNEL OPEN';

      if (RESPONSES.warning.includes(response)) {
        document.getElementById('seanceScreen').classList.add('shaking');
        setTimeout(() => document.getElementById('seanceScreen').classList.remove('shaking'), 500);
      }
    });
  }, 600);
}

function doGoodbye() {
  if (state.isAnimating) return;
  state.isAnimating = true;
  state.phase = 'goodbye';

  document.getElementById('askBtn').style.opacity = '0.2';
  document.getElementById('goodbyeBtn').style.opacity = '0.2';
  document.getElementById('sessionStatus').textContent = 'CLOSING CHANNEL...';

  spellOut('GOODBYE', () => {
    setPresence(0);

    setTimeout(() => {
      document.getElementById('seanceScreen').style.transition = 'opacity 2s';
      document.getElementById('seanceScreen').style.opacity = '0';

      setTimeout(() => {
        document.getElementById('seanceScreen').innerHTML = `
          <div style="text-align:center;padding:40px;">
            <div style="font-family:'UnifrakturMaguntia',cursive;font-size:clamp(24px,8vw,48px);color:#6a4a22;margin-bottom:20px;">The Board is Closed</div>
            <div style="font-family:'Crimson Text',serif;font-style:italic;font-size:16px;color:#3a2a18;max-width:320px;line-height:2;">
              The channel has been sealed.<br>May peace follow you from this place.
            </div>
          </div>`;
        document.getElementById('seanceScreen').style.opacity = '1';
      }, 2200);
    }, 1000);
  });
}

function spawnRitualParticles() {
  const container = document.getElementById('ritualParticles');
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'rp';
    const left = Math.random() * 100;
    const dur = 6 + Math.random() * 10;
    const delay = Math.random() * 8;
    const dx = (Math.random() - 0.5) * 80;
    p.style.cssText = `
      left: ${left}%;
      bottom: 0;
      animation-duration: ${dur}s;
      animation-delay: ${delay}s;
      --dx: ${dx}px;
      background: ${Math.random() < 0.5 ? '#c8922a' : '#a78bfa'};
    `;
    container.appendChild(p);
  }
}

function mainLoop() {
  drawParticles();
  requestAnimationFrame(mainLoop);
}

document.getElementById('openRitualBtn').addEventListener('click', () => {
  document.getElementById('warnScreen').style.display = 'flex';
});

document.getElementById('warnAcceptBtn').addEventListener('click', () => {
  document.getElementById('warnScreen').style.display = 'none';
  document.getElementById('ritualScreen').style.opacity = '0';

  setTimeout(() => {
    document.getElementById('ritualScreen').style.display = 'none';
    const ss = document.getElementById('seanceScreen');
    ss.style.display = 'flex';
    state.phase = 'seance';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        initPlanchette();
        setPresence(1);
        typeMessage('The spirits await your question...', () => {});
      });
    });
  }, 900);
});

document.getElementById('askBtn').addEventListener('click', askSpirits);
document.getElementById('goodbyeBtn').addEventListener('click', doGoodbye);

buildBoard();
spawnRitualParticles();
resizeSpiritCanvas();
window.addEventListener('resize', resizeSpiritCanvas);
mainLoop();

})();