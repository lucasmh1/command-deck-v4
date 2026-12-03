/**
 * CommandWorld3D — WebGL2 + Three.js Photorealistic Futuristic 3D Command Library (Round 2)
 * Features:
 *  - Lazy/paused in HUD mode (zero GPU overhead until 3D View is activated)
 *  - Procedural PBR textures (albedo + bump + roughness) for polished marble/terrazzo floor,
 *    walnut bookcases, fluted architectural stone columns, and leather/foil book spines
 *  - Real-time PCFSoftShadowMap shadows + PMREMGenerator procedural environment reflections
 *  - Rich architectural library: coffered vaulted arches, skylight volumetric shafts,
 *    curved glass-and-brass 2nd-floor mezzanine, 16 walnut bookcases with ~1,280 instanced
 *    varied books, 4 reading tables with chairs & glowing brass desk lamps, 8 detailed
 *    multi-part workstation kiosks, and subtle purple -> reddish-orange -> greenish-blue
 *    aurora accent lighting
 *  - Smooth WASD + Arrow movement, Shift sprint, Space hop, Pointer Lock + drag-look fallback,
 *    sliding collisions, proximity/raycast station activation, and audio reactivity.
 *
 * Exposes: window.CommandWorld3D
 * Requires: Three.js UMD (window.THREE, r149)
 */
(function (global) {
    'use strict';

    var DEFAULT_STATIONS = [
        { id: 'matrix',       label: 'App Matrix',       subtitle: 'Neural & Web Endpoints',    color: '#14b8a6', icon: 'NET' },
        { id: 'markets',      label: 'Live Markets',     subtitle: 'Charts & Heatmaps',         color: '#06b6d4', icon: 'MKT' },
        { id: 'intel',        label: 'World Intel',      subtitle: 'Headlines & Feeds',         color: '#8b5cf6', icon: 'INT' },
        { id: 'surveillance', label: 'Surveillance',     subtitle: 'Live Uplinks & Radar',      color: '#f97316', icon: 'CAM' },
        { id: 'audio',        label: 'Audio & YT Music', subtitle: 'Soundscapes & Custom SFX',  color: '#a855f7', icon: 'AUD' },
        { id: 'synth',        label: 'Sonic Synth v5',   subtitle: 'Procedural Synthesizer',    color: '#22d3ee', icon: 'SYN' },
        { id: 'tools',        label: 'Chrono & Calcs',   subtitle: 'Unified Calc & Schedule',   color: '#fb7185', icon: 'OPS' },
        { id: 'arcade',       label: 'Arcade & Paint',   subtitle: 'Simulations & Canvas',      color: '#f43f5e', icon: 'ARC' }
    ];

    // Aurora spectrum stops: Purple -> Reddish-Orange -> Greenish-Blue
    var AURORA_STOPS = [
        0x8b5cf6, // royal purple
        0xf97316, // reddish-orange / sunset coral
        0x14b8a6  // luminous greenish-blue / teal
    ];

    // Eye-friendly obsidian/walnut/slate palettes with subtle theme emphasis
    var THEME_PALETTES = {
        emerald: {
            primary:   0x14b8a6,
            secondary: 0x8b5cf6,
            warm:      0xf97316,
            fog:       0x070a14,
            bg:        0x060912,
            ambient:   0x232a3d,
            hemiSky:   0x4a5d82,
            hemiGnd:   0x141012
        },
        violet: {
            primary:   0x8b5cf6,
            secondary: 0x14b8a6,
            warm:      0xf97316,
            fog:       0x080816,
            bg:        0x070713,
            ambient:   0x28223d,
            hemiSky:   0x5d4f8c,
            hemiGnd:   0x141016
        },
        amber: {
            primary:   0xf97316,
            secondary: 0x14b8a6,
            warm:      0xfbbf24,
            fog:       0x0b0912,
            bg:        0x090810,
            ambient:   0x302520,
            hemiSky:   0x735744,
            hemiGnd:   0x161012
        },
        crimson: {
            primary:   0xf43f5e,
            secondary: 0x8b5cf6,
            warm:      0xf97316,
            fog:       0x0b0813,
            bg:        0x090711,
            ambient:   0x301e2b,
            hemiSky:   0x73425c,
            hemiGnd:   0x160f14
        }
    };

    // Architectural layout constants
    var ROOM_RADIUS = 20.0;
    var WALK_MAX_RADIUS = 17.0;
    var CORE_COLLISION_RADIUS = 3.35;
    var STATION_RING_RADIUS = 13.4;
    var STATION_COLLIDER_RADIUS = 1.55;
    var TABLE_RING_RADIUS = 8.4;
    var TABLE_COLLIDER_RADIUS = 1.85;
    var PLAYER_EYE_HEIGHT = 1.72;
    var PROXIMITY_RADIUS = 4.65;
    var RAYCAST_MAX_DIST = 8.5;

    var state = {
        initialized: false,
        destroyed: false,
        paused: true,
        tabHidden: false,
        walkMode: false,
        pointerLocked: false,
        headBobEnabled: true,
        reducedMotion: false,
        rendererLabel: 'Fallback',
        themeName: 'emerald',
        theme: THEME_PALETTES.emerald,

        container: null,
        canvas: null,
        renderer: null,
        scene: null,
        camera: null,
        clock: null,
        rafId: 0,
        resizeObserver: null,
        envRenderTarget: null,

        callbacks: {
            onStationActivate: null,
            onStationProximity: null,
            onFootstep: null,
            onPointerLockChange: null,
            onTelemetry: null
        },

        stationsData: [],
        stationNodes: [],
        stationHitTargets: [],
        tableColliders: [],
        activeStation: null,
        hoveredStation: null,

        lights: {},
        auroraLights: [],
        themeMaterials: {
            primaryEmissive: [],
            secondaryEmissive: [],
            primaryLine: [],
            secondaryLine: [],
            auroraEmissive: []
        },
        coreGroup: null,
        holoRings: [],
        coreCrystal: null,
        coreBeamMat: null,
        skylightShaftMats: [],
        starDome: null,
        floorEqRing: null,
        spectrumPillars: null,
        spectrumPillarCount: 24,
        spectrumBarLevels: null,
        dataNodes: null,
        dataNodeMeta: [],
        particles: null,
        particleGeo: null,
        particleBaseY: null,
        particleBaseX: null,
        particleBaseZ: null,
        particlePhases: null,

        spectrumBins: null,
        audioTarget: 0,
        audioSmooth: 0,
        audioBass: 0,
        audioMid: 0,
        audioTreble: 0,

        sfxCooldowns: Object.create(null),

        player: {
            pos: null,
            vel: null,
            yaw: 0,
            pitch: -0.04,
            targetYaw: 0,
            targetPitch: -0.04,
            roll: 0,
            vy: 0,
            grounded: true,
            landDip: 0,
            bobPhase: 0,
            stepAccum: 0,
            baseFov: 60
        },
        ambientAngle: 0.35,
        focusAnim: null,

        keys: Object.create(null),
        dragging: false,
        dragMoved: false,
        dragStartX: 0,
        dragStartY: 0,
        lastMouseX: 0,
        lastMouseY: 0,
        pointerNdc: null,
        raycaster: null,

        lastTelemetryTime: 0,
        frameCount: 0,
        fpsTimer: 0,
        currentFps: 60,
        elapsed: 0,

        handlers: {},
        disposables: {
            geometries: [],
            materials: [],
            textures: []
        }
    };

    function trackGeo(g) { state.disposables.geometries.push(g); return g; }
    function trackMat(m) { state.disposables.materials.push(m); return m; }
    function trackTex(t) { state.disposables.textures.push(t); return t; }

    function clamp(v, min, max) { return v < min ? min : (v > max ? max : v); }
    function lerp(a, b, t) { return a + (b - a) * t; }

    function normalizeAngle(a) {
        while (a > Math.PI) a -= Math.PI * 2;
        while (a < -Math.PI) a += Math.PI * 2;
        return a;
    }

    function lerpAngle(a, b, t) {
        var diff = normalizeAngle(b - a);
        return a + diff * t;
    }

    function isTypingInInput() {
        var el = document.activeElement;
        if (!el) return false;
        var tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    }

    // Smoothly sample purple -> reddish-orange -> greenish-blue aurora cycle
    var _auroraTmpA = null;
    var _auroraTmpB = null;
    function sampleAuroraColor(phase, targetColor) {
        if (!_auroraTmpA) {
            _auroraTmpA = new THREE.Color();
            _auroraTmpB = new THREE.Color();
        }
        var p = ((phase % 3) + 3) % 3;
        var idx = Math.floor(p);
        var frac = p - idx;
        var smoothFrac = frac * frac * (3 - 2 * frac);
        _auroraTmpA.setHex(AURORA_STOPS[idx % 3]);
        _auroraTmpB.setHex(AURORA_STOPS[(idx + 1) % 3]);
        return targetColor.copy(_auroraTmpA).lerp(_auroraTmpB, smoothFrac);
    }

    // Cooldown-guarded SFX bridge to window.CommandAudio (never spams, safely guarded)
    function playWorldSfx(eventName, cooldownMs) {
        if (!eventName) return false;
        var now = performance.now();
        var minGap = typeof cooldownMs === 'number' ? cooldownMs : 120;
        var last = state.sfxCooldowns[eventName] || 0;
        if ((now - last) < minGap) return false;
        state.sfxCooldowns[eventName] = now;

        var audio = global.CommandAudio;
        if (!audio) return false;
        try {
            if (typeof audio.isEnabled === 'function' && !audio.isEnabled()) return false;
            if (typeof audio.playSfx === 'function') {
                audio.playSfx(eventName);
                return true;
            }
            if (typeof audio.playEvent === 'function') {
                audio.playEvent(eventName);
                return true;
            }
            if (typeof audio.play === 'function') {
                audio.play(eventName);
                return true;
            }
        } catch (e) { /* audio engine guarded */ }
        return false;
    }

    // Multi-band audio spectrum sampler (zero per-frame allocations, safely guarded)
    function sampleAudioReactivity(dt) {
        if (!state.spectrumBins) {
            state.spectrumBins = new Uint8Array(64);
        }
        var bins = state.spectrumBins;
        var hasSpectrum = false;
        var targetBass = 0;
        var targetMid = 0;
        var targetTreble = 0;
        var targetLevel = state.audioTarget || 0;

        var audio = global.CommandAudio;
        if (audio) {
            try {
                if (typeof audio.getSpectrumData === 'function') {
                    var data = audio.getSpectrumData(bins);
                    if (data && data.length > 0) {
                        if (data !== bins) {
                            var copyLen = Math.min(bins.length, data.length);
                            for (var c = 0; c < copyLen; c++) bins[c] = data[c];
                        }
                        hasSpectrum = true;
                    }
                } else if (typeof audio.getFrequencyData === 'function') {
                    var fData = audio.getFrequencyData(bins);
                    if (fData && fData.length > 0) {
                        if (fData !== bins) {
                            var fLen = Math.min(bins.length, fData.length);
                            for (var f = 0; f < fLen; f++) bins[f] = fData[f];
                        }
                        hasSpectrum = true;
                    }
                }

                if (typeof audio.getSpectrumBands === 'function') {
                    var bands = audio.getSpectrumBands();
                    if (bands && typeof bands === 'object') {
                        targetBass = clamp(Number(bands.bass) || 0, 0, 1);
                        targetMid = clamp(Number(bands.mid) || 0, 0, 1);
                        targetTreble = clamp(Number(bands.treble) || 0, 0, 1);
                        var bLvl = clamp(Number(bands.level) || 0, 0, 1);
                        if (bLvl > targetLevel) targetLevel = bLvl;
                    }
                } else if (hasSpectrum) {
                    var bSum = 0, mSum = 0, tSum = 0;
                    for (var bi = 0; bi < 8; bi++) bSum += bins[bi];
                    for (var mi = 8; mi < 26; mi++) mSum += bins[mi];
                    for (var ti = 26; ti < 52; ti++) tSum += bins[ti];
                    targetBass = clamp((bSum / (8 * 255)) * 1.25, 0, 1);
                    targetMid = clamp((mSum / (18 * 255)) * 1.35, 0, 1);
                    targetTreble = clamp((tSum / (26 * 255)) * 1.5, 0, 1);
                }

                if (typeof audio.getAudioLevel === 'function') {
                    var lvl = clamp(Number(audio.getAudioLevel()) || 0, 0, 1);
                    if (lvl > targetLevel) targetLevel = lvl;
                }
            } catch (e) {
                hasSpectrum = false;
            }
        }

        if (!hasSpectrum) {
            for (var z = 0; z < bins.length; z++) bins[z] = 0;
        }

        var combined = Math.max(targetLevel, targetBass * 0.55 + targetMid * 0.35 + targetTreble * 0.25);
        if (targetBass < combined * 0.35) targetBass = combined * 0.45;
        if (targetMid < combined * 0.3) targetMid = combined * 0.4;
        if (targetTreble < combined * 0.25) targetTreble = combined * 0.35;

        // Asymmetric attack / smooth release for musical responsiveness without jitter
        var atk = 1 - Math.exp(-14 * dt);
        var rel = 1 - Math.exp(-5.5 * dt);
        state.audioSmooth = lerp(state.audioSmooth, combined, combined > state.audioSmooth ? atk : rel);
        state.audioBass = lerp(state.audioBass, targetBass, targetBass > state.audioBass ? atk : rel);
        state.audioMid = lerp(state.audioMid, targetMid, targetMid > state.audioMid ? atk : rel);
        state.audioTreble = lerp(state.audioTreble, targetTreble, targetTreble > state.audioTreble ? atk : rel);
    }

    // -------------------------------------------------------------------------
    // Procedural PBR Textures (Albedo + Bump + Roughness — zero external files)
    // -------------------------------------------------------------------------
    function createMarbleFloorTextures() {
        var size = 1024;
        var mapC = document.createElement('canvas');
        mapC.width = size; mapC.height = size;
        var mCtx = mapC.getContext('2d');

        var bumpC = document.createElement('canvas');
        bumpC.width = 512; bumpC.height = 512;
        var bCtx = bumpC.getContext('2d');

        var roughC = document.createElement('canvas');
        roughC.width = 512; roughC.height = 512;
        var rCtx = roughC.getContext('2d');

        // Base dark polished obsidian-slate marble
        mCtx.fillStyle = '#0d1320';
        mCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = '#888888';
        bCtx.fillRect(0, 0, 512, 512);
        // Low roughness (glossy polished stone)
        rCtx.fillStyle = '#383838';
        rCtx.fillRect(0, 0, 512, 512);

        // Subtle per-tile tonal variation (4x4 large architectural slabs)
        var tiles = 4;
        var tileSize = size / tiles;
        var tileSizeSmall = 512 / tiles;
        for (var tx = 0; tx < tiles; tx++) {
            for (var ty = 0; ty < tiles; ty++) {
                var shade = ((tx * 7 + ty * 13) % 5) * 2.5;
                mCtx.fillStyle = 'rgba(' + Math.round(16 + shade) + ',' + Math.round(23 + shade) + ',' + Math.round(37 + shade * 1.2) + ', 0.85)';
                mCtx.fillRect(tx * tileSize + 2, ty * tileSize + 2, tileSize - 4, tileSize - 4);

                var rVal = Math.round(48 + ((tx * 3 + ty * 5) % 4) * 8);
                rCtx.fillStyle = 'rgb(' + rVal + ',' + rVal + ',' + rVal + ')';
                rCtx.fillRect(tx * tileSizeSmall + 1, ty * tileSizeSmall + 1, tileSizeSmall - 2, tileSizeSmall - 2);
            }
        }

        // Organic marble veining + terrazzo mineral flecks
        for (var v = 0; v < 46; v++) {
            var sx = (Math.sin(v * 12.9898) * 0.5 + 0.5) * size;
            var sy = (Math.cos(v * 78.233) * 0.5 + 0.5) * size;
            mCtx.beginPath();
            mCtx.moveTo(sx, sy);
            var cx1 = sx + Math.sin(v * 3.1) * 180;
            var cy1 = sy + Math.cos(v * 2.7) * 180;
            var ex = sx + Math.cos(v * 5.3) * 320;
            var ey = sy + Math.sin(v * 4.1) * 320;
            mCtx.quadraticCurveTo(cx1, cy1, ex, ey);
            mCtx.strokeStyle = v % 5 === 0
                ? 'rgba(212, 175, 110, 0.085)' // subtle warm gold vein
                : 'rgba(148, 163, 194, 0.075)';
            mCtx.lineWidth = 0.8 + (v % 3) * 0.9;
            mCtx.stroke();

            bCtx.beginPath();
            bCtx.moveTo(sx * 0.5, sy * 0.5);
            bCtx.quadraticCurveTo(cx1 * 0.5, cy1 * 0.5, ex * 0.5, ey * 0.5);
            bCtx.strokeStyle = 'rgba(155, 155, 155, 0.14)';
            bCtx.lineWidth = 1;
            bCtx.stroke();
        }

        // Subtle terrazzo mineral speckles
        for (var f = 0; f < 420; f++) {
            var fx = Math.abs(Math.sin(f * 19.31) * 997) % size;
            var fy = Math.abs(Math.cos(f * 37.17) * 991) % size;
            var fr = 0.7 + (f % 3) * 0.55;
            mCtx.fillStyle = f % 7 === 0 ? 'rgba(214, 175, 108, 0.14)' : 'rgba(180, 198, 224, 0.08)';
            mCtx.fillRect(fx, fy, fr, fr);
        }

        // Recessed brass-inlaid architectural grout seams
        mCtx.strokeStyle = 'rgba(184, 146, 84, 0.36)';
        mCtx.lineWidth = 3;
        bCtx.strokeStyle = '#303030';
        bCtx.lineWidth = 2.5;
        rCtx.strokeStyle = '#b8b8b8'; // rougher seam
        rCtx.lineWidth = 2.5;

        for (var g = 0; g <= tiles; g++) {
            var p = g * tileSize;
            var ps = g * tileSizeSmall;
            mCtx.beginPath(); mCtx.moveTo(p, 0); mCtx.lineTo(p, size); mCtx.stroke();
            mCtx.beginPath(); mCtx.moveTo(0, p); mCtx.lineTo(size, p); mCtx.stroke();

            bCtx.beginPath(); bCtx.moveTo(ps, 0); bCtx.lineTo(ps, 512); bCtx.stroke();
            bCtx.beginPath(); bCtx.moveTo(0, ps); bCtx.lineTo(512, ps); bCtx.stroke();

            rCtx.beginPath(); rCtx.moveTo(ps, 0); rCtx.lineTo(ps, 512); rCtx.stroke();
            rCtx.beginPath(); rCtx.moveTo(0, ps); rCtx.lineTo(512, ps); rCtx.stroke();
        }

        function prepTex(canvas, isColor) {
            var t = new THREE.CanvasTexture(canvas);
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(7, 7);
            t.anisotropy = 4;
            if (isColor) t.encoding = THREE.sRGBEncoding;
            return trackTex(t);
        }

        return {
            map: prepTex(mapC, true),
            bumpMap: prepTex(bumpC, false),
            roughnessMap: prepTex(roughC, false)
        };
    }

    function createWalnutTextures() {
        var size = 512;
        var mapC = document.createElement('canvas');
        mapC.width = size; mapC.height = size;
        var mCtx = mapC.getContext('2d');

        var bumpC = document.createElement('canvas');
        bumpC.width = size; bumpC.height = size;
        var bCtx = bumpC.getContext('2d');

        var roughC = document.createElement('canvas');
        roughC.width = size; roughC.height = size;
        var rCtx = roughC.getContext('2d');

        // Rich dark espresso walnut base
        mCtx.fillStyle = '#2a1b14';
        mCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, size, size);
        rCtx.fillStyle = '#686868';
        rCtx.fillRect(0, 0, size, size);

        // Layered wood grain bands
        for (var i = 0; i < 160; i++) {
            var y = (i / 160) * size;
            var wave = Math.sin(i * 0.22) * 8;
            var dark = i % 3 === 0;
            mCtx.strokeStyle = dark ? 'rgba(18, 10, 7, 0.42)' : 'rgba(72, 46, 32, 0.28)';
            mCtx.lineWidth = 1.5 + (i % 4) * 0.9;
            mCtx.beginPath();
            mCtx.moveTo(0, y);
            mCtx.bezierCurveTo(size * 0.33, y + wave, size * 0.66, y - wave, size, y);
            mCtx.stroke();

            bCtx.strokeStyle = dark ? 'rgba(95, 95, 95, 0.35)' : 'rgba(150, 150, 150, 0.28)';
            bCtx.lineWidth = 1.5;
            bCtx.beginPath();
            bCtx.moveTo(0, y);
            bCtx.bezierCurveTo(size * 0.33, y + wave, size * 0.66, y - wave, size, y);
            bCtx.stroke();

            rCtx.strokeStyle = dark ? 'rgba(128, 128, 128, 0.25)' : 'rgba(85, 85, 85, 0.22)';
            rCtx.lineWidth = 2;
            rCtx.beginPath();
            rCtx.moveTo(0, y);
            rCtx.bezierCurveTo(size * 0.33, y + wave, size * 0.66, y - wave, size, y);
            rCtx.stroke();
        }

        function prepTex(canvas, isColor) {
            var t = new THREE.CanvasTexture(canvas);
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.anisotropy = 4;
            if (isColor) t.encoding = THREE.sRGBEncoding;
            return trackTex(t);
        }

        return {
            map: prepTex(mapC, true),
            bumpMap: prepTex(bumpC, false),
            roughnessMap: prepTex(roughC, false)
        };
    }

    function createFlutedStoneTextures() {
        var size = 512;
        var mapC = document.createElement('canvas');
        mapC.width = size; mapC.height = size;
        var mCtx = mapC.getContext('2d');

        var bumpC = document.createElement('canvas');
        bumpC.width = size; bumpC.height = size;
        var bCtx = bumpC.getContext('2d');

        var flutes = 16;
        var fw = size / flutes;
        for (var i = 0; i < flutes; i++) {
            var x = i * fw;
            var gColor = mCtx.createLinearGradient(x, 0, x + fw, 0);
            gColor.addColorStop(0.0, '#1f283b');
            gColor.addColorStop(0.25, '#121826');
            gColor.addColorStop(0.5, '#171f30');
            gColor.addColorStop(0.75, '#121826');
            gColor.addColorStop(1.0, '#242f45');
            mCtx.fillStyle = gColor;
            mCtx.fillRect(x, 0, fw + 0.5, size);

            var gBump = bCtx.createLinearGradient(x, 0, x + fw, 0);
            gBump.addColorStop(0.0, '#dcdcdc');
            gBump.addColorStop(0.5, '#353535');
            gBump.addColorStop(1.0, '#dcdcdc');
            bCtx.fillStyle = gBump;
            bCtx.fillRect(x, 0, fw + 0.5, size);
        }

        // Subtle horizontal masonry stone joints
        mCtx.strokeStyle = 'rgba(8, 12, 20, 0.45)';
        mCtx.lineWidth = 2;
        bCtx.strokeStyle = '#202020';
        bCtx.lineWidth = 2;
        for (var j = 1; j < 6; j++) {
            var jy = (j / 6) * size;
            mCtx.beginPath(); mCtx.moveTo(0, jy); mCtx.lineTo(size, jy); mCtx.stroke();
            bCtx.beginPath(); bCtx.moveTo(0, jy); bCtx.lineTo(size, jy); bCtx.stroke();
        }

        var mapT = new THREE.CanvasTexture(mapC);
        mapT.wrapS = THREE.RepeatWrapping; mapT.wrapT = THREE.RepeatWrapping;
        mapT.encoding = THREE.sRGBEncoding;
        var bumpT = new THREE.CanvasTexture(bumpC);
        bumpT.wrapS = THREE.RepeatWrapping; bumpT.wrapT = THREE.RepeatWrapping;
        return { map: trackTex(mapT), bumpMap: trackTex(bumpT) };
    }

    function createBookSpineTextures() {
        var w = 128;
        var h = 256;
        var mapC = document.createElement('canvas');
        mapC.width = w; mapC.height = h;
        var mCtx = mapC.getContext('2d');

        var bumpC = document.createElement('canvas');
        bumpC.width = w; bumpC.height = h;
        var bCtx = bumpC.getContext('2d');

        // Neutral light leather/cloth base (tinted per-instance by InstancedMesh color)
        var grad = mCtx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, '#b8b8b8');
        grad.addColorStop(0.2, '#e6e6e6');
        grad.addColorStop(0.8, '#dcdcdc');
        grad.addColorStop(1, '#9a9a9a');
        mCtx.fillStyle = grad;
        mCtx.fillRect(0, 0, w, h);

        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, w, h);

        // Subtle leather pebble grain
        for (var i = 0; i < 320; i++) {
            var gx = (i * 37) % w;
            var gy = (i * 73) % h;
            mCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
            mCtx.fillRect(gx, gy, 2, 2);
            bCtx.fillStyle = i % 2 === 0 ? '#969696' : '#6c6c6c';
            bCtx.fillRect(gx, gy, 2, 2);
        }

        // Raised spine bands + metallic gold/silver foil accents
        var bands = [26, 36, 94, 102, 206, 218];
        bands.forEach(function (by, idx) {
            mCtx.fillStyle = idx % 2 === 0 ? '#f6d58e' : '#e2e8f0';
            mCtx.fillRect(6, by, w - 12, 5);
            bCtx.fillStyle = '#e8e8e8';
            bCtx.fillRect(0, by - 1, w, 7);
        });

        // Spine title plate rectangle
        mCtx.fillStyle = 'rgba(18, 18, 24, 0.35)';
        mCtx.fillRect(14, 48, w - 28, 36);
        mCtx.strokeStyle = '#f2cc7c';
        mCtx.lineWidth = 2;
        mCtx.strokeRect(14, 48, w - 28, 36);

        var mapT = new THREE.CanvasTexture(mapC);
        mapT.encoding = THREE.sRGBEncoding;
        var bumpT = new THREE.CanvasTexture(bumpC);
        return { map: trackTex(mapT), bumpMap: trackTex(bumpT) };
    }

    function createParticleTexture() {
        var size = 64;
        var c = document.createElement('canvas');
        c.width = size; c.height = size;
        var ctx = c.getContext('2d');
        var g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
        g.addColorStop(0, 'rgba(255, 250, 240, 1.0)');
        g.addColorStop(0.28, 'rgba(215, 232, 255, 0.68)');
        g.addColorStop(0.65, 'rgba(140, 185, 255, 0.16)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
        return trackTex(new THREE.CanvasTexture(c));
    }

    function createStarfieldDomeTexture() {
        var size = 512;
        var c = document.createElement('canvas');
        c.width = size; c.height = size;
        var ctx = c.getContext('2d');

        // Deep cosmic indigo-obsidian radial sky
        var bg = ctx.createRadialGradient(size * 0.5, size * 0.5, 16, size * 0.5, size * 0.5, size * 0.52);
        bg.addColorStop(0.0, '#13223e');
        bg.addColorStop(0.45, '#0b1428');
        bg.addColorStop(0.85, '#070c19');
        bg.addColorStop(1.0, '#040710');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);

        // Soft aurora nebula wisps (emerald-cyan & violet-coral)
        var wisps = [
            { x: 0.36, y: 0.42, r: 0.34, col: 'rgba(20, 184, 166, 0.16)' },
            { x: 0.64, y: 0.56, r: 0.32, col: 'rgba(139, 92, 246, 0.15)' },
            { x: 0.52, y: 0.34, r: 0.24, col: 'rgba(249, 115, 22, 0.08)' }
        ];
        wisps.forEach(function (w) {
            var wg = ctx.createRadialGradient(w.x * size, w.y * size, 4, w.x * size, w.y * size, w.r * size);
            wg.addColorStop(0, w.col);
            wg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = wg;
            ctx.fillRect(0, 0, size, size);
        });

        // Crisp multi-scale starfield
        for (var i = 0; i < 240; i++) {
            var sx = (Math.abs(Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1) * size;
            var sy = (Math.abs(Math.cos(i * 78.233 + 2.7) * 23421.631) % 1) * size;
            var bright = 0.35 + (i % 7) * 0.1;
            var rad = (i % 19 === 0) ? 1.85 : ((i % 5 === 0) ? 1.25 : 0.75);
            ctx.fillStyle = i % 11 === 0
                ? 'rgba(165, 243, 252, ' + bright + ')'
                : (i % 13 === 0 ? 'rgba(253, 230, 138, ' + bright + ')' : 'rgba(241, 245, 249, ' + bright + ')');
            ctx.beginPath();
            ctx.arc(sx, sy, rad, 0, Math.PI * 2);
            ctx.fill();
        }

        var tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        return trackTex(tex);
    }

    function createStationScreenTexture(station, index) {
        var w = 512;
        var h = 320;
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        var accent = station.color || '#14b8a6';
        var title = (station.label || station.title || station.name || station.id || 'STATION').toUpperCase();
        var sub = station.subtitle || 'COMMAND LIBRARY TERMINAL';
        var code = 'TERM-0' + (index + 1);
        var badge = (station.icon || title.slice(0, 3)).toUpperCase();

        var bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0a1020');
        bg.addColorStop(0.55, '#0c1324');
        bg.addColorStop(1, '#080e1a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Subtle purple -> reddish-orange -> greenish-blue aurora top bar
        var auroraBar = ctx.createLinearGradient(0, 0, w, 0);
        auroraBar.addColorStop(0, '#8b5cf6');
        auroraBar.addColorStop(0.5, '#f97316');
        auroraBar.addColorStop(1, '#14b8a6');
        ctx.fillStyle = auroraBar;
        ctx.fillRect(0, 0, w, 5);

        // Soft top accent wash
        var glow = ctx.createRadialGradient(w * 0.5, 0, 12, w * 0.5, 0, w * 0.65);
        glow.addColorStop(0, accent + '3d');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // Subtle scanlines
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        for (var y = 6; y < h; y += 6) ctx.fillRect(0, y, w, 1);

        // Crisp inner frame
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(14, 16, w - 28, h - 30);

        // Telemetry header
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(24, 26, w - 48, 34);
        ctx.fillStyle = accent;
        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.fillText(code + '  //  READY', 36, 48);

        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
        ctx.fillText('[' + badge + ']', w - 36, 48);
        ctx.textAlign = 'left';

        // Main Title
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 34px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
        ctx.fillText(title, 36, 122, w - 72);

        // Subtitle
        ctx.fillStyle = 'rgba(148, 163, 184, 0.92)';
        ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(sub, 36, 152, w - 72);

        // Live-looking telemetry bars
        var barX = 36, barY = 184, barW = w - 72;
        ctx.fillStyle = 'rgba(8, 13, 24, 0.88)';
        ctx.fillRect(barX, barY, barW, 56);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, 56);

        var numBars = 24, gap = 4;
        var bw = (barW - 24 - gap * (numBars - 1)) / numBars;
        for (var k = 0; k < numBars; k++) {
            var seed = Math.sin((index + 1) * 2.1 + k * 0.62) * 0.5 + 0.5;
            var bh = 8 + seed * 34;
            ctx.fillStyle = k < 8 ? '#8b5cf6' : (k < 16 ? '#f97316' : '#14b8a6');
            ctx.globalAlpha = 0.38 + seed * 0.55;
            ctx.fillRect(barX + 12 + k * (bw + gap), barY + 48 - bh, bw, bh);
        }
        ctx.globalAlpha = 1;

        // Prompt footer
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.16;
        ctx.fillRect(36, 256, w - 72, 34);
        ctx.globalAlpha = 0.62;
        ctx.strokeStyle = accent;
        ctx.strokeRect(36, 256, w - 72, 34);
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#f1f5f9';
        ctx.font = '600 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PRESS [E] OR CLICK KIOSK TO OPEN', w / 2, 278);
        ctx.textAlign = 'left';

        var tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        tex.encoding = THREE.sRGBEncoding;
        return trackTex(tex);
    }

    // -------------------------------------------------------------------------
    // Procedural PMREM Environment Map (for realistic metallic & glass reflections)
    // -------------------------------------------------------------------------
    function buildEnvironmentMap(renderer) {
        if (!THREE.PMREMGenerator) return null;
        try {
            var pmrem = new THREE.PMREMGenerator(renderer);
            pmrem.compileEquirectangularShader();

            var envScene = new THREE.Scene();
            envScene.background = new THREE.Color(0x0b101d);

            // Overhead warm-cool skylight oculus disc
            var skyDisc = new THREE.Mesh(
                new THREE.CircleGeometry(8, 24),
                new THREE.MeshBasicMaterial({ color: 0x9ec5e8, side: THREE.DoubleSide })
            );
            skyDisc.rotation.x = Math.PI / 2;
            skyDisc.position.y = 12;
            envScene.add(skyDisc);

            // Warm champagne-gold overhead cove ring for crisp brass/obsidian rim sheen
            var coveRing = new THREE.Mesh(
                new THREE.TorusGeometry(9.5, 0.45, 8, 32),
                new THREE.MeshBasicMaterial({ color: 0xf4d19b })
            );
            coveRing.rotation.x = Math.PI / 2;
            coveRing.position.y = 10.2;
            envScene.add(coveRing);

            // Aurora reflection strips (purple, reddish-orange, greenish-blue)
            var stripColors = [0x8b5cf6, 0xf97316, 0x14b8a6, 0xfbbf24];
            for (var i = 0; i < 4; i++) {
                var a = (i / 4) * Math.PI * 2;
                var panel = new THREE.Mesh(
                    new THREE.PlaneGeometry(11, 3.8),
                    new THREE.MeshBasicMaterial({ color: stripColors[i], side: THREE.DoubleSide })
                );
                panel.position.set(Math.cos(a) * 14, 5.8, Math.sin(a) * 14);
                panel.lookAt(0, 3, 0);
                envScene.add(panel);
            }

            // Warm reading-lamp pools near horizon
            for (var j = 0; j < 4; j++) {
                var a2 = (j / 4) * Math.PI * 2 + Math.PI / 4;
                var warmPanel = new THREE.Mesh(
                    new THREE.PlaneGeometry(4.5, 2.2),
                    new THREE.MeshBasicMaterial({ color: 0xffc67d, side: THREE.DoubleSide })
                );
                warmPanel.position.set(Math.cos(a2) * 12, 1.8, Math.sin(a2) * 12);
                warmPanel.lookAt(0, 1.8, 0);
                envScene.add(warmPanel);
            }

            // Omit sigma (default 0) to guarantee crisp specular reflections & zero PMREM sample warnings
            var rt = pmrem.fromScene(envScene);
            pmrem.dispose();
            return rt;
        } catch (e) {
            return null;
        }
    }

    // -------------------------------------------------------------------------
    // Custom Additive Volumetric Light Shaft Shader (60fps lightweight)
    // -------------------------------------------------------------------------
    function createVolumetricBeamMaterial(colorHex, intensity) {
        return trackMat(new THREE.ShaderMaterial({
            uniforms: {
                uColor: { value: new THREE.Color(colorHex) },
                uTime: { value: 0 },
                uIntensity: { value: intensity || 0.16 }
            },
            vertexShader: [
                'varying vec2 vUv;',
                'varying vec3 vNormal;',
                'varying vec3 vViewPos;',
                'void main() {',
                '  vUv = uv;',
                '  vNormal = normalize(normalMatrix * normal);',
                '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
                '  vViewPos = -mvPos.xyz;',
                '  gl_Position = projectionMatrix * mvPos;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'uniform vec3 uColor;',
                'uniform float uTime;',
                'uniform float uIntensity;',
                'varying vec2 vUv;',
                'varying vec3 vNormal;',
                'varying vec3 vViewPos;',
                'void main() {',
                '  float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.15, vUv.y);',
                '  vec3 viewDir = normalize(vViewPos);',
                '  float edgeSoft = pow(abs(dot(normalize(vNormal), viewDir)), 1.35);',
                '  float shimmer = 0.9 + 0.1 * sin(vUv.y * 14.0 - uTime * 1.1);',
                '  float alpha = vFade * edgeSoft * shimmer * uIntensity;',
                '  gl_FragColor = vec4(uColor, alpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        }));
    }

    // -------------------------------------------------------------------------
    // Lighting & Shadows
    // -------------------------------------------------------------------------
    function buildLighting() {
        var t = state.theme;

        var hemi = new THREE.HemisphereLight(t.hemiSky, t.hemiGnd, 0.8);
        hemi.position.set(0, 15, 0);
        state.scene.add(hemi);

        var amb = new THREE.AmbientLight(t.ambient, 0.45);
        state.scene.add(amb);

        // Key skylight directional light casting crisp soft architectural shadows
        var sunKey = new THREE.DirectionalLight(0xdce8ff, 0.95);
        sunKey.position.set(6, 17, 7);
        sunKey.castShadow = true;
        sunKey.shadow.mapSize.width = 1024;
        sunKey.shadow.mapSize.height = 1024;
        sunKey.shadow.camera.near = 2;
        sunKey.shadow.camera.far = 36;
        sunKey.shadow.camera.left = -19;
        sunKey.shadow.camera.right = 19;
        sunKey.shadow.camera.top = 19;
        sunKey.shadow.camera.bottom = -19;
        sunKey.shadow.bias = -0.0006;
        sunKey.shadow.normalBias = 0.025;
        state.scene.add(sunKey);

        // Central atrium core light
        var coreLight = new THREE.PointLight(t.primary, 1.55, 26, 1.5);
        coreLight.position.set(0, 4.2, 0);
        state.scene.add(coreLight);

        // Three subtle aurora accent lights high in the vaulted gallery:
        // Purple -> Reddish-Orange -> Greenish-Blue
        state.auroraLights = [];
        var auroraRadius = 11.5;
        for (var i = 0; i < 3; i++) {
            var a = (i / 3) * Math.PI * 2;
            var al = new THREE.PointLight(AURORA_STOPS[i], 0.95, 28, 1.5);
            al.position.set(Math.cos(a) * auroraRadius, 8.8, Math.sin(a) * auroraRadius);
            state.scene.add(al);
            state.auroraLights.push({ light: al, baseAngle: a, phaseOffset: i });
        }

        // Warm practical reading-table area lights (4 quadrants)
        var warmLights = [];
        for (var q = 0; q < 4; q++) {
            var qa = q * (Math.PI / 2) + Math.PI / 4;
            var wl = new THREE.PointLight(0xffb86b, 0.95, 11.5, 1.7);
            wl.position.set(Math.cos(qa) * TABLE_RING_RADIUS, 2.35, Math.sin(qa) * TABLE_RING_RADIUS);
            state.scene.add(wl);
            warmLights.push(wl);
        }

        state.lights = {
            hemi: hemi,
            amb: amb,
            sunKey: sunKey,
            core: coreLight,
            warmLights: warmLights
        };
    }

    // -------------------------------------------------------------------------
    // Architectural Command Library Scene
    // -------------------------------------------------------------------------
    function buildArchitecture() {
        var scene = state.scene;
        var t = state.theme;

        // Shared procedural PBR textures & materials
        var marbleTex = createMarbleFloorTextures();
        var walnutTex = createWalnutTextures();
        var stoneTex = createFlutedStoneTextures();

        var floorMat = trackMat(new THREE.MeshStandardMaterial({
            map: marbleTex.map,
            bumpMap: marbleTex.bumpMap,
            bumpScale: 0.018,
            roughnessMap: marbleTex.roughnessMap,
            roughness: 0.9, // modulated by roughnessMap (~0.2 polished marble, ~0.75 grout)
            metalness: 0.18,
            envMapIntensity: 1.15
        }));

        var walnutMat = trackMat(new THREE.MeshStandardMaterial({
            map: walnutTex.map,
            bumpMap: walnutTex.bumpMap,
            bumpScale: 0.02,
            roughnessMap: walnutTex.roughnessMap,
            roughness: 0.85,
            metalness: 0.08,
            envMapIntensity: 0.75
        }));

        var obsidianMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0x0d1424,
            roughness: 0.28,
            metalness: 0.72,
            envMapIntensity: 1.28
        }));

        var stoneMat = trackMat(new THREE.MeshStandardMaterial({
            map: stoneTex.map,
            bumpMap: stoneTex.bumpMap,
            bumpScale: 0.04,
            roughness: 0.54,
            metalness: 0.24,
            envMapIntensity: 0.8
        }));

        var brassMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0xd8b272,
            roughness: 0.21,
            metalness: 0.91,
            envMapIntensity: 1.55
        }));

        var darkMetalMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0x1a2438,
            roughness: 0.32,
            metalness: 0.78,
            envMapIntensity: 1.1
        }));

        var glassMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0x8db8d8,
            roughness: 0.08,
            metalness: 0.15,
            transparent: true,
            opacity: 0.24,
            envMapIntensity: 1.6,
            side: THREE.DoubleSide
        }));

        var warmCoveMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0xffd29d,
            emissive: 0xffa94d,
            emissiveIntensity: 0.95,
            roughness: 0.3,
            metalness: 0.1
        }));

        var auroraStripMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0x8b5cf6,
            emissive: 0x8b5cf6,
            emissiveIntensity: 0.9,
            roughness: 0.2,
            metalness: 0.2
        }));
        state.themeMaterials.auroraEmissive.push(auroraStripMat);

        var primaryStripMat = trackMat(new THREE.MeshStandardMaterial({
            color: t.primary,
            emissive: t.primary,
            emissiveIntensity: 0.82,
            roughness: 0.25,
            metalness: 0.2
        }));
        var secondaryStripMat = trackMat(new THREE.MeshStandardMaterial({
            color: t.secondary,
            emissive: t.secondary,
            emissiveIntensity: 0.72,
            roughness: 0.25,
            metalness: 0.2
        }));
        state.themeMaterials.primaryEmissive.push(primaryStripMat);
        state.themeMaterials.secondaryEmissive.push(secondaryStripMat);

        // 1. Polished Marble / Terrazzo Floor
        var floorMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(ROOM_RADIUS + 1.5, 64)), floorMat);
        floorMesh.rotation.x = -Math.PI / 2;
        floorMesh.receiveShadow = true;
        scene.add(floorMesh);

        // Physical inlaid brushed-brass & walnut floor accent rings
        var inlayRadii = [3.65, 6.2, 10.6, 13.4, 17.6];
        inlayRadii.forEach(function (r, idx) {
            var inlay = new THREE.Mesh(
                trackGeo(new THREE.RingGeometry(r - 0.045, r + 0.045, 72)),
                idx % 2 === 0 ? brassMat : walnutMat
            );
            inlay.rotation.x = -Math.PI / 2;
            inlay.position.y = 0.008;
            inlay.receiveShadow = true;
            scene.add(inlay);
        });

        // Subtle audio-reactive aurora floor ring around central dais
        var eqMat = trackMat(new THREE.MeshBasicMaterial({
            color: t.primary,
            transparent: true,
            opacity: 0.24,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }));
        state.themeMaterials.primaryLine.push(eqMat);
        var eqRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(3.85, 4.12, 64)), eqMat);
        eqRing.rotation.x = -Math.PI / 2;
        eqRing.position.y = 0.015;
        scene.add(eqRing);
        state.floorEqRing = eqRing;

        // 2. Perimeter Architectural Hall Wall & Wainscoting
        var wallMesh = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(ROOM_RADIUS, ROOM_RADIUS, 12.8, 32, 1, true)),
            stoneMat
        );
        wallMesh.material.side = THREE.BackSide;
        wallMesh.position.y = 6.4;
        wallMesh.receiveShadow = true;
        scene.add(wallMesh);

        // Walnut dado / baseboard trim along perimeter
        var baseBoard = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(ROOM_RADIUS - 0.15, 0.18, 8, 64)),
            walnutMat
        );
        baseBoard.rotation.x = Math.PI / 2;
        baseBoard.position.y = 0.18;
        scene.add(baseBoard);

        // 3. Second-Floor Curved Mezzanine Walkway (y = 5.45) with Glass-and-Brass Railings
        var mezzFloor = new THREE.Mesh(
            trackGeo(new THREE.RingGeometry(15.2, ROOM_RADIUS - 0.05, 48)),
            walnutMat
        );
        mezzFloor.rotation.x = -Math.PI / 2;
        mezzFloor.position.y = 5.48;
        mezzFloor.receiveShadow = true;
        scene.add(mezzFloor);

        // Mezzanine thick fascia slab (real 3D depth)
        var mezzFascia = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(15.2, 15.2, 0.36, 48, 1, true)),
            obsidianMat
        );
        mezzFascia.position.y = 5.32;
        scene.add(mezzFascia);

        // Brushed-brass fascia trim & under-mezzanine warm cove lighting
        var mezzBrassTop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(15.18, 0.06, 10, 64)), brassMat);
        mezzBrassTop.rotation.x = Math.PI / 2;
        mezzBrassTop.position.y = 5.5;
        scene.add(mezzBrassTop);

        var mezzBrassBot = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(15.18, 0.05, 10, 64)), brassMat);
        mezzBrassBot.rotation.x = Math.PI / 2;
        mezzBrassBot.position.y = 5.14;
        scene.add(mezzBrassBot);

        var mezzCove = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(15.32, 0.032, 8, 64)), warmCoveMat);
        mezzCove.rotation.x = Math.PI / 2;
        mezzCove.position.y = 5.12;
        scene.add(mezzCove);

        // Glass balustrade & brass handrail
        var railGlass = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(15.24, 15.24, 1.02, 48, 1, true)),
            glassMat
        );
        railGlass.position.y = 6.02;
        scene.add(railGlass);

        var topHandrail = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(15.24, 0.048, 10, 64)), brassMat);
        topHandrail.rotation.x = Math.PI / 2;
        topHandrail.position.y = 6.56;
        scene.add(topHandrail);

        // Instanced brushed-brass balustrade stanchions (32 posts = 1 draw call)
        var postGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.04, 1.08, 8));
        var postInst = new THREE.InstancedMesh(postGeo, brassMat, 32);
        var postDummy = new THREE.Object3D();
        for (var p = 0; p < 32; p++) {
            var pa = (p / 32) * Math.PI * 2;
            postDummy.position.set(Math.cos(pa) * 15.24, 6.02, Math.sin(pa) * 15.24);
            postDummy.updateMatrix();
            postInst.setMatrixAt(p, postDummy.matrix);
        }
        postInst.instanceMatrix.needsUpdate = true;
        scene.add(postInst);

        // 4. 16 Fluted Stone & Brass Columns + Coffered Vaulted Ceiling Arches + Skylight Oculus
        var colShaftGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.4, 12.2, 16));
        var colBaseGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.56, 0.45, 16));
        var colRingGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.045, 8, 20));
        var vaultRibGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.42, 13.8));
        var brassRibStripGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.06, 13.4));

        for (var c = 0; c < 16; c++) {
            var colAngle = (c / 16) * Math.PI * 2 + Math.PI / 16;
            var colR = (c % 2 === 0) ? 15.05 : (ROOM_RADIUS - 0.65);
            var cx = Math.cos(colAngle) * colR;
            var cz = Math.sin(colAngle) * colR;

            var colGroup = new THREE.Group();
            colGroup.position.set(cx, 0, cz);
            colGroup.rotation.y = -colAngle;

            var shaft = new THREE.Mesh(colShaftGeo, stoneMat);
            shaft.position.y = 6.2;
            shaft.castShadow = true;
            shaft.receiveShadow = true;
            colGroup.add(shaft);

            var plinth = new THREE.Mesh(colBaseGeo, obsidianMat);
            plinth.position.y = 0.22;
            plinth.castShadow = true;
            plinth.receiveShadow = true;
            colGroup.add(plinth);

            // Brass collars at base, mezzanine, and capital
            [0.48, 5.45, 11.95].forEach(function (ry) {
                var collar = new THREE.Mesh(colRingGeo, brassMat);
                collar.rotation.x = Math.PI / 2;
                collar.position.y = ry;
                colGroup.add(collar);
            });

            // Coffered ceiling vault rib on every even column
            if (c % 2 === 0) {
                var rib = new THREE.Mesh(vaultRibGeo, darkMetalMat);
                rib.position.set(-5.8, 12.15, 0);
                rib.rotation.y = Math.PI / 2;
                colGroup.add(rib);

                var ribTrim = new THREE.Mesh(brassRibStripGeo, brassMat);
                ribTrim.position.set(-5.8, 11.92, 0);
                ribTrim.rotation.y = Math.PI / 2;
                colGroup.add(ribTrim);
            }

            scene.add(colGroup);
        }

        // Coffered ceiling ring + grand Skylight Oculus with subtle aurora halo
        var ceilingRing = new THREE.Mesh(
            trackGeo(new THREE.RingGeometry(5.6, ROOM_RADIUS + 0.5, 48)),
            obsidianMat
        );
        ceilingRing.rotation.x = Math.PI / 2;
        ceilingRing.position.y = 12.35;
        scene.add(ceilingRing);

        var oculusBrass = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.65, 0.22, 12, 64)), brassMat);
        oculusBrass.rotation.x = Math.PI / 2;
        oculusBrass.position.y = 12.22;
        scene.add(oculusBrass);

        var oculusAurora = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.42, 0.08, 10, 64)), auroraStripMat);
        oculusAurora.rotation.x = Math.PI / 2;
        oculusAurora.position.y = 12.14;
        scene.add(oculusAurora);

        // Skylight cosmic starfield dome panel above oculus
        var skylightDome = new THREE.Mesh(
            trackGeo(new THREE.CircleGeometry(5.65, 48)),
            trackMat(new THREE.MeshBasicMaterial({
                map: createStarfieldDomeTexture(),
                color: 0xffffff,
                side: THREE.DoubleSide
            }))
        );
        skylightDome.rotation.x = Math.PI / 2;
        skylightDome.position.y = 12.55;
        scene.add(skylightDome);
        state.starDome = skylightDome;

        // Subtle angled volumetric skylight shafts descending from oculus
        state.skylightShaftMats = [];
        for (var sh = 0; sh < 3; sh++) {
            var shMat = createVolumetricBeamMaterial(AURORA_STOPS[sh], 0.085);
            state.skylightShaftMats.push(shMat);
            var shaftMesh = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(1.5, 3.2, 11.8, 24, 1, true)),
                shMat
            );
            var sa = (sh / 3) * Math.PI * 2 + 0.4;
            shaftMesh.position.set(Math.cos(sa) * 2.1, 6.4, Math.sin(sa) * 2.1);
            shaftMesh.rotation.z = Math.cos(sa) * 0.14;
            shaftMesh.rotation.x = -Math.sin(sa) * 0.14;
            scene.add(shaftMesh);
        }

        // 5. Grand Walnut Bookcases with Realistic Instanced Books (Lower & Mezzanine)
        buildBookcases(walnutMat, obsidianMat, brassMat, warmCoveMat);

        // 6. Physical Library Reading Tables, Chairs & Glowing Brass Desk Lamps
        buildReadingTables(walnutMat, obsidianMat, brassMat, darkMetalMat);

        // 7. Central Holographic Atrium Core
        buildCentralCore(obsidianMat, walnutMat, brassMat, primaryStripMat, secondaryStripMat, auroraStripMat);
    }

    function buildBookcases(walnutMat, obsidianMat, brassMat, warmCoveMat) {
        var scene = state.scene;
        var bookTex = createBookSpineTextures();

        var backGeo = trackGeo(new THREE.BoxGeometry(3.85, 4.65, 0.16));
        var sideGeo = trackGeo(new THREE.BoxGeometry(0.16, 4.65, 0.72));
        var shelfGeo = trackGeo(new THREE.BoxGeometry(3.68, 0.08, 0.68));
        var dividerGeo = trackGeo(new THREE.BoxGeometry(0.08, 4.45, 0.62));
        var crownGeo = trackGeo(new THREE.BoxGeometry(4.06, 0.22, 0.84));
        var brassTrimGeo = trackGeo(new THREE.BoxGeometry(3.96, 0.045, 0.06));
        var coveBarGeo = trackGeo(new THREE.BoxGeometry(3.45, 0.04, 0.05));

        // Realistic varied leather/cloth book palette
        var bookPalette = [
            0x6b222a, // deep burgundy
            0x1e3552, // classic navy
            0x1f4739, // forest emerald
            0x5c3a21, // warm saddle leather
            0x2d2a3d, // charcoal plum
            0x4b2c5e, // royal indigo
            0x7c4a22, // antique cognac
            0x1d4a54, // muted teal
            0x3c3732, // espresso cloth
            0x733226  // terracotta leather
        ];

        var bookGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.48, 0.34));
        var bookMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: bookTex.map,
            bumpMap: bookTex.bumpMap,
            bumpScale: 0.015,
            roughness: 0.52,
            metalness: 0.16
        }));

        // 16 bookcases (8 lower + 8 mezzanine) x 5 shelves x 16 books = 1,280 realistic books
        var totalBooks = 16 * 5 * 16;
        var bookInst = new THREE.InstancedMesh(bookGeo, bookMat, totalBooks);
        bookInst.castShadow = false;
        bookInst.receiveShadow = true;

        var dummy = new THREE.Object3D();
        var tmpCol = new THREE.Color();
        var bIdx = 0;

        for (var level = 0; level < 2; level++) {
            var baseY = level === 0 ? 0.0 : 5.52;
            var radius = ROOM_RADIUS - 0.82;

            for (var i = 0; i < 8; i++) {
                var angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
                var bx = Math.cos(angle) * radius;
                var bz = Math.sin(angle) * radius;

                var caseGroup = new THREE.Group();
                caseGroup.position.set(bx, baseY, bz);
                caseGroup.lookAt(0, baseY, 0);

                // Back panel & walnut side gables
                var back = new THREE.Mesh(backGeo, obsidianMat);
                back.position.set(0, 2.34, -0.26);
                caseGroup.add(back);

                var leftSide = new THREE.Mesh(sideGeo, walnutMat);
                leftSide.position.set(-1.86, 2.34, 0.02);
                leftSide.castShadow = true;
                caseGroup.add(leftSide);

                var rightSide = new THREE.Mesh(sideGeo, walnutMat);
                rightSide.position.set(1.86, 2.34, 0.02);
                rightSide.castShadow = true;
                caseGroup.add(rightSide);

                // Center vertical walnut mullion divider
                var centerDiv = new THREE.Mesh(dividerGeo, walnutMat);
                centerDiv.position.set(0, 2.32, 0.02);
                caseGroup.add(centerDiv);

                // Molded crown cornice & brass inlay strip + warm recessed cove light
                var crown = new THREE.Mesh(crownGeo, walnutMat);
                crown.position.set(0, 4.72, 0.06);
                caseGroup.add(crown);

                var crownBrass = new THREE.Mesh(brassTrimGeo, brassMat);
                crownBrass.position.set(0, 4.62, 0.46);
                caseGroup.add(crownBrass);

                var coveBar = new THREE.Mesh(coveBarGeo, warmCoveMat);
                coveBar.position.set(0, 4.55, 0.28);
                caseGroup.add(coveBar);

                // 5 wooden shelf planks + instanced books
                caseGroup.updateMatrixWorld(true);
                for (var r = 0; r < 5; r++) {
                    var shelfY = 0.42 + r * 0.82;
                    var plank = new THREE.Mesh(shelfGeo, walnutMat);
                    plank.position.set(0, shelfY, 0.03);
                    caseGroup.add(plank);

                    for (var k = 0; k < 16; k++) {
                        // Skip tiny gap right at the center vertical divider
                        var sideOffset = k < 8 ? (-1.62 + k * 0.205) : (0.19 + (k - 8) * 0.205);
                        var hash = Math.sin(i * 19.7 + level * 11.3 + r * 7.1 + k * 3.7);
                        var hash2 = Math.cos(i * 5.9 + r * 13.1 + k * 8.3);

                        var scaleH = 0.72 + Math.abs(hash) * 0.56;
                        var scaleW = 0.78 + Math.abs(hash2) * 0.52;
                        var scaleD = 0.84 + Math.abs(hash * hash2) * 0.34;
                        var tiltZ = (k === 7 || k === 15) ? (hash * 0.14) : (hash * 0.035);

                        dummy.position.set(
                            sideOffset,
                            shelfY + 0.045 + (0.24 * scaleH),
                            0.08 + hash2 * 0.05
                        );
                        dummy.rotation.set(0, 0, tiltZ);
                        dummy.scale.set(scaleW, scaleH, scaleD);
                        dummy.updateMatrix();
                        dummy.matrix.premultiply(caseGroup.matrixWorld);

                        bookInst.setMatrixAt(bIdx, dummy.matrix);
                        var palHex = bookPalette[Math.abs(Math.floor((hash * 100 + k * 3 + r * 5))) % bookPalette.length];
                        tmpCol.setHex(palHex).multiplyScalar(0.85 + Math.abs(hash2) * 0.35);
                        bookInst.setColorAt(bIdx, tmpCol);
                        bIdx++;
                    }
                }

                scene.add(caseGroup);
            }
        }

        bookInst.instanceMatrix.needsUpdate = true;
        if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
        scene.add(bookInst);
    }

    function buildReadingTables(walnutMat, obsidianMat, brassMat, darkMetalMat) {
        var scene = state.scene;
        state.tableColliders = [];

        var leatherMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0x1b2130,
            roughness: 0.48,
            metalness: 0.12
        }));
        var lampShadeMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0xffcf87,
            emissive: 0xffa63b,
            emissiveIntensity: 1.25,
            roughness: 0.2,
            metalness: 0.1
        }));
        var tabletGlowMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0x14b8a6,
            emissive: 0x14b8a6,
            emissiveIntensity: 0.75,
            roughness: 0.15,
            metalness: 0.3
        }));

        var topGeo = trackGeo(new THREE.BoxGeometry(2.5, 0.1, 1.35));
        var legGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.04, 0.76, 10));
        var chairSeatGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.08, 0.54));
        var chairBackGeo = trackGeo(new THREE.BoxGeometry(0.54, 0.48, 0.08));
        var chairLegGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.02, 0.46, 8));
        var lampBaseGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.15, 0.04, 14));
        var lampStemGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.38, 8));
        var lampShadeGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.19, 0.14, 14));
        var openBookGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.035, 0.24));

        for (var q = 0; q < 4; q++) {
            var angle = q * (Math.PI / 2) + Math.PI / 4;
            var tx = Math.cos(angle) * TABLE_RING_RADIUS;
            var tz = Math.sin(angle) * TABLE_RING_RADIUS;

            var tGroup = new THREE.Group();
            tGroup.position.set(tx, 0, tz);
            tGroup.lookAt(0, 0, 0);

            // Walnut tabletop with brass edge trim
            var top = new THREE.Mesh(topGeo, walnutMat);
            top.position.y = 0.78;
            top.castShadow = true;
            top.receiveShadow = true;
            tGroup.add(top);

            var brassBorder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.54, 0.035, 1.39)), brassMat);
            brassBorder.position.y = 0.76;
            tGroup.add(brassBorder);

            // 4 tapered legs with brass ferrules
            [[-1.08, -0.52], [1.08, -0.52], [-1.08, 0.52], [1.08, 0.52]].forEach(function (off) {
                var leg = new THREE.Mesh(legGeo, obsidianMat);
                leg.position.set(off[0], 0.38, off[1]);
                leg.castShadow = true;
                tGroup.add(leg);
            });

            // 2 Brass Architect Reading Lamps with glowing warm shades
            [-0.78, 0.78].forEach(function (lx) {
                var lBase = new THREE.Mesh(lampBaseGeo, brassMat);
                lBase.position.set(lx, 0.85, 0);
                tGroup.add(lBase);

                var lStem = new THREE.Mesh(lampStemGeo, brassMat);
                lStem.position.set(lx, 1.04, 0);
                tGroup.add(lStem);

                var lShade = new THREE.Mesh(lampShadeGeo, lampShadeMat);
                lShade.position.set(lx, 1.24, 0);
                tGroup.add(lShade);
            });

            // Subtle open book & glowing reading tablet on desk
            var book = new THREE.Mesh(openBookGeo, trackMat(new THREE.MeshStandardMaterial({
                color: 0xe6dcc8, roughness: 0.75, metalness: 0.05
            })));
            book.position.set(-0.22, 0.85, 0.25);
            book.rotation.y = 0.18;
            tGroup.add(book);

            var tablet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.02, 0.2)), tabletGlowMat);
            tablet.position.set(0.26, 0.84, -0.22);
            tablet.rotation.y = -0.25;
            tGroup.add(tablet);

            // 2 Upholstered Leather & Brass Library Chairs
            [[-0.55, 0.88, Math.PI], [0.55, -0.88, 0]].forEach(function (cCfg) {
                var chair = new THREE.Group();
                chair.position.set(cCfg[0], 0, cCfg[1]);
                chair.rotation.y = cCfg[2];

                var seat = new THREE.Mesh(chairSeatGeo, leatherMat);
                seat.position.y = 0.48;
                seat.castShadow = true;
                chair.add(seat);

                var back = new THREE.Mesh(chairBackGeo, leatherMat);
                back.position.set(0, 0.74, -0.24);
                back.rotation.x = -0.1;
                back.castShadow = true;
                chair.add(back);

                [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(function (cl) {
                    var legC = new THREE.Mesh(chairLegGeo, brassMat);
                    legC.position.set(cl[0], 0.23, cl[1]);
                    chair.add(legC);
                });

                tGroup.add(chair);
            });

            scene.add(tGroup);
            state.tableColliders.push(new THREE.Vector3(tx, 0, tz));
        }
    }

    function buildCentralCore(obsidianMat, walnutMat, brassMat, primaryStripMat, secondaryStripMat, auroraStripMat) {
        var coreGroup = new THREE.Group();
        state.coreGroup = coreGroup;

        // Tiered obsidian, walnut & brass atrium pedestal
        var base1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.3, 3.6, 0.26, 40)), obsidianMat);
        base1.position.y = 0.13;
        base1.receiveShadow = true;
        coreGroup.add(base1);

        var baseRim1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.32, 0.045, 10, 48)), brassMat);
        baseRim1.rotation.x = Math.PI / 2;
        baseRim1.position.y = 0.26;
        coreGroup.add(baseRim1);

        var base2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.45, 0.42, 36)), walnutMat);
        base2.position.y = 0.47;
        base2.castShadow = true;
        base2.receiveShadow = true;
        coreGroup.add(base2);

        var emitterCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.48, 0.26, 28)), obsidianMat);
        emitterCap.position.y = 0.81;
        emitterCap.castShadow = true;
        coreGroup.add(emitterCap);

        var emitterRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.26, 0.055, 10, 44)), auroraStripMat);
        emitterRing.rotation.x = Math.PI / 2;
        emitterRing.position.y = 0.95;
        coreGroup.add(emitterRing);

        // Volumetric soft holo-beam rising to skylight
        state.coreBeamMat = createVolumetricBeamMaterial(AURORA_STOPS[0], 0.18);
        var beamMesh = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(1.35, 0.92, 11.2, 32, 1, true)),
            state.coreBeamMat
        );
        beamMesh.position.y = 6.5;
        coreGroup.add(beamMesh);

        // Three nested orbital holo-rings (brass + aurora accents)
        var ringConfigs = [
            { radius: 2.38, tube: 0.032, y: 3.65, rx: 0.45, rz: 0.2,  speedY: 0.26,  speedX: 0.11, mat: auroraStripMat },
            { radius: 1.88, tube: 0.028, y: 3.65, rx: -0.6, rz: 0.35, speedY: -0.38, speedX: 0.16, mat: brassMat },
            { radius: 1.34, tube: 0.024, y: 3.65, rx: 0.9,  rz: -0.4, speedY: 0.54,  speedX: -0.2, mat: primaryStripMat }
        ];
        state.holoRings = [];
        ringConfigs.forEach(function (cfg) {
            var mesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(cfg.radius, cfg.tube, 10, 64)), cfg.mat);
            mesh.position.y = cfg.y;
            mesh.rotation.set(cfg.rx, 0, cfg.rz);
            mesh.userData = { speedY: cfg.speedY, speedX: cfg.speedX };
            coreGroup.add(mesh);
            state.holoRings.push(mesh);
        });

        // Floating central wireframe aurora data crystal
        var crystalMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: AURORA_STOPS[0],
            emissiveIntensity: 0.78,
            roughness: 0.14,
            metalness: 0.88,
            wireframe: true
        }));
        state.themeMaterials.auroraEmissive.push(crystalMat);
        var crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.68, 0)), crystalMat);
        crystal.position.y = 3.65;
        coreGroup.add(crystal);
        state.coreCrystal = crystal;

        // 24 Instanced Audio-Reactive Holographic Spectrum Light-Pillars around central dais (1 draw call)
        var pillarCount = state.spectrumPillarCount;
        var pillarGeo = trackGeo(new THREE.BoxGeometry(0.085, 1.0, 0.085));
        pillarGeo.translate(0, 0.5, 0); // anchor at bottom so Y-scale grows upward cleanly
        var pillarMat = trackMat(new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.62,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }));
        var pillarInst = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarCount);
        var pDummy = new THREE.Object3D();
        var pCol = new THREE.Color();
        state.spectrumBarLevels = new Float32Array(pillarCount);
        for (var pi = 0; pi < pillarCount; pi++) {
            var pa = (pi / pillarCount) * Math.PI * 2;
            pDummy.position.set(Math.cos(pa) * 2.68, 0.28, Math.sin(pa) * 2.68);
            pDummy.rotation.set(0, -pa, 0);
            pDummy.scale.set(1, 0.22, 1);
            pDummy.updateMatrix();
            pillarInst.setMatrixAt(pi, pDummy.matrix);
            sampleAuroraColor((pi / pillarCount) * 3, pCol);
            pillarInst.setColorAt(pi, pCol);
            state.spectrumBarLevels[pi] = 0.22;
        }
        pillarInst.instanceMatrix.needsUpdate = true;
        if (pillarInst.instanceColor) pillarInst.instanceColor.needsUpdate = true;
        coreGroup.add(pillarInst);
        state.spectrumPillars = pillarInst;

        // 16 Instanced Orbiting Floating Data Nodes in the central atrium (1 draw call)
        var nodeCount = 16;
        var nodeGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
        var nodeMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0xe2f8ff,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.95,
            roughness: 0.18,
            metalness: 0.72
        }));
        var nodeInst = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
        state.dataNodeMeta = [];
        for (var ni = 0; ni < nodeCount; ni++) {
            var na = (ni / nodeCount) * Math.PI * 2;
            var nr = 3.25 + (ni % 3) * 0.72;
            var ny = 2.3 + (ni % 5) * 1.15;
            var nSpeed = (ni % 2 === 0 ? 1 : -1) * (0.14 + (ni % 4) * 0.045);
            state.dataNodeMeta.push({
                angle: na,
                radius: nr,
                baseY: ny,
                speed: nSpeed,
                phase: ni * 0.78
            });
            pDummy.position.set(Math.cos(na) * nr, ny, Math.sin(na) * nr);
            pDummy.rotation.set(ni * 0.4, na, 0);
            pDummy.scale.set(1, 1, 1);
            pDummy.updateMatrix();
            nodeInst.setMatrixAt(ni, pDummy.matrix);
            sampleAuroraColor((ni / nodeCount) * 3, pCol);
            nodeInst.setColorAt(ni, pCol);
        }
        nodeInst.instanceMatrix.needsUpdate = true;
        if (nodeInst.instanceColor) nodeInst.instanceColor.needsUpdate = true;
        coreGroup.add(nodeInst);
        state.dataNodes = nodeInst;

        state.scene.add(coreGroup);
    }

    function buildAmbientParticles() {
        var count = 260;
        var positions = new Float32Array(count * 3);
        var colors = new Float32Array(count * 3);
        var baseX = new Float32Array(count);
        var baseY = new Float32Array(count);
        var baseZ = new Float32Array(count);
        var phases = new Float32Array(count);
        var tmpCol = new THREE.Color();
        var motePalette = [0xe2ecff, 0x99f6e4, 0xc4b5fd, 0xfde68a];

        for (var i = 0; i < count; i++) {
            var r = 1.4 + Math.random() * (ROOM_RADIUS - 3.0);
            var a = Math.random() * Math.PI * 2;
            var y = 0.5 + Math.random() * 11.2;
            var px = Math.cos(a) * r;
            var pz = Math.sin(a) * r;
            positions[i * 3] = px;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = pz;
            baseX[i] = px;
            baseY[i] = y;
            baseZ[i] = pz;
            phases[i] = Math.random() * Math.PI * 2;

            tmpCol.setHex(motePalette[i % motePalette.length]);
            colors[i * 3] = tmpCol.r;
            colors[i * 3 + 1] = tmpCol.g;
            colors[i * 3 + 2] = tmpCol.b;
        }

        var geo = trackGeo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        var mat = trackMat(new THREE.PointsMaterial({
            color: 0xffffff,
            vertexColors: true,
            size: 0.15,
            map: createParticleTexture(),
            transparent: true,
            opacity: 0.5,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }));

        var pts = new THREE.Points(geo, mat);
        state.scene.add(pts);
        state.particles = pts;
        state.particleGeo = geo;
        state.particleBaseX = baseX;
        state.particleBaseY = baseY;
        state.particleBaseZ = baseZ;
        state.particlePhases = phases;
    }

    // -------------------------------------------------------------------------
    // Detailed Multi-Part 3D Workstation Desks / Kiosks (8 Stations)
    // -------------------------------------------------------------------------
    function clearStations() {
        state.stationNodes.forEach(function (node) {
            if (node.group && state.scene) state.scene.remove(node.group);
        });
        state.stationNodes = [];
        state.stationHitTargets = [];
        state.activeStation = null;
        state.hoveredStation = null;
    }

    function buildStations(stationsList) {
        clearStations();

        var list = (Array.isArray(stationsList) && stationsList.length > 0)
            ? stationsList.slice()
            : DEFAULT_STATIONS.slice();
        state.stationsData = list;

        var count = list.length;
        var chassisMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0x0e1628,
            roughness: 0.26,
            metalness: 0.76,
            envMapIntensity: 1.35
        }));
        var bezelMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0x1c273d,
            roughness: 0.18,
            metalness: 0.88,
            envMapIntensity: 1.5
        }));
        var brassMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0xd8b272,
            roughness: 0.21,
            metalness: 0.91,
            envMapIntensity: 1.55
        }));
        var glassSheenMat = trackMat(new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.06,
            metalness: 0.1,
            transparent: true,
            opacity: 0.08,
            envMapIntensity: 1.8
        }));

        var pedBaseGeo = trackGeo(new THREE.CylinderGeometry(1.02, 1.24, 0.2, 20));
        var pedColGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.96, 0.56));
        var deskTopGeo = trackGeo(new THREE.BoxGeometry(1.88, 0.11, 0.92));
        var keyboardDeckGeo = trackGeo(new THREE.BoxGeometry(1.32, 0.035, 0.36));
        var monitorArmGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.95, 0.14));
        var bezelBoxGeo = trackGeo(new THREE.BoxGeometry(2.26, 1.44, 0.09));
        var screenGeo = trackGeo(new THREE.PlaneGeometry(2.12, 1.32));
        var haloRingGeo = trackGeo(new THREE.RingGeometry(1.38, 1.56, 36));
        var beaconGeo = trackGeo(new THREE.OctahedronGeometry(0.13, 0));
        var beaconRingGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.014, 8, 28));

        for (var i = 0; i < count; i++) {
            var st = list[i];
            var accentHex = st.color || '#14b8a6';
            var accentColor = new THREE.Color(accentHex);

            var angle = (i / count) * Math.PI * 2 - Math.PI / 2;
            var x = Math.cos(angle) * STATION_RING_RADIUS;
            var z = Math.sin(angle) * STATION_RING_RADIUS;

            var group = new THREE.Group();
            group.position.set(x, 0, z);
            group.lookAt(0, 0, 0);

            // Multi-part sculpted kiosk pedestal
            var pedBase = new THREE.Mesh(pedBaseGeo, chassisMat);
            pedBase.position.y = 0.1;
            pedBase.castShadow = true;
            pedBase.receiveShadow = true;
            group.add(pedBase);

            var pedRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.04, 0.025, 8, 28)), brassMat);
            pedRim.rotation.x = Math.PI / 2;
            pedRim.position.y = 0.21;
            group.add(pedRim);

            var pedCol = new THREE.Mesh(pedColGeo, bezelMat);
            pedCol.position.y = 0.66;
            pedCol.castShadow = true;
            pedCol.receiveShadow = true;
            group.add(pedCol);

            // Angled workstation console desk
            var desk = new THREE.Mesh(deskTopGeo, chassisMat);
            desk.position.set(0, 1.14, 0.15);
            desk.rotation.x = 0.18;
            desk.castShadow = true;
            desk.receiveShadow = true;
            group.add(desk);

            // Illuminated console deck / tactile keyboard pad
            var accentMat = trackMat(new THREE.MeshStandardMaterial({
                color: accentColor,
                emissive: accentColor,
                emissiveIntensity: 0.85,
                roughness: 0.24,
                metalness: 0.25
            }));

            var keyDeck = new THREE.Mesh(keyboardDeckGeo, bezelMat);
            keyDeck.position.set(0, 1.19, 0.25);
            keyDeck.rotation.x = 0.18;
            group.add(keyDeck);

            var deskGlowEdge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.032, 0.04)), accentMat);
            deskGlowEdge.position.set(0, 1.07, 0.6);
            group.add(deskGlowEdge);

            // Sculpted monitor riser arm
            var arm = new THREE.Mesh(monitorArmGeo, brassMat);
            arm.position.set(0, 1.68, -0.22);
            arm.rotation.x = 0.12;
            arm.castShadow = true;
            group.add(arm);

            // Glossy-bezel angled 3D monitor housing + recessed Canvas display
            var monitorGroup = new THREE.Group();
            monitorGroup.position.set(0, 2.28, -0.06);
            monitorGroup.rotation.x = -0.06;

            var bezel = new THREE.Mesh(bezelBoxGeo, bezelMat);
            bezel.castShadow = true;
            monitorGroup.add(bezel);

            var bezelBrassTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.28, 0.028, 0.105)), brassMat);
            bezelBrassTop.position.y = 0.725;
            monitorGroup.add(bezelBrassTop);

            var bezelBrassBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.28, 0.028, 0.105)), brassMat);
            bezelBrassBot.position.y = -0.725;
            monitorGroup.add(bezelBrassBot);

            var screenTex = createStationScreenTexture(st, i);
            var screenMat = trackMat(new THREE.MeshBasicMaterial({
                map: screenTex,
                transparent: true,
                opacity: 0.96
            }));
            var screenMesh = new THREE.Mesh(screenGeo, screenMat);
            screenMesh.position.z = 0.048;
            screenMesh.userData = { stationIndex: i, stationId: st.id };
            monitorGroup.add(screenMesh);

            // Subtle glossy glass reflection layer over screen
            var glassOverlay = new THREE.Mesh(screenGeo, glassSheenMat);
            glassOverlay.position.z = 0.052;
            monitorGroup.add(glassOverlay);

            // Soft additive aura behind monitor
            var glowBackMat = trackMat(new THREE.MeshBasicMaterial({
                color: accentColor,
                transparent: true,
                opacity: 0.14,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide
            }));
            var glowBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.44, 1.62)), glowBackMat);
            glowBack.position.z = -0.06;
            monitorGroup.add(glowBack);

            group.add(monitorGroup);

            // Floor proximity halo ring
            var ringMat = trackMat(new THREE.MeshBasicMaterial({
                color: accentColor,
                transparent: true,
                opacity: 0.26,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            }));
            var floorRing = new THREE.Mesh(haloRingGeo, ringMat);
            floorRing.rotation.x = -Math.PI / 2;
            floorRing.position.y = 0.022;
            group.add(floorRing);

            // Floating diamond beacon + orbiting selection ring above kiosk
            var beacon = new THREE.Mesh(beaconGeo, accentMat);
            beacon.position.set(0, 3.28, -0.06);
            group.add(beacon);

            var beaconRing = new THREE.Mesh(beaconRingGeo, ringMat);
            beaconRing.position.set(0, 3.28, -0.06);
            beaconRing.rotation.x = Math.PI * 0.35;
            group.add(beaconRing);

            desk.userData = { stationIndex: i, stationId: st.id };
            bezel.userData = { stationIndex: i, stationId: st.id };
            state.stationHitTargets.push(screenMesh, bezel, desk);

            state.scene.add(group);

            state.stationNodes.push({
                index: i,
                data: st,
                group: group,
                worldPos: new THREE.Vector3(x, 0, z),
                angle: angle,
                monitorGroup: monitorGroup,
                monitorBaseY: 2.28,
                screenMesh: screenMesh,
                screenMat: screenMat,
                glowBackMat: glowBackMat,
                floorRing: floorRing,
                ringMat: ringMat,
                accentMat: accentMat,
                beacon: beacon,
                beaconRing: beaconRing,
                highlight: 0
            });
        }
    }

    // -------------------------------------------------------------------------
    // Controls, Collision, Proximity & Raycasting
    // -------------------------------------------------------------------------
    function requestCanvasPointerLock() {
        if (!state.canvas || !state.walkMode) return;
        var fn = state.canvas.requestPointerLock || state.canvas.mozRequestPointerLock;
        if (fn) {
            try {
                var res = fn.call(state.canvas);
                if (res && typeof res.catch === 'function') {
                    res.catch(function () { /* drag-look fallback stays active */ });
                }
            } catch (e) { /* ignore */ }
        }
    }

    function exitCanvasPointerLock() {
        if (document.pointerLockElement === state.canvas) {
            try {
                if (document.exitPointerLock) document.exitPointerLock();
            } catch (e) { /* ignore */ }
        }
    }

    function findStationByRay(ndcVec) {
        if (!state.raycaster || !state.camera || state.stationHitTargets.length === 0) return null;
        state.raycaster.setFromCamera(ndcVec, state.camera);
        var hits = state.raycaster.intersectObjects(state.stationHitTargets, false);
        if (!hits || hits.length === 0) return null;
        var hit = hits[0];
        if (hit.distance > RAYCAST_MAX_DIST) return null;
        var idx = hit.object.userData.stationIndex;
        return state.stationNodes[idx] || null;
    }

    var _centerNdc = null;
    function updateStationProximity() {
        if (!state.player.pos || state.stationNodes.length === 0) return;
        if (!_centerNdc) _centerNdc = new THREE.Vector2(0, 0);

        var chosen = null;
        var rayHit = null;
        if (state.walkMode) {
            var aimVec = state.pointerLocked ? _centerNdc : state.pointerNdc;
            if (aimVec) {
                rayHit = findStationByRay(aimVec);
                chosen = rayHit;
            }
        }

        if (!chosen) {
            var bestDist = PROXIMITY_RADIUS;
            var px = state.player.pos.x;
            var pz = state.player.pos.z;
            for (var i = 0; i < state.stationNodes.length; i++) {
                var node = state.stationNodes[i];
                var dx = node.worldPos.x - px;
                var dz = node.worldPos.z - pz;
                var dist = Math.sqrt(dx * dx + dz * dz);
                if (dist < bestDist) {
                    bestDist = dist;
                    chosen = node;
                }
            }
        }

        // Subtle tactile pointer cursor feedback when aiming at clickable kiosks
        if (state.canvas && state.walkMode && !state.pointerLocked) {
            var nextCursor = state.dragging ? 'grabbing' : (rayHit ? 'pointer' : 'grab');
            if (state.canvas.style.cursor !== nextCursor) {
                state.canvas.style.cursor = nextCursor;
            }
        }

        var nextData = chosen ? chosen.data : null;
        var prevId = state.activeStation ? state.activeStation.id : null;
        var nextId = nextData ? nextData.id : null;

        state.hoveredStation = chosen;

        if (prevId !== nextId) {
            state.activeStation = nextData;
            if (typeof state.callbacks.onStationProximity === 'function') {
                state.callbacks.onStationProximity(nextData);
            } else if (nextData && state.walkMode) {
                playWorldSfx('stationProximity', 450);
            }
        }
    }

    function activateStation(stationData) {
        if (!stationData) return;
        exitCanvasPointerLock();
        if (typeof state.callbacks.onStationActivate === 'function') {
            state.callbacks.onStationActivate(stationData);
        } else {
            playWorldSfx('stationActivate', 300);
        }
    }

    function applyCollisions(pos) {
        // 1. Outer circular wall
        var distFromCenter = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
        if (distFromCenter > WALK_MAX_RADIUS) {
            var scaleOut = WALK_MAX_RADIUS / distFromCenter;
            pos.x *= scaleOut;
            pos.z *= scaleOut;
        }

        // 2. Central atrium dais
        if (distFromCenter < CORE_COLLISION_RADIUS && distFromCenter > 0.0001) {
            var scaleIn = CORE_COLLISION_RADIUS / distFromCenter;
            pos.x *= scaleIn;
            pos.z *= scaleIn;
        }

        // 3. 8 Workstation kiosks
        for (var i = 0; i < state.stationNodes.length; i++) {
            var sp = state.stationNodes[i].worldPos;
            var dx = pos.x - sp.x;
            var dz = pos.z - sp.z;
            var d = Math.sqrt(dx * dx + dz * dz);
            if (d < STATION_COLLIDER_RADIUS && d > 0.0001) {
                var push = (STATION_COLLIDER_RADIUS - d) / d;
                pos.x += dx * push;
                pos.z += dz * push;
            }
        }

        // 4. 4 Library reading tables
        for (var t = 0; t < state.tableColliders.length; t++) {
            var tp = state.tableColliders[t];
            var tdx = pos.x - tp.x;
            var tdz = pos.z - tp.z;
            var td = Math.sqrt(tdx * tdx + tdz * tdz);
            if (td < TABLE_COLLIDER_RADIUS && td > 0.0001) {
                var tPush = (TABLE_COLLIDER_RADIUS - td) / td;
                pos.x += tdx * tPush;
                pos.z += tdz * tPush;
            }
        }
    }

    function computeZoneLabel(pos) {
        var dist = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
        if (dist < 6.0) return 'CENTRAL ATRIUM';
        if (state.activeStation) {
            return 'KIOSK // ' + (state.activeStation.label || state.activeStation.id).toUpperCase();
        }
        if (dist < 10.2) return 'READING GALLERY';
        var nearest = null;
        var minDist = Infinity;
        for (var i = 0; i < state.stationNodes.length; i++) {
            var node = state.stationNodes[i];
            var dx = node.worldPos.x - pos.x;
            var dz = node.worldPos.z - pos.z;
            var d = dx * dx + dz * dz;
            if (d < minDist) {
                minDist = d;
                nearest = node;
            }
        }
        if (nearest) {
            return 'ARCHIVE // ' + (nearest.data.label || nearest.data.id).toUpperCase();
        }
        return 'COMMAND LIBRARY';
    }

    function updateWalkMovement(dt) {
        var p = state.player;
        var moveForward = (state.keys.KeyW || state.keys.ArrowUp ? 1 : 0) - (state.keys.KeyS || state.keys.ArrowDown ? 1 : 0);
        var moveRight = (state.keys.KeyD || state.keys.ArrowRight ? 1 : 0) - (state.keys.KeyA || state.keys.ArrowLeft ? 1 : 0);
        var userMoving = (moveForward !== 0 || moveRight !== 0);

        if (state.focusAnim) {
            if (userMoving) {
                state.focusAnim = null;
                p.targetYaw = p.yaw;
                p.targetPitch = p.pitch;
            } else {
                state.focusAnim.t += dt / state.focusAnim.duration;
                var k = clamp(state.focusAnim.t, 0, 1);
                // Silky quintic ease-out for camera glides
                var inv = 1 - k;
                var ease = 1 - inv * inv * inv * inv;
                p.pos.lerpVectors(state.focusAnim.startPos, state.focusAnim.endPos, ease);
                p.yaw = lerpAngle(state.focusAnim.startYaw, state.focusAnim.endYaw, ease);
                p.pitch = lerp(state.focusAnim.startPitch, state.focusAnim.endPitch, ease);
                p.targetYaw = p.yaw;
                p.targetPitch = p.pitch;
                p.roll = lerp(p.roll, 0, 1 - Math.exp(-8 * dt));
                if (k >= 1) state.focusAnim = null;
            }
        }

        if (!state.focusAnim) {
            // Buttery-smooth high-responsiveness look damping
            if (state.reducedMotion) {
                p.yaw = p.targetYaw;
                p.pitch = p.targetPitch;
            } else {
                var lookDamp = 1 - Math.exp(-24 * dt);
                p.yaw = lerpAngle(p.yaw, p.targetYaw, lookDamp);
                p.pitch = lerp(p.pitch, p.targetPitch, lookDamp);
            }

            var sprinting = !!(state.keys.ShiftLeft || state.keys.ShiftRight);
            var maxSpeed = sprinting ? 8.6 : 5.2;

            var sinY = Math.sin(p.yaw);
            var cosY = Math.cos(p.yaw);
            var wishX = (-sinY * moveForward) + (cosY * moveRight);
            var wishZ = (-cosY * moveForward) + (-sinY * moveRight);
            var wishLen = Math.sqrt(wishX * wishX + wishZ * wishZ);
            if (wishLen > 0.001) {
                wishX = (wishX / wishLen) * maxSpeed;
                wishZ = (wishZ / wishLen) * maxSpeed;
            }

            var accel = userMoving ? 11.0 : 8.8;
            var damp = 1 - Math.exp(-accel * dt);
            p.vel.x = lerp(p.vel.x, wishX, damp);
            p.vel.z = lerp(p.vel.z, wishZ, damp);

            p.pos.x += p.vel.x * dt;
            p.pos.z += p.vel.z * dt;
            applyCollisions(p.pos);

            if (state.keys.Space && p.grounded) {
                p.vy = 3.85;
                p.grounded = false;
            }
            if (!p.grounded) {
                p.vy -= 11.5 * dt;
                p.pos.y += p.vy * dt;
                if (p.pos.y <= PLAYER_EYE_HEIGHT) {
                    p.pos.y = PLAYER_EYE_HEIGHT;
                    p.vy = 0;
                    p.grounded = true;
                    p.landDip = state.reducedMotion ? 0 : -0.075;
                    // Soft landing footstep SFX (cooldown-guarded)
                    var nowLand = performance.now();
                    if ((nowLand - (state.sfxCooldowns._stepCb || 0)) >= 200) {
                        state.sfxCooldowns._stepCb = nowLand;
                        if (typeof state.callbacks.onFootstep === 'function') {
                            state.callbacks.onFootstep({ sprint: false, speed: 3.0, landing: true });
                        } else {
                            playWorldSfx('footstep', 200);
                        }
                    }
                }
            } else {
                p.pos.y = PLAYER_EYE_HEIGHT;
            }

            // Smooth landing dip recovery
            if (Math.abs(p.landDip) > 0.0005) {
                p.landDip = lerp(p.landDip, 0, 1 - Math.exp(-12 * dt));
            } else {
                p.landDip = 0;
            }

            // Subtle camera strafe roll for tactile first-person glide
            var targetRoll = (state.reducedMotion || !state.headBobEnabled) ? 0 : (-moveRight * 0.012);
            p.roll = lerp(p.roll, targetRoll, 1 - Math.exp(-9 * dt));

            var targetFov = (sprinting && userMoving && !state.reducedMotion) ? (p.baseFov + 3.2) : p.baseFov;
            if (Math.abs(state.camera.fov - targetFov) > 0.04) {
                state.camera.fov = lerp(state.camera.fov, targetFov, 1 - Math.exp(-6.5 * dt));
                state.camera.updateProjectionMatrix();
            }

            var horizSpeed = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
            var bobOffset = 0;
            if (p.grounded && horizSpeed > 0.35) {
                var strideRate = sprinting ? 10.2 : 7.4;
                p.bobPhase += dt * strideRate;
                if (state.headBobEnabled && !state.reducedMotion) {
                    bobOffset = Math.sin(p.bobPhase) * 0.026 * clamp(horizSpeed / 5.2, 0, 1);
                }
                p.stepAccum += horizSpeed * dt;
                var stepDist = sprinting ? 2.65 : 2.15;
                if (p.stepAccum >= stepDist) {
                    p.stepAccum = 0;
                    var nowStep = performance.now();
                    if ((nowStep - (state.sfxCooldowns._stepCb || 0)) >= 200) {
                        state.sfxCooldowns._stepCb = nowStep;
                        if (typeof state.callbacks.onFootstep === 'function') {
                            state.callbacks.onFootstep({ sprint: sprinting, speed: horizSpeed });
                        } else {
                            playWorldSfx('footstep', 200);
                        }
                    }
                }
            } else {
                p.bobPhase = lerp(p.bobPhase, 0, 1 - Math.exp(-6 * dt));
            }

            state.camera.position.set(p.pos.x, p.pos.y + bobOffset + p.landDip, p.pos.z);
        } else {
            state.camera.position.copy(p.pos);
        }

        state.camera.rotation.order = 'YXZ';
        state.camera.rotation.y = p.yaw;
        state.camera.rotation.x = p.pitch;
        state.camera.rotation.z = p.roll;
    }

    // -------------------------------------------------------------------------
    // Main Animation Loop (runs ONLY when active in 3D View mode)
    // -------------------------------------------------------------------------
    var _auroraCycleCol = null;
    var _instDummy = null;
    var _instCol = null;
    function animate() {
        if (state.destroyed || state.paused || state.tabHidden) {
            state.rafId = 0;
            return;
        }
        state.rafId = requestAnimationFrame(animate);

        var dt = Math.min(state.clock.getDelta(), 0.05);
        state.elapsed += dt;

        // Multi-band live audio reactivity from window.CommandAudio (safely guarded)
        sampleAudioReactivity(dt);
        var energy = state.audioSmooth;
        var bass = state.audioBass;
        var mid = state.audioMid;
        var treble = state.audioTreble;

        // Smooth purple -> reddish-orange -> greenish-blue aurora cycle
        if (!_auroraCycleCol) _auroraCycleCol = new THREE.Color();
        if (!_instDummy) _instDummy = new THREE.Object3D();
        if (!_instCol) _instCol = new THREE.Color();
        var auroraPhase = state.elapsed * (state.reducedMotion ? 0.04 : 0.16);
        sampleAuroraColor(auroraPhase, _auroraCycleCol);

        var crystalMatRef = state.coreCrystal ? state.coreCrystal.material : null;
        for (var am = 0; am < state.themeMaterials.auroraEmissive.length; am++) {
            var mat = state.themeMaterials.auroraEmissive[am];
            if (mat.emissive) mat.emissive.copy(_auroraCycleCol);
            if (mat.color && mat !== crystalMatRef) mat.color.copy(_auroraCycleCol);
            if (typeof mat.emissiveIntensity === 'number') {
                mat.emissiveIntensity = (mat === crystalMatRef ? 0.78 : 0.88) + mid * 0.55 + treble * 0.25;
            }
        }

        // Subtle emissive breathing on primary/secondary architectural trim strips
        for (var pm = 0; pm < state.themeMaterials.primaryEmissive.length; pm++) {
            state.themeMaterials.primaryEmissive[pm].emissiveIntensity = 0.8 + bass * 0.45 + Math.sin(state.elapsed * 1.4) * 0.06;
        }

        for (var alIdx = 0; alIdx < state.auroraLights.length; alIdx++) {
            var item = state.auroraLights[alIdx];
            sampleAuroraColor(auroraPhase + item.phaseOffset, item.light.color);
            if (!state.reducedMotion) {
                var a = item.baseAngle + state.elapsed * (0.08 + mid * 0.06);
                item.light.position.x = Math.cos(a) * 11.5;
                item.light.position.z = Math.sin(a) * 11.5;
            }
            item.light.intensity = 0.88 + bass * 0.42 + mid * 0.35;
        }

        // Animate central holo-rings & data crystal (multi-band reactive)
        for (var i = 0; i < state.holoRings.length; i++) {
            var ring = state.holoRings[i];
            var bandBoost = i === 0 ? bass : (i === 1 ? mid : treble);
            var mult = 1 + energy * 1.15 + bandBoost * 0.65;
            ring.rotation.y += ring.userData.speedY * dt * mult;
            ring.rotation.x += ring.userData.speedX * dt * mult;
            var sc = 1 + bandBoost * (0.065 + i * 0.022) + Math.sin(state.elapsed * 1.2 + i) * 0.012;
            ring.scale.set(sc, sc, sc);
        }

        if (state.coreCrystal) {
            state.coreCrystal.rotation.y += dt * (0.42 + mid * 0.95 + treble * 0.35);
            state.coreCrystal.rotation.x += dt * (0.22 + bass * 0.3);
            state.coreCrystal.position.y = 3.65 + Math.sin(state.elapsed * 1.35) * 0.12 + bass * 0.14;
            var cScale = 1 + bass * 0.16 + mid * 0.1;
            state.coreCrystal.scale.set(cScale, cScale, cScale);
        }

        if (state.coreBeamMat) {
            state.coreBeamMat.uniforms.uTime.value = state.elapsed;
            state.coreBeamMat.uniforms.uColor.value.copy(_auroraCycleCol);
            state.coreBeamMat.uniforms.uIntensity.value = 0.15 + bass * 0.16 + energy * 0.06;
        }

        for (var sh = 0; sh < state.skylightShaftMats.length; sh++) {
            state.skylightShaftMats[sh].uniforms.uTime.value = state.elapsed;
            sampleAuroraColor(auroraPhase + sh, state.skylightShaftMats[sh].uniforms.uColor.value);
            state.skylightShaftMats[sh].uniforms.uIntensity.value = 0.08 + bass * 0.055 + mid * 0.03;
        }

        if (state.starDome && !state.reducedMotion) {
            state.starDome.rotation.z += dt * 0.014;
        }

        if (state.floorEqRing) {
            var eqScale = 1 + bass * 0.22 + Math.sin(state.elapsed * 1.7) * 0.015;
            state.floorEqRing.scale.set(eqScale, eqScale, 1);
            state.floorEqRing.material.opacity = 0.2 + bass * 0.36 + mid * 0.1;
            state.floorEqRing.material.color.copy(_auroraCycleCol);
        }

        // 24 Instanced Holographic Spectrum Light-Pillars around central dais
        if (state.spectrumPillars && state.spectrumBarLevels) {
            var pCount = state.spectrumPillarCount;
            var bins = state.spectrumBins;
            var barAtk = 1 - Math.exp(-16 * dt);
            var barRel = 1 - Math.exp(-6.5 * dt);
            for (var pi = 0; pi < pCount; pi++) {
                var binIdx = Math.min(48, Math.floor((pi / pCount) * 44));
                var rawBin = bins ? (bins[binIdx] / 255) : 0;
                var idleBreath = 0.16 + 0.07 * Math.sin(state.elapsed * 1.8 + pi * 0.52);
                var targetH = idleBreath + rawBin * 1.55 + energy * 0.22;
                var curH = state.spectrumBarLevels[pi];
                var nextH = lerp(curH, targetH, targetH > curH ? barAtk : barRel);
                state.spectrumBarLevels[pi] = nextH;

                var pa = (pi / pCount) * Math.PI * 2 + (state.reducedMotion ? 0 : state.elapsed * 0.06);
                _instDummy.position.set(Math.cos(pa) * 2.68, 0.28, Math.sin(pa) * 2.68);
                _instDummy.rotation.set(0, -pa, 0);
                _instDummy.scale.set(1, nextH, 1);
                _instDummy.updateMatrix();
                state.spectrumPillars.setMatrixAt(pi, _instDummy.matrix);

                sampleAuroraColor(auroraPhase + (pi / pCount) * 3, _instCol);
                state.spectrumPillars.setColorAt(pi, _instCol);
            }
            state.spectrumPillars.instanceMatrix.needsUpdate = true;
            if (state.spectrumPillars.instanceColor) state.spectrumPillars.instanceColor.needsUpdate = true;
            state.spectrumPillars.material.opacity = 0.48 + energy * 0.38;
        }

        // 16 Instanced Orbiting Floating Data Nodes in central atrium
        if (state.dataNodes && state.dataNodeMeta.length > 0) {
            var nLen = state.dataNodeMeta.length;
            for (var ni = 0; ni < nLen; ni++) {
                var meta = state.dataNodeMeta[ni];
                var orbitA = meta.angle + (state.reducedMotion ? 0 : state.elapsed * meta.speed * (1 + mid * 0.8));
                var orbitR = meta.radius + Math.sin(state.elapsed * 0.9 + meta.phase) * 0.18 + treble * 0.24;
                var orbitY = meta.baseY + Math.sin(state.elapsed * 1.3 + meta.phase) * 0.28 + mid * 0.22;
                var nodeScale = 0.88 + treble * 0.55 + Math.sin(state.elapsed * 2.2 + meta.phase) * 0.1;

                _instDummy.position.set(Math.cos(orbitA) * orbitR, orbitY, Math.sin(orbitA) * orbitR);
                _instDummy.rotation.set(state.elapsed * 0.6 + meta.phase, orbitA * 1.5, state.elapsed * 0.4);
                _instDummy.scale.set(nodeScale, nodeScale, nodeScale);
                _instDummy.updateMatrix();
                state.dataNodes.setMatrixAt(ni, _instDummy.matrix);

                sampleAuroraColor(auroraPhase + (ni / nLen) * 3, _instCol);
                state.dataNodes.setColorAt(ni, _instCol);
            }
            state.dataNodes.instanceMatrix.needsUpdate = true;
            if (state.dataNodes.instanceColor) state.dataNodes.instanceColor.needsUpdate = true;
            state.dataNodes.material.emissiveIntensity = 0.85 + treble * 0.75 + mid * 0.25;
        }

        if (state.lights.core) {
            state.lights.core.intensity = 1.5 + bass * 0.78 + mid * 0.25 + Math.sin(state.elapsed * 1.5) * 0.07;
        }

        // Gentle atmospheric dust motes drift with subtle horizontal sway & treble shimmer
        if (state.particles && state.particleGeo && !state.reducedMotion) {
            state.particles.rotation.y += dt * (0.018 + mid * 0.032);
            state.particles.material.opacity = 0.44 + treble * 0.26;
            var posAttr = state.particleGeo.attributes.position;
            var arr = posAttr.array;
            var phases = state.particlePhases;
            var baseX = state.particleBaseX;
            var baseZ = state.particleBaseZ;
            for (var p = 0; p < state.particleBaseY.length; p++) {
                var idx = p * 3;
                arr[idx + 1] += dt * (0.11 + energy * 0.16 + treble * 0.08);
                if (arr[idx + 1] > 11.8) arr[idx + 1] = 0.5;
                if (phases && baseX && baseZ) {
                    var sway = Math.sin(state.elapsed * 0.55 + phases[p]) * 0.18;
                    arr[idx] = baseX[p] + sway;
                    arr[idx + 2] = baseZ[p] + Math.cos(state.elapsed * 0.48 + phases[p]) * 0.18;
                }
            }
            posAttr.needsUpdate = true;
        }

        // Animate workstation kiosks (smooth hover lift, halo expansion, beacon & audio shimmer)
        for (var s = 0; s < state.stationNodes.length; s++) {
            var node = state.stationNodes[s];
            var isTarget = (state.hoveredStation === node);
            node.highlight = lerp(node.highlight, isTarget ? 1 : 0, 1 - Math.exp(-10 * dt));

            var floatY = Math.sin(state.elapsed * 1.3 + s * 0.85) * 0.03;
            var beaconY = 3.28 + floatY * 1.6 + node.highlight * 0.1;
            node.beacon.position.y = beaconY;
            node.beacon.rotation.y += dt * (0.85 + node.highlight * 2.2 + treble * 0.5);
            var bScale = 1 + node.highlight * 0.24 + treble * 0.12;
            node.beacon.scale.set(bScale, bScale, bScale);

            if (node.beaconRing) {
                node.beaconRing.position.y = beaconY;
                node.beaconRing.rotation.z -= dt * (0.7 + node.highlight * 1.8);
                var brScale = 0.92 + node.highlight * 0.34 + mid * 0.12;
                node.beaconRing.scale.set(brScale, brScale, brScale);
            }

            if (node.monitorGroup) {
                node.monitorGroup.position.y = (node.monitorBaseY || 2.28) + node.highlight * 0.045;
                var mScale = 1 + node.highlight * 0.028;
                node.monitorGroup.scale.set(mScale, mScale, mScale);
            }

            if (node.floorRing) {
                var rScale = 1 + node.highlight * 0.12 + bass * 0.05;
                node.floorRing.scale.set(rScale, rScale, 1);
            }

            node.glowBackMat.opacity = 0.12 + node.highlight * 0.28 + energy * 0.07;
            node.ringMat.opacity = 0.22 + node.highlight * 0.56 + bass * 0.1;
            node.accentMat.emissiveIntensity = 0.74 + node.highlight * 0.72 + mid * 0.22;
        }

        if (state.walkMode) {
            updateWalkMovement(dt);
            updateStationProximity();
        }

        state.renderer.render(state.scene, state.camera);

        // FPS & throttled telemetry (~10Hz)
        state.frameCount++;
        state.fpsTimer += dt;
        if (state.fpsTimer >= 0.5) {
            state.currentFps = Math.round(state.frameCount / state.fpsTimer);
            state.frameCount = 0;
            state.fpsTimer = 0;
        }

        var now = performance.now();
        if (typeof state.callbacks.onTelemetry === 'function' && (now - state.lastTelemetryTime) >= 100) {
            state.lastTelemetryTime = now;
            var pos = state.walkMode ? state.player.pos : state.camera.position;
            state.callbacks.onTelemetry({
                x: Number(pos.x.toFixed(1)),
                y: Number(pos.y.toFixed(1)),
                z: Number(pos.z.toFixed(1)),
                yaw: Math.round(((normalizeAngle(state.player.yaw) * 180 / Math.PI) + 360) % 360),
                zone: computeZoneLabel(pos),
                renderer: state.rendererLabel,
                fps: state.currentFps,
                walkMode: state.walkMode,
                pointerLocked: state.pointerLocked,
                activeStation: state.activeStation
            });
        }
    }

    function startLoop() {
        if (!state.initialized || state.destroyed || state.paused || state.tabHidden || state.rafId) return;
        state.clock.getDelta();
        state.rafId = requestAnimationFrame(animate);
    }

    function stopLoop() {
        if (state.rafId) {
            cancelAnimationFrame(state.rafId);
            state.rafId = 0;
        }
    }

    // -------------------------------------------------------------------------
    // Event Listeners
    // -------------------------------------------------------------------------
    function bindEvents() {
        var h = state.handlers;

        h.onKeyDown = function (e) {
            if (!state.walkMode || isTypingInInput()) return;

            var code = e.code;
            if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
                code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' ||
                code === 'Space') {
                e.preventDefault();
                state.keys[code] = true;
            } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
                state.keys[code] = true;
            } else if (code === 'KeyE' || code === 'Enter') {
                if (state.activeStation) {
                    e.preventDefault();
                    activateStation(state.activeStation);
                }
            } else if (code === 'KeyB') {
                state.headBobEnabled = !state.headBobEnabled;
            } else if (code.indexOf('Digit') === 0) {
                var num = parseInt(code.slice(5), 10);
                if (num >= 1 && num <= state.stationNodes.length) {
                    e.preventDefault();
                    CommandWorld3D.focusStation(state.stationNodes[num - 1].data.id);
                }
            }
        };

        h.onKeyUp = function (e) {
            if (state.keys[e.code]) state.keys[e.code] = false;
        };

        h.onBlur = function () {
            state.keys = Object.create(null);
            state.dragging = false;
        };

        h.onPointerLockChange = function () {
            var locked = (document.pointerLockElement === state.canvas);
            state.pointerLocked = locked;
            if (!locked) state.dragging = false;
            if (typeof state.callbacks.onPointerLockChange === 'function') {
                state.callbacks.onPointerLockChange(locked);
            }
        };

        h.onMouseMove = function (e) {
            if (!state.walkMode) return;

            if (state.pointerLocked) {
                var mx = e.movementX || 0;
                var my = e.movementY || 0;
                if (Math.abs(mx) > 280 || Math.abs(my) > 280) return;
                var sens = 0.0021;
                state.player.targetYaw -= mx * sens;
                state.player.targetPitch = clamp(state.player.targetPitch - my * sens, -1.22, 1.22);
                state.focusAnim = null;
                return;
            }

            if (state.canvas) {
                var rect = state.canvas.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                    state.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                    state.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
                }
            }

            if (state.dragging) {
                var dx = e.clientX - state.lastMouseX;
                var dy = e.clientY - state.lastMouseY;
                state.lastMouseX = e.clientX;
                state.lastMouseY = e.clientY;
                if (Math.abs(e.clientX - state.dragStartX) > 4 || Math.abs(e.clientY - state.dragStartY) > 4) {
                    state.dragMoved = true;
                }
                var dragSens = 0.0036;
                state.player.targetYaw -= dx * dragSens;
                state.player.targetPitch = clamp(state.player.targetPitch - dy * dragSens, -1.22, 1.22);
                state.focusAnim = null;
            }
        };

        h.onMouseDown = function (e) {
            if (!state.walkMode || e.button !== 0) return;
            if (state.pointerLocked) {
                if (state.activeStation) activateStation(state.activeStation);
                return;
            }
            state.dragging = true;
            state.dragMoved = false;
            state.dragStartX = e.clientX;
            state.dragStartY = e.clientY;
            state.lastMouseX = e.clientX;
            state.lastMouseY = e.clientY;
        };

        h.onMouseUp = function (e) {
            if (!state.walkMode || e.button !== 0 || !state.dragging) return;
            var wasDrag = state.dragMoved;
            state.dragging = false;
            state.dragMoved = false;

            if (!wasDrag && !state.pointerLocked) {
                var clickedStation = findStationByRay(state.pointerNdc);
                if (clickedStation) {
                    activateStation(clickedStation.data);
                } else {
                    requestCanvasPointerLock();
                }
            }
        };

        h.onVisibilityChange = function () {
            state.tabHidden = document.hidden;
            if (state.tabHidden) {
                state.keys = Object.create(null);
                stopLoop();
            } else if (!state.paused && state.walkMode) {
                startLoop();
            }
        };

        h.onResize = function () {
            handleResize();
        };

        h.onContextLost = function (e) {
            e.preventDefault();
            stopLoop();
        };

        h.onContextRestored = function () {
            if (!state.paused && state.walkMode) startLoop();
        };

        window.addEventListener('keydown', h.onKeyDown);
        window.addEventListener('keyup', h.onKeyUp);
        window.addEventListener('blur', h.onBlur);
        window.addEventListener('resize', h.onResize);
        window.addEventListener('mousemove', h.onMouseMove);
        window.addEventListener('mouseup', h.onMouseUp);
        document.addEventListener('pointerlockchange', h.onPointerLockChange);
        document.addEventListener('visibilitychange', h.onVisibilityChange);

        if (state.canvas) {
            state.canvas.addEventListener('mousedown', h.onMouseDown);
            state.canvas.addEventListener('webglcontextlost', h.onContextLost, false);
            state.canvas.addEventListener('webglcontextrestored', h.onContextRestored, false);
        }

        if (typeof ResizeObserver !== 'undefined' && state.container) {
            state.resizeObserver = new ResizeObserver(handleResize);
            state.resizeObserver.observe(state.container);
        }
    }

    function handleResize() {
        if (!state.renderer || !state.camera || !state.container) return;
        var w = state.container.clientWidth || global.innerWidth;
        var h = state.container.clientHeight || global.innerHeight;
        if (w <= 0 || h <= 0) return;
        state.camera.aspect = w / h;
        state.camera.updateProjectionMatrix();
        state.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.75));
        state.renderer.setSize(w, h, false);
    }

    function renderWebGLFallback(containerEl, reason) {
        if (!containerEl) return;
        containerEl.innerHTML =
            '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;' +
            'background:radial-gradient(circle at 50% 35%,rgba(20,184,166,0.16),rgba(6,9,18,0.96) 72%);' +
            'color:#e2e8f0;font-family:\'Plus Jakarta Sans\',system-ui,sans-serif;text-align:center;padding:24px;">' +
            '<div style="max-width:420px;padding:24px 28px;border-radius:16px;border:1px solid rgba(148,163,184,0.22);' +
            'background:rgba(12,18,34,0.82);backdrop-filter:blur(12px);">' +
            '<div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#14b8a6;margin-bottom:8px;">3D Command Library</div>' +
            '<div style="font-size:18px;font-weight:700;margin-bottom:8px;">WebGL Hardware Acceleration Unavailable</div>' +
            '<div style="font-size:13px;line-height:1.5;color:#94a3b8;">' + (reason || 'Your browser or GPU context could not initialize WebGL. Switch back to HUD mode to continue seamlessly.') + '</div>' +
            '</div></div>';
    }

    // -------------------------------------------------------------------------
    // Public API: window.CommandWorld3D
    // -------------------------------------------------------------------------
    var CommandWorld3D = {
        init: function (containerEl, options) {
            if (state.initialized && !state.destroyed) {
                return true;
            }
            if (!containerEl) {
                return false;
            }
            if (typeof global.THREE === 'undefined') {
                renderWebGLFallback(containerEl, 'Three.js 3D engine is not loaded.');
                return false;
            }

            options = options || {};
            state.destroyed = false;
            state.container = containerEl;
            state.callbacks.onStationActivate = options.onStationActivate || options.onOpenStation || null;
            state.callbacks.onStationProximity = options.onStationProximity || options.onHoverStation || null;
            state.callbacks.onFootstep = options.onFootstep || null;
            state.callbacks.onPointerLockChange = options.onPointerLockChange || null;
            state.callbacks.onTelemetry = options.onTelemetry || null;

            if (typeof options.headBob === 'boolean') {
                state.headBobEnabled = options.headBob;
            }
            if (global.matchMedia) {
                state.reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
            }

            var themeKey = (options.theme && THEME_PALETTES[options.theme]) ? options.theme : 'emerald';
            state.themeName = themeKey;
            state.theme = THEME_PALETTES[themeKey];

            var canvas = document.createElement('canvas');
            canvas.className = 'world3d-canvas';
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            canvas.style.display = 'block';
            canvas.style.outline = 'none';

            var ctxAttrs = {
                antialias: true,
                alpha: false,
                depth: true,
                stencil: false,
                powerPreference: 'high-performance'
            };

            var gl = null;
            try {
                gl = canvas.getContext('webgl2', ctxAttrs);
                if (gl) {
                    state.rendererLabel = 'WebGL2';
                } else {
                    gl = canvas.getContext('webgl', ctxAttrs) || canvas.getContext('experimental-webgl', ctxAttrs);
                    state.rendererLabel = gl ? 'WebGL1' : 'Fallback';
                }
            } catch (e) {
                gl = null;
                state.rendererLabel = 'Fallback';
            }
            if (!gl) {
                renderWebGLFallback(containerEl);
                return false;
            }

            containerEl.innerHTML = '';
            containerEl.appendChild(canvas);
            state.canvas = canvas;

            var renderer = null;
            try {
                renderer = new THREE.WebGLRenderer({
                    canvas: canvas,
                    context: gl,
                    antialias: true,
                    powerPreference: 'high-performance'
                });
            } catch (err) {
                state.rendererLabel = 'Fallback';
                renderWebGLFallback(containerEl);
                return false;
            }
            renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.75));
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.16;
            renderer.outputEncoding = THREE.sRGBEncoding;
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;

            var w = containerEl.clientWidth || global.innerWidth;
            var h = containerEl.clientHeight || global.innerHeight;
            renderer.setSize(w, h, false);
            state.renderer = renderer;

            var scene = new THREE.Scene();
            scene.background = new THREE.Color(state.theme.bg);
            scene.fog = new THREE.FogExp2(state.theme.fog, 0.019);

            // Procedural PMREM environment map for realistic PBR reflections
            state.envRenderTarget = buildEnvironmentMap(renderer);
            if (state.envRenderTarget && state.envRenderTarget.texture) {
                scene.environment = state.envRenderTarget.texture;
            }
            state.scene = scene;

            var camera = new THREE.PerspectiveCamera(state.player.baseFov, w / Math.max(h, 1), 0.1, 90);
            camera.position.set(0, PLAYER_EYE_HEIGHT, 6.2);
            camera.lookAt(0, 2.2, 0);
            state.camera = camera;

            // Player spawn in clear atrium walkway facing the central core & north stations
            state.player.pos = new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 6.2);
            state.player.vel = new THREE.Vector3(0, 0, 0);
            state.player.yaw = 0;
            state.player.pitch = -0.02;
            state.player.targetYaw = 0;
            state.player.targetPitch = -0.02;
            state.player.roll = 0;
            state.player.landDip = 0;
            state.pointerNdc = new THREE.Vector2(0, 0);
            state.raycaster = new THREE.Raycaster();
            state.clock = new THREE.Clock();

            buildLighting();
            buildArchitecture();
            buildAmbientParticles();
            buildStations(options.stations || DEFAULT_STATIONS);

            bindEvents();
            state.initialized = true;
            state.tabHidden = document.hidden;

            // Round 2: Default to paused in HUD mode so zero WebGL draw loops run
            // while Matrix & Constellation canvases render unobstructed.
            var startPaused = (options.startPaused !== undefined) ? !!options.startPaused : true;
            state.paused = startPaused;
            if (!state.paused) {
                startLoop();
            }
            return true;
        },

        setStations: function (stations) {
            if (!state.initialized || state.destroyed) return;
            buildStations(stations);
        },

        enterWalkMode: function () {
            if (!state.initialized || state.destroyed) return;
            state.walkMode = true;
            state.paused = false;
            state.keys = Object.create(null);
            state.player.vel.set(0, 0, 0);
            state.player.roll = 0;

            handleResize();

            // Subtle smooth entrance glide into eye-level view
            var endPos = state.player.pos.clone();
            endPos.y = PLAYER_EYE_HEIGHT;
            var startPos = endPos.clone();
            startPos.y += 0.65;
            startPos.z += 0.85;
            applyCollisions(startPos);

            var targetYaw = Math.atan2(endPos.x, endPos.z);
            state.player.targetYaw = targetYaw;
            state.player.targetPitch = -0.02;
            state.focusAnim = {
                startPos: startPos,
                endPos: endPos,
                startYaw: state.player.yaw,
                endYaw: targetYaw,
                startPitch: -0.08,
                endPitch: -0.02,
                t: 0,
                duration: 0.72
            };

            if (!state.callbacks.onStationActivate) {
                playWorldSfx('panelOpen', 400);
            }

            startLoop();
        },

        exitWalkMode: function () {
            if (!state.initialized || state.destroyed) return;
            state.walkMode = false;
            state.keys = Object.create(null);
            state.dragging = false;
            state.focusAnim = null;
            if (state.canvas) state.canvas.style.cursor = 'default';
            exitCanvasPointerLock();

            if (state.activeStation) {
                state.activeStation = null;
                state.hoveredStation = null;
                if (typeof state.callbacks.onStationProximity === 'function') {
                    state.callbacks.onStationProximity(null);
                }
            }

            if (!state.callbacks.onStationActivate) {
                playWorldSfx('panelClose', 400);
            }

            // Pause WebGL rendering cleanly when returning to HUD mode
            state.paused = true;
            stopLoop();
        },

        focusStation: function (id) {
            if (!state.initialized || state.destroyed) return;
            var targetNode = null;
            for (var i = 0; i < state.stationNodes.length; i++) {
                if (state.stationNodes[i].data.id === id) {
                    targetNode = state.stationNodes[i];
                    break;
                }
            }
            if (!targetNode) return;

            var dirToCenter = targetNode.worldPos.clone().normalize().negate();
            var endPos = targetNode.worldPos.clone().addScaledVector(dirToCenter, 3.45);
            endPos.y = PLAYER_EYE_HEIGHT;

            var dx = targetNode.worldPos.x - endPos.x;
            var dz = targetNode.worldPos.z - endPos.z;
            var endYaw = Math.atan2(-dx, -dz);

            state.player.targetYaw = endYaw;
            state.player.targetPitch = 0.08;
            state.focusAnim = {
                startPos: state.player.pos.clone(),
                endPos: endPos,
                startYaw: state.player.yaw,
                endYaw: endYaw,
                startPitch: state.player.pitch,
                endPitch: 0.08,
                t: 0,
                duration: 0.85
            };
            playWorldSfx('hover', 180);
        },

        setTheme: function (themeName) {
            var palette = THEME_PALETTES[themeName] || THEME_PALETTES.emerald;
            state.themeName = THEME_PALETTES[themeName] ? themeName : 'emerald';
            state.theme = palette;

            if (!state.initialized || state.destroyed) return;

            if (state.scene) {
                state.scene.background.setHex(palette.bg);
                if (state.scene.fog) state.scene.fog.color.setHex(palette.fog);
            }
            if (state.lights.hemi) {
                state.lights.hemi.color.setHex(palette.hemiSky);
                state.lights.hemi.groundColor.setHex(palette.hemiGnd);
            }
            if (state.lights.amb) state.lights.amb.color.setHex(palette.ambient);
            if (state.lights.core) state.lights.core.color.setHex(palette.primary);

            state.themeMaterials.primaryEmissive.forEach(function (m) {
                m.color.setHex(palette.primary);
                if (m.emissive) m.emissive.setHex(palette.primary);
            });
            state.themeMaterials.secondaryEmissive.forEach(function (m) {
                m.color.setHex(palette.secondary);
                if (m.emissive) m.emissive.setHex(palette.secondary);
            });
            state.themeMaterials.primaryLine.forEach(function (m) {
                m.color.setHex(palette.primary);
            });
            state.themeMaterials.secondaryLine.forEach(function (m) {
                m.color.setHex(palette.secondary);
            });
        },

        setAudioReactivity: function (level) {
            var num = Number(level);
            state.audioTarget = isFinite(num) ? clamp(num, 0, 1) : 0;
        },

        setPaused: function (bool) {
            state.paused = !!bool;
            if (state.paused) {
                stopLoop();
            } else {
                handleResize();
                startLoop();
            }
        },

        setHeadBob: function (bool) {
            state.headBobEnabled = !!bool;
        },

        requestPointerLock: function () {
            requestCanvasPointerLock();
        },

        isWalkMode: function () {
            return state.walkMode;
        },

        isPointerLocked: function () {
            return state.pointerLocked;
        },

        getStations: function () {
            return state.stationsData.slice();
        },

        getActiveStation: function () {
            return state.activeStation;
        },

        destroy: function () {
            if (!state.initialized || state.destroyed) return;
            state.destroyed = true;
            state.initialized = false;
            stopLoop();
            exitCanvasPointerLock();

            var h = state.handlers;
            window.removeEventListener('keydown', h.onKeyDown);
            window.removeEventListener('keyup', h.onKeyUp);
            window.removeEventListener('blur', h.onBlur);
            window.removeEventListener('resize', h.onResize);
            window.removeEventListener('mousemove', h.onMouseMove);
            window.removeEventListener('mouseup', h.onMouseUp);
            document.removeEventListener('pointerlockchange', h.onPointerLockChange);
            document.removeEventListener('visibilitychange', h.onVisibilityChange);

            if (state.canvas) {
                state.canvas.removeEventListener('mousedown', h.onMouseDown);
                state.canvas.removeEventListener('webglcontextlost', h.onContextLost);
                state.canvas.removeEventListener('webglcontextrestored', h.onContextRestored);
            }

            if (state.resizeObserver) {
                state.resizeObserver.disconnect();
                state.resizeObserver = null;
            }

            if (state.envRenderTarget && state.envRenderTarget.dispose) {
                state.envRenderTarget.dispose();
                state.envRenderTarget = null;
            }

            state.disposables.geometries.forEach(function (g) { if (g && g.dispose) g.dispose(); });
            state.disposables.materials.forEach(function (m) { if (m && m.dispose) m.dispose(); });
            state.disposables.textures.forEach(function (t) { if (t && t.dispose) t.dispose(); });
            state.disposables.geometries = [];
            state.disposables.materials = [];
            state.disposables.textures = [];

            if (state.renderer) {
                state.renderer.dispose();
                state.renderer = null;
            }

            if (state.container) {
                state.container.innerHTML = '';
                state.container = null;
            }
            state.canvas = null;
            state.scene = null;
            state.camera = null;
            state.stationNodes = [];
            state.stationHitTargets = [];
            state.tableColliders = [];
            state.auroraLights = [];
            state.skylightShaftMats = [];
            state.starDome = null;
            state.spectrumPillars = null;
            state.spectrumBarLevels = null;
            state.dataNodes = null;
            state.dataNodeMeta = [];
            state.particleBaseX = null;
            state.particleBaseY = null;
            state.particleBaseZ = null;
            state.particlePhases = null;
            state.sfxCooldowns = Object.create(null);
            state.themeMaterials = {
                primaryEmissive: [],
                secondaryEmissive: [],
                primaryLine: [],
                secondaryLine: [],
                auroraEmissive: []
            };
        }
    };

    global.CommandWorld3D = CommandWorld3D;
})(window);
