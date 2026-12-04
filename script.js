// =========================================================
// 1. WEB AUDIO API: UI SFX, CASIO ALARM & SONIC SYNTH v5
// =========================================================
let audioCtx = null;
let analyser = null;
let masterMusicGain = null;
let globalFilterNode = null;
let synthDelayNode = null;
let synthDelayFeedback = null;
let synthDelayWet = null;
let soundEnabled = true;
let currentMusicMode = 'off';
let musicBpm = 124;
let musicCutoff = 1800;
let musicTimers = [];
let activeNodes = [];
let synthVisMode = 'dual'; // 'dual', 'fft', 'scope'
let synthOctaveShift = 0;
let synthArpActive = false;
let synthArpInterval = null;

// Live Synth Patch State
const synthPatch = {
    name: 'Cyber Saw Lead',
    category: 'lead',
    osc1: 'sawtooth',
    osc2: 'square',
    detune: 14,
    subMix: 0.35,
    filterType: 'lowpass',
    resonance: 3.5,
    lfoRate: 2.0,
    delayMix: 0.22,
    attack: 0.015,
    decay: 0.22,
    sustain: 0.60,
    release: 0.32,
    drumMode: null
};

// 24 High-Quality Categorized Synth Presets
const SYNTH_PRESET_LIBRARY = {
    lead: [
        { name: 'Cyber Saw Lead', osc1: 'sawtooth', osc2: 'sawtooth', detune: 18, subMix: 0.25, filterType: 'lowpass', cutoff: 3200, resonance: 4.0, lfoRate: 3.5, delayMix: 0.28, attack: 0.01, decay: 0.2, sustain: 0.7, release: 0.3 },
        { name: 'Sync Laser Lead', osc1: 'square', osc2: 'sawtooth', detune: 32, subMix: 0.15, filterType: 'bandpass', cutoff: 2400, resonance: 7.5, lfoRate: 6.0, delayMix: 0.35, attack: 0.005, decay: 0.18, sustain: 0.5, release: 0.22 },
        { name: 'Blade Brass Lead', osc1: 'sawtooth', osc2: 'triangle', detune: 12, subMix: 0.4, filterType: 'lowpass', cutoff: 1900, resonance: 2.5, lfoRate: 1.5, delayMix: 0.4, attack: 0.08, decay: 0.35, sustain: 0.8, release: 0.5 },
        { name: 'Neon Pluck Lead', osc1: 'square', osc2: 'triangle', detune: 8, subMix: 0.2, filterType: 'lowpass', cutoff: 2800, resonance: 5.0, lfoRate: 0.5, delayMix: 0.38, attack: 0.005, decay: 0.14, sustain: 0.15, release: 0.25 }
    ],
    bass: [
        { name: 'Reese Neuro Bass', osc1: 'sawtooth', osc2: 'sawtooth', detune: 28, subMix: 0.85, filterType: 'lowpass', cutoff: 650, resonance: 5.5, lfoRate: 2.5, delayMix: 0.05, attack: 0.015, decay: 0.3, sustain: 0.85, release: 0.25 },
        { name: 'Acid 303 Squelch', osc1: 'sawtooth', osc2: 'square', detune: 5, subMix: 0.4, filterType: 'lowpass', cutoff: 950, resonance: 14.0, lfoRate: 4.5, delayMix: 0.18, attack: 0.005, decay: 0.16, sustain: 0.2, release: 0.12 },
        { name: 'Sub Thrust 808', osc1: 'sine', osc2: 'triangle', detune: 2, subMix: 1.0, filterType: 'lowpass', cutoff: 380, resonance: 1.5, lfoRate: 0.0, delayMix: 0.0, attack: 0.008, decay: 0.45, sustain: 0.4, release: 0.4 },
        { name: 'Dark Industrial FM', osc1: 'square', osc2: 'sawtooth', detune: 42, subMix: 0.7, filterType: 'lowpass', cutoff: 1100, resonance: 8.0, lfoRate: 8.0, delayMix: 0.12, attack: 0.005, decay: 0.22, sustain: 0.5, release: 0.18 }
    ],
    pad: [
        { name: 'Warm Jupiter Pad', osc1: 'sawtooth', osc2: 'triangle', detune: 22, subMix: 0.5, filterType: 'lowpass', cutoff: 1400, resonance: 1.8, lfoRate: 1.2, delayMix: 0.45, attack: 0.32, decay: 0.6, sustain: 0.85, release: 1.1 },
        { name: 'Glass Shimmer Halo', osc1: 'triangle', osc2: 'sine', detune: 16, subMix: 0.2, filterType: 'highpass', cutoff: 600, resonance: 3.0, lfoRate: 2.8, delayMix: 0.52, attack: 0.25, decay: 0.5, sustain: 0.75, release: 1.2 },
        { name: 'Abyssal Void Drone', osc1: 'sawtooth', osc2: 'square', detune: 35, subMix: 0.9, filterType: 'lowpass', cutoff: 520, resonance: 4.2, lfoRate: 0.8, delayMix: 0.48, attack: 0.45, decay: 0.8, sustain: 0.9, release: 1.4 },
        { name: 'Cyber Choir Wash', osc1: 'square', osc2: 'triangle', detune: 25, subMix: 0.35, filterType: 'bandpass', cutoff: 1250, resonance: 4.5, lfoRate: 2.0, delayMix: 0.42, attack: 0.28, decay: 0.5, sustain: 0.8, release: 0.95 }
    ],
    chiptune: [
        { name: 'NES Pulse 50%', osc1: 'square', osc2: 'square', detune: 0, subMix: 0.0, filterType: 'lowpass', cutoff: 5500, resonance: 1.0, lfoRate: 6.0, delayMix: 0.12, attack: 0.005, decay: 0.12, sustain: 0.4, release: 0.06 },
        { name: 'GameBoy Wave', osc1: 'triangle', osc2: 'square', detune: 4, subMix: 0.5, filterType: 'lowpass', cutoff: 4200, resonance: 2.0, lfoRate: 0.0, delayMix: 0.08, attack: 0.005, decay: 0.18, sustain: 0.6, release: 0.08 },
        { name: 'C64 SID Chip Lead', osc1: 'sawtooth', osc2: 'square', detune: 11, subMix: 0.3, filterType: 'bandpass', cutoff: 2100, resonance: 6.5, lfoRate: 9.0, delayMix: 0.2, attack: 0.008, decay: 0.2, sustain: 0.5, release: 0.14 },
        { name: 'Arcade Coin Blip', osc1: 'square', osc2: 'sine', detune: 2, subMix: 0.1, filterType: 'lowpass', cutoff: 6000, resonance: 1.5, lfoRate: 12.0, delayMix: 0.25, attack: 0.005, decay: 0.09, sustain: 0.2, release: 0.1 }
    ],
    perc: [
        { name: 'TR-808 Sub Kick', osc1: 'sine', osc2: 'triangle', detune: 0, subMix: 1.0, filterType: 'lowpass', cutoff: 320, resonance: 2.0, lfoRate: 0, delayMix: 0.0, attack: 0.005, decay: 0.28, sustain: 0.05, release: 0.18, drumMode: 'kick' },
        { name: 'Cyber Glitch Snare', osc1: 'triangle', osc2: 'square', detune: 45, subMix: 0.2, filterType: 'bandpass', cutoff: 1800, resonance: 3.5, lfoRate: 14, delayMix: 0.15, attack: 0.005, decay: 0.16, sustain: 0.05, release: 0.12, drumMode: 'snare' },
        { name: 'Metallic FM Hat', osc1: 'square', osc2: 'sawtooth', detune: 58, subMix: 0.0, filterType: 'highpass', cutoff: 3800, resonance: 8.0, lfoRate: 16, delayMix: 0.1, attack: 0.005, decay: 0.08, sustain: 0.05, release: 0.06, drumMode: 'hihat' },
        { name: 'Simmons Electro Tom', osc1: 'sine', osc2: 'sawtooth', detune: 6, subMix: 0.6, filterType: 'lowpass', cutoff: 900, resonance: 4.0, lfoRate: 5, delayMix: 0.2, attack: 0.005, decay: 0.24, sustain: 0.1, release: 0.18, drumMode: 'tom' }
    ],
    fx: [
        { name: 'Orbital Laser Zap', osc1: 'sawtooth', osc2: 'square', detune: 30, subMix: 0.2, filterType: 'bandpass', cutoff: 2600, resonance: 9.0, lfoRate: 15, delayMix: 0.45, attack: 0.005, decay: 0.25, sustain: 0.1, release: 0.3, drumMode: 'laser' },
        { name: 'Telemetry Scanner', osc1: 'square', osc2: 'sine', detune: 50, subMix: 0.1, filterType: 'bandpass', cutoff: 3100, resonance: 12.0, lfoRate: 16, delayMix: 0.5, attack: 0.01, decay: 0.35, sustain: 0.5, release: 0.4 },
        { name: 'Subspace Drop', osc1: 'sine', osc2: 'sawtooth', detune: 15, subMix: 1.0, filterType: 'lowpass', cutoff: 450, resonance: 3.5, lfoRate: 1.0, delayMix: 0.35, attack: 0.01, decay: 0.7, sustain: 0.2, release: 0.8, drumMode: 'subdrop' },
        { name: 'Warp Core Riser', osc1: 'sawtooth', osc2: 'sawtooth', detune: 48, subMix: 0.5, filterType: 'lowpass', cutoff: 2200, resonance: 7.0, lfoRate: 11, delayMix: 0.55, attack: 0.35, decay: 0.5, sustain: 0.8, release: 0.6 }
    ]
};

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;

        globalFilterNode = audioCtx.createBiquadFilter();
        globalFilterNode.type = synthPatch.filterType;
        globalFilterNode.frequency.value = musicCutoff;
        globalFilterNode.Q.value = synthPatch.resonance;

        synthDelayNode = audioCtx.createDelay(1.0);
        synthDelayNode.delayTime.value = 0.26;
        synthDelayFeedback = audioCtx.createGain();
        synthDelayFeedback.gain.value = 0.35;
        synthDelayWet = audioCtx.createGain();
        synthDelayWet.gain.value = synthPatch.delayMix;

        synthDelayNode.connect(synthDelayFeedback);
        synthDelayFeedback.connect(synthDelayNode);
        synthDelayNode.connect(synthDelayWet);

        masterMusicGain = audioCtx.createGain();
        masterMusicGain.gain.value = 0.45;

        globalFilterNode.connect(masterMusicGain);
        globalFilterNode.connect(synthDelayNode);
        synthDelayWet.connect(masterMusicGain);

        masterMusicGain.connect(analyser);
        analyser.connect(audioCtx.destination);
        drawVisualizers();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playTone(freq = 800, type = 'sine', duration = 0.05, vol = 0.025, slideFreq = null) {
    if (!soundEnabled) return;
    try {
        initAudio();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideFreq) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideFreq), now + duration);
        }

        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(now);
        osc.stop(now + duration);
    } catch (e) {}
}

// Authentic Casio F-91W / G-Shock 4000Hz Piezo Digital Watch Alarm Beep
let casioAlarmInterval = null;
function playCasioWatchBeep(doubleChirp = true) {
    try {
        initAudio();
        const now = audioCtx.currentTime;
        const burst = (startTime, dur = 0.068) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(4096, startTime);
            gain.gain.setValueAtTime(0.14, startTime);
            gain.gain.setValueAtTime(0.14, startTime + dur - 0.005);
            gain.gain.linearRampToValueAtTime(0.0001, startTime + dur);
            osc.connect(gain);
            gain.connect(analyser);
            osc.start(startTime);
            osc.stop(startTime + dur + 0.01);
        };
        burst(now, 0.068);
        if (doubleChirp) {
            burst(now + 0.115, 0.068);
        }
    } catch (e) {}
}

function startCasioAlarmRing(label = 'ALARM // TIME UP') {
    stopCasioAlarmRing();
    const bezel = document.getElementById('casioWatchBezel');
    const statusEl = document.getElementById('chronoStatusText');
    if (bezel) bezel.classList.add('alarm-ringing');
    if (statusEl) statusEl.textContent = label + ' — CLICK BEEP/RESET TO SILENCE';

    playCasioWatchBeep(true);
    let count = 0;
    casioAlarmInterval = setInterval(() => {
        count++;
        if (count > 16) {
            stopCasioAlarmRing();
            return;
        }
        playCasioWatchBeep(true);
    }, 520);
}

function stopCasioAlarmRing() {
    if (casioAlarmInterval) {
        clearInterval(casioAlarmInterval);
        casioAlarmInterval = null;
    }
    const bezel = document.getElementById('casioWatchBezel');
    if (bezel) bezel.classList.remove('alarm-ringing');
}

const sfx = {
    hover: () => {
        if (!soundEnabled) return;
        if (window.CommandAudio?.playEvent) { window.CommandAudio.playEvent('hover'); return; }
        playTone(1350, 'sine', 0.028, 0.012, 1650);
    },
    click: () => {
        if (!soundEnabled) return;
        if (window.CommandAudio?.playEvent) { window.CommandAudio.playEvent('click'); return; }
        playTone(520, 'triangle', 0.06, 0.035, 260);
        setTimeout(() => playTone(1040, 'sine', 0.04, 0.02), 20);
    },
    type: () => {
        if (!soundEnabled) return;
        playTone(900 + Math.random() * 250, 'sine', 0.018, 0.01);
    },
    focus: () => {
        if (!soundEnabled) return;
        playTone(660, 'sine', 0.08, 0.025, 1100);
    },
    theme: () => {
        if (!soundEnabled) return;
        if (window.CommandAudio?.playEvent) { window.CommandAudio.playEvent('theme'); return; }
        playTone(440, 'sine', 0.08, 0.03, 880);
        setTimeout(() => playTone(660, 'triangle', 0.1, 0.025, 1320), 45);
    }
};

function triggerSynthDrum(drumType) {
    initAudio();
    const now = audioCtx.currentTime;
    const hudFreq = document.getElementById('synthActiveFreqHud');
    if (hudFreq) hudFreq.textContent = `DRUM/FX // ${drumType.toUpperCase()}`;

    if (drumType === 'kick') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.18);
        gain.gain.setValueAtTime(0.55, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(masterMusicGain);
        osc.start(now);
        osc.stop(now + 0.36);
    } else if (drumType === 'snare') {
        const bufSize = Math.floor(audioCtx.sampleRate * 0.2);
        const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;
        const nFilter = audioCtx.createBiquadFilter();
        nFilter.type = 'highpass';
        nFilter.frequency.value = 700;
        const nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.32, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(masterMusicGain);
        noise.start(now);

        const bodyOsc = audioCtx.createOscillator();
        const bGain = audioCtx.createGain();
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(220, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(110, now + 0.1);
        bGain.gain.setValueAtTime(0.28, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        bodyOsc.connect(bGain);
        bGain.connect(masterMusicGain);
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.13);
    } else if (drumType === 'hihat') {
        const bufSize = Math.floor(audioCtx.sampleRate * 0.08);
        const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.3));
        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;
        const hp = audioCtx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 5000;
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        noise.connect(hp);
        hp.connect(gain);
        gain.connect(masterMusicGain);
        noise.start(now);
    } else if (drumType === 'laser') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1800, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.28);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(globalFilterNode);
        osc.start(now);
        osc.stop(now + 0.31);
    } else if (drumType === 'subdrop') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(24, now + 0.85);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.connect(gain);
        gain.connect(masterMusicGain);
        osc.start(now);
        osc.stop(now + 0.92);
    } else if (drumType === 'tom') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.24);
        gain.gain.setValueAtTime(0.38, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        gain.connect(masterMusicGain);
        osc.start(now);
        osc.stop(now + 0.27);
    }
}

function triggerSynthNote(baseFreq, noteLabel = '') {
    initAudio();
    if (synthPatch.drumMode) {
        triggerSynthDrum(synthPatch.drumMode);
        return;
    }

    const freq = baseFreq * Math.pow(2, synthOctaveShift);
    const hudFreq = document.getElementById('synthActiveFreqHud');
    if (hudFreq) {
        hudFreq.textContent = `${freq.toFixed(1)} Hz ${noteLabel ? '// ' + noteLabel : ''} // ${synthPatch.osc1.toUpperCase()}+${synthPatch.osc2.toUpperCase()}`;
    }

    const now = audioCtx.currentTime;
    const atk = Math.max(0.005, synthPatch.attack);
    const dec = Math.max(0.02, synthPatch.decay);
    const sus = Math.max(0.02, synthPatch.sustain);
    const rel = Math.max(0.03, synthPatch.release);
    const totalDur = atk + dec + rel + 0.08;

    const voiceGain = audioCtx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(0.28, now + atk);
    voiceGain.gain.linearRampToValueAtTime(0.28 * sus, now + atk + dec);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

    const voiceFilter = audioCtx.createBiquadFilter();
    voiceFilter.type = synthPatch.filterType;
    voiceFilter.frequency.setValueAtTime(musicCutoff, now);
    voiceFilter.frequency.linearRampToValueAtTime(Math.min(9000, musicCutoff * 1.8), now + atk);
    voiceFilter.frequency.exponentialRampToValueAtTime(Math.max(80, musicCutoff), now + atk + dec);
    voiceFilter.Q.value = synthPatch.resonance;

    const osc1 = audioCtx.createOscillator();
    osc1.type = synthPatch.osc1;
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = audioCtx.createOscillator();
    osc2.type = synthPatch.osc2;
    osc2.frequency.setValueAtTime(freq, now);
    osc2.detune.setValueAtTime(synthPatch.detune, now);

    const subOsc = audioCtx.createOscillator();
    const subGain = audioCtx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(freq * 0.5, now);
    subGain.gain.value = synthPatch.subMix * 0.6;

    if (synthPatch.lfoRate > 0.1) {
        const lfo = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        lfo.frequency.value = synthPatch.lfoRate;
        lfoGain.gain.value = Math.min(400, musicCutoff * 0.22);
        lfo.connect(lfoGain);
        lfoGain.connect(voiceFilter.frequency);
        lfo.start(now);
        lfo.stop(now + totalDur);
    }

    osc1.connect(voiceFilter);
    osc2.connect(voiceFilter);
    subOsc.connect(subGain);
    subGain.connect(voiceFilter);

    voiceFilter.connect(voiceGain);
    voiceGain.connect(globalFilterNode);

    osc1.start(now);
    osc2.start(now);
    subOsc.start(now);

    osc1.stop(now + totalDur + 0.02);
    osc2.stop(now + totalDur + 0.02);
    subOsc.stop(now + totalDur + 0.02);
}

function stopAmbientMusic() {
    musicTimers.forEach(t => clearInterval(t));
    musicTimers = [];
    activeNodes.forEach(n => {
        try { n.stop(); } catch (e) {}
        try { n.disconnect(); } catch (e) {}
    });
    activeNodes = [];
}

function setAmbientMode(mode) {
    initAudio();
    stopAmbientMusic();
    currentMusicMode = mode;

    const quickSel = document.getElementById('quickSynthSelect');
    if (quickSel) quickSel.value = mode;
    document.querySelectorAll('.synth-mode-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.mode === mode);
    });

    if (mode === 'off') return;

    const stepMs = Math.round((60 / musicBpm / 2) * 1000);

    if (mode === 'zen') {
        [174.61, 261.63].forEach(freq => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.value = 0.07;
            osc.connect(gain);
            gain.connect(globalFilterNode);
            osc.start();
            activeNodes.push(osc);
        });

        const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
        const playZenChime = () => {
            if (currentMusicMode !== 'zen') return;
            const now = audioCtx.currentTime;
            const f = scale[Math.floor(Math.random() * scale.length)];
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);
            osc.connect(gain);
            gain.connect(globalFilterNode);
            osc.start(now);
            osc.stop(now + 4.3);
        };
        playZenChime();
        musicTimers.push(setInterval(playZenChime, Math.max(1200, stepMs * 8)));
    } else if (mode === 'neural') {
        [100, 140].forEach(freq => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.value = 0.08;
            osc.connect(gain);
            gain.connect(globalFilterNode);
            osc.start();
            activeNodes.push(osc);
        });

        const arpNotes = [220, 261.63, 329.63, 392, 329.63, 261.63];
        let step = 0;
        const playNeuralStep = () => {
            if (currentMusicMode !== 'neural') return;
            const now = audioCtx.currentTime;
            if (step % 4 === 0) triggerSynthDrum('kick');
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(arpNotes[step % arpNotes.length], now);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
            osc.connect(gain);
            gain.connect(globalFilterNode);
            osc.start(now);
            osc.stop(now + 0.26);
            step++;
        };
        musicTimers.push(setInterval(playNeuralStep, stepMs));
    } else if (mode === 'edm') {
        const bassLine = [65.41, 65.41, 77.78, 87.31, 65.41, 98.00, 87.31, 77.78];
        const leadArp = [261.63, 311.13, 392.00, 523.25, 392.00, 311.13, 349.23, 466.16];
        let step = 0;
        const playEdmStep = () => {
            if (currentMusicMode !== 'edm') return;
            const now = audioCtx.currentTime;
            if (step % 2 === 0) {
                triggerSynthDrum('kick');
            } else {
                triggerSynthDrum('hihat');
                const bOsc = audioCtx.createOscillator();
                const bGain = audioCtx.createGain();
                bOsc.type = 'sawtooth';
                bOsc.frequency.setValueAtTime(bassLine[(step >> 1) % bassLine.length], now);
                bGain.gain.setValueAtTime(0.18, now);
                bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                bOsc.connect(bGain);
                bGain.connect(globalFilterNode);
                bOsc.start(now);
                bOsc.stop(now + 0.21);
            }
            const lOsc = audioCtx.createOscillator();
            const lGain = audioCtx.createGain();
            lOsc.type = 'square';
            lOsc.frequency.setValueAtTime(leadArp[step % leadArp.length], now);
            lGain.gain.setValueAtTime(0.05, now);
            lGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
            lOsc.connect(lGain);
            lOsc.connect(globalFilterNode);
            lOsc.start(now);
            lOsc.stop(now + 0.15);
            step++;
        };
        musicTimers.push(setInterval(playEdmStep, stepMs));
    } else if (mode === 'synthwave') {
        const bassNotes = [55.0, 55.0, 55.0, 55.0, 43.65, 43.65, 48.99, 48.99];
        const arpNotes = [220, 261.63, 329.63, 440, 329.63, 261.63, 196.00, 246.94];
        let step = 0;
        const playSynthwave = () => {
            if (currentMusicMode !== 'synthwave') return;
            const now = audioCtx.currentTime;
            if (step % 4 === 0) triggerSynthDrum('kick');
            if (step % 4 === 2) triggerSynthDrum('snare');

            const bOsc = audioCtx.createOscillator();
            const bGain = audioCtx.createGain();
            bOsc.type = 'sawtooth';
            bOsc.frequency.setValueAtTime(bassNotes[Math.floor(step / 2) % bassNotes.length], now);
            bGain.gain.setValueAtTime(0.16, now);
            bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            bOsc.connect(bGain);
            bOsc.connect(globalFilterNode);
            bOsc.start(now);
            bOsc.stop(now + 0.23);

            const aOsc = audioCtx.createOscillator();
            const aGain = audioCtx.createGain();
            aOsc.type = 'triangle';
            aOsc.frequency.setValueAtTime(arpNotes[step % arpNotes.length], now);
            aGain.gain.setValueAtTime(0.08, now);
            aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            aOsc.connect(aGain);
            aGain.connect(globalFilterNode);
            aOsc.start(now);
            aOsc.stop(now + 0.21);
            step++;
        };
        musicTimers.push(setInterval(playSynthwave, stepMs));
    } else if (mode === 'chiptune') {
        const chipMelody = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 880.0];
        const chipBass = [130.81, 164.81, 196.00, 146.83];
        let step = 0;
        const playChip = () => {
            if (currentMusicMode !== 'chiptune') return;
            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(chipMelody[step % chipMelody.length], now);
            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.connect(gain);
            gain.connect(globalFilterNode);
            osc.start(now);
            osc.stop(now + 0.13);

            if (step % 2 === 0) {
                const bOsc = audioCtx.createOscillator();
                const bGain = audioCtx.createGain();
                bOsc.type = 'triangle';
                bOsc.frequency.setValueAtTime(chipBass[(step >> 1) % chipBass.length], now);
                bGain.gain.setValueAtTime(0.14, now);
                bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                bOsc.connect(bGain);
                bGain.connect(globalFilterNode);
                bOsc.start(now);
                bOsc.stop(now + 0.19);
            }
            step++;
        };
        musicTimers.push(setInterval(playChip, Math.round(stepMs * 0.75)));
    } else if (mode === 'darksynth') {
        const darkBass = [41.20, 41.20, 43.65, 41.20, 36.71, 36.71, 41.20, 48.99];
        let step = 0;
        const playDark = () => {
            if (currentMusicMode !== 'darksynth') return;
            const now = audioCtx.currentTime;
            if (step % 2 === 0) triggerSynthDrum('kick');
            if (step % 4 === 2) triggerSynthDrum('snare');

            [-12, 12].forEach(det => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(darkBass[step % darkBass.length] * 2, now);
                osc.detune.value = det;
                gain.gain.setValueAtTime(0.11, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
                osc.connect(gain);
                gain.connect(globalFilterNode);
                osc.start(now);
                osc.stop(now + 0.25);
            });
            step++;
        };
        musicTimers.push(setInterval(playDark, stepMs));
    } else if (mode === 'subspace') {
        [65.41, 98.00, 130.81, 196.00].forEach((freq, idx) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
            osc.frequency.value = freq;
            osc.detune.value = (idx - 1.5) * 8;
            gain.gain.value = 0.055;
            osc.connect(gain);
            gain.connect(globalFilterNode);
            osc.start();
            activeNodes.push(osc);
        });
    }
}

function drawVisualizers() {
    const miniCanvas = document.getElementById('miniVisualizer');
    const fullCanvas = document.getElementById('fullVisualizer');
    const freqData = new Uint8Array(analyser ? analyser.frequencyBinCount : 64);
    const timeData = new Uint8Array(analyser ? analyser.frequencyBinCount : 64);

    function renderFrame() {
        if (analyser) {
            analyser.getByteFrequencyData(freqData);
            analyser.getByteTimeDomainData(timeData);
        }
        const rgb = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim() || '0, 255, 157';

        if (miniCanvas) {
            const ctx = miniCanvas.getContext('2d');
            ctx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);
            const bars = 12;
            const barW = (miniCanvas.width / bars) - 2;
            for (let i = 0; i < bars; i++) {
                const raw = freqData[i] || 0;
                const val = Math.max(3, (raw / 255) * miniCanvas.height);
                ctx.fillStyle = `rgba(${rgb}, 0.85)`;
                ctx.fillRect(i * (barW + 2), miniCanvas.height - val, barW, val);
            }
        }

        if (fullCanvas) {
            const ctx = fullCanvas.getContext('2d');
            const w = fullCanvas.width;
            const h = fullCanvas.height;
            ctx.clearRect(0, 0, w, h);

            ctx.strokeStyle = `rgba(${rgb}, 0.08)`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, h / 2);
            ctx.lineTo(w, h / 2);
            ctx.stroke();

            if (synthVisMode === 'dual' || synthVisMode === 'fft') {
                const bars = 36;
                const barW = (w / bars) - 2;
                for (let i = 0; i < bars; i++) {
                    const raw = freqData[i] || 0;
                    const val = Math.max(2, (raw / 255) * (h * 0.85));
                    ctx.fillStyle = `rgba(${rgb}, ${synthVisMode === 'dual' ? 0.35 : 0.82})`;
                    ctx.fillRect(i * (barW + 2), h - val, barW, val);
                }
            }

            if (synthVisMode === 'dual' || synthVisMode === 'scope') {
                ctx.beginPath();
                ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
                ctx.lineWidth = 2;
                const sliceWidth = w / timeData.length;
                let x = 0;
                for (let i = 0; i < timeData.length; i++) {
                    const v = (timeData[i] || 128) / 128.0;
                    const y = (v * h) / 2;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                    x += sliceWidth;
                }
                ctx.stroke();
            }
        }
        requestAnimationFrame(renderFrame);
    }
    renderFrame();
}

// =========================================================
// 2. DUAL-MODE BACKGROUND: CONSTELLATION & MATRIX RAIN
// =========================================================
let bgVisualMode = 'nodes';

function initBackgroundCanvas() {
    const canvas = document.getElementById('particleCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    const particles = [];
    const count = Math.min(72, Math.max(42, Math.floor((width * height) / 21000)));
    const mouse = { x: -1000, y: -1000 };

    const fontSize = 15;
    let columns = Math.floor(width / fontSize);
    let drops = Array.from({ length: columns }, () => Math.floor(Math.random() * -24));
    const matrixChars = "0123456789ABCDEF<>/{}[]+$#*NVDA";

    window.__resetBgCanvas = () => {
        ctx.clearRect(0, 0, width, height);
        columns = Math.max(1, Math.floor(width / fontSize));
        drops = Array.from({ length: columns }, () => Math.floor(Math.random() * -18));
    };

    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        columns = Math.max(1, Math.floor(width / fontSize));
        drops = Array.from({ length: columns }, () => Math.floor(Math.random() * -18));
    });

    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    for (let i = 0; i < count; i++) {
        particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.42,
            vy: (Math.random() - 0.5) * 0.42,
            r: Math.random() * 1.9 + 1.0
        });
    }

    function animate() {
        if (document.body.classList.contains('mode-3d-walk')) {
            requestAnimationFrame(animate);
            return;
        }
        const rgb = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim() || '56, 189, 248';

        if (bgVisualMode === 'matrix') {
            ctx.fillStyle = 'rgba(7, 11, 20, 0.085)';
            ctx.fillRect(0, 0, width, height);
            ctx.font = `600 ${fontSize}px JetBrains Mono, monospace`;

            for (let i = 0; i < drops.length; i++) {
                const char = matrixChars[Math.floor(Math.random() * matrixChars.length)];
                const yPos = drops[i] * fontSize;
                if (yPos > 0) {
                    ctx.fillStyle = `rgba(${rgb}, 0.62)`;
                    ctx.fillText(char, i * fontSize, yPos);
                }
                if (yPos > height && Math.random() > 0.972) {
                    drops[i] = 0;
                }
                drops[i]++;
            }
        } else {
            ctx.clearRect(0, 0, width, height);
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;

                if (p.x < 0 || p.x > width) p.vx *= -1;
                if (p.y < 0 || p.y > height) p.vy *= -1;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${rgb}, 0.68)`;
                ctx.fill();

                for (let j = i + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
                    if (dist < 145) {
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.strokeStyle = `rgba(${rgb}, ${(1 - dist / 145) * 0.24})`;
                        ctx.lineWidth = 0.95;
                        ctx.stroke();
                    }
                }

                const mDist = Math.hypot(p.x - mouse.x, p.y - mouse.y);
                if (mDist < 190) {
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.strokeStyle = `rgba(${rgb}, ${(1 - mDist / 190) * 0.42})`;
                    ctx.lineWidth = 1.15;
                    ctx.stroke();
                }
            }
        }
        requestAnimationFrame(animate);
    }
    animate();
}

// =========================================================
// 3. SINGLE & 2x2 QUAD TRADINGVIEW ADVANCED CHART ENGINE
// =========================================================
let currentSymbol = 'NASDAQ:NVDA';
let isQuadMode = false;
let activeStudies = { macd: false, vma: false };

function buildTvUrl(sym, compact = false) {
    const studies = [];
    if (activeStudies.macd) studies.push("STD;MACD");
    if (activeStudies.vma) studies.push("STD;VWMA");

    const params = new URLSearchParams({
        symbol: sym,
        interval: 'D',
        hidesidetoolbar: compact ? '1' : '0',
        symboledit: '1',
        saveimage: '1',
        toolbarbg: '090d16',
        theme: 'dark',
        style: '1',
        timezone: 'Pacific/Guam',
        withdateranges: '1',
        showpopupbutton: '1',
        studies_overrides: '{}',
        overrides: '{}',
        enabled_features: '[]',
        disabled_features: '[]',
        locale: 'en'
    });

    if (studies.length > 0) {
        params.set('studies', studies.join('\x1f'));
    }
    return `https://s.tradingview.com/widgetembed/?${params.toString()}`;
}

function renderAdvancedChart() {
    const container = document.getElementById('tv_advanced_chart');
    if (!container) return;

    if (isQuadMode) {
        container.classList.add('quad-grid');
        const quadSymbols = [currentSymbol, 'BINANCE:BTCUSDT', 'BINANCE:SOLUSDT', 'AMEX:SPY'];
        container.innerHTML = quadSymbols.map(s => `
            <div class="tv-quad-cell">
                <iframe src="${buildTvUrl(s, true)}" allowtransparency="true" scrolling="no" allowfullscreen></iframe>
            </div>
        `).join('');
    } else {
        container.classList.remove('quad-grid');
        container.innerHTML = `<iframe src="${buildTvUrl(currentSymbol, false)}" allowtransparency="true" scrolling="no" allowfullscreen></iframe>`;
    }
}

// =========================================================
// 4. QUOTE OF THE DAY & BIBLE VERSE OF THE DAY (DAILY SEED)
// =========================================================
const DAILY_QUOTES_POOL = [
    { text: "Waste no more time arguing about what a good man should be. Be one.", author: "Marcus Aurelius // Meditations" },
    { text: "We suffer more often in imagination than in reality.", author: "Seneca // Letters from a Stoic" },
    { text: "Order and simplification are the first steps toward the mastery of a subject.", author: "Thomas Mann" },
    { text: "Victorious warriors win first and then go to war, while defeated warriors go to war first and then seek to win.", author: "Sun Tzu // The Art of War" },
    { text: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt" },
    { text: "Simplicity is the ultimate sophistication.", author: "Leonardo da Vinci" },
    { text: "He who has a why to live for can bear almost any how.", author: "Friedrich Nietzsche" },
    { text: "No man is free who is not master of himself.", author: "Epictetus // Discourses" },
    { text: "The impediment to action advances action. What stands in the way becomes the way.", author: "Marcus Aurelius" },
    { text: "Luck is what happens when preparation meets opportunity.", author: "Seneca" },
    { text: "Discipline equals freedom.", author: "Jocko Willink" },
    { text: "First say to yourself what you would be; and then do what you have to do.", author: "Epictetus" },
    { text: "Well done is better than well said.", author: "Benjamin Franklin" },
    { text: "In the midst of chaos, there is also opportunity.", author: "Sun Tzu" },
    { text: "Quality is not an act, it is a habit.", author: "Aristotle" },
    { text: "If a man knows not to which port he sails, no wind is favorable.", author: "Seneca" },
    { text: "You have power over your mind — not outside events. Realize this, and you will find strength.", author: "Marcus Aurelius" },
    { text: "Vision without execution is just hallucination.", author: "Thomas Edison" },
    { text: "Small daily improvements over time lead to stunning results.", author: "Robin Sharma" },
    { text: "It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.", author: "Seneca" },
    { text: "The best way to predict the future is to invent it.", author: "Alan Kay" }
];

const DAILY_VERSES_POOL = [
    { ref: "PROVERBS 3:5-6", text: "Trust in the LORD with all your heart, and do not lean on your own understanding. In all your ways acknowledge him, and he will make straight your paths." },
    { ref: "JOSHUA 1:9", text: "Have I not commanded you? Be strong and courageous. Do not be frightened, and do not be dismayed, for the LORD your God is with you wherever you go." },
    { ref: "PHILIPPIANS 4:13", text: "I can do all things through him who strengthens me." },
    { ref: "ISAIAH 40:31", text: "But they who wait for the LORD shall renew their strength; they shall mount up with wings like eagles; they shall run and not be weary; they shall walk and not faint." },
    { ref: "PSALM 23:1-3", text: "The LORD is my shepherd; I shall not want. He makes me lie down in green pastures. He leads me beside still waters. He restores my soul." },
    { ref: "ROMANS 8:28", text: "And we know that for those who love God all things work together for good, for those who are called according to his purpose." },
    { ref: "PROVERBS 16:3", text: "Commit your work to the LORD, and your plans will be established." },
    { ref: "MATTHEW 6:33", text: "But seek first the kingdom of God and his righteousness, and all these things will be added to you." },
    { ref: "PSALM 46:1", text: "God is our refuge and strength, a very present help in trouble." },
    { ref: "JEREMIAH 29:11", text: "For I know the plans I have for you, declares the LORD, plans for welfare and not for evil, to give you a future and a hope." },
    { ref: "2 TIMOTHY 1:7", text: "For God gave us a spirit not of fear but of power and love and self-control." },
    { ref: "PSALM 119:105", text: "Your word is a lamp to my feet and a light to my path." },
    { ref: "PROVERBS 27:17", text: "Iron sharpens iron, and one man sharpens another." },
    { ref: "ROMANS 12:2", text: "Do not be conformed to this world, but be transformed by the renewal of your mind, that by testing you may discern what is the will of God." },
    { ref: "ISAIAH 41:10", text: "Fear not, for I am with you; be not dismayed, for I am your God; I will strengthen you, I will help you, I will uphold you with my righteous right hand." },
    { ref: "COLOSSIANS 3:23", text: "Whatever you do, work heartily, as for the Lord and not for men." },
    { ref: "JOHN 14:27", text: "Peace I leave with you; my peace I give to you. Not as the world gives do I give to you. Let not your hearts be troubled, neither let them be afraid." },
    { ref: "GALATIANS 6:9", text: "And let us not grow weary of doing good, for in due season we will reap, if we do not give up." },
    { ref: "JAMES 1:5", text: "If any of you lacks wisdom, let him ask God, who gives generously to all without reproach, and it will be given him." },
    { ref: "PSALM 91:1-2", text: "He who dwells in the shelter of the Most High will abide in the shadow of the Almighty. I will say to the LORD, 'My refuge and my fortress, my God, in whom I trust.'" },
    { ref: "PROVERBS 4:23", text: "Keep your heart with all vigilance, for from it flow the springs of life." }
];

// =========================================================
// 5. FINVIZ MARKET HEATMAP DATA & ENGINE
// =========================================================
const FINVIZ_MARKET_DATA = [
    // TECH & SEMICONDUCTORS
    { ticker: 'NVDA', name: 'NVIDIA Corp', sector: 'TECH', group: 'SEMIS & AI', cap: 3450, price: 141.80, chg1d: 2.84, chg1w: 6.40, chgYtd: 182.5, tvSym: 'NASDAQ:NVDA' },
    { ticker: 'MSFT', name: 'Microsoft Corp', sector: 'TECH', group: 'SOFTWARE & CLOUD', cap: 3180, price: 428.50, chg1d: 1.12, chg1w: 2.35, chgYtd: 15.4, tvSym: 'NASDAQ:MSFT' },
    { ticker: 'AAPL', name: 'Apple Inc', sector: 'TECH', group: 'CONSUMER TECH', cap: 3520, price: 233.40, chg1d: 0.65, chg1w: 1.80, chgYtd: 21.8, tvSym: 'NASDAQ:AAPL' },
    { ticker: 'AVGO', name: 'Broadcom Inc', sector: 'TECH', group: 'SEMIS & AI', cap: 830, price: 178.20, chg1d: 2.15, chg1w: 4.10, chgYtd: 58.2, tvSym: 'NASDAQ:AVGO' },
    { ticker: 'AMD', name: 'Advanced Micro Devices', sector: 'TECH', group: 'SEMIS & AI', cap: 255, price: 156.90, chg1d: -1.18, chg1w: 1.90, chgYtd: 12.1, tvSym: 'NASDAQ:AMD' },
    { ticker: 'ORCL', name: 'Oracle Corp', sector: 'TECH', group: 'SOFTWARE & CLOUD', cap: 480, price: 174.10, chg1d: 1.64, chg1w: 3.80, chgYtd: 64.0, tvSym: 'NYSE:ORCL' },
    { ticker: 'CRM', name: 'Salesforce Inc', sector: 'TECH', group: 'SOFTWARE & CLOUD', cap: 285, price: 291.00, chg1d: 0.92, chg1w: 2.10, chgYtd: 14.2, tvSym: 'NYSE:CRM' },
    { ticker: 'INTC', name: 'Intel Corp', sector: 'TECH', group: 'SEMIS & AI', cap: 98, price: 22.85, chg1d: -2.14, chg1w: -3.50, chgYtd: -48.0, tvSym: 'NASDAQ:INTC' },
    { ticker: 'PLTR', name: 'Palantir Technologies', sector: 'TECH', group: 'SEMIS & AI', cap: 140, price: 62.40, chg1d: 3.65, chg1w: 9.20, chgYtd: 245.0, tvSym: 'NYSE:PLTR' },

    // COMMUNICATION & CONSUMER
    { ticker: 'GOOGL', name: 'Alphabet Inc', sector: 'CONSUMER', group: 'INTERNET & MEDIA', cap: 2050, price: 166.80, chg1d: 0.88, chg1w: 1.45, chgYtd: 19.6, tvSym: 'NASDAQ:GOOGL' },
    { ticker: 'AMZN', name: 'Amazon.com Inc', sector: 'CONSUMER', group: 'E-COMM & CLOUD', cap: 2010, price: 191.20, chg1d: 1.42, chg1w: 3.10, chgYtd: 26.4, tvSym: 'NASDAQ:AMZN' },
    { ticker: 'META', name: 'Meta Platforms', sector: 'CONSUMER', group: 'INTERNET & MEDIA', cap: 1480, price: 586.00, chg1d: 1.95, chg1w: 4.25, chgYtd: 65.8, tvSym: 'NASDAQ:META' },
    { ticker: 'TSLA', name: 'Tesla Inc', sector: 'CONSUMER', group: 'AUTO & ROBOTICS', cap: 820, price: 258.50, chg1d: 3.12, chg1w: 8.40, chgYtd: 11.2, tvSym: 'NASDAQ:TSLA' },
    { ticker: 'WMT', name: 'Walmart Inc', sector: 'CONSUMER', group: 'RETAIL GIANTS', cap: 650, price: 81.30, chg1d: 0.54, chg1w: 1.20, chgYtd: 52.0, tvSym: 'NYSE:WMT' },
    { ticker: 'HD', name: 'Home Depot Inc', sector: 'CONSUMER', group: 'RETAIL GIANTS', cap: 395, price: 398.00, chg1d: -0.62, chg1w: 0.90, chgYtd: 15.1, tvSym: 'NYSE:HD' },
    { ticker: 'NFLX', name: 'Netflix Inc', sector: 'CONSUMER', group: 'INTERNET & MEDIA', cap: 325, price: 754.00, chg1d: 2.30, chg1w: 5.60, chgYtd: 54.8, tvSym: 'NASDAQ:NFLX' },

    // FINANCE & HEALTH
    { ticker: 'BRK.B', name: 'Berkshire Hathaway', sector: 'FINANCE', group: 'FINANCIALS', cap: 980, price: 454.20, chg1d: 0.45, chg1w: 1.15, chgYtd: 25.4, tvSym: 'NYSE:BRK.B' },
    { ticker: 'JPM', name: 'JPMorgan Chase', sector: 'FINANCE', group: 'FINANCIALS', cap: 645, price: 228.90, chg1d: 1.38, chg1w: 3.40, chgYtd: 34.2, tvSym: 'NYSE:JPM' },
    { ticker: 'V', name: 'Visa Inc', sector: 'FINANCE', group: 'FINANCIALS', cap: 570, price: 288.40, chg1d: 0.32, chg1w: 0.95, chgYtd: 11.0, tvSym: 'NYSE:V' },
    { ticker: 'GS', name: 'Goldman Sachs', sector: 'FINANCE', group: 'FINANCIALS', cap: 175, price: 528.00, chg1d: 1.85, chg1w: 4.10, chgYtd: 36.8, tvSym: 'NYSE:GS' },
    { ticker: 'LLY', name: 'Eli Lilly & Co', sector: 'FINANCE', group: 'HEALTHCARE', cap: 810, price: 892.00, chg1d: -0.95, chg1w: -1.80, chgYtd: 51.4, tvSym: 'NYSE:LLY' },
    { ticker: 'UNH', name: 'UnitedHealth Group', sector: 'FINANCE', group: 'HEALTHCARE', cap: 525, price: 568.00, chg1d: -1.42, chg1w: -2.90, chgYtd: 8.2, tvSym: 'NYSE:UNH' },

    // INDUSTRIAL, ENERGY & SHIPPING
    { ticker: 'XOM', name: 'Exxon Mobil Corp', sector: 'IND_ENERGY', group: 'ENERGY & SHIPPING', cap: 530, price: 119.80, chg1d: -0.78, chg1w: 1.60, chgYtd: 19.5, tvSym: 'NYSE:XOM' },
    { ticker: 'CVX', name: 'Chevron Corp', sector: 'IND_ENERGY', group: 'ENERGY & SHIPPING', cap: 275, price: 151.40, chg1d: -0.52, chg1w: 0.85, chgYtd: 2.4, tvSym: 'NYSE:CVX' },
    { ticker: 'GE', name: 'GE Aerospace', sector: 'IND_ENERGY', group: 'AEROSPACE & IND', cap: 205, price: 188.60, chg1d: 1.74, chg1w: 3.90, chgYtd: 78.4, tvSym: 'NYSE:GE' },
    { ticker: 'CAT', name: 'Caterpillar Inc', sector: 'IND_ENERGY', group: 'AEROSPACE & IND', cap: 190, price: 392.10, chg1d: 0.96, chg1w: 2.20, chgYtd: 32.8, tvSym: 'NYSE:CAT' },
    { ticker: 'LMT', name: 'Lockheed Martin', sector: 'IND_ENERGY', group: 'AEROSPACE & IND', cap: 142, price: 584.00, chg1d: 0.68, chg1w: 1.75, chgYtd: 29.1, tvSym: 'NYSE:LMT' },
    { ticker: 'NAT', name: 'Nordic American Tankers', sector: 'IND_ENERGY', group: 'ENERGY & SHIPPING', cap: 65, price: 3.45, chg1d: 1.47, chg1w: 2.95, chgYtd: -12.0, tvSym: 'NYSE:NAT' },

    // CRYPTO & DIGITAL ASSETS
    { ticker: 'BTC', name: 'Bitcoin / USD', sector: 'CRYPTO', group: 'DIGITAL ASSETS', cap: 1360, price: 68450, chg1d: 2.45, chg1w: 7.80, chgYtd: 62.4, tvSym: 'BINANCE:BTCUSDT' },
    { ticker: 'ETH', name: 'Ethereum / USD', sector: 'CRYPTO', group: 'DIGITAL ASSETS', cap: 320, price: 2640, chg1d: 1.65, chg1w: 4.50, chgYtd: 15.2, tvSym: 'BINANCE:ETHUSDT' },
    { ticker: 'SOL', name: 'Solana / USD', sector: 'CRYPTO', group: 'DIGITAL ASSETS', cap: 195, price: 174.20, chg1d: 4.18, chg1w: 12.60, chgYtd: 71.5, tvSym: 'BINANCE:SOLUSDT' }
];

// =========================================================
// 6. WORLD & FINANCIAL HEADLINES FALLBACK & LIVE RSS POOL
// =========================================================
const FALLBACK_HEADLINES_POOL = [
    { title: "NVIDIA & Next-Gen AI Data Center Demand Drives Record Semiconductor Capital Flows", cat: "FINANCE", source: "MarketWatch", url: "https://www.marketwatch.com/" },
    { title: "S&P 500 & Nasdaq Hold Near Record Territory as Institutional Tech Earnings Beat Estimates", cat: "FINANCE", source: "CNBC Markets", url: "https://www.cnbc.com/markets/" },
    { title: "Federal Reserve Signals Data-Dependent Rate Path Amid Resilient US Labor Telemetry", cat: "FINANCE", source: "Wall Street Journal", url: "https://www.wsj.com/news/markets" },
    { title: "Indo-Pacific Maritime Logistics & Guam Strategic Infrastructure Expansion Accelerated", cat: "WORLD", source: "Reuters World", url: "https://www.reuters.com/world/" },
    { title: "Bitcoin & Solana Lead Digital Asset Inflows as Institutional ETF Volumes Surge", cat: "FINANCE", source: "CoinDesk", url: "https://www.coindesk.com/" },
    { title: "Global Container Freight & Tanker Rates Firm Up Across Trans-Pacific Shipping Lanes", cat: "FINANCE", source: "Financial Times", url: "https://www.ft.com/" },
    { title: "G7 & Pacific Rim Ministers Convene on Semiconductor Supply Chain Resilience", cat: "WORLD", source: "BBC World", url: "https://www.bbc.com/news/world" },
    { title: "US Treasury Yields Stabilize Ahead of Key Quarterly GDP and Inflation Releases", cat: "FINANCE", source: "Barrons", url: "https://www.barrons.com/" },
    { title: "Hyperscale Cloud Providers Expand Nuclear & Modular Power Agreements for AI Clusters", cat: "FINANCE", source: "Bloomberg Tech", url: "https://www.bloomberg.com/" },
    { title: "Western Pacific Weather Center Monitors Tropical Wave Development East of Mariana Islands", cat: "WORLD", source: "Guam PDN", url: "https://www.guampdn.com/" },
    { title: "Gold & Sovereign Bullion Reserves Reach New Highs on Central Bank Diversification", cat: "FINANCE", source: "MarketWatch", url: "https://www.marketwatch.com/" },
    { title: "European Central Bank Weighs Industrial Stimulus as Manufacturing PMI Stabilizes", cat: "WORLD", source: "BBC Business", url: "https://www.bbc.com/news/business" },
    { title: "Starlink Low-Earth Orbit Direct-to-Cell Constellation Completes New Orbital Shell", cat: "WORLD", source: "WIRED", url: "https://www.wired.com/" },
    { title: "US Mortgage Rates & Housing Inventory Show Seasonal Shift Across Western Markets", cat: "FINANCE", source: "CNBC Finance", url: "https://www.cnbc.com/real-estate/" },
    { title: "Defense & Aerospace Contractors Report Record Backlog on Allied Modernization Orders", cat: "FINANCE", source: "Defense News", url: "https://www.defensenews.com/" },
    { title: "Japan Nikkei 225 Advances as Export Automakers & Robotics Firms Post Strong Guidance", cat: "WORLD", source: "Nikkei Asia", url: "https://asia.nikkei.com/" },
    { title: "Crude Oil & LNG Tanker Charter Markets React to Global Energy Inventory Drawdowns", cat: "FINANCE", source: "OilPrice", url: "https://oilprice.com/" },
    { title: "Autonomous Robotics & Industrial AI Adoption Accelerates in Global Port Terminals", cat: "WORLD", source: "Popular Mechanics", url: "https://www.popularmechanics.com/" },
    { title: "Cybersecurity Agencies Issue Advisory on Next-Gen Zero-Trust Enterprise Infrastructure", cat: "WORLD", source: "The Hacker News", url: "https://thehackernews.com/" },
    { title: "Finviz Sector Breadth Shows Technology, Financials & Industrials Leading Market Momentum", cat: "FINANCE", source: "Finviz News", url: "https://finviz.com/news.ashx" }
];

// =========================================================
// 7. MAIN DASHBOARD & HOLO-WINDOWS INITIALIZATION
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
    initBackgroundCanvas();
    renderAdvancedChart();

    // Spotlight Mouse Tracking
    document.addEventListener('mousemove', (e) => {
        document.querySelectorAll('.spotlight-card').forEach(card => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
            card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
        });
    });

    // Background Mode Toggle (Constellation vs Matrix Digital Rain)
    const bgModeToggle = document.getElementById('bgModeToggle');
    const bgModeLabel = document.getElementById('bgModeLabel');
    if (bgModeToggle) {
        bgModeToggle.addEventListener('click', () => {
            sfx.theme();
            bgVisualMode = bgVisualMode === 'nodes' ? 'matrix' : 'nodes';
            bgModeLabel.textContent = bgVisualMode === 'nodes' ? 'NODES' : 'MATRIX';
            window.__resetBgCanvas?.();
        });
    }

    // Draggable Floating Holo-Windows & Dock Toggles
    let topZ = 1100;
    function toggleHoloWindow(targetId, forceOpen = null) {
        const win = document.getElementById(targetId);
        if (!win) return;
        const wasOpen = win.classList.contains('open');
        if (forceOpen === true) win.classList.add('open');
        else if (forceOpen === false) win.classList.remove('open');
        else win.classList.toggle('open');

        const isNowOpen = win.classList.contains('open');
        if (isNowOpen !== wasOpen && soundEnabled && window.CommandAudio?.playEvent) {
            window.CommandAudio.playEvent(isNowOpen ? 'panelOpen' : 'panelClose');
        }

        const dockBtn = document.querySelector(`.dock-btn[data-open="${targetId}"]`);
        if (dockBtn) dockBtn.classList.toggle('active', isNowOpen);
        if (isNowOpen) {
            win.style.zIndex = ++topZ;
        }
    }

    document.querySelectorAll('.dock-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.theme();
            toggleHoloWindow(btn.dataset.open);
        });
    });

    const openAddNodeBtn = document.getElementById('openAddNodeBtn');
    if (openAddNodeBtn) {
        openAddNodeBtn.addEventListener('click', () => {
            sfx.theme();
            toggleHoloWindow('winAddNode');
        });
    }

    document.querySelectorAll('.holo-close').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            const targetId = btn.dataset.close;
            toggleHoloWindow(targetId, false);
            if (targetId === 'winCinema') {
                const wrap = document.getElementById('cinemaPlayerWrap');
                if (wrap) wrap.innerHTML = '';
            }
        });
    });

    document.querySelectorAll('.holo-window').forEach(win => {
        const header = win.querySelector('.holo-header');
        if (!header) return;
        let isDragging = false, startX = 0, startY = 0, origX = 0, origY = 0;

        win.addEventListener('mousedown', () => { win.style.zIndex = ++topZ; });

        header.addEventListener('mousedown', (e) => {
            if (e.target.closest('button') || e.target.closest('a') || e.target.closest('select')) return;
            isDragging = true;
            const rect = win.getBoundingClientRect();
            win.style.transform = 'none';
            win.style.left = `${rect.left}px`;
            win.style.top = `${rect.top}px`;
            win.style.right = 'auto';
            origX = rect.left;
            origY = rect.top;
            startX = e.clientX;
            startY = e.clientY;
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            win.style.left = `${Math.max(0, origX + (e.clientX - startX))}px`;
            win.style.top = `${Math.max(0, origY + (e.clientY - startY))}px`;
        });

        window.addEventListener('mouseup', () => { isDragging = false; });
    });

    // =========================================================
    // FEATURE 1: SONIC SYNTH WORKSTATION v5 CONTROLLER
    // =========================================================
    const quickSynthSelect = document.getElementById('quickSynthSelect');
    if (quickSynthSelect) {
        quickSynthSelect.addEventListener('change', (e) => setAmbientMode(e.target.value));
    }

    document.querySelectorAll('.synth-mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            setAmbientMode(btn.dataset.mode);
        });
    });

    const synthVisModeBtn = document.getElementById('synthVisModeBtn');
    if (synthVisModeBtn) {
        synthVisModeBtn.addEventListener('click', () => {
            sfx.click();
            const modes = ['dual', 'fft', 'scope'];
            const labels = { dual: 'SCOPE + FFT', fft: 'SPECTRUM BARS', scope: 'OSCILLOSCOPE' };
            synthVisMode = modes[(modes.indexOf(synthVisMode) + 1) % modes.length];
            synthVisModeBtn.textContent = labels[synthVisMode];
        });
    }

    const synthPresetList = document.getElementById('synthPresetList');
    function applySynthPreset(preset) {
        synthPatch.name = preset.name;
        synthPatch.osc1 = preset.osc1;
        synthPatch.osc2 = preset.osc2;
        synthPatch.detune = preset.detune;
        synthPatch.subMix = preset.subMix;
        synthPatch.filterType = preset.filterType;
        synthPatch.resonance = preset.resonance;
        synthPatch.lfoRate = preset.lfoRate;
        synthPatch.delayMix = preset.delayMix;
        synthPatch.attack = preset.attack;
        synthPatch.decay = preset.decay;
        synthPatch.sustain = preset.sustain;
        synthPatch.release = preset.release;
        synthPatch.drumMode = preset.drumMode || null;
        musicCutoff = preset.cutoff || 1800;

        // Sync UI controls
        const elOsc1 = document.getElementById('synthOsc1Type');
        const elOsc2 = document.getElementById('synthOsc2Type');
        const elDet = document.getElementById('synthDetune');
        const elSub = document.getElementById('synthSubMix');
        const elFil = document.getElementById('synthFilterType');
        const elRes = document.getElementById('synthResonance');
        const elLfo = document.getElementById('synthLfoRate');
        const elDel = document.getElementById('synthDelayMix');
        const elAtk = document.getElementById('synthAttack');
        const elDec = document.getElementById('synthDecay');
        const elSus = document.getElementById('synthSustain');
        const elRel = document.getElementById('synthRelease');
        const elCut = document.getElementById('synthCutoff');
        const elCutVal = document.getElementById('synthCutoffVal');
        const elPatchName = document.getElementById('synthActivePatchName');

        if (elOsc1) elOsc1.value = synthPatch.osc1;
        if (elOsc2) elOsc2.value = synthPatch.osc2;
        if (elDet) elDet.value = synthPatch.detune;
        if (elSub) elSub.value = Math.round(synthPatch.subMix * 100);
        if (elFil) elFil.value = synthPatch.filterType;
        if (elRes) elRes.value = synthPatch.resonance;
        if (elLfo) elLfo.value = synthPatch.lfoRate;
        if (elDel) elDel.value = Math.round(synthPatch.delayMix * 100);
        if (elAtk) elAtk.value = Math.round(synthPatch.attack * 1000);
        if (elDec) elDec.value = Math.round(synthPatch.decay * 1000);
        if (elSus) elSus.value = Math.round(synthPatch.sustain * 100);
        if (elRel) elRel.value = Math.round(synthPatch.release * 1000);
        if (elCut) elCut.value = musicCutoff;
        if (elCutVal) elCutVal.textContent = musicCutoff >= 1000 ? `${(musicCutoff / 1000).toFixed(1)}kHz` : `${musicCutoff}Hz`;
        if (elPatchName) elPatchName.textContent = `PATCH: ${synthPatch.name.toUpperCase()}`;

        if (globalFilterNode && audioCtx) {
            globalFilterNode.type = synthPatch.filterType;
            globalFilterNode.frequency.setValueAtTime(musicCutoff, audioCtx.currentTime);
            globalFilterNode.Q.setValueAtTime(synthPatch.resonance, audioCtx.currentTime);
        }
        if (synthDelayWet && audioCtx) {
            synthDelayWet.gain.setValueAtTime(synthPatch.delayMix, audioCtx.currentTime);
        }
    }

    function renderSynthPresets(category) {
        if (!synthPresetList) return;
        const presets = SYNTH_PRESET_LIBRARY[category] || [];
        synthPresetList.innerHTML = '';
        presets.forEach((p, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'synth-preset-pill' + (p.name === synthPatch.name ? ' active' : '');
            btn.textContent = p.name;
            btn.addEventListener('click', () => {
                document.querySelectorAll('.synth-preset-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                applySynthPreset(p);
                triggerSynthNote(261.63, p.name);
            });
            synthPresetList.appendChild(btn);
            if (idx === 0 && synthPatch.category !== category) {
                // keep ready
            }
        });
    }

    document.querySelectorAll('.synth-cat-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            document.querySelectorAll('.synth-cat-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const cat = btn.dataset.scat;
            synthPatch.category = cat;
            renderSynthPresets(cat);
            const firstPreset = (SYNTH_PRESET_LIBRARY[cat] || [])[0];
            if (firstPreset) {
                applySynthPreset(firstPreset);
                renderSynthPresets(cat);
                triggerSynthNote(261.63, firstPreset.name);
            }
        });
    });
    renderSynthPresets('lead');

    // Live Synth Parameter Bindings
    const bindSynthParam = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', (e) => fn(e.target.value));
    };
    bindSynthParam('synthOsc1Type', v => { synthPatch.osc1 = v; synthPatch.drumMode = null; });
    bindSynthParam('synthOsc2Type', v => { synthPatch.osc2 = v; synthPatch.drumMode = null; });
    bindSynthParam('synthDetune', v => { synthPatch.detune = parseFloat(v); });
    bindSynthParam('synthSubMix', v => { synthPatch.subMix = parseFloat(v) / 100; });
    bindSynthParam('synthFilterType', v => {
        synthPatch.filterType = v;
        if (globalFilterNode) globalFilterNode.type = v;
    });
    bindSynthParam('synthResonance', v => {
        synthPatch.resonance = parseFloat(v);
        if (globalFilterNode && audioCtx) globalFilterNode.Q.setValueAtTime(synthPatch.resonance, audioCtx.currentTime);
    });
    bindSynthParam('synthLfoRate', v => { synthPatch.lfoRate = parseFloat(v); });
    bindSynthParam('synthDelayMix', v => {
        synthPatch.delayMix = parseFloat(v) / 100;
        if (synthDelayWet && audioCtx) synthDelayWet.gain.setValueAtTime(synthPatch.delayMix, audioCtx.currentTime);
    });
    bindSynthParam('synthAttack', v => { synthPatch.attack = parseFloat(v) / 1000; });
    bindSynthParam('synthDecay', v => { synthPatch.decay = parseFloat(v) / 1000; });
    bindSynthParam('synthSustain', v => { synthPatch.sustain = parseFloat(v) / 100; });
    bindSynthParam('synthRelease', v => { synthPatch.release = parseFloat(v) / 1000; });

    const synthVolume = document.getElementById('synthVolume');
    const synthVolVal = document.getElementById('synthVolVal');
    if (synthVolume) {
        synthVolume.addEventListener('input', (e) => {
            const v = e.target.value;
            synthVolVal.textContent = `${v}%`;
            if (masterMusicGain) masterMusicGain.gain.value = v / 100;
        });
    }

    const synthBpm = document.getElementById('synthBpm');
    const synthBpmVal = document.getElementById('synthBpmVal');
    if (synthBpm) {
        synthBpm.addEventListener('input', (e) => {
            musicBpm = parseInt(e.target.value, 10);
            synthBpmVal.textContent = musicBpm;
            if (currentMusicMode !== 'off') setAmbientMode(currentMusicMode);
        });
    }

    const synthCutoff = document.getElementById('synthCutoff');
    const synthCutoffVal = document.getElementById('synthCutoffVal');
    if (synthCutoff) {
        synthCutoff.addEventListener('input', (e) => {
            musicCutoff = parseInt(e.target.value, 10);
            synthCutoffVal.textContent = musicCutoff >= 1000 ? `${(musicCutoff / 1000).toFixed(1)}kHz` : `${musicCutoff}Hz`;
            if (globalFilterNode && audioCtx) {
                globalFilterNode.frequency.setValueAtTime(musicCutoff, audioCtx.currentTime);
            }
        });
    }

    // Playable Piano Keys + Octave + Arpeggiator + Drum Pads
    const synthOctLabel = document.getElementById('synthOctLabel');
    document.getElementById('synthOctDown')?.addEventListener('click', () => {
        synthOctaveShift = Math.max(-2, synthOctaveShift - 1);
        if (synthOctLabel) synthOctLabel.textContent = `OCT ${synthOctaveShift >= 0 ? '+' + synthOctaveShift : synthOctaveShift}`;
    });
    document.getElementById('synthOctUp')?.addEventListener('click', () => {
        synthOctaveShift = Math.min(2, synthOctaveShift + 1);
        if (synthOctLabel) synthOctLabel.textContent = `OCT ${synthOctaveShift >= 0 ? '+' + synthOctaveShift : synthOctaveShift}`;
    });

    const synthHoldToggle = document.getElementById('synthHoldToggle');
    if (synthHoldToggle) {
        synthHoldToggle.addEventListener('click', () => {
            synthArpActive = !synthArpActive;
            synthHoldToggle.textContent = synthArpActive ? 'ARP ON' : 'ARP OFF';
            synthHoldToggle.classList.toggle('highlight-mini', synthArpActive);
            if (synthArpInterval) {
                clearInterval(synthArpInterval);
                synthArpInterval = null;
            }
            if (synthArpActive) {
                const arpChord = [261.63, 311.13, 392.00, 523.25, 392.00, 311.13];
                let idx = 0;
                synthArpInterval = setInterval(() => {
                    triggerSynthNote(arpChord[idx % arpChord.length], 'ARP');
                    idx++;
                }, Math.round((60 / musicBpm / 2) * 1000));
            }
        });
    }

    const pianoKeys = document.querySelectorAll('.piano-key');
    const keyMap = {};
    pianoKeys.forEach(k => {
        const noteFreq = parseFloat(k.dataset.note);
        const kChar = (k.dataset.key || '').toLowerCase();
        if (kChar) keyMap[kChar] = { freq: noteFreq, el: k };

        k.addEventListener('mousedown', () => {
            k.classList.add('playing');
            triggerSynthNote(noteFreq, k.querySelector('span')?.textContent || '');
        });
        k.addEventListener('mouseup', () => k.classList.remove('playing'));
        k.addEventListener('mouseleave', () => k.classList.remove('playing'));
    });

    document.querySelectorAll('.drum-pad-btn').forEach(pad => {
        pad.addEventListener('click', () => {
            triggerSynthDrum(pad.dataset.drum);
        });
    });

    // Keyboard playing when winSynth is open and user is not typing in an input
    window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
        const winSynth = document.getElementById('winSynth');
        if (winSynth && winSynth.classList.contains('open')) {
            const mapped = keyMap[e.key.toLowerCase()];
            if (mapped) {
                mapped.el.classList.add('playing');
                triggerSynthNote(mapped.freq, mapped.el.querySelector('span')?.textContent || '');
            }
        }
    });
    window.addEventListener('keyup', (e) => {
        const mapped = keyMap[e.key.toLowerCase()];
        if (mapped) mapped.el.classList.remove('playing');
    });

    // =========================================================
    // FEATURE 11: WEATHER + SUN/MOON TIME-OF-DAY INDICATOR
    // =========================================================
    const weatherPresets = [
        { name: 'AGAT, GU', lat: 13.388, lon: 144.658, fallbackTemp: 84 },
        { name: 'HAGATNA, GU', lat: 13.475, lon: 144.748, fallbackTemp: 85 },
        { name: 'HONOLULU, HI', lat: 21.306, lon: -157.858, fallbackTemp: 81 },
        { name: 'TOKYO, JP', lat: 35.676, lon: 139.650, fallbackTemp: 68 }
    ];
    let currentWeatherIdx = parseInt(localStorage.getItem('lucas_weather_idx') || '0', 10) % weatherPresets.length;

    async function fetchAndRenderWeather() {
        const loc = weatherPresets[currentWeatherIdx];
        const iconEl = document.getElementById('timeOfDayIcon');
        const tempEl = document.getElementById('weatherTempDisplay');
        const locEl = document.getElementById('weatherLocDisplay');
        if (!iconEl || !tempEl || !locEl) return;

        locEl.textContent = loc.name;

        // Time heuristic fallback (6:00 AM to 6:30 PM = Daytime)
        const nowHr = new Date().getHours() + (new Date().getMinutes() / 60);
        let isDaytime = (nowHr >= 6 && nowHr < 18.5);
        let tempF = loc.fallbackTemp;

        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,is_day,weather_code&temperature_unit=fahrenheit&timezone=auto`;
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                if (data.current) {
                    tempF = Math.round(data.current.temperature_2m);
                    isDaytime = data.current.is_day === 1;
                }
            }
        } catch (err) {
            // Graceful fallback based on time of day
            tempF = isDaytime ? loc.fallbackTemp : (loc.fallbackTemp - 5);
        }

        tempEl.textContent = `${tempF}°F`;
        if (isDaytime) {
            iconEl.className = 'fa-solid fa-sun weather-sun-icon';
            iconEl.title = 'Daytime // Solar Active';
        } else {
            iconEl.className = 'fa-solid fa-moon weather-moon-icon';
            iconEl.title = 'Nighttime // Lunar Active';
        }
    }

    const headerWeatherBtn = document.getElementById('headerWeatherBtn');
    if (headerWeatherBtn) {
        headerWeatherBtn.addEventListener('click', (e) => {
            sfx.click();
            if (e.shiftKey) {
                toggleHoloWindow('winRadar');
            } else {
                currentWeatherIdx = (currentWeatherIdx + 1) % weatherPresets.length;
                localStorage.setItem('lucas_weather_idx', String(currentWeatherIdx));
                fetchAndRenderWeather();
            }
        });
    }
    fetchAndRenderWeather();
    setInterval(fetchAndRenderWeather, 10 * 60 * 1000);

    // =========================================================
    // FEATURES 7 & 8: QUOTE OF THE DAY & BIBLE VERSE OF THE DAY
    // =========================================================
    const todayKey = new Date().toISOString().slice(0, 10);
    let dateHash = 0;
    for (let i = 0; i < todayKey.length; i++) {
        dateHash = (dateHash * 31 + todayKey.charCodeAt(i)) % 100000;
    }

    let currentQuoteIdx = dateHash % DAILY_QUOTES_POOL.length;
    let currentVerseIdx = dateHash % DAILY_VERSES_POOL.length;

    function renderDailyQuote(isDaily = false) {
        const q = DAILY_QUOTES_POOL[currentQuoteIdx];
        const qText = document.getElementById('quoteText');
        const qAuthor = document.getElementById('quoteAuthor');
        const qSeed = document.getElementById('quoteSeedLabel');
        if (qText) qText.textContent = `"${q.text}"`;
        if (qAuthor) qAuthor.textContent = `— ${q.author}`;
        if (qSeed) qSeed.textContent = isDaily ? `SEED // ${todayKey}` : `ARCHIVE #${currentQuoteIdx + 1}`;
    }

    function renderDailyVerse() {
        const v = DAILY_VERSES_POOL[currentVerseIdx];
        const vText = document.getElementById('verseText');
        const vRef = document.getElementById('verseRef');
        if (vText) vText.textContent = `"${v.text}"`;
        if (vRef) vRef.textContent = v.ref;
    }

    renderDailyQuote(true);
    renderDailyVerse();

    document.getElementById('nextQuoteBtn')?.addEventListener('click', () => {
        sfx.click();
        currentQuoteIdx = (currentQuoteIdx + 1) % DAILY_QUOTES_POOL.length;
        renderDailyQuote(false);
    });

    document.getElementById('copyQuoteBtn')?.addEventListener('click', () => {
        sfx.theme();
        const q = DAILY_QUOTES_POOL[currentQuoteIdx];
        navigator.clipboard?.writeText(`"${q.text}" — ${q.author}`);
        const seedEl = document.getElementById('quoteSeedLabel');
        if (seedEl) {
            seedEl.textContent = 'COPIED!';
            setTimeout(() => renderDailyQuote(false), 1200);
        }
    });

    document.getElementById('nextVerseBtn')?.addEventListener('click', () => {
        sfx.click();
        currentVerseIdx = (currentVerseIdx + 1) % DAILY_VERSES_POOL.length;
        renderDailyVerse();
    });

    document.getElementById('copyVerseBtn')?.addEventListener('click', () => {
        sfx.theme();
        const v = DAILY_VERSES_POOL[currentVerseIdx];
        navigator.clipboard?.writeText(`"${v.text}" (${v.ref})`);
        const refEl = document.getElementById('verseRef');
        if (refEl) {
            const orig = refEl.textContent;
            refEl.textContent = 'COPIED!';
            setTimeout(() => { refEl.textContent = orig; }, 1200);
        }
    });

    // =========================================================
    // FEATURE 5: FINVIZ-STYLE MARKET HEATMAP
    // =========================================================
    let activeHeatmapSector = 'ALL';
    let activeHeatmapTf = '1d';
    const finvizTreemap = document.getElementById('finvizTreemap');
    const heatmapTooltip = document.getElementById('heatmapTooltip');

    function getFinvizColor(pct) {
        if (pct >= 3.0) return '#16a34a';
        if (pct >= 1.5) return '#15803d';
        if (pct >= 0.25) return '#14532d';
        if (pct > -0.25) return '#1e293b';
        if (pct > -1.5) return '#581c24';
        if (pct > -3.0) return '#991b1b';
        return '#dc2626';
    }

    function renderFinvizHeatmap() {
        if (!finvizTreemap) return;
        finvizTreemap.innerHTML = '';

        const filtered = FINVIZ_MARKET_DATA.filter(item =>
            activeHeatmapSector === 'ALL' || item.sector === activeHeatmapSector
        );

        // Group by sub-group
        const groups = {};
        filtered.forEach(item => {
            if (!groups[item.group]) groups[item.group] = [];
            groups[item.group].push(item);
        });

        const groupEntries = Object.entries(groups);
        // Layout grid spans based on sector filter
        finvizTreemap.style.display = 'flex';
        finvizTreemap.style.flexWrap = 'wrap';
        finvizTreemap.style.alignContent = 'stretch';

        const totalMarketCap = filtered.reduce((acc, s) => acc + s.cap, 0) || 1;

        groupEntries.forEach(([groupName, stocks]) => {
            const groupCap = stocks.reduce((a, b) => a + b.cap, 0);
            const sharePct = Math.max(18, (groupCap / totalMarketCap) * 100);

            const secBlock = document.createElement('div');
            secBlock.className = 'hm-sector-block';
            secBlock.style.flex = `${ Math.round(sharePct) } 1 ${ Math.max(140, Math.floor(sharePct * 2.4)) }px`;

            const label = document.createElement('div');
            label.className = 'hm-sector-label';
            label.textContent = groupName;
            secBlock.appendChild(label);

            stocks.sort((a, b) => b.cap - a.cap).forEach(st => {
                const chg = activeHeatmapTf === '1w' ? st.chg1w : activeHeatmapTf === 'ytd' ? st.chgYtd : st.chg1d;
                const tile = document.createElement('div');
                tile.className = 'hm-tile';
                const weight = Math.max(1, Math.round((st.cap / groupCap) * 100));
                tile.style.flex = `${weight} 1 ${Math.max(54, Math.min(130, weight * 1.6))}px`;
                tile.style.background = getFinvizColor(chg);

                const sign = chg > 0 ? '+' : '';
                tile.innerHTML = `
                    <span class="hm-ticker">${st.ticker}</span>
                    <span class="hm-chg">${sign}${chg.toFixed(2)}%</span>
                `;

                tile.addEventListener('mousemove', (e) => {
                    if (!heatmapTooltip) return;
                    heatmapTooltip.style.display = 'block';
                    heatmapTooltip.style.left = `${Math.min(window.innerWidth - 220, e.clientX + 14)}px`;
                    heatmapTooltip.style.top = `${Math.min(window.innerHeight - 120, e.clientY + 14)}px`;
                    heatmapTooltip.innerHTML = `
                        <div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:4px;">
                            <strong style="color:var(--accent);font-size:0.82rem;">${st.ticker}</strong>
                            <span style="color:${chg >= 0 ? '#4ade80' : '#f87171'};font-weight:800;">${sign}${chg.toFixed(2)}%</span>
                        </div>
                        <div style="color:#cbd5e1;font-size:0.66rem;margin-bottom:4px;">${st.name}</div>
                        <div style="color:#94a3b8;font-size:0.62rem;">Price: $${st.price.toLocaleString()} | MCap: $${st.cap >= 1000 ? (st.cap / 1000).toFixed(2) + 'T' : st.cap + 'B'}</div>
                        <div style="color:var(--accent);font-size:0.58rem;margin-top:4px;">▸ Click to load in TradingView Chart</div>
                    `;
                });

                tile.addEventListener('mouseleave', () => {
                    if (heatmapTooltip) heatmapTooltip.style.display = 'none';
                });

                tile.addEventListener('click', () => {
                    sfx.theme();
                    currentSymbol = st.tvSym;
                    document.querySelectorAll('#tickerPills .ticker-pill').forEach(p => {
                        p.classList.toggle('active', p.dataset.symbol === currentSymbol);
                    });
                    renderAdvancedChart();
                    document.getElementById('tv_advanced_chart')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                });

                secBlock.appendChild(tile);
            });

            finvizTreemap.appendChild(secBlock);
        });
    }

    async function syncLiveCryptoToHeatmap() {
        try {
            const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true');
            if (res.ok) {
                const data = await res.json();
                const map = { BTC: data.bitcoin, ETH: data.ethereum, SOL: data.solana };
                FINVIZ_MARKET_DATA.forEach(item => {
                    if (map[item.ticker] && map[item.ticker].usd) {
                        item.price = map[item.ticker].usd;
                        if (typeof map[item.ticker].usd_24h_change === 'number') {
                            item.chg1d = map[item.ticker].usd_24h_change;
                        }
                    }
                });
                renderFinvizHeatmap();
            }
        } catch (e) {}
    }

    document.querySelectorAll('#heatmapSectorPills .ticker-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            document.querySelectorAll('#heatmapSectorPills .ticker-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeHeatmapSector = btn.dataset.sector;
            renderFinvizHeatmap();
        });
    });

    document.getElementById('heatmapTimeframe')?.addEventListener('change', (e) => {
        sfx.click();
        activeHeatmapTf = e.target.value;
        renderFinvizHeatmap();
    });

    document.getElementById('refreshHeatmapBtn')?.addEventListener('click', () => {
        sfx.theme();
        FINVIZ_MARKET_DATA.forEach(st => {
            const delta = (Math.random() - 0.48) * 0.45;
            st.chg1d = parseFloat((st.chg1d + delta).toFixed(2));
            st.price = parseFloat((st.price * (1 + delta / 100)).toFixed(2));
        });
        syncLiveCryptoToHeatmap();
        renderFinvizHeatmap();
        const statusEl = document.getElementById('heatmapStatusText');
        if (statusEl) {
            statusEl.innerHTML = `<i class="fa-solid fa-bolt"></i> QUOTES SYNCED // ${new Date().toLocaleTimeString()}`;
        }
    });

    renderFinvizHeatmap();
    syncLiveCryptoToHeatmap();

    // =========================================================
    // FEATURE 4: LIVE HEADLINES & TELEMETRY STREAM (TOP 20)
    // =========================================================
    let currentHeadlines = [...FALLBACK_HEADLINES_POOL];
    let activeHeadlineCat = 'all';

    function renderHeadlinesAndStream() {
        const listEl = document.getElementById('headlinesList');
        const streamEl = document.getElementById('telemetryMarqueeContent');

        const filtered = currentHeadlines.filter(h =>
            activeHeadlineCat === 'all' || h.cat === activeHeadlineCat
        ).slice(0, 20);

        if (listEl) {
            listEl.innerHTML = filtered.map((h, i) => `
                <a href="${h.url}" target="_blank" rel="noopener noreferrer" class="headline-card">
                    <div class="headline-top">
                        <span class="headline-cat-badge ${h.cat === 'WORLD' ? 'world' : ''}">#${String(i + 1).padStart(2, '0')} // ${h.cat}</span>
                        <span class="headline-source">${h.source} ↗</span>
                    </div>
                    <div class="headline-title-text">${h.title}</div>
                </a>
            `).join('');
        }

        if (streamEl) {
            const tickerItems = currentHeadlines.slice(0, 20).map(h => `
                <a href="${h.url}" target="_blank" rel="noopener noreferrer" class="stream-headline-link">
                    <span class="stream-tag ${h.cat === 'WORLD' ? 'world' : ''}">${h.cat}</span>
                    <span>${h.title}</span>
                    <small style="color:var(--text-muted)">[${h.source}]</small>
                </a>
            `).join('<span>•</span>');

            streamEl.innerHTML = `
                <span>COMMAND DECK V4.0 LIVE TELEMETRY</span>
                <span>•</span>
                ${tickerItems}
                <span>•</span>
                <span>HOTKEYS: [/] OMNI-SEARCH &nbsp;|&nbsp; [CTRL+K] COMMAND PALETTE</span>
            `;
        }

        window.__latestHeadlinesState = { filtered, all: currentHeadlines, cat: activeHeadlineCat };
        window.__onHeadlinesUpdated?.(filtered, currentHeadlines, activeHeadlineCat);
    }

    async function fetchLiveHeadlines() {
        const subStatus = document.getElementById('headlinesSubStatus');
        if (subStatus) {
            subStatus.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Fetching live financial & world feeds...`;
        }

        const liveItems = [];

        // 1. Fetch live Hacker News top financial/tech & world stories via Algolia API (100% CORS-friendly)
        try {
            const hnRes = await fetch('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=35');
            if (hnRes.ok) {
                const hnData = await hnRes.json();
                if (Array.isArray(hnData.hits)) {
                    hnData.hits.forEach(item => {
                        if (!item.title) return;
                        const t = item.title.trim();
                        // Direct article URL or fallback to HN item thread
                        const articleUrl = item.url && item.url.startsWith('http')
                            ? item.url
                            : `https://news.ycombinator.com/item?id=${item.objectID}`;

                        // Determine category: finance/markets vs world/tech
                        const lower = t.toLowerCase();
                        const isFin = /(market|stock|fed|rate|inflation|bank|economy|fund|trade|crypto|bitcoin|btc|dollar|revenue|earnings|invest|tariff|treasury|gdp|debt|gold|price|wall st)/i.test(lower);
                        const cat = isFin ? 'FINANCE' : 'WORLD';

                        // Extract clean publisher domain
                        let sourceName = 'HackerNews';
                        if (item.url) {
                            try {
                                const u = new URL(item.url);
                                sourceName = u.hostname.replace(/^www\./i, '');
                            } catch (e) {}
                        }

                        liveItems.push({
                            title: t,
                            cat: cat,
                            source: sourceName,
                            url: articleUrl,
                            created_at_i: item.created_at_i || Date.now() / 1000
                        });
                    });
                }
            }
        } catch (e) {
            console.warn('Live HN news fetch notice:', e);
        }

        // 2. Fetch live Google News RSS via CORS Proxy (AllOrigins) as supplemental live broadcast
        try {
            const rssTargets = [
                { url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en', cat: 'FINANCE' },
                { url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en', cat: 'WORLD' }
            ];

            for (const target of rssTargets) {
                try {
                    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(target.url)}`;
                    const rssRes = await fetch(proxyUrl);
                    if (rssRes.ok) {
                        const xmlText = await rssRes.text();
                        const xmlDoc = new window.DOMParser().parseFromString(xmlText, 'text/xml');
                        const items = xmlDoc.querySelectorAll('item');
                        items.forEach((itemNode, idx) => {
                            if (idx >= 10) return;
                            const titleEl = itemNode.querySelector('title');
                            const linkEl = itemNode.querySelector('link');
                            const sourceEl = itemNode.querySelector('source');
                            if (titleEl && linkEl) {
                                const cleanTitle = titleEl.textContent.trim().replace(/&amp;/g, '&');
                                const articleLink = linkEl.textContent.trim();
                                const src = sourceEl ? sourceEl.textContent.trim() : (target.cat === 'FINANCE' ? 'Markets' : 'World News');
                                liveItems.push({
                                    title: cleanTitle,
                                    cat: target.cat,
                                    source: src,
                                    url: articleLink,
                                    created_at_i: Date.now() / 1000
                                });
                            }
                        });
                    }
                } catch (err) {}
            }
        } catch (e) {
            console.warn('Live RSS feed notice:', e);
        }

        if (liveItems.length >= 6) {
            // Deduplicate by title similarity
            const seen = new Set();
            const unique = [];
            liveItems.forEach(item => {
                const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 36);
                if (!seen.has(key)) {
                    seen.add(key);
                    unique.push(item);
                }
            });

            // Separate into Finance and World, then interleave
            const finList = unique.filter(i => i.cat === 'FINANCE');
            const worldList = unique.filter(i => i.cat === 'WORLD');
            const interleaved = [];
            const maxLen = Math.max(finList.length, worldList.length);
            for (let i = 0; i < maxLen; i++) {
                if (finList[i]) interleaved.push(finList[i]);
                if (worldList[i]) interleaved.push(worldList[i]);
            }

            // Top up with any remaining
            unique.forEach(u => {
                if (!interleaved.includes(u)) interleaved.push(u);
            });

            currentHeadlines = interleaved.slice(0, 20);
            if (subStatus) {
                const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                subStatus.innerHTML = `<i class="fa-solid fa-circle-check" style="color:var(--accent);"></i> Live Telemetry Synced [${nowTime}] • Top 20 Global & Market Stream`;
            }
        } else {
            // Fallback with live timestamp
            if (subStatus) {
                const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                subStatus.textContent = `Live Telemetry Ready [${nowTime}] • Top 20 Global & Market Stream`;
            }
        }

        renderHeadlinesAndStream();
    }

    document.querySelectorAll('#headlineFilterPills .ticker-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            document.querySelectorAll('#headlineFilterPills .ticker-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeHeadlineCat = btn.dataset.hcat;
            renderHeadlinesAndStream();
        });
    });

    document.getElementById('refreshHeadlinesBtn')?.addEventListener('click', () => {
        sfx.theme();
        fetchLiveHeadlines();
    });
    document.getElementById('footerRefreshStreamBtn')?.addEventListener('click', () => {
        sfx.theme();
        fetchLiveHeadlines();
    });
    document.getElementById('footerJumpHeadlinesBtn')?.addEventListener('click', () => {
        sfx.click();
        document.getElementById('headlinesCardAnchor')?.scrollIntoView({ behavior: 'smooth' });
    });

    renderHeadlinesAndStream();
    fetchLiveHeadlines();
    setInterval(fetchLiveHeadlines, 5 * 60 * 1000);

    // =========================================================
    // FEATURE 6: SURVEILLANCE UPLINKS & YOUTUBE PLAYER CONFIG
    // =========================================================
    const SURVEILLANCE_BANKS = {
        tactical: [
            { vid: 'elrnAl6ygeM', title: 'Stream Feed // Alpha' },
            { vid: 'JfIKzReNDF4', title: 'Surveillance // Bravo' },
            { vid: 'PQleT6BtCbE', title: 'Telemetry // Charlie' },
            { vid: 'jjeLzr1JR4o', title: 'Tactical // Delta' }
        ],
        news: [
            { vid: 'iEpJwprxDdk', title: 'Bloomberg Originals Live' },
            { vid: '9Auq9mYxFEE', title: 'Sky News Global HD' },
            { vid: 'KQp-e_XQnDE', title: 'Yahoo Finance Market Desk' },
            { vid: 'tZT2MCYu6Zw', title: 'DW Global Telemetry' }
        ],
        orbital: [
            { vid: 'xRPjKQtRXR8', title: 'NASA ISS Earth Orbit Live' },
            { vid: 'gFRtAAmiFbE', title: 'Shinjuku Crossing Tokyo Cam' },
            { vid: 'rnXIjl_Rzy4', title: 'Times Square Tactical Cam' },
            { vid: 'jfKfPfyJRdk', title: 'Lofi Beats Command Stream' }
        ],
        cyber: [
            { vid: '4xDzrJKXOOY', title: 'Synthwave Radio // Lofi Girl' },
            { vid: 'S_MOd40zlYU', title: 'Dark Ambient Space Station' },
            { vid: 'MVPTGNGiI-4', title: 'Cyberpunk Night City Stream' },
            { vid: '5qap5aO4i9A', title: 'ChilledCow Neural Beats' }
        ]
    };

    let savedCustomCams = JSON.parse(localStorage.getItem('lucas_surveillance_cams') || 'null') || [...SURVEILLANCE_BANKS.tactical];
    let currentCamBank = localStorage.getItem('lucas_surveillance_bank') || 'tactical';
    let isLiveWallMode = false;
    let activeCinemaCamIdx = 0;
    let cinemaMuted = false;

    function extractYoutubeId(input) {
        if (!input) return 'jfKfPfyJRdk';
        const trimmed = input.trim();
        if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
        try {
            const u = new URL(trimmed);
            if (u.hostname.includes('youtu.be')) return u.pathname.slice(1, 12);
            if (u.searchParams.get('v')) return u.searchParams.get('v').slice(0, 11);
            const parts = u.pathname.split('/').filter(Boolean);
            const embedIdx = parts.findIndex(p => p === 'embed' || p === 'live' || p === 'shorts');
            if (embedIdx !== -1 && parts[embedIdx + 1]) return parts[embedIdx + 1].slice(0, 11);
        } catch (e) {}
        const match = trimmed.match(/([a-zA-Z0-9_-]{11})/);
        return match ? match[1] : trimmed;
    }

    function getActiveCams() {
        if (currentCamBank === 'custom') return savedCustomCams;
        return SURVEILLANCE_BANKS[currentCamBank] || SURVEILLANCE_BANKS.tactical;
    }

    function buildYoutubeEmbedUrl(vid, forceAutoplay = true, forceMute = false) {
        const auto = document.getElementById('camOptAutoplay')?.checked ?? forceAutoplay;
        const mute = (document.getElementById('camOptMute')?.checked ?? false) || forceMute || cinemaMuted;
        const loop = document.getElementById('camOptLoop')?.checked ?? true;
        const params = new URLSearchParams({
            autoplay: auto ? '1' : '0',
            mute: mute ? '1' : '0',
            rel: '0',
            modestbranding: '1',
            playsinline: '1'
        });
        if (loop) {
            params.set('loop', '1');
            params.set('playlist', vid);
        }
        return `https://www.youtube.com/embed/${vid}?${params.toString()}`;
    }

    function openCinemaForCam(idx) {
        const cams = getActiveCams();
        const cam = cams[idx] || cams[0];
        if (!cam) return;
        activeCinemaCamIdx = idx;

        const winCinema = document.getElementById('winCinema');
        const titleEl = document.getElementById('cinemaTitle');
        const ytLink = document.getElementById('cinemaYoutubeLink');
        const playerWrap = document.getElementById('cinemaPlayerWrap');

        if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-video"></i> CAM 0${idx + 1} // ${cam.title}`;
        if (ytLink) ytLink.href = `https://www.youtube.com/watch?v=${cam.vid}`;
        if (playerWrap) {
            playerWrap.innerHTML = `
                <iframe width="100%" height="100%" src="${buildYoutubeEmbedUrl(cam.vid, true, cinemaMuted)}"
                    title="${cam.title}" frameborder="0"
                    referrerpolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowfullscreen></iframe>
            `;
        }
        document.querySelectorAll('#cinemaCamSwitcher button').forEach((b, i) => {
            b.classList.toggle('highlight-mini', i === idx);
        });
        if (winCinema) {
            winCinema.classList.add('open');
            winCinema.style.zIndex = ++topZ;
        }
    }

    function renderSurveillanceGrid() {
        const grid = document.getElementById('surveillanceGrid');
        if (!grid) return;
        const cams = getActiveCams();

        if (isLiveWallMode) {
            grid.innerHTML = cams.map((cam, idx) => `
                <div class="video-card" data-cam-idx="${idx}">
                    <div class="video-thumb-wrap">
                        <iframe width="100%" height="100%" src="${buildYoutubeEmbedUrl(cam.vid, true, true)}"
                            title="${cam.title}" frameborder="0"
                            referrerpolicy="strict-origin-when-cross-origin"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowfullscreen></iframe>
                    </div>
                    <div class="video-info">
                        <span class="video-title">CAM 0${idx + 1}: ${cam.title}</span>
                        <div class="video-mini-actions">
                            <button type="button" class="vid-mini-btn" data-action="cinema" title="Pop-Out Cinema"><i class="fa-solid fa-up-right-and-down-left-from-center"></i></button>
                            <a href="https://www.youtube.com/watch?v=${cam.vid}" target="_blank" rel="noopener" class="vid-mini-btn" title="Open on YouTube"><i class="fa-brands fa-youtube"></i></a>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            grid.innerHTML = cams.map((cam, idx) => `
                <div class="video-card" data-cam-idx="${idx}" data-vid="${cam.vid}" data-title="${cam.title}">
                    <div class="video-thumb-wrap" id="camThumbWrap_${idx}">
                        <img src="https://img.youtube.com/vi/${cam.vid}/hqdefault.jpg" alt="Feed 0${idx + 1}">
                        <div class="play-overlay"><i class="fa-solid fa-expand"></i></div>
                        <span class="video-badge"><span class="rec-dot"></span> CAM 0${idx + 1}</span>
                    </div>
                    <div class="video-info">
                        <span class="video-title">${cam.title}</span>
                        <div class="video-mini-actions">
                            <button type="button" class="vid-mini-btn" data-action="inline" title="Play Inline in Card"><i class="fa-solid fa-play"></i></button>
                            <button type="button" class="vid-mini-btn" data-action="cinema" title="Pop-Out Cinema"><i class="fa-solid fa-up-right-and-down-left-from-center"></i></button>
                            <a href="https://www.youtube.com/watch?v=${cam.vid}" target="_blank" rel="noopener" class="vid-mini-btn" title="Open on YouTube" onclick="event.stopPropagation()"><i class="fa-brands fa-youtube"></i></a>
                        </div>
                    </div>
                </div>
            `).join('');
        }

        grid.querySelectorAll('.video-card').forEach(card => {
            const idx = parseInt(card.dataset.camIdx, 10);
            const cam = cams[idx];

            card.querySelector('[data-action="inline"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                sfx.click();
                const thumbWrap = document.getElementById(`camThumbWrap_${idx}`);
                if (thumbWrap) {
                    thumbWrap.innerHTML = `
                        <iframe width="100%" height="100%" src="${buildYoutubeEmbedUrl(cam.vid, true, false)}"
                            title="${cam.title}" frameborder="0"
                            referrerpolicy="strict-origin-when-cross-origin"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowfullscreen></iframe>
                    `;
                }
            });

            card.querySelector('[data-action="cinema"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                sfx.theme();
                openCinemaForCam(idx);
            });

            card.addEventListener('click', () => {
                if (isLiveWallMode) return;
                sfx.theme();
                const preferInline = document.getElementById('camOptInline')?.checked;
                if (preferInline) {
                    card.querySelector('[data-action="inline"]')?.click();
                } else {
                    openCinemaForCam(idx);
                }
            });
        });
    }

    function renderCamConfigDrawer() {
        const rowsEl = document.getElementById('camConfigRows');
        if (!rowsEl) return;
        const cams = getActiveCams();
        rowsEl.innerHTML = cams.map((c, i) => `
            <div class="cam-cfg-row">
                <span>CAM 0${i + 1}</span>
                <input type="text" id="cfgCamTitle_${i}" value="${c.title}" placeholder="Feed Title">
                <input type="text" id="cfgCamVid_${i}" value="${c.vid}" placeholder="YouTube URL or Video ID">
            </div>
        `).join('');
    }

    const bankSel = document.getElementById('surveillanceBankSelect');
    if (bankSel) {
        bankSel.value = currentCamBank;
        bankSel.addEventListener('change', (e) => {
            sfx.click();
            currentCamBank = e.target.value;
            localStorage.setItem('lucas_surveillance_bank', currentCamBank);
            renderSurveillanceGrid();
            renderCamConfigDrawer();
        });
    }

    document.getElementById('toggleLiveWallBtn')?.addEventListener('click', (e) => {
        sfx.theme();
        isLiveWallMode = !isLiveWallMode;
        e.currentTarget.classList.toggle('highlight-mini', isLiveWallMode);
        renderSurveillanceGrid();
    });

    document.getElementById('toggleCamConfigBtn')?.addEventListener('click', () => {
        sfx.click();
        const drawer = document.getElementById('camConfigDrawer');
        if (!drawer) return;
        const isHidden = drawer.style.display === 'none';
        drawer.style.display = isHidden ? 'block' : 'none';
        if (isHidden) renderCamConfigDrawer();
    });

    document.getElementById('saveCamsBtn')?.addEventListener('click', () => {
        sfx.theme();
        const updated = [];
        for (let i = 0; i < 4; i++) {
            const t = document.getElementById(`cfgCamTitle_${i}`)?.value.trim() || `Stream Feed 0${i + 1}`;
            const rawVid = document.getElementById(`cfgCamVid_${i}`)?.value.trim() || 'elrnAl6ygeM';
            updated.push({ title: t, vid: extractYoutubeId(rawVid) });
        }
        savedCustomCams = updated;
        localStorage.setItem('lucas_surveillance_cams', JSON.stringify(savedCustomCams));
        currentCamBank = 'custom';
        localStorage.setItem('lucas_surveillance_bank', 'custom');
        if (bankSel) bankSel.value = 'custom';
        renderSurveillanceGrid();
        renderCamConfigDrawer();
    });

    document.getElementById('resetCamsBtn')?.addEventListener('click', () => {
        sfx.click();
        savedCustomCams = [...SURVEILLANCE_BANKS.tactical];
        localStorage.removeItem('lucas_surveillance_cams');
        currentCamBank = 'tactical';
        if (bankSel) bankSel.value = 'tactical';
        renderSurveillanceGrid();
        renderCamConfigDrawer();
    });

    document.querySelectorAll('#cinemaCamSwitcher button').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            openCinemaForCam(parseInt(btn.dataset.cswitch, 10));
        });
    });

    document.getElementById('cinemaMuteToggle')?.addEventListener('click', (e) => {
        sfx.click();
        cinemaMuted = !cinemaMuted;
        e.currentTarget.innerHTML = cinemaMuted ? '<i class="fa-solid fa-volume-xmark"></i>' : '<i class="fa-solid fa-volume-high"></i>';
        openCinemaForCam(activeCinemaCamIdx);
    });

    document.getElementById('cinemaWideToggle')?.addEventListener('click', () => {
        sfx.click();
        document.getElementById('winCinema')?.classList.toggle('wide-mode');
    });

    renderSurveillanceGrid();

    // =========================================================
    // FEATURE 2: MULTIMETER / OSCILLOSCOPE DIGITAL CALCULATOR
    // =========================================================
    const calcInput = document.getElementById('calcInput');
    const dmmExprLine = document.getElementById('dmmExprLine');
    const dmmUnitTag = document.getElementById('dmmUnitTag');
    const dmmBarTrack = document.getElementById('dmmBarTrack');
    const dmmScopeCanvas = document.getElementById('dmmScopeCanvas');
    let dmmHold = false;
    let dmmRelActive = false;
    let dmmRelBase = 0;
    let dmmEngMode = false;
    let dmmMemory = parseFloat(localStorage.getItem('lucas_dmm_mem') || '0');
    let dmmScopeWaveType = 0; // 0: sine, 1: square, 2: harmonics
    let dmmSpikeAmp = 1.0;

    if (dmmBarTrack) {
        dmmBarTrack.innerHTML = Array.from({ length: 32 }, () => '<div class="dmm-bar-seg"></div>').join('');
    }
    const updateDmmMemInd = () => {
        document.getElementById('dmmIndMem')?.classList.toggle('active', Math.abs(dmmMemory) > 1e-9);
    };
    updateDmmMemInd();

    function updateDmmBarGraph(numVal) {
        if (!dmmBarTrack) return;
        const absV = Math.abs(Number(numVal) || 0);
        const logRatio = absV <= 0 ? 0 : Math.min(1, Math.log10(absV + 1) / 4);
        const litCount = Math.round(logRatio * 32);
        const segs = dmmBarTrack.querySelectorAll('.dmm-bar-seg');
        segs.forEach((seg, idx) => {
            seg.className = 'dmm-bar-seg';
            if (idx < litCount) {
                seg.classList.add(idx > 25 ? 'lit-high' : 'lit');
            }
        });
    }

    function formatDmmNumber(n) {
        if (!isFinite(n)) return 'ERR';
        if (dmmEngMode && Math.abs(n) >= 1000) {
            return n.toExponential(4);
        }
        return Number(Math.round(n + 'e10') + 'e-10').toString();
    }

    function evaluateDmmValue() {
        try {
            const rawExpr = calcInput.value.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
            const res = Function('"use strict";return (' + (rawExpr || '0') + ')')();
            let finalVal = res;
            if (dmmRelActive) {
                finalVal = res - dmmRelBase;
                if (dmmExprLine) dmmExprLine.textContent = `REL Δ (${res} - ${dmmRelBase})`;
            } else {
                if (dmmExprLine) dmmExprLine.textContent = `${calcInput.value} =`;
            }
            calcInput.value = formatDmmNumber(finalVal);
            updateDmmBarGraph(finalVal);
            dmmSpikeAmp = 2.4;
        } catch {
            calcInput.value = 'ERR';
        }
    }

    document.querySelectorAll('#winCalc .calc-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            if (dmmHold) return;
            const val = btn.dataset.val;
            dmmSpikeAmp = 1.8;

            if (val === 'C') {
                calcInput.value = '';
                if (dmmExprLine) dmmExprLine.textContent = 'READY // PROBE NOMINAL';
                updateDmmBarGraph(0);
            } else if (val === '=') {
                evaluateDmmValue();
            } else if (val === 'sqrt') {
                const cur = parseFloat(calcInput.value) || 0;
                if (dmmExprLine) dmmExprLine.textContent = `√(${cur})`;
                calcInput.value = formatDmmNumber(Math.sqrt(cur));
                updateDmmBarGraph(calcInput.value);
            } else if (val === 'sq') {
                const cur = parseFloat(calcInput.value) || 0;
                if (dmmExprLine) dmmExprLine.textContent = `sqr(${cur})`;
                calcInput.value = formatDmmNumber(cur * cur);
                updateDmmBarGraph(calcInput.value);
            } else if (val === 'inv') {
                const cur = parseFloat(calcInput.value) || 0;
                if (dmmExprLine) dmmExprLine.textContent = `1/(${cur})`;
                calcInput.value = cur === 0 ? 'ERR' : formatDmmNumber(1 / cur);
                updateDmmBarGraph(calcInput.value);
            } else if (val === 'neg') {
                if (calcInput.value.startsWith('-')) calcInput.value = calcInput.value.slice(1);
                else if (calcInput.value) calcInput.value = '-' + calcInput.value;
            } else if (val === '%') {
                const cur = parseFloat(calcInput.value) || 0;
                calcInput.value = formatDmmNumber(cur / 100);
                updateDmmBarGraph(calcInput.value);
            } else {
                if (calcInput.value === 'ERR') calcInput.value = '';
                calcInput.value += val;
                const numericTail = parseFloat(calcInput.value);
                if (!isNaN(numericTail)) updateDmmBarGraph(numericTail);
            }
        });
    });

    // DMM Instrument Controls (HOLD, REL, ENG, WAVE, Memory)
    document.getElementById('dmmHoldBtn')?.addEventListener('click', (e) => {
        sfx.click();
        dmmHold = !dmmHold;
        e.currentTarget.classList.toggle('active', dmmHold);
        document.getElementById('dmmIndHold')?.classList.toggle('active', dmmHold);
        if (dmmUnitTag) dmmUnitTag.textContent = dmmHold ? 'HOLD' : 'VAL';
    });

    document.getElementById('dmmRelBtn')?.addEventListener('click', (e) => {
        sfx.click();
        dmmRelActive = !dmmRelActive;
        dmmRelBase = parseFloat(calcInput.value) || 0;
        e.currentTarget.classList.toggle('active', dmmRelActive);
        document.getElementById('dmmIndRel')?.classList.toggle('active', dmmRelActive);
        if (dmmExprLine) dmmExprLine.textContent = dmmRelActive ? `REL REF STORED: ${dmmRelBase}` : 'REL MODE OFF';
    });

    document.getElementById('dmmEngBtn')?.addEventListener('click', (e) => {
        sfx.click();
        dmmEngMode = !dmmEngMode;
        e.currentTarget.classList.toggle('active', dmmEngMode);
        document.getElementById('dmmIndEng')?.classList.toggle('active', dmmEngMode);
        const cur = parseFloat(calcInput.value);
        if (!isNaN(cur)) calcInput.value = formatDmmNumber(cur);
    });

    document.getElementById('dmmScopeWaveBtn')?.addEventListener('click', () => {
        sfx.click();
        dmmScopeWaveType = (dmmScopeWaveType + 1) % 3;
        const labels = ['CH1: SINE', 'CH1: SQUARE', 'CH1: HARM'];
        const infoEl = document.getElementById('dmmScopeInfo');
        if (infoEl) infoEl.textContent = labels[dmmScopeWaveType];
    });

    document.querySelectorAll('#winCalc [data-mact]').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            const act = btn.dataset.mact;
            const cur = parseFloat(calcInput.value) || 0;
            if (act === 'MC') dmmMemory = 0;
            else if (act === 'MR') {
                calcInput.value = formatDmmNumber(dmmMemory);
                updateDmmBarGraph(dmmMemory);
            } else if (act === 'M+') dmmMemory += cur;
            else if (act === 'M-') dmmMemory -= cur;
            localStorage.setItem('lucas_dmm_mem', String(dmmMemory));
            updateDmmMemInd();
            if (dmmExprLine) dmmExprLine.textContent = `MEM = ${dmmMemory}`;
        });
    });

    // Live Oscilloscope Animation inside DMM Calculator
    if (dmmScopeCanvas) {
        const sCtx = dmmScopeCanvas.getContext('2d');
        let phase = 0;
        function animateDmmScope() {
            const w = dmmScopeCanvas.width;
            const h = dmmScopeCanvas.height;
            const rgb = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim() || '0, 255, 157';
            sCtx.clearRect(0, 0, w, h);

            // Graticule
            sCtx.strokeStyle = `rgba(${rgb}, 0.14)`;
            sCtx.lineWidth = 0.8;
            sCtx.beginPath();
            sCtx.moveTo(0, h / 2); sCtx.lineTo(w, h / 2);
            sCtx.moveTo(w / 2, 0); sCtx.lineTo(w / 2, h);
            sCtx.stroke();

            sCtx.beginPath();
            sCtx.strokeStyle = `rgba(${rgb}, 0.95)`;
            sCtx.lineWidth = 1.6;
            for (let x = 0; x < w; x++) {
                const t = (x / w) * Math.PI * 4 + phase;
                let sample = Math.sin(t);
                if (dmmScopeWaveType === 1) sample = Math.sin(t) >= 0 ? 0.75 : -0.75;
                else if (dmmScopeWaveType === 2) sample = 0.6 * Math.sin(t) + 0.35 * Math.sin(t * 3);
                const y = (h / 2) - sample * (h * 0.34) * Math.min(1.3, dmmSpikeAmp);
                if (x === 0) sCtx.moveTo(x, y);
                else sCtx.lineTo(x, y);
            }
            sCtx.stroke();

            if (!dmmHold) phase += 0.12;
            dmmSpikeAmp = Math.max(0.75, dmmSpikeAmp * 0.96);
            requestAnimationFrame(animateDmmScope);
        }
        animateDmmScope();
    }

    // Expanded Shop & Electrical Unit Converter
    const convValue = document.getElementById('convValue');
    const convType = document.getElementById('convType');
    const convResult = document.getElementById('convResult');

    function updateConversion() {
        const v = parseFloat(convValue.value);
        if (isNaN(v)) { convResult.textContent = 'Result: --'; return; }
        const t = convType.value;
        if (t === 'mm2in') {
            const inches = v / 25.4;
            const sixteenths = Math.round((inches % 1) * 16);
            convResult.textContent = `${inches.toFixed(4)}" (~${Math.floor(inches)} ${sixteenths}/16")`;
        } else if (t === 'in2mm') {
            convResult.textContent = `${(v * 25.4).toFixed(2)} mm`;
        } else if (t === 'nm2ftlb') {
            convResult.textContent = `${(v * 0.737562).toFixed(2)} ft-lbs`;
        } else if (t === 'ftlb2nm') {
            convResult.textContent = `${(v * 1.355818).toFixed(2)} Nm`;
        } else if (t === 'psi2bar') {
            convResult.textContent = `${(v * 0.0689476).toFixed(2)} Bar (${(v * 6.89476).toFixed(1)} kPa)`;
        } else if (t === 'bar2psi') {
            convResult.textContent = `${(v * 14.5038).toFixed(2)} PSI`;
        } else if (t === 'c2f') {
            convResult.textContent = `${((v * 9 / 5) + 32).toFixed(1)} °F`;
        } else if (t === 'f2c') {
            convResult.textContent = `${((v - 32) * 5 / 9).toFixed(1)} °C`;
        } else if (t === 'kw2hp') {
            convResult.textContent = `${(v * 1.34102).toFixed(2)} HP`;
        } else if (t === 'w2amp120') {
            convResult.textContent = `${(v / 120).toFixed(2)} A @120V  |  ${(v / 240).toFixed(2)} A @240V`;
        }
    }
    if (convValue && convType) {
        convValue.addEventListener('input', updateConversion);
        convType.addEventListener('change', updateConversion);
    }

    // =========================================================
    // FEATURE 3: POCKET REAL ESTATE MASTER v2.0 MODEL 3400
    // =========================================================
    const mortDisplay = document.getElementById('mortDisplay');
    const mortActiveLabel = document.getElementById('mortActiveLabel');
    const mortSummaryLine = document.getElementById('mortSummaryLine');
    const mortLoanInput = document.getElementById('mortLoanInput');
    const mortRateInput = document.getElementById('mortRateInput');
    const mortTermInput = document.getElementById('mortTermInput');
    const mortPmtInput = document.getElementById('mortPmtInput');
    const mortFvInput = document.getElementById('mortFvInput');
    const mortFreqSelect = document.getElementById('mortFreqSelect');
    const mortInterestOnlyCheck = document.getElementById('mortInterestOnlyCheck');

    // Load Persistent Memory for Rate & Term (like physical Model 3400)
    const savedMortState = JSON.parse(localStorage.getItem('lucas_mortgage_3400') || '{}');
    if (savedMortState.rate && mortRateInput) mortRateInput.value = savedMortState.rate;
    if (savedMortState.term && mortTermInput) mortTermInput.value = savedMortState.term;
    if (savedMortState.loan && mortLoanInput) mortLoanInput.value = savedMortState.loan;

    let mortMathBuffer = '';
    let mortUserTypedNumber = false;
    let amortViewMode = 'yearly'; // 'yearly' or 'periodic'

    function saveMortgagePersistentMemory() {
        const rate = parseFloat(mortRateInput?.value) || 6.5;
        const term = parseFloat(mortTermInput?.value) || 30;
        const loan = parseFloat(mortLoanInput?.value) || 350000;
        localStorage.setItem('lucas_mortgage_3400', JSON.stringify({ rate, term, loan }));

        const intBadge = document.getElementById('mortMemIntBadge');
        const termBadge = document.getElementById('mortMemTermBadge');
        if (intBadge) intBadge.textContent = `M-INT: ${rate.toFixed(2)}%`;
        if (termBadge) termBadge.textContent = `M-TERM: ${term}Y`;
    }

    // Standard TVM formulas with Periodic Frequency & Future Value (Balloon)
    function calcPeriodicPayment(loan, annualRatePct, years, freq, fv = 0, interestOnly = false) {
        const n = Math.max(1, years * freq);
        const r = (annualRatePct / 100) / freq;
        if (interestOnly) return loan * r;
        if (Math.abs(r) < 1e-9) return (loan - fv) / n;
        const factor = Math.pow(1 + r, n);
        return (loan * r * factor - fv * r) / (factor - 1);
    }

    function calcLoanAmount(pmt, annualRatePct, years, freq, fv = 0, interestOnly = false) {
        const n = Math.max(1, years * freq);
        const r = (annualRatePct / 100) / freq;
        if (interestOnly) return r > 0 ? pmt / r : 0;
        if (Math.abs(r) < 1e-9) return pmt * n + fv;
        const factor = Math.pow(1 + r, n);
        return (pmt * (factor - 1) + fv * r) / (r * factor);
    }

    function calcFutureValue(loan, pmt, annualRatePct, years, freq) {
        const n = Math.max(1, years * freq);
        const r = (annualRatePct / 100) / freq;
        if (Math.abs(r) < 1e-9) return loan - pmt * n;
        const factor = Math.pow(1 + r, n);
        return loan * factor - pmt * ((factor - 1) / r);
    }

    function calcTermYears(loan, pmt, annualRatePct, freq, fv = 0) {
        const r = (annualRatePct / 100) / freq;
        if (Math.abs(r) < 1e-9) {
            return pmt > 0 ? Math.max(0.1, (loan - fv) / pmt / freq) : 0;
        }
        const num = pmt - fv * r;
        const den = pmt - loan * r;
        if (num <= 0 || den <= 0 || num <= den) return 30;
        const n = Math.log(num / den) / Math.log(1 + r);
        return Math.max(0.1, n / freq);
    }

    function calcAnnualRatePct(loan, pmt, years, freq, fv = 0) {
        // Binary search / secant solver for annual interest rate %
        let low = 0.0001;
        let high = 45.0;
        for (let iter = 0; iter < 60; iter++) {
            const mid = (low + high) / 2;
            const testPmt = calcPeriodicPayment(loan, mid, years, freq, fv, false);
            if (testPmt > pmt) high = mid;
            else low = mid;
        }
        return (low + high) / 2;
    }

    function solveMortgageVariable(target) {
        const freq = parseInt(mortFreqSelect?.value || '12', 10);
        const isIO = mortInterestOnlyCheck?.checked || false;
        let loan = parseFloat(mortLoanInput?.value) || 0;
        let rate = parseFloat(mortRateInput?.value) || 0;
        let term = parseFloat(mortTermInput?.value) || 30;
        let pmt = parseFloat(mortPmtInput?.value) || 0;
        let fv = parseFloat(mortFvInput?.value) || 0;

        const freqLabel = freq === 12 ? '/mo' : freq === 4 ? '/qtr' : freq === 26 ? '/bi-wk' : '/yr';

        if (target === 'pmt' || target === 'io') {
            const useIO = target === 'io' ? true : isIO;
            pmt = calcPeriodicPayment(loan, rate, term, freq, fv, useIO);
            if (mortPmtInput) mortPmtInput.value = pmt.toFixed(2);
            if (mortDisplay) mortDisplay.value = `$${pmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            if (mortActiveLabel) mortActiveLabel.textContent = useIO ? `SOLVED // INTEREST-ONLY PMT (${freqLabel})` : `SOLVED // P&I PAYMENT (${freqLabel})`;
        } else if (target === 'loan') {
            loan = calcLoanAmount(pmt, rate, term, freq, fv, isIO);
            if (mortLoanInput) mortLoanInput.value = loan.toFixed(2);
            if (mortDisplay) mortDisplay.value = `$${loan.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            if (mortActiveLabel) mortActiveLabel.textContent = 'SOLVED // MAXIMUM LOAN AMOUNT';
        } else if (target === 'term') {
            term = calcTermYears(loan, pmt, rate, freq, fv);
            if (mortTermInput) mortTermInput.value = term.toFixed(2);
            if (mortDisplay) mortDisplay.value = `${term.toFixed(2)} YRS (${Math.round(term * freq)} PMTS)`;
            if (mortActiveLabel) mortActiveLabel.textContent = 'SOLVED // LOAN TERM';
        } else if (target === 'rate') {
            rate = calcAnnualRatePct(loan, pmt, term, freq, fv);
            if (mortRateInput) mortRateInput.value = rate.toFixed(3);
            if (mortDisplay) mortDisplay.value = `${rate.toFixed(3)}% APR`;
            if (mortActiveLabel) mortActiveLabel.textContent = 'SOLVED // ANNUAL INTEREST RATE';
        } else if (target === 'fv') {
            fv = calcFutureValue(loan, pmt, rate, term, freq);
            if (mortFvInput) mortFvInput.value = fv.toFixed(2);
            if (mortDisplay) mortDisplay.value = `$${fv.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            if (mortActiveLabel) mortActiveLabel.textContent = 'SOLVED // FUTURE VALUE (BALLOON)';
        }

        const piPmt = calcPeriodicPayment(loan, rate, term, freq, fv, false);
        const ioPmt = calcPeriodicPayment(loan, rate, term, freq, fv, true);
        if (mortSummaryLine) {
            mortSummaryLine.textContent = `P&I: $${piPmt.toFixed(2)}${freqLabel}  |  INT-ONLY: $${ioPmt.toFixed(2)}${freqLabel}`;
        }

        saveMortgagePersistentMemory();
        renderAmortizationSchedule();
        mortUserTypedNumber = false;
        mortMathBuffer = '';
    }

    function renderAmortizationSchedule() {
        const summaryEl = document.getElementById('amortSummaryCards');
        const tbody = document.getElementById('amortTableBody');
        if (!summaryEl || !tbody) return;

        const freq = parseInt(mortFreqSelect?.value || '12', 10);
        const loan = parseFloat(mortLoanInput?.value) || 0;
        const rate = parseFloat(mortRateInput?.value) || 0;
        const term = parseFloat(mortTermInput?.value) || 30;
        const fv = parseFloat(mortFvInput?.value) || 0;
        const isIO = mortInterestOnlyCheck?.checked || false;

        const n = Math.max(1, Math.round(term * freq));
        const r = (rate / 100) / freq;
        const pmt = calcPeriodicPayment(loan, rate, term, freq, fv, isIO);

        let balance = loan;
        let totalInterest = 0;
        let totalPrincipal = 0;
        const periodicRows = [];
        const yearlyRows = [];

        let yrPmt = 0, yrPrin = 0, yrInt = 0;

        for (let i = 1; i <= n; i++) {
            const intPart = balance * r;
            let prinPart = isIO ? 0 : (pmt - intPart);
            if (balance - prinPart < 0) prinPart = balance;
            balance = Math.max(0, balance - prinPart);

            totalInterest += intPart;
            totalPrincipal += prinPart;
            yrPmt += (prinPart + intPart);
            yrPrin += prinPart;
            yrInt += intPart;

            periodicRows.push({
                label: `P${i}`,
                pmt: prinPart + intPart,
                prin: prinPart,
                int: intPart,
                bal: balance
            });

            if (i % freq === 0 || i === n) {
                yearlyRows.push({
                    label: `YR ${Math.ceil(i / freq)}`,
                    pmt: yrPmt,
                    prin: yrPrin,
                    int: yrInt,
                    bal: balance
                });
                yrPmt = 0; yrPrin = 0; yrInt = 0;
            }
        }

        const totalPaid = totalPrincipal + totalInterest;
        summaryEl.innerHTML = `
            <div class="amort-stat-box"><small>TOTAL PAYMENTS (${n})</small><strong>$${totalPaid.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong></div>
            <div class="amort-stat-box"><small>TOTAL INTEREST</small><strong style="color:#fbbf24">$${totalInterest.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong></div>
            <div class="amort-stat-box"><small>TOTAL PRINCIPAL</small><strong>$${totalPrincipal.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong></div>
            <div class="amort-stat-box"><small>END BALLOON / BAL</small><strong style="color:#38bdf8">$${balance.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong></div>
        `;

        const rowsToShow = amortViewMode === 'yearly' ? yearlyRows : periodicRows;
        tbody.innerHTML = rowsToShow.map(row => `
            <tr>
                <td>${row.label}</td>
                <td>$${row.pmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td>$${row.prin.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td style="color:#fbbf24">$${row.int.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td style="color:var(--accent)">$${row.bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            </tr>
        `).join('');
    }

    // Bind Mortgage Tabs
    document.querySelectorAll('.mort-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            sfx.click();
            document.querySelectorAll('.mort-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const target = tab.dataset.mtab;
            document.getElementById('mortPanelSolver')?.classList.toggle('active', target === 'solver');
            document.getElementById('mortPanelAmort')?.classList.toggle('active', target === 'amort');
            document.getElementById('mortPanelDates')?.classList.toggle('active', target === 'dates');
            if (target === 'amort') renderAmortizationSchedule();
        });
    });

    document.querySelectorAll('.mort-solve-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.theme();
            solveMortgageVariable(btn.dataset.solve);
        });
    });

    // Physical Model 3400 Top TVM Keys (If user typed a number on keypad, store it into that field; otherwise solve for it!)
    document.querySelectorAll('.m3400-tvm-key').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.theme();
            const tvm = btn.dataset.tvm;
            if (mortUserTypedNumber && mortMathBuffer && tvm !== 'io') {
                const val = parseFloat(mortDisplay.value.replace(/[^0-9.-]/g, '')) || 0;
                if (tvm === 'loan' && mortLoanInput) mortLoanInput.value = val;
                if (tvm === 'term' && mortTermInput) mortTermInput.value = val;
                if (tvm === 'rate' && mortRateInput) mortRateInput.value = val;
                if (tvm === 'pmt' && mortPmtInput) mortPmtInput.value = val;
                if (tvm === 'fv' && mortFvInput) mortFvInput.value = val;
                if (mortActiveLabel) mortActiveLabel.textContent = `STORED ${tvm.toUpperCase()} = ${val}`;
                saveMortgagePersistentMemory();
                mortUserTypedNumber = false;
                mortMathBuffer = '';
                solveMortgageVariable('pmt');
            } else {
                solveMortgageVariable(tvm);
            }
        });
    });

    // Model 3400 Normal Math Calculator Keypad
    document.querySelectorAll('.mmath-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            const k = btn.dataset.mkey;
            const previewEl = document.getElementById('mortExprPreview');

            if (k === 'C') {
                mortMathBuffer = '';
                mortUserTypedNumber = false;
                if (mortDisplay) mortDisplay.value = '0.00';
                if (previewEl) previewEl.textContent = '';
                if (mortActiveLabel) mortActiveLabel.textContent = 'CLEAR // M-INT & M-TERM RETAINED';
            } else if (k === 'RCL') {
                const saved = JSON.parse(localStorage.getItem('lucas_mortgage_3400') || '{}');
                if (saved.rate && mortRateInput) mortRateInput.value = saved.rate;
                if (saved.term && mortTermInput) mortTermInput.value = saved.term;
                if (mortActiveLabel) mortActiveLabel.textContent = `RECALLED M-INT: ${mortRateInput.value}% | M-TERM: ${mortTermInput.value}Y`;
                solveMortgageVariable('pmt');
            } else if (k === '=') {
                try {
                    const res = Function('"use strict";return (' + (mortMathBuffer || '0') + ')')();
                    if (previewEl) previewEl.textContent = `${mortMathBuffer} =`;
                    mortMathBuffer = String(res);
                    if (mortDisplay) mortDisplay.value = Number(res.toFixed(4)).toString();
                    mortUserTypedNumber = true;
                } catch {
                    if (mortDisplay) mortDisplay.value = 'ERR';
                    mortMathBuffer = '';
                }
            } else if (k === 'neg') {
                if (mortMathBuffer.startsWith('-')) mortMathBuffer = mortMathBuffer.slice(1);
                else mortMathBuffer = '-' + (mortMathBuffer || '0');
                if (mortDisplay) mortDisplay.value = mortMathBuffer;
            } else if (k === '%') {
                const v = (parseFloat(mortMathBuffer) || 0) / 100;
                mortMathBuffer = String(v);
                if (mortDisplay) mortDisplay.value = mortMathBuffer;
            } else {
                mortMathBuffer += k;
                mortUserTypedNumber = true;
                if (mortDisplay) mortDisplay.value = mortMathBuffer;
                if (mortActiveLabel) mortActiveLabel.textContent = 'MATH ENTRY // PRESS TVM KEY TO STORE OR [=]';
            }
        });
    });

    [mortLoanInput, mortRateInput, mortTermInput, mortFvInput, mortFreqSelect, mortInterestOnlyCheck].forEach(el => {
        el?.addEventListener('change', () => solveMortgageVariable('pmt'));
    });

    document.getElementById('amortViewYearly')?.addEventListener('click', (e) => {
        sfx.click();
        amortViewMode = 'yearly';
        e.currentTarget.classList.add('highlight-mini');
        document.getElementById('amortViewPeriodic')?.classList.remove('highlight-mini');
        renderAmortizationSchedule();
    });
    document.getElementById('amortViewPeriodic')?.addEventListener('click', (e) => {
        sfx.click();
        amortViewMode = 'periodic';
        e.currentTarget.classList.add('highlight-mini');
        document.getElementById('amortViewYearly')?.classList.remove('highlight-mini');
        renderAmortizationSchedule();
    });

    // Date Math Helpers inside Model 3400
    const dmStartDate = document.getElementById('dmStartDate');
    const dmBetweenStart = document.getElementById('dmBetweenStart');
    const dmBetweenEnd = document.getElementById('dmBetweenEnd');
    if (dmStartDate) dmStartDate.value = todayKey;
    if (dmBetweenStart) dmBetweenStart.value = todayKey;
    if (dmBetweenEnd) {
        const plus30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
        dmBetweenEnd.value = plus30;
    }

    function updateDateMath() {
        const sVal = dmStartDate?.value;
        if (sVal) {
            const d = new Date(sVal + 'T00:00:00');
            const yrs = parseInt(document.getElementById('dmAddYears')?.value || '0', 10);
            const mos = parseInt(document.getElementById('dmAddMonths')?.value || '0', 10);
            const dys = parseInt(document.getElementById('dmAddDays')?.value || '0', 10);
            d.setFullYear(d.getFullYear() + yrs);
            d.setMonth(d.getMonth() + mos);
            d.setDate(d.getDate() + dys);
            const targetRes = document.getElementById('dmTargetResult');
            if (targetRes) {
                targetRes.textContent = `Target Date: ${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' })}`;
            }
        }

        const b1 = dmBetweenStart?.value;
        const b2 = dmBetweenEnd?.value;
        if (b1 && b2) {
            const d1 = new Date(b1 + 'T00:00:00');
            const d2 = new Date(b2 + 'T00:00:00');
            const diffDays = Math.round((d2 - d1) / 86400000);
            const loan = parseFloat(mortLoanInput?.value) || 350000;
            const rate = parseFloat(mortRateInput?.value) || 6.5;
            const perDiem = (loan * (rate / 100)) / 365;
            const totalPerDiem = Math.abs(diffDays) * perDiem;
            const betRes = document.getElementById('dmBetweenResult');
            if (betRes) {
                betRes.textContent = `${Math.abs(diffDays)} Calendar Days | Per-Diem Int: $${perDiem.toFixed(2)}/d ($${totalPerDiem.toFixed(2)})`;
            }
        }
    }

    ['dmStartDate', 'dmAddYears', 'dmAddMonths', 'dmAddDays', 'dmBetweenStart', 'dmBetweenEnd'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', updateDateMath);
    });
    document.querySelectorAll('[data-dmpreset]').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            const days = parseInt(btn.dataset.dmpreset, 10);
            document.getElementById('dmAddYears').value = 0;
            document.getElementById('dmAddMonths').value = 0;
            document.getElementById('dmAddDays').value = days;
            updateDateMath();
        });
    });

    solveMortgageVariable('pmt');
    updateDateMath();

    // =========================================================
    // FEATURE 10: CHRONO ALARM ENHANCEMENTS & MANUAL DURATION
    // =========================================================
    let timerSeconds = 25 * 60;
    let initialTimerSeconds = 25 * 60;
    let timerInterval = null;
    const timerDisplay = document.getElementById('timerDisplay');
    const timerStartBtn = document.getElementById('timerStartBtn');
    const timerResetBtn = document.getElementById('timerResetBtn');
    const chronoStatusText = document.getElementById('chronoStatusText');

    function renderTimer() {
        const hrs = Math.floor(timerSeconds / 3600);
        const mins = Math.floor((timerSeconds % 3600) / 60);
        const secs = timerSeconds % 60;
        const mStr = String(mins).padStart(2, '0');
        const sStr = String(secs).padStart(2, '0');
        if (timerDisplay) {
            timerDisplay.textContent = hrs > 0
                ? `${String(hrs).padStart(2, '0')}:${mStr}:${sStr}`
                : `${mStr}:${sStr}`;
        }
    }

    function applyManualDuration() {
        stopCasioAlarmRing();
        clearInterval(timerInterval);
        timerInterval = null;
        if (timerStartBtn) timerStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> START';
        const h = Math.max(0, parseInt(document.getElementById('chronoInputHrs')?.value || '0', 10));
        const m = Math.max(0, parseInt(document.getElementById('chronoInputMin')?.value || '0', 10));
        const s = Math.max(0, parseInt(document.getElementById('chronoInputSec')?.value || '0', 10));
        timerSeconds = Math.max(1, h * 3600 + m * 60 + s);
        initialTimerSeconds = timerSeconds;
        if (chronoStatusText) chronoStatusText.textContent = `DURATION SET // ${h}h ${m}m ${s}s`;
        renderTimer();
    }

    document.getElementById('chronoSetCustomBtn')?.addEventListener('click', () => {
        sfx.click();
        applyManualDuration();
    });

    document.querySelectorAll('.timer-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            stopCasioAlarmRing();
            clearInterval(timerInterval);
            timerInterval = null;
            if (timerStartBtn) timerStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> START';
            if (btn.dataset.sec) {
                timerSeconds = parseInt(btn.dataset.sec, 10);
                document.getElementById('chronoInputHrs').value = 0;
                document.getElementById('chronoInputMin').value = 0;
                document.getElementById('chronoInputSec').value = timerSeconds;
            } else {
                const mins = parseInt(btn.dataset.min, 10);
                timerSeconds = mins * 60;
                document.getElementById('chronoInputHrs').value = Math.floor(mins / 60);
                document.getElementById('chronoInputMin').value = mins % 60;
                document.getElementById('chronoInputSec').value = 0;
            }
            initialTimerSeconds = timerSeconds;
            if (chronoStatusText) chronoStatusText.textContent = 'COUNTDOWN READY // 4000Hz PIEZO';
            renderTimer();
        });
    });

    if (timerStartBtn) {
        timerStartBtn.addEventListener('click', () => {
            sfx.click();
            stopCasioAlarmRing();
            if (timerInterval) {
                clearInterval(timerInterval);
                timerInterval = null;
                timerStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> RESUME';
                if (chronoStatusText) chronoStatusText.textContent = 'CHRONO PAUSED';
            } else {
                if (timerSeconds <= 0) timerSeconds = initialTimerSeconds || 60;
                timerStartBtn.innerHTML = '<i class="fa-solid fa-pause"></i> PAUSE';
                if (chronoStatusText) chronoStatusText.textContent = 'CHRONO RUNNING // ACTIVE';
                timerInterval = setInterval(() => {
                    if (timerSeconds > 0) {
                        timerSeconds--;
                        renderTimer();
                    }
                    if (timerSeconds <= 0) {
                        clearInterval(timerInterval);
                        timerInterval = null;
                        timerStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> START';
                        startCasioAlarmRing('CHRONO COMPLETE // 00:00');
                    }
                }, 1000);
            }
        });

        timerResetBtn?.addEventListener('click', () => {
            sfx.click();
            stopCasioAlarmRing();
            clearInterval(timerInterval);
            timerInterval = null;
            timerSeconds = initialTimerSeconds || (25 * 60);
            timerStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> START';
            if (chronoStatusText) chronoStatusText.textContent = 'COUNTDOWN RESET // READY';
            renderTimer();
        });
    }

    document.getElementById('testCasioBeepBtn')?.addEventListener('click', () => {
        if (casioAlarmInterval) {
            stopCasioAlarmRing();
            if (chronoStatusText) chronoStatusText.textContent = 'ALARM SILENCED';
        } else {
            playCasioWatchBeep(true);
            setTimeout(() => playCasioWatchBeep(true), 420);
        }
    });

    // Daily Clock Alarm Check
    let lastDailyAlarmTriggeredMin = '';
    setInterval(() => {
        const enabled = document.getElementById('dailyAlarmEnable')?.checked;
        const alarmTime = document.getElementById('dailyAlarmTime')?.value;
        const stateEl = document.getElementById('dailyAlarmState');
        if (stateEl) stateEl.textContent = enabled ? `ARMED (${alarmTime})` : 'STANDBY';
        if (!enabled || !alarmTime) return;

        const now = new Date();
        const curHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        if (curHM === alarmTime && lastDailyAlarmTriggeredMin !== curHM && now.getSeconds() < 5) {
            lastDailyAlarmTriggeredMin = curHM;
            toggleHoloWindow('winTimer', true);
            startCasioAlarmRing(`DAILY ALARM // ${curHM}`);
        }
    }, 1000);

    document.getElementById('chronoOpenCalBtn')?.addEventListener('click', () => {
        sfx.theme();
        toggleHoloWindow('winCalendar');
    });
    document.getElementById('openChronoQuickBtn')?.addEventListener('click', () => {
        sfx.theme();
        toggleHoloWindow('winTimer');
    });
    document.getElementById('openCalQuickBtn')?.addEventListener('click', () => {
        sfx.theme();
        toggleHoloWindow('winCalendar');
    });

    // =========================================================
    // FEATURE 9: POP-IN CALENDAR, REMINDERS & APPOINTMENTS
    // =========================================================
    let calCurrentDate = new Date();
    let calSelectedDateStr = todayKey;
    let calendarEvents = JSON.parse(localStorage.getItem('lucas_calendar_events') || 'null');

    // Seed with a helpful default due-today reminder on first run so the user can test Mark Complete / Snooze / Dismiss right away
    if (!Array.isArray(calendarEvents)) {
        calendarEvents = [
            {
                id: 'evt_default_1',
                title: 'Daily Market & Telemetry Briefing',
                date: todayKey,
                time: '09:30',
                type: 'REMINDER',
                completed: false,
                dismissed: false,
                snoozeUntil: 0
            },
            {
                id: 'evt_default_2',
                title: 'Review Freight & Guam Logistics Schedule',
                date: todayKey,
                time: '14:00',
                type: 'APPT',
                completed: false,
                dismissed: false,
                snoozeUntil: 0
            }
        ];
        localStorage.setItem('lucas_calendar_events', JSON.stringify(calendarEvents));
    }

    function saveCalendarEvents() {
        localStorage.setItem('lucas_calendar_events', JSON.stringify(calendarEvents));
        renderCalendarGrid();
        renderEventsList();
        renderDueTodayBulletins();
    }

    function renderDueTodayBulletins() {
        const nowMs = Date.now();
        const tKey = new Date().toISOString().slice(0, 10);
        const dueToday = calendarEvents.filter(ev =>
            ev.date === tKey &&
            !ev.completed &&
            !ev.dismissed &&
            (!ev.snoozeUntil || ev.snoozeUntil <= nowMs)
        );

        const dockBadge = document.getElementById('dockCalBadge');
        if (dockBadge) {
            dockBadge.style.display = dueToday.length > 0 ? 'inline-block' : 'none';
            dockBadge.textContent = String(dueToday.length);
        }

        const buildBulletinHtml = () => {
            if (dueToday.length === 0) return '';
            return dueToday.map(ev => `
                <div class="due-bulletin-alert" data-evid="${ev.id}">
                    <div class="due-bulletin-top">
                        <span><i class="fa-solid fa-triangle-exclamation"></i> DUE TODAY // ${ev.type}</span>
                        <span>${ev.time || 'ALL DAY'}</span>
                    </div>
                    <div class="due-bulletin-title">${ev.title}</div>
                    <div class="due-bulletin-actions">
                        <button type="button" class="due-act-btn complete" data-bact="complete" data-id="${ev.id}">✓ Mark Complete</button>
                        <button type="button" class="due-act-btn snooze" data-bact="snooze" data-id="${ev.id}">💤 Snooze</button>
                        <button type="button" class="due-act-btn dismiss" data-bact="dismiss" data-id="${ev.id}">✕ Dismiss</button>
                    </div>
                </div>
            `).join('');
        };

        ['calendarDueBulletin', 'dashboardDueBulletin'].forEach(cid => {
            const container = document.getElementById(cid);
            if (!container) return;
            container.innerHTML = buildBulletinHtml();
            container.querySelectorAll('.due-act-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    sfx.theme();
                    const id = btn.dataset.id;
                    const act = btn.dataset.bact;
                    const item = calendarEvents.find(x => x.id === id);
                    if (!item) return;
                    if (act === 'complete') item.completed = true;
                    else if (act === 'dismiss') item.dismissed = true;
                    else if (act === 'snooze') item.snoozeUntil = Date.now() + 30 * 60 * 1000; // 30m snooze
                    saveCalendarEvents();
                });
            });
        });
    }

    function renderCalendarGrid() {
        const gridEl = document.getElementById('calDaysGrid');
        const titleEl = document.getElementById('calMonthTitle');
        if (!gridEl || !titleEl) return;

        const year = calCurrentDate.getFullYear();
        const month = calCurrentDate.getMonth();
        titleEl.textContent = calCurrentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const todayIso = new Date().toISOString().slice(0, 10);

        gridEl.innerHTML = '';

        for (let i = 0; i < firstDay; i++) {
            const blank = document.createElement('div');
            blank.className = 'cal-day-cell other-month';
            gridEl.appendChild(blank);
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dayEvts = calendarEvents.filter(e => e.date === dStr && !e.completed);

            const cell = document.createElement('div');
            cell.className = 'cal-day-cell' +
                (dStr === todayIso ? ' today' : '') +
                (dStr === calSelectedDateStr ? ' selected' : '');
            cell.innerHTML = `
                <span>${d}</span>
                ${dayEvts.length > 0 ? `<div class="cal-dot-row">${dayEvts.slice(0, 3).map(() => '<span class="cal-event-dot"></span>').join('')}</div>` : ''}
            `;
            cell.addEventListener('click', () => {
                sfx.click();
                calSelectedDateStr = dStr;
                const dateInput = document.getElementById('calEventDate');
                if (dateInput) dateInput.value = dStr;
                renderCalendarGrid();
                renderEventsList();
            });
            gridEl.appendChild(cell);
        }
    }

    function renderEventsList() {
        const listEl = document.getElementById('calEventsList');
        const miniListEl = document.getElementById('upcomingEventsMiniList');
        const sorted = [...calendarEvents].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

        if (listEl) {
            const forSelectedOrAll = sorted.filter(e => e.date === calSelectedDateStr || sorted.length <= 6);
            const itemsToShow = forSelectedOrAll.length > 0 ? forSelectedOrAll : sorted;

            if (itemsToShow.length === 0) {
                listEl.innerHTML = `<div style="font-family:var(--font-mono);font-size:0.65rem;color:var(--text-muted);text-align:center;padding:8px;">No appointments or reminders scheduled.</div>`;
            } else {
                listEl.innerHTML = itemsToShow.map(ev => `
                    <div class="cal-event-item ${ev.completed ? 'completed' : ''}">
                        <div class="cal-event-info">
                            <strong>[${ev.type}] ${ev.title}</strong>
                            <small>${ev.date} @ ${ev.time || 'All Day'} ${ev.completed ? '• COMPLETED' : ''}</small>
                        </div>
                        <div class="cal-item-btns">
                            <button type="button" class="vid-mini-btn" data-cact="toggle" data-id="${ev.id}" title="Toggle Complete"><i class="fa-solid fa-check"></i></button>
                            <button type="button" class="vid-mini-btn" data-cact="edit" data-id="${ev.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" class="vid-mini-btn" data-cact="gcal" data-id="${ev.id}" title="Sync to Google Calendar"><i class="fa-brands fa-google"></i></button>
                            <button type="button" class="vid-mini-btn" data-cact="del" data-id="${ev.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                `).join('');

                listEl.querySelectorAll('[data-cact]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        sfx.click();
                        const id = btn.dataset.id;
                        const act = btn.dataset.cact;
                        const ev = calendarEvents.find(x => x.id === id);
                        if (!ev) return;

                        if (act === 'toggle') {
                            ev.completed = !ev.completed;
                            ev.dismissed = false;
                            saveCalendarEvents();
                        } else if (act === 'del') {
                            calendarEvents = calendarEvents.filter(x => x.id !== id);
                            saveCalendarEvents();
                        } else if (act === 'edit') {
                            document.getElementById('calEditId').value = ev.id;
                            document.getElementById('calEventTitle').value = ev.title;
                            document.getElementById('calEventDate').value = ev.date;
                            document.getElementById('calEventTime').value = ev.time || '09:00';
                            document.getElementById('calEventType').value = ev.type || 'REMINDER';
                            document.getElementById('calFormModeLabel').innerHTML = '<i class="fa-solid fa-pen"></i> EDITING ITEM';
                            document.getElementById('calCancelEditBtn').style.display = 'inline-block';
                        } else if (act === 'gcal') {
                            openGoogleCalendarForEvent(ev);
                        }
                    });
                });
            }
        }

        if (miniListEl) {
            const activeUpcoming = sorted.filter(e => !e.completed).slice(0, 4);
            miniListEl.innerHTML = activeUpcoming.length === 0
                ? `<div style="font-family:var(--font-mono);font-size:0.66rem;color:var(--text-muted);">All scheduled reminders complete.</div>`
                : activeUpcoming.map(ev => `
                    <div class="cal-event-item">
                        <div class="cal-event-info">
                            <strong>${ev.title}</strong>
                            <small>${ev.date} • ${ev.time} (${ev.type})</small>
                        </div>
                        <button type="button" class="action-btn-mini" data-quickdone="${ev.id}">DONE</button>
                    </div>
                `).join('');

            miniListEl.querySelectorAll('[data-quickdone]').forEach(btn => {
                btn.addEventListener('click', () => {
                    sfx.theme();
                    const item = calendarEvents.find(x => x.id === btn.dataset.quickdone);
                    if (item) {
                        item.completed = true;
                        saveCalendarEvents();
                    }
                });
            });
        }
    }

    function openGoogleCalendarForEvent(ev) {
        const dClean = (ev.date || todayKey).replace(/-/g, '');
        const tClean = (ev.time || '09:00').replace(':', '') + '00';
        const datesParam = `${dClean}T${tClean}/${dClean}T${tClean}`;
        const gUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('[' + ev.type + '] ' + ev.title)}&dates=${datesParam}&details=${encodeURIComponent('Synced from Lucas Hemlani Command Hub OS v4.0')}`;
        window.open(gUrl, '_blank', 'noopener');
    }

    const calDateInput = document.getElementById('calEventDate');
    if (calDateInput) calDateInput.value = todayKey;

    document.getElementById('calPrevMonth')?.addEventListener('click', () => {
        sfx.click();
        calCurrentDate.setMonth(calCurrentDate.getMonth() - 1);
        renderCalendarGrid();
    });
    document.getElementById('calNextMonth')?.addEventListener('click', () => {
        sfx.click();
        calCurrentDate.setMonth(calCurrentDate.getMonth() + 1);
        renderCalendarGrid();
    });
    document.getElementById('calTodayBtn')?.addEventListener('click', () => {
        sfx.click();
        calCurrentDate = new Date();
        calSelectedDateStr = new Date().toISOString().slice(0, 10);
        if (calDateInput) calDateInput.value = calSelectedDateStr;
        renderCalendarGrid();
        renderEventsList();
    });

    document.getElementById('calCancelEditBtn')?.addEventListener('click', (e) => {
        sfx.click();
        document.getElementById('calEditId').value = '';
        document.getElementById('calendarEventForm')?.reset();
        if (calDateInput) calDateInput.value = calSelectedDateStr;
        document.getElementById('calFormModeLabel').innerHTML = '<i class="fa-solid fa-plus"></i> ADD REMINDER / APPOINTMENT';
        e.currentTarget.style.display = 'none';
    });

    document.getElementById('calendarEventForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        sfx.theme();
        const editId = document.getElementById('calEditId').value;
        const title = document.getElementById('calEventTitle').value.trim();
        const date = document.getElementById('calEventDate').value || todayKey;
        const time = document.getElementById('calEventTime').value || '09:00';
        const type = document.getElementById('calEventType').value || 'REMINDER';
        if (!title) return;

        if (editId) {
            const existing = calendarEvents.find(x => x.id === editId);
            if (existing) {
                existing.title = title;
                existing.date = date;
                existing.time = time;
                existing.type = type;
                existing.completed = false;
                existing.dismissed = false;
            }
        } else {
            calendarEvents.push({
                id: 'evt_' + Date.now(),
                title,
                date,
                time,
                type,
                completed: false,
                dismissed: false,
                snoozeUntil: 0
            });
        }

        document.getElementById('calEditId').value = '';
        document.getElementById('calEventTitle').value = '';
        document.getElementById('calFormModeLabel').innerHTML = '<i class="fa-solid fa-plus"></i> ADD REMINDER / APPOINTMENT';
        document.getElementById('calCancelEditBtn').style.display = 'none';
        calSelectedDateStr = date;
        saveCalendarEvents();
    });

    document.getElementById('syncGcalBtn')?.addEventListener('click', () => {
        sfx.click();
        const title = document.getElementById('calEventTitle').value.trim() || 'Command Hub Appointment';
        const date = document.getElementById('calEventDate').value || todayKey;
        const time = document.getElementById('calEventTime').value || '09:00';
        const type = document.getElementById('calEventType').value || 'APPT';
        openGoogleCalendarForEvent({ title, date, time, type });
    });

    document.getElementById('exportIcsBtn')?.addEventListener('click', () => {
        sfx.theme();
        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Lucas Hemlani Command Hub//EN'
        ];
        calendarEvents.forEach(ev => {
            const dClean = (ev.date || todayKey).replace(/-/g, '');
            const tClean = (ev.time || '09:00').replace(':', '') + '00';
            lines.push(
                'BEGIN:VEVENT',
                `UID:${ev.id}@commandhub.local`,
                `DTSTART:${dClean}T${tClean}`,
                `SUMMARY:[${ev.type}] ${ev.title}`,
                'END:VEVENT'
            );
        });
        lines.push('END:VCALENDAR');
        const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'command-hub-schedule.ics';
        a.click();
    });

    renderCalendarGrid();
    renderEventsList();
    renderDueTodayBulletins();
    setInterval(renderDueTodayBulletins, 30 * 1000);

    // =========================================================
    // FEATURE 12: MINIGAME ARCADE (ASTEROIDS, PONG, CONTRA, NEON SNAKE)
    // =========================================================
    const winGamesEl = document.getElementById('winGames');
    const arcadeCanvas = document.getElementById('arcadeCanvas');
    const arcadeStageWrap = document.getElementById('arcadeStageWrap');
    const arcadeScoreEl = document.getElementById('arcadeScore');
    const arcadeHighEl = document.getElementById('arcadeHighScore');
    const arcadeLivesEl = document.getElementById('arcadeLives');
    const arcadeMetaBadgeEl = document.getElementById('arcadeMetaBadge');
    const arcadeHintEl = document.getElementById('arcadeControlsHint');
    const arcadePauseBtn = document.getElementById('arcadePauseBtn');
    const arcadeRestartBtn = document.getElementById('arcadeRestartBtn');
    const arcadeCrtBtn = document.getElementById('arcadeCrtBtn');
    const arcadeOverlay = document.getElementById('arcadeOverlay');
    const arcadeOverlayBadge = document.getElementById('arcadeOverlayBadge');
    const arcadeOverlayTitle = document.getElementById('arcadeOverlayTitle');
    const arcadeOverlayScore = document.getElementById('arcadeOverlayScore');
    const arcadeOverlayHigh = document.getElementById('arcadeOverlayHigh');
    const arcadeOverlayRestartBtn = document.getElementById('arcadeOverlayRestartBtn');
    const arcadeOverlayNextBtn = document.getElementById('arcadeOverlayNextBtn');

    const ARCADE_GAMES_ORDER = ['asteroids', 'pong', 'contra', 'snake', 'tetris', 'invaders', 'breakout', 'pacgrid'];
    const ARCADE_HINTS = {
        asteroids: 'ASTEROIDS: [←/→ or A/D] Rotate • [↑/W] Thrust • [SPACE] Fire • [SHIFT] Hyperspace • [P] Pause • [R] Restart',
        pong: 'CYBER PONG: [↑/↓ or W/S] Move Paddle • First to 7 Points Wins • [P] Pause • [R] Restart',
        contra: 'CONTRA: [←/→ or A/D] Run • [↑/W] Aim Up • [SPACE/Z] Jump • [F/X/J] Fire • [S/L/R] Power-Ups • [P] Pause',
        snake: 'NEON SNAKE: [Arrows or WASD] Steer • Collect Orbs & Gold Cubes • [P] Pause • [R] Restart',
        tetris: 'NEON TETRIS: [←/→ or A/D] Move • [↑/W/X] Rotate • [↓/S] Soft Drop • [SPACE] Hard Drop • [P] Pause • [R] Restart',
        invaders: 'GALACTIC INVADERS: [←/→ or A/D] Move • [SPACE/F] Fire Laser • Hit UFO for +300 • [P] Pause • [R] Restart',
        breakout: 'CYBER BREAKOUT: [←/→ or A/D or Mouse] Move Paddle • [SPACE/Click] Launch • [W] Wide • [M] Multi-Ball',
        pacgrid: 'PAC-GRID: [Arrows or WASD] Queue Turn • Power Pellets Frighten Ghosts (200/400/800) • [P] Pause • [R] Restart'
    };

    let currentArcadeGame = 'asteroids';
    let arcadeStatus = 'playing'; // 'playing' | 'paused' | 'gameover' | 'victory'
    let arcadeScore = 0;
    let arcadeLives = 3;
    let arcadeRafId = null;
    let arcadeTimers = [];
    let arcadeHighScores = (() => {
        try {
            const parsed = JSON.parse(localStorage.getItem('lucas_arcade_highs') || '{}');
            return { asteroids: 0, pong: 0, contra: 0, snake: 0, tetris: 0, invaders: 0, breakout: 0, pacgrid: 0, ...parsed };
        } catch (e) {
            return { asteroids: 0, pong: 0, contra: 0, snake: 0, tetris: 0, invaders: 0, breakout: 0, pacgrid: 0 };
        }
    })();
    const arcadeKeys = {};
    const arcadeSfxLastTs = {};

    function playArcadeSfx(eventName, minGapMs = 110) {
        if (!soundEnabled) return;
        const now = performance.now();
        if (now - (arcadeSfxLastTs[eventName] || 0) < minGapMs) return;
        arcadeSfxLastTs[eventName] = now;
        if (window.CommandAudio?.playSfx) window.CommandAudio.playSfx(eventName);
        else if (window.CommandAudio?.playEvent) window.CommandAudio.playEvent(eventName);
    }

    function clearArcadeKeys() {
        Object.keys(arcadeKeys).forEach(k => { arcadeKeys[k] = false; });
    }

    function clearArcadeTimers() {
        arcadeTimers.forEach(id => clearTimeout(id));
        arcadeTimers = [];
    }

    function setArcadeMeta(text) {
        if (arcadeMetaBadgeEl) arcadeMetaBadgeEl.textContent = text;
    }

    function updateArcadeHud() {
        if (arcadeScoreEl) arcadeScoreEl.textContent = String(arcadeScore);
        if (arcadeLivesEl) arcadeLivesEl.textContent = String(arcadeLives);
        if (arcadeScore > (arcadeHighScores[currentArcadeGame] || 0)) {
            arcadeHighScores[currentArcadeGame] = arcadeScore;
            try { localStorage.setItem('lucas_arcade_highs', JSON.stringify(arcadeHighScores)); } catch (e) {}
        }
        if (arcadeHighEl) arcadeHighEl.textContent = String(arcadeHighScores[currentArcadeGame] || 0);
    }

    function hideArcadeOverlay() {
        if (!arcadeOverlay) return;
        arcadeOverlay.hidden = true;
        arcadeOverlay.classList.remove('is-victory', 'is-paused');
    }

    function showArcadeOverlay(mode, badgeText, titleText) {
        if (!arcadeOverlay) return;
        arcadeOverlay.classList.remove('is-victory', 'is-paused');
        if (mode === 'victory') arcadeOverlay.classList.add('is-victory');
        if (mode === 'paused') arcadeOverlay.classList.add('is-paused');
        if (arcadeOverlayBadge) arcadeOverlayBadge.textContent = badgeText;
        if (arcadeOverlayTitle) arcadeOverlayTitle.textContent = titleText;
        if (arcadeOverlayScore) arcadeOverlayScore.textContent = String(arcadeScore);
        if (arcadeOverlayHigh) arcadeOverlayHigh.textContent = String(arcadeHighScores[currentArcadeGame] || 0);
        if (arcadeOverlayRestartBtn) {
            arcadeOverlayRestartBtn.innerHTML = mode === 'paused'
                ? '<i class="fa-solid fa-play"></i> RESUME'
                : '<i class="fa-solid fa-rotate-right"></i> PLAY AGAIN';
        }
        arcadeOverlay.hidden = false;
    }

    function triggerArcadeEnd(mode, titleText) {
        if (arcadeStatus === 'gameover' || arcadeStatus === 'victory') return;
        arcadeStatus = mode;
        clearArcadeKeys();
        clearArcadeTimers();
        updateArcadeHud();
        const badgeText = mode === 'victory' ? 'VICTORY' : 'GAME OVER';
        showArcadeOverlay(mode, badgeText, titleText);
        if (arcadePauseBtn) arcadePauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i> PAUSE';
        playArcadeSfx(mode === 'victory' ? 'stationActivate' : 'alarm', 250);
    }

    function toggleArcadePause(forceState = null) {
        if (arcadeStatus === 'gameover' || arcadeStatus === 'victory') return;
        const shouldPause = forceState !== null ? !!forceState : arcadeStatus !== 'paused';
        arcadeStatus = shouldPause ? 'paused' : 'playing';
        if (arcadePauseBtn) {
            arcadePauseBtn.innerHTML = shouldPause
                ? '<i class="fa-solid fa-play"></i> RESUME'
                : '<i class="fa-solid fa-pause"></i> PAUSE';
        }
        if (shouldPause) {
            clearArcadeKeys();
            showArcadeOverlay('paused', 'PAUSED', 'SIMULATION PAUSED');
        } else {
            hideArcadeOverlay();
            ensureArcadeLoop();
        }
    }

    // --- GAME 1: VECTOR ASTEROIDS STATE ---
    const astState = {
        ship: { x: 310, y: 180, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0 },
        bullets: [],
        rocks: [],
        particles: [],
        rings: [],
        wave: 1,
        shake: 0,
        shootCooldown: 0
    };

    function spawnAsteroidRock(x, y, r) {
        const speed = (44 / r) * (0.7 + Math.random() * 0.65) * (1 + (astState.wave - 1) * 0.08);
        const ang = Math.random() * Math.PI * 2;
        const pts = [];
        const verts = 9;
        for (let i = 0; i < verts; i++) {
            const a = (i / verts) * Math.PI * 2;
            const rad = r * (0.76 + Math.random() * 0.36);
            pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
        }
        astState.rocks.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r, pts });
    }

    function spawnAstBurst(x, y, color, count = 12) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 1 + Math.random() * 3.8;
            astState.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 20 + Math.random() * 14, maxLife: 34, color });
        }
    }

    function initAsteroidsGame() {
        const w = arcadeCanvas ? arcadeCanvas.width : 620;
        const h = arcadeCanvas ? arcadeCanvas.height : 360;
        astState.ship = { x: w / 2, y: h / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 75 };
        astState.bullets = [];
        astState.rocks = [];
        astState.particles = [];
        astState.rings = [];
        astState.wave = 1;
        astState.shake = 0;
        astState.shootCooldown = 0;
        for (let i = 0; i < 5; i++) {
            const rx = Math.random() < 0.5 ? Math.random() * 130 : (w - 130) + Math.random() * 120;
            const ry = Math.random() * h;
            spawnAsteroidRock(rx, ry, 28);
        }
        if (currentArcadeGame === 'asteroids') setArcadeMeta('WAVE 1');
    }

    // --- GAME 2: CYBER PONG STATE ---
    const pongState = {
        pY: 146,
        aiY: 146,
        paddleH: 68,
        ball: { x: 310, y: 180, vx: 4.8, vy: 2.6 },
        trail: [],
        sparks: [],
        pScore: 0,
        aiScore: 0,
        winScore: 7
    };

    function initPongGame() {
        const w = arcadeCanvas ? arcadeCanvas.width : 620;
        const h = arcadeCanvas ? arcadeCanvas.height : 360;
        pongState.pY = h / 2 - pongState.paddleH / 2;
        pongState.aiY = h / 2 - pongState.paddleH / 2;
        pongState.pScore = 0;
        pongState.aiScore = 0;
        pongState.trail = [];
        pongState.sparks = [];
        pongState.ball = { x: w / 2, y: h / 2, vx: (Math.random() > 0.5 ? 4.8 : -4.8), vy: (Math.random() - 0.5) * 4.4 };
        if (currentArcadeGame === 'pong') setArcadeMeta('FIRST TO 7');
    }

    // --- GAME 3: CONTRA: SECTOR STRIKE (UPGRADED SIDE-SCROLLING SHOOTER) ---
    const contraState = {
        player: { x: 70, y: 190, vx: 0, vy: 0, w: 20, h: 34, dir: 1, grounded: false, weapon: 'PULSE', invuln: 0, animFrame: 0, muzzleFlash: 0 },
        camX: 0,
        bullets: [],
        enemyBullets: [],
        enemies: [],
        powerups: [],
        platforms: [],
        particles: [],
        popups: [],
        stars: [],
        buildings: [],
        boss: { x: 1520, y: 140, hp: 45, maxHp: 45, timer: 0, charge: 0, hitFlash: 0, alive: true },
        shake: 0,
        shootTimer: 0
    };

    function spawnContraBurst(x, y, color, count = 12, speedMul = 1) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = (1.1 + Math.random() * 3.8) * speedMul;
            contraState.particles.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 0.6,
                life: 18 + Math.random() * 14,
                maxLife: 32,
                size: 2 + Math.random() * 2.5,
                color
            });
        }
    }

    function spawnContraPopup(x, y, text, color = '#5eead4') {
        contraState.popups.push({ x, y, text, color, life: 36 });
    }

    function initContraGame() {
        contraState.camX = 0;
        contraState.player = { x: 70, y: 190, vx: 0, vy: 0, w: 20, h: 34, dir: 1, grounded: false, weapon: 'PULSE', invuln: 50, animFrame: 0, muzzleFlash: 0 };
        contraState.bullets = [];
        contraState.enemyBullets = [];
        contraState.enemies = [];
        contraState.particles = [];
        contraState.popups = [];
        contraState.shake = 0;
        contraState.shootTimer = 0;
        contraState.stars = Array.from({ length: 44 }, (_, idx) => ({
            x: (idx * 97) % 1200,
            y: 12 + ((idx * 53) % 145),
            r: (idx % 3 === 0) ? 1.6 : 1
        }));
        contraState.buildings = Array.from({ length: 18 }, (_, idx) => ({
            x: idx * 92,
            w: 48 + (idx * 17) % 40,
            h: 85 + (idx * 37) % 130,
            hue: idx % 3 === 0 ? '#8b5cf6' : (idx % 3 === 1 ? '#14b8a6' : '#f97316')
        }));
        contraState.powerups = [
            { x: 380, y: 126, type: 'S', label: 'SPREAD', color: '#f43f5e', taken: false, bob: 0 },
            { x: 830, y: 112, type: 'L', label: 'LASER', color: '#06b6d4', taken: false, bob: 2 },
            { x: 1200, y: 142, type: 'R', label: 'RAPID', color: '#f59e0b', taken: false, bob: 4 }
        ];
        contraState.platforms = [
            { x: 0, y: 304, w: 630, h: 56 },
            { x: 210, y: 232, w: 135, h: 14 },
            { x: 390, y: 178, w: 145, h: 14 },
            { x: 675, y: 304, w: 1020, h: 56 },
            { x: 740, y: 226, w: 155, h: 14 },
            { x: 960, y: 172, w: 155, h: 14 },
            { x: 1185, y: 226, w: 150, h: 14 }
        ];
        contraState.boss = { x: 1500, y: 145, hp: 45, maxHp: 45, timer: 0, charge: 0, hitFlash: 0, alive: true };
        for (let i = 0; i < 13; i++) {
            const kind = i % 4 === 0 ? 'turret' : (i % 4 === 2 ? 'drone' : 'runner');
            contraState.enemies.push({
                x: 270 + i * 96,
                y: kind === 'drone' ? 120 + (i % 3) * 28 : 270,
                baseY: kind === 'drone' ? 120 + (i % 3) * 28 : 270,
                vx: kind === 'runner' ? -1.15 : (kind === 'drone' ? -0.75 : 0),
                hp: kind === 'turret' ? 3 : (kind === 'drone' ? 2 : 1),
                type: kind,
                hitFlash: 0,
                phase: i * 0.9,
                cooldown: 45 + (i * 15) % 55
            });
        }
        if (currentArcadeGame === 'contra') setArcadeMeta('WPN: PULSE');
    }

    // --- GAME 4: NEON SNAKE STATE ---
    const snakeState = {
        grid: 20,
        body: [],
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        food: { x: 18, y: 9 },
        bonus: null,
        particles: [],
        tickAcc: 0,
        stepFrames: 7
    };

    function spawnSnakeFood() {
        const cols = Math.floor((arcadeCanvas ? arcadeCanvas.width : 620) / snakeState.grid);
        const rows = Math.floor((arcadeCanvas ? arcadeCanvas.height : 360) / snakeState.grid);
        for (let tries = 0; tries < 80; tries++) {
            const fx = Math.floor(Math.random() * cols);
            const fy = Math.floor(Math.random() * rows);
            if (!snakeState.body.some(seg => seg.x === fx && seg.y === fy)) {
                snakeState.food = { x: fx, y: fy };
                return;
            }
        }
    }

    function initSnakeGame() {
        snakeState.body = [
            { x: 10, y: 9 },
            { x: 9, y: 9 },
            { x: 8, y: 9 },
            { x: 7, y: 9 }
        ];
        snakeState.dir = { x: 1, y: 0 };
        snakeState.nextDir = { x: 1, y: 0 };
        snakeState.bonus = null;
        snakeState.particles = [];
        snakeState.tickAcc = 0;
        snakeState.stepFrames = 7;
        spawnSnakeFood();
        if (currentArcadeGame === 'snake') setArcadeMeta('LEN 4');
    }

    // --- GAME 5: NEON TETRIS STATE (10x20, 7-BAG, GHOST, WALL-KICK) ---
    const TETRIS_SHAPES = {
        I: { color: '#06b6d4', cells: [[0,1],[1,1],[2,1],[3,1]], size: 4 },
        O: { color: '#fbbf24', cells: [[0,0],[1,0],[0,1],[1,1]], size: 2 },
        T: { color: '#a855f7', cells: [[1,0],[0,1],[1,1],[2,1]], size: 3 },
        S: { color: '#14b8a6', cells: [[1,0],[2,0],[0,1],[1,1]], size: 3 },
        Z: { color: '#f43f5e', cells: [[0,0],[1,0],[1,1],[2,1]], size: 3 },
        J: { color: '#3b82f6', cells: [[0,0],[0,1],[1,1],[2,1]], size: 3 },
        L: { color: '#f97316', cells: [[2,0],[0,1],[1,1],[2,1]], size: 3 }
    };
    const tetrisState = {
        cols: 10,
        rows: 20,
        board: [],
        bag: [],
        piece: null,
        nextType: 'T',
        level: 1,
        lines: 0,
        dropTimer: 0,
        flashRows: [],
        flashTimer: 0,
        bannerText: '',
        bannerTimer: 0,
        particles: []
    };

    function refillTetrisBag() {
        const types = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
        for (let i = types.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [types[i], types[j]] = [types[j], types[i]];
        }
        tetrisState.bag.push(...types);
    }

    function drawFromTetrisBag() {
        if (tetrisState.bag.length < 3) refillTetrisBag();
        return tetrisState.bag.shift();
    }

    function tetrisCollides(cells, ox, oy) {
        for (let i = 0; i < cells.length; i++) {
            const x = cells[i][0] + ox;
            const y = cells[i][1] + oy;
            if (x < 0 || x >= tetrisState.cols || y >= tetrisState.rows) return true;
            if (y >= 0 && tetrisState.board[y][x]) return true;
        }
        return false;
    }

    function spawnTetrisPiece() {
        const type = tetrisState.nextType || drawFromTetrisBag();
        tetrisState.nextType = drawFromTetrisBag();
        const def = TETRIS_SHAPES[type];
        const piece = {
            type,
            color: def.color,
            size: def.size,
            cells: def.cells.map(c => [c[0], c[1]]),
            x: Math.floor((tetrisState.cols - def.size) / 2),
            y: type === 'I' ? -1 : 0
        };
        if (tetrisCollides(piece.cells, piece.x, piece.y)) {
            tetrisState.piece = piece;
            arcadeLives = 0;
            updateArcadeHud();
            triggerArcadeEnd('gameover', 'STACK OVERFLOW');
            return false;
        }
        tetrisState.piece = piece;
        return true;
    }

    function rotateTetrisPiece() {
        const p = tetrisState.piece;
        if (!p || p.type === 'O') return;
        const rotated = p.cells.map(([cx, cy]) => [p.size - 1 - cy, cx]);
        const kicks = [0, -1, 1, -2, 2];
        for (const dx of kicks) {
            if (!tetrisCollides(rotated, p.x + dx, p.y)) {
                p.cells = rotated;
                p.x += dx;
                playTone(620, 'triangle', 0.03, 0.018, 760);
                return;
            }
        }
    }

    function lockTetrisPiece() {
        const p = tetrisState.piece;
        if (!p) return;
        for (const [cx, cy] of p.cells) {
            const bx = p.x + cx;
            const by = p.y + cy;
            if (by >= 0 && by < tetrisState.rows && bx >= 0 && bx < tetrisState.cols) {
                tetrisState.board[by][bx] = p.color;
            }
        }
        // Check full rows
        const fullRows = [];
        for (let r = 0; r < tetrisState.rows; r++) {
            if (tetrisState.board[r].every(cell => cell !== null)) fullRows.push(r);
        }
        if (fullRows.length > 0) {
            tetrisState.flashRows = fullRows;
            tetrisState.flashTimer = 10;
            const ptsTable = [0, 100, 300, 500, 800];
            const gain = (ptsTable[fullRows.length] || 800) * tetrisState.level;
            arcadeScore += gain;
            tetrisState.lines += fullRows.length;
            tetrisState.level = 1 + Math.floor(tetrisState.lines / 10);
            tetrisState.bannerText = fullRows.length === 4 ? `TETRIS! +${gain}` : `${fullRows.length} LINE${fullRows.length > 1 ? 'S' : ''}! +${gain}`;
            tetrisState.bannerTimer = 50;
            const boardX = 225, boardY = 10, cell = 17;
            fullRows.forEach(r => {
                for (let c = 0; c < tetrisState.cols; c++) {
                    tetrisState.particles.push({
                        x: boardX + c * cell + cell / 2,
                        y: boardY + r * cell + cell / 2,
                        vx: (Math.random() - 0.5) * 4.2,
                        vy: (Math.random() - 0.5) * 4.2 - 1,
                        life: 24,
                        color: tetrisState.board[r][c] || '#5eead4'
                    });
                }
            });
            for (let i = fullRows.length - 1; i >= 0; i--) {
                tetrisState.board.splice(fullRows[i], 1);
            }
            while (tetrisState.board.length < tetrisState.rows) {
                tetrisState.board.unshift(Array(tetrisState.cols).fill(null));
            }
            setArcadeMeta(`LVL ${tetrisState.level} • ${tetrisState.lines}L`);
            updateArcadeHud();
            playArcadeSfx(fullRows.length === 4 ? 'stationActivate' : 'notification', 120);
        } else {
            playTone(220, 'sine', 0.035, 0.02);
        }
        spawnTetrisPiece();
    }

    function hardDropTetris() {
        const p = tetrisState.piece;
        if (!p) return;
        let dropped = 0;
        while (!tetrisCollides(p.cells, p.x, p.y + 1)) {
            p.y++;
            dropped++;
        }
        arcadeScore += dropped * 2;
        updateArcadeHud();
        playTone(340, 'square', 0.04, 0.022, 140);
        lockTetrisPiece();
    }

    function initTetrisGame() {
        tetrisState.board = Array.from({ length: tetrisState.rows }, () => Array(tetrisState.cols).fill(null));
        tetrisState.bag = [];
        refillTetrisBag();
        tetrisState.nextType = drawFromTetrisBag();
        tetrisState.level = 1;
        tetrisState.lines = 0;
        tetrisState.dropTimer = 0;
        tetrisState.flashRows = [];
        tetrisState.flashTimer = 0;
        tetrisState.bannerText = '';
        tetrisState.bannerTimer = 0;
        tetrisState.particles = [];
        spawnTetrisPiece();
        if (currentArcadeGame === 'tetris') setArcadeMeta('LVL 1 • 0L');
    }

    // --- GAME 6: GALACTIC INVADERS STATE (SPACE INVADERS) ---
    const invadersState = {
        playerX: 292,
        playerCooldown: 0,
        playerInvuln: 0,
        bullets: [],
        enemyBullets: [],
        aliens: [],
        bunkers: [],
        ufo: null,
        ufoTimer: 360,
        dir: 1,
        marchTimer: 0,
        animPhase: 0,
        wave: 1,
        shake: 0,
        particles: []
    };

    function buildInvadersWave(waveNum) {
        invadersState.aliens = [];
        invadersState.bullets = [];
        invadersState.enemyBullets = [];
        invadersState.dir = 1;
        invadersState.marchTimer = 0;
        invadersState.wave = waveNum;
        const rows = 5, cols = 10;
        for (let r = 0; r < rows; r++) {
            const type = r === 0 ? 'squid' : (r <= 2 ? 'crab' : 'octo');
            const color = r === 0 ? '#f43f5e' : (r <= 2 ? '#a855f7' : '#14b8a6');
            const pts = r === 0 ? 40 : (r <= 2 ? 20 : 10);
            for (let c = 0; c < cols; c++) {
                invadersState.aliens.push({
                    x: 78 + c * 46,
                    y: 46 + r * 30,
                    w: 26,
                    h: 18,
                    type,
                    color,
                    pts,
                    alive: true
                });
            }
        }
        if (currentArcadeGame === 'invaders') setArcadeMeta(`WAVE ${waveNum}`);
    }

    function buildInvadersBunkers() {
        invadersState.bunkers = [];
        const bunkerXs = [92, 224, 356, 488];
        bunkerXs.forEach(bx => {
            for (let r = 0; r < 4; r++) {
                for (let c = 0; c < 6; c++) {
                    if (r === 3 && (c === 2 || c === 3)) continue;
                    invadersState.bunkers.push({ x: bx + c * 8, y: 274 + r * 7, w: 7, h: 6, hp: 2 });
                }
            }
        });
    }

    function initInvadersGame() {
        invadersState.playerX = 294;
        invadersState.playerCooldown = 0;
        invadersState.playerInvuln = 40;
        invadersState.ufo = null;
        invadersState.ufoTimer = 340;
        invadersState.shake = 0;
        invadersState.particles = [];
        buildInvadersBunkers();
        buildInvadersWave(1);
    }

    // --- GAME 7: CYBER BREAKOUT STATE (ARKANOID / BRICK BREAKER) ---
    const breakoutState = {
        paddleX: 260,
        paddleW: 100,
        wideTimer: 0,
        balls: [],
        bricks: [],
        powerups: [],
        particles: [],
        stage: 1,
        launched: false
    };

    function buildBreakoutStage(stageNum) {
        breakoutState.stage = stageNum;
        breakoutState.bricks = [];
        breakoutState.powerups = [];
        const rows = 6, cols = 10;
        const colors = ['#f43f5e', '#f97316', '#fbbf24', '#14b8a6', '#06b6d4', '#a855f7'];
        const padX = 22, brickW = 54, brickH = 16, gap = 4;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const armored = r < (stageNum > 1 ? 2 : 1);
                breakoutState.bricks.push({
                    x: padX + c * (brickW + gap),
                    y: 38 + r * (brickH + gap),
                    w: brickW,
                    h: brickH,
                    hp: armored ? 2 : 1,
                    maxHp: armored ? 2 : 1,
                    color: colors[r % colors.length],
                    pts: armored ? 100 : 50
                });
            }
        }
        breakoutState.paddleW = 100;
        breakoutState.wideTimer = 0;
        breakoutState.launched = false;
        breakoutState.balls = [{
            x: breakoutState.paddleX + breakoutState.paddleW / 2,
            y: 318,
            vx: 3.6 + Math.min(2, stageNum * 0.35),
            vy: -(4.0 + Math.min(2, stageNum * 0.35)),
            trail: []
        }];
        if (currentArcadeGame === 'breakout') setArcadeMeta(`STAGE ${stageNum}`);
    }

    function initBreakoutGame() {
        breakoutState.paddleX = 260;
        breakoutState.particles = [];
        buildBreakoutStage(1);
    }

    // --- GAME 8: PAC-GRID STATE (NEON MAZE CHOMPER) ---
    const PAC_MAZE_TEMPLATE = [
        '#####################',
        '#o........#........o#',
        '#.##.###..#..###.##.#',
        '#...................#',
        '#.##.#.#######.#.##.#',
        '#....#....#....#....#',
        '####.###  #  ###.####',
        '   #.#   GGG   #.#   ',
        '####.# ##   ## #.####',
        '........  G  ........',
        '####.# ####### #.####',
        '#....#....#....#....#',
        '#.##.###..#..###.##.#',
        '#o........P........o#',
        '#####################'
    ];
    const pacState = {
        cell: 22,
        offsetX: 79,
        offsetY: 15,
        grid: [],
        pelletsLeft: 0,
        player: { x: 10, y: 13, dir: { x: -1, y: 0 }, nextDir: { x: -1, y: 0 }, mouth: 0 },
        ghosts: [],
        frightTimer: 0,
        comboCount: 0,
        level: 1,
        tick: 0,
        popups: []
    };

    function initPacGridLevel(levelNum) {
        pacState.level = levelNum;
        pacState.grid = [];
        pacState.pelletsLeft = 0;
        pacState.frightTimer = 0;
        pacState.comboCount = 0;
        pacState.popups = [];
        pacState.tick = 0;
        const ghostColors = ['#f43f5e', '#ec4899', '#06b6d4', '#f97316'];
        pacState.ghosts = [];
        let gIdx = 0;

        for (let r = 0; r < PAC_MAZE_TEMPLATE.length; r++) {
            const row = [];
            for (let c = 0; c < PAC_MAZE_TEMPLATE[r].length; c++) {
                const ch = PAC_MAZE_TEMPLATE[r][c];
                if (ch === '#') row.push(1);
                else if (ch === '.') { row.push(2); pacState.pelletsLeft++; }
                else if (ch === 'o') { row.push(3); pacState.pelletsLeft++; }
                else if (ch === 'P') {
                    row.push(0);
                    pacState.player = { x: c, y: r, dir: { x: -1, y: 0 }, nextDir: { x: -1, y: 0 }, mouth: 0 };
                } else if (ch === 'G') {
                    row.push(0);
                    pacState.ghosts.push({
                        x: c, y: r, homeX: c, homeY: r,
                        dir: { x: gIdx % 2 === 0 ? 1 : -1, y: 0 },
                        color: ghostColors[gIdx % ghostColors.length]
                    });
                    gIdx++;
                } else {
                    row.push(0);
                }
            }
            pacState.grid.push(row);
        }
        if (currentArcadeGame === 'pacgrid') setArcadeMeta(`LVL ${levelNum}`);
    }

    function initPacGridGame() {
        initPacGridLevel(1);
    }

    function resetActiveArcadeGame() {
        clearArcadeTimers();
        clearArcadeKeys();
        arcadeStatus = 'playing';
        arcadeScore = 0;
        arcadeLives = (currentArcadeGame === 'snake' || currentArcadeGame === 'tetris') ? 1 : 3;
        hideArcadeOverlay();
        if (arcadePauseBtn) arcadePauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i> PAUSE';
        initAsteroidsGame();
        initPongGame();
        initContraGame();
        initSnakeGame();
        initTetrisGame();
        initInvadersGame();
        initBreakoutGame();
        initPacGridGame();
        updateArcadeHud();
        ensureArcadeLoop();
    }

    function switchArcadeGame(gameId) {
        if (!ARCADE_GAMES_ORDER.includes(gameId)) return;
        currentArcadeGame = gameId;
        document.querySelectorAll('#arcadeGameTabs .arcade-tab').forEach(t => {
            const isTarget = t.dataset.game === gameId;
            t.classList.toggle('active', isTarget);
            t.setAttribute('aria-selected', String(isTarget));
        });
        if (arcadeHintEl) arcadeHintEl.textContent = ARCADE_HINTS[gameId] || '';
        resetActiveArcadeGame();
    }

    // Delegated tab switcher (works cleanly even during Game Over / Victory / Pause)
    document.getElementById('arcadeGameTabs')?.addEventListener('click', (e) => {
        const tab = e.target.closest('.arcade-tab');
        if (!tab) return;
        playArcadeSfx('theme', 120);
        switchArcadeGame(tab.dataset.game);
    });

    arcadePauseBtn?.addEventListener('click', () => {
        playArcadeSfx('click', 80);
        toggleArcadePause();
    });

    arcadeRestartBtn?.addEventListener('click', () => {
        playArcadeSfx('theme', 120);
        resetActiveArcadeGame();
    });

    arcadeOverlayRestartBtn?.addEventListener('click', () => {
        playArcadeSfx('click', 80);
        if (arcadeStatus === 'paused') toggleArcadePause(false);
        else resetActiveArcadeGame();
    });

    arcadeOverlayNextBtn?.addEventListener('click', () => {
        playArcadeSfx('theme', 120);
        const idx = ARCADE_GAMES_ORDER.indexOf(currentArcadeGame);
        const nextGame = ARCADE_GAMES_ORDER[(idx + 1) % ARCADE_GAMES_ORDER.length];
        switchArcadeGame(nextGame);
    });

    arcadeCrtBtn?.addEventListener('click', () => {
        playArcadeSfx('click', 80);
        const on = arcadeStageWrap?.classList.toggle('crt-on');
        arcadeCrtBtn.classList.toggle('active', !!on);
    });

    window.addEventListener('blur', clearArcadeKeys);

    window.addEventListener('keydown', (e) => {
        if (!winGamesEl || !winGamesEl.classList.contains('open')) return;
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

        const k = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
            e.preventDefault();
        }

        // Instant Restart on R (or Enter when Game Over / Victory)
        if (k === 'r' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            playArcadeSfx('theme', 120);
            resetActiveArcadeGame();
            return;
        }
        if (k === 'enter' && (arcadeStatus === 'gameover' || arcadeStatus === 'victory')) {
            e.preventDefault();
            playArcadeSfx('theme', 120);
            resetActiveArcadeGame();
            return;
        }
        if (k === 'p' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            playArcadeSfx('click', 80);
            toggleArcadePause();
            return;
        }

        if (arcadeStatus !== 'playing') return;
        arcadeKeys[k] = true;

        // Snake immediate direction queue (prevents 180-degree self-reversal)
        if (currentArcadeGame === 'snake') {
            if ((k === 'arrowup' || k === 'w') && snakeState.dir.y === 0) snakeState.nextDir = { x: 0, y: -1 };
            else if ((k === 'arrowdown' || k === 's') && snakeState.dir.y === 0) snakeState.nextDir = { x: 0, y: 1 };
            else if ((k === 'arrowleft' || k === 'a') && snakeState.dir.x === 0) snakeState.nextDir = { x: -1, y: 0 };
            else if ((k === 'arrowright' || k === 'd') && snakeState.dir.x === 0) snakeState.nextDir = { x: 1, y: 0 };
        }

        // Neon Tetris immediate move, rotate, soft/hard drop
        if (currentArcadeGame === 'tetris' && tetrisState.piece) {
            const p = tetrisState.piece;
            if ((k === 'arrowleft' || k === 'a') && !tetrisCollides(p.cells, p.x - 1, p.y)) {
                p.x--;
                playTone(460, 'sine', 0.02, 0.015);
            } else if ((k === 'arrowright' || k === 'd') && !tetrisCollides(p.cells, p.x + 1, p.y)) {
                p.x++;
                playTone(460, 'sine', 0.02, 0.015);
            } else if (k === 'arrowup' || k === 'w' || k === 'x') {
                rotateTetrisPiece();
            } else if (k === 'arrowdown' || k === 's') {
                if (!tetrisCollides(p.cells, p.x, p.y + 1)) {
                    p.y++;
                    arcadeScore += 1;
                    tetrisState.dropTimer = 0;
                    updateArcadeHud();
                }
            } else if (k === ' ') {
                hardDropTetris();
            }
        }

        // Cyber Breakout ball launch
        if (currentArcadeGame === 'breakout' && k === ' ' && !breakoutState.launched) {
            breakoutState.launched = true;
            playTone(680, 'triangle', 0.05, 0.025, 980);
        }

        // Pac-Grid buffered turn queuing
        if (currentArcadeGame === 'pacgrid') {
            if (k === 'arrowup' || k === 'w') pacState.player.nextDir = { x: 0, y: -1 };
            else if (k === 'arrowdown' || k === 's') pacState.player.nextDir = { x: 0, y: 1 };
            else if (k === 'arrowleft' || k === 'a') pacState.player.nextDir = { x: -1, y: 0 };
            else if (k === 'arrowright' || k === 'd') pacState.player.nextDir = { x: 1, y: 0 };
        }

        if (k === 'shift' && currentArcadeGame === 'asteroids') {
            const w = arcadeCanvas ? arcadeCanvas.width : 620;
            const h = arcadeCanvas ? arcadeCanvas.height : 360;
            astState.rings.push({ x: astState.ship.x, y: astState.ship.y, r: 6, life: 18 });
            astState.ship.x = 60 + Math.random() * (w - 120);
            astState.ship.y = 40 + Math.random() * (h - 80);
            astState.ship.vx = 0;
            astState.ship.vy = 0;
            astState.rings.push({ x: astState.ship.x, y: astState.ship.y, r: 6, life: 18 });
            playTone(620, 'sine', 0.09, 0.03, 1240);
        }
    });

    // Mouse paddle control & click-to-launch for Cyber Breakout
    arcadeCanvas?.addEventListener('mousemove', (e) => {
        if (currentArcadeGame !== 'breakout' || arcadeStatus !== 'playing') return;
        const rect = arcadeCanvas.getBoundingClientRect();
        if (!rect.width) return;
        const scaleX = arcadeCanvas.width / rect.width;
        const mx = (e.clientX - rect.left) * scaleX;
        breakoutState.paddleX = Math.max(8, Math.min(arcadeCanvas.width - breakoutState.paddleW - 8, mx - breakoutState.paddleW / 2));
    });
    arcadeCanvas?.addEventListener('click', () => {
        if (currentArcadeGame === 'breakout' && arcadeStatus === 'playing' && !breakoutState.launched) {
            breakoutState.launched = true;
            playTone(680, 'triangle', 0.05, 0.025, 980);
        }
    });

    window.addEventListener('keyup', (e) => {
        arcadeKeys[e.key.toLowerCase()] = false;
    });

    function stepArcadeLoop() {
        arcadeRafId = null;
        if (!winGamesEl || !winGamesEl.classList.contains('open')) {
            clearArcadeKeys();
            return;
        }
        try {
            if (arcadeCanvas && arcadeStatus === 'playing') {
                renderAndStepArcadeFrame();
            }
        } catch (err) {
            console.error('[Arcade] Frame error recovered:', err);
        }
        if (winGamesEl && winGamesEl.classList.contains('open')) {
            arcadeRafId = requestAnimationFrame(stepArcadeLoop);
        }
    }

    function ensureArcadeLoop() {
        if (arcadeRafId === null && winGamesEl && winGamesEl.classList.contains('open')) {
            arcadeRafId = requestAnimationFrame(stepArcadeLoop);
        }
    }

    // Watch #winGames open/close so reopening cleanly restarts loop & closing cleans up
    if (winGamesEl && typeof MutationObserver !== 'undefined') {
        const gamesMo = new MutationObserver(() => {
            if (winGamesEl.classList.contains('open')) {
                ensureArcadeLoop();
            } else {
                clearArcadeKeys();
                clearArcadeTimers();
                if (arcadeRafId !== null) {
                    cancelAnimationFrame(arcadeRafId);
                    arcadeRafId = null;
                }
            }
        });
        gamesMo.observe(winGamesEl, { attributes: true, attributeFilter: ['class'] });
    }

    function renderAndStepArcadeFrame() {
        const aCtx = arcadeCanvas.getContext('2d');
        const W = arcadeCanvas.width;
        const H = arcadeCanvas.height;
        const rgb = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim() || '20, 184, 166';

        aCtx.save();
        aCtx.fillStyle = '#04070e';
        aCtx.fillRect(0, 0, W, H);

        // Subtle tactical grid
        aCtx.strokeStyle = `rgba(${rgb}, 0.055)`;
        aCtx.lineWidth = 1;
        for (let gx = 0; gx < W; gx += 40) {
            aCtx.beginPath(); aCtx.moveTo(gx, 0); aCtx.lineTo(gx, H); aCtx.stroke();
        }
        for (let gy = 0; gy < H; gy += 40) {
            aCtx.beginPath(); aCtx.moveTo(0, gy); aCtx.lineTo(W, gy); aCtx.stroke();
        }

        if (currentArcadeGame === 'asteroids') {
            if (astState.shake > 0) {
                astState.shake--;
                aCtx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
            }
            const sh = astState.ship;
            if (arcadeKeys['arrowleft'] || arcadeKeys['a']) sh.angle -= 0.075;
            if (arcadeKeys['arrowright'] || arcadeKeys['d']) sh.angle += 0.075;
            if (arcadeKeys['arrowup'] || arcadeKeys['w']) {
                sh.vx += Math.cos(sh.angle) * 0.15;
                sh.vy += Math.sin(sh.angle) * 0.15;
                astState.particles.push({
                    x: sh.x - Math.cos(sh.angle) * 11,
                    y: sh.y - Math.sin(sh.angle) * 11,
                    vx: -Math.cos(sh.angle) * 2.2 + (Math.random() - 0.5),
                    vy: -Math.sin(sh.angle) * 2.2 + (Math.random() - 0.5),
                    life: 14, maxLife: 14, color: '#f97316'
                });
            }
            sh.vx *= 0.988;
            sh.vy *= 0.988;
            sh.x = (sh.x + sh.vx + W) % W;
            sh.y = (sh.y + sh.vy + H) % H;
            if (sh.invuln > 0) sh.invuln--;

            if (astState.shootCooldown > 0) astState.shootCooldown--;
            if ((arcadeKeys[' '] || arcadeKeys['f']) && astState.shootCooldown === 0) {
                astState.bullets.push({
                    x: sh.x + Math.cos(sh.angle) * 13,
                    y: sh.y + Math.sin(sh.angle) * 13,
                    vx: Math.cos(sh.angle) * 8.0,
                    vy: Math.sin(sh.angle) * 8.0,
                    life: 52
                });
                astState.shootCooldown = 10;
                playTone(1100, 'square', 0.045, 0.02, 320);
            }

            // Bullets
            aCtx.shadowBlur = 8;
            aCtx.shadowColor = `rgb(${rgb})`;
            aCtx.fillStyle = '#f8fafc';
            for (let i = astState.bullets.length - 1; i >= 0; i--) {
                const b = astState.bullets[i];
                b.x = (b.x + b.vx + W) % W;
                b.y = (b.y + b.vy + H) % H;
                b.life--;
                aCtx.beginPath();
                aCtx.arc(b.x, b.y, 2.4, 0, Math.PI * 2);
                aCtx.fill();
                if (b.life <= 0) astState.bullets.splice(i, 1);
            }
            aCtx.shadowBlur = 0;

            // Hyperspace rings
            for (let i = astState.rings.length - 1; i >= 0; i--) {
                const rg = astState.rings[i];
                rg.r += 2.2;
                rg.life--;
                aCtx.strokeStyle = `rgba(56, 189, 248, ${rg.life / 18})`;
                aCtx.lineWidth = 2;
                aCtx.beginPath();
                aCtx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
                aCtx.stroke();
                if (rg.life <= 0) astState.rings.splice(i, 1);
            }

            // Rocks
            aCtx.strokeStyle = `rgba(${rgb}, 0.92)`;
            aCtx.lineWidth = 1.75;
            aCtx.shadowBlur = 6;
            aCtx.shadowColor = `rgba(${rgb}, 0.45)`;
            let shipDied = false;
            for (let i = astState.rocks.length - 1; i >= 0; i--) {
                const rk = astState.rocks[i];
                rk.x = (rk.x + rk.vx + W) % W;
                rk.y = (rk.y + rk.vy + H) % H;

                aCtx.beginPath();
                rk.pts.forEach((pt, idx) => {
                    if (idx === 0) aCtx.moveTo(rk.x + pt.x, rk.y + pt.y);
                    else aCtx.lineTo(rk.x + pt.x, rk.y + pt.y);
                });
                aCtx.closePath();
                aCtx.stroke();

                if (!shipDied && sh.invuln === 0 && Math.hypot(sh.x - rk.x, sh.y - rk.y) < rk.r + 9) {
                    arcadeLives--;
                    astState.shake = 10;
                    spawnAstBurst(sh.x, sh.y, '#fb7185', 18);
                    sh.x = W / 2; sh.y = H / 2; sh.vx = 0; sh.vy = 0; sh.invuln = 95;
                    playTone(180, 'sawtooth', 0.22, 0.04, 45);
                    updateArcadeHud();
                    if (arcadeLives <= 0) {
                        shipDied = true;
                        aCtx.restore();
                        triggerArcadeEnd('gameover', 'HULL BREACHED');
                        return;
                    }
                }

                for (let j = astState.bullets.length - 1; j >= 0; j--) {
                    const b = astState.bullets[j];
                    if (Math.hypot(b.x - rk.x, b.y - rk.y) < rk.r) {
                        astState.bullets.splice(j, 1);
                        astState.rocks.splice(i, 1);
                        arcadeScore += rk.r > 20 ? 50 : 100;
                        astState.shake = 4;
                        updateArcadeHud();
                        playTone(260, 'sawtooth', 0.1, 0.03, 70);
                        spawnAstBurst(rk.x, rk.y, rk.r > 20 ? '#14b8a6' : '#fbbf24', 10);
                        if (rk.r > 13) {
                            spawnAsteroidRock(rk.x, rk.y, rk.r * 0.58);
                            spawnAsteroidRock(rk.x, rk.y, rk.r * 0.58);
                        }
                        break;
                    }
                }
            }
            aCtx.shadowBlur = 0;

            if (astState.rocks.length === 0) {
                astState.wave++;
                setArcadeMeta(`WAVE ${astState.wave}`);
                playArcadeSfx('notification', 300);
                const count = Math.min(9, 4 + astState.wave);
                for (let i = 0; i < count; i++) {
                    const rx = Math.random() < 0.5 ? Math.random() * 110 : (W - 110) + Math.random() * 100;
                    spawnAsteroidRock(rx, Math.random() * H, 28);
                }
            }

            // Particles
            for (let i = astState.particles.length - 1; i >= 0; i--) {
                const p = astState.particles[i];
                p.x += p.vx; p.y += p.vy; p.life--;
                aCtx.globalAlpha = Math.max(0, p.life / p.maxLife);
                aCtx.fillStyle = p.color;
                aCtx.fillRect(p.x, p.y, 2.5, 2.5);
                if (p.life <= 0) astState.particles.splice(i, 1);
            }
            aCtx.globalAlpha = 1;

            // Ship
            if (sh.invuln % 6 < 4) {
                aCtx.save();
                aCtx.translate(sh.x, sh.y);
                aCtx.rotate(sh.angle);
                aCtx.shadowBlur = 10;
                aCtx.shadowColor = '#38bdf8';
                aCtx.strokeStyle = '#ffffff';
                aCtx.lineWidth = 2;
                aCtx.beginPath();
                aCtx.moveTo(14, 0);
                aCtx.lineTo(-10, -8);
                aCtx.lineTo(-6, 0);
                aCtx.lineTo(-10, 8);
                aCtx.closePath();
                aCtx.stroke();
                aCtx.restore();
            }
        } else if (currentArcadeGame === 'pong') {
            if (arcadeKeys['arrowup'] || arcadeKeys['w']) pongState.pY = Math.max(8, pongState.pY - 5.6);
            if (arcadeKeys['arrowdown'] || arcadeKeys['s']) pongState.pY = Math.min(H - pongState.paddleH - 8, pongState.pY + 5.6);

            const b = pongState.ball;
            pongState.trail.push({ x: b.x, y: b.y });
            if (pongState.trail.length > 10) pongState.trail.shift();

            b.x += b.vx;
            b.y += b.vy;
            if (b.y < 8 || b.y > H - 8) {
                b.vy *= -1;
                b.y = Math.max(8, Math.min(H - 8, b.y));
                playTone(540, 'sine', 0.03, 0.02);
            }

            const aiCenter = pongState.aiY + pongState.paddleH / 2;
            if (aiCenter < b.y - 6) pongState.aiY = Math.min(H - pongState.paddleH - 8, pongState.aiY + 4.1);
            if (aiCenter > b.y + 6) pongState.aiY = Math.max(8, pongState.aiY - 4.1);

            const spawnPongSparks = (sx, sy, color) => {
                for (let k = 0; k < 8; k++) {
                    pongState.sparks.push({ x: sx, y: sy, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 16, color });
                }
            };

            if (b.x < 30 && b.x > 14 && b.y >= pongState.pY - 4 && b.y <= pongState.pY + pongState.paddleH + 4 && b.vx < 0) {
                b.vx = Math.min(10, Math.abs(b.vx) * 1.05);
                const offset = (b.y - (pongState.pY + pongState.paddleH / 2)) / (pongState.paddleH / 2);
                b.vy = offset * 5.4;
                arcadeScore += 15;
                spawnPongSparks(28, b.y, '#14b8a6');
                updateArcadeHud();
                playTone(780, 'square', 0.04, 0.025);
            }

            if (b.x > W - 30 && b.x < W - 14 && b.y >= pongState.aiY - 4 && b.y <= pongState.aiY + pongState.paddleH + 4 && b.vx > 0) {
                b.vx = -Math.min(10, Math.abs(b.vx) * 1.04);
                const offset = (b.y - (pongState.aiY + pongState.paddleH / 2)) / (pongState.paddleH / 2);
                b.vy = offset * 5.2;
                spawnPongSparks(W - 28, b.y, '#a855f7');
                playTone(620, 'triangle', 0.04, 0.025);
            }

            if (b.x < 0) {
                pongState.aiScore++;
                arcadeLives = Math.max(0, pongState.winScore - pongState.aiScore);
                pongState.trail = [];
                b.x = W / 2; b.y = H / 2; b.vx = 4.6; b.vy = (Math.random() - 0.5) * 4;
                updateArcadeHud();
                if (pongState.aiScore >= pongState.winScore) {
                    aCtx.restore();
                    triggerArcadeEnd('gameover', 'AI TAKES THE MATCH');
                    return;
                }
            } else if (b.x > W) {
                pongState.pScore++;
                arcadeScore += 100;
                pongState.trail = [];
                b.x = W / 2; b.y = H / 2; b.vx = -4.6; b.vy = (Math.random() - 0.5) * 4;
                playTone(880, 'sine', 0.09, 0.03, 1320);
                updateArcadeHud();
                if (pongState.pScore >= pongState.winScore) {
                    arcadeScore += 500;
                    updateArcadeHud();
                    aCtx.restore();
                    triggerArcadeEnd('victory', 'CYBER PONG CHAMPION');
                    return;
                }
            }

            // Center line & scores
            aCtx.strokeStyle = `rgba(${rgb}, 0.25)`;
            aCtx.setLineDash([7, 7]);
            aCtx.beginPath(); aCtx.moveTo(W / 2, 0); aCtx.lineTo(W / 2, H); aCtx.stroke();
            aCtx.setLineDash([]);

            aCtx.fillStyle = `rgba(${rgb}, 0.5)`;
            aCtx.font = 'bold 30px JetBrains Mono';
            aCtx.fillText(String(pongState.pScore), W / 2 - 52, 44);
            aCtx.fillStyle = 'rgba(168, 85, 247, 0.55)';
            aCtx.fillText(String(pongState.aiScore), W / 2 + 30, 44);

            // Paddles with neon glow
            aCtx.shadowBlur = 12;
            aCtx.shadowColor = `rgb(${rgb})`;
            aCtx.fillStyle = `rgb(${rgb})`;
            aCtx.fillRect(18, pongState.pY, 10, pongState.paddleH);
            aCtx.shadowColor = '#a855f7';
            aCtx.fillStyle = '#c084fc';
            aCtx.fillRect(W - 28, pongState.aiY, 10, pongState.paddleH);

            // Ball trail & ball
            pongState.trail.forEach((pt, idx) => {
                const alpha = (idx + 1) / (pongState.trail.length * 2.2);
                aCtx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
                aCtx.beginPath();
                aCtx.arc(pt.x, pt.y, 4 * ((idx + 1) / pongState.trail.length), 0, Math.PI * 2);
                aCtx.fill();
            });
            aCtx.shadowColor = '#ffffff';
            aCtx.fillStyle = '#ffffff';
            aCtx.beginPath();
            aCtx.arc(b.x, b.y, 6, 0, Math.PI * 2);
            aCtx.fill();
            aCtx.shadowBlur = 0;

            for (let i = pongState.sparks.length - 1; i >= 0; i--) {
                const sp = pongState.sparks[i];
                sp.x += sp.vx; sp.y += sp.vy; sp.life--;
                aCtx.globalAlpha = sp.life / 16;
                aCtx.fillStyle = sp.color;
                aCtx.fillRect(sp.x, sp.y, 2.5, 2.5);
                if (sp.life <= 0) pongState.sparks.splice(i, 1);
            }
            aCtx.globalAlpha = 1;
        } else if (currentArcadeGame === 'contra') {
            if (contraState.shake > 0) {
                contraState.shake--;
                aCtx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
            }
            const pl = contraState.player;
            pl.vx = 0;
            if (arcadeKeys['arrowleft'] || arcadeKeys['a']) { pl.vx = -3.6; pl.dir = -1; }
            if (arcadeKeys['arrowright'] || arcadeKeys['d']) { pl.vx = 3.6; pl.dir = 1; }
            if (pl.vx !== 0 && pl.grounded) pl.animFrame += 0.25;

            if ((arcadeKeys[' '] || arcadeKeys['z'] || arcadeKeys['k']) && pl.grounded) {
                pl.vy = -8.9;
                pl.grounded = false;
                playTone(420, 'triangle', 0.06, 0.02, 740);
            }

            pl.vy += 0.39;
            pl.x = Math.max(contraState.camX + 16, Math.min(1620, pl.x + pl.vx));
            pl.y += pl.vy;
            pl.grounded = false;

            contraState.platforms.forEach(pf => {
                if (pl.x + pl.w > pf.x && pl.x < pf.x + pf.w) {
                    if (pl.vy >= 0 && pl.y + pl.h >= pf.y && pl.y + pl.h - pl.vy <= pf.y + 12) {
                        pl.y = pf.y - pl.h;
                        pl.vy = 0;
                        pl.grounded = true;
                    }
                }
            });

            const damageContraPlayer = () => {
                arcadeLives--;
                contraState.shake = 12;
                spawnContraBurst(pl.x + 10, pl.y + 16, '#fb7185', 16, 1.1);
                pl.invuln = 85;
                pl.weapon = 'PULSE';
                setArcadeMeta('WPN: PULSE');
                playTone(160, 'sawtooth', 0.2, 0.04, 50);
                updateArcadeHud();
                if (arcadeLives <= 0) {
                    aCtx.restore();
                    triggerArcadeEnd('gameover', 'COMMANDO DOWN');
                    return true;
                }
                return false;
            };

            // Pit fall
            if (pl.y > H + 30) {
                pl.x = contraState.camX + 64;
                pl.y = 110;
                pl.vy = 0;
                if (damageContraPlayer()) return;
            }

            if (pl.x - contraState.camX > W * 0.44) {
                contraState.camX = Math.min(1040, pl.x - W * 0.44);
            }
            if (pl.invuln > 0) pl.invuln--;
            if (pl.muzzleFlash > 0) pl.muzzleFlash--;

            // Shooting (PULSE / SPREAD / LASER / RAPID)
            if (contraState.shootTimer > 0) contraState.shootTimer--;
            if ((arcadeKeys['f'] || arcadeKeys['x'] || arcadeKeys['j'] || arcadeKeys['enter']) && contraState.shootTimer === 0) {
                const aimUp = arcadeKeys['arrowup'] || arcadeKeys['w'];
                const baseAngle = aimUp ? (pl.vx !== 0 ? (pl.dir > 0 ? -Math.PI / 4 : -3 * Math.PI / 4) : -Math.PI / 2) : (pl.dir > 0 ? 0 : Math.PI);
                pl.muzzleFlash = 4;
                if (pl.weapon === 'SPREAD') {
                    [-0.24, -0.12, 0, 0.12, 0.24].forEach(off => {
                        contraState.bullets.push({
                            x: pl.x + pl.w / 2, y: pl.y + 12,
                            vx: Math.cos(baseAngle + off) * 8.6, vy: Math.sin(baseAngle + off) * 8.6,
                            r: 4, dmg: 1, pierce: false, color: '#fb7185'
                        });
                    });
                    contraState.shootTimer = 11;
                    playTone(880, 'sawtooth', 0.045, 0.025, 240);
                } else if (pl.weapon === 'LASER') {
                    contraState.bullets.push({
                        x: pl.x + pl.w / 2, y: pl.y + 12,
                        vx: Math.cos(baseAngle) * 12.5, vy: Math.sin(baseAngle) * 12.5,
                        r: 5, dmg: 2, pierce: true, color: '#22d3ee'
                    });
                    contraState.shootTimer = 11;
                    playTone(1320, 'sine', 0.06, 0.025, 440);
                } else if (pl.weapon === 'RAPID') {
                    contraState.bullets.push({
                        x: pl.x + pl.w / 2, y: pl.y + 10,
                        vx: Math.cos(baseAngle) * 10, vy: Math.sin(baseAngle) * 10,
                        r: 3.2, dmg: 1, pierce: false, color: '#f59e0b'
                    });
                    contraState.shootTimer = 4;
                    playTone(1050, 'square', 0.025, 0.02, 420);
                } else {
                    contraState.bullets.push({
                        x: pl.x + pl.w / 2, y: pl.y + 12,
                        vx: Math.cos(baseAngle) * 8.6, vy: Math.sin(baseAngle) * 8.6,
                        r: 3, dmg: 1, pierce: false, color: '#fbbf24'
                    });
                    contraState.shootTimer = 8;
                    playTone(950, 'sawtooth', 0.04, 0.022, 280);
                }
            }

            const cx = contraState.camX;

            // Parallax Cyberpunk Sky & Skyline
            const skyGrad = aCtx.createLinearGradient(0, 0, 0, H);
            skyGrad.addColorStop(0, '#070b18');
            skyGrad.addColorStop(0.65, '#0f172a');
            skyGrad.addColorStop(1, '#111827');
            aCtx.fillStyle = skyGrad;
            aCtx.fillRect(0, 0, W, H);

            // Distant stars (0.15x parallax)
            aCtx.fillStyle = 'rgba(226, 232, 240, 0.45)';
            contraState.stars.forEach(st => {
                const sx = ((st.x - cx * 0.15) % W + W) % W;
                aCtx.fillRect(sx, st.y, st.r, st.r);
            });

            // Distant neon megacity towers (0.32x parallax)
            contraState.buildings.forEach(bld => {
                const bx = bld.x - cx * 0.32;
                if (bx + bld.w < -20 || bx > W + 20) return;
                const by = H - bld.h - 40;
                aCtx.fillStyle = 'rgba(15, 23, 42, 0.86)';
                aCtx.fillRect(bx, by, bld.w, bld.h + 40);
                aCtx.fillStyle = bld.hue;
                aCtx.globalAlpha = 0.28;
                aCtx.fillRect(bx, by, bld.w, 2.5);
                for (let wy = by + 12; wy < H - 55; wy += 16) {
                    aCtx.fillRect(bx + 7, wy, bld.w - 14, 3);
                }
                aCtx.globalAlpha = 1;
            });

            // Platforms with glowing neon trim
            contraState.platforms.forEach(pf => {
                const px = pf.x - cx;
                if (px + pf.w < -20 || px > W + 20) return;
                aCtx.fillStyle = '#1e293b';
                aCtx.fillRect(px, pf.y, pf.w, pf.h);
                aCtx.fillStyle = '#0f172a';
                aCtx.fillRect(px, pf.y + 6, pf.w, pf.h - 6);
                aCtx.fillStyle = `rgb(${rgb})`;
                aCtx.fillRect(px, pf.y, pf.w, 3);
            });

            // Weapon Power-Ups ([S], [L], [R])
            contraState.powerups.forEach(pu => {
                if (pu.taken) return;
                pu.bob += 0.08;
                const py = pu.y + Math.sin(pu.bob) * 4;
                const px = pu.x - cx;
                aCtx.save();
                aCtx.shadowBlur = 12;
                aCtx.shadowColor = pu.color;
                aCtx.fillStyle = pu.color;
                aCtx.fillRect(px, py, 24, 18);
                aCtx.strokeStyle = '#ffffff';
                aCtx.lineWidth = 1.2;
                aCtx.strokeRect(px, py, 24, 18);
                aCtx.restore();
                aCtx.fillStyle = '#ffffff';
                aCtx.font = 'bold 12px JetBrains Mono';
                aCtx.fillText(pu.type, px + 8, py + 13);

                if (Math.hypot((pl.x + 10) - (pu.x + 12), (pl.y + 16) - (py + 9)) < 28) {
                    pu.taken = true;
                    pl.weapon = pu.label;
                    setArcadeMeta(`WPN: ${pu.label}`);
                    arcadeScore += 250;
                    spawnContraBurst(pu.x + 12, py + 9, pu.color, 14);
                    spawnContraPopup(pu.x, py - 6, `+250 ${pu.label}!`, pu.color);
                    updateArcadeHud();
                    playArcadeSfx('notification', 150);
                }
            });

            // Player Bullets
            for (let i = contraState.bullets.length - 1; i >= 0; i--) {
                const b = contraState.bullets[i];
                b.x += b.vx;
                b.y += b.vy;
                aCtx.save();
                aCtx.shadowBlur = 8;
                aCtx.shadowColor = b.color;
                aCtx.fillStyle = b.color;
                if (b.pierce) {
                    aCtx.fillRect(b.x - cx - 7, b.y - 2, 14, 4);
                } else {
                    aCtx.beginPath();
                    aCtx.arc(b.x - cx, b.y, b.r, 0, Math.PI * 2);
                    aCtx.fill();
                }
                aCtx.restore();

                contraState.powerups.forEach(pu => {
                    if (!pu.taken && Math.hypot(b.x - (pu.x + 12), b.y - (pu.y + 9)) < 20) {
                        pu.taken = true;
                        pl.weapon = pu.label;
                        setArcadeMeta(`WPN: ${pu.label}`);
                        arcadeScore += 250;
                        spawnContraBurst(pu.x + 12, pu.y + 9, pu.color, 14);
                        spawnContraPopup(pu.x, pu.y - 6, `+250 ${pu.label}!`, pu.color);
                        updateArcadeHud();
                        playArcadeSfx('notification', 150);
                    }
                });

                if (b.x - cx < -24 || b.x - cx > W + 24 || b.y < -10 || b.y > H + 10) {
                    contraState.bullets.splice(i, 1);
                }
            }

            // Enemies (Runners, Turrets, Drones)
            for (let i = contraState.enemies.length - 1; i >= 0; i--) {
                const en = contraState.enemies[i];
                if (en.hitFlash > 0) en.hitFlash--;
                if (en.type === 'runner' && Math.abs(en.x - pl.x) < 460) {
                    en.x += en.vx;
                } else if (en.type === 'drone' && Math.abs(en.x - pl.x) < 500) {
                    en.phase += 0.07;
                    en.x += en.vx;
                    en.y = en.baseY + Math.sin(en.phase) * 22;
                }
                en.cooldown--;
                if (en.cooldown <= 0 && Math.abs(en.x - pl.x) < 380) {
                    const ang = Math.atan2((pl.y + 12) - (en.y + 10), pl.x - en.x);
                    contraState.enemyBullets.push({ x: en.x + 8, y: en.y + 12, vx: Math.cos(ang) * 4.1, vy: Math.sin(ang) * 4.1 });
                    en.cooldown = en.type === 'turret' ? 68 : 82;
                }

                const ex = en.x - cx;
                if (ex > -40 && ex < W + 40) {
                    aCtx.fillStyle = en.hitFlash > 0 ? '#ffffff' : (en.type === 'turret' ? '#f59e0b' : (en.type === 'drone' ? '#a855f7' : '#f43f5e'));
                    if (en.type === 'drone') {
                        aCtx.beginPath();
                        aCtx.arc(ex + 10, en.y + 12, 11, 0, Math.PI * 2);
                        aCtx.fill();
                        aCtx.fillStyle = '#06b6d4';
                        aCtx.fillRect(ex + 5, en.y + 10, 10, 4);
                    } else if (en.type === 'turret') {
                        aCtx.fillRect(ex, en.y + 6, 22, 26);
                        aCtx.fillStyle = '#0f172a';
                        aCtx.fillRect(ex + 4, en.y + 11, 14, 7);
                        aCtx.fillStyle = '#ef4444';
                        aCtx.fillRect(ex - 6, en.y + 12, 10, 4);
                    } else {
                        aCtx.fillRect(ex + 2, en.y + 6, 16, 20);
                        aCtx.fillStyle = '#fde047';
                        aCtx.fillRect(ex + 4, en.y, 12, 7);
                        aCtx.fillStyle = '#cbd5e1';
                        aCtx.fillRect(ex + 4, en.y + 26, 5, 7);
                        aCtx.fillRect(ex + 11, en.y + 26, 5, 7);
                    }
                }

                // Player collision (returns immediately if dead — never mutates array mid-loop!)
                if (pl.invuln === 0 && Math.abs(pl.x - en.x) < 17 && Math.abs(pl.y - en.y) < 28) {
                    if (damageContraPlayer()) return;
                }

                // Bullet hit enemy
                for (let j = contraState.bullets.length - 1; j >= 0; j--) {
                    const b = contraState.bullets[j];
                    if (b.x > en.x - 4 && b.x < en.x + 24 && b.y > en.y - 4 && b.y < en.y + 34) {
                        if (!b.pierce) contraState.bullets.splice(j, 1);
                        en.hp -= b.dmg;
                        en.hitFlash = 5;
                        if (en.hp <= 0) {
                            contraState.enemies.splice(i, 1);
                            const pts = en.type === 'turret' ? 150 : 100;
                            arcadeScore += pts;
                            contraState.shake = 5;
                            spawnContraBurst(en.x + 10, en.y + 16, '#f97316', 14);
                            spawnContraPopup(en.x, en.y - 4, `+${pts}`, '#fbbf24');
                            updateArcadeHud();
                            playTone(220, 'sawtooth', 0.08, 0.03, 60);
                            break;
                        }
                    }
                }
            }

            // Boss Core at Sector End
            const boss = contraState.boss;
            if (boss.alive) {
                boss.timer++;
                if (boss.hitFlash > 0) boss.hitFlash--;
                const bossScreenX = boss.x - cx;
                const inRange = Math.abs(pl.x - boss.x) < 520;

                if (bossScreenX < W + 40) {
                    // Armored Bastion Wall
                    aCtx.fillStyle = '#1e293b';
                    aCtx.fillRect(bossScreenX, 76, 98, 228);
                    aCtx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
                    aCtx.lineWidth = 2;
                    aCtx.strokeRect(bossScreenX, 76, 98, 228);

                    // Telegraphed Charge-Up Core
                    const charging = (boss.timer % 72) > 52;
                    aCtx.save();
                    aCtx.shadowBlur = charging ? 22 : 12;
                    aCtx.shadowColor = charging ? '#fbbf24' : '#ef4444';
                    aCtx.fillStyle = boss.hitFlash > 0 ? '#ffffff' : (charging ? '#fbbf24' : '#ef4444');
                    aCtx.beginPath();
                    aCtx.arc(bossScreenX + 28, boss.y + 48, charging ? 27 : 23, 0, Math.PI * 2);
                    aCtx.fill();
                    aCtx.restore();

                    // Top-of-canvas Boss HP Bar when in range
                    if (inRange) {
                        const barW = 240;
                        const bx = (W - barW) / 2;
                        aCtx.fillStyle = 'rgba(7, 11, 20, 0.85)';
                        aCtx.fillRect(bx - 6, 12, barW + 12, 24);
                        aCtx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
                        aCtx.strokeRect(bx - 6, 12, barW + 12, 24);
                        aCtx.fillStyle = '#f43f5e';
                        aCtx.fillRect(bx, 22, barW * Math.max(0, boss.hp / boss.maxHp), 8);
                        aCtx.fillStyle = '#f8fafc';
                        aCtx.font = 'bold 9px JetBrains Mono';
                        aCtx.fillText('SECTOR DEFENSE CORE', bx, 20);
                    }
                }

                if (boss.timer % 72 === 0 && inRange) {
                    [-0.36, -0.18, 0, 0.18, 0.36].forEach(offset => {
                        contraState.enemyBullets.push({
                            x: boss.x + 8,
                            y: boss.y + 48,
                            vx: -4.4,
                            vy: offset * 4.5
                        });
                    });
                    playTone(300, 'sawtooth', 0.12, 0.03, 140);
                }

                for (let j = contraState.bullets.length - 1; j >= 0; j--) {
                    const b = contraState.bullets[j];
                    if (Math.hypot(b.x - (boss.x + 28), b.y - (boss.y + 48)) < 32) {
                        contraState.bullets.splice(j, 1);
                        boss.hp -= b.dmg;
                        boss.hitFlash = 4;
                        arcadeScore += 25;
                        spawnContraBurst(b.x, b.y, '#fbbf24', 5, 0.7);
                        updateArcadeHud();
                        if (boss.hp <= 0) {
                            boss.alive = false;
                            arcadeScore += 1500;
                            contraState.shake = 16;
                            spawnContraBurst(boss.x + 28, boss.y + 48, '#f97316', 36, 1.6);
                            updateArcadeHud();
                            aCtx.restore();
                            triggerArcadeEnd('victory', 'SECTOR CORE DESTROYED!');
                            return;
                        }
                    }
                }
            }

            // Enemy Bullets (safe reverse iteration — returns immediately on death)
            aCtx.shadowBlur = 6;
            aCtx.shadowColor = '#fb7185';
            aCtx.fillStyle = '#fff1f2';
            for (let i = contraState.enemyBullets.length - 1; i >= 0; i--) {
                const eb = contraState.enemyBullets[i];
                if (!eb) continue;
                eb.x += eb.vx;
                eb.y += eb.vy;
                aCtx.beginPath();
                aCtx.arc(eb.x - cx, eb.y, 3.6, 0, Math.PI * 2);
                aCtx.fill();

                if (pl.invuln === 0 && eb.x > pl.x && eb.x < pl.x + pl.w && eb.y > pl.y && eb.y < pl.y + pl.h) {
                    contraState.enemyBullets.splice(i, 1);
                    if (damageContraPlayer()) return;
                    continue;
                }
                if (eb.x - cx < -24 || eb.x - cx > W + 24 || eb.y < -20 || eb.y > H + 20) {
                    contraState.enemyBullets.splice(i, 1);
                }
            }
            aCtx.shadowBlur = 0;

            // Particles & Score Popups
            for (let i = contraState.particles.length - 1; i >= 0; i--) {
                const p = contraState.particles[i];
                p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life--;
                aCtx.globalAlpha = Math.max(0, p.life / p.maxLife);
                aCtx.fillStyle = p.color;
                aCtx.fillRect(p.x - cx, p.y, p.size, p.size);
                if (p.life <= 0) contraState.particles.splice(i, 1);
            }
            aCtx.globalAlpha = 1;

            for (let i = contraState.popups.length - 1; i >= 0; i--) {
                const pop = contraState.popups[i];
                pop.y -= 0.7;
                pop.life--;
                aCtx.globalAlpha = Math.max(0, pop.life / 36);
                aCtx.fillStyle = pop.color;
                aCtx.font = 'bold 11px JetBrains Mono';
                aCtx.fillText(pop.text, pop.x - cx, pop.y);
                if (pop.life <= 0) contraState.popups.splice(i, 1);
            }
            aCtx.globalAlpha = 1;

            // Draw Animated Commando
            if (pl.invuln % 6 < 4) {
                const px = pl.x - cx;
                const legSwing = pl.grounded && pl.vx !== 0 ? Math.sin(pl.animFrame * 2) * 4 : 0;
                // Legs
                aCtx.fillStyle = '#0284c7';
                aCtx.fillRect(px + 3 + legSwing, pl.y + 23, 5, 11);
                aCtx.fillRect(px + 12 - legSwing, pl.y + 23, 5, 11);
                // Torso
                aCtx.fillStyle = '#38bdf8';
                aCtx.fillRect(px + 2, pl.y + 8, 16, 16);
                // Head & Red Headband
                aCtx.fillStyle = '#fde68a';
                aCtx.fillRect(px + 4, pl.y, 12, 9);
                aCtx.fillStyle = '#ef4444';
                aCtx.fillRect(px + 3, pl.y + 2, 14, 3);
                // Rifle + Muzzle Flash
                const gunX = pl.dir > 0 ? px + 11 : px - 10;
                aCtx.fillStyle = '#e2e8f0';
                aCtx.fillRect(gunX, pl.y + 13, 19, 4);
                if (pl.muzzleFlash > 0) {
                    aCtx.fillStyle = '#fef08a';
                    aCtx.beginPath();
                    aCtx.arc(pl.dir > 0 ? gunX + 20 : gunX - 2, pl.y + 15, 5, 0, Math.PI * 2);
                    aCtx.fill();
                }
            }
        } else if (currentArcadeGame === 'snake') {
            const g = snakeState.grid;
            const cols = Math.floor(W / g);
            const rows = Math.floor(H / g);
            snakeState.tickAcc++;
            if (snakeState.tickAcc >= snakeState.stepFrames) {
                snakeState.tickAcc = 0;
                snakeState.dir = { ...snakeState.nextDir };
                const head = { x: snakeState.body[0].x + snakeState.dir.x, y: snakeState.body[0].y + snakeState.dir.y };

                const hitWall = head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows;
                const hitSelf = snakeState.body.some(seg => seg.x === head.x && seg.y === head.y);
                if (hitWall || hitSelf) {
                    arcadeLives = 0;
                    updateArcadeHud();
                    aCtx.restore();
                    triggerArcadeEnd('gameover', hitWall ? 'PERIMETER BREACH' : 'SELF-COLLISION');
                    return;
                }

                snakeState.body.unshift(head);
                if (head.x === snakeState.food.x && head.y === snakeState.food.y) {
                    arcadeScore += 100;
                    snakeState.stepFrames = Math.max(4, 7 - Math.floor(snakeState.body.length / 8));
                    setArcadeMeta(`LEN ${snakeState.body.length}`);
                    playTone(760, 'sine', 0.06, 0.025, 1120);
                    for (let k = 0; k < 10; k++) {
                        snakeState.particles.push({ x: head.x * g + g / 2, y: head.y * g + g / 2, vx: (Math.random() - 0.5) * 4.5, vy: (Math.random() - 0.5) * 4.5, life: 18, color: '#2dd4bf' });
                    }
                    spawnSnakeFood();
                    if (!snakeState.bonus && snakeState.body.length % 5 === 0) {
                        snakeState.bonus = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows), ttl: 180 };
                    }
                    updateArcadeHud();
                } else if (snakeState.bonus && head.x === snakeState.bonus.x && head.y === snakeState.bonus.y) {
                    arcadeScore += 250;
                    playArcadeSfx('notification', 150);
                    snakeState.bonus = null;
                    setArcadeMeta(`LEN ${snakeState.body.length}`);
                    updateArcadeHud();
                } else {
                    snakeState.body.pop();
                }
            }

            if (snakeState.bonus) {
                snakeState.bonus.ttl--;
                if (snakeState.bonus.ttl <= 0) snakeState.bonus = null;
            }

            // Draw Food Orb
            const fx = snakeState.food.x * g + g / 2;
            const fy = snakeState.food.y * g + g / 2;
            aCtx.save();
            aCtx.shadowBlur = 14;
            aCtx.shadowColor = '#f43f5e';
            aCtx.fillStyle = '#fb7185';
            aCtx.beginPath();
            aCtx.arc(fx, fy, 6.5, 0, Math.PI * 2);
            aCtx.fill();
            aCtx.restore();

            if (snakeState.bonus) {
                const bx = snakeState.bonus.x * g + 4;
                const by = snakeState.bonus.y * g + 4;
                aCtx.save();
                aCtx.shadowBlur = 14;
                aCtx.shadowColor = '#f59e0b';
                aCtx.fillStyle = '#fbbf24';
                aCtx.fillRect(bx, by, g - 8, g - 8);
                aCtx.restore();
            }

            // Draw Neon Snake
            snakeState.body.forEach((seg, idx) => {
                const isHead = idx === 0;
                const t = idx / Math.max(1, snakeState.body.length);
                aCtx.fillStyle = isHead ? '#5eead4' : (t < 0.5 ? '#14b8a6' : '#8b5cf6');
                if (isHead) {
                    aCtx.shadowBlur = 12;
                    aCtx.shadowColor = '#14b8a6';
                }
                aCtx.fillRect(seg.x * g + 2, seg.y * g + 2, g - 4, g - 4);
                aCtx.shadowBlur = 0;
            });

            for (let i = snakeState.particles.length - 1; i >= 0; i--) {
                const p = snakeState.particles[i];
                p.x += p.vx; p.y += p.vy; p.life--;
                aCtx.globalAlpha = p.life / 18;
                aCtx.fillStyle = p.color;
                aCtx.fillRect(p.x, p.y, 2.5, 2.5);
                if (p.life <= 0) snakeState.particles.splice(i, 1);
            }
            aCtx.globalAlpha = 1;
        } else if (currentArcadeGame === 'tetris') {
            const cell = 17;
            const boardW = tetrisState.cols * cell;
            const boardH = tetrisState.rows * cell;
            const boardX = Math.floor((W - boardW) / 2);
            const boardY = Math.floor((H - boardH) / 2);

            // Gravity drop
            const dropInterval = Math.max(6, 44 - (tetrisState.level - 1) * 4);
            tetrisState.dropTimer++;
            if (tetrisState.dropTimer >= dropInterval) {
                tetrisState.dropTimer = 0;
                const p = tetrisState.piece;
                if (p) {
                    if (!tetrisCollides(p.cells, p.x, p.y + 1)) {
                        p.y++;
                    } else {
                        lockTetrisPiece();
                        if (arcadeStatus !== 'playing') {
                            aCtx.restore();
                            return;
                        }
                    }
                }
            }

            // Board frame & grid
            aCtx.fillStyle = 'rgba(6, 10, 22, 0.94)';
            aCtx.fillRect(boardX, boardY, boardW, boardH);
            aCtx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
            for (let c = 0; c <= tetrisState.cols; c++) {
                aCtx.beginPath(); aCtx.moveTo(boardX + c * cell, boardY); aCtx.lineTo(boardX + c * cell, boardY + boardH); aCtx.stroke();
            }
            for (let r = 0; r <= tetrisState.rows; r++) {
                aCtx.beginPath(); aCtx.moveTo(boardX, boardY + r * cell); aCtx.lineTo(boardX + boardW, boardY + r * cell); aCtx.stroke();
            }
            aCtx.strokeStyle = `rgba(${rgb}, 0.65)`;
            aCtx.lineWidth = 2;
            aCtx.strokeRect(boardX - 1, boardY - 1, boardW + 2, boardH + 2);
            aCtx.lineWidth = 1;

            const drawCell = (gx, gy, color, alpha = 1) => {
                if (gy < 0) return;
                const px = boardX + gx * cell;
                const py = boardY + gy * cell;
                aCtx.save();
                aCtx.globalAlpha = alpha;
                aCtx.fillStyle = color;
                aCtx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
                aCtx.fillStyle = 'rgba(255,255,255,0.28)';
                aCtx.fillRect(px + 2, py + 2, cell - 4, 3);
                aCtx.restore();
            };

            // Locked cells
            for (let r = 0; r < tetrisState.rows; r++) {
                for (let c = 0; c < tetrisState.cols; c++) {
                    if (tetrisState.board[r][c]) drawCell(c, r, tetrisState.board[r][c], 1);
                }
            }

            // Ghost piece & active piece
            const p = tetrisState.piece;
            if (p) {
                let ghostY = p.y;
                while (!tetrisCollides(p.cells, p.x, ghostY + 1)) ghostY++;
                p.cells.forEach(([cx, cy]) => drawCell(p.x + cx, ghostY + cy, p.color, 0.22));
                p.cells.forEach(([cx, cy]) => drawCell(p.x + cx, p.y + cy, p.color, 1));
            }

            // Line clear flash
            if (tetrisState.flashTimer > 0) {
                tetrisState.flashTimer--;
                aCtx.fillStyle = `rgba(255, 255, 255, ${tetrisState.flashTimer / 12})`;
                tetrisState.flashRows.forEach(r => aCtx.fillRect(boardX, boardY + r * cell, boardW, cell));
            }

            // Right HUD Panel: NEXT piece, LEVEL, LINES
            const panelX = boardX + boardW + 18;
            aCtx.fillStyle = 'rgba(11, 16, 30, 0.85)';
            aCtx.fillRect(panelX, 18, 162, 118);
            aCtx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
            aCtx.strokeRect(panelX, 18, 162, 118);
            aCtx.fillStyle = '#94a3b8';
            aCtx.font = 'bold 10px JetBrains Mono';
            aCtx.fillText('NEXT PIECE', panelX + 12, 36);
            const nextDef = TETRIS_SHAPES[tetrisState.nextType];
            if (nextDef) {
                const previewCell = 18;
                const ox = panelX + 81 - (nextDef.size * previewCell) / 2;
                const oy = 82 - (nextDef.size * previewCell) / 2;
                nextDef.cells.forEach(([cx, cy]) => {
                    aCtx.fillStyle = nextDef.color;
                    aCtx.fillRect(ox + cx * previewCell + 1, oy + cy * previewCell + 1, previewCell - 2, previewCell - 2);
                });
            }

            aCtx.fillStyle = 'rgba(11, 16, 30, 0.85)';
            aCtx.fillRect(panelX, 150, 162, 92);
            aCtx.strokeStyle = 'rgba(20, 184, 166, 0.4)';
            aCtx.strokeRect(panelX, 150, 162, 92);
            aCtx.fillStyle = '#94a3b8';
            aCtx.fillText('LEVEL', panelX + 14, 174);
            aCtx.fillStyle = '#2dd4bf';
            aCtx.font = 'bold 18px JetBrains Mono';
            aCtx.fillText(String(tetrisState.level), panelX + 14, 196);
            aCtx.fillStyle = '#94a3b8';
            aCtx.font = 'bold 10px JetBrains Mono';
            aCtx.fillText('LINES CLEARED', panelX + 14, 218);
            aCtx.fillStyle = '#f8fafc';
            aCtx.font = 'bold 16px JetBrains Mono';
            aCtx.fillText(String(tetrisState.lines), panelX + 14, 236);

            // Left HUD Panel: Quick Controls + Combo Banner
            const leftX = 24;
            aCtx.fillStyle = 'rgba(11, 16, 30, 0.72)';
            aCtx.fillRect(leftX, 18, 176, 130);
            aCtx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
            aCtx.strokeRect(leftX, 18, 176, 130);
            aCtx.fillStyle = '#2dd4bf';
            aCtx.font = 'bold 10px JetBrains Mono';
            aCtx.fillText('NEON TETRIS // 7-BAG', leftX + 12, 38);
            aCtx.fillStyle = '#94a3b8';
            aCtx.font = '10px JetBrains Mono';
            aCtx.fillText('← / →   MOVE', leftX + 12, 62);
            aCtx.fillText('↑ / X   ROTATE', leftX + 12, 82);
            aCtx.fillText('↓       SOFT DROP', leftX + 12, 102);
            aCtx.fillText('SPACE   HARD DROP', leftX + 12, 122);

            if (tetrisState.bannerTimer > 0) {
                tetrisState.bannerTimer--;
                aCtx.save();
                aCtx.shadowBlur = 12;
                aCtx.shadowColor = '#f97316';
                aCtx.fillStyle = '#fbbf24';
                aCtx.font = 'bold 14px JetBrains Mono';
                aCtx.fillText(tetrisState.bannerText, leftX + 12, 190);
                aCtx.restore();
            }

            for (let i = tetrisState.particles.length - 1; i >= 0; i--) {
                const pt = tetrisState.particles[i];
                pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.1; pt.life--;
                aCtx.globalAlpha = Math.max(0, pt.life / 24);
                aCtx.fillStyle = pt.color;
                aCtx.fillRect(pt.x, pt.y, 3, 3);
                if (pt.life <= 0) tetrisState.particles.splice(i, 1);
            }
            aCtx.globalAlpha = 1;
        } else if (currentArcadeGame === 'invaders') {
            if (invadersState.shake > 0) {
                invadersState.shake--;
                aCtx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
            }
            if (arcadeKeys['arrowleft'] || arcadeKeys['a']) invadersState.playerX = Math.max(18, invadersState.playerX - 4.8);
            if (arcadeKeys['arrowright'] || arcadeKeys['d']) invadersState.playerX = Math.min(W - 50, invadersState.playerX + 4.8);
            if (invadersState.playerCooldown > 0) invadersState.playerCooldown--;
            if (invadersState.playerInvuln > 0) invadersState.playerInvuln--;

            if ((arcadeKeys[' '] || arcadeKeys['f']) && invadersState.playerCooldown === 0) {
                invadersState.bullets.push({ x: invadersState.playerX + 16, y: H - 36, vy: -8.2 });
                invadersState.playerCooldown = 14;
                playTone(1120, 'square', 0.04, 0.02, 420);
            }

            // UFO saucer
            invadersState.ufoTimer--;
            if (!invadersState.ufo && invadersState.ufoTimer <= 0) {
                const fromLeft = Math.random() < 0.5;
                invadersState.ufo = { x: fromLeft ? -36 : W + 4, y: 18, vx: fromLeft ? 2.4 : -2.4, w: 36, h: 14 };
                invadersState.ufoTimer = 460 + Math.floor(Math.random() * 240);
            }
            if (invadersState.ufo) {
                const u = invadersState.ufo;
                u.x += u.vx;
                aCtx.save();
                aCtx.shadowBlur = 12;
                aCtx.shadowColor = '#f43f5e';
                aCtx.fillStyle = '#fb7185';
                aCtx.fillRect(u.x + 8, u.y, 20, 6);
                aCtx.fillRect(u.x, u.y + 5, 36, 7);
                aCtx.restore();
                if (u.x < -50 || u.x > W + 50) invadersState.ufo = null;
            }

            // Alien formation march
            const aliveAliens = invadersState.aliens.filter(a => a.alive);
            if (aliveAliens.length === 0) {
                arcadeScore += 300;
                updateArcadeHud();
                playArcadeSfx('stationActivate', 250);
                buildInvadersWave(invadersState.wave + 1);
            } else {
                const stepDelay = Math.max(4, Math.floor((aliveAliens.length / 50) * 26) - (invadersState.wave - 1) * 2);
                invadersState.marchTimer++;
                if (invadersState.marchTimer >= stepDelay) {
                    invadersState.marchTimer = 0;
                    invadersState.animPhase = 1 - invadersState.animPhase;
                    let hitEdge = false;
                    aliveAliens.forEach(a => {
                        if ((invadersState.dir > 0 && a.x + a.w >= W - 18) || (invadersState.dir < 0 && a.x <= 18)) {
                            hitEdge = true;
                        }
                    });
                    if (hitEdge) {
                        invadersState.dir *= -1;
                        aliveAliens.forEach(a => { a.y += 14; });
                    } else {
                        aliveAliens.forEach(a => { a.x += invadersState.dir * 9; });
                    }
                    // Random alien fires
                    if (Math.random() < 0.34 + invadersState.wave * 0.04) {
                        const shooter = aliveAliens[Math.floor(Math.random() * aliveAliens.length)];
                        invadersState.enemyBullets.push({ x: shooter.x + shooter.w / 2, y: shooter.y + shooter.h, vy: 3.9 + invadersState.wave * 0.25 });
                    }
                }

                // Draw aliens & check breach
                for (let i = 0; i < aliveAliens.length; i++) {
                    const a = aliveAliens[i];
                    aCtx.fillStyle = a.color;
                    aCtx.fillRect(a.x + 4, a.y, a.w - 8, 6);
                    aCtx.fillRect(a.x, a.y + 5, a.w, 8);
                    aCtx.fillStyle = '#04070e';
                    aCtx.fillRect(a.x + 6, a.y + 7, 4, 3);
                    aCtx.fillRect(a.x + a.w - 10, a.y + 7, 4, 3);
                    aCtx.fillStyle = a.color;
                    const legOff = invadersState.animPhase ? 2 : 0;
                    aCtx.fillRect(a.x + 2 + legOff, a.y + 13, 4, 4);
                    aCtx.fillRect(a.x + a.w - 6 - legOff, a.y + 13, 4, 4);

                    if (a.y + a.h >= H - 46) {
                        arcadeLives = 0;
                        updateArcadeHud();
                        aCtx.restore();
                        triggerArcadeEnd('gameover', 'INVADERS BREACHED DEFENSE');
                        return;
                    }
                }
            }

            // Draw Bunkers
            invadersState.bunkers.forEach(bk => {
                aCtx.fillStyle = bk.hp > 1 ? '#14b8a6' : 'rgba(20, 184, 166, 0.45)';
                aCtx.fillRect(bk.x, bk.y, bk.w, bk.h);
            });

            // Player Bullets
            aCtx.fillStyle = '#5eead4';
            for (let i = invadersState.bullets.length - 1; i >= 0; i--) {
                const b = invadersState.bullets[i];
                b.y += b.vy;
                aCtx.fillRect(b.x - 1.5, b.y, 3, 10);

                let hit = false;
                if (invadersState.ufo && b.x > invadersState.ufo.x && b.x < invadersState.ufo.x + invadersState.ufo.w && b.y < invadersState.ufo.y + invadersState.ufo.h && b.y > invadersState.ufo.y) {
                    arcadeScore += 300;
                    invadersState.shake = 8;
                    for (let k = 0; k < 14; k++) invadersState.particles.push({ x: invadersState.ufo.x + 18, y: invadersState.ufo.y + 7, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 22, color: '#fb7185' });
                    invadersState.ufo = null;
                    updateArcadeHud();
                    playArcadeSfx('notification', 120);
                    hit = true;
                }
                if (!hit) {
                    for (let j = invadersState.bunkers.length - 1; j >= 0; j--) {
                        const bk = invadersState.bunkers[j];
                        if (b.x > bk.x && b.x < bk.x + bk.w && b.y < bk.y + bk.h && b.y + 10 > bk.y) {
                            bk.hp--;
                            if (bk.hp <= 0) invadersState.bunkers.splice(j, 1);
                            hit = true;
                            break;
                        }
                    }
                }
                if (!hit) {
                    for (let j = 0; j < invadersState.aliens.length; j++) {
                        const al = invadersState.aliens[j];
                        if (al.alive && b.x > al.x && b.x < al.x + al.w && b.y < al.y + al.h && b.y + 10 > al.y) {
                            al.alive = false;
                            arcadeScore += al.pts;
                            invadersState.shake = 3;
                            for (let k = 0; k < 8; k++) invadersState.particles.push({ x: al.x + 13, y: al.y + 9, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, life: 18, color: al.color });
                            updateArcadeHud();
                            playTone(260, 'sawtooth', 0.06, 0.025, 80);
                            hit = true;
                            break;
                        }
                    }
                }
                if (hit || b.y < -12) invadersState.bullets.splice(i, 1);
            }

            // Enemy Bullets
            aCtx.fillStyle = '#fbbf24';
            for (let i = invadersState.enemyBullets.length - 1; i >= 0; i--) {
                const eb = invadersState.enemyBullets[i];
                eb.y += eb.vy;
                aCtx.fillRect(eb.x - 1.5, eb.y, 3, 9);

                let hitBunker = false;
                for (let j = invadersState.bunkers.length - 1; j >= 0; j--) {
                    const bk = invadersState.bunkers[j];
                    if (eb.x > bk.x && eb.x < bk.x + bk.w && eb.y + 9 > bk.y && eb.y < bk.y + bk.h) {
                        bk.hp--;
                        if (bk.hp <= 0) invadersState.bunkers.splice(j, 1);
                        hitBunker = true;
                        break;
                    }
                }
                if (hitBunker) {
                    invadersState.enemyBullets.splice(i, 1);
                    continue;
                }
                if (invadersState.playerInvuln === 0 && eb.x > invadersState.playerX && eb.x < invadersState.playerX + 32 && eb.y + 9 > H - 30 && eb.y < H - 14) {
                    invadersState.enemyBullets.splice(i, 1);
                    arcadeLives--;
                    invadersState.playerInvuln = 75;
                    invadersState.shake = 12;
                    for (let k = 0; k < 14; k++) invadersState.particles.push({ x: invadersState.playerX + 16, y: H - 22, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 22, color: '#fb7185' });
                    playTone(170, 'sawtooth', 0.2, 0.04, 45);
                    updateArcadeHud();
                    if (arcadeLives <= 0) {
                        aCtx.restore();
                        triggerArcadeEnd('gameover', 'CANNON DESTROYED');
                        return;
                    }
                    continue;
                }
                if (eb.y > H + 10) invadersState.enemyBullets.splice(i, 1);
            }

            // Player Cannon
            if (invadersState.playerInvuln % 6 < 4) {
                aCtx.save();
                aCtx.shadowBlur = 10;
                aCtx.shadowColor = `rgb(${rgb})`;
                aCtx.fillStyle = `rgb(${rgb})`;
                aCtx.fillRect(invadersState.playerX, H - 24, 32, 10);
                aCtx.fillRect(invadersState.playerX + 12, H - 31, 8, 7);
                aCtx.restore();
            }

            for (let i = invadersState.particles.length - 1; i >= 0; i--) {
                const pt = invadersState.particles[i];
                pt.x += pt.vx; pt.y += pt.vy; pt.life--;
                aCtx.globalAlpha = Math.max(0, pt.life / 22);
                aCtx.fillStyle = pt.color;
                aCtx.fillRect(pt.x, pt.y, 2.5, 2.5);
                if (pt.life <= 0) invadersState.particles.splice(i, 1);
            }
            aCtx.globalAlpha = 1;
        } else if (currentArcadeGame === 'breakout') {
            if (arcadeKeys['arrowleft'] || arcadeKeys['a']) breakoutState.paddleX = Math.max(8, breakoutState.paddleX - 6.4);
            if (arcadeKeys['arrowright'] || arcadeKeys['d']) breakoutState.paddleX = Math.min(W - breakoutState.paddleW - 8, breakoutState.paddleX + 6.4);

            if (breakoutState.wideTimer > 0) {
                breakoutState.wideTimer--;
                if (breakoutState.wideTimer === 0) {
                    breakoutState.paddleW = 100;
                    breakoutState.paddleX = Math.min(breakoutState.paddleX, W - breakoutState.paddleW - 8);
                }
            }

            const paddleY = H - 28;
            // Draw Bricks
            breakoutState.bricks.forEach(br => {
                aCtx.fillStyle = br.color;
                aCtx.fillRect(br.x, br.y, br.w, br.h);
                if (br.hp > 1) {
                    aCtx.strokeStyle = '#ffffff';
                    aCtx.lineWidth = 1.5;
                    aCtx.strokeRect(br.x + 1, br.y + 1, br.w - 2, br.h - 2);
                    aCtx.lineWidth = 1;
                } else {
                    aCtx.fillStyle = 'rgba(255,255,255,0.22)';
                    aCtx.fillRect(br.x + 2, br.y + 2, br.w - 4, 3);
                }
            });

            // Power-ups ([W] Wide, [M] Multi-Ball)
            for (let i = breakoutState.powerups.length - 1; i >= 0; i--) {
                const pu = breakoutState.powerups[i];
                pu.y += 2.4;
                aCtx.fillStyle = pu.type === 'W' ? '#14b8a6' : '#a855f7';
                aCtx.fillRect(pu.x, pu.y, 22, 14);
                aCtx.fillStyle = '#ffffff';
                aCtx.font = 'bold 10px JetBrains Mono';
                aCtx.fillText(pu.type, pu.x + 7, pu.y + 11);

                if (pu.y + 14 >= paddleY && pu.y <= paddleY + 12 && pu.x + 22 >= breakoutState.paddleX && pu.x <= breakoutState.paddleX + breakoutState.paddleW) {
                    if (pu.type === 'W') {
                        breakoutState.paddleW = 148;
                        breakoutState.wideTimer = 480;
                    } else if (pu.type === 'M' && breakoutState.balls.length > 0 && breakoutState.balls.length < 5) {
                        const base = breakoutState.balls[0];
                        breakoutState.balls.push(
                            { x: base.x, y: base.y, vx: Math.abs(base.vx) + 1, vy: -Math.abs(base.vy), trail: [] },
                            { x: base.x, y: base.y, vx: -Math.abs(base.vx) - 1, vy: -Math.abs(base.vy), trail: [] }
                        );
                    }
                    arcadeScore += 150;
                    updateArcadeHud();
                    playArcadeSfx('notification', 120);
                    breakoutState.powerups.splice(i, 1);
                    continue;
                }
                if (pu.y > H + 16) breakoutState.powerups.splice(i, 1);
            }

            // Balls
            for (let bi = breakoutState.balls.length - 1; bi >= 0; bi--) {
                const bl = breakoutState.balls[bi];
                if (!breakoutState.launched) {
                    bl.x = breakoutState.paddleX + breakoutState.paddleW / 2;
                    bl.y = paddleY - 8;
                } else {
                    bl.trail.push({ x: bl.x, y: bl.y });
                    if (bl.trail.length > 8) bl.trail.shift();
                    bl.x += bl.vx;
                    bl.y += bl.vy;

                    if (bl.x < 7 || bl.x > W - 7) { bl.vx *= -1; bl.x = Math.max(7, Math.min(W - 7, bl.x)); playTone(520, 'sine', 0.025, 0.018); }
                    if (bl.y < 7) { bl.vy *= -1; bl.y = 7; playTone(520, 'sine', 0.025, 0.018); }

                    // Paddle bounce
                    if (bl.vy > 0 && bl.y + 6 >= paddleY && bl.y - 6 <= paddleY + 12 && bl.x >= breakoutState.paddleX - 4 && bl.x <= breakoutState.paddleX + breakoutState.paddleW + 4) {
                        const rel = (bl.x - (breakoutState.paddleX + breakoutState.paddleW / 2)) / (breakoutState.paddleW / 2);
                        bl.vx = rel * 5.8;
                        bl.vy = -Math.min(7.2, Math.abs(bl.vy) * 1.015);
                        playTone(760, 'triangle', 0.035, 0.022);
                    }

                    // Brick collision
                    for (let j = breakoutState.bricks.length - 1; j >= 0; j--) {
                        const br = breakoutState.bricks[j];
                        if (bl.x + 6 > br.x && bl.x - 6 < br.x + br.w && bl.y + 6 > br.y && bl.y - 6 < br.y + br.h) {
                            bl.vy *= -1;
                            br.hp--;
                            if (br.hp <= 0) {
                                arcadeScore += br.pts;
                                for (let k = 0; k < 8; k++) breakoutState.particles.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, vx: (Math.random() - 0.5) * 4.5, vy: (Math.random() - 0.5) * 4.5, life: 18, color: br.color });
                                if (Math.random() < 0.16) {
                                    breakoutState.powerups.push({ x: br.x + br.w / 2 - 11, y: br.y, type: Math.random() < 0.5 ? 'W' : 'M' });
                                }
                                breakoutState.bricks.splice(j, 1);
                                playTone(640, 'square', 0.04, 0.02, 880);
                            } else {
                                playTone(380, 'triangle', 0.04, 0.02);
                            }
                            updateArcadeHud();
                            break;
                        }
                    }

                    if (bl.y > H + 12) {
                        breakoutState.balls.splice(bi, 1);
                    }
                }
            }

            if (breakoutState.balls.length === 0) {
                arcadeLives--;
                updateArcadeHud();
                playTone(180, 'sawtooth', 0.18, 0.035, 60);
                if (arcadeLives <= 0) {
                    aCtx.restore();
                    triggerArcadeEnd('gameover', 'SHIELD DEPLETED');
                    return;
                }
                breakoutState.launched = false;
                breakoutState.balls.push({
                    x: breakoutState.paddleX + breakoutState.paddleW / 2,
                    y: paddleY - 8,
                    vx: 3.6 + Math.min(2, breakoutState.stage * 0.35),
                    vy: -(4.0 + Math.min(2, breakoutState.stage * 0.35)),
                    trail: []
                });
            }

            if (breakoutState.bricks.length === 0) {
                arcadeScore += 500;
                updateArcadeHud();
                playArcadeSfx('stationActivate', 250);
                buildBreakoutStage(breakoutState.stage + 1);
            }

            // Draw Paddle & Balls
            aCtx.save();
            aCtx.shadowBlur = 12;
            aCtx.shadowColor = `rgb(${rgb})`;
            aCtx.fillStyle = `rgb(${rgb})`;
            aCtx.fillRect(breakoutState.paddleX, paddleY, breakoutState.paddleW, 11);
            aCtx.restore();

            breakoutState.balls.forEach(bl => {
                bl.trail.forEach((pt, idx) => {
                    aCtx.fillStyle = `rgba(56, 189, 248, ${(idx + 1) / (bl.trail.length * 2.2)})`;
                    aCtx.beginPath();
                    aCtx.arc(pt.x, pt.y, 4 * ((idx + 1) / bl.trail.length), 0, Math.PI * 2);
                    aCtx.fill();
                });
                aCtx.save();
                aCtx.shadowBlur = 10;
                aCtx.shadowColor = '#ffffff';
                aCtx.fillStyle = '#ffffff';
                aCtx.beginPath();
                aCtx.arc(bl.x, bl.y, 6, 0, Math.PI * 2);
                aCtx.fill();
                aCtx.restore();
            });

            if (!breakoutState.launched) {
                aCtx.fillStyle = 'rgba(241, 245, 249, 0.72)';
                aCtx.font = 'bold 11px JetBrains Mono';
                aCtx.fillText('PRESS SPACE OR CLICK TO LAUNCH', W / 2 - 112, H - 56);
            }

            for (let i = breakoutState.particles.length - 1; i >= 0; i--) {
                const pt = breakoutState.particles[i];
                pt.x += pt.vx; pt.y += pt.vy; pt.life--;
                aCtx.globalAlpha = pt.life / 18;
                aCtx.fillStyle = pt.color;
                aCtx.fillRect(pt.x, pt.y, 2.5, 2.5);
                if (pt.life <= 0) breakoutState.particles.splice(i, 1);
            }
            aCtx.globalAlpha = 1;
        } else if (currentArcadeGame === 'pacgrid') {
            const cSize = pacState.cell;
            const ox = pacState.offsetX;
            const oy = pacState.offsetY;
            const rows = pacState.grid.length;
            const cols = pacState.grid[0].length;
            const isOpen = (gx, gy) => {
                if (gy < 0 || gy >= rows) return false;
                const wx = (gx + cols) % cols;
                return pacState.grid[gy][wx] !== 1;
            };

            pacState.tick++;
            pacState.player.mouth += 0.22;
            if (pacState.frightTimer > 0) pacState.frightTimer--;

            // Step player every 8 frames (scales slightly with level)
            const pacStep = Math.max(5, 8 - Math.floor((pacState.level - 1) / 2));
            if (pacState.tick % pacStep === 0) {
                const pl = pacState.player;
                if (isOpen(pl.x + pl.nextDir.x, pl.y + pl.nextDir.y)) {
                    pl.dir = { ...pl.nextDir };
                }
                if (isOpen(pl.x + pl.dir.x, pl.y + pl.dir.y)) {
                    pl.x = (pl.x + pl.dir.x + cols) % cols;
                    pl.y = pl.y + pl.dir.y;
                }
                const tile = pacState.grid[pl.y][pl.x];
                if (tile === 2) {
                    pacState.grid[pl.y][pl.x] = 0;
                    pacState.pelletsLeft--;
                    arcadeScore += 10;
                    updateArcadeHud();
                    playTone(540, 'sine', 0.02, 0.012);
                } else if (tile === 3) {
                    pacState.grid[pl.y][pl.x] = 0;
                    pacState.pelletsLeft--;
                    arcadeScore += 50;
                    pacState.frightTimer = 280;
                    pacState.comboCount = 0;
                    updateArcadeHud();
                    playArcadeSfx('notification', 150);
                }
                if (pacState.pelletsLeft <= 0) {
                    arcadeScore += 500;
                    updateArcadeHud();
                    playArcadeSfx('stationActivate', 250);
                    initPacGridLevel(pacState.level + 1);
                }
            }

            // Step ghosts every 10 frames (slower when frightened)
            const ghostStep = pacState.frightTimer > 0 ? 13 : Math.max(6, 10 - Math.floor((pacState.level - 1) / 2));
            if (pacState.tick % ghostStep === 0) {
                const dirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
                pacState.ghosts.forEach(g => {
                    const options = dirs.filter(d => isOpen(g.x + d.x, g.y + d.y) && !(d.x === -g.dir.x && d.y === -g.dir.y));
                    const choices = options.length ? options : dirs.filter(d => isOpen(g.x + d.x, g.y + d.y));
                    if (choices.length) {
                        if (pacState.frightTimer > 0 || Math.random() < 0.35) {
                            g.dir = choices[Math.floor(Math.random() * choices.length)];
                        } else {
                            choices.sort((a, b) => {
                                const da = Math.hypot((g.x + a.x) - pacState.player.x, (g.y + a.y) - pacState.player.y);
                                const db = Math.hypot((g.x + b.x) - pacState.player.x, (g.y + b.y) - pacState.player.y);
                                return da - db;
                            });
                            g.dir = choices[0];
                        }
                        g.x = (g.x + g.dir.x + cols) % cols;
                        g.y = g.y + g.dir.y;
                    }
                });
            }

            // Ghost collision check
            for (let i = 0; i < pacState.ghosts.length; i++) {
                const g = pacState.ghosts[i];
                if (g.x === pacState.player.x && g.y === pacState.player.y) {
                    if (pacState.frightTimer > 0) {
                        pacState.comboCount++;
                        const pts = 200 * Math.pow(2, Math.min(3, pacState.comboCount - 1));
                        arcadeScore += pts;
                        pacState.popups.push({ x: ox + g.x * cSize, y: oy + g.y * cSize, text: `+${pts}`, life: 36 });
                        g.x = g.homeX; g.y = g.homeY;
                        updateArcadeHud();
                        playTone(920, 'triangle', 0.09, 0.03, 1380);
                    } else {
                        arcadeLives--;
                        updateArcadeHud();
                        playTone(170, 'sawtooth', 0.22, 0.04, 55);
                        if (arcadeLives <= 0) {
                            aCtx.restore();
                            triggerArcadeEnd('gameover', 'CAUGHT IN THE GRID');
                            return;
                        }
                        pacState.player.x = 10; pacState.player.y = 13;
                        pacState.player.dir = { x: -1, y: 0 };
                        pacState.ghosts.forEach(gh => { gh.x = gh.homeX; gh.y = gh.homeY; });
                        break;
                    }
                }
            }

            // Draw Maze & Pellets
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const tile = pacState.grid[r][c];
                    const tx = ox + c * cSize;
                    const ty = oy + r * cSize;
                    if (tile === 1) {
                        aCtx.fillStyle = 'rgba(139, 92, 246, 0.22)';
                        aCtx.fillRect(tx + 1, ty + 1, cSize - 2, cSize - 2);
                        aCtx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
                        aCtx.strokeRect(tx + 1.5, ty + 1.5, cSize - 3, cSize - 3);
                    } else if (tile === 2) {
                        aCtx.fillStyle = '#fde68a';
                        aCtx.beginPath();
                        aCtx.arc(tx + cSize / 2, ty + cSize / 2, 2.2, 0, Math.PI * 2);
                        aCtx.fill();
                    } else if (tile === 3) {
                        const pulse = 4.6 + Math.sin(pacState.tick * 0.16) * 1.4;
                        aCtx.save();
                        aCtx.shadowBlur = 10;
                        aCtx.shadowColor = '#14b8a6';
                        aCtx.fillStyle = '#5eead4';
                        aCtx.beginPath();
                        aCtx.arc(tx + cSize / 2, ty + cSize / 2, pulse, 0, Math.PI * 2);
                        aCtx.fill();
                        aCtx.restore();
                    }
                }
            }

            // Draw Pac-Grid Chomper
            const pl = pacState.player;
            const pcx = ox + pl.x * cSize + cSize / 2;
            const pcy = oy + pl.y * cSize + cSize / 2;
            const faceAng = Math.atan2(pl.dir.y, pl.dir.x);
            const mouthOpen = 0.2 + Math.abs(Math.sin(pl.mouth)) * 0.45;
            aCtx.save();
            aCtx.shadowBlur = 10;
            aCtx.shadowColor = '#fbbf24';
            aCtx.fillStyle = '#fde047';
            aCtx.beginPath();
            aCtx.moveTo(pcx, pcy);
            aCtx.arc(pcx, pcy, 8.5, faceAng + mouthOpen, faceAng + Math.PI * 2 - mouthOpen);
            aCtx.closePath();
            aCtx.fill();
            aCtx.restore();

            // Draw Ghosts
            pacState.ghosts.forEach(g => {
                const gx = ox + g.x * cSize + cSize / 2;
                const gy = oy + g.y * cSize + cSize / 2;
                const fright = pacState.frightTimer > 0;
                const col = fright ? (pacState.frightTimer < 60 && pacState.tick % 10 < 5 ? '#f8fafc' : '#3b82f6') : g.color;
                aCtx.save();
                aCtx.shadowBlur = 9;
                aCtx.shadowColor = col;
                aCtx.fillStyle = col;
                aCtx.beginPath();
                aCtx.arc(gx, gy - 1, 8, Math.PI, 0);
                aCtx.lineTo(gx + 8, gy + 7);
                aCtx.lineTo(gx - 8, gy + 7);
                aCtx.closePath();
                aCtx.fill();
                aCtx.restore();
                aCtx.fillStyle = '#ffffff';
                aCtx.fillRect(gx - 4, gy - 3, 2.5, 3);
                aCtx.fillRect(gx + 1.5, gy - 3, 2.5, 3);
            });

            // Combo popups
            for (let i = pacState.popups.length - 1; i >= 0; i--) {
                const pop = pacState.popups[i];
                pop.y -= 0.6;
                pop.life--;
                aCtx.globalAlpha = Math.max(0, pop.life / 36);
                aCtx.fillStyle = '#5eead4';
                aCtx.font = 'bold 11px JetBrains Mono';
                aCtx.fillText(pop.text, pop.x, pop.y);
                if (pop.life <= 0) pacState.popups.splice(i, 1);
            }
            aCtx.globalAlpha = 1;
        }

        aCtx.restore();
    }

    resetActiveArcadeGame();

    window.CommandArcade = {
        reset: resetActiveArcadeGame,
        switchGame: switchArcadeGame,
        togglePause: toggleArcadePause,
        getState: () => ({
            game: currentArcadeGame,
            status: arcadeStatus,
            score: arcadeScore,
            lives: arcadeLives,
            high: arcadeHighScores[currentArcadeGame] || 0,
            loopAlive: arcadeRafId !== null
        })
    };

    // =========================================================
    // FEATURE 13: MINI PAINT STUDIO (WITH CTRL+V IMAGE & TEXT)
    // =========================================================
    const paintCanvas = document.getElementById('paintCanvas');
    const paintStatusText = document.getElementById('paintStatusText');
    const paintCoordsText = document.getElementById('paintCoordsText');
    let paintTool = 'pencil';
    let paintColor = '#00ff9d';
    let paintSize = 4;
    let isPainting = false;
    let paintStartX = 0;
    let paintStartY = 0;
    let paintSnapshot = null;
    const paintUndoStack = [];

    if (paintCanvas) {
        const pCtx = paintCanvas.getContext('2d');

        function savePaintUndoState() {
            if (paintUndoStack.length >= 15) paintUndoStack.shift();
            paintUndoStack.push(paintCanvas.toDataURL());
            try {
                localStorage.setItem('lucas_paint_autosave', paintCanvas.toDataURL());
            } catch (e) {}
        }

        // Initialize canvas background or load saved canvas
        pCtx.fillStyle = '#070a11';
        pCtx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);
        const savedCanvasData = localStorage.getItem('lucas_paint_autosave');
        if (savedCanvasData) {
            const img = new Image();
            img.onload = () => {
                pCtx.drawImage(img, 0, 0);
                paintUndoStack.push(paintCanvas.toDataURL());
            };
            img.src = savedCanvasData;
        } else {
            paintUndoStack.push(paintCanvas.toDataURL());
        }

        function getCanvasCoords(e) {
            const rect = paintCanvas.getBoundingClientRect();
            const scaleX = paintCanvas.width / rect.width;
            const scaleY = paintCanvas.height / rect.height;
            return {
                x: Math.round((e.clientX - rect.left) * scaleX),
                y: Math.round((e.clientY - rect.top) * scaleY)
            };
        }

        paintCanvas.addEventListener('mousedown', (e) => {
            const { x, y } = getCanvasCoords(e);
            paintStartX = x;
            paintStartY = y;

            if (paintTool === 'fill') {
                savePaintUndoState();
                pCtx.fillStyle = paintColor;
                pCtx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);
                savePaintUndoState();
                return;
            }

            if (paintTool === 'text') {
                const txt = prompt('Enter text to stamp onto canvas:');
                if (txt) {
                    savePaintUndoState();
                    pCtx.fillStyle = paintColor;
                    pCtx.font = `bold ${Math.max(14, paintSize * 4)}px JetBrains Mono, monospace`;
                    pCtx.fillText(txt, x, y);
                    savePaintUndoState();
                }
                return;
            }

            isPainting = true;
            paintSnapshot = pCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height);
            pCtx.beginPath();
            pCtx.moveTo(x, y);
        });

        paintCanvas.addEventListener('mousemove', (e) => {
            const { x, y } = getCanvasCoords(e);
            if (paintCoordsText) paintCoordsText.textContent = `X: ${x}, Y: ${y}`;
            if (!isPainting) return;

            pCtx.lineCap = 'round';
            pCtx.lineJoin = 'round';
            pCtx.lineWidth = paintSize;
            pCtx.strokeStyle = paintTool === 'eraser' ? '#070a11' : paintColor;

            if (paintTool === 'pencil' || paintTool === 'brush' || paintTool === 'eraser') {
                if (paintTool === 'brush') {
                    pCtx.shadowBlur = 8;
                    pCtx.shadowColor = paintColor;
                } else {
                    pCtx.shadowBlur = 0;
                }
                pCtx.lineTo(x, y);
                pCtx.stroke();
            } else if (paintSnapshot) {
                pCtx.shadowBlur = 0;
                pCtx.putImageData(paintSnapshot, 0, 0);
                pCtx.beginPath();
                if (paintTool === 'line') {
                    pCtx.moveTo(paintStartX, paintStartY);
                    pCtx.lineTo(x, y);
                    pCtx.stroke();
                } else if (paintTool === 'rect') {
                    pCtx.strokeRect(paintStartX, paintStartY, x - paintStartX, y - paintStartY);
                } else if (paintTool === 'circle') {
                    const r = Math.hypot(x - paintStartX, y - paintStartY);
                    pCtx.arc(paintStartX, paintStartY, r, 0, Math.PI * 2);
                    pCtx.stroke();
                }
            }
        });

        window.addEventListener('mouseup', () => {
            if (isPainting) {
                isPainting = false;
                pCtx.shadowBlur = 0;
                savePaintUndoState();
            }
        });

        // Tool selection
        document.querySelectorAll('#paintToolsGroup .paint-tool-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                sfx.click();
                document.querySelectorAll('#paintToolsGroup .paint-tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                paintTool = btn.dataset.ptool;
                if (paintStatusText) paintStatusText.textContent = `TOOL ACTIVE: ${paintTool.toUpperCase()}`;
            });
        });

        // Brush size
        const sizeSlider = document.getElementById('paintBrushSize');
        const sizeLbl = document.getElementById('paintSizeLabel');
        if (sizeSlider) {
            sizeSlider.addEventListener('input', (e) => {
                paintSize = parseInt(e.target.value, 10);
                if (sizeLbl) sizeLbl.textContent = `${paintSize}px`;
            });
        }

        // Color swatches & custom color picker
        document.querySelectorAll('#paintSwatches .color-swatch').forEach(sw => {
            sw.addEventListener('click', () => {
                sfx.click();
                document.querySelectorAll('#paintSwatches .color-swatch').forEach(s => s.classList.remove('active'));
                sw.classList.add('active');
                paintColor = sw.dataset.color;
                const picker = document.getElementById('paintCustomColor');
                if (picker) picker.value = paintColor;
            });
        });

        document.getElementById('paintCustomColor')?.addEventListener('input', (e) => {
            paintColor = e.target.value;
            document.querySelectorAll('#paintSwatches .color-swatch').forEach(s => s.classList.remove('active'));
        });

        // Undo
        document.getElementById('paintUndoBtn')?.addEventListener('click', () => {
            sfx.click();
            if (paintUndoStack.length > 1) {
                paintUndoStack.pop();
                const prevData = paintUndoStack[paintUndoStack.length - 1];
                const img = new Image();
                img.onload = () => {
                    pCtx.clearRect(0, 0, paintCanvas.width, paintCanvas.height);
                    pCtx.drawImage(img, 0, 0);
                };
                img.src = prevData;
            }
        });

        // Clear
        document.getElementById('paintClearBtn')?.addEventListener('click', () => {
            sfx.theme();
            pCtx.fillStyle = '#070a11';
            pCtx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);
            savePaintUndoState();
            if (paintStatusText) paintStatusText.textContent = 'CANVAS CLEARED';
        });

        // Save / Download PNG
        document.getElementById('paintSaveBtn')?.addEventListener('click', () => {
            sfx.theme();
            const link = document.createElement('a');
            link.download = `command-deck-paint-${Date.now()}.png`;
            link.href = paintCanvas.toDataURL('image/png');
            link.click();
            if (paintStatusText) paintStatusText.textContent = 'SAVED PNG TO DOWNLOADS';
        });

        // Render Pasted Text Helper (Word-wrapped on canvas)
        function renderPastedTextOnCanvas(textStr) {
            if (!textStr) return;
            savePaintUndoState();
            pCtx.save();
            const fontSize = Math.max(14, paintSize * 3);
            pCtx.font = `600 ${fontSize}px JetBrains Mono, monospace`;
            pCtx.fillStyle = paintColor;

            const lines = textStr.split(/\r?\n/);
            let curY = 38;
            lines.forEach(line => {
                const words = line.split(' ');
                let currentLine = '';
                words.forEach(w => {
                    const testLine = currentLine ? `${currentLine} ${w}` : w;
                    if (pCtx.measureText(testLine).width > paintCanvas.width - 40) {
                        pCtx.fillText(currentLine, 20, curY);
                        currentLine = w;
                        curY += fontSize + 6;
                    } else {
                        currentLine = testLine;
                    }
                });
                if (currentLine) {
                    pCtx.fillText(currentLine, 20, curY);
                    curY += fontSize + 6;
                }
            });
            pCtx.restore();
            savePaintUndoState();
            if (paintStatusText) paintStatusText.textContent = 'PASTED PLAIN TEXT ONTO CANVAS';
        }

        // Ctrl+V Clipboard Paste Handler (Supports Screenshots/Images AND Plain Text)
        window.addEventListener('paste', (e) => {
            const winPaint = document.getElementById('winPaint');
            if (!winPaint || !winPaint.classList.contains('open')) return;
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

            const items = e.clipboardData?.items;
            if (!items) return;

            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                if (item.type.indexOf('image') !== -1) {
                    e.preventDefault();
                    const blob = item.getAsFile();
                    if (!blob) continue;
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                        const img = new Image();
                        img.onload = () => {
                            savePaintUndoState();
                            const scale = Math.min(1, paintCanvas.width / img.width, paintCanvas.height / img.height);
                            const dw = img.width * scale;
                            const dh = img.height * scale;
                            const dx = (paintCanvas.width - dw) / 2;
                            const dy = (paintCanvas.height - dh) / 2;
                            pCtx.drawImage(img, dx, dy, dw, dh);
                            savePaintUndoState();
                            if (paintStatusText) paintStatusText.textContent = `PASTED IMAGE (${img.width}x${img.height}) ONTO CANVAS`;
                        };
                        img.src = ev.target.result;
                    };
                    reader.readAsDataURL(blob);
                    return;
                }
            }

            const pastedText = e.clipboardData?.getData('text/plain');
            if (pastedText) {
                e.preventDefault();
                renderPastedTextOnCanvas(pastedText);
            }
        });

        // Toolbar Paste Button (uses Async Clipboard API with prompt fallback)
        document.getElementById('paintPasteBtn')?.addEventListener('click', async () => {
            sfx.click();
            try {
                if (navigator.clipboard?.read) {
                    const clipItems = await navigator.clipboard.read();
                    for (const clipItem of clipItems) {
                        const imgType = clipItem.types.find(t => t.startsWith('image/'));
                        if (imgType) {
                            const blob = await clipItem.getType(imgType);
                            const url = URL.createObjectURL(blob);
                            const img = new Image();
                            img.onload = () => {
                                savePaintUndoState();
                                const scale = Math.min(1, paintCanvas.width / img.width, paintCanvas.height / img.height);
                                const dw = img.width * scale;
                                const dh = img.height * scale;
                                pCtx.drawImage(img, (paintCanvas.width - dw) / 2, (paintCanvas.height - dh) / 2, dw, dh);
                                savePaintUndoState();
                                URL.revokeObjectURL(url);
                                if (paintStatusText) paintStatusText.textContent = 'PASTED IMAGE FROM CLIPBOARD';
                            };
                            img.src = url;
                            return;
                        }
                    }
                }
                if (navigator.clipboard?.readText) {
                    const txt = await navigator.clipboard.readText();
                    if (txt) {
                        renderPastedTextOnCanvas(txt);
                        return;
                    }
                }
            } catch (err) {
                const fallbackTxt = prompt('Press Ctrl+V directly on the canvas for screenshots/images, or paste text below:');
                if (fallbackTxt) renderPastedTextOnCanvas(fallbackTxt);
            }
        });
    }

    // =========================================================
    // CUSTOM ENDPOINT NODES, WATCHLIST, SEARCH, THEME & PALETTE
    // =========================================================
    const addNodeForm = document.getElementById('addNodeForm');
    let customNodes = JSON.parse(localStorage.getItem('lucas_custom_nodes') || '[]');

    function createTileElement(node, index) {
        let domain = 'google.com';
        try { domain = new URL(node.url).hostname; } catch (e) {}
        const a = document.createElement('a');
        a.href = node.url;
        a.target = '_blank';
        a.className = 'saas-tile spotlight-card custom-node';
        a.title = 'Right-click to delete custom node';
        a.innerHTML = `
            <img class="tile-icon" src="https://www.google.com/s2/favicons?domain=${domain}&sz=64" alt="">
            <span>${node.title}</span>
            <i class="fa-solid fa-arrow-up-right-from-square launch-arrow"></i>
        `;
        a.addEventListener('mouseenter', sfx.hover);
        a.addEventListener('click', sfx.click);
        a.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            sfx.click();
            customNodes.splice(index, 1);
            localStorage.setItem('lucas_custom_nodes', JSON.stringify(customNodes));
            a.remove();
            filterMatrix();
        });
        return a;
    }

    function renderCustomNodes() {
        document.querySelectorAll('.saas-tile.custom-node').forEach(el => el.remove());
        customNodes.forEach((node, idx) => {
            const block = document.querySelector(`.category-block[data-category="${node.category}"] .category-grid`);
            if (block) {
                block.appendChild(createTileElement(node, idx));
            }
        });
    }

    renderCustomNodes();

    if (addNodeForm) {
        addNodeForm.addEventListener('submit', (e) => {
            e.preventDefault();
            sfx.theme();
            const newNode = {
                title: document.getElementById('nodeTitle').value.trim(),
                url: document.getElementById('nodeUrl').value.trim(),
                category: document.getElementById('nodeCategory').value
            };
            customNodes.push(newNode);
            localStorage.setItem('lucas_custom_nodes', JSON.stringify(customNodes));
            renderCustomNodes();
            filterMatrix();
            addNodeForm.reset();
            document.getElementById('winAddNode').classList.remove('open');
        });
    }

    // Watchlist Symbol Pill Switching, Quad Split-View & Studies
    const tickerPills = document.querySelectorAll('#tickerPills .ticker-pill');
    tickerPills.forEach(pill => {
        pill.addEventListener('mouseenter', sfx.hover);
        pill.addEventListener('click', () => {
            sfx.click();
            tickerPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            currentSymbol = pill.dataset.symbol;
            renderAdvancedChart();
        });
    });

    const quadBtn = document.getElementById('toggleQuadView');
    if (quadBtn) {
        quadBtn.addEventListener('click', () => {
            sfx.theme();
            isQuadMode = !isQuadMode;
            quadBtn.classList.toggle('active', isQuadMode);
            renderAdvancedChart();
        });
    }

    const macdBtn = document.getElementById('toggleMACD');
    if (macdBtn) {
        macdBtn.addEventListener('click', () => {
            sfx.theme();
            activeStudies.macd = !activeStudies.macd;
            macdBtn.classList.toggle('active', activeStudies.macd);
            renderAdvancedChart();
        });
    }

    const vmaBtn = document.getElementById('toggleVMA');
    if (vmaBtn) {
        vmaBtn.addEventListener('click', () => {
            sfx.theme();
            activeStudies.vma = !activeStudies.vma;
            vmaBtn.classList.toggle('active', activeStudies.vma);
            renderAdvancedChart();
        });
    }

    // Theme Switcher
    const themeDots = document.querySelectorAll('.theme-dot');
    const savedTheme = localStorage.getItem('lucas_deck_theme') || 'emerald';
    document.documentElement.setAttribute('data-theme', savedTheme);
    themeDots.forEach(d => d.classList.toggle('active', d.dataset.theme === savedTheme));

    themeDots.forEach(dot => {
        dot.addEventListener('click', () => {
            const theme = dot.dataset.theme;
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('lucas_deck_theme', theme);
            themeDots.forEach(d => d.classList.remove('active'));
            dot.classList.add('active');
            window.CommandWorld3D?.setTheme?.(theme);
            sfx.theme();
        });
    });

    // Audio Toggle
    const soundToggle = document.getElementById('soundToggle');
    soundToggle?.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        soundToggle.querySelector('.btn-label').textContent = soundEnabled ? 'SFX ON' : 'SFX OFF';
        soundToggle.querySelector('i').className = soundEnabled ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
        window.CommandAudio?.setEnabled?.(soundEnabled);
        const masterMuteBtn = document.getElementById('audioMasterMuteBtn');
        if (masterMuteBtn) {
            masterMuteBtn.innerHTML = soundEnabled
                ? '<i class="fa-solid fa-volume-high"></i> ACTIVE'
                : '<i class="fa-solid fa-volume-xmark"></i> MUTED';
        }
        if (soundEnabled) sfx.theme();
    });

    // Omni-Search Engine Switching
    const engineTabs = document.querySelectorAll('.tab-btn');
    const searchForm = document.getElementById('omniSearchForm');
    const searchInput = document.getElementById('omniInput');
    const clearSearch = document.getElementById('clearSearch');

    const engines = {
        google: { action: 'https://www.google.com/search', param: 'q', placeholder: 'Initiate query protocol across Google...' },
        youtube: { action: 'https://www.youtube.com/results', param: 'search_query', placeholder: 'Search YouTube surveillance & video archives...' },
        bing: { action: 'https://www.bing.com/search', param: 'q', placeholder: 'Execute Bing intelligence query...' },
        perplexity: { action: 'https://www.perplexity.ai/search', param: 'q', placeholder: 'Ask Perplexity deep research neural engine...' }
    };

    engineTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            sfx.click();
            engineTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const selected = tab.dataset.engine;
            searchForm.action = engines[selected].action;
            searchInput.name = engines[selected].param;
            searchInput.placeholder = engines[selected].placeholder;
            searchInput.focus();
        });
    });

    searchInput?.addEventListener('focus', sfx.focus);
    searchInput?.addEventListener('input', () => {
        sfx.type();
        clearSearch.style.display = searchInput.value ? 'block' : 'none';
    });

    clearSearch?.addEventListener('click', () => {
        searchInput.value = '';
        clearSearch.style.display = 'none';
        searchInput.focus();
        sfx.click();
    });

    // Category Pills & Live Text Filter
    const linkFilter = document.getElementById('linkFilter');
    const categoryBlocks = document.querySelectorAll('.category-block');
    const catPills = document.querySelectorAll('.cat-pill');
    const countDisplay = document.getElementById('link-count');
    let activeCategory = 'all';

    function filterMatrix() {
        const query = (linkFilter?.value || '').toLowerCase().trim();
        let totalVisible = 0;

        categoryBlocks.forEach(block => {
            const blockCat = block.dataset.category;
            const catMatch = (activeCategory === 'all' || activeCategory === blockCat);
            const tiles = block.querySelectorAll('.saas-tile');
            let blockVisible = 0;

            tiles.forEach(tile => {
                const text = tile.textContent.toLowerCase();
                const matches = catMatch && text.includes(query);
                tile.style.display = matches ? 'flex' : 'none';
                if (matches) {
                    blockVisible++;
                    totalVisible++;
                }
            });

            block.style.display = blockVisible > 0 ? 'flex' : 'none';
        });

        if (countDisplay) countDisplay.textContent = totalVisible;
    }

    filterMatrix();
    linkFilter?.addEventListener('input', () => { sfx.type(); filterMatrix(); });

    catPills.forEach(pill => {
        pill.addEventListener('click', () => {
            sfx.click();
            catPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            activeCategory = pill.dataset.cat;
            filterMatrix();
        });
    });

    // Global Ctrl+K Command Palette Modal
    const cmdBackdrop = document.getElementById('cmdBackdrop');
    const cmdInput = document.getElementById('cmdInput');
    const cmdResults = document.getElementById('cmdResults');

    function populateCommandPalette(q = '') {
        if (!cmdResults) return;
        const query = q.toLowerCase().trim();
        cmdResults.innerHTML = '';

        const sysCommands = [
            { label: '🧊 Enter Interactive 3D Command Library (WASD Walk)', tag: '3D WORLD', action: () => window.__toggle3dWalkMode?.(true) },
            { label: '🌐 Pop Out Top Headlines (Resizable Multi-Grid)', tag: 'NEWS', action: () => window.__openNewsPopout?.() },
            { label: '💿 Open Prism Deck Skinned Music Player', tag: 'MUSIC', action: () => toggleHoloWindow('musicPlayerPopup', true) },
            { label: '🎧 Open Audio Studio, Custom SFX & YouTube Music', tag: 'AUDIO / YT', action: () => toggleHoloWindow('winAudioHub', true) },
            { label: '🎹 Open Sonic Synth Workstation v5', tag: 'SYNTH', action: () => toggleHoloWindow('winSynth', true) },
            { label: '📟 Open Unified Calculator (DMM / Scientific)', tag: 'CALC', action: () => window.__openUnifiedCalc?.('dmm') },
            { label: '🏠 Open Unified Calculator (Mortgage 3400 Mode)', tag: 'MORTGAGE', action: () => window.__openUnifiedCalc?.('mortgage') },
            { label: '🔧 Open Unified Calculator (Unit Converter)', tag: 'UNITS', action: () => window.__openUnifiedCalc?.('converter') },
            { label: '💻 Open Unified Calculator (Programmer HEX/BIN)', tag: 'PROG', action: () => window.__openUnifiedCalc?.('prog') },
            { label: '⏱️ Open Casio G-Chrono Timer & Watch Alarm', tag: 'CHRONO', action: () => toggleHoloWindow('winTimer', true) },
            { label: '📅 Open Tactical Calendar, Reminders & Appointments', tag: 'CALENDAR', action: () => toggleHoloWindow('winCalendar', true) },
            { label: '🕹️ Open Retro Minigame Arcade (Asteroids / Pong / Contra)', tag: 'ARCADE', action: () => toggleHoloWindow('winGames', true) },
            { label: '🎨 Open Cyber Paint Studio (Ctrl+V Paste Ready)', tag: 'PAINT', action: () => toggleHoloWindow('winPaint', true) },
            { label: '🛰️ Open Guam Weather & Typhoon Radar', tag: 'RADAR', action: () => toggleHoloWindow('winRadar', true) },
            { label: '🎵 Play Zen Garden Ambient Mode', tag: 'SYNTH', action: () => setAmbientMode('zen') },
            { label: '🌆 Play Outrun 1984 Synthwave Arp', tag: 'SYNTH', action: () => setAmbientMode('synthwave') },
            { label: '👾 Play 8-Bit Chiptune Sequencer', tag: 'SYNTH', action: () => setAmbientMode('chiptune') },
            { label: '🔇 Mute Ambient Synthesizer', tag: 'SYNTH', action: () => setAmbientMode('off') },
            { label: '📊 Toggle 2x2 Quad Market Chart View', tag: 'CHART', action: () => document.getElementById('toggleQuadView')?.click() }
        ];

        sysCommands.filter(c => c.label.toLowerCase().includes(query)).forEach(c => {
            const div = document.createElement('div');
            div.className = 'cmd-item';
            div.innerHTML = `<span>${c.label}</span><small>${c.tag}</small>`;
            div.addEventListener('click', () => {
                sfx.click();
                c.action();
                cmdBackdrop.classList.remove('open');
            });
            cmdResults.appendChild(div);
        });

        document.querySelectorAll('.saas-tile').forEach(tile => {
            const name = tile.textContent.trim();
            if (name.toLowerCase().includes(query)) {
                const a = document.createElement('a');
                a.className = 'cmd-item';
                a.href = tile.href;
                a.target = '_blank';
                a.innerHTML = `<span>🚀 Launch ${name}</span><small>ENDPOINT ↗</small>`;
                a.addEventListener('click', () => {
                    sfx.click();
                    cmdBackdrop.classList.remove('open');
                });
                cmdResults.appendChild(a);
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === '/' && !document.body.classList.contains('mode-3d-walk') && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
            e.preventDefault();
            searchInput?.focus();
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            sfx.theme();
            cmdBackdrop?.classList.toggle('open');
            if (cmdBackdrop?.classList.contains('open')) {
                cmdInput.value = '';
                populateCommandPalette('');
                cmdInput.focus();
            }
        }
        if (e.key === 'Escape' && cmdBackdrop?.classList.contains('open')) {
            cmdBackdrop.classList.remove('open');
        }
    });

    if (cmdBackdrop) {
        cmdBackdrop.addEventListener('click', (e) => {
            if (e.target === cmdBackdrop) cmdBackdrop.classList.remove('open');
        });
        cmdInput?.addEventListener('input', (e) => {
            sfx.type();
            populateCommandPalette(e.target.value);
        });
    }

    // Collapsible Sections
    document.querySelectorAll('.card-collapse-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            const targetEl = document.getElementById(btn.dataset.target);
            if (!targetEl) return;
            const icon = btn.querySelector('i');
            targetEl.classList.toggle('collapsed');
            if (icon) icon.className = targetEl.classList.contains('collapsed') ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-up';
        });
    });

    // Persistent Quick Scratchpad
    const quickNotes = document.getElementById('quickNotes');
    const saveStatus = document.getElementById('saveStatus');
    const clearNotesBtn = document.getElementById('clearNotesBtn');

    if (quickNotes) {
        quickNotes.value = localStorage.getItem('lucas_scratchpad') || '';
        quickNotes.addEventListener('input', () => {
            localStorage.setItem('lucas_scratchpad', quickNotes.value);
            if (saveStatus) {
                saveStatus.textContent = 'Synced to Local Memory // ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            }
        });
        clearNotesBtn?.addEventListener('click', () => {
            sfx.click();
            quickNotes.value = '';
            localStorage.removeItem('lucas_scratchpad');
            if (saveStatus) saveStatus.textContent = 'Memory Buffer Cleared';
        });
    }

    // Hover & Click Sound Bindings
    document.querySelectorAll('.saas-tile, .tab-btn, .execute-btn, .cat-pill, .action-btn, .dock-btn').forEach(elem => {
        elem.addEventListener('mouseenter', sfx.hover);
        elem.addEventListener('click', sfx.click);
    });

    // Live Clock & Dynamic Greeting
    function updateTelemetry() {
        const now = new Date();
        const hr = now.getHours();
        const greet = hr < 12 ? 'GOOD MORNING, LUCAS' : hr < 18 ? 'GOOD AFTERNOON, LUCAS' : 'GOOD EVENING, LUCAS';
        const greetEl = document.getElementById('greetingText');
        if (greetEl) greetEl.textContent = greet;

        const dateStr = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' });
        const timeStr = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const dtEl = document.getElementById('datetime');
        if (dtEl) dtEl.textContent = `${dateStr} // ${timeStr}`;
    }
    updateTelemetry();
    setInterval(updateTelemetry, 1000);

    // =========================================================
    // 8. FUTURISTIC UPGRADE: 3D LIBRARY + AUDIO STUDIO + YT MUSIC
    // =========================================================
    const COMMAND_STATIONS = [
        { id: 'matrix', title: 'App Matrix', subtitle: 'AI, Finance, Guam & Cloud Links', icon: 'network-wired', color: '#38bdf8', action: 'section', target: 'linksSection' },
        { id: 'markets', title: 'Live Markets', subtitle: 'TradingView Charts & Heatmap', icon: 'arrow-trend-up', color: '#34d399', action: 'section', target: 'tickerSection' },
        { id: 'intel', title: 'World Intel', subtitle: 'Top 20 Headlines & Telemetry', icon: 'globe', color: '#818cf8', action: 'section', target: 'headlinesCardAnchor' },
        { id: 'surveillance', title: 'Surveillance', subtitle: 'Live CCTV & Satellite Uplinks', icon: 'satellite-dish', color: '#f59e0b', action: 'section', target: 'videoSection' },
        { id: 'audio', title: 'Audio & YT Music', subtitle: 'Sound Studio, Custom SFX & Music', icon: 'headphones', color: '#a855f7', action: 'window', target: 'winAudioHub' },
        { id: 'synth', title: 'Sonic Synth v5', subtitle: 'Poly-Synth, Sequencer & Pads', icon: 'wave-square', color: '#22d3ee', action: 'window', target: 'winSynth' },
        { id: 'tools', title: 'Unified Calc', subtitle: 'DMM Scope, Mortgage 3400, Units & Prog', icon: 'calculator', color: '#fbbf24', action: 'window', target: 'winCalc' },
        { id: 'arcade', title: 'Arcade & Paint', subtitle: 'Retro Sims & Cyber Paint Studio', icon: 'gamepad', color: '#f43f5e', action: 'window', target: 'winGames' }
    ];

    // --- A. 3D INTERACTIVE COMMAND LIBRARY INTEGRATION ---
    const worldMount = document.getElementById('world3dMount');
    const worldHud = document.getElementById('world3dHud');
    const toggle3dBtn = document.getElementById('toggle3dWalkBtn');
    const exit3dBtn = document.getElementById('exit3dWalkBtn');
    const w3dAudioBtn = document.getElementById('w3dAudioBtn');
    const w3dCrosshair = document.getElementById('w3dCrosshair');
    const w3dPrompt = document.getElementById('w3dInteractPrompt');
    const w3dPromptTitle = document.getElementById('w3dInteractTitle');
    const w3dPromptSub = document.getElementById('w3dInteractSub');
    const w3dPromptBtn = document.getElementById('w3dInteractBtn');
    const w3dCoords = document.getElementById('w3dCoords');
    const w3dZoneLabel = document.getElementById('w3dZoneLabel');
    const w3dRendererBadge = document.getElementById('w3dRendererBadge');
    const w3dCompass = document.getElementById('w3dCompass');
    const w3dHint = document.getElementById('w3dControlsHint');
    const w3dHintToggle = document.getElementById('w3dHintToggle');

    let activeNearbyStation = null;
    let is3dWalkMode = false;

    function set3dWalkMode(enable) {
        is3dWalkMode = !!enable;
        document.body.classList.toggle('mode-3d-walk', is3dWalkMode);
        document.body.classList.toggle('mode-hud', !is3dWalkMode);
        if (worldHud) worldHud.setAttribute('aria-hidden', String(!is3dWalkMode));
        if (toggle3dBtn) toggle3dBtn.classList.toggle('active', is3dWalkMode);

        if (is3dWalkMode) {
            window.CommandAudio?.playEvent?.('panelOpen');
            window.CommandWorld3D?.setPaused?.(false);
            window.CommandWorld3D?.enterWalkMode?.();
            window.__syncAmbientCinemaPlayback?.();
        } else {
            window.CommandAudio?.playEvent?.('panelClose');
            window.CommandWorld3D?.exitWalkMode?.();
            window.CommandWorld3D?.setPaused?.(true);
            window.__syncAmbientCinemaPlayback?.();
            if (document.pointerLockElement) {
                try { document.exitPointerLock(); } catch (e) {}
            }
            if (w3dPrompt) w3dPrompt.classList.remove('visible');
            if (w3dCrosshair) w3dCrosshair.classList.remove('locked');
        }
    }
    window.__toggle3dWalkMode = set3dWalkMode;

    function activateLibraryStation(station) {
        if (!station) return;
        if (soundEnabled) window.CommandAudio?.playEvent?.('stationActivate');
        if (document.pointerLockElement) {
            try { document.exitPointerLock(); } catch (e) {}
        }

        if (station.action === 'window') {
            toggleHoloWindow(station.target, true);
            return;
        }

        if (station.action === 'section') {
            set3dWalkMode(false);
            const targetEl = document.getElementById(station.target);
            if (targetEl) {
                if (targetEl.classList.contains('collapsed')) {
                    targetEl.classList.remove('collapsed');
                }
                const card = targetEl.closest('.saas-card') || targetEl;
                card.scrollIntoView({ behavior: 'smooth', block: 'start' });
                card.classList.add('station-highlight-pulse');
                setTimeout(() => card.classList.remove('station-highlight-pulse'), 1800);
            }
        }
    }

    if (w3dCompass) {
        w3dCompass.innerHTML = '';
        COMMAND_STATIONS.forEach(st => {
            const pill = document.createElement('button');
            pill.type = 'button';
            pill.className = 'w3d-station-pill';
            pill.dataset.stationId = st.id;
            pill.style.setProperty('--station-color', st.color);
            pill.innerHTML = `<i class="fa-solid fa-${st.icon}"></i><span>${st.title}</span>`;
            pill.addEventListener('click', () => {
                sfx.click();
                window.CommandWorld3D?.focusStation?.(st.id);
            });
            w3dCompass.appendChild(pill);
        });
    }

    w3dHintToggle?.addEventListener('click', () => {
        sfx.click();
        w3dHint?.classList.toggle('collapsed');
    });

    w3dPromptBtn?.addEventListener('click', () => {
        if (activeNearbyStation) activateLibraryStation(activeNearbyStation);
    });

    toggle3dBtn?.addEventListener('click', () => set3dWalkMode(!is3dWalkMode));
    exit3dBtn?.addEventListener('click', () => set3dWalkMode(false));
    w3dAudioBtn?.addEventListener('click', () => {
        if (document.pointerLockElement) {
            try { document.exitPointerLock(); } catch (e) {}
        }
        toggleHoloWindow('winAudioHub', true);
    });

    if (worldMount && window.CommandWorld3D?.init) {
        try {
            window.CommandWorld3D.init(worldMount, {
                stations: COMMAND_STATIONS,
                theme: savedTheme,
                startPaused: true,
                onStationActivate: (station) => activateLibraryStation(station),
                onStationProximity: (station) => {
                    const prevId = activeNearbyStation?.id || null;
                    const nextId = station?.id || null;
                    activeNearbyStation = station || null;
                    if (nextId && nextId !== prevId && is3dWalkMode && soundEnabled) {
                        window.CommandAudio?.playEvent?.('stationProximity');
                    }
                    if (w3dPrompt) {
                        if (station && is3dWalkMode) {
                            if (w3dPromptTitle) w3dPromptTitle.textContent = station.title;
                            if (w3dPromptSub) w3dPromptSub.textContent = station.subtitle || 'Press E or Click to Open';
                            w3dPrompt.classList.add('visible');
                        } else {
                            w3dPrompt.classList.remove('visible');
                        }
                    }
                    document.querySelectorAll('.w3d-station-pill').forEach(p => {
                        p.classList.toggle('nearby', p.dataset.stationId === nextId);
                    });
                },
                onFootstep: () => {
                    if (soundEnabled && is3dWalkMode) {
                        window.CommandAudio?.playEvent?.('footstep');
                    }
                },
                onPointerLockChange: (locked) => {
                    if (w3dCrosshair) w3dCrosshair.classList.toggle('locked', !!locked);
                },
                onTelemetry: (t) => {
                    if (!t) return;
                    if (w3dCoords && typeof t.x === 'number') {
                        w3dCoords.textContent = `X: ${t.x.toFixed(1)}   Y: ${t.y.toFixed(1)}   Z: ${t.z.toFixed(1)}`;
                    }
                    if (w3dZoneLabel && t.zone) w3dZoneLabel.textContent = t.zone;
                    if (w3dRendererBadge && t.renderer) {
                        w3dRendererBadge.textContent = t.fps ? `${t.renderer} • ${Math.round(t.fps)} FPS` : t.renderer;
                    }
                }
            });
            window.CommandWorld3D.setPaused?.(true);
        } catch (err) {
            console.warn('[CommandWorld3D] Initialization fallback:', err);
            if (w3dRendererBadge) w3dRendererBadge.textContent = '2D FALLBACK';
        }
    }

    // Audio-reactive pulse feed into 3D Library (only active in 3D Walk mode)
    (function feedAudioReactivityTo3D() {
        if (is3dWalkMode && window.CommandWorld3D?.setAudioReactivity) {
            let level = 0;
            if (window.CommandAudio?.getAudioLevel) {
                level = window.CommandAudio.getAudioLevel() || 0;
            }
            if (level < 0.02 && analyser) {
                const bins = new Uint8Array(analyser.frequencyBinCount);
                analyser.getByteFrequencyData(bins);
                let sum = 0;
                for (let i = 0; i < 16 && i < bins.length; i++) sum += bins[i];
                level = Math.min(1, (sum / (16 * 255)) * 1.4);
            }
            window.CommandWorld3D.setAudioReactivity(level);
        }
        requestAnimationFrame(feedAudioReactivityTo3D);
    })();

    // --- B. AUDIO STUDIO, CUSTOM SOUNDS & YOUTUBE MUSIC INTEGRATION ---
    const openAudioHubBtn = document.getElementById('openAudioHubBtn');
    const audioMasterMuteBtn = document.getElementById('audioMasterMuteBtn');
    const audioPackSelect = document.getElementById('audioPackSelect');
    const audioAmbientSelect = document.getElementById('audioAmbientSelect');
    const audioSfxVolume = document.getElementById('audioSfxVolume');
    const audioSfxVolVal = document.getElementById('audioSfxVolVal');
    const audioAmbientVolume = document.getElementById('audioAmbientVolume');
    const audioAmbientVolVal = document.getElementById('audioAmbientVolVal');
    const audioEventMapList = document.getElementById('audioEventMapList');
    const customDropzone = document.getElementById('customSoundDropzone');
    const customFileInput = document.getElementById('customSoundFileInput');
    const customSoundList = document.getElementById('customSoundList');

    openAudioHubBtn?.addEventListener('click', () => {
        sfx.theme();
        toggleHoloWindow('winAudioHub');
    });

    // Audio Hub Tab Switching (delegated for bulletproof single-active state)
    const audioHubTabsEl = document.getElementById('audioHubTabs');
    audioHubTabsEl?.addEventListener('click', (e) => {
        const tab = e.target.closest('.audio-hub-tab');
        if (!tab || !audioHubTabsEl.contains(tab)) return;
        sfx.click();
        audioHubTabsEl.querySelectorAll('.audio-hub-tab').forEach(t => {
            const isTarget = t === tab;
            t.classList.toggle('active', isTarget);
            t.setAttribute('aria-selected', String(isTarget));
            if (!isTarget) t.blur();
        });
        document.querySelectorAll('#winAudioHub .audio-hub-panel').forEach(p => p.classList.remove('active'));
        const targetMap = {
            lyria: 'audioPanelLyria',
            sounds: 'audioPanelSounds',
            custom: 'audioPanelCustom',
            youtube: 'audioPanelYoutube'
        };
        document.getElementById(targetMap[tab.dataset.atab])?.classList.add('active');
    });

    // --- B0. OMNI/VEO AMBIENT CINEMA BACKDROP CONTROLLER ---
    const ambientCinemaLayer = document.getElementById('ambientCinemaLayer');
    const ambientCinemaVideo = document.getElementById('ambientCinemaVideo');
    const cinemaBgToggle = document.getElementById('cinemaBgToggle');
    const cinemaBgLabel = document.getElementById('cinemaBgLabel');
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ambientCinemaEnabled = localStorage.getItem('lucas_ambient_cinema') !== 'off';

    function syncAmbientCinemaPlayback() {
        if (!ambientCinemaVideo) return;
        const shouldPlay = ambientCinemaEnabled && !is3dWalkMode && !prefersReducedMotion;
        if (shouldPlay) {
            const p = ambientCinemaVideo.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
            try { ambientCinemaVideo.pause(); } catch (e) {}
        }
    }
    window.__syncAmbientCinemaPlayback = syncAmbientCinemaPlayback;

    function applyAmbientCinemaState(enabled, persist = false) {
        ambientCinemaEnabled = !!enabled;
        document.body.classList.toggle('cinema-off', !ambientCinemaEnabled);
        cinemaBgToggle?.classList.toggle('active', ambientCinemaEnabled);
        cinemaBgToggle?.setAttribute('aria-pressed', String(ambientCinemaEnabled));
        if (cinemaBgLabel) cinemaBgLabel.textContent = ambientCinemaEnabled ? 'CINEMA' : 'CINEMA OFF';
        if (persist) {
            try { localStorage.setItem('lucas_ambient_cinema', ambientCinemaEnabled ? 'on' : 'off'); } catch (e) {}
        }
        syncAmbientCinemaPlayback();
    }

    if (ambientCinemaVideo && ambientCinemaLayer) {
        ambientCinemaLayer.classList.add('is-loading');
        ambientCinemaVideo.addEventListener('loadeddata', () => {
            ambientCinemaLayer.classList.remove('is-loading', 'is-error');
            syncAmbientCinemaPlayback();
        });
        ambientCinemaVideo.addEventListener('error', () => {
            ambientCinemaLayer.classList.remove('is-loading');
            ambientCinemaLayer.classList.add('is-error');
        });
        // Hydrate ambient video/poster from manifest if available
        fetch('assets/media-manifest.json')
            .then(r => (r.ok ? r.json() : null))
            .then(manifest => {
                const amb = manifest?.ambientVideo || manifest?.video;
                if (!amb) return;
                if (amb.poster && ambientCinemaVideo.getAttribute('poster') !== amb.poster) {
                    ambientCinemaVideo.poster = amb.poster;
                }
                const srcEl = ambientCinemaVideo.querySelector('source');
                if (amb.file && srcEl && srcEl.getAttribute('src') !== amb.file) {
                    srcEl.src = amb.file;
                    ambientCinemaVideo.load();
                }
            })
            .catch(() => {});
    }

    cinemaBgToggle?.addEventListener('click', () => {
        sfx.click();
        applyAmbientCinemaState(!ambientCinemaEnabled, true);
    });
    applyAmbientCinemaState(ambientCinemaEnabled, false);

    // --- B1. ONE-CLICK GEMINI STUDIO SFX TEST PADS ---
    const sfxPadGrid = document.getElementById('sfxPadGrid');
    const SFX_TEST_PADS = [
        { event: 'boot', label: 'Boot', icon: 'power-off' },
        { event: 'click', label: 'Click', icon: 'computer-mouse' },
        { event: 'hover', label: 'Hover', icon: 'hand-pointer' },
        { event: 'panelOpen', label: 'Open', icon: 'window-maximize' },
        { event: 'panelClose', label: 'Close', icon: 'window-minimize' },
        { event: 'stationActivate', label: 'Station', icon: 'satellite-dish' },
        { event: 'notification', label: 'Notify', icon: 'bell' },
        { event: 'theme', label: 'Theme', icon: 'wand-magic-sparkles' },
        { event: 'alarm', label: 'Alert', icon: 'triangle-exclamation' },
        { event: 'footstep', label: 'Step', icon: 'shoe-prints' }
    ];

    if (sfxPadGrid) {
        sfxPadGrid.innerHTML = '';
        SFX_TEST_PADS.forEach(pad => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sfx-pad-btn';
            btn.dataset.sfxEvent = pad.event;
            btn.title = `Audition ${pad.label} SFX`;
            btn.innerHTML = `<i class="fa-solid fa-${pad.icon}"></i><span>${pad.label}</span>`;
            btn.addEventListener('click', () => {
                if (window.CommandAudio?.playSfx) window.CommandAudio.playSfx(pad.event);
                else if (window.CommandAudio?.playEvent) window.CommandAudio.playEvent(pad.event);
                btn.classList.remove('is-triggered');
                void btn.offsetWidth;
                btn.classList.add('is-triggered');
                setTimeout(() => btn.classList.remove('is-triggered'), 260);
            });
            sfxPadGrid.appendChild(btn);
        });
    }

    audioMasterMuteBtn?.addEventListener('click', () => {
        soundToggle?.click();
    });

    let cachedCustomSounds = [];

    async function refreshCustomSoundsUI() {
        if (!window.CommandAudio?.listCustomSounds) return;
        try {
            cachedCustomSounds = await window.CommandAudio.listCustomSounds();
        } catch (e) {
            cachedCustomSounds = [];
        }

        if (customSoundList) {
            if (!cachedCustomSounds.length) {
                customSoundList.innerHTML = '<div class="audio-empty-state">No custom sounds uploaded yet. Drop an audio file above to get started.</div>';
            } else {
                customSoundList.innerHTML = '';
                cachedCustomSounds.forEach(item => {
                    const row = document.createElement('div');
                    row.className = 'custom-sound-row';
                    const durText = item.duration ? `${item.duration.toFixed(1)}s` : 'AUDIO';
                    row.innerHTML = `
                        <div class="custom-sound-meta">
                            <i class="fa-solid fa-music"></i>
                            <span class="custom-sound-name" title="${item.name}">${item.name}</span>
                            <small>${durText}</small>
                        </div>
                        <div class="custom-sound-actions">
                            <button type="button" class="action-btn-mini" data-cs-play="${item.id}" title="Preview Sound"><i class="fa-solid fa-play"></i></button>
                            <button type="button" class="action-btn-mini" data-cs-del="${item.id}" title="Delete Custom Sound"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    `;
                    row.querySelector('[data-cs-play]')?.addEventListener('click', () => {
                        window.CommandAudio?.playCustomSound?.(item.id);
                    });
                    row.querySelector('[data-cs-del]')?.addEventListener('click', async () => {
                        await window.CommandAudio?.deleteCustomSound?.(item.id);
                        await refreshCustomSoundsUI();
                    });
                    customSoundList.appendChild(row);
                });
            }
        }
        renderEventMappingUI();
    }

    function renderEventMappingUI() {
        if (!audioEventMapList || !window.CommandAudio) return;
        const events = window.CommandAudio.getEventNames?.() || [
            'click', 'hover', 'panelOpen', 'panelClose', 'footstep', 'stationProximity', 'stationActivate', 'notification', 'alarm', 'theme'
        ];
        const mappings = window.CommandAudio.getEventMappings?.() || {};
        const labels = {
            click: 'UI Click',
            hover: 'UI Hover',
            panelOpen: 'Panel Open',
            panelClose: 'Panel Close',
            footstep: '3D Footstep',
            stationProximity: '3D Station Near',
            stationActivate: '3D Station Open',
            notification: 'Notification',
            alarm: 'Alert / Alarm',
            theme: 'Theme Switch'
        };

        audioEventMapList.innerHTML = '';
        events.forEach(evName => {
            const row = document.createElement('div');
            row.className = 'audio-event-row';
            const currentCustomId = mappings[evName] || '';
            const optsHtml = [
                '<option value="">Built-in Pack Sound</option>',
                ...cachedCustomSounds.map(cs => `<option value="${cs.id}" ${cs.id === currentCustomId ? 'selected' : ''}>Custom: ${cs.name}</option>`)
            ].join('');

            row.innerHTML = `
                <span class="audio-event-label">${labels[evName] || evName}</span>
                <select class="audio-event-select" data-ev-map="${evName}">${optsHtml}</select>
                <button type="button" class="action-btn-mini audio-test-btn" data-ev-test="${evName}" title="Test Event Sound">
                    <i class="fa-solid fa-play"></i>
                </button>
            `;
            row.querySelector('[data-ev-map]')?.addEventListener('change', (e) => {
                window.CommandAudio?.mapEventToCustom?.(evName, e.target.value || null);
                window.CommandAudio?.playEvent?.(evName);
            });
            row.querySelector('[data-ev-test]')?.addEventListener('click', () => {
                window.CommandAudio?.playEvent?.(evName);
            });
            audioEventMapList.appendChild(row);
        });
    }

    if (window.CommandAudio) {
        try {
            window.CommandAudio.init?.();
            window.CommandAudio.setEnabled?.(soundEnabled);
            const initAudioState = window.CommandAudio.getState?.();
            if (initAudioState) {
                if (audioPackSelect && initAudioState.soundPack) audioPackSelect.value = initAudioState.soundPack;
                if (audioAmbientSelect && initAudioState.ambientMode) audioAmbientSelect.value = initAudioState.ambientMode;
                if (audioSfxVolume && typeof initAudioState.sfxVolume === 'number') {
                    const pct = Math.round(initAudioState.sfxVolume * 100);
                    audioSfxVolume.value = String(pct);
                    if (audioSfxVolVal) audioSfxVolVal.textContent = `${pct}%`;
                }
                if (audioAmbientVolume && typeof initAudioState.ambientVolume === 'number') {
                    const pct = Math.round(initAudioState.ambientVolume * 100);
                    audioAmbientVolume.value = String(pct);
                    if (audioAmbientVolVal) audioAmbientVolVal.textContent = `${pct}%`;
                }
            }
        } catch (e) {
            console.warn('[CommandAudio] init note:', e);
        }

        audioPackSelect?.addEventListener('change', (e) => {
            window.CommandAudio.setSoundPack?.(e.target.value);
            window.CommandAudio.playEvent?.('theme');
        });

        audioAmbientSelect?.addEventListener('change', (e) => {
            const mode = e.target.value;
            if (mode === 'off') window.CommandAudio.stopAmbient?.();
            else window.CommandAudio.startAmbient?.(mode);
        });

        audioSfxVolume?.addEventListener('input', (e) => {
            const val = Number(e.target.value);
            if (audioSfxVolVal) audioSfxVolVal.textContent = `${val}%`;
            window.CommandAudio.setSfxVolume?.(val / 100);
        });

        audioAmbientVolume?.addEventListener('input', (e) => {
            const val = Number(e.target.value);
            if (audioAmbientVolVal) audioAmbientVolVal.textContent = `${val}%`;
            window.CommandAudio.setAmbientVolume?.(val / 100);
        });

        async function handleCustomFiles(fileList) {
            if (!fileList || !fileList.length) return;
            for (const file of Array.from(fileList)) {
                try {
                    await window.CommandAudio.uploadCustomSound?.(file);
                } catch (err) {
                    console.warn('Custom sound upload failed:', err);
                }
            }
            window.CommandAudio.playEvent?.('notification');
            await refreshCustomSoundsUI();
        }

        customDropzone?.addEventListener('click', () => customFileInput?.click());
        customDropzone?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                customFileInput?.click();
            }
        });
        customDropzone?.addEventListener('dragover', (e) => {
            e.preventDefault();
            customDropzone.classList.add('dragover');
        });
        customDropzone?.addEventListener('dragleave', () => customDropzone.classList.remove('dragover'));
        customDropzone?.addEventListener('drop', (e) => {
            e.preventDefault();
            customDropzone.classList.remove('dragover');
            handleCustomFiles(e.dataTransfer?.files);
        });
        customFileInput?.addEventListener('change', (e) => {
            handleCustomFiles(e.target.files);
            e.target.value = '';
        });

        refreshCustomSoundsUI();
    }

    // --- C. YOUTUBE / YOUTUBE MUSIC EMBED + PERSISTENT MINI-DOCK ---
    const ytUrlInput = document.getElementById('ytUrlInput');
    const ytLoadBtn = document.getElementById('ytLoadBtn');
    const ytDockPinBtn = document.getElementById('ytDockPinBtn');
    const ytPresetChips = document.getElementById('ytPresetChips');
    const ytEmbedHost = document.getElementById('ytEmbedHost');
    const ytPlaceholder = document.getElementById('ytPlaceholder');
    const ytStatusLine = document.getElementById('ytStatusLine');
    const ytMiniDock = document.getElementById('ytMusicMiniDock');
    const ytMiniTitle = document.getElementById('ytMiniTitle');
    const ytMiniPlayerSlot = document.getElementById('ytMiniPlayerSlot');
    const ytMiniOpenHubBtn = document.getElementById('ytMiniOpenHubBtn');
    const ytMiniToggleBtn = document.getElementById('ytMiniToggleBtn');
    const ytMiniCloseBtn = document.getElementById('ytMiniCloseBtn');

    let activeYtIframe = null;
    let isYtDocked = false;

    function fallbackParseYouTube(raw) {
        const str = (raw || '').trim();
        if (!str) return { valid: false };
        const listMatch = str.match(/[?&]list=([a-zA-Z0-9_-]+)/);
        const vidMatch = str.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/) || (/^[a-zA-Z0-9_-]{11}$/.test(str) ? [str, str] : null);
        if (listMatch && vidMatch) {
            return { valid: true, type: 'playlist', videoId: vidMatch[1], listId: listMatch[1], embedUrl: `https://www.youtube.com/embed/${vidMatch[1]}?list=${listMatch[1]}&autoplay=1&rel=0`, label: 'YouTube Music Playlist' };
        }
        if (listMatch) {
            return { valid: true, type: 'playlist', listId: listMatch[1], embedUrl: `https://www.youtube.com/embed/videoseries?list=${listMatch[1]}&autoplay=1&rel=0`, label: 'YouTube Music Playlist' };
        }
        if (vidMatch) {
            return { valid: true, type: 'video', videoId: vidMatch[1], embedUrl: `https://www.youtube.com/embed/${vidMatch[1]}?autoplay=1&rel=0`, label: 'YouTube Track' };
        }
        return { valid: false };
    }

    function setYtDockState(docked) {
        isYtDocked = !!docked;
        if (!activeYtIframe) {
            ytMiniDock?.classList.remove('active');
            return;
        }
        if (isYtDocked) {
            ytMiniPlayerSlot?.appendChild(activeYtIframe);
            ytMiniDock?.classList.add('active');
            if (ytPlaceholder) {
                ytPlaceholder.style.display = 'flex';
                ytPlaceholder.querySelector('span').textContent = 'Playing in Floating Mini-Dock';
            }
        } else {
            if (ytPlaceholder) ytPlaceholder.style.display = 'none';
            ytEmbedHost?.appendChild(activeYtIframe);
            ytMiniDock?.classList.remove('active');
        }
    }

    function loadYouTubeMedia(rawInput, customLabel = null) {
        const parsed = window.CommandAudio?.parseYouTubeUrl?.(rawInput) || fallbackParseYouTube(rawInput);
        if (!parsed || !parsed.valid || !parsed.embedUrl) {
            if (ytStatusLine) ytStatusLine.textContent = 'Invalid YouTube / YouTube Music link. Paste a video URL, playlist URL, or 11-char ID.';
            return;
        }

        if (!activeYtIframe) {
            activeYtIframe = document.createElement('iframe');
            activeYtIframe.className = 'yt-embed-iframe';
            activeYtIframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            activeYtIframe.allowFullscreen = true;
            activeYtIframe.referrerPolicy = 'strict-origin-when-cross-origin';
        }
        activeYtIframe.src = parsed.embedUrl;

        const titleText = customLabel || parsed.label || 'YouTube Music';
        if (ytMiniTitle) ytMiniTitle.textContent = titleText;
        if (ytStatusLine) ytStatusLine.textContent = `NOW PLAYING // ${titleText}`;
        try { localStorage.setItem('lucas_yt_last_url', rawInput); } catch (e) {}

        window.CommandAudio?.setExternalActiveSound?.({
            type: 'youtube',
            title: titleText,
            subtitle: 'YouTube Music Stream',
            sourceLabel: 'YT MUSIC',
            playing: true
        });

        setYtDockState(isYtDocked);
        window.CommandAudio?.playEvent?.('notification');
    }

    const ytPresets = window.CommandAudio?.getYouTubePresets?.() || [
        { label: 'Lofi Girl Radio', url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk' },
        { label: 'Synthwave Radio', url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY' },
        { label: 'Ambient Study Library', url: 'https://www.youtube.com/watch?v=4oStw0r33so' },
        { label: 'Deep Space Focus', url: 'https://www.youtube.com/watch?v=S_MOd40zlYU' }
    ];

    if (ytPresetChips) {
        ytPresetChips.innerHTML = '';
        ytPresets.forEach(preset => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'yt-preset-chip';
            chip.innerHTML = `<i class="fa-solid fa-music"></i> ${preset.label}`;
            chip.addEventListener('click', () => {
                if (ytUrlInput) ytUrlInput.value = preset.url;
                loadYouTubeMedia(preset.url, preset.label);
            });
            ytPresetChips.appendChild(chip);
        });
    }

    const savedYtUrl = localStorage.getItem('lucas_yt_last_url');
    if (savedYtUrl && ytUrlInput) ytUrlInput.value = savedYtUrl;

    ytLoadBtn?.addEventListener('click', () => loadYouTubeMedia(ytUrlInput?.value || ''));
    ytUrlInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            loadYouTubeMedia(ytUrlInput.value);
        }
    });
    ytDockPinBtn?.addEventListener('click', () => {
        if (!activeYtIframe && ytUrlInput?.value) {
            loadYouTubeMedia(ytUrlInput.value);
        }
        setYtDockState(!isYtDocked);
    });
    ytMiniOpenHubBtn?.addEventListener('click', () => {
        setYtDockState(false);
        toggleHoloWindow('winAudioHub', true);
        document.querySelector('#audioHubTabs [data-atab="youtube"]')?.click();
    });
    ytMiniToggleBtn?.addEventListener('click', () => {
        ytMiniDock?.classList.toggle('collapsed');
        const icon = ytMiniToggleBtn.querySelector('i');
        if (icon) {
            icon.className = ytMiniDock?.classList.contains('collapsed')
                ? 'fa-solid fa-chevron-up'
                : 'fa-solid fa-chevron-down';
        }
    });
    ytMiniCloseBtn?.addEventListener('click', () => {
        if (activeYtIframe) {
            activeYtIframe.src = 'about:blank';
            activeYtIframe.remove();
            activeYtIframe = null;
        }
        isYtDocked = false;
        ytMiniDock?.classList.remove('active');
        if (ytPlaceholder) {
            ytPlaceholder.style.display = 'flex';
            ytPlaceholder.querySelector('span').textContent = 'Ready for YouTube & YouTube Music';
        }
        if (ytStatusLine) ytStatusLine.textContent = 'Player stopped.';
        window.CommandAudio?.clearExternalActiveSound?.();
    });

    // --- D. UNIFIED CALCULATOR MODE SWITCHER, CONVERTER PRESETS & PROGRAMMER ---
    const ucalcPanelMap = {
        dmm: 'ucalcPanelDmm',
        mortgage: 'ucalcPanelMortgage',
        converter: 'ucalcPanelConverter',
        prog: 'ucalcPanelProg'
    };

    function switchUnifiedCalcMode(mode = 'dmm') {
        const safeMode = ucalcPanelMap[mode] ? mode : 'dmm';
        document.querySelectorAll('#ucalcModeBar .ucalc-mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.cmode === safeMode);
        });
        Object.entries(ucalcPanelMap).forEach(([k, id]) => {
            document.getElementById(id)?.classList.toggle('active', k === safeMode);
        });
    }

    window.__openUnifiedCalc = (mode = 'dmm') => {
        toggleHoloWindow('winCalc', true);
        switchUnifiedCalcMode(mode);
    };

    document.querySelectorAll('#ucalcModeBar .ucalc-mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            switchUnifiedCalcMode(btn.dataset.cmode);
        });
    });

    document.querySelectorAll('.ucalc-conv-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            sfx.click();
            const valEl = document.getElementById('convValue');
            const typeEl = document.getElementById('convType');
            if (valEl && chip.dataset.cval) valEl.value = chip.dataset.cval;
            if (typeEl && chip.dataset.ctype) typeEl.value = chip.dataset.ctype;
            valEl?.dispatchEvent(new Event('input', { bubbles: true }));
        });
    });

    // Programmer Base & Bitwise Converter
    const progDec = document.getElementById('progDecInput');
    const progHex = document.getElementById('progHexInput');
    const progBin = document.getElementById('progBinInput');
    const progOct = document.getElementById('progOctInput');
    let progVal = 255;

    function syncProgInputs(val, skipEl = null) {
        const n = Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0;
        progVal = n;
        if (progDec && skipEl !== progDec) progDec.value = n.toString(10);
        if (progHex && skipEl !== progHex) progHex.value = n.toString(16).toUpperCase();
        if (progBin && skipEl !== progBin) progBin.value = n.toString(2);
        if (progOct && skipEl !== progOct) progOct.value = n.toString(8);
    }

    progDec?.addEventListener('input', () => {
        const clean = progDec.value.replace(/[^0-9]/g, '');
        syncProgInputs(clean ? parseInt(clean, 10) : 0, progDec);
    });
    progHex?.addEventListener('input', () => {
        const clean = progHex.value.replace(/[^0-9a-fA-F]/g, '');
        syncProgInputs(clean ? parseInt(clean, 16) : 0, progHex);
    });
    progBin?.addEventListener('input', () => {
        const clean = progBin.value.replace(/[^01]/g, '');
        syncProgInputs(clean ? parseInt(clean, 2) : 0, progBin);
    });
    progOct?.addEventListener('input', () => {
        const clean = progOct.value.replace(/[^0-7]/g, '');
        syncProgInputs(clean ? parseInt(clean, 8) : 0, progOct);
    });

    document.querySelectorAll('.prog-op-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sfx.click();
            const op = btn.dataset.pop;
            if (op === 'shl') syncProgInputs((progVal << 1) >>> 0);
            else if (op === 'shr') syncProgInputs(progVal >>> 1);
            else if (op === 'not') syncProgInputs((~progVal) & 0xFFFF);
            else if (op === 'ff') syncProgInputs(255);
            else if (op === 'clr') syncProgInputs(0);
        });
    });

    // --- E. ACTIVE SOUND INDICATOR, GEMINI LYRIA STUDIO & SKINNED MUSIC PLAYER POPUP ---
    const activeSoundPillGroup = document.getElementById('activeSoundPillGroup');
    const headerQuickPlayBtn = document.getElementById('headerQuickPlayBtn');
    const activeSoundPill = document.getElementById('activeSoundPill');
    const activeSoundCover = document.getElementById('activeSoundCover');
    const activeSoundTitle = document.getElementById('activeSoundTitle');
    const activeSoundSource = document.getElementById('activeSoundSource');
    const w3dActiveSoundPill = document.getElementById('w3dActiveSoundPill');
    const w3dActiveSoundTitle = document.getElementById('w3dActiveSoundTitle');

    // Audio Hub Lyria Studio elements
    const winAudioHub = document.getElementById('winAudioHub');
    const lyriaHeroDeck = document.getElementById('lyriaHeroDeck');
    const hubLyriaCoverStage = document.getElementById('hubLyriaCoverStage');
    const hubLyriaCover = document.getElementById('hubLyriaCover');
    const hubLyriaModelBadge = document.getElementById('hubLyriaModelBadge');
    const hubLyriaMoodBadge = document.getElementById('hubLyriaMoodBadge');
    const hubLyriaTitle = document.getElementById('hubLyriaTitle');
    const hubLyriaSubtitle = document.getElementById('hubLyriaSubtitle');
    const hubLyriaVisCanvas = document.getElementById('hubLyriaVisualizer');
    const hubTimeCurrent = document.getElementById('hubTimeCurrent');
    const hubTimeDuration = document.getElementById('hubTimeDuration');
    const hubSeekBar = document.getElementById('hubSeekBar');
    const hubShuffleBtn = document.getElementById('hubShuffleBtn');
    const hubPrevBtn = document.getElementById('hubPrevBtn');
    const hubPlayPauseBtn = document.getElementById('hubPlayPauseBtn');
    const hubNextBtn = document.getElementById('hubNextBtn');
    const hubLoopBtn = document.getElementById('hubLoopBtn');
    const hubMusicVolume = document.getElementById('hubMusicVolume');
    const hubMusicVolVal = document.getElementById('hubMusicVolVal');
    const hubLyriaCount = document.getElementById('hubLyriaCount');
    const hubLyriaTrackList = document.getElementById('hubLyriaTrackList');

    // Skinned Music Player Popup elements
    const mpPopup = document.getElementById('musicPlayerPopup');
    const mpCompactBtn = document.getElementById('mpCompactBtn');
    const mpOpenStudioBtn = document.getElementById('mpOpenStudioBtn');
    const mpDiscWrap = document.getElementById('mpDiscWrap');
    const mpCoverArt = document.getElementById('mpCoverArt');
    const mpHoloDisc = document.getElementById('mpHoloDisc');
    const mpSourceBadge = document.getElementById('mpSourceBadge');
    const mpMoodTag = document.getElementById('mpMoodTag');
    const mpTrackTitle = document.getElementById('mpTrackTitle');
    const mpTrackSubtitle = document.getElementById('mpTrackSubtitle');
    const mpVisCanvas = document.getElementById('mpVisualizerCanvas');
    const mpTimeCurrent = document.getElementById('mpTimeCurrent');
    const mpTimeDuration = document.getElementById('mpTimeDuration');
    const mpSeekBar = document.getElementById('mpSeekBar');
    const mpShuffleBtn = document.getElementById('mpShuffleBtn');
    const mpPrevBtn = document.getElementById('mpPrevBtn');
    const mpPlayPauseBtn = document.getElementById('mpPlayPauseBtn');
    const mpNextBtn = document.getElementById('mpNextBtn');
    const mpLoopBtn = document.getElementById('mpLoopBtn');
    const mpStopBtn = document.getElementById('mpStopBtn');
    const mpMuteBtn = document.getElementById('mpMuteBtn');
    const mpVolumeSlider = document.getElementById('mpVolumeSlider');
    const mpVolumeVal = document.getElementById('mpVolumeVal');
    const mpLyriaQueue = document.getElementById('mpLyriaQueue');
    const mpCustomQueue = document.getElementById('mpCustomQueue');
    const mpQuickUploadBtn = document.getElementById('mpQuickUploadBtn');
    const mpYtUrlInput = document.getElementById('mpYtUrlInput');
    const mpYtLoadBtn = document.getElementById('mpYtLoadBtn');
    const mpYtPresets = document.getElementById('mpYtPresets');
    const mpYtSlot = document.getElementById('mpYtSlot');
    const mpAmbientGrid = document.getElementById('mpAmbientGrid');

    const FALLBACK_LYRIA_TRACKS = [
        {
            id: 'command-horizon',
            title: 'Command Horizon',
            subtitle: 'Atmospheric command deck chill & cinematic synth pads',
            mood: 'Atmospheric Chill',
            model: 'lyria-3.5',
            file: 'assets/music/command-horizon.mp3',
            cover: 'assets/images/cover-horizon.jpg',
            durationSec: 171.26
        },
        {
            id: 'neon-overdrive',
            title: 'Neon Overdrive',
            subtitle: 'Sleek cyber synthwave groove with crisp arpeggios',
            mood: 'Cyber Synthwave',
            model: 'lyria-3.5',
            file: 'assets/music/neon-overdrive.mp3',
            cover: 'assets/images/cover-overdrive.jpg',
            durationSec: 172.83
        },
        {
            id: 'orbital-zen',
            title: 'Orbital Zen',
            subtitle: 'Tranquil deep-space focus ambient & glass harmonics',
            mood: 'Deep Space Focus',
            model: 'lyria-3.5',
            file: 'assets/music/orbital-zen.mp3',
            cover: 'assets/images/cover-zen.jpg',
            durationSec: 172.09
        },
        {
            id: 'quantum-pulse',
            title: 'Quantum Pulse',
            subtitle: 'Energetic futuristic electronic & sci-fi lo-fi beat',
            mood: 'Sci-Fi Electronic',
            model: 'lyria-3.5',
            file: 'assets/music/quantum-pulse.mp3',
            cover: 'assets/images/cover-pulse.jpg',
            durationSec: 171.23
        }
    ];

    function getLyriaTracks() {
        const list = window.CommandAudio?.getBuiltinTracks?.();
        return (Array.isArray(list) && list.length) ? list : FALLBACK_LYRIA_TRACKS;
    }

    // Graceful cover image error fallbacks (no broken image icons)
    hubLyriaCover?.addEventListener('error', () => {
        hubLyriaCoverStage?.classList.add('img-error');
    });
    hubLyriaCover?.addEventListener('load', () => {
        hubLyriaCoverStage?.classList.remove('img-error');
    });
    activeSoundCover?.addEventListener('error', () => {
        activeSoundCover.hidden = true;
    });
    mpCoverArt?.addEventListener('error', () => {
        mpCoverArt.hidden = true;
        mpDiscWrap?.classList.remove('has-cover');
    });

    function formatTrackTime(sec) {
        if (!Number.isFinite(sec) || sec <= 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    function openMusicPlayerPopup() {
        if (document.pointerLockElement) {
            try { document.exitPointerLock(); } catch (e) {}
        }
        toggleHoloWindow('musicPlayerPopup', true);
        renderLyriaPlaylists();
        renderMusicPlayerQueue();
    }

    function triggerUnifiedPlayPause() {
        if (!window.CommandAudio) return;
        const activeState = window.CommandAudio.getActiveSoundState?.();
        const playerState = window.CommandAudio.getPlayerState?.();
        const hasLoadedTrack = !!(playerState?.currentId || playerState?.trackId || activeState?.active);
        if (!hasLoadedTrack) {
            const tracks = getLyriaTracks();
            if (tracks.length && window.CommandAudio.playBuiltinTrack) {
                window.CommandAudio.playBuiltinTrack(tracks[0].id);
                return;
            }
            if (cachedCustomSounds.length && window.CommandAudio.playCustomSound) {
                window.CommandAudio.playCustomSound(cachedCustomSounds[0].id);
                return;
            }
        }
        window.CommandAudio.togglePlayPause?.();
    }

    function triggerUnifiedPrev() {
        if (window.CommandAudio?.prevTrack) window.CommandAudio.prevTrack();
        else window.CommandAudio?.prevCustomTrack?.();
    }

    function triggerUnifiedNext() {
        if (window.CommandAudio?.nextTrack) window.CommandAudio.nextTrack();
        else window.CommandAudio?.nextCustomTrack?.();
    }

    function syncMusicVolumeUI(pct) {
        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        if (hubMusicVolume) hubMusicVolume.value = String(clamped);
        if (hubMusicVolVal) hubMusicVolVal.textContent = `${clamped}%`;
        if (mpVolumeSlider) mpVolumeSlider.value = String(clamped);
        if (mpVolumeVal) mpVolumeVal.textContent = `${clamped}%`;
    }

    function setUnifiedMusicVolume(pct) {
        syncMusicVolumeUI(pct);
        const v = Math.max(0, Math.min(1, pct / 100));
        if (window.CommandAudio?.setMusicVolume) window.CommandAudio.setMusicVolume(v);
        else window.CommandAudio?.setCustomVolume?.(v);
    }

    function seekUnified(pct) {
        if (window.CommandAudio?.seek) {
            window.CommandAudio.seek(pct);
            return;
        }
        const st = window.CommandAudio?.getActiveSoundState?.();
        if (st && st.duration > 0) {
            window.CommandAudio?.seekCustomSound?.((pct / 100) * st.duration);
        }
    }

    headerQuickPlayBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerUnifiedPlayPause();
    });
    activeSoundPill?.addEventListener('click', openMusicPlayerPopup);
    w3dActiveSoundPill?.addEventListener('click', openMusicPlayerPopup);

    mpCompactBtn?.addEventListener('click', () => {
        sfx.click();
        mpPopup?.classList.toggle('mp-compact');
    });
    mpOpenStudioBtn?.addEventListener('click', () => {
        sfx.click();
        toggleHoloWindow('winAudioHub', true);
    });
    mpQuickUploadBtn?.addEventListener('click', () => {
        customFileInput?.click();
    });

    // Skinned Music Player Mode Tabs
    document.querySelectorAll('#mpModeTabs .mp-mode-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            sfx.click();
            const target = tab.dataset.mptab;
            document.querySelectorAll('#mpModeTabs .mp-mode-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('#musicPlayerPopup .mp-panel').forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            const map = {
                lyria: 'mpPanelLyria',
                custom: 'mpPanelCustom',
                youtube: 'mpPanelYoutube',
                ambient: 'mpPanelAmbient'
            };
            document.getElementById(map[target])?.classList.add('active');
            if (target === 'youtube' && activeYtIframe && mpYtSlot && !isYtDocked) {
                mpYtSlot.appendChild(activeYtIframe);
            }
        });
    });

    // Render Gemini Lyria Originals Playlists (both Audio Hub Studio & Skinned Popup)
    function renderLyriaPlaylists() {
        const tracks = getLyriaTracks();
        const playerState = window.CommandAudio?.getPlayerState?.() || {};
        const activeId = playerState.currentId || playerState.trackId || null;
        const isPlaying = !!playerState.playing;

        if (hubLyriaCount) {
            hubLyriaCount.textContent = `${tracks.length} TRACK${tracks.length === 1 ? '' : 'S'}`;
        }

        if (hubLyriaTrackList) {
            hubLyriaTrackList.innerHTML = '';
            tracks.forEach(track => {
                const isActive = activeId === track.id;
                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'lyria-track-card' + (isActive ? ' active' : '');
                const durLabel = track.durationSec > 0 ? formatTrackTime(track.durationSec) : 'LYRIA';
                const playIcon = isActive && isPlaying ? 'fa-pause' : 'fa-play';
                card.innerHTML = `
                    <div class="lyria-thumb-wrap">
                        <img src="${track.cover || ''}" alt="" loading="lazy" onerror="this.style.opacity='0'">
                        <span class="lyria-thumb-play"><i class="fa-solid ${playIcon}"></i></span>
                    </div>
                    <div class="lyria-track-card-meta">
                        <span class="lyria-track-card-title">${track.title || track.name}</span>
                        <div class="lyria-track-card-sub">
                            <span class="lyria-card-mood">${track.mood || 'Original'}</span>
                            <span class="lyria-card-dur">${durLabel}</span>
                        </div>
                    </div>
                `;
                card.addEventListener('click', () => {
                    if (isActive && window.CommandAudio?.togglePlayPause) {
                        window.CommandAudio.togglePlayPause();
                    } else if (window.CommandAudio?.playBuiltinTrack) {
                        window.CommandAudio.playBuiltinTrack(track.id);
                    }
                });
                hubLyriaTrackList.appendChild(card);
            });
        }

        if (mpLyriaQueue) {
            mpLyriaQueue.innerHTML = '';
            tracks.forEach(track => {
                const isActive = activeId === track.id;
                const row = document.createElement('button');
                row.type = 'button';
                row.className = 'mp-queue-item' + (isActive ? ' active' : '');
                const durLabel = track.durationSec > 0 ? formatTrackTime(track.durationSec) : 'LYRIA';
                row.innerHTML = `
                    <img class="mp-queue-thumb" src="${track.cover || ''}" alt="" loading="lazy" onerror="this.style.display='none'">
                    <div class="mp-queue-text">
                        <span class="mp-queue-name" title="${track.title || track.name}">${track.title || track.name}</span>
                        <span class="mp-queue-mood">${track.mood || 'Lyria 3.5'}</span>
                    </div>
                    <span class="mp-queue-dur">${durLabel}</span>
                `;
                row.addEventListener('click', () => {
                    if (isActive && window.CommandAudio?.togglePlayPause) {
                        window.CommandAudio.togglePlayPause();
                    } else if (window.CommandAudio?.playBuiltinTrack) {
                        window.CommandAudio.playBuiltinTrack(track.id);
                    }
                });
                mpLyriaQueue.appendChild(row);
            });
        }
    }

    // Wire Audio Hub Lyria Studio Transport Controls
    hubPlayPauseBtn?.addEventListener('click', triggerUnifiedPlayPause);
    hubPrevBtn?.addEventListener('click', triggerUnifiedPrev);
    hubNextBtn?.addEventListener('click', triggerUnifiedNext);
    hubLoopBtn?.addEventListener('click', () => {
        const next = !hubLoopBtn.classList.contains('active');
        hubLoopBtn.classList.toggle('active', next);
        mpLoopBtn?.classList.toggle('active', next);
        window.CommandAudio?.setLoop?.(next);
    });
    hubShuffleBtn?.addEventListener('click', () => {
        const next = !hubShuffleBtn.classList.contains('active');
        hubShuffleBtn.classList.toggle('active', next);
        mpShuffleBtn?.classList.toggle('active', next);
        window.CommandAudio?.setShuffle?.(next);
    });
    hubSeekBar?.addEventListener('input', (e) => seekUnified(Number(e.target.value)));
    hubMusicVolume?.addEventListener('input', (e) => setUnifiedMusicVolume(Number(e.target.value)));

    // Populate Music Player YouTube Presets
    if (mpYtPresets) {
        mpYtPresets.innerHTML = '';
        ytPresets.forEach(preset => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'yt-preset-chip';
            chip.innerHTML = `<i class="fa-solid fa-music"></i> ${preset.label}`;
            chip.addEventListener('click', () => {
                if (mpYtUrlInput) mpYtUrlInput.value = preset.url;
                if (ytUrlInput) ytUrlInput.value = preset.url;
                loadYouTubeMedia(preset.url, preset.label);
                if (activeYtIframe && mpYtSlot && !isYtDocked) {
                    mpYtSlot.appendChild(activeYtIframe);
                }
            });
            mpYtPresets.appendChild(chip);
        });
    }

    mpYtLoadBtn?.addEventListener('click', () => {
        const raw = mpYtUrlInput?.value || '';
        if (ytUrlInput) ytUrlInput.value = raw;
        loadYouTubeMedia(raw);
        if (activeYtIframe && mpYtSlot && !isYtDocked) {
            mpYtSlot.appendChild(activeYtIframe);
        }
    });
    mpYtUrlInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            mpYtLoadBtn?.click();
        }
    });

    // Populate Ambient Soundscapes Grid in Music Player
    const ambientPresets = [
        { id: 'rain', label: 'Library Rain', icon: 'cloud-rain' },
        { id: 'bridge', label: 'Bridge Hum', icon: 'satellite-dish' },
        { id: 'space', label: 'Deep Space', icon: 'meteor' },
        { id: 'harmonic', label: 'Harmonic Pad', icon: 'wave-square' },
        { id: 'off', label: 'Ambient Off', icon: 'volume-xmark' }
    ];
    if (mpAmbientGrid) {
        mpAmbientGrid.innerHTML = '';
        ambientPresets.forEach(amb => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'mp-ambient-card';
            card.dataset.ambId = amb.id;
            card.innerHTML = `<i class="fa-solid fa-${amb.icon}"></i><span>${amb.label}</span>`;
            card.addEventListener('click', () => {
                if (audioAmbientSelect) audioAmbientSelect.value = amb.id;
                if (amb.id === 'off') window.CommandAudio?.stopAmbient?.();
                else window.CommandAudio?.startAmbient?.(amb.id);
                mpAmbientGrid.querySelectorAll('.mp-ambient-card').forEach(c => {
                    c.classList.toggle('active', c.dataset.ambId === amb.id && amb.id !== 'off');
                });
            });
            mpAmbientGrid.appendChild(card);
        });
    }

    function renderMusicPlayerQueue() {
        if (!mpCustomQueue) return;
        const playerState = window.CommandAudio?.getPlayerState?.() || {};
        if (!cachedCustomSounds.length) {
            mpCustomQueue.innerHTML = '<div class="audio-empty-state">No custom tracks yet. Click "Add Tracks" to load MP3/WAV/OGG files.</div>';
            return;
        }
        mpCustomQueue.innerHTML = '';
        cachedCustomSounds.forEach(item => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'mp-queue-item' + (playerState.currentId === item.id ? ' active' : '');
            row.innerHTML = `
                <i class="fa-solid fa-music"></i>
                <span class="mp-queue-name" title="${item.name}">${item.name}</span>
                <span class="mp-queue-dur">${item.duration ? formatTrackTime(item.duration) : '--:--'}</span>
            `;
            row.addEventListener('click', () => {
                window.CommandAudio?.playCustomSound?.(item.id);
            });
            mpCustomQueue.appendChild(row);
        });
    }

    // Hook refreshCustomSoundsUI to also refresh Music Player Queue
    const _origRefreshCustom = refreshCustomSoundsUI;
    refreshCustomSoundsUI = async function () {
        await _origRefreshCustom();
        renderMusicPlayerQueue();
    };
    renderLyriaPlaylists();
    renderMusicPlayerQueue();

    // Music Player Transport Controls
    mpPlayPauseBtn?.addEventListener('click', triggerUnifiedPlayPause);
    mpPrevBtn?.addEventListener('click', triggerUnifiedPrev);
    mpNextBtn?.addEventListener('click', triggerUnifiedNext);
    mpStopBtn?.addEventListener('click', () => {
        if (window.CommandAudio?.stopTrack) window.CommandAudio.stopTrack();
        else window.CommandAudio?.stopCustomSound?.();
        window.CommandAudio?.stopAmbient?.();
        if (activeYtIframe) ytMiniCloseBtn?.click();
    });
    mpLoopBtn?.addEventListener('click', () => {
        const next = !mpLoopBtn.classList.contains('active');
        mpLoopBtn.classList.toggle('active', next);
        hubLoopBtn?.classList.toggle('active', next);
        window.CommandAudio?.setLoop?.(next);
    });
    mpShuffleBtn?.addEventListener('click', () => {
        const next = !mpShuffleBtn.classList.contains('active');
        mpShuffleBtn.classList.toggle('active', next);
        hubShuffleBtn?.classList.toggle('active', next);
        window.CommandAudio?.setShuffle?.(next);
    });
    mpSeekBar?.addEventListener('input', (e) => seekUnified(Number(e.target.value)));
    mpVolumeSlider?.addEventListener('input', (e) => setUnifiedMusicVolume(Number(e.target.value)));
    mpMuteBtn?.addEventListener('click', () => {
        soundToggle?.click();
        const icon = mpMuteBtn.querySelector('i');
        if (icon) icon.className = soundEnabled ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
    });

    // Active Sound State Telemetry Sync (Header Pill + Audio Hub Lyria Studio + Skinned Popup)
    function applyActiveSoundUI(st) {
        const playerSt = window.CommandAudio?.getPlayerState?.() || {};
        const tracks = getLyriaTracks();
        const isPlaying = !!(st && st.active && st.playing !== false);
        const title = (st && st.active && st.title) ? st.title : (playerSt.trackName || 'LYRIA READY');
        const srcLabel = (st && st.active && st.sourceLabel) ? st.sourceLabel : 'GEMINI AUDIO';
        const activeCover = (st && st.cover) || playerSt.cover || '';
        const activeMood = (st && st.mood) || playerSt.mood || '';

        // Header Pill + Quick Play
        activeSoundPillGroup?.classList.toggle('is-playing', isPlaying);
        activeSoundPill?.classList.toggle('is-playing', isPlaying);
        if (headerQuickPlayBtn) {
            const hIcon = headerQuickPlayBtn.querySelector('i');
            if (hIcon) hIcon.className = isPlaying ? 'fa-solid fa-pause' : 'fa-solid fa-play';
        }
        if (activeSoundCover) {
            if (activeCover) {
                if (activeSoundCover.getAttribute('src') !== activeCover) activeSoundCover.src = activeCover;
                activeSoundCover.hidden = false;
            } else {
                activeSoundCover.hidden = true;
            }
        }
        if (activeSoundTitle) activeSoundTitle.textContent = title;
        if (activeSoundSource) activeSoundSource.textContent = srcLabel;

        // 3D HUD Pill
        w3dActiveSoundPill?.classList.toggle('is-playing', isPlaying);
        if (w3dActiveSoundTitle) w3dActiveSoundTitle.textContent = isPlaying ? title : 'STANDBY';

        // Skinned Music Player Popup
        mpHoloDisc?.classList.toggle('spinning', isPlaying);
        if (mpCoverArt && mpDiscWrap) {
            if (activeCover) {
                if (mpCoverArt.getAttribute('src') !== activeCover) mpCoverArt.src = activeCover;
                mpCoverArt.hidden = false;
                mpDiscWrap.classList.add('has-cover');
            } else {
                mpCoverArt.hidden = true;
                mpDiscWrap.classList.remove('has-cover');
            }
        }
        if (mpSourceBadge) mpSourceBadge.textContent = isPlaying ? srcLabel : 'LYRIA 3.5';
        if (mpMoodTag) {
            if (activeMood) {
                mpMoodTag.textContent = activeMood;
                mpMoodTag.hidden = false;
            } else {
                mpMoodTag.hidden = true;
            }
        }
        if (mpTrackTitle) mpTrackTitle.textContent = isPlaying ? title : (playerSt.trackName || 'Ready to Play');
        if (mpTrackSubtitle) mpTrackSubtitle.textContent = (st && st.subtitle) ? st.subtitle : 'Gemini Lyria Originals • Custom • YouTube • Ambient';

        if (mpPlayPauseBtn) {
            mpPlayPauseBtn.classList.toggle('is-playing', isPlaying);
            const icon = mpPlayPauseBtn.querySelector('i');
            if (icon) icon.className = isPlaying ? 'fa-solid fa-pause' : 'fa-solid fa-play';
        }

        // Audio Hub Lyria Hero Deck
        const featuredTrack = tracks.find(t => t.id === (playerSt.currentId || st?.trackId)) || tracks[0];
        const hubPlaying = isPlaying && (playerSt.isBuiltin || st?.isBuiltin || st?.sourceLabel === 'LYRIA 3.5' || playerSt.source === 'lyria' || isPlaying);
        lyriaHeroDeck?.classList.toggle('is-playing', hubPlaying);
        hubLyriaCoverStage?.classList.toggle('is-playing', hubPlaying);
        const heroCover = activeCover || featuredTrack?.cover || '';
        if (hubLyriaCover && heroCover && hubLyriaCover.getAttribute('src') !== heroCover) {
            hubLyriaCover.src = heroCover;
        }
        if (hubLyriaModelBadge) {
            const modelTxt = (st?.model || playerSt.model || featuredTrack?.model || 'lyria-3.5').toUpperCase();
            hubLyriaModelBadge.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> ${modelTxt}`;
        }
        if (hubLyriaMoodBadge) {
            hubLyriaMoodBadge.textContent = (activeMood || featuredTrack?.mood || 'ORIGINAL').toUpperCase();
        }
        if (hubLyriaTitle) {
            hubLyriaTitle.textContent = (playerSt.currentTrack?.title || (isPlaying && st?.title) || featuredTrack?.title || 'Command Horizon');
        }
        if (hubLyriaSubtitle) {
            hubLyriaSubtitle.textContent = (playerSt.currentTrack?.subtitle || (isPlaying && st?.subtitle) || featuredTrack?.subtitle || 'Gemini Lyria Originals');
        }
        if (hubPlayPauseBtn) {
            hubPlayPauseBtn.classList.toggle('is-playing', isPlaying);
            const icon = hubPlayPauseBtn.querySelector('i');
            if (icon) icon.className = isPlaying ? 'fa-solid fa-pause' : 'fa-solid fa-play';
        }

        if (st && typeof st.loop === 'boolean') {
            mpLoopBtn?.classList.toggle('active', st.loop);
            hubLoopBtn?.classList.toggle('active', st.loop);
        }
        if (st && typeof st.shuffle === 'boolean') {
            mpShuffleBtn?.classList.toggle('active', st.shuffle);
            hubShuffleBtn?.classList.toggle('active', st.shuffle);
        }

        const dur = (st && st.duration > 0) ? st.duration : (playerSt.duration || 0);
        const cur = (st && st.duration > 0) ? (st.currentTime || 0) : (playerSt.currentTime || 0);
        if (dur > 0) {
            const pct = Math.min(100, (cur / dur) * 100);
            if (mpTimeCurrent) mpTimeCurrent.textContent = formatTrackTime(cur);
            if (mpTimeDuration) mpTimeDuration.textContent = formatTrackTime(dur);
            if (mpSeekBar) mpSeekBar.value = pct;
            if (hubTimeCurrent) hubTimeCurrent.textContent = formatTrackTime(cur);
            if (hubTimeDuration) hubTimeDuration.textContent = formatTrackTime(dur);
            if (hubSeekBar) hubSeekBar.value = pct;
        } else {
            if (mpTimeCurrent) mpTimeCurrent.textContent = isPlaying ? 'LIVE' : '0:00';
            if (mpTimeDuration) mpTimeDuration.textContent = isPlaying ? '∞' : '0:00';
            if (mpSeekBar) mpSeekBar.value = isPlaying ? 100 : 0;
            if (hubTimeCurrent) hubTimeCurrent.textContent = isPlaying ? 'LIVE' : '0:00';
            if (hubTimeDuration) hubTimeDuration.textContent = isPlaying ? '∞' : (featuredTrack?.durationSec ? formatTrackTime(featuredTrack.durationSec) : '0:00');
            if (hubSeekBar) hubSeekBar.value = isPlaying ? 100 : 0;
        }

        renderLyriaPlaylists();
        renderMusicPlayerQueue();
    }

    if (window.CommandAudio?.getMusicVolume) {
        syncMusicVolumeUI(window.CommandAudio.getMusicVolume() * 100);
    }

    if (window.CommandAudio?.onActiveSoundChange) {
        window.CommandAudio.onActiveSoundChange(applyActiveSoundUI);
        applyActiveSoundUI(window.CommandAudio.getActiveSoundState?.());
    }
    if (window.CommandAudio?.onChange) {
        window.CommandAudio.onChange((_state, reason) => {
            if (reason === 'manifest' || reason === 'builtinTracks' || reason === 'soundPack') {
                if (audioPackSelect && _state?.soundPack) audioPackSelect.value = _state.soundPack;
                renderLyriaPlaylists();
                applyActiveSoundUI(window.CommandAudio.getActiveSoundState?.());
            }
        });
    }
    window.addEventListener('command-audio:state', (e) => {
        const detail = e?.detail;
        if (detail?.activeSound) applyActiveSoundUI(detail.activeSound);
        else renderLyriaPlaylists();
    });

    // Live Audio-Reactive Canvas Spectrum Visualizers (Music Player Popup & Audio Hub Lyria Studio)
    function renderSpectrumToCanvas(canvas, barCount) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const data = window.CommandAudio?.getSpectrumData?.()
            || window.CommandAudio?.getFrequencyData?.()
            || new Uint8Array(barCount);
        const bars = Math.min(barCount, data.length || barCount);
        const gap = 3;
        const barW = Math.max(2, (w - gap * (bars - 1)) / bars);

        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, '#8b5cf6');
        grad.addColorStop(0.45, '#f97316');
        grad.addColorStop(1, '#14b8a6');

        for (let i = 0; i < bars; i++) {
            const v = (data[i] || 0) / 255;
            const bh = Math.max(3, v * (h - 8));
            const x = i * (barW + gap);
            const y = h - bh;
            ctx.fillStyle = grad;
            ctx.fillRect(x, y, barW, bh);
            if (v > 0.08) {
                ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
                ctx.fillRect(x, Math.max(1, y - 2), barW, 2);
            }
        }
    }

    (function drawMusicPlayerVisualizer() {
        if (mpVisCanvas && mpPopup?.classList.contains('open')) {
            renderSpectrumToCanvas(mpVisCanvas, 36);
        }
        if (hubLyriaVisCanvas && winAudioHub?.classList.contains('open')) {
            renderSpectrumToCanvas(hubLyriaVisCanvas, 48);
        }
        requestAnimationFrame(drawMusicPlayerVisualizer);
    })();

    // --- F. POP-OUT & DYNAMICALLY RESIZABLE TOP NEWS WINDOW ---
    const winNewsPopout = document.getElementById('winNewsPopout');
    const headlinesCardAnchor = document.getElementById('headlinesCardAnchor');
    const newsPopoutBtn = document.getElementById('newsPopoutBtn');
    const newsDockBackBtn = document.getElementById('newsDockBackBtn');
    const newsRestoreFromHudBtn = document.getElementById('newsRestoreFromHudBtn');
    const newsPopoutGrid = document.getElementById('newsPopoutGrid');
    const newsGridBadge = document.getElementById('newsGridBadge');
    const newsPageInfo = document.getElementById('newsPageInfo');
    const newsPagePrevBtn = document.getElementById('newsPagePrevBtn');
    const newsPageNextBtn = document.getElementById('newsPageNextBtn');
    const newsPopoutRefreshBtn = document.getElementById('newsPopoutRefreshBtn');
    const newsResizeHandle = document.getElementById('newsResizeHandle');

    let newsPopoutCols = 3;
    let newsPopoutRows = 3;
    let newsPopoutPage = 0;

    function saveNewsPopoutRect() {
        if (!winNewsPopout) return;
        try {
            localStorage.setItem('lucas_news_popout_rect', JSON.stringify({
                width: Math.round(winNewsPopout.offsetWidth),
                height: Math.round(winNewsPopout.offsetHeight),
                left: Math.round(winNewsPopout.offsetLeft),
                top: Math.round(winNewsPopout.offsetTop)
            }));
        } catch (e) {}
    }

    function restoreNewsPopoutRect() {
        if (!winNewsPopout) return;
        try {
            const saved = JSON.parse(localStorage.getItem('lucas_news_popout_rect') || 'null');
            if (saved && saved.width >= 340 && saved.height >= 280) {
                winNewsPopout.style.width = Math.min(window.innerWidth - 32, saved.width) + 'px';
                winNewsPopout.style.height = Math.min(window.innerHeight - 64, saved.height) + 'px';
                if (typeof saved.left === 'number') {
                    winNewsPopout.style.left = Math.max(12, Math.min(window.innerWidth - 200, saved.left)) + 'px';
                }
                if (typeof saved.top === 'number') {
                    winNewsPopout.style.top = Math.max(64, Math.min(window.innerHeight - 160, saved.top)) + 'px';
                }
            }
        } catch (e) {}
    }

    function computeNewsPopoutGridDims() {
        if (!newsPopoutGrid) return;
        const rect = newsPopoutGrid.getBoundingClientRect();
        const w = rect.width || (winNewsPopout ? winNewsPopout.offsetWidth - 32 : 780);
        const h = rect.height || (winNewsPopout ? winNewsPopout.offsetHeight - 115 : 380);
        newsPopoutCols = Math.max(1, Math.min(5, Math.floor((w + 12) / 245)));
        newsPopoutRows = Math.max(1, Math.min(6, Math.floor((h + 10) / 106)));
        newsPopoutGrid.style.setProperty('--news-cols', String(newsPopoutCols));
        newsPopoutGrid.style.setProperty('--news-rows', String(newsPopoutRows));
        if (newsGridBadge) {
            newsGridBadge.textContent = `${newsPopoutCols} COL${newsPopoutCols > 1 ? 'S' : ''} × ${newsPopoutRows} ROW${newsPopoutRows > 1 ? 'S' : ''}`;
        }
    }

    function renderNewsPopoutGrid() {
        if (!newsPopoutGrid || !winNewsPopout?.classList.contains('open')) return;
        computeNewsPopoutGridDims();
        const state = window.__latestHeadlinesState || { filtered: [], all: [], cat: 'all' };
        const items = state.filtered || [];
        const perPage = Math.max(1, newsPopoutCols * newsPopoutRows);
        const totalPages = Math.max(1, Math.ceil(items.length / perPage));
        newsPopoutPage = Math.max(0, Math.min(newsPopoutPage, totalPages - 1));

        const startIdx = newsPopoutPage * perPage;
        const visibleItems = items.slice(startIdx, startIdx + perPage);

        newsPopoutGrid.innerHTML = visibleItems.map((h, i) => `
            <a href="${h.url}" target="_blank" rel="noopener noreferrer" class="headline-card news-popout-card">
                <div class="headline-top">
                    <span class="headline-cat-badge ${h.cat === 'WORLD' ? 'world' : ''}">#${String(startIdx + i + 1).padStart(2, '0')} // ${h.cat}</span>
                    <span class="headline-source">${h.source} ↗</span>
                </div>
                <div class="headline-title-text">${h.title}</div>
            </a>
        `).join('') || '<div class="audio-empty-state">No headlines available for this filter.</div>';

        if (newsPageInfo) {
            newsPageInfo.textContent = `PAGE ${newsPopoutPage + 1} / ${totalPages} • ${visibleItems.length} OF ${items.length} SHOWN`;
        }
        if (newsPagePrevBtn) newsPagePrevBtn.disabled = newsPopoutPage <= 0;
        if (newsPageNextBtn) newsPageNextBtn.disabled = newsPopoutPage >= totalPages - 1;
    }

    function openNewsPopout() {
        if (!winNewsPopout) return;
        restoreNewsPopoutRect();
        headlinesCardAnchor?.classList.add('is-popped-out');
        toggleHoloWindow('winNewsPopout', true);
        requestAnimationFrame(() => renderNewsPopoutGrid());
    }

    function dockNewsBack() {
        headlinesCardAnchor?.classList.remove('is-popped-out');
        toggleHoloWindow('winNewsPopout', false);
    }

    window.__openNewsPopout = openNewsPopout;
    window.__onHeadlinesUpdated = (_filtered, _all, cat) => {
        document.querySelectorAll('#newsPopoutFilterPills .ticker-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.phcat === cat);
        });
        newsPopoutPage = 0;
        renderNewsPopoutGrid();
    };

    newsPopoutBtn?.addEventListener('click', () => { sfx.theme(); openNewsPopout(); });
    newsDockBackBtn?.addEventListener('click', () => { sfx.click(); dockNewsBack(); });
    newsRestoreFromHudBtn?.addEventListener('click', () => { sfx.click(); dockNewsBack(); });
    winNewsPopout?.querySelector('.holo-close')?.addEventListener('click', () => {
        headlinesCardAnchor?.classList.remove('is-popped-out');
    });

    document.querySelectorAll('#newsPopoutFilterPills .ticker-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetCat = btn.dataset.phcat;
            const hudPill = document.querySelector(`#headlineFilterPills .ticker-pill[data-hcat="${targetCat}"]`);
            if (hudPill) hudPill.click();
        });
    });

    newsPopoutRefreshBtn?.addEventListener('click', () => {
        document.getElementById('refreshHeadlinesBtn')?.click();
    });

    newsPagePrevBtn?.addEventListener('click', () => {
        if (newsPopoutPage > 0) {
            sfx.click();
            newsPopoutPage--;
            renderNewsPopoutGrid();
        }
    });
    newsPageNextBtn?.addEventListener('click', () => {
        sfx.click();
        newsPopoutPage++;
        renderNewsPopoutGrid();
    });

    // Live ResizeObserver for both native CSS resize and custom drag handle
    if (winNewsPopout && typeof ResizeObserver !== 'undefined') {
        let saveRectTimer = null;
        const newsRo = new ResizeObserver(() => {
            if (!winNewsPopout.classList.contains('open')) return;
            renderNewsPopoutGrid();
            clearTimeout(saveRectTimer);
            saveRectTimer = setTimeout(saveNewsPopoutRect, 220);
        });
        newsRo.observe(winNewsPopout);
        if (newsPopoutGrid) newsRo.observe(newsPopoutGrid);
    }

    // Custom smooth corner drag-resize handle
    if (newsResizeHandle && winNewsPopout) {
        let isResizing = false, rStartX = 0, rStartY = 0, rStartW = 0, rStartH = 0;
        newsResizeHandle.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            isResizing = true;
            rStartX = e.clientX;
            rStartY = e.clientY;
            rStartW = winNewsPopout.offsetWidth;
            rStartH = winNewsPopout.offsetHeight;
            winNewsPopout.classList.add('is-resizing');
        });
        window.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            const newW = Math.max(340, Math.min(window.innerWidth - 24, rStartW + (e.clientX - rStartX)));
            const newH = Math.max(280, Math.min(window.innerHeight - 56, rStartH + (e.clientY - rStartY)));
            winNewsPopout.style.width = newW + 'px';
            winNewsPopout.style.height = newH + 'px';
            renderNewsPopoutGrid();
        });
        window.addEventListener('mouseup', () => {
            if (!isResizing) return;
            isResizing = false;
            winNewsPopout.classList.remove('is-resizing');
            saveNewsPopoutRect();
        });
    }
});
