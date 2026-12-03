/* =========================================================================
   COMMAND CENTER — FUTURISTIC AUDIO & MUSIC ENGINE (window.CommandAudio)
   Round 3 (Gemini Studio Edition):
   - Gemini Studio SFX Pack (Web Audio AudioBuffer pool + natural pitch jitter
     + graceful fallback to procedural synthesis)
   - Built-in Gemini Lyria 3.5 Originals Playlist (hydrated from
     assets/media-manifest.json with hardcoded fallback defaults)
   - Live Audio-Reactive Spectrum for Lyria & Custom Tracks via
     MediaElementAudioSourceNode -> customPlayerGain -> masterGain ->
     compressor -> analyser
   - Smooth Gain Ramps & Crossfades + First-Gesture Autoplay Unlock
   - CustomEvent ('command-audio:state') + Full Round 1 & Round 2 Compat
   ========================================================================= */
(function (global) {
    'use strict';

    // ---------------------------------------------------------------------
    // 1. CONSTANTS, STORAGE KEYS & DEFAULTS
    // ---------------------------------------------------------------------
    const STORAGE_KEY_SETTINGS = 'lucas_audio_settings_v2';
    const STORAGE_KEY_MAPPINGS = 'lucas_audio_event_map_v2';
    const STORAGE_KEY_YT_PRESETS = 'lucas_audio_yt_presets_v2';
    const STORAGE_KEY_YT_LAST = 'lucas_audio_yt_last_v2';

    const IDB_NAME = 'CommandCenterAudioDB';
    const IDB_VERSION = 1;
    const IDB_STORE = 'customSounds';
    const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB safety cap
    const ALLOWED_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.webm', '.aac'];
    const SPECTRUM_BINS = 64; // matches analyser.fftSize = 128
    const MANIFEST_URL = 'assets/media-manifest.json';

    const EVENT_NAMES = [
        'click',
        'hover',
        'panelOpen',
        'panelClose',
        'footstep',
        'stationProximity',
        'stationActivate',
        'notification',
        'alarm',
        'theme',
        'boot'
    ];

    const EVENT_ALIASES = {
        open: 'panelOpen',
        close: 'panelClose',
        'panel-open': 'panelOpen',
        'panel-close': 'panelClose',
        notify: 'notification',
        error: 'alarm',
        stationNear: 'stationProximity',
        'station-proximity': 'stationProximity',
        'station-activate': 'stationActivate',
        'theme-shift': 'theme',
        type: 'hover',
        focus: 'hover'
    };

    const EVENT_DISPLAY_LABELS = {
        click: 'UI Click',
        hover: 'UI Hover',
        panelOpen: 'Panel Open',
        panelClose: 'Panel Close',
        footstep: '3D Footstep',
        stationProximity: 'Station Proximity',
        stationActivate: 'Station Link',
        notification: 'Notification Chime',
        alarm: 'System Alert',
        theme: 'Theme Shift',
        boot: 'System Boot'
    };

    const SOUND_PACKS = [
        { id: 'gemini-studio', label: 'Gemini Studio SFX (Default)', desc: 'Studio-mastered Gemini futuristic tactile audio' },
        { id: 'cyber', label: 'Cyber Glass', desc: 'Crisp, silky glass chimes & tactile ticks' },
        { id: 'minimal', label: 'Obsidian Minimal', desc: 'Ultra-soft low-profile clicks & warm tones' },
        { id: 'hologram', label: 'Holo Shimmer', desc: 'Airy harmonic fifths & crystalline sweeps' },
        { id: 'retro', label: 'Synthwave Analog', desc: 'Warm retro micro-chirps, gentle on the ears' }
    ];

    const DEFAULT_STUDIO_SFX_URLS = {
        boot: 'assets/sfx/boot.mp3',
        click: 'assets/sfx/click.mp3',
        hover: 'assets/sfx/hover.mp3',
        panelOpen: 'assets/sfx/panel-open.mp3',
        panelClose: 'assets/sfx/panel-close.mp3',
        stationActivate: 'assets/sfx/station-activate.mp3',
        notification: 'assets/sfx/notification.mp3',
        theme: 'assets/sfx/theme-shift.mp3',
        alarm: 'assets/sfx/alarm.mp3',
        footstep: 'assets/sfx/footstep.mp3'
    };

    const PITCH_VARIANCE_EVENTS = new Set(['click', 'hover', 'footstep']);

    const STUDIO_SFX_GAIN = {
        hover: 0.36,
        click: 0.68,
        footstep: 0.56,
        panelOpen: 0.72,
        panelClose: 0.68,
        stationProximity: 0.52,
        stationActivate: 0.78,
        notification: 0.76,
        theme: 0.74,
        alarm: 0.78,
        boot: 0.82
    };

    const DEFAULT_BUILTIN_TRACKS = [
        {
            id: 'command-horizon',
            title: 'Command Horizon',
            name: 'Command Horizon',
            subtitle: 'Atmospheric command deck chill & cinematic synth pads',
            mood: 'Atmospheric Chill',
            model: 'lyria-3.5',
            file: 'assets/music/command-horizon.mp3',
            url: 'assets/music/command-horizon.mp3',
            cover: 'assets/images/cover-horizon.jpg',
            durationSec: 171.26,
            builtin: true,
            source: 'lyria'
        },
        {
            id: 'neon-overdrive',
            title: 'Neon Overdrive',
            name: 'Neon Overdrive',
            subtitle: 'Sleek cyber synthwave groove with crisp arpeggios',
            mood: 'Cyber Synthwave',
            model: 'lyria-3.5',
            file: 'assets/music/neon-overdrive.mp3',
            url: 'assets/music/neon-overdrive.mp3',
            cover: 'assets/images/cover-overdrive.jpg',
            durationSec: 172.83,
            builtin: true,
            source: 'lyria'
        },
        {
            id: 'orbital-zen',
            title: 'Orbital Zen',
            name: 'Orbital Zen',
            subtitle: 'Tranquil deep-space focus ambient & glass harmonics',
            mood: 'Deep Space Focus',
            model: 'lyria-3.5',
            file: 'assets/music/orbital-zen.mp3',
            url: 'assets/music/orbital-zen.mp3',
            cover: 'assets/images/cover-zen.jpg',
            durationSec: 172.09,
            builtin: true,
            source: 'lyria'
        },
        {
            id: 'quantum-pulse',
            title: 'Quantum Pulse',
            name: 'Quantum Pulse',
            subtitle: 'Energetic futuristic electronic & sci-fi lo-fi beat',
            mood: 'Sci-Fi Electronic',
            model: 'lyria-3.5',
            file: 'assets/music/quantum-pulse.mp3',
            url: 'assets/music/quantum-pulse.mp3',
            cover: 'assets/images/cover-pulse.jpg',
            durationSec: 171.23,
            builtin: true,
            source: 'lyria'
        }
    ];

    const AMBIENT_MODES = [
        { id: 'off', label: 'Off (Silent)' },
        { id: 'bridge', label: 'Command Bridge Hum' },
        { id: 'space', label: 'Deep Space Drift' },
        { id: 'rain', label: 'Cyber Library Rain' },
        { id: 'harmonic', label: 'Harmonic Focus Pad' }
    ];

    const BUILTIN_YT_PRESETS = [
        {
            id: 'preset_lofi',
            label: 'Lo-Fi Beats Radio',
            url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
            builtin: true
        },
        {
            id: 'preset_synthwave',
            label: 'Synthwave Chill',
            url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
            builtin: true
        },
        {
            id: 'preset_space',
            label: 'Deep Space Focus',
            url: 'https://www.youtube.com/watch?v=tNkZsRW7h2c',
            builtin: true
        },
        {
            id: 'preset_cyber',
            label: 'Cyberpunk Ambient',
            url: 'https://www.youtube.com/watch?v=S_MOd40zlYU',
            builtin: true
        }
    ];

    // ---------------------------------------------------------------------
    // 2. INTERNAL ENGINE STATE
    // ---------------------------------------------------------------------
    let ctx = null;
    let masterGain = null;
    let sfxGain = null;
    let ambientGain = null;
    let customPlayerGain = null;
    let analyser = null;
    let analyserData = null;
    const spectrumBuffer = new Uint8Array(SPECTRUM_BINS);

    let initialized = false;
    let gestureUnlockBound = false;
    let settings = {
        enabled: true,
        sfxVolume: 0.55,
        ambientVolume: 0.35,
        customVolume: 0.72,
        soundPack: 'gemini-studio',
        ambientMode: 'off',
        loop: true,
        shuffle: false
    };

    let eventMappings = {}; // { eventName: customSoundId }
    let userYtPresets = [];
    let lastYtTrack = null;

    // Gemini Studio Media Manifest + Built-in Lyria Tracks + Studio SFX Buffer Pool
    let mediaManifest = null;
    let manifestLoadPromise = null;
    let builtinTracks = DEFAULT_BUILTIN_TRACKS.map(t => ({ ...t }));
    const studioSfxUrls = { ...DEFAULT_STUDIO_SFX_URLS };
    const studioSfxRawBuffers = new Map(); // canonicalEvent -> ArrayBuffer
    const studioSfxDecoded = new Map(); // canonicalEvent -> AudioBuffer
    const studioSfxInflight = new Map(); // canonicalEvent -> Promise
    const studioSfxFailed = new Set(); // canonicalEvent

    // Ambient generator runtime handles
    let ambientNodes = [];
    let ambientTimers = [];
    let ambientActiveMode = 'off';
    let lastNonOffAmbientMode = 'bridge';

    // IndexedDB, track list cache & decoded AudioBuffer cache
    let idbPromise = null;
    let customTracksCache = []; // [{ id, name, type, size, createdAt }]
    const decodedBufferCache = new Map(); // id -> AudioBuffer
    const objectUrlCache = new Map(); // id -> blob URL

    // Full Playlist-Capable Music Player (Built-in Lyria Originals + Custom IndexedDB)
    let customAudioEl = null;
    let customMediaSource = null;
    let lastTimeEmitTs = 0;
    let playbackOpId = 0;
    const playHistory = [];
    let customPlayerState = {
        trackId: null,
        trackName: '',
        isBuiltin: false,
        source: null, // 'lyria' | 'custom' | null
        currentTrack: null,
        playing: false,
        currentTime: 0,
        duration: 0,
        loop: true,
        shuffle: false
    };

    // Active Sound Telemetry (SFX burst + External YouTube/Music source)
    let activeSfxBurst = null; // { title, subtitle, eventName, startedAt }
    let sfxBurstTimer = null;
    let externalActiveSound = null; // { type, title, subtitle, playing, sourceLabel, url, embedUrl }
    let ytActive = false;

    // Cooldowns to prevent sound spam
    let lastHoverTs = 0;
    let lastFootstepTs = 0;
    let footstepSide = 0;

    // Subscribers
    const listeners = new Set();
    const activeSoundListeners = new Set();

    // ---------------------------------------------------------------------
    // 3. PERSISTENCE & EVENT DISPATCH HELPERS
    // ---------------------------------------------------------------------
    function safeJsonParse(raw, fallback) {
        try {
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function clamp01(v) {
        const n = Number(v);
        if (Number.isNaN(n)) return 0;
        return Math.max(0, Math.min(1, n));
    }

    function isFileProtocol() {
        return typeof global.location !== 'undefined' && global.location.protocol === 'file:';
    }

    function loadPersistedState() {
        const saved = safeJsonParse(localStorage.getItem(STORAGE_KEY_SETTINGS), null);
        if (saved && typeof saved === 'object') {
            if (typeof saved.enabled === 'boolean') settings.enabled = saved.enabled;
            if (typeof saved.sfxVolume === 'number') settings.sfxVolume = clamp01(saved.sfxVolume);
            if (typeof saved.ambientVolume === 'number') settings.ambientVolume = clamp01(saved.ambientVolume);
            if (typeof saved.customVolume === 'number') settings.customVolume = clamp01(saved.customVolume);
            if (typeof saved.soundPack === 'string' && SOUND_PACKS.some(p => p.id === saved.soundPack)) {
                settings.soundPack = saved.soundPack;
            }
            if (typeof saved.ambientMode === 'string' && AMBIENT_MODES.some(m => m.id === saved.ambientMode)) {
                settings.ambientMode = saved.ambientMode;
            }
            if (typeof saved.loop === 'boolean') {
                settings.loop = saved.loop;
                customPlayerState.loop = saved.loop;
            }
            if (typeof saved.shuffle === 'boolean') {
                settings.shuffle = saved.shuffle;
                customPlayerState.shuffle = saved.shuffle;
            }
        }

        const savedMap = safeJsonParse(localStorage.getItem(STORAGE_KEY_MAPPINGS), {});
        if (savedMap && typeof savedMap === 'object') {
            eventMappings = savedMap;
        }

        const savedPresets = safeJsonParse(localStorage.getItem(STORAGE_KEY_YT_PRESETS), []);
        if (Array.isArray(savedPresets)) {
            userYtPresets = savedPresets;
        }

        lastYtTrack = safeJsonParse(localStorage.getItem(STORAGE_KEY_YT_LAST), null);
    }

    function saveSettings() {
        try {
            localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
        } catch (e) {}
    }

    function saveMappings() {
        try {
            localStorage.setItem(STORAGE_KEY_MAPPINGS, JSON.stringify(eventMappings));
        } catch (e) {}
    }

    function saveUserYtPresets() {
        try {
            localStorage.setItem(STORAGE_KEY_YT_PRESETS, JSON.stringify(userYtPresets));
        } catch (e) {}
    }

    function dispatchStateEvent(reason, stateSnapshot, activeSnapshot) {
        if (typeof global.dispatchEvent !== 'function' || typeof global.CustomEvent !== 'function') return;
        try {
            const state = stateSnapshot || getState();
            const activeSound = activeSnapshot || state.activeSound || getActiveSoundState();
            global.dispatchEvent(new global.CustomEvent('command-audio:state', {
                detail: {
                    reason: reason || 'update',
                    state,
                    activeSound,
                    player: state.customPlayer
                }
            }));
        } catch (e) {}
    }

    function emitActiveSound(reason) {
        const activeSnapshot = getActiveSoundState();
        if (activeSoundListeners.size > 0) {
            activeSoundListeners.forEach(fn => {
                try { fn(activeSnapshot); } catch (e) {}
            });
        }
        if (reason) {
            dispatchStateEvent(reason, null, activeSnapshot);
        }
    }

    function emitChange(reason) {
        const snapshot = getState();
        listeners.forEach(fn => {
            try { fn(snapshot, reason); } catch (e) {}
        });
        emitActiveSound();
        dispatchStateEvent(reason, snapshot, snapshot.activeSound);
    }

    function openDB() {
        if (idbPromise) return idbPromise;
        idbPromise = new Promise((resolve, reject) => {
            if (!global.indexedDB) {
                reject(new Error('IndexedDB is not supported in this browser.'));
                return;
            }
            const req = global.indexedDB.open(IDB_NAME, IDB_VERSION);
            req.onupgradeneeded = (ev) => {
                const db = ev.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    const store = db.createObjectStore(IDB_STORE, { keyPath: 'id' });
                    store.createIndex('createdAt', 'createdAt', { unique: false });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error || new Error('Failed to open Audio IndexedDB'));
        });
        return idbPromise;
    }

    async function idbPut(record) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(record);
            tx.oncomplete = () => resolve(record);
            tx.onerror = () => reject(tx.error);
        });
    }

    async function idbGet(id) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(id);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbGetAllMeta() {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).getAll();
            req.onsuccess = () => {
                const items = (req.result || []).map(item => ({
                    id: item.id,
                    name: item.name,
                    type: item.type,
                    size: item.size,
                    createdAt: item.createdAt
                }));
                items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                resolve(items);
            };
            req.onerror = () => reject(req.error);
        });
    }

    async function idbDelete(id) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    // ---------------------------------------------------------------------
    // 4. WEB AUDIO GRAPH INITIALIZATION & AUTOPLAY UNLOCK
    // ---------------------------------------------------------------------
    function ensureContext() {
        if (!ctx) {
            const AudioCtx = global.AudioContext || global.webkitAudioContext;
            if (!AudioCtx) return null;
            ctx = new AudioCtx();

            masterGain = ctx.createGain();
            sfxGain = ctx.createGain();
            ambientGain = ctx.createGain();
            customPlayerGain = ctx.createGain();

            analyser = ctx.createAnalyser();
            analyser.fftSize = SPECTRUM_BINS * 2; // 128 -> 64 frequency bins
            analyser.smoothingTimeConstant = 0.8;
            analyserData = new Uint8Array(analyser.frequencyBinCount);

            // Soft limiter/compressor so overlapping sounds stay silky & never clip
            const compressor = ctx.createDynamicsCompressor();
            compressor.threshold.value = -16;
            compressor.knee.value = 18;
            compressor.ratio.value = 4;
            compressor.attack.value = 0.005;
            compressor.release.value = 0.15;

            sfxGain.connect(masterGain);
            ambientGain.connect(masterGain);
            customPlayerGain.connect(masterGain);

            masterGain.connect(compressor);
            compressor.connect(analyser);
            analyser.connect(ctx.destination);

            applyGainSettings();
        }
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().then(() => {
                decodeAllFetchedStudioSfx();
            }).catch(() => {});
        } else if (ctx && ctx.state === 'running') {
            decodeAllFetchedStudioSfx();
        }
        return ctx;
    }

    function applyGainSettings() {
        if (!ctx || !masterGain) return;
        const now = ctx.currentTime;
        const masterTarget = settings.enabled ? 1.0 : 0.0001;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(masterTarget, now, 0.025);

        sfxGain.gain.cancelScheduledValues(now);
        sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.02);

        ambientGain.gain.cancelScheduledValues(now);
        ambientGain.gain.setTargetAtTime(settings.ambientVolume, now, 0.06);

        customPlayerGain.gain.cancelScheduledValues(now);
        customPlayerGain.gain.setTargetAtTime(settings.customVolume, now, 0.03);
    }

    function rampCustomPlayerGain(target, durationSec = 0.12) {
        const clamped = Math.max(0.0001, clamp01(target));
        if (ctx && customPlayerGain && customMediaSource) {
            try {
                const now = ctx.currentTime;
                customPlayerGain.gain.cancelScheduledValues(now);
                customPlayerGain.gain.setValueAtTime(Math.max(0.0001, customPlayerGain.gain.value), now);
                customPlayerGain.gain.linearRampToValueAtTime(clamped, now + Math.max(0.01, durationSec));
                return;
            } catch (e) {}
        }
        if (customAudioEl) {
            customAudioEl.volume = settings.enabled ? (target <= 0.001 ? 0 : clamp01(target)) : 0;
        }
    }

    function bindFirstGestureUnlock() {
        if (gestureUnlockBound || typeof global.addEventListener !== 'function') return;
        gestureUnlockBound = true;
        const events = ['pointerdown', 'keydown', 'touchstart'];
        const onGesture = () => {
            try {
                const audio = ensureContext();
                if (audio) {
                    if (audio.state === 'suspended') {
                        audio.resume().then(() => {
                            decodeAllFetchedStudioSfx();
                            if (audio.state === 'running') {
                                events.forEach(ev => global.removeEventListener(ev, onGesture, true));
                            }
                        }).catch(() => {});
                    } else if (audio.state === 'running') {
                        decodeAllFetchedStudioSfx();
                        events.forEach(ev => global.removeEventListener(ev, onGesture, true));
                    }
                }
            } catch (e) {}
        };
        events.forEach(ev => global.addEventListener(ev, onGesture, { capture: true, passive: true }));
    }

    // ---------------------------------------------------------------------
    // 5. GEMINI MEDIA MANIFEST & STUDIO SFX BUFFER POOL
    // ---------------------------------------------------------------------
    function normalizeEventName(name) {
        if (!name) return 'click';
        return EVENT_ALIASES[name] || name;
    }

    function normalizeTrackEntry(raw, idx) {
        if (!raw || typeof raw !== 'object') return null;
        const file = raw.file || raw.url || raw.src || raw.path || '';
        if (!file) return null;
        const id = String(raw.id || ('lyria-' + idx)).trim();
        const title = String(raw.title || raw.name || id).trim();
        return {
            id,
            title,
            name: title,
            subtitle: String(raw.subtitle || raw.description || raw.mood || 'Gemini Lyria Original').trim(),
            mood: String(raw.mood || '').trim(),
            model: String(raw.model || 'lyria-3.5').trim(),
            file,
            url: file,
            cover: String(raw.cover || raw.artwork || raw.image || '').trim(),
            durationSec: Number(raw.durationSec || raw.duration || 0) || 0,
            builtin: true,
            source: 'lyria'
        };
    }

    function applyMediaManifest(manifest) {
        if (!manifest || typeof manifest !== 'object') return;
        mediaManifest = manifest;

        // Hydrate built-in Lyria tracks
        const rawTracks = Array.isArray(manifest.tracks)
            ? manifest.tracks
            : (Array.isArray(manifest.music) ? manifest.music : null);
        if (rawTracks && rawTracks.length > 0) {
            const normalized = rawTracks.map((t, i) => normalizeTrackEntry(t, i)).filter(Boolean);
            if (normalized.length > 0) {
                builtinTracks = normalized;
                // Refresh currentTrack metadata if a built-in track is currently loaded
                if (customPlayerState.isBuiltin && customPlayerState.trackId) {
                    const updated = builtinTracks.find(t => t.id === customPlayerState.trackId);
                    if (updated) {
                        customPlayerState.currentTrack = updated;
                        customPlayerState.trackName = updated.title;
                    }
                }
            }
        }

        // Hydrate Studio SFX map
        if (manifest.sfx && typeof manifest.sfx === 'object') {
            Object.keys(manifest.sfx).forEach(rawKey => {
                const entry = manifest.sfx[rawKey];
                const url = typeof entry === 'string' ? entry : (entry && (entry.file || entry.url || entry.path));
                if (!url) return;
                const canonical = normalizeEventName(rawKey);
                if (studioSfxUrls[canonical] !== url) {
                    studioSfxUrls[canonical] = url;
                    studioSfxFailed.delete(canonical);
                    studioSfxRawBuffers.delete(canonical);
                    studioSfxDecoded.delete(canonical);
                }
            });
        }

        preloadStudioSfx();
        emitChange('manifest');
    }

    function loadMediaManifest() {
        if (manifestLoadPromise) return manifestLoadPromise;
        if (isFileProtocol() || typeof global.fetch !== 'function') {
            manifestLoadPromise = Promise.resolve(null);
            return manifestLoadPromise;
        }
        manifestLoadPromise = global.fetch(MANIFEST_URL, { cache: 'no-cache' })
            .then(res => (res.ok ? res.json() : null))
            .then(data => {
                if (data) applyMediaManifest(data);
                return data;
            })
            .catch(() => null);
        return manifestLoadPromise;
    }

    function decodeStudioSfxBuffer(canonicalEvent) {
        if (!ctx || studioSfxDecoded.has(canonicalEvent) || studioSfxFailed.has(canonicalEvent)) {
            return Promise.resolve(studioSfxDecoded.get(canonicalEvent) || null);
        }
        const raw = studioSfxRawBuffers.get(canonicalEvent);
        if (!raw) return Promise.resolve(null);

        const inflightKey = 'decode:' + canonicalEvent;
        if (studioSfxInflight.has(inflightKey)) {
            return studioSfxInflight.get(inflightKey);
        }

        const promise = ctx.decodeAudioData(raw.slice(0))
            .then(decoded => {
                studioSfxDecoded.set(canonicalEvent, decoded);
                studioSfxInflight.delete(inflightKey);
                return decoded;
            })
            .catch(() => {
                studioSfxFailed.add(canonicalEvent);
                studioSfxInflight.delete(inflightKey);
                return null;
            });

        studioSfxInflight.set(inflightKey, promise);
        return promise;
    }

    function decodeAllFetchedStudioSfx() {
        if (!ctx) return;
        studioSfxRawBuffers.forEach((_, evName) => {
            if (!studioSfxDecoded.has(evName) && !studioSfxFailed.has(evName)) {
                decodeStudioSfxBuffer(evName);
            }
        });
    }

    function fetchStudioSfxRaw(canonicalEvent) {
        if (isFileProtocol() || typeof global.fetch !== 'function') return Promise.resolve(null);
        const url = studioSfxUrls[canonicalEvent];
        if (!url || studioSfxFailed.has(canonicalEvent)) return Promise.resolve(null);
        if (studioSfxRawBuffers.has(canonicalEvent)) {
            if (ctx && !studioSfxDecoded.has(canonicalEvent)) {
                return decodeStudioSfxBuffer(canonicalEvent);
            }
            return Promise.resolve(studioSfxDecoded.get(canonicalEvent) || null);
        }

        const inflightKey = 'fetch:' + canonicalEvent;
        if (studioSfxInflight.has(inflightKey)) {
            return studioSfxInflight.get(inflightKey);
        }

        const promise = global.fetch(url)
            .then(res => {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.arrayBuffer();
            })
            .then(arrBuf => {
                studioSfxRawBuffers.set(canonicalEvent, arrBuf);
                studioSfxInflight.delete(inflightKey);
                if (ctx) {
                    return decodeStudioSfxBuffer(canonicalEvent);
                }
                return null;
            })
            .catch(() => {
                studioSfxFailed.add(canonicalEvent);
                studioSfxInflight.delete(inflightKey);
                return null;
            });

        studioSfxInflight.set(inflightKey, promise);
        return promise;
    }

    function preloadStudioSfx() {
        if (isFileProtocol()) return Promise.resolve(getStudioSfxStatus());
        const keys = Object.keys(studioSfxUrls);
        return Promise.all(keys.map(k => fetchStudioSfxRaw(k))).then(() => getStudioSfxStatus());
    }

    function getStudioSfxStatus() {
        const keys = Object.keys(studioSfxUrls);
        const loaded = {};
        let readyCount = 0;
        keys.forEach(k => {
            const isReady = studioSfxDecoded.has(k);
            loaded[k] = isReady;
            if (isReady) readyCount++;
        });
        return {
            readyCount,
            totalCount: keys.length,
            loaded
        };
    }

    function playStudioSfxEvent(canonicalEvent) {
        if (studioSfxFailed.has(canonicalEvent) || !studioSfxUrls[canonicalEvent]) {
            return false;
        }
        const audio = ensureContext();
        if (!audio) return false;

        const buffer = studioSfxDecoded.get(canonicalEvent);
        if (!buffer) {
            // Kick off fetch/decode in background so subsequent triggers are instant
            fetchStudioSfxRaw(canonicalEvent);
            return false;
        }

        try {
            const src = audio.createBufferSource();
            src.buffer = buffer;

            // Natural +/-2% pitch variance on repetitive UI & movement events
            if (PITCH_VARIANCE_EVENTS.has(canonicalEvent)) {
                let rate = 0.98 + Math.random() * 0.04;
                if (canonicalEvent === 'footstep') {
                    footstepSide = 1 - footstepSide;
                    rate += footstepSide ? 0.01 : -0.01;
                }
                src.playbackRate.setValueAtTime(rate, audio.currentTime);
            }

            const gain = audio.createGain();
            const eventGain = STUDIO_SFX_GAIN[canonicalEvent] != null ? STUDIO_SFX_GAIN[canonicalEvent] : 0.75;
            gain.gain.setValueAtTime(eventGain, audio.currentTime);

            src.connect(gain);
            gain.connect(sfxGain);
            src.start(audio.currentTime);
            return true;
        } catch (e) {
            return false;
        }
    }

    function init() {
        if (!initialized) {
            loadPersistedState();
            initialized = true;
            bindFirstGestureUnlock();
            // Warm up IndexedDB, media manifest, and Studio SFX in background
            listCustomSounds().catch(() => {});
            loadMediaManifest().catch(() => {});
            preloadStudioSfx().catch(() => {});
        }
        try {
            ensureContext();
        } catch (e) {}
        return getState();
    }

    // ---------------------------------------------------------------------
    // 6. ACTIVE SOUND TELEMETRY ENGINE
    // ---------------------------------------------------------------------
    function triggerSfxBurstTelemetry(canonicalEvent, isCustomMapped, isStudioBuffer) {
        // Skip ultra-frequent hover micro-ticks so the pill doesn't flicker on mouseover
        if (canonicalEvent === 'hover') return;
        const label = EVENT_DISPLAY_LABELS[canonicalEvent] || canonicalEvent;
        const packObj = SOUND_PACKS.find(p => p.id === settings.soundPack);
        activeSfxBurst = {
            eventName: canonicalEvent,
            title: label,
            subtitle: isCustomMapped
                ? 'Custom Event SFX'
                : (isStudioBuffer ? 'Gemini Studio SFX' : (packObj ? packObj.label : 'Procedural SFX')),
            startedAt: Date.now()
        };
        if (sfxBurstTimer) {
            clearTimeout(sfxBurstTimer);
        }
        sfxBurstTimer = setTimeout(() => {
            activeSfxBurst = null;
            sfxBurstTimer = null;
            emitActiveSound('sfxEnd');
        }, 1600);
        emitActiveSound('sfx');
    }

    function setExternalActiveSound(info) {
        if (!info || typeof info !== 'object') {
            clearExternalActiveSound();
            return getActiveSoundState();
        }
        const type = info.type || 'youtube';
        const playing = info.playing !== false;
        externalActiveSound = {
            type,
            title: String(info.title || 'YouTube Music').trim(),
            subtitle: String(info.subtitle || (type === 'youtube' ? 'YouTube Stream' : 'External Audio')).trim(),
            playing,
            sourceLabel: String(info.sourceLabel || (type === 'youtube' ? 'YT MUSIC' : 'EXTERNAL')).toUpperCase(),
            url: info.url || null,
            embedUrl: info.embedUrl || null
        };
        ytActive = (type === 'youtube' && playing);
        emitChange('activeSound');
        return getActiveSoundState();
    }

    function clearExternalActiveSound() {
        externalActiveSound = null;
        ytActive = false;
        emitChange('activeSound');
        return getActiveSoundState();
    }

    function getActiveSoundState() {
        const curTime = customAudioEl && Number.isFinite(customAudioEl.currentTime)
            ? customAudioEl.currentTime
            : customPlayerState.currentTime;
        const dur = customAudioEl && Number.isFinite(customAudioEl.duration)
            ? customAudioEl.duration
            : customPlayerState.duration;
        const curTrack = customPlayerState.currentTrack;

        // Priority 1: Active Music Track (Built-in Lyria Original or Local Custom Audio)
        if (customPlayerState.trackId && customPlayerState.playing) {
            const isBuiltin = Boolean(customPlayerState.isBuiltin);
            return {
                active: true,
                type: isBuiltin ? 'lyria' : 'custom',
                trackId: customPlayerState.trackId,
                isBuiltin,
                title: customPlayerState.trackName || (isBuiltin ? 'Lyria Original' : 'Custom Track'),
                subtitle: isBuiltin
                    ? ((curTrack && curTrack.subtitle) || 'Gemini Lyria 3.5 Original')
                    : 'Local Custom Audio',
                mood: (curTrack && curTrack.mood) || '',
                model: (curTrack && curTrack.model) || '',
                cover: (curTrack && curTrack.cover) || '',
                playing: true,
                currentTime: curTime || 0,
                duration: dur || (curTrack && curTrack.durationSec) || 0,
                volume: settings.customVolume,
                loop: customPlayerState.loop,
                shuffle: customPlayerState.shuffle,
                sourceLabel: isBuiltin ? 'LYRIA 3.5' : 'CUSTOM'
            };
        }

        // Priority 2: External Active Sound (e.g. YouTube Music)
        if (externalActiveSound && externalActiveSound.playing) {
            return {
                active: true,
                type: externalActiveSound.type || 'youtube',
                trackId: null,
                isBuiltin: false,
                title: externalActiveSound.title,
                subtitle: externalActiveSound.subtitle,
                cover: '',
                playing: true,
                currentTime: 0,
                duration: 0,
                volume: settings.customVolume,
                loop: customPlayerState.loop,
                shuffle: customPlayerState.shuffle,
                sourceLabel: externalActiveSound.sourceLabel || 'YT MUSIC'
            };
        }

        // Priority 3: Short-lived SFX Burst display window
        if (activeSfxBurst && settings.enabled) {
            return {
                active: true,
                type: 'sfx',
                trackId: null,
                isBuiltin: false,
                title: activeSfxBurst.title,
                subtitle: activeSfxBurst.subtitle,
                cover: '',
                playing: true,
                currentTime: 0,
                duration: 0,
                volume: settings.sfxVolume,
                loop: customPlayerState.loop,
                shuffle: customPlayerState.shuffle,
                sourceLabel: 'SFX'
            };
        }

        // Priority 4: Active Ambient Soundscape
        if (ambientActiveMode && ambientActiveMode !== 'off') {
            const modeObj = AMBIENT_MODES.find(m => m.id === ambientActiveMode);
            return {
                active: true,
                type: 'ambient',
                trackId: null,
                isBuiltin: false,
                title: modeObj ? modeObj.label : ambientActiveMode,
                subtitle: 'Ambient Soundscape',
                cover: '',
                playing: settings.enabled,
                currentTime: 0,
                duration: 0,
                volume: settings.ambientVolume,
                loop: true,
                shuffle: customPlayerState.shuffle,
                sourceLabel: 'AMBIENT'
            };
        }

        // Priority 5: Paused Track (still loaded in player)
        if (customPlayerState.trackId) {
            const isBuiltin = Boolean(customPlayerState.isBuiltin);
            return {
                active: false,
                type: isBuiltin ? 'lyria' : 'custom',
                trackId: customPlayerState.trackId,
                isBuiltin,
                title: customPlayerState.trackName || (isBuiltin ? 'Lyria Original' : 'Custom Track'),
                subtitle: isBuiltin ? 'Paused — Gemini Lyria Original' : 'Paused — Local Audio',
                mood: (curTrack && curTrack.mood) || '',
                model: (curTrack && curTrack.model) || '',
                cover: (curTrack && curTrack.cover) || '',
                playing: false,
                currentTime: curTime || 0,
                duration: dur || (curTrack && curTrack.durationSec) || 0,
                volume: settings.customVolume,
                loop: customPlayerState.loop,
                shuffle: customPlayerState.shuffle,
                sourceLabel: isBuiltin ? 'LYRIA 3.5' : 'CUSTOM'
            };
        }

        // Idle
        return {
            active: false,
            type: 'idle',
            trackId: null,
            isBuiltin: false,
            title: settings.enabled ? 'Audio Standby' : 'Audio Muted',
            subtitle: settings.enabled ? 'Ready — Click to open player' : 'Master audio muted',
            cover: '',
            playing: false,
            currentTime: 0,
            duration: 0,
            volume: settings.sfxVolume,
            loop: customPlayerState.loop,
            shuffle: customPlayerState.shuffle,
            sourceLabel: 'IDLE'
        };
    }

    function onActiveSoundChange(cb) {
        if (typeof cb === 'function') activeSoundListeners.add(cb);
        return () => activeSoundListeners.delete(cb);
    }

    // ---------------------------------------------------------------------
    // 7. PROCEDURAL FUTURISTIC SOUND SYNTHESIS (EASY ON THE EARS)
    // ---------------------------------------------------------------------
    function getPackProfile() {
        switch (settings.soundPack) {
            case 'minimal':
                return { pitchMul: 0.88, gainMul: 0.72, oscMain: 'sine', oscSub: 'sine', filterFreq: 2200 };
            case 'hologram':
                return { pitchMul: 1.18, gainMul: 0.9, oscMain: 'sine', oscSub: 'triangle', filterFreq: 4800 };
            case 'retro':
                return { pitchMul: 0.95, gainMul: 0.8, oscMain: 'triangle', oscSub: 'sawtooth', filterFreq: 2600 };
            case 'gemini-studio':
            case 'cyber':
            default:
                return { pitchMul: 1.0, gainMul: 0.92, oscMain: 'sine', oscSub: 'triangle', filterFreq: 3600 };
        }
    }

    function createSoftFilter(freq, q = 0.8) {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = freq;
        f.Q.value = q;
        return f;
    }

    function playVoice({
        freq = 600,
        slideTo = null,
        type = 'sine',
        duration = 0.08,
        vol = 0.12,
        attack = 0.006,
        delay = 0,
        filterFreq = 3600
    }) {
        const audio = ensureContext();
        if (!audio) return;
        const t0 = audio.currentTime + delay;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const filt = createSoftFilter(filterFreq);

        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(20, freq), t0);
        if (slideTo) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
        }

        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(attack, duration * 0.4));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

        osc.connect(filt);
        filt.connect(gain);
        gain.connect(sfxGain);

        osc.start(t0);
        osc.stop(t0 + duration + 0.02);
    }

    function playFilteredNoise({ duration = 0.08, vol = 0.05, filterType = 'bandpass', freq = 1400, q = 1.2, delay = 0, slideTo = null }) {
        const audio = ensureContext();
        if (!audio) return;
        const len = Math.max(1, Math.floor(audio.sampleRate * duration));
        const buf = audio.createBuffer(1, len, audio.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1);
        }
        const t0 = audio.currentTime + delay;
        const src = audio.createBufferSource();
        src.buffer = buf;

        const filt = audio.createBiquadFilter();
        filt.type = filterType;
        filt.frequency.setValueAtTime(freq, t0);
        if (slideTo) {
            filt.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + duration);
        }
        filt.Q.value = q;

        const gain = audio.createGain();
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, duration * 0.3));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

        src.connect(filt);
        filt.connect(gain);
        gain.connect(sfxGain);

        src.start(t0);
        src.stop(t0 + duration + 0.02);
    }

    function playProceduralEvent(eventName) {
        const audio = ensureContext();
        if (!audio) return;
        const p = getPackProfile();
        const pm = p.pitchMul;
        const gm = p.gainMul;

        switch (eventName) {
            case 'hover': {
                playVoice({
                    freq: 1180 * pm,
                    slideTo: 1460 * pm,
                    type: 'sine',
                    duration: 0.045,
                    vol: 0.032 * gm,
                    attack: 0.005,
                    filterFreq: p.filterFreq
                });
                break;
            }
            case 'click': {
                playVoice({
                    freq: 520 * pm,
                    slideTo: 280 * pm,
                    type: p.oscSub,
                    duration: 0.055,
                    vol: 0.085 * gm,
                    attack: 0.003,
                    filterFreq: p.filterFreq
                });
                playVoice({
                    freq: 1040 * pm,
                    slideTo: 1320 * pm,
                    type: p.oscMain,
                    duration: 0.04,
                    vol: 0.045 * gm,
                    attack: 0.003,
                    delay: 0.015,
                    filterFreq: p.filterFreq
                });
                break;
            }
            case 'panelOpen': {
                playFilteredNoise({
                    duration: 0.22,
                    vol: 0.038 * gm,
                    filterType: 'bandpass',
                    freq: 420 * pm,
                    slideTo: 1850 * pm,
                    q: 1.8
                });
                playVoice({
                    freq: 330 * pm,
                    slideTo: 660 * pm,
                    type: p.oscMain,
                    duration: 0.2,
                    vol: 0.065 * gm,
                    attack: 0.02,
                    filterFreq: p.filterFreq
                });
                playVoice({
                    freq: 495 * pm,
                    slideTo: 990 * pm,
                    type: 'sine',
                    duration: 0.22,
                    vol: 0.04 * gm,
                    attack: 0.03,
                    delay: 0.03,
                    filterFreq: p.filterFreq
                });
                break;
            }
            case 'panelClose': {
                playFilteredNoise({
                    duration: 0.16,
                    vol: 0.028 * gm,
                    filterType: 'bandpass',
                    freq: 1400 * pm,
                    slideTo: 360 * pm,
                    q: 1.5
                });
                playVoice({
                    freq: 580 * pm,
                    slideTo: 290 * pm,
                    type: p.oscMain,
                    duration: 0.15,
                    vol: 0.055 * gm,
                    attack: 0.008,
                    filterFreq: p.filterFreq
                });
                break;
            }
            case 'footstep': {
                footstepSide = 1 - footstepSide;
                const jitter = 0.94 + Math.random() * 0.12 + (footstepSide ? 0.04 : -0.04);
                playVoice({
                    freq: 145 * jitter * pm,
                    slideTo: 62 * jitter,
                    type: 'sine',
                    duration: 0.075,
                    vol: 0.075 * gm,
                    attack: 0.003,
                    filterFreq: 600
                });
                playFilteredNoise({
                    duration: 0.04,
                    vol: 0.024 * gm,
                    filterType: 'bandpass',
                    freq: 920 * jitter,
                    q: 2.2
                });
                break;
            }
            case 'stationProximity': {
                playVoice({
                    freq: 293.66 * pm,
                    slideTo: 329.63 * pm,
                    type: 'sine',
                    duration: 0.32,
                    vol: 0.045 * gm,
                    attack: 0.06,
                    filterFreq: 1800
                });
                playVoice({
                    freq: 440 * pm,
                    slideTo: 493.88 * pm,
                    type: 'sine',
                    duration: 0.34,
                    vol: 0.028 * gm,
                    attack: 0.08,
                    delay: 0.03,
                    filterFreq: 2200
                });
                break;
            }
            case 'stationActivate': {
                const notes = [440, 554.37, 659.25];
                notes.forEach((n, idx) => {
                    playVoice({
                        freq: n * pm,
                        type: idx === 2 ? 'sine' : p.oscMain,
                        duration: 0.22,
                        vol: (0.065 - idx * 0.01) * gm,
                        attack: 0.008,
                        delay: idx * 0.045,
                        filterFreq: p.filterFreq
                    });
                });
                break;
            }
            case 'notification': {
                playVoice({
                    freq: 587.33 * pm,
                    type: 'sine',
                    duration: 0.24,
                    vol: 0.075 * gm,
                    attack: 0.008,
                    filterFreq: p.filterFreq
                });
                playVoice({
                    freq: 880 * pm,
                    type: 'sine',
                    duration: 0.36,
                    vol: 0.065 * gm,
                    attack: 0.01,
                    delay: 0.09,
                    filterFreq: p.filterFreq
                });
                break;
            }
            case 'alarm': {
                playVoice({
                    freq: 220 * pm,
                    slideTo: 175 * pm,
                    type: 'triangle',
                    duration: 0.18,
                    vol: 0.09 * gm,
                    attack: 0.01,
                    filterFreq: 900
                });
                playVoice({
                    freq: 196 * pm,
                    slideTo: 155 * pm,
                    type: 'triangle',
                    duration: 0.2,
                    vol: 0.08 * gm,
                    attack: 0.01,
                    delay: 0.16,
                    filterFreq: 850
                });
                break;
            }
            case 'theme': {
                playVoice({
                    freq: 440 * pm,
                    slideTo: 659.25 * pm,
                    type: p.oscMain,
                    duration: 0.14,
                    vol: 0.06 * gm,
                    attack: 0.01,
                    filterFreq: p.filterFreq
                });
                playVoice({
                    freq: 659.25 * pm,
                    slideTo: 987.77 * pm,
                    type: 'sine',
                    duration: 0.18,
                    vol: 0.045 * gm,
                    attack: 0.015,
                    delay: 0.055,
                    filterFreq: p.filterFreq
                });
                break;
            }
            case 'boot': {
                const chord = [130.81, 196.0, 246.94, 293.66, 392.0, 523.25];
                chord.forEach((freq, idx) => {
                    playVoice({
                        freq: freq * pm,
                        type: idx < 2 ? 'triangle' : 'sine',
                        duration: 0.95 - idx * 0.06,
                        vol: (0.048 - idx * 0.004) * gm,
                        attack: 0.08 + idx * 0.02,
                        delay: idx * 0.055,
                        filterFreq: 2600
                    });
                });
                break;
            }
            default: {
                playVoice({
                    freq: 640 * pm,
                    type: 'sine',
                    duration: 0.07,
                    vol: 0.05 * gm,
                    filterFreq: p.filterFreq
                });
            }
        }
    }

    function playEvent(name) {
        if (!initialized) init();
        if (!settings.enabled) return;

        const canonical = normalizeEventName(name);

        // Cooldown guards apply uniformly to Studio, Custom, and Procedural SFX
        if (canonical === 'hover') {
            const nowMs = performance.now();
            if (nowMs - lastHoverTs < 38) return;
            lastHoverTs = nowMs;
        } else if (canonical === 'footstep') {
            const nowMs = performance.now();
            if (nowMs - lastFootstepTs < 140) return;
            lastFootstepTs = nowMs;
        }

        const mappedId = eventMappings[canonical];
        if (mappedId) {
            triggerSfxBurstTelemetry(canonical, true, false);
            playCustomOneShot(mappedId, { asSfx: true }).catch(() => {
                if (settings.soundPack === 'gemini-studio' && playStudioSfxEvent(canonical)) return;
                playProceduralEvent(canonical);
            });
            return;
        }

        if (settings.soundPack === 'gemini-studio') {
            const playedStudio = playStudioSfxEvent(canonical);
            triggerSfxBurstTelemetry(canonical, false, playedStudio);
            if (!playedStudio) {
                playProceduralEvent(canonical);
            }
            return;
        }

        triggerSfxBurstTelemetry(canonical, false, false);
        playProceduralEvent(canonical);
    }

    // ---------------------------------------------------------------------
    // 8. AMBIENT SOUNDSCAPE GENERATOR
    // ---------------------------------------------------------------------
    function stopAmbient() {
        ambientTimers.forEach(t => clearInterval(t));
        ambientTimers = [];

        if (ctx && ambientNodes.length > 0) {
            const now = ctx.currentTime;
            ambientNodes.forEach(node => {
                try {
                    if (node.gain && typeof node.gain.setTargetAtTime === 'function') {
                        node.gain.cancelScheduledValues(now);
                        node.gain.setTargetAtTime(0.0001, now, 0.08);
                    }
                } catch (e) {}
            });
            const toClean = ambientNodes.slice();
            ambientNodes = [];
            setTimeout(() => {
                toClean.forEach(n => {
                    try { if (typeof n.stop === 'function') n.stop(); } catch (e) {}
                    try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (e) {}
                });
            }, 350);
        } else {
            ambientNodes = [];
        }

        ambientActiveMode = 'off';
        settings.ambientMode = 'off';
        saveSettings();
        emitChange('ambient');
    }

    function createNoiseBuffer(audio, seconds = 3, color = 'pink') {
        const len = Math.floor(audio.sampleRate * seconds);
        const buf = audio.createBuffer(1, len, audio.sampleRate);
        const out = buf.getChannelData(0);
        if (color === 'brown') {
            let last = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                out[i] = (last + 0.02 * white) / 1.02;
                last = out[i];
                out[i] *= 2.5;
            }
        } else {
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
                b6 = white * 0.115926;
            }
        }
        return buf;
    }

    function startAmbient(mode) {
        if (!initialized) init();
        const targetMode = mode || 'bridge';
        stopAmbient();

        if (targetMode === 'off') {
            return;
        }

        const audio = ensureContext();
        if (!audio) return;

        ambientActiveMode = targetMode;
        lastNonOffAmbientMode = targetMode;
        settings.ambientMode = targetMode;
        saveSettings();

        const now = audio.currentTime;
        const bus = audio.createGain();
        bus.gain.setValueAtTime(0.0001, now);
        bus.gain.setTargetAtTime(1.0, now, 0.35);
        bus.connect(ambientGain);
        ambientNodes.push(bus);

        if (targetMode === 'bridge') {
            const freqs = [55, 82.41, 110, 164.81];
            const filt = audio.createBiquadFilter();
            filt.type = 'lowpass';
            filt.frequency.value = 340;
            filt.Q.value = 1.2;
            filt.connect(bus);
            ambientNodes.push(filt);

            const lfo = audio.createOscillator();
            const lfoGain = audio.createGain();
            lfo.frequency.value = 0.08;
            lfoGain.gain.value = 110;
            lfo.connect(lfoGain);
            lfoGain.connect(filt.frequency);
            lfo.start(now);
            ambientNodes.push(lfo, lfoGain);

            freqs.forEach((f, idx) => {
                const osc = audio.createOscillator();
                const g = audio.createGain();
                osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                osc.frequency.value = f;
                osc.detune.value = (idx - 1.5) * 6;
                g.gain.value = idx === 0 ? 0.14 : 0.07;
                osc.connect(g);
                g.connect(filt);
                osc.start(now);
                ambientNodes.push(osc, g);
            });

            const noise = audio.createBufferSource();
            noise.buffer = createNoiseBuffer(audio, 4, 'brown');
            noise.loop = true;
            const nFilt = audio.createBiquadFilter();
            nFilt.type = 'bandpass';
            nFilt.frequency.value = 260;
            nFilt.Q.value = 0.9;
            const nGain = audio.createGain();
            nGain.gain.value = 0.09;
            noise.connect(nFilt);
            nFilt.connect(nGain);
            nGain.connect(bus);
            noise.start(now);
            ambientNodes.push(noise, nFilt, nGain);
        } else if (targetMode === 'space') {
            const chord = [65.41, 98.0, 146.83, 196.0, 246.94];
            const filt = audio.createBiquadFilter();
            filt.type = 'lowpass';
            filt.frequency.value = 520;
            filt.Q.value = 0.7;
            filt.connect(bus);
            ambientNodes.push(filt);

            const lfo = audio.createOscillator();
            const lfoGain = audio.createGain();
            lfo.frequency.value = 0.05;
            lfoGain.gain.value = 180;
            lfo.connect(lfoGain);
            lfoGain.connect(filt.frequency);
            lfo.start(now);
            ambientNodes.push(lfo, lfoGain);

            chord.forEach((f, idx) => {
                const osc = audio.createOscillator();
                const g = audio.createGain();
                osc.type = 'sine';
                osc.frequency.value = f;
                osc.detune.value = (idx - 2) * 9;
                g.gain.value = 0.065;
                osc.connect(g);
                g.connect(filt);
                osc.start(now);
                ambientNodes.push(osc, g);
            });
        } else if (targetMode === 'rain') {
            const rainSrc = audio.createBufferSource();
            rainSrc.buffer = createNoiseBuffer(audio, 5, 'pink');
            rainSrc.loop = true;

            const lp = audio.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.value = 1650;
            lp.Q.value = 0.6;

            const hp = audio.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 240;

            const rGain = audio.createGain();
            rGain.gain.value = 0.36;

            rainSrc.connect(hp);
            hp.connect(lp);
            lp.connect(rGain);
            rGain.connect(bus);
            rainSrc.start(now);
            ambientNodes.push(rainSrc, hp, lp, rGain);

            const sub = audio.createOscillator();
            const subG = audio.createGain();
            sub.type = 'sine';
            sub.frequency.value = 73.42;
            subG.gain.value = 0.05;
            sub.connect(subG);
            subG.connect(bus);
            sub.start(now);
            ambientNodes.push(sub, subG);
        } else if (targetMode === 'harmonic') {
            const droneFreqs = [130.81, 196.0, 261.63];
            droneFreqs.forEach((f, i) => {
                const osc = audio.createOscillator();
                const g = audio.createGain();
                osc.type = 'sine';
                osc.frequency.value = f;
                osc.detune.value = (i - 1) * 5;
                g.gain.value = 0.06;
                osc.connect(g);
                g.connect(bus);
                osc.start(now);
                ambientNodes.push(osc, g);
            });

            const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
            const triggerBell = () => {
                if (ambientActiveMode !== 'harmonic' || !ctx) return;
                const t = ctx.currentTime;
                const f = pentatonic[Math.floor(Math.random() * pentatonic.length)];
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.08, t + 0.15);
                g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
                osc.connect(g);
                g.connect(bus);
                osc.start(t);
                osc.stop(t + 3.7);
            };
            triggerBell();
            ambientTimers.push(setInterval(triggerBell, 3200));
        }

        emitChange('ambient');
    }

    // ---------------------------------------------------------------------
    // 9. BUILT-IN LYRIA ORIGINALS + CUSTOM USER SOUNDS + PLAYLIST PLAYER
    // ---------------------------------------------------------------------
    function isValidAudioFile(file) {
        if (!file || !file.name) return false;
        const lower = file.name.toLowerCase();
        const extOk = ALLOWED_EXTENSIONS.some(ext => lower.endsWith(ext));
        const mimeOk = file.type && file.type.startsWith('audio/');
        return extOk || mimeOk;
    }

    async function uploadCustomSound(file) {
        if (!file) throw new Error('No file provided.');
        if (!isValidAudioFile(file)) {
            throw new Error('Unsupported audio format. Use .mp3, .wav, .ogg, .m4a, or .flac.');
        }
        if (file.size > MAX_UPLOAD_BYTES) {
            throw new Error('File exceeds 25 MB limit for local browser storage.');
        }

        const arrayBuffer = await file.arrayBuffer();
        const id = 'cs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        const record = {
            id,
            name: file.name,
            type: file.type || 'audio/mpeg',
            size: file.size,
            createdAt: Date.now(),
            data: arrayBuffer
        };

        await idbPut(record);
        const meta = {
            id: record.id,
            name: record.name,
            type: record.type,
            size: record.size,
            createdAt: record.createdAt
        };
        customTracksCache = [meta, ...customTracksCache.filter(t => t.id !== id)];
        emitChange('customSounds');
        return meta;
    }

    async function listCustomSounds() {
        try {
            const list = await idbGetAllMeta();
            customTracksCache = list;
            return list;
        } catch (e) {
            return customTracksCache.slice();
        }
    }

    async function getDecodedBuffer(id) {
        if (decodedBufferCache.has(id)) {
            return decodedBufferCache.get(id);
        }
        const record = await idbGet(id);
        if (!record || !record.data) {
            throw new Error('Custom sound not found.');
        }
        const audio = ensureContext();
        if (!audio) throw new Error('Web Audio API unavailable.');
        const copy = record.data.slice(0);
        const decoded = await audio.decodeAudioData(copy);
        decodedBufferCache.set(id, decoded);
        return decoded;
    }

    async function playCustomOneShot(id, options = {}) {
        if (!initialized) init();
        if (!id) return false;
        const audio = ensureContext();
        if (!audio) return false;

        try {
            const buffer = await getDecodedBuffer(id);
            const src = audio.createBufferSource();
            src.buffer = buffer;
            const g = audio.createGain();
            g.gain.value = typeof options.volume === 'number' ? clamp01(options.volume) : 0.85;
            src.connect(g);
            g.connect(options.asSfx ? sfxGain : customPlayerGain);
            src.start(audio.currentTime);
            return true;
        } catch (e) {
            return false;
        }
    }

    async function deleteCustomSound(id) {
        if (!id) return;
        if (customPlayerState.trackId === id && !customPlayerState.isBuiltin) {
            stopCustomTrack();
        }
        decodedBufferCache.delete(id);
        if (objectUrlCache.has(id)) {
            try { URL.revokeObjectURL(objectUrlCache.get(id)); } catch (e) {}
            objectUrlCache.delete(id);
        }
        customTracksCache = customTracksCache.filter(t => t.id !== id);

        let mapChanged = false;
        Object.keys(eventMappings).forEach(ev => {
            if (eventMappings[ev] === id) {
                delete eventMappings[ev];
                mapChanged = true;
            }
        });
        if (mapChanged) saveMappings();

        await idbDelete(id);
        emitChange('customSounds');
    }

    function mapEventToCustom(eventName, idOrNull) {
        const canonical = normalizeEventName(eventName);
        if (!idOrNull) {
            delete eventMappings[canonical];
        } else {
            eventMappings[canonical] = idOrNull;
            getDecodedBuffer(idOrNull).catch(() => {});
        }
        saveMappings();
        emitChange('mappings');
        return { ...eventMappings };
    }

    function getEventMappings() {
        return { ...eventMappings };
    }

    function getBuiltinTracks() {
        return builtinTracks.map(t => ({ ...t }));
    }

    function getMediaManifest() {
        return mediaManifest;
    }

    // --- Full Playlist-Capable Audio Element (Lyria + Local Custom) ---
    function ensureCustomAudioElement() {
        if (!customAudioEl) {
            customAudioEl = new Audio();
            if (!isFileProtocol()) {
                customAudioEl.crossOrigin = 'anonymous';
            }
            customAudioEl.preload = 'metadata';
            customAudioEl.loop = customPlayerState.loop;

            customAudioEl.addEventListener('loadedmetadata', () => {
                customPlayerState.duration = Number.isFinite(customAudioEl.duration) ? customAudioEl.duration : 0;
                if (customPlayerState.isBuiltin && customPlayerState.currentTrack && customPlayerState.duration > 0) {
                    customPlayerState.currentTrack.durationSec = customPlayerState.duration;
                }
                emitChange('customPlayer');
            });

            customAudioEl.addEventListener('durationchange', () => {
                customPlayerState.duration = Number.isFinite(customAudioEl.duration) ? customAudioEl.duration : 0;
                emitActiveSound('timeupdate');
            });

            customAudioEl.addEventListener('timeupdate', () => {
                customPlayerState.currentTime = Number.isFinite(customAudioEl.currentTime) ? customAudioEl.currentTime : 0;
                const now = performance.now();
                if (now - lastTimeEmitTs >= 240) {
                    lastTimeEmitTs = now;
                    emitActiveSound('timeupdate');
                }
            });

            customAudioEl.addEventListener('ended', () => {
                if (!customAudioEl.loop) {
                    customPlayerState.playing = false;
                    const pool = customPlayerState.isBuiltin ? builtinTracks : customTracksCache;
                    if (pool.length > 1) {
                        nextTrack().catch(() => {
                            emitChange('customPlayer');
                        });
                    } else {
                        emitChange('customPlayer');
                    }
                }
            });

            customAudioEl.addEventListener('pause', () => {
                if (customPlayerState.playing) {
                    customPlayerState.playing = false;
                    emitChange('customPlayer');
                }
            });

            customAudioEl.addEventListener('play', () => {
                if (!customPlayerState.playing) {
                    customPlayerState.playing = true;
                    emitChange('customPlayer');
                }
            });
        }

        const audio = ensureContext();
        if (audio && !customMediaSource) {
            try {
                customMediaSource = audio.createMediaElementSource(customAudioEl);
                customMediaSource.connect(customPlayerGain);
                customAudioEl.volume = 1.0;
            } catch (e) {
                customAudioEl.volume = settings.enabled ? settings.customVolume : 0;
            }
        }
        return customAudioEl;
    }

    function waitMs(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async function startElementPlaybackWithCrossfade(el, srcUrl, meta, opts = {}) {
        const opId = ++playbackOpId;
        const wasPlaying = Boolean(el && !el.paused && customPlayerState.trackId);

        if (wasPlaying) {
            rampCustomPlayerGain(0.0001, 0.08);
            await waitMs(85);
            if (opId !== playbackOpId) return getPlayerState();
        }

        if (typeof opts.loop === 'boolean') {
            customPlayerState.loop = opts.loop;
            settings.loop = opts.loop;
            saveSettings();
        }
        el.loop = customPlayerState.loop;

        if (customPlayerState.trackId && customPlayerState.trackId !== meta.id) {
            playHistory.push(customPlayerState.trackId);
            if (playHistory.length > 30) playHistory.shift();
        }

        const needsSrcSwap = el.getAttribute('data-track-id') !== meta.id || !el.src;
        if (needsSrcSwap) {
            el.pause();
            el.src = srcUrl;
            el.setAttribute('data-track-id', meta.id);
            customPlayerState.currentTime = 0;
            customPlayerState.duration = meta.durationSec || 0;
        }

        customPlayerState.trackId = meta.id;
        customPlayerState.trackName = meta.title;
        customPlayerState.isBuiltin = Boolean(meta.isBuiltin);
        customPlayerState.source = meta.isBuiltin ? 'lyria' : 'custom';
        customPlayerState.currentTrack = meta.trackObj || null;

        // Start silently and ramp smoothly to prevent clicks/pops
        if (ctx && customPlayerGain && customMediaSource) {
            const now = ctx.currentTime;
            customPlayerGain.gain.cancelScheduledValues(now);
            customPlayerGain.gain.setValueAtTime(0.0001, now);
        }

        await el.play();
        if (opId !== playbackOpId) return getPlayerState();

        rampCustomPlayerGain(settings.customVolume, 0.14);
        customPlayerState.playing = true;
        customPlayerState.duration = Number.isFinite(el.duration) && el.duration > 0
            ? el.duration
            : (meta.durationSec || customPlayerState.duration);
        emitChange('customPlayer');
        return getPlayerState();
    }

    async function playBuiltinTrack(id, opts = {}) {
        if (!initialized) init();
        if (!builtinTracks.length) return null;

        const track = id
            ? builtinTracks.find(t => t.id === id)
            : builtinTracks[0];
        if (!track) throw new Error('Built-in track not found: ' + id);

        const el = ensureCustomAudioElement();
        return startElementPlaybackWithCrossfade(el, track.file, {
            id: track.id,
            title: track.title,
            isBuiltin: true,
            durationSec: track.durationSec || 0,
            trackObj: track
        }, opts);
    }

    async function playCustomTrack(id, opts = {}) {
        if (!initialized) init();

        // Allow playCustomTrack to seamlessly play a built-in Lyria track if matched by ID
        if (id && builtinTracks.some(t => t.id === id)) {
            return playBuiltinTrack(id, opts);
        }

        if (!id) {
            const tracks = customTracksCache.length ? customTracksCache : await listCustomSounds();
            if (!tracks.length) {
                if (builtinTracks.length) return playBuiltinTrack(builtinTracks[0].id, opts);
                return null;
            }
            id = tracks[0].id;
        }
        const record = await idbGet(id);
        if (!record || !record.data) throw new Error('Track not found.');

        if (!customTracksCache.length) {
            await listCustomSounds();
        }

        const el = ensureCustomAudioElement();
        let url = objectUrlCache.get(id);
        if (!url) {
            const blob = new Blob([record.data], { type: record.type || 'audio/mpeg' });
            url = URL.createObjectURL(blob);
            objectUrlCache.set(id, url);
        }

        return startElementPlaybackWithCrossfade(el, url, {
            id,
            title: record.name,
            isBuiltin: false,
            durationSec: 0,
            trackObj: {
                id,
                title: record.name,
                name: record.name,
                subtitle: 'Local Custom Audio',
                builtin: false,
                source: 'custom'
            }
        }, opts);
    }

    async function playTrack(id, opts = {}) {
        if (!initialized) init();
        if (!id) {
            return playBuiltinTrack(null, opts);
        }
        if (builtinTracks.some(t => t.id === id)) {
            return playBuiltinTrack(id, opts);
        }
        return playCustomTrack(id, opts);
    }

    async function playCustomSound(id, options = {}) {
        if (options && (options.asSfx || options.oneShot)) {
            return playCustomOneShot(id, options);
        }
        try {
            await playTrack(id, options);
            return true;
        } catch (e) {
            return playCustomOneShot(id, options);
        }
    }

    function pauseCustomTrack() {
        const opId = ++playbackOpId;
        customPlayerState.playing = false;
        emitChange('customPlayer');

        if (customAudioEl && !customAudioEl.paused) {
            rampCustomPlayerGain(0.0001, 0.07);
            setTimeout(() => {
                if (opId !== playbackOpId) return;
                try { customAudioEl.pause(); } catch (e) {}
            }, 75);
        }
    }

    function resumeCustomTrack() {
        if (customAudioEl && customPlayerState.trackId) {
            const opId = ++playbackOpId;
            ensureContext();
            if (ctx && customPlayerGain && customMediaSource) {
                const now = ctx.currentTime;
                customPlayerGain.gain.cancelScheduledValues(now);
                customPlayerGain.gain.setValueAtTime(0.0001, now);
            }
            customAudioEl.play().then(() => {
                if (opId !== playbackOpId) return;
                rampCustomPlayerGain(settings.customVolume, 0.11);
                customPlayerState.playing = true;
                emitChange('customPlayer');
            }).catch(() => {});
        }
    }

    function stopCustomTrack() {
        const opId = ++playbackOpId;
        if (customAudioEl && !customAudioEl.paused) {
            rampCustomPlayerGain(0.0001, 0.06);
            setTimeout(() => {
                if (opId !== playbackOpId) return;
                try {
                    customAudioEl.pause();
                    customAudioEl.currentTime = 0;
                } catch (e) {}
            }, 65);
        } else if (customAudioEl) {
            try { customAudioEl.currentTime = 0; } catch (e) {}
        }
        customPlayerState.playing = false;
        customPlayerState.trackId = null;
        customPlayerState.trackName = '';
        customPlayerState.isBuiltin = false;
        customPlayerState.source = null;
        customPlayerState.currentTrack = null;
        customPlayerState.currentTime = 0;
        customPlayerState.duration = 0;
        emitChange('customPlayer');
    }

    async function togglePlayPause() {
        if (!initialized) init();
        if (customPlayerState.trackId) {
            if (customPlayerState.playing) {
                pauseCustomTrack();
            } else {
                resumeCustomTrack();
            }
            return getPlayerState();
        }

        // Default to first Built-in Gemini Lyria Original
        if (builtinTracks.length > 0) {
            return playBuiltinTrack(builtinTracks[0].id);
        }

        const tracks = customTracksCache.length ? customTracksCache : await listCustomSounds();
        if (tracks.length > 0) {
            return playCustomTrack(tracks[0].id);
        }

        // Fallback: toggle ambient if no tracks exist
        if (ambientActiveMode !== 'off') {
            stopAmbient();
        } else {
            startAmbient(lastNonOffAmbientMode || 'bridge');
        }
        return getPlayerState();
    }

    async function getActivePlaylistPool() {
        if (customPlayerState.trackId && !customPlayerState.isBuiltin) {
            const custom = customTracksCache.length ? customTracksCache : await listCustomSounds();
            if (custom.length) return { pool: custom, isBuiltin: false };
        }
        if (builtinTracks.length) {
            return { pool: builtinTracks, isBuiltin: true };
        }
        const custom = customTracksCache.length ? customTracksCache : await listCustomSounds();
        return { pool: custom, isBuiltin: false };
    }

    async function nextTrack() {
        const { pool, isBuiltin } = await getActivePlaylistPool();
        if (!pool.length) return null;

        const curIdx = pool.findIndex(t => t.id === customPlayerState.trackId);
        let nextIdx = 0;
        if (customPlayerState.shuffle && pool.length > 1) {
            do {
                nextIdx = Math.floor(Math.random() * pool.length);
            } while (nextIdx === curIdx);
        } else {
            nextIdx = curIdx >= 0 ? (curIdx + 1) % pool.length : 0;
        }
        return isBuiltin ? playBuiltinTrack(pool[nextIdx].id) : playCustomTrack(pool[nextIdx].id);
    }

    async function prevTrack() {
        if (customAudioEl && customPlayerState.trackId && customAudioEl.currentTime > 3) {
            seekCustomSound(0);
            return getPlayerState();
        }

        const { pool, isBuiltin } = await getActivePlaylistPool();
        if (!pool.length) return null;

        if (customPlayerState.shuffle && playHistory.length > 0) {
            const prevId = playHistory.pop();
            if (pool.some(t => t.id === prevId)) {
                return isBuiltin ? playBuiltinTrack(prevId) : playCustomTrack(prevId);
            }
        }

        const curIdx = pool.findIndex(t => t.id === customPlayerState.trackId);
        const prevIdx = curIdx >= 0
            ? (curIdx - 1 + pool.length) % pool.length
            : pool.length - 1;
        return isBuiltin ? playBuiltinTrack(pool[prevIdx].id) : playCustomTrack(pool[prevIdx].id);
    }

    function seekCustomSound(seconds) {
        if (!customAudioEl || !customPlayerState.trackId) return 0;
        const dur = Number.isFinite(customAudioEl.duration) ? customAudioEl.duration : customPlayerState.duration;
        const target = Math.max(0, Math.min(dur || 0, Number(seconds) || 0));
        try {
            customAudioEl.currentTime = target;
        } catch (e) {}
        customPlayerState.currentTime = target;
        emitChange('customPlayer');
        return target;
    }

    function seek(pct) {
        if (!customAudioEl || !customPlayerState.trackId) return 0;
        const dur = Number.isFinite(customAudioEl.duration) && customAudioEl.duration > 0
            ? customAudioEl.duration
            : customPlayerState.duration;
        if (!dur || dur <= 0) return 0;
        const raw = Number(pct);
        if (Number.isNaN(raw)) return 0;
        // Accept both 0..1 normalized fraction and 0..100 percentage cleanly
        const frac = raw > 1 ? clamp01(raw / 100) : clamp01(raw);
        return seekCustomSound(frac * dur);
    }

    function setLoop(loop) {
        const val = Boolean(loop);
        customPlayerState.loop = val;
        settings.loop = val;
        if (customAudioEl) customAudioEl.loop = val;
        saveSettings();
        emitChange('customPlayer');
        return val;
    }

    function setShuffle(shuffle) {
        const val = Boolean(shuffle);
        customPlayerState.shuffle = val;
        settings.shuffle = val;
        saveSettings();
        emitChange('customPlayer');
        return val;
    }

    function getPlayerState() {
        const activeList = customPlayerState.isBuiltin ? builtinTracks : customTracksCache;
        const curIdx = activeList.findIndex(t => t.id === customPlayerState.trackId);
        const curTime = customAudioEl && Number.isFinite(customAudioEl.currentTime)
            ? customAudioEl.currentTime
            : customPlayerState.currentTime;
        const dur = customAudioEl && Number.isFinite(customAudioEl.duration) && customAudioEl.duration > 0
            ? customAudioEl.duration
            : (customPlayerState.duration || (customPlayerState.currentTrack && customPlayerState.currentTrack.durationSec) || 0);
        const curTrack = customPlayerState.currentTrack ? { ...customPlayerState.currentTrack } : null;

        return {
            trackId: customPlayerState.trackId,
            currentId: customPlayerState.trackId,
            trackName: customPlayerState.trackName,
            trackIndex: curIdx,
            trackCount: activeList.length,
            isBuiltin: customPlayerState.isBuiltin,
            source: customPlayerState.source,
            currentTrack: curTrack,
            cover: (curTrack && curTrack.cover) || '',
            subtitle: (curTrack && curTrack.subtitle) || '',
            mood: (curTrack && curTrack.mood) || '',
            model: (curTrack && curTrack.model) || '',
            playing: customPlayerState.playing,
            currentTime: curTime || 0,
            duration: dur || 0,
            progress: dur > 0 ? clamp01((curTime || 0) / dur) : 0,
            volume: settings.customVolume,
            loop: customPlayerState.loop,
            shuffle: customPlayerState.shuffle,
            builtinTracks: builtinTracks.map(t => ({ ...t })),
            tracks: customTracksCache.slice()
        };
    }

    // ---------------------------------------------------------------------
    // 10. YOUTUBE / YOUTUBE MUSIC URL PARSER & EMBED CONTROLLER
    // ---------------------------------------------------------------------
    function parseYouTubeUrl(rawInput) {
        const input = String(rawInput || '').trim();
        if (!input) {
            return { valid: false, type: null, videoId: null, listId: null, embedUrl: null, label: '', error: 'Please paste a YouTube or YouTube Music URL.' };
        }

        if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
            return buildYtResult('video', input, null, `YouTube Track (${input})`);
        }

        let urlObj;
        try {
            const withProto = /^https?:\/\//i.test(input) ? input : 'https://' + input;
            urlObj = new URL(withProto);
        } catch (e) {
            return { valid: false, type: null, videoId: null, listId: null, embedUrl: null, label: '', error: 'Invalid URL format.' };
        }

        const host = urlObj.hostname.toLowerCase().replace(/^www\./, '');
        const validHosts = ['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'youtube-nocookie.com'];
        if (!validHosts.includes(host)) {
            return { valid: false, type: null, videoId: null, listId: null, embedUrl: null, label: '', error: 'URL must be from youtube.com, music.youtube.com, or youtu.be.' };
        }

        let videoId = null;
        let listId = urlObj.searchParams.get('list') || null;
        const pathParts = urlObj.pathname.split('/').filter(Boolean);

        if (host === 'youtu.be') {
            videoId = pathParts[0] || null;
        } else if (urlObj.pathname.startsWith('/watch')) {
            videoId = urlObj.searchParams.get('v') || null;
        } else if (pathParts[0] === 'embed' || pathParts[0] === 'live' || pathParts[0] === 'shorts') {
            videoId = pathParts[1] || null;
        } else if (pathParts[0] === 'playlist') {
            listId = urlObj.searchParams.get('list') || null;
        }

        if (videoId && !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
            videoId = null;
        }
        if (listId && !/^[a-zA-Z0-9_-]{8,64}$/.test(listId)) {
            listId = null;
        }

        if (!videoId && !listId) {
            return { valid: false, type: null, videoId: null, listId: null, embedUrl: null, label: '', error: 'Could not find a video or playlist ID in that link.' };
        }

        const isMusic = host === 'music.youtube.com';
        const type = videoId && listId ? 'video+playlist' : (listId ? 'playlist' : 'video');
        const label = isMusic
            ? (listId && !videoId ? 'YT Music Playlist' : `YT Music (${videoId})`)
            : (listId && !videoId ? 'YouTube Playlist' : `YouTube (${videoId})`);

        return buildYtResult(type, videoId, listId, label);
    }

    function buildYtResult(type, videoId, listId, label) {
        const params = new URLSearchParams();
        params.set('rel', '0');
        params.set('modestbranding', '1');
        params.set('playsinline', '1');
        params.set('autoplay', '1');
        if (!isFileProtocol() && global.location && global.location.origin && global.location.origin !== 'null') {
            params.set('origin', global.location.origin);
        }

        let embedUrl;
        if (videoId) {
            if (listId) params.set('list', listId);
            embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
        } else {
            params.set('listType', 'playlist');
            params.set('list', listId);
            embedUrl = `https://www.youtube.com/embed/videoseries?${params.toString()}`;
        }

        return {
            valid: true,
            type,
            videoId,
            listId,
            embedUrl,
            label,
            fileProtocolWarning: isFileProtocol()
        };
    }

    function getYouTubePresets() {
        return [...BUILTIN_YT_PRESETS, ...userYtPresets];
    }

    function saveYouTubePreset(label, url) {
        const parsed = parseYouTubeUrl(url);
        if (!parsed.valid) {
            throw new Error(parsed.error || 'Invalid YouTube URL');
        }
        const preset = {
            id: 'yt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            label: String(label || parsed.label || 'Custom Station').trim().slice(0, 40),
            url: String(url).trim(),
            builtin: false
        };
        userYtPresets.push(preset);
        saveUserYtPresets();
        emitChange('ytPresets');
        return preset;
    }

    function deleteYouTubePreset(id) {
        const before = userYtPresets.length;
        userYtPresets = userYtPresets.filter(p => p.id !== id);
        if (userYtPresets.length !== before) {
            saveUserYtPresets();
            emitChange('ytPresets');
        }
    }

    function setLastYouTubeTrack(parsed) {
        lastYtTrack = parsed || null;
        ytActive = Boolean(parsed && parsed.valid);
        try {
            if (lastYtTrack) {
                localStorage.setItem(STORAGE_KEY_YT_LAST, JSON.stringify(lastYtTrack));
            } else {
                localStorage.removeItem(STORAGE_KEY_YT_LAST);
            }
        } catch (e) {}

        if (ytActive && lastYtTrack) {
            externalActiveSound = {
                type: 'youtube',
                title: lastYtTrack.label || 'YouTube Music',
                subtitle: 'YouTube Music Stream',
                playing: true,
                sourceLabel: 'YT MUSIC',
                url: lastYtTrack.embedUrl || null,
                embedUrl: lastYtTrack.embedUrl || null
            };
        } else if (externalActiveSound && externalActiveSound.type === 'youtube') {
            externalActiveSound = null;
        }
        emitChange('youtube');
    }

    function getLastYouTubeTrack() {
        return lastYtTrack;
    }

    function renderYouTubeEmbed(containerEl, urlOrParsed, customLabel) {
        if (!containerEl) return null;
        const parsed = typeof urlOrParsed === 'string' ? parseYouTubeUrl(urlOrParsed) : urlOrParsed;
        if (!parsed || !parsed.valid) {
            return parsed || { valid: false, error: 'Invalid YouTube link.' };
        }
        const track = { ...parsed, label: customLabel || parsed.label };
        containerEl.innerHTML = '';

        if (isFileProtocol()) {
            const notice = document.createElement('div');
            notice.className = 'yt-file-protocol-notice';
            notice.innerHTML = '<strong>Local file mode detected (file://)</strong> — YouTube may block embedded playback from <code>file://</code>. Run a local server (e.g. <code>python -m http.server</code>) for full YouTube Music playback, or use the <strong>Lyria Originals / Custom Sounds</strong> tabs for local audio.';
            containerEl.appendChild(notice);
        }

        const iframe = document.createElement('iframe');
        iframe.className = 'yt-embed-iframe';
        iframe.src = track.embedUrl;
        iframe.title = track.label || 'YouTube Music Player';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        containerEl.appendChild(iframe);

        setLastYouTubeTrack(track);
        return track;
    }

    // ---------------------------------------------------------------------
    // 11. REAL-TIME AUDIO ANALYSER & SPECTRUM VISUALIZER DATA
    // ---------------------------------------------------------------------
    function getFrequencyData(targetArray) {
        const out = targetArray instanceof Uint8Array ? targetArray : spectrumBuffer;
        const len = out.length;

        if (!settings.enabled) {
            for (let i = 0; i < len; i++) {
                out[i] = Math.floor(out[i] * 0.75);
            }
            return out;
        }

        let hasLiveSignal = false;
        if (analyser && analyserData && ctx && ctx.state === 'running') {
            analyser.getByteFrequencyData(analyserData);
            let maxVal = 0;
            const copyLen = Math.min(len, analyserData.length);
            for (let i = 0; i < copyLen; i++) {
                if (analyserData[i] > maxVal) maxVal = analyserData[i];
            }
            if (maxVal > 2) {
                hasLiveSignal = true;
                for (let i = 0; i < len; i++) {
                    const srcIdx = Math.min(analyserData.length - 1, Math.floor((i / len) * analyserData.length));
                    out[i] = analyserData[srcIdx];
                }
            }
        }

        if (!hasLiveSignal) {
            const externalPlaying = Boolean(ytActive || (externalActiveSound && externalActiveSound.playing));
            if (externalPlaying) {
                // Smooth simulated organic wave fallback when cross-origin YouTube iframe is playing
                const t = performance.now() * 0.0028;
                for (let i = 0; i < len; i++) {
                    const norm = i / len;
                    const envelope = Math.sin(norm * Math.PI) * 0.85 + 0.15;
                    const wave1 = Math.sin(t * 1.4 + i * 0.24) * 0.5 + 0.5;
                    const wave2 = Math.sin(t * 2.7 - i * 0.17) * 0.5 + 0.5;
                    const wave3 = Math.cos(t * 0.9 + i * 0.41) * 0.5 + 0.5;
                    const val = (wave1 * 0.45 + wave2 * 0.35 + wave3 * 0.2) * envelope * 185;
                    out[i] = Math.max(12, Math.min(230, Math.round(val)));
                }
            } else {
                for (let i = 0; i < len; i++) {
                    out[i] = Math.floor(out[i] * 0.8);
                }
            }
        }

        return out;
    }

    function getAudioLevel() {
        if (!settings.enabled) return 0;

        let level = 0;
        if (analyser && analyserData && ctx && ctx.state === 'running') {
            analyser.getByteFrequencyData(analyserData);
            let sum = 0;
            const bins = Math.min(32, analyserData.length);
            for (let i = 0; i < bins; i++) {
                sum += analyserData[i];
            }
            level = Math.min(1, (sum / (bins * 255)) * 1.8);
        }

        const externalPlaying = Boolean(ytActive || (externalActiveSound && externalActiveSound.playing));
        if (externalPlaying && level < 0.05) {
            const t = performance.now() * 0.0022;
            level = 0.09 + 0.045 * Math.sin(t) + 0.025 * Math.sin(t * 2.3);
        }

        return Math.max(0, Math.min(1, level));
    }

    function getSpectrumBands() {
        const data = getFrequencyData(spectrumBuffer);
        const len = data.length || 64;
        const bassEnd = Math.max(1, Math.floor(len * 0.12));
        const midEnd = Math.max(bassEnd + 1, Math.floor(len * 0.42));

        let bassSum = 0;
        let midSum = 0;
        let trebleSum = 0;
        for (let i = 0; i < len; i++) {
            const v = data[i] / 255;
            if (i < bassEnd) bassSum += v;
            else if (i < midEnd) midSum += v;
            else trebleSum += v;
        }

        const bass = clamp01(bassSum / bassEnd);
        const mid = clamp01(midSum / (midEnd - bassEnd));
        const treble = clamp01(trebleSum / Math.max(1, len - midEnd));
        const level = clamp01(bass * 0.45 + mid * 0.35 + treble * 0.2);

        return { bass, mid, treble, level };
    }

    // ---------------------------------------------------------------------
    // 12. VOLUME, PACK & STATE CONTROLS
    // ---------------------------------------------------------------------
    function setEnabled(bool) {
        settings.enabled = Boolean(bool);
        applyGainSettings();
        if (customAudioEl && !customMediaSource) {
            customAudioEl.volume = settings.enabled ? settings.customVolume : 0;
        }
        saveSettings();
        emitChange('enabled');
        return settings.enabled;
    }

    function toggleMute() {
        return setEnabled(!settings.enabled);
    }

    function setSfxVolume(val) {
        settings.sfxVolume = clamp01(val);
        applyGainSettings();
        saveSettings();
        emitChange('sfxVolume');
        return settings.sfxVolume;
    }

    function setAmbientVolume(val) {
        settings.ambientVolume = clamp01(val);
        applyGainSettings();
        saveSettings();
        emitChange('ambientVolume');
        return settings.ambientVolume;
    }

    function setCustomVolume(val) {
        settings.customVolume = clamp01(val);
        applyGainSettings();
        if (customAudioEl && !customMediaSource) {
            customAudioEl.volume = settings.enabled ? settings.customVolume : 0;
        }
        saveSettings();
        emitChange('customVolume');
        return settings.customVolume;
    }

    function setSoundPack(packId) {
        if (!SOUND_PACKS.some(p => p.id === packId)) return settings.soundPack;
        settings.soundPack = packId;
        if (packId === 'gemini-studio') {
            preloadStudioSfx().catch(() => {});
        }
        saveSettings();
        emitChange('soundPack');
        return settings.soundPack;
    }

    function getState() {
        return {
            enabled: settings.enabled,
            sfxVolume: settings.sfxVolume,
            ambientVolume: settings.ambientVolume,
            customVolume: settings.customVolume,
            musicVolume: settings.customVolume,
            soundPack: settings.soundPack,
            ambientMode: ambientActiveMode,
            eventMappings: { ...eventMappings },
            customPlayer: getPlayerState(),
            activeSound: getActiveSoundState(),
            studioSfx: getStudioSfxStatus(),
            ytActive,
            lastYtTrack,
            isFileProtocol: isFileProtocol()
        };
    }

    function onChange(cb) {
        if (typeof cb === 'function') listeners.add(cb);
        return () => listeners.delete(cb);
    }

    // Auto-load persisted settings, bind gesture unlock, and hydrate manifest on script load
    loadPersistedState();
    bindFirstGestureUnlock();
    loadMediaManifest().catch(() => {});
    preloadStudioSfx().catch(() => {});

    // ---------------------------------------------------------------------
    // 13. PUBLIC API EXPORT (100% Round 1 + Round 2 + Round 3 Compatible)
    // ---------------------------------------------------------------------
    const CommandAudio = {
        init,
        playEvent,
        playSfx: playEvent,
        play: playEvent,

        // Master / Volumes / Packs
        setEnabled,
        isEnabled: () => settings.enabled,
        toggleMute,
        setSfxVolume,
        getSfxVolume: () => settings.sfxVolume,
        setAmbientVolume,
        getAmbientVolume: () => settings.ambientVolume,
        setCustomVolume,
        setMusicVolume: setCustomVolume,
        getMusicVolume: () => settings.customVolume,
        setVolume: setSfxVolume,
        setSoundPack,
        getSoundPacks: () => SOUND_PACKS.map(p => ({ ...p })),
        getEventNames: () => EVENT_NAMES.slice(),
        preloadStudioSfx,
        getStudioSfxStatus,

        // Gemini Media Manifest & Built-in Lyria Originals
        loadMediaManifest,
        getMediaManifest,
        getBuiltinTracks,
        playBuiltinTrack,
        playTrack,

        // Ambient Soundscapes
        startAmbient,
        stopAmbient,
        getAmbientModes: () => AMBIENT_MODES.map(m => ({ ...m })),
        getAmbientMode: () => ambientActiveMode,

        // Custom User Sounds (IndexedDB) + Event Mapping
        uploadCustomSound,
        listCustomSounds,
        playCustomSound,
        deleteCustomSound,
        mapEventToCustom,
        getEventMappings,

        // Full Music Player App Controls (Round 3 + Round 2 + Round 1 aliases)
        playCustomTrack,
        togglePlayPause,
        pauseTrack: pauseCustomTrack,
        pauseCustomSound: pauseCustomTrack,
        pauseCustomTrack,
        resumeTrack: resumeCustomTrack,
        resumeCustomSound: resumeCustomTrack,
        resumeCustomTrack,
        stopTrack: stopCustomTrack,
        stopCustomSound: stopCustomTrack,
        stopCustomTrack,
        nextTrack,
        nextCustomTrack: nextTrack,
        prevTrack,
        prevCustomTrack: prevTrack,
        seek,
        seekCustomSound,
        setLoop,
        setCustomTrackLoop: setLoop,
        setShuffle,
        getPlayerState,
        getCustomPlayerState: getPlayerState,

        // Active Sound Playing Telemetry
        onActiveSoundChange,
        getActiveSoundState,
        setExternalActiveSound,
        clearExternalActiveSound,

        // YouTube / YouTube Music Controller
        parseYouTubeUrl,
        getYouTubePresets,
        saveYouTubePreset,
        deleteYouTubePreset,
        renderYouTubeEmbed,
        getLastYouTubeTrack,
        setLastYouTubeTrack,
        isFileProtocol,

        // Analyser & Live Spectrum Visualizer Data
        getFrequencyData,
        getSpectrumData: getFrequencyData,
        getAudioLevel,
        getSpectrumBands,
        getState,
        onChange
    };

    global.CommandAudio = CommandAudio;
})(window);
