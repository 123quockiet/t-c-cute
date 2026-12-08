(() => {
  'use strict';

  // =========================================================
  // Configuration (Exact required strings & password)
  // =========================================================
  const CORRECT_PIN = '3009';
  const GREETING_TITLE = 'túc cutee hột mee';
  const GREETING_MESSAGE = 'túc cuteee';

  // =========================================================
  // DOM Elements
  // =========================================================
  const passwordScreen = document.getElementById('password-screen');
  const passwordCard = document.getElementById('password-card');
  const pinDots = Array.from(document.querySelectorAll('.pin-dot'));
  const keypadButtons = Array.from(document.querySelectorAll('.key-btn'));

  const treeGlow = document.getElementById('tree-glow');
  const treePrompt = document.getElementById('tree-prompt');

  const greetingOverlay = document.getElementById('greeting-overlay');
  const greetingTitleEl = document.getElementById('greeting-title');
  const typewriterTextEl = document.getElementById('typewriter-text');
  const typewriterCursorEl = document.getElementById('typewriter-cursor');
  const closeGreetingBtn = document.getElementById('close-greeting-btn');

  const musicBtn = document.getElementById('music-btn');
  const musicBtnLabel = document.getElementById('music-btn-label');

  const sceneCanvas = document.getElementById('scene-canvas');
  const sceneCtx = sceneCanvas.getContext('2d');

  const snowCanvas = document.getElementById('snow-canvas');
  const snowCtx = snowCanvas.getContext('2d');

  // Set exact greeting title
  greetingTitleEl.textContent = GREETING_TITLE;

  // =========================================================
  // App State
  // =========================================================
  // Modes: 'password' | 'forming' | 'tree' | 'dispersing' | 'greeting'
  let appMode = 'password';
  let enteredPin = '';
  let pinLocked = false;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvases() {
    width = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    height = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    [sceneCanvas, snowCanvas].forEach((canvas) => {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    });

    sceneCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resizeCanvases);
  }

  // =========================================================
  // 1. Falling Snow System (Background & Foreground)
  // =========================================================
  const SNOW_COUNT = 140;
  const snowflakes = [];

  function createSnowflake(randomY = false) {
    const size = 1.2 + Math.random() * 2.8;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10 - Math.random() * 40,
      r: size,
      speedY: 0.45 + size * 0.28 + Math.random() * 0.4,
      speedX: (Math.random() - 0.5) * 0.45,
      swayAmp: 0.3 + Math.random() * 0.8,
      swayFreq: 0.006 + Math.random() * 0.012,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.6,
    };
  }

  for (let i = 0; i < SNOW_COUNT; i++) {
    snowflakes.push(createSnowflake(true));
  }

  function updateAndDrawSnow(time) {
    snowCtx.clearRect(0, 0, width, height);
    snowCtx.fillStyle = '#ffffff';

    for (let i = 0; i < snowflakes.length; i++) {
      const f = snowflakes[i];
      f.y += f.speedY;
      f.x += f.speedX + Math.sin(time * f.swayFreq + f.phase) * f.swayAmp * 0.35;

      if (f.y > height + 10) {
        snowflakes[i] = createSnowflake(false);
        continue;
      }
      if (f.x < -10) f.x = width + 10;
      if (f.x > width + 10) f.x = -10;

      snowCtx.globalAlpha = f.alpha;
      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fill();
    }
    snowCtx.globalAlpha = 1;
  }

  // =========================================================
  // 2. 3D Particle Christmas Tree, Star, Gifts & Butterflies
  // =========================================================
  const treeParticles = [];
  const bgStars = [];
  const butterflies = [];

  let sceneStartTime = 0;
  let disperseStartTime = 0;
  let treeRotation = 0;
  let treeActive = false;

  // Ambient twinkling sky stars (visible when tree scene starts)
  for (let i = 0; i < 120; i++) {
    bgStars.push({
      x: Math.random(),
      y: Math.random() * 0.86,
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.0015 + Math.random() * 0.003,
      color: Math.random() < 0.2 ? '#fde68a' : '#e2e8f0',
    });
  }

  // Pre-rendered soft radial glow sprites for fast 60fps bokeh & bloom
  const glowSpriteColors = {
    gold: ['rgba(255, 252, 224, 1)', 'rgba(253, 224, 71, 0.55)', 'rgba(250, 204, 21, 0)'],
    white: ['rgba(255, 255, 255, 1)', 'rgba(224, 242, 254, 0.5)', 'rgba(255, 255, 255, 0)'],
    red: ['rgba(255, 228, 230, 1)', 'rgba(244, 63, 94, 0.55)', 'rgba(239, 68, 68, 0)'],
    pink: ['rgba(253, 242, 248, 1)', 'rgba(244, 114, 182, 0.55)', 'rgba(236, 72, 153, 0)'],
    cyan: ['rgba(236, 254, 255, 1)', 'rgba(56, 189, 248, 0.55)', 'rgba(14, 165, 233, 0)'],
    green: ['rgba(220, 252, 231, 0.95)', 'rgba(52, 211, 153, 0.45)', 'rgba(16, 185, 129, 0)'],
    purple: ['rgba(243, 232, 255, 1)', 'rgba(192, 132, 252, 0.55)', 'rgba(168, 85, 247, 0)'],
  };

  const glowSprites = {};
  Object.keys(glowSpriteColors).forEach((key) => {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const gctx = c.getContext('2d');
    const [c0, c1, c2] = glowSpriteColors[key];
    const grad = gctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, c0);
    grad.addColorStop(0.32, c1);
    grad.addColorStop(1, c2);
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 32, 32);
    glowSprites[key] = c;
  });

  function buildTreeParticles() {
    treeParticles.length = 0;

    // A) Inner deep-pine volume core (gives lush 3D density and shadow depth)
    const corePalette = ['#093319', '#0d4723', '#14532d', '#166534'];
    for (let i = 0; i < 720; i++) {
      const t = Math.pow(Math.random(), 0.74);
      const y = -0.84 + t * 1.66;
      const r = (0.02 + t * 0.44) * Math.sqrt(Math.random());
      const angle = Math.random() * Math.PI * 2;
      const color = corePalette[Math.floor(Math.random() * corePalette.length)];
      addTreeParticle(
        Math.cos(angle) * r,
        y + (Math.random() - 0.5) * 0.04,
        Math.sin(angle) * r,
        color,
        1.5 + Math.random() * 1.8,
        'core'
      );
    }

    // B) 10 Detailed Drooping Pine Bough Tiers with Tufted Needles & Frosted Snow Tips
    const numTiers = 10;
    const midGreens = ['#14532d', '#15803d', '#16a34a', '#22c55e', '#34d399', '#4ade80'];

    for (let tier = 0; tier < numTiers; tier++) {
      const tierT = tier / (numTiers - 1); // 0 at top, 1 at bottom
      const tierBaseY = -0.84 + tierT * 1.58;
      const tierMaxR = 0.09 + Math.pow(tierT, 0.92) * 0.69;
      const branchCount = Math.round(6 + tierT * 10);
      const tierAngleOffset = tier * 0.73;

      for (let b = 0; b < branchCount; b++) {
        const baseAngle = tierAngleOffset + (b / branchCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        const branchLen = tierMaxR * (0.86 + Math.random() * 0.2);
        const needlesPerBranch = Math.round(14 + tierT * 20);

        for (let n = 0; n < needlesPerBranch; n++) {
          // u = 0 near trunk, u = 1 at outer branch tip
          const u = Math.pow(Math.random(), 0.62);
          const dist = u * branchLen;
          // Natural graceful downward droop toward branch tips
          const droop = Math.pow(u, 1.65) * (0.045 + tierT * 0.075);
          // Fanning needle spread widens slightly near tip
          const lateralSpread = (Math.random() - 0.5) * (0.04 + u * (0.08 + tierT * 0.09));
          const vertSpread = (Math.random() - 0.5) * (0.03 + u * 0.045);

          const cosA = Math.cos(baseAngle);
          const sinA = Math.sin(baseAngle);
          const tx = cosA * dist - sinA * lateralSpread;
          const tz = sinA * dist + cosA * lateralSpread;
          const ty = tierBaseY + droop + vertSpread;

          // Snow settles on the upper surface & outer tips of boughs
          let color;
          let glow = null;
          let size = 1.15 + Math.random() * 1.85;

          if (u > 0.78 && vertSpread < 0.006 && Math.random() < 0.42) {
            color = Math.random() < 0.62 ? '#ffffff' : '#e0f2fe';
            size = 1.2 + Math.random() * 1.5;
            if (Math.random() < 0.16) glow = 'white';
          } else if (u > 0.65 && Math.random() < 0.35) {
            color = Math.random() < 0.5 ? '#86efac' : '#bbf7d0';
            if (Math.random() < 0.1) glow = 'green';
          } else {
            const idx = Math.min(
              midGreens.length - 1,
              Math.floor(u * 4 + Math.random() * 2.5)
            );
            color = midGreens[idx];
          }

          addTreeParticle(tx, ty, tz, color, size, 'foliage', glow);
        }
      }
    }

    // C) Shimmering Multi-Strand Spiral Garlands (Gold Stardust + Silver Fairy Trail)
    const garlandCount = 680;
    for (let i = 0; i < garlandCount; i++) {
      const t = i / garlandCount;
      const y = -0.84 + t * 1.66;
      const turns = 6.2;
      const strand = i % 2;
      const angle = t * Math.PI * 2 * turns + (strand === 0 ? 0 : Math.PI);
      const tierWave = 0.88 + 0.12 * Math.pow(Math.sin(t * Math.PI * 9), 2);
      const r = (0.06 + Math.pow(t, 0.94) * 0.74) * tierWave;

      const jitter = 0.022;
      const tx = Math.cos(angle) * r + (Math.random() - 0.5) * jitter;
      const tz = Math.sin(angle) * r + (Math.random() - 0.5) * jitter;
      const ty = y + (Math.random() - 0.5) * 0.02;

      if (strand === 0) {
        const isBright = i % 4 === 0;
        addTreeParticle(
          tx,
          ty,
          tz,
          isBright ? '#fffbeb' : '#fde047',
          isBright ? 2.1 + Math.random() * 1.2 : 1.3 + Math.random() * 1.1,
          'garland',
          isBright ? 'gold' : null,
          isBright && Math.random() < 0.14
        );
      } else {
        const isBright = i % 5 === 0;
        addTreeParticle(
          tx,
          ty,
          tz,
          isBright ? '#ffffff' : '#bae6fd',
          isBright ? 1.9 + Math.random() * 1.1 : 1.15 + Math.random() * 1.0,
          'garland',
          isBright ? 'white' : null
        );
      }
    }

    // D) Glowing Festive Fairy Bulbs & Jewel Baubles nestled on outer branches
    const ornamentSpecs = [
      { color: '#fde047', glow: 'gold' },
      { color: '#facc15', glow: 'gold' },
      { color: '#f43f5e', glow: 'red' },
      { color: '#fb7185', glow: 'pink' },
      { color: '#f472b6', glow: 'pink' },
      { color: '#38bdf8', glow: 'cyan' },
      { color: '#c084fc', glow: 'purple' },
      { color: '#ffffff', glow: 'white' },
    ];

    for (let i = 0; i < 240; i++) {
      const t = 0.08 + Math.pow(Math.random(), 0.78) * 0.88;
      const y = -0.84 + t * 1.66;
      const tierWave = 0.86 + 0.14 * Math.pow(Math.sin(t * Math.PI * 9), 2);
      const r = (0.06 + Math.pow(t, 0.93) * 0.73) * tierWave * (0.86 + Math.random() * 0.17);
      const angle = Math.random() * Math.PI * 2;
      const spec = ornamentSpecs[Math.floor(Math.random() * ornamentSpecs.length)];
      const isSparkle = Math.random() < 0.22;

      addTreeParticle(
        Math.cos(angle) * r,
        y,
        Math.sin(angle) * r,
        spec.color,
        2.3 + Math.random() * 2.1,
        'ornament',
        spec.glow,
        isSparkle
      );
    }

    // E) Detailed 3D Layered 5-Pointed Topper Star
    const starCenterY = -0.99;
    const starOuter = 0.138;
    const starInner = 0.056;
    const starPoints = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? starOuter : starInner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      starPoints.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
    }

    // Crisp outer edges of the star
    for (let seg = 0; seg < 10; seg++) {
      const p1 = starPoints[seg];
      const p2 = starPoints[(seg + 1) % 10];
      for (let k = 0; k < 14; k++) {
        const u = k / 14;
        const sx = p1.x + (p2.x - p1.x) * u;
        const sy = starCenterY + p1.y + (p2.y - p1.y) * u;
        const sz = (Math.random() - 0.5) * 0.022;
        addTreeParticle(sx, sy, sz, '#fffbeb', 1.8 + Math.random() * 1.3, 'star', k % 4 === 0 ? 'gold' : null);
      }
    }

    // Volumetric glowing star interior
    for (let i = 0; i < 160; i++) {
      const seg = Math.floor(Math.random() * 10);
      const p1 = starPoints[seg];
      const p2 = starPoints[(seg + 1) % 10];
      const u = Math.random();
      const fill = Math.pow(Math.random(), 0.45);
      const sx = (p1.x + (p2.x - p1.x) * u) * fill;
      const sy = starCenterY + (p1.y + (p2.y - p1.y) * u) * fill;
      const sz = (Math.random() - 0.5) * 0.06 * (1 - fill * 0.65);
      const isCore = fill < 0.45;
      addTreeParticle(
        sx,
        sy,
        sz,
        isCore ? '#ffffff' : '#fde047',
        isCore ? 2.4 + Math.random() * 1.6 : 1.7 + Math.random() * 1.5,
        'star',
        isCore ? 'white' : 'gold',
        isCore && i % 18 === 0
      );
    }

    // F) Subtle Wood Trunk at Base
    for (let i = 0; i < 110; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 0.04 + Math.random() * 0.055;
      const ty = 0.78 + Math.random() * 0.16;
      const color = Math.random() < 0.5 ? '#5c3a21' : '#7c4d2b';
      addTreeParticle(Math.cos(angle) * r, ty, Math.sin(angle) * r, color, 1.8, 'trunk');
    }

    // G) 7 Detailed 3D Gift Boxes with Ribbons & Top Bows around Base
    const gifts = [
      { cx: -0.31, cy: 0.89, cz: 0.24, w: 0.2, h: 0.16, d: 0.2, yaw: 0.25, body: '#ef4444', ribbon: '#fde047', glow: 'red' },
      { cx: -0.02, cy: 0.895, cz: 0.34, w: 0.23, h: 0.17, d: 0.19, yaw: -0.12, body: '#f59e0b', ribbon: '#ffffff', glow: 'gold' },
      { cx: 0.29, cy: 0.89, cz: 0.22, w: 0.19, h: 0.16, d: 0.19, yaw: -0.35, body: '#ec4899', ribbon: '#fef08a', glow: 'pink' },
      { cx: 0.41, cy: 0.91, cz: -0.04, w: 0.16, h: 0.13, d: 0.16, yaw: 0.4, body: '#10b981', ribbon: '#fde047', glow: 'green' },
      { cx: -0.38, cy: 0.91, cz: -0.05, w: 0.17, h: 0.14, d: 0.17, yaw: -0.28, body: '#f8fafc', ribbon: '#ef4444', glow: 'white' },
      { cx: -0.17, cy: 0.895, cz: -0.28, w: 0.21, h: 0.16, d: 0.19, yaw: 0.18, body: '#38bdf8', ribbon: '#ffffff', glow: 'cyan' },
      { cx: 0.18, cy: 0.895, cz: -0.26, w: 0.2, h: 0.15, d: 0.19, yaw: -0.22, body: '#a855f7', ribbon: '#fde047', glow: 'purple' },
    ];

    gifts.forEach((g) => {
      const cosY = Math.cos(g.yaw);
      const sinY = Math.sin(g.yaw);

      // Box faces
      const count = 115;
      for (let i = 0; i < count; i++) {
        const face = Math.floor(Math.random() * 5);
        let lx = (Math.random() - 0.5) * g.w;
        let ly = (Math.random() - 0.5) * g.h;
        let lz = (Math.random() - 0.5) * g.d;

        if (face === 0) ly = -g.h / 2;
        else if (face === 1) lz = g.d / 2;
        else if (face === 2) lz = -g.d / 2;
        else if (face === 3) lx = -g.w / 2;
        else lx = g.w / 2;

        const isRibbon = Math.abs(lx) < g.w * 0.14 || Math.abs(lz) < g.d * 0.14;
        const rx = lx * cosY - lz * sinY;
        const rz = lx * sinY + lz * cosY;

        addTreeParticle(
          g.cx + rx,
          g.cy + ly,
          g.cz + rz,
          isRibbon ? g.ribbon : g.body,
          isRibbon ? 2.15 : 1.7,
          'gift',
          isRibbon && i % 5 === 0 ? 'gold' : null
        );
      }

      // Decorative ribbon bow loops on top of each gift box
      for (let b = 0; b < 22; b++) {
        const ang = (b / 22) * Math.PI * 2;
        const loopR = g.w * 0.22 * Math.abs(Math.sin(ang * 2));
        const lx = Math.cos(ang) * loopR;
        const lz = Math.sin(ang) * loopR;
        const ly = -g.h / 2 - 0.015 - Math.abs(Math.sin(ang * 2)) * 0.032;

        const rx = lx * cosY - lz * sinY;
        const rz = lx * sinY + lz * cosY;
        addTreeParticle(g.cx + rx, g.cy + ly, g.cz + rz, g.ribbon, 1.9, 'gift', b % 6 === 0 ? 'white' : null);
      }
    });
  }

  function addTreeParticle(tx, ty, tz, color, size, kind, glow = null, sparkle = false) {
    // Random initial scattered sky position
    const spreadAngle = Math.random() * Math.PI * 2;
    const spreadDist = 0.8 + Math.random() * 2.4;
    const sx = Math.cos(spreadAngle) * spreadDist;
    const sy = (Math.random() - 0.5) * 2.2;
    const sz = Math.sin(spreadAngle) * spreadDist;

    // Outward explosion vector when tree is clicked
    const burstAngle = Math.random() * Math.PI * 2;
    const burstSpeed = 0.9 + Math.random() * 2.1;

    treeParticles.push({
      tx,
      ty,
      tz,
      sx,
      sy,
      sz,
      bx: tx + Math.cos(burstAngle) * burstSpeed,
      by: ty + (Math.random() - 0.55) * 1.9,
      bz: tz + Math.sin(burstAngle) * burstSpeed,
      x: sx,
      y: sy,
      z: sz,
      color,
      size,
      kind,
      glow,
      sparkle,
      delay: Math.random() * 0.45,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.0028 + Math.random() * 0.0062,
    });
  }

  // =========================================================
  // 3. Glowing Particle Butterflies
  // =========================================================
  function createButterflyWingDots() {
    // Parametric dotted butterfly wing contour (right half; left is mirrored)
    const dots = [];
    const steps = 42;

    // Outer wing outline using classic butterfly curve
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI;
      const r = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) + Math.pow(Math.sin(t / 12), 5);
      // Map so x >= 0 is wing span, y is vertical
      const wx = Math.abs(Math.sin(t) * r) * 0.34;
      const wy = -Math.cos(t) * r * 0.34;
      dots.push({ x: wx, y: wy, r: 1.45 });
    }

    // Inner delicate wing accents
    for (let i = 2; i < steps - 2; i += 3) {
      const t = (i / steps) * Math.PI;
      const r = (Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) + Math.pow(Math.sin(t / 12), 5)) * 0.62;
      const wx = Math.abs(Math.sin(t) * r) * 0.34;
      const wy = -Math.cos(t) * r * 0.34;
      dots.push({ x: wx, y: wy, r: 1.1 });
    }

    // Body dots
    for (let b = -4; b <= 4; b++) {
      dots.push({ x: 0, y: b * 0.08, r: 1.35, isBody: true });
    }

    return dots;
  }

  const wingTemplate = createButterflyWingDots();

  function initButterflies() {
    butterflies.length = 0;
    const configs = [
      {
        color: '#c084fc',
        glow: 'rgba(192, 132, 252, 0.7)',
        scale: 30,
        orbitRx: 0.31,
        orbitRy: 0.14,
        baseX: 0.34,
        baseY: 0.42,
        speed: 0.00052,
        phase: 0.4,
        flapSpeed: 0.0085,
        tilt: -0.22,
      },
      {
        color: '#fcd34d',
        glow: 'rgba(252, 211, 77, 0.7)',
        scale: 34,
        orbitRx: 0.28,
        orbitRy: 0.15,
        baseX: 0.64,
        baseY: 0.44,
        speed: 0.00046,
        phase: 2.1,
        flapSpeed: 0.0078,
        tilt: 0.2,
      },
      {
        color: '#67e8f9',
        glow: 'rgba(103, 232, 249, 0.7)',
        scale: 24,
        orbitRx: 0.25,
        orbitRy: 0.16,
        baseX: 0.44,
        baseY: 0.56,
        speed: 0.00062,
        phase: 3.9,
        flapSpeed: 0.0096,
        tilt: -0.15,
      },
      {
        color: '#f472b6',
        glow: 'rgba(244, 114, 182, 0.7)',
        scale: 22,
        orbitRx: 0.27,
        orbitRy: 0.13,
        baseX: 0.38,
        baseY: 0.63,
        speed: 0.00058,
        phase: 5.2,
        flapSpeed: 0.0092,
        tilt: 0.16,
      },
      {
        color: '#e9d5ff',
        glow: 'rgba(233, 213, 255, 0.68)',
        scale: 28,
        orbitRx: 0.24,
        orbitRy: 0.14,
        baseX: 0.61,
        baseY: 0.35,
        speed: 0.00048,
        phase: 1.3,
        flapSpeed: 0.008,
        tilt: -0.18,
      },
    ];

    configs.forEach((cfg) => {
      butterflies.push({
        ...cfg,
        alpha: 0,
      });
    });
  }

  buildTreeParticles();
  initButterflies();

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function getTreeScreenMetrics() {
    const isPortrait = height > width;
    const isMobile = width <= 600;
    const snowHeight = isMobile
      ? Math.max(110, Math.min(145, height * 0.16))
      : Math.max(86, Math.min(150, height * 0.16));

    // Perspective factor at z=0 (fov=3.2, offset=1.3 -> 3.2/4.5 ≈ 0.711)
    const midPerspective = 3.2 / 4.5;

    let scale;
    if (isPortrait) {
      // Fill ~80% of phone width while leaving generous sky above star & snow below gifts
      const maxScaleByWidth = width * 0.74;
      const availableHeight = height - snowHeight * 0.65 - 40;
      const maxScaleByHeight = availableHeight / (2.15 * midPerspective);
      scale = Math.min(maxScaleByWidth, maxScaleByHeight);
    } else {
      scale = Math.min(width * 0.48, height * 0.44);
    }

    const centerX = width * 0.5;
    // Anchor base of gifts right on the upper snow bank line across all aspect ratios
    const snowAnchorY = height - snowHeight * (isPortrait ? 0.52 : 0.48);
    const centerY = isPortrait
      ? snowAnchorY - 0.96 * scale * midPerspective
      : height * 0.58;

    const particleScale = isMobile ? 0.84 : 1;
    return { scale, centerX, centerY, isPortrait, isMobile, particleScale };
  }

  function drawScene(now) {
    sceneCtx.clearRect(0, 0, width, height);

    if (!treeActive) return;

    const elapsedSec = (now - sceneStartTime) / 1000;
    const { scale, centerX, centerY, isPortrait, isMobile, particleScale } = getTreeScreenMetrics();

    // 1. Subtle background starfield
    const starGlobalAlpha = Math.min(1, elapsedSec / 1.2);
    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(now * s.speed + s.phase));
      sceneCtx.globalAlpha = starGlobalAlpha * twinkle * 0.7;
      sceneCtx.fillStyle = s.color;
      sceneCtx.beginPath();
      sceneCtx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      sceneCtx.fill();
    }
    sceneCtx.globalAlpha = 1;

    // 2. Tree Particle Update & 3D Projection
    treeRotation += 0.0052;
    const cosR = Math.cos(treeRotation);
    const sinR = Math.sin(treeRotation);

    let disperseT = 0;
    if (appMode === 'dispersing' || appMode === 'greeting') {
      disperseT = Math.min(1, (now - disperseStartTime) / 950);
    }

    const fov = 3.2;
    const drawTree = appMode === 'forming' || appMode === 'tree' || (appMode === 'dispersing' && disperseT < 1);

    if (drawTree) {
      // Multi-layered golden radiant halo & cross flare behind the topper star
      if (elapsedSec > 1.2 && appMode !== 'dispersing') {
        const starAlpha = Math.min(1, (elapsedSec - 1.2) / 0.8);
        const starPerspective = fov / (fov + 1.3);
        const sy = centerY + -0.99 * scale * starPerspective;
        const pulse = 0.88 + 0.12 * Math.sin(now * 0.0045);

        sceneCtx.save();
        sceneCtx.globalCompositeOperation = 'lighter';

        const starGrad = sceneCtx.createRadialGradient(centerX, sy, 1, centerX, sy, scale * 0.24 * pulse);
        starGrad.addColorStop(0, `rgba(255, 255, 238, ${0.9 * starAlpha})`);
        starGrad.addColorStop(0.28, `rgba(253, 224, 71, ${0.42 * starAlpha})`);
        starGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        sceneCtx.fillStyle = starGrad;
        sceneCtx.beginPath();
        sceneCtx.arc(centerX, sy, scale * 0.24 * pulse, 0, Math.PI * 2);
        sceneCtx.fill();

        // Subtle 4-point radiant rays on topper star
        const rayLen = scale * 0.17 * pulse;
        sceneCtx.strokeStyle = `rgba(255, 251, 220, ${0.55 * starAlpha})`;
        sceneCtx.lineWidth = 1.6;
        sceneCtx.beginPath();
        sceneCtx.moveTo(centerX - rayLen, sy);
        sceneCtx.lineTo(centerX + rayLen, sy);
        sceneCtx.moveTo(centerX, sy - rayLen);
        sceneCtx.lineTo(centerX, sy + rayLen);
        sceneCtx.stroke();

        sceneCtx.restore();
      }

      const glowQueue = [];

      for (let i = 0; i < treeParticles.length; i++) {
        const p = treeParticles[i];
        let lx, ly, lz;
        let alpha = 1;

        if (appMode === 'forming' || appMode === 'tree') {
          const formProgress = Math.max(0, Math.min(1, (elapsedSec - p.delay) / 1.85));
          const ease = easeOutCubic(formProgress);
          const swirlAngle = (1 - ease) * 2.4;
          const swirlCos = Math.cos(swirlAngle);
          const swirlSin = Math.sin(swirlAngle);

          const rx0 = p.sx * swirlCos - p.sz * swirlSin;
          const rz0 = p.sx * swirlSin + p.sz * swirlCos;

          lx = rx0 + (p.tx - rx0) * ease;
          ly = p.sy + (p.ty - p.sy) * ease;
          lz = rz0 + (p.tz - rz0) * ease;
          alpha = Math.min(1, elapsedSec * 1.1);
        } else {
          const easeD = easeInOutCubic(disperseT);
          lx = p.tx + (p.bx - p.tx) * easeD;
          ly = p.ty + (p.by - p.ty) * easeD;
          lz = p.tz + (p.bz - p.tz) * easeD;
          alpha = Math.max(0, 1 - disperseT * 1.15);
        }

        if (alpha <= 0.01) continue;

        // Rotate around Y axis
        const rx = lx * cosR - lz * sinR;
        const rz = lx * sinR + lz * cosR;

        const perspective = fov / (fov + rz + 1.3);
        const screenX = centerX + rx * scale * perspective;
        const screenY = centerY + ly * scale * perspective;
        const radius = Math.max(0.5, p.size * perspective * particleScale);

        // Depth shading: front particles pop brighter, back particles recede softly
        const depthFactor = Math.max(0.38, Math.min(1.08, 0.78 - rz * 0.42));
        const twinkle = 0.65 + 0.35 * Math.sin(now * p.twinkleSpeed + p.twinklePhase);
        const finalAlpha = Math.min(1, alpha * twinkle * depthFactor);

        sceneCtx.globalAlpha = finalAlpha;
        sceneCtx.fillStyle = p.color;
        sceneCtx.beginPath();
        sceneCtx.arc(screenX, screenY, radius, 0, Math.PI * 2);
        sceneCtx.fill();

        if (p.glow || p.sparkle) {
          glowQueue.push({
            x: screenX,
            y: screenY,
            r: radius,
            alpha: finalAlpha,
            glow: p.glow,
            sparkle: p.sparkle,
            twinkle,
            color: p.color,
          });
        }
      }

      // Additive bloom pass for lights, garlands, star, and 4-point glints
      if (glowQueue.length > 0) {
        sceneCtx.save();
        sceneCtx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < glowQueue.length; i++) {
          const g = glowQueue[i];
          if (g.glow && glowSprites[g.glow]) {
            const haloSize = g.r * 5.2;
            sceneCtx.globalAlpha = Math.min(1, g.alpha * 0.72);
            sceneCtx.drawImage(
              glowSprites[g.glow],
              g.x - haloSize * 0.5,
              g.y - haloSize * 0.5,
              haloSize,
              haloSize
            );
          }

          if (g.sparkle && g.twinkle > 0.82) {
            const glintLen = g.r * (2.6 + (g.twinkle - 0.82) * 14);
            sceneCtx.globalAlpha = Math.min(1, (g.twinkle - 0.78) * 3.8 * g.alpha);
            sceneCtx.strokeStyle = '#ffffff';
            sceneCtx.lineWidth = 1.05;
            sceneCtx.beginPath();
            sceneCtx.moveTo(g.x - glintLen, g.y);
            sceneCtx.lineTo(g.x + glintLen, g.y);
            sceneCtx.moveTo(g.x, g.y - glintLen);
            sceneCtx.lineTo(g.x, g.y + glintLen);
            sceneCtx.stroke();
          }
        }

        sceneCtx.restore();
      }
      sceneCtx.globalAlpha = 1;
    }

    // 3. Glowing Particle Butterflies (fade in after tree forms, stay fluttering)
    if (elapsedSec > 1.8) {
      const bfFadeIn = Math.min(1, (elapsedSec - 1.8) / 1.1);
      const bfSizeFactor = isMobile ? Math.max(0.62, Math.min(0.85, width / 460)) : 1;

      for (let i = 0; i < butterflies.length; i++) {
        const bf = butterflies[i];
        const t = now * bf.speed + bf.phase;

        // Smooth figure-8 / curved orbit around the tree (kept inside viewport on portrait phones)
        let bx, by;
        if (isPortrait) {
          const offsetX = (bf.baseX - 0.5) * 1.45 + Math.sin(t) * bf.orbitRx * 0.85;
          const offsetY = (bf.baseY - 0.5) * 1.35 + Math.sin(t * 1.7 + 0.8) * bf.orbitRy * 0.7;
          bx = centerX + offsetX * Math.min(width * 0.86, scale * 1.45);
          by = centerY + offsetY * scale * 1.5;
        } else {
          bx = (bf.baseX + Math.sin(t) * bf.orbitRx * 0.55) * width;
          by = (bf.baseY + Math.sin(t * 1.7 + 0.8) * bf.orbitRy * 0.55) * height;
        }

        const depthScale = (0.82 + 0.24 * Math.cos(t)) * bfSizeFactor;
        const flap = Math.cos(now * bf.flapSpeed + bf.phase * 2); // -1..1
        const wingFold = 0.25 + 0.75 * Math.abs(flap);

        // Slight heading tilt based on horizontal velocity
        const vx = Math.cos(t);
        const rot = bf.tilt + vx * 0.22;

        sceneCtx.save();
        sceneCtx.translate(bx, by);
        sceneCtx.rotate(rot);
        sceneCtx.globalAlpha = bfFadeIn * (appMode === 'greeting' ? 0.65 : 0.95);

        // Subtle wing glow
        const glowR = bf.scale * depthScale * 1.15;
        const bfGrad = sceneCtx.createRadialGradient(0, 0, 1, 0, 0, glowR);
        bfGrad.addColorStop(0, bf.glow.replace('0.7', '0.22').replace('0.68', '0.2'));
        bfGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        sceneCtx.fillStyle = bfGrad;
        sceneCtx.beginPath();
        sceneCtx.arc(0, 0, glowR, 0, Math.PI * 2);
        sceneCtx.fill();

        // Draw luminous particle dots for both left & right wings
        sceneCtx.fillStyle = bf.color;
        const s = bf.scale * depthScale;

        for (let d = 0; d < wingTemplate.length; d++) {
          const dot = wingTemplate[d];
          const dotR = dot.r * depthScale;

          if (dot.isBody) {
            sceneCtx.beginPath();
            sceneCtx.arc(0, dot.y * s, dotR, 0, Math.PI * 2);
            sceneCtx.fill();
          } else {
            const wx = dot.x * s * wingFold;
            const wy = dot.y * s;

            // Right wing
            sceneCtx.beginPath();
            sceneCtx.arc(wx, wy, dotR, 0, Math.PI * 2);
            sceneCtx.fill();

            // Left wing (mirrored)
            sceneCtx.beginPath();
            sceneCtx.arc(-wx, wy, dotR, 0, Math.PI * 2);
            sceneCtx.fill();
          }
        }

        sceneCtx.restore();
      }
      sceneCtx.globalAlpha = 1;
    }

    // Automatically mark mode as 'tree' once formation completes
    if (appMode === 'forming' && elapsedSec >= 2.2) {
      appMode = 'tree';
      sceneCanvas.classList.add('clickable');
    }
  }

  // =========================================================
  // 4. Main Animation Loop
  // =========================================================
  function animate(now) {
    updateAndDrawSnow(now);
    drawScene(now);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  // =========================================================
  // 5. Screen 1: Password Logic (Exact PIN: 3009)
  // =========================================================
  function updatePinDots(isError = false) {
    pinDots.forEach((dot, idx) => {
      dot.classList.toggle('filled', !isError && idx < enteredPin.length);
      dot.classList.toggle('error', isError);
    });
  }

  function handlePinInput(key) {
    if (appMode !== 'password' || pinLocked) return;

    if (key === 'clear') {
      if (enteredPin.length > 0) {
        enteredPin = enteredPin.slice(0, -1);
        updatePinDots();
      }
      return;
    }

    if (enteredPin.length >= 4) return;

    enteredPin += key;
    updatePinDots();

    if (enteredPin.length === 4) {
      pinLocked = true;
      if (enteredPin === CORRECT_PIN) {
        // Success: show all 4 green dots briefly, then transition to Tree scene
        setTimeout(() => {
          passwordScreen.classList.add('hiding');
          passwordScreen.classList.remove('active');
          startTreeScene();
        }, 360);
      } else {
        // Wrong PIN: red dots + shake + reset
        updatePinDots(true);
        passwordCard.classList.remove('shake');
        void passwordCard.offsetWidth;
        passwordCard.classList.add('shake');

        setTimeout(() => {
          enteredPin = '';
          updatePinDots(false);
          passwordCard.classList.remove('shake');
          pinLocked = false;
        }, 520);
      }
    }
  }

  keypadButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      handlePinInput(btn.dataset.key);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (appMode === 'password') {
      if (e.key >= '0' && e.key <= '9') {
        handlePinInput(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handlePinInput('clear');
      } else if (e.key === 'Escape') {
        enteredPin = '';
        updatePinDots();
      }
    } else if (appMode === 'greeting' && e.key === 'Escape' && closeGreetingBtn.classList.contains('visible')) {
      closeGreetingModal();
    }
  });

  // =========================================================
  // 6. Screen 2 -> Screen 3 Transitions
  // =========================================================
  function startTreeScene() {
    appMode = 'forming';
    treeActive = true;
    sceneStartTime = performance.now();
    treeGlow.classList.add('visible');

    // Show bottom prompt smoothly as particles begin gathering
    setTimeout(() => {
      if (appMode === 'forming' || appMode === 'tree') {
        treePrompt.classList.add('visible');
      }
    }, 350);
  }

  function isClickOnTree(clientX, clientY) {
    const { scale, centerX, centerY } = getTreeScreenMetrics();
    const dx = Math.abs(clientX - centerX);
    const dy = clientY - centerY;
    // Generous triangular/rectangular hit area covering the tree, star, and gifts
    return dx < scale * 0.95 && dy > -scale * 1.15 && dy < scale * 1.05;
  }

  sceneCanvas.addEventListener('click', (e) => {
    if (appMode !== 'tree' && appMode !== 'forming') return;
    // Allow clicking once the tree is mostly formed
    if (performance.now() - sceneStartTime < 1400) return;

    if (isClickOnTree(e.clientX, e.clientY)) {
      triggerTreeDisperseAndGreeting();
    }
  });

  function triggerTreeDisperseAndGreeting() {
    appMode = 'dispersing';
    disperseStartTime = performance.now();
    sceneCanvas.classList.remove('clickable');
    treePrompt.classList.remove('visible');

    setTimeout(() => {
      openGreetingModal();
    }, 920);
  }

  // =========================================================
  // 7. Screen 3: Greeting Modal with Typewriter Effect
  // =========================================================
  let typewriterTimer = null;

  function openGreetingModal() {
    appMode = 'greeting';
    document.body.classList.add('modal-open');

    typewriterTextEl.textContent = '';
    typewriterCursorEl.classList.remove('hidden');
    closeGreetingBtn.classList.remove('visible');
    greetingOverlay.classList.add('visible');

    if (typewriterTimer) {
      clearTimeout(typewriterTimer);
      typewriterTimer = null;
    }

    let charIdx = 0;
    const startDelay = 450;

    function typeNext() {
      if (appMode !== 'greeting') return;
      if (charIdx < GREETING_MESSAGE.length) {
        typewriterTextEl.textContent += GREETING_MESSAGE.charAt(charIdx);
        charIdx++;
        const delay = 115 + Math.random() * 45;
        typewriterTimer = setTimeout(typeNext, delay);
      } else {
        // Show "Đóng" button smoothly once typing finishes
        typewriterTimer = setTimeout(() => {
          closeGreetingBtn.classList.add('visible');
        }, 320);
      }
    }

    typewriterTimer = setTimeout(typeNext, startDelay);
  }

  function closeGreetingModal() {
    if (typewriterTimer) {
      clearTimeout(typewriterTimer);
      typewriterTimer = null;
    }

    greetingOverlay.classList.remove('visible');
    closeGreetingBtn.classList.remove('visible');
    document.body.classList.remove('modal-open');

    // Re-assemble the Christmas tree smoothly
    setTimeout(() => {
      startTreeScene();
    }, 320);
  }

  closeGreetingBtn.addEventListener('click', closeGreetingModal);

  // =========================================================
  // 8. Web Audio API: Cheerful "Jingle Bells" Music Box Synth
  // =========================================================
  let audioCtx = null;
  let isMusicPlaying = false;
  let musicSchedulerId = null;
  let noteIndex = 0;
  let nextNoteTime = 0;

  // Frequencies (Hz)
  const NOTE = {
    R: 0,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
    C3: 130.81, F3: 174.61, G3: 196.00, A3: 220.00,
  };

  // Jingle Bells chorus + verse melody [melodyFreq, bassFreq, beats]
  const JINGLE_BELLS = [
    // Jingle bells, jingle bells, jingle all the way
    [NOTE.E5, NOTE.C4, 1], [NOTE.E5, NOTE.R, 1], [NOTE.E5, NOTE.G3, 2],
    [NOTE.E5, NOTE.C4, 1], [NOTE.E5, NOTE.R, 1], [NOTE.E5, NOTE.G3, 2],
    [NOTE.E5, NOTE.C4, 1], [NOTE.G5, NOTE.R, 1], [NOTE.C5, NOTE.E4, 1.5], [NOTE.D5, NOTE.R, 0.5],
    [NOTE.E5, NOTE.C4, 3], [NOTE.R, NOTE.G3, 1],
    // Oh what fun it is to ride in a one-horse open sleigh
    [NOTE.F5, NOTE.F3, 1], [NOTE.F5, NOTE.R, 1], [NOTE.F5, NOTE.A3, 1.5], [NOTE.F5, NOTE.R, 0.5],
    [NOTE.F5, NOTE.C4, 1], [NOTE.E5, NOTE.R, 1], [NOTE.E5, NOTE.G3, 1], [NOTE.E5, NOTE.R, 0.5], [NOTE.E5, NOTE.R, 0.5],
    [NOTE.E5, NOTE.G3, 1], [NOTE.D5, NOTE.R, 1], [NOTE.D5, NOTE.B4, 1], [NOTE.E5, NOTE.R, 1],
    [NOTE.D5, NOTE.G3, 2], [NOTE.G5, NOTE.B4, 2],
    // Jingle bells, jingle bells, jingle all the way
    [NOTE.E5, NOTE.C4, 1], [NOTE.E5, NOTE.R, 1], [NOTE.E5, NOTE.G3, 2],
    [NOTE.E5, NOTE.C4, 1], [NOTE.E5, NOTE.R, 1], [NOTE.E5, NOTE.G3, 2],
    [NOTE.E5, NOTE.C4, 1], [NOTE.G5, NOTE.R, 1], [NOTE.C5, NOTE.E4, 1.5], [NOTE.D5, NOTE.R, 0.5],
    [NOTE.E5, NOTE.C4, 3], [NOTE.R, NOTE.G3, 1],
    // Oh what fun it is to ride in a one-horse open sleigh!
    [NOTE.F5, NOTE.F3, 1], [NOTE.F5, NOTE.R, 1], [NOTE.F5, NOTE.A3, 1.5], [NOTE.F5, NOTE.R, 0.5],
    [NOTE.F5, NOTE.C4, 1], [NOTE.E5, NOTE.R, 1], [NOTE.E5, NOTE.G3, 1], [NOTE.E5, NOTE.R, 0.5], [NOTE.E5, NOTE.R, 0.5],
    [NOTE.G5, NOTE.G3, 1], [NOTE.G5, NOTE.R, 1], [NOTE.F5, NOTE.B4, 1], [NOTE.D5, NOTE.R, 1],
    [NOTE.C5, NOTE.C4, 3.5], [NOTE.R, NOTE.R, 0.5],
  ];

  const BEAT_DURATION = 0.255; // upbeat cheerful tempo (~235 eighth-beats / ~118 BPM)

  function playBellNote(freq, startTime, duration, volume = 0.14, isBass = false) {
    if (!freq || !audioCtx) return;

    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = isBass ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    // Subtle bell harmonic overtone
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * (isBass ? 2 : 3), startTime);

    const overtoneGain = audioCtx.createGain();
    overtoneGain.gain.setValueAtTime(isBass ? 0.08 : 0.12, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(duration, 0.35));

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration * 1.15);

    osc.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration * 1.2 + 0.05);
    osc2.stop(startTime + duration * 1.2 + 0.05);
  }

  function scheduleMusic() {
    if (!isMusicPlaying || !audioCtx) return;
    while (nextNoteTime < audioCtx.currentTime + 0.25) {
      const [melodyFreq, bassFreq, beats] = JINGLE_BELLS[noteIndex];
      const dur = beats * BEAT_DURATION;

      if (melodyFreq) {
        playBellNote(melodyFreq, nextNoteTime, dur, 0.13, false);
      }
      if (bassFreq) {
        playBellNote(bassFreq, nextNoteTime, dur * 1.3, 0.075, true);
      }

      nextNoteTime += dur;
      noteIndex = (noteIndex + 1) % JINGLE_BELLS.length;
    }
  }

  function startMusic() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    isMusicPlaying = true;
    noteIndex = 0;
    nextNoteTime = audioCtx.currentTime + 0.05;
    scheduleMusic();
    musicSchedulerId = setInterval(scheduleMusic, 80);

    musicBtn.classList.add('playing');
    musicBtn.setAttribute('aria-pressed', 'true');
    musicBtnLabel.textContent = 'Pause Music';
  }

  function stopMusic() {
    isMusicPlaying = false;
    if (musicSchedulerId) {
      clearInterval(musicSchedulerId);
      musicSchedulerId = null;
    }
    musicBtn.classList.remove('playing');
    musicBtn.setAttribute('aria-pressed', 'false');
    musicBtnLabel.textContent = 'Play Music';
  }

  musicBtn.addEventListener('click', () => {
    if (isMusicPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  });
})();
