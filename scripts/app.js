const moduleData = [
  {
    title: 'Foundations of Pitch',
    focus: 'Treble & bass clefs, ledger lines, octave numbers',
    level: 'Beginner',
    xp: 30,
    icon: '🎼'
  },
  {
    title: 'Scales & Modes',
    focus: 'Major, minor, modal flavors, scale degrees',
    level: 'Intermediate',
    xp: 45,
    icon: '🎹'
  },
  {
    title: 'Harmony Workshop',
    focus: 'Triads, sevenths, chord progressions, cadences',
    level: 'Intermediate',
    xp: 55,
    icon: '🎶'
  },
  {
    title: 'Rhythm Architects',
    focus: 'Subdivision, syncopation, odd meters, grooves',
    level: 'Advanced',
    xp: 70,
    icon: '🥁'
  },
  {
    title: 'Creative Ear Training',
    focus: 'Intervals, dictation, harmonic listening, tuning',
    level: 'Advanced',
    xp: 65,
    icon: '🎧'
  }
];

const notes = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const intervals = [
  { name: 'Minor 2nd', semitones: 1 },
  { name: 'Major 2nd', semitones: 2 },
  { name: 'Minor 3rd', semitones: 3 },
  { name: 'Major 3rd', semitones: 4 },
  { name: 'Perfect 4th', semitones: 5 },
  { name: 'Tritone', semitones: 6 },
  { name: 'Perfect 5th', semitones: 7 },
  { name: 'Minor 6th', semitones: 8 },
  { name: 'Major 6th', semitones: 9 },
  { name: 'Minor 7th', semitones: 10 },
  { name: 'Major 7th', semitones: 11 },
  { name: 'Perfect Octave', semitones: 12 }
];

const xpState = {
  xp: Number(localStorage.getItem('cadenceQuestXP') || 0),
  achievements: JSON.parse(localStorage.getItem('cadenceQuestAchievements') || '[]')
};

const xpGoal = 100;
let audioContext;
let lastInterval;

const achievementPool = [
  { key: 'first-correct', label: 'First perfect answer! 🎉' },
  { key: 'scale-master', label: 'Scale artisan: 3 flawless scales' },
  { key: 'interval-ear', label: 'Interval savant: 5 in a row' },
  { key: 'rhythm-rider', label: 'Rhythm rider: on-beat champion' }
];

const streakActions = ['hero-start', 'cta-start', 'daily-quest'];

const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

function initModules() {
  const container = document.getElementById('module-grid');
  const fragment = document.createDocumentFragment();
  moduleData.forEach((module) => {
    const card = document.createElement('article');
    card.className = 'module-card';
    card.innerHTML = `
      <div class="level-badge">${module.icon} ${module.level}</div>
      <h3>${module.title}</h3>
      <p>${module.focus}</p>
      <footer>
        <small>${module.xp} XP • ${module.level}</small>
      </footer>
    `;
    card.addEventListener('click', () => {
      addXP(5);
      card.classList.add('active');
      setTimeout(() => card.classList.remove('active'), 800);
    });
    fragment.appendChild(card);
  });
  container.appendChild(fragment);
}

function addXP(amount) {
  xpState.xp += amount;
  if (xpState.xp >= xpGoal) {
    xpState.xp = xpState.xp % xpGoal;
    unlockAchievement('rhythm-rider');
  }
  localStorage.setItem('cadenceQuestXP', xpState.xp);
  updateXPDisplay();
}

function unlockAchievement(key) {
  if (!xpState.achievements.includes(key)) {
    const achievement = achievementPool.find((item) => item.key === key);
    if (achievement) {
      xpState.achievements.push(key);
      localStorage.setItem('cadenceQuestAchievements', JSON.stringify(xpState.achievements));
      renderAchievements();
    }
  }
}

function updateXPDisplay() {
  const xpValue = document.getElementById('xp-value');
  const xpFill = document.getElementById('xp-fill');
  xpValue.textContent = xpState.xp;
  const width = Math.min(100, (xpState.xp / xpGoal) * 100);
  xpFill.style.width = `${width}%`;
}

function renderAchievements() {
  const list = document.getElementById('achievement-list');
  list.innerHTML = '';
  if (!xpState.achievements.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Answer your first challenge to earn badges!';
    list.appendChild(empty);
    return;
  }
  xpState.achievements.forEach((key) => {
    const achievement = achievementPool.find((item) => item.key === key);
    if (achievement) {
      const li = document.createElement('li');
      li.textContent = achievement.label;
      list.appendChild(li);
    }
  });
}

const heroButtons = ['hero-start', 'hero-demo', 'cta-start', 'daily-quest'];
heroButtons.forEach((id) => {
  const button = document.getElementById(id);
  if (!button) return;
  button.addEventListener('click', () => {
    if (id === 'hero-demo') {
      window.scrollTo({ top: document.getElementById('games').offsetTop - 60, behavior: 'smooth' });
      return;
    }
    addXP(3);
    window.scrollTo({ top: document.getElementById('learning-path').offsetTop - 60, behavior: 'smooth' });
  });
});

streakActions.forEach((id) => {
  const button = document.getElementById(id);
  if (!button) return;
  button.addEventListener('click', () => {
    unlockAchievement('first-correct');
  });
});

function frequencyFromNote(note) {
  const reference = { note: 'A', octave: 4, freq: 440 };
  const noteRegex = /^([A-G])(#|b)?$/;
  const match = noteRegex.exec(note);
  if (!match) return 440;
  const noteIndexMap = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  const semitone = noteIndexMap[match[1]] + accidental;
  const aIndex = noteIndexMap[reference.note];
  const diff = semitone - aIndex;
  return reference.freq * Math.pow(2, diff / 12);
}

function playNotes(notesToPlay) {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  const now = audioContext.currentTime;
  notesToPlay.forEach((note, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequencyFromNote(note);
    gain.gain.value = 0.001;
    oscillator.connect(gain).connect(audioContext.destination);
    const start = now + index * 0.6;
    oscillator.start(start);
    gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
    oscillator.stop(start + 0.6);
  });
}

// Note Sprint
const noteDisplay = document.getElementById('note-display');
const noteOptionsContainer = document.getElementById('note-options');
let currentNote = 'A';

function renderNoteOptions() {
  noteOptionsContainer.innerHTML = '';
  const shuffled = [...notes].sort(() => Math.random() - 0.5).slice(0, 4);
  if (!shuffled.includes(currentNote)) {
    shuffled[Math.floor(Math.random() * shuffled.length)] = currentNote;
  }
  shuffled.forEach((note) => {
    const button = document.createElement('button');
    button.textContent = note;
    button.addEventListener('click', () => checkNoteAnswer(note));
    noteOptionsContainer.appendChild(button);
  });
}

function generateNote() {
  currentNote = randomItem(notes);
  noteDisplay.textContent = currentNote;
  renderNoteOptions();
  playNotes([currentNote]);
}

function checkNoteAnswer(answer) {
  if (answer === currentNote) {
    addXP(8);
    unlockAchievement('first-correct');
    showFeedback(noteDisplay, 'Correct! +8 XP', true);
  } else {
    showFeedback(noteDisplay, 'Keep listening…', false);
  }
  setTimeout(generateNote, 900);
}

function showFeedback(element, message, success) {
  const original = element.textContent;
  element.textContent = message;
  element.style.color = success ? '#5eead4' : '#fca5a5';
  setTimeout(() => {
    element.textContent = original;
    element.style.color = '';
  }, 600);
}

document.getElementById('note-next').addEventListener('click', generateNote);

// Scale Forge
const scaleTypeEl = document.getElementById('scale-type');
const scaleTonicEl = document.getElementById('scale-tonic');
const scaleProgress = document.getElementById('scale-progress');
const scaleOptions = document.getElementById('scale-options');
let scaleTarget = [];
let scaleChoices = [];
let scaleAttempts = 0;

const scalePatterns = {
  major: [2, 2, 1, 2, 2, 2, 1],
  minor: [2, 1, 2, 2, 1, 2, 2]
};

function buildScale(tonic, pattern) {
  const tonicIndex = notes.indexOf(tonic);
  const scale = [tonic];
  let currentIndex = tonicIndex;
  pattern.forEach((step) => {
    currentIndex = (currentIndex + step) % notes.length;
    scale.push(notes[currentIndex]);
  });
  return scale;
}

function setupScaleChallenge() {
  const tonic = randomItem(notes);
  const type = Math.random() > 0.5 ? 'major' : 'minor';
  scaleTarget = buildScale(tonic, scalePatterns[type]);
  scaleTarget.pop();
  scaleTarget.unshift(tonic);
  scaleChoices = [];
  scaleTypeEl.textContent = `${type.charAt(0).toUpperCase() + type.slice(1)}`;
  scaleTonicEl.textContent = tonic;
  scaleProgress.innerHTML = '';
  const pool = new Set(scaleTarget);
  while (pool.size < 8) {
    pool.add(randomItem(notes));
  }
  scaleOptions.innerHTML = '';
  [...pool].sort(() => Math.random() - 0.5).forEach((note) => {
    const button = document.createElement('button');
    button.textContent = note;
    button.addEventListener('click', () => handleScaleInput(note, button));
    scaleOptions.appendChild(button);
  });
}

function handleScaleInput(note, button) {
  if (scaleChoices.includes(note)) return;
  scaleChoices.push(note);
  const badge = document.createElement('span');
  badge.textContent = note;
  scaleProgress.appendChild(badge);
  button.disabled = true;
  if (scaleChoices.length === scaleTarget.length) {
    validateScale();
  }
}

function validateScale() {
  const isCorrect = scaleChoices.every((note, index) => note === scaleTarget[index]);
  if (isCorrect) {
    addXP(12);
    scaleAttempts += 1;
    showCompletion(scaleProgress, 'Scale forged! +12 XP');
    if (scaleAttempts >= 3) unlockAchievement('scale-master');
  } else {
    showCompletion(scaleProgress, 'Almost! Try again.');
  }
  setTimeout(setupScaleChallenge, 1200);
}

function showCompletion(element, message) {
  const banner = document.createElement('span');
  banner.textContent = message;
  banner.style.background = 'rgba(94, 234, 212, 0.18)';
  banner.style.border = '1px solid rgba(94, 234, 212, 0.35)';
  banner.style.padding = '0.35rem 0.8rem';
  banner.style.borderRadius = '999px';
  banner.style.display = 'inline-block';
  banner.style.marginTop = '0.6rem';
  element.appendChild(banner);
}

document.getElementById('scale-reset').addEventListener('click', setupScaleChallenge);

// Chord Hero
const chordTargetEl = document.getElementById('chord-target');
const chordPoolEl = document.getElementById('chord-pool');
const chordZoneEl = document.getElementById('chord-zone');
let chordAnswer;

const chordPatterns = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  diminished: [0, 3, 6],
  augmented: [0, 4, 8]
};

function setupChordHero() {
  chordZoneEl.innerHTML = '';
  chordPoolEl.innerHTML = '';
  const root = randomItem(notes);
  const type = randomItem(Object.keys(chordPatterns));
  chordAnswer = buildChord(root, chordPatterns[type]);
  chordTargetEl.textContent = `${capitalize(type)} chord built on ${root}`;
  const pool = new Set(chordAnswer);
  while (pool.size < 7) {
    pool.add(randomItem(notes));
  }
  [...pool].sort(() => Math.random() - 0.5).forEach((note) => {
    chordPoolEl.appendChild(createDraggableToken(note));
  });
}

function buildChord(root, pattern) {
  const rootIndex = notes.indexOf(root);
  return pattern.map((step) => notes[(rootIndex + step) % notes.length]);
}

function createDraggableToken(note) {
  const token = document.createElement('div');
  token.className = 'motif';
  token.textContent = note;
  token.draggable = true;
  token.dataset.note = note;
  token.addEventListener('dragstart', (event) => {
    event.dataTransfer.setData('text/plain', note);
  });
  token.addEventListener('click', () => {
    if (token.parentElement === chordZoneEl) {
      chordPoolEl.appendChild(token);
    }
  });
  return token;
}

chordZoneEl.addEventListener('dragover', (event) => {
  event.preventDefault();
});

chordZoneEl.addEventListener('drop', (event) => {
  event.preventDefault();
  const note = event.dataTransfer.getData('text/plain');
  const token = [...chordPoolEl.children].find((child) => child.dataset.note === note);
  if (token) {
    chordZoneEl.appendChild(token);
  }
});

document.getElementById('chord-check').addEventListener('click', () => {
  const chosen = [...chordZoneEl.children].map((child) => child.dataset.note);
  const isCorrect = chordAnswer.every((note) => chosen.includes(note)) && chosen.length === chordAnswer.length;
  if (isCorrect) {
    addXP(15);
    showCompletion(chordZoneEl, 'Chord locked! +15 XP');
    setTimeout(setupChordHero, 1100);
  } else {
    showCompletion(chordZoneEl, 'Listen again & retry.');
  }
});

// Ear Elevation
const earOptions = document.getElementById('ear-options');
const earFeedback = document.getElementById('ear-feedback');
let currentInterval;

function setupEarOptions() {
  earOptions.innerHTML = '';
  const choices = [...intervals].sort(() => Math.random() - 0.5).slice(0, 4);
  if (!choices.some((choice) => choice.name === currentInterval.name)) {
    choices[Math.floor(Math.random() * choices.length)] = currentInterval;
  }
  choices.forEach((choice) => {
    const button = document.createElement('button');
    button.textContent = choice.name;
    button.addEventListener('click', () => checkInterval(choice));
    earOptions.appendChild(button);
  });
}

function newIntervalChallenge() {
  const tonic = randomItem(notes);
  currentInterval = randomItem(intervals);
  lastInterval = { tonic, interval: currentInterval };
  setupEarOptions();
  playNotes([tonic, notes[(notes.indexOf(tonic) + currentInterval.semitones) % notes.length]]);
}

function checkInterval(choice) {
  if (choice.name === currentInterval.name) {
    addXP(10);
    earFeedback.textContent = `Correct! ${choice.name} +10 XP`;
    earFeedback.style.color = '#5eead4';
    unlockAchievement('interval-ear');
    setTimeout(newIntervalChallenge, 1200);
  } else {
    earFeedback.textContent = 'Not quite, listen again.';
    earFeedback.style.color = '#fca5a5';
  }
}

document.getElementById('ear-play').addEventListener('click', newIntervalChallenge);
document.getElementById('ear-replay').addEventListener('click', () => {
  if (!lastInterval) return;
  const { tonic, interval } = lastInterval;
  playNotes([tonic, notes[(notes.indexOf(tonic) + interval.semitones) % notes.length]]);
});

// Rhythm Relay
const rhythmStart = document.getElementById('rhythm-start');
const rhythmFeedback = document.getElementById('rhythm-feedback');
const metronomeCanvas = document.getElementById('metronome');
const ctx = metronomeCanvas.getContext('2d');
let rhythmPattern = [];
let expectedTimes = [];
let tapTimes = [];
let rhythmActive = false;

const rhythmPatterns = [
  [1, 1, 0.5, 0.5, 1],
  [1, 0.5, 0.5, 1, 1],
  [0.5, 0.5, 0.5, 0.5, 2],
  [1.5, 0.5, 1, 1]
];

function setupRhythmPattern() {
  rhythmPattern = randomItem(rhythmPatterns);
  const glyphMap = { 0.5: '♫', 1: '♩', 1.5: '♩.', 2: '𝅗𝅥' };
  document.getElementById('rhythm-display').textContent = rhythmPattern.map((beat) => glyphMap[beat] || '♩').join(' ');
}

function startRhythm() {
  if (rhythmActive) return;
  rhythmActive = true;
  tapTimes = [];
  const tempo = 90;
  const beatDuration = 60 / tempo;
  expectedTimes = rhythmPattern.reduce((acc, beat, index) => {
    const time = (acc[index - 1] || 0) + beat * beatDuration;
    acc.push(parseFloat(time.toFixed(3)));
    return acc;
  }, []);
  animateMetronome(beatDuration, expectedTimes[expectedTimes.length - 1]);
  setTimeout(() => {
    rhythmActive = false;
    evaluateRhythm(beatDuration);
  }, (expectedTimes[expectedTimes.length - 1] + beatDuration) * 1000);
}

function animateMetronome(beatDuration, totalTime) {
  const start = performance.now();
  function draw(now) {
    const elapsed = (now - start) / 1000;
    ctx.clearRect(0, 0, metronomeCanvas.width, metronomeCanvas.height);
    ctx.fillStyle = 'rgba(94, 234, 212, 0.18)';
    ctx.fillRect(0, 0, metronomeCanvas.width, metronomeCanvas.height);
    ctx.fillStyle = '#38bdf8';
    const progress = Math.min(1, elapsed / totalTime);
    ctx.fillRect(0, 0, metronomeCanvas.width * progress, metronomeCanvas.height);
    ctx.fillStyle = '#0f172a';
    ctx.font = '20px Montserrat';
    ctx.fillText('Tap spacebar in time!', 20, 64);
    if (elapsed < totalTime) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

window.addEventListener('keydown', (event) => {
  if (!rhythmActive || event.code !== 'Space') return;
  event.preventDefault();
  const time = performance.now();
  if (!tapTimes.length) {
    tapTimes.push(time);
  } else {
    tapTimes.push(time);
  }
});

function evaluateRhythm(beatDuration) {
  if (!tapTimes.length) {
    rhythmFeedback.textContent = 'Try tapping along next time!';
    rhythmFeedback.style.color = '#fca5a5';
    return;
  }
  const firstTap = tapTimes[0];
  const taps = tapTimes.map((tap) => (tap - firstTap) / 1000);
  const deltas = expectedTimes.map((expected, index) => {
    const tap = taps[index] ?? taps[taps.length - 1];
    return Math.abs(tap - expected);
  });
  const averageError = deltas.reduce((sum, value) => sum + value, 0) / deltas.length;
  if (averageError < beatDuration / 4) {
    rhythmFeedback.textContent = 'On the beat! +10 XP';
    rhythmFeedback.style.color = '#5eead4';
    addXP(10);
    unlockAchievement('rhythm-rider');
  } else {
    rhythmFeedback.textContent = 'Keep practicing that groove!';
    rhythmFeedback.style.color = '#fbbf24';
  }
}

rhythmStart.addEventListener('click', () => {
  setupRhythmPattern();
  startRhythm();
});

// Composer's Corner
const motifPool = document.getElementById('motif-pool');
const timeline = document.getElementById('timeline');
const motifTemplate = document.getElementById('motif-template');
const motifs = [
  { name: 'Ascending 5th', notes: ['C', 'G'], color: '#f472b6' },
  { name: 'Falling 3rd', notes: ['E', 'C'], color: '#60a5fa' },
  { name: 'Syncopated Hit', notes: ['Bb', 'Bb', 'F'], color: '#facc15' },
  { name: 'Chromatic Rise', notes: ['F', 'F#', 'G'], color: '#a855f7' }
];

function renderMotifs() {
  motifPool.innerHTML = '';
  motifs.forEach((motif) => {
    const clone = motifTemplate.content.firstElementChild.cloneNode(true);
    clone.textContent = motif.name;
    clone.style.background = `${motif.color}33`;
    clone.style.borderColor = motif.color;
    clone.dataset.notes = JSON.stringify(motif.notes);
    clone.dataset.name = motif.name;
    clone.addEventListener('dragstart', (event) => {
      event.dataTransfer.setData('text/plain', motif.name);
    });
    clone.addEventListener('dblclick', () => {
      if (clone.parentElement === timeline) {
        motifPool.appendChild(clone);
      }
    });
    motifPool.appendChild(clone);
  });
}

timeline.addEventListener('dragover', (event) => {
  event.preventDefault();
});

timeline.addEventListener('drop', (event) => {
  event.preventDefault();
  const name = event.dataTransfer.getData('text/plain');
  const token = [...motifPool.children].find((child) => child.dataset.name === name);
  if (token) {
    timeline.appendChild(token);
  }
});

function playMotifSequence() {
  const sequence = [...timeline.children];
  if (!sequence.length) return;
  const notesToPlay = sequence.flatMap((token) => JSON.parse(token.dataset.notes));
  addXP(5);
  playNotes(notesToPlay);
}

document.getElementById('motif-play').addEventListener('click', playMotifSequence);

// Goals persistence
const goalCheckboxes = document.querySelectorAll('[data-goal]');
const goalState = JSON.parse(localStorage.getItem('cadenceQuestGoals') || '{}');

goalCheckboxes.forEach((checkbox) => {
  checkbox.checked = Boolean(goalState[checkbox.dataset.goal]);
  checkbox.addEventListener('change', () => {
    goalState[checkbox.dataset.goal] = checkbox.checked;
    localStorage.setItem('cadenceQuestGoals', JSON.stringify(goalState));
    if (checkbox.checked) addXP(7);
  });
});

// Beta form
const betaForm = document.getElementById('beta-form');

betaForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const email = document.getElementById('beta-email').value;
  betaForm.reset();
  const message = document.createElement('p');
  message.textContent = `Thanks ${email}! We'll send your invite soon.`;
  message.style.color = '#5eead4';
  message.style.marginTop = '0.75rem';
  betaForm.parentElement.appendChild(message);
  setTimeout(() => message.remove(), 4000);
  addXP(4);
});

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function init() {
  initModules();
  renderMotifs();
  updateXPDisplay();
  renderAchievements();
  generateNote();
  setupScaleChallenge();
  setupChordHero();
  setupRhythmPattern();
  newIntervalChallenge();
}

window.addEventListener('load', init);
