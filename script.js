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

  // Ambient twinkling sky stars & soft bokeh motes (matching f_05.5.png & f_06.8.png)
  for (let i = 0; i < 150; i++) {
    const isBokeh = i < 16;
    bgStars.push({
      x: Math.random(),
      y: Math.random() * 0.84,
      r: isBokeh ? 2.2 + Math.random() * 2.4 : 0.65 + Math.random() * 1.35,
      phase: Math.random() * Math.PI * 2,
      speed: 0.0014 + Math.random() * 0.0028,
      isBokeh,
      color: isBokeh
        ? (Math.random() < 0.55 ? 'gold' : 'white')
        : (Math.random() < 0.16 ? '#fef08a' : '#e2e8f0'),
    });
  }

  // Pre-rendered soft radial glow sprites for fast 60fps particle bloom
  const glowSpriteColors = {
    gold: ['rgba(255, 253, 230, 1)', 'rgba(253, 224, 71, 0.52)', 'rgba(250, 204, 21, 0)'],
    white: ['rgba(255, 255, 255, 1)', 'rgba(219, 254, 240, 0.48)', 'rgba(255, 255, 255, 0)'],
    pink: ['rgba(255, 241, 242, 1)', 'rgba(251, 113, 133, 0.55)', 'rgba(244, 63, 94, 0)'],
    cyan: ['rgba(236, 254, 255, 1)', 'rgba(56, 189, 248, 0.55)', 'rgba(14, 165, 233, 0)'],
    green: ['rgba(213, 255, 240, 0.95)', 'rgba(95, 163, 135, 0.42)', 'rgba(25, 91, 65, 0)'],
    blue: ['rgba(239, 246, 255, 1)', 'rgba(96, 165, 250, 0.52)', 'rgba(59, 130, 246, 0)'],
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

    // Exact foliage palette sampled directly from f_06.8.png:
    // Shadow pine -> frosty jade -> seafoam mint -> snow highlight
    const shadowGreens = ['#0c3524', '#134933', '#195b41', '#246b4f'];
    const midGreens = ['#195b41', '#2b7356', '#3a7e62', '#4d9477', '#5fa387', '#78be9f'];
    const frostHighlights = ['#8dd2b5', '#aee6ce', '#d5fff0', '#ffffff'];

    // A) Inner volumetric pine cone fill (prevents hollow gaps while keeping crisp granular texture)
    for (let i = 0; i < 1050; i++) {
      const t = Math.pow(Math.random(), 0.72); // 0 near top, 1 near bottom
      const y = -0.82 + t * 1.72;
      const maxR = 0.03 + Math.pow(t, 0.96) * 0.66;
      const r = maxR * (0.2 + 0.8 * Math.sqrt(Math.random()));
      const angle = Math.random() * Math.PI * 2;
      const color = shadowGreens[Math.floor(Math.random() * shadowGreens.length)];

      addTreeParticle(
        Math.cos(angle) * r,
        y + (Math.random() - 0.5) * 0.03,
        Math.sin(angle) * r,
        color,
        1.15 + Math.random() * 1.35,
        'core'
      );
    }

    // B) Pointed top pine spire right under the star (ty: -0.85 to -0.66)
    for (let i = 0; i < 180; i++) {
      const u = Math.pow(Math.random(), 0.75);
      const ty = -0.85 + u * 0.19;
      const maxR = 0.014 + u * 0.155;
      const lobe = 0.82 + 0.18 * Math.cos(6 * Math.random() * Math.PI * 2);
      const r = maxR * lobe * (0.45 + 0.55 * Math.pow(Math.random(), 0.4));
      const angle = Math.random() * Math.PI * 2;
      const isTip = u > 0.72 && Math.random() < 0.35;
      const color = isTip
        ? frostHighlights[Math.floor(Math.random() * frostHighlights.length)]
        : midGreens[Math.floor(Math.random() * midGreens.length)];

      addTreeParticle(
        Math.cos(angle) * r,
        ty,
        Math.sin(angle) * r,
        color,
        0.95 + Math.random() * 1.2,
        'foliage',
        isTip && Math.random() < 0.2 ? 'white' : null
      );
    }

    // C) 8 Overlapping Stepped Sawtooth Conical Pine Tiers (matches exact silhouette & diagonal frost bands)
    const numTiers = 8;
    const ornamentAnchors = [];

    for (let tier = 0; tier < numTiers; tier++) {
      const tierFrac0 = tier / numTiers;
      const tierFrac1 = (tier + 1) / numTiers;

      // Slight vertical overlap between consecutive tiers
      const yTop = -0.71 + tierFrac0 * 1.56;
      const yBot = -0.71 + tierFrac1 * 1.63 + 0.035;

      // Stepped sawtooth cone: tucks inward at top of tier, flares wide at bottom lip of tier
      const rOuterTop = (0.11 + Math.pow(tierFrac0, 0.94) * 0.78) * 0.66;
      const rOuterBot = 0.21 + Math.pow(tierFrac1, 0.95) * 0.75;

      const numLobes = 7 + tier * 2;
      const phaseOffset = tier * 0.87;
      const tierParticles = Math.round(240 + tier * 75);

      for (let i = 0; i < tierParticles; i++) {
        // Concentrate slightly more particles toward the flared lower ridge of each tier
        const localT = Math.pow(Math.random(), 0.74);
        const theta = Math.random() * Math.PI * 2;

        // Pointed radial pine-branch lobes around the tier circumference
        const waveRaw = 0.5 + 0.5 * Math.cos(numLobes * theta + phaseOffset);
        const branchLobe = 0.78 + 0.22 * Math.pow(waveRaw, 1.35);

        const shellR = (rOuterTop + (rOuterBot - rOuterTop) * localT) * branchLobe;
        // Shell thickness (dense near outer surface, feathering inward)
        const depthInShell = 0.62 + 0.38 * Math.pow(Math.random(), 0.35);
        const r = shellR * depthInShell;

        // Branch lobe tips droop slightly downward
        const sag = localT * Math.pow(waveRaw, 1.4) * (0.025 + tierFrac1 * 0.032);
        const ty = yTop + (yBot - yTop) * localT + sag + (Math.random() - 0.5) * 0.022;
        const tx = Math.cos(theta) * r;
        const tz = Math.sin(theta) * r;

        let color;
        let glow = null;
        let size = 1.05 + Math.random() * 1.45;

        const onOuterRidge = depthInShell > 0.88 && (localT > 0.68 || waveRaw > 0.76);
        if (onOuterRidge && Math.random() < 0.48) {
          // Crisp frosty snow/mint bands along the diagonal branch ridges & tips
          color = frostHighlights[Math.floor(Math.random() * frostHighlights.length)];
          size = 1.0 + Math.random() * 1.4;
          if (color === '#ffffff' && Math.random() < 0.16) glow = 'white';
        } else if (localT < 0.26) {
          // Recessed shadow under the tier above
          color = shadowGreens[Math.floor(Math.random() * shadowGreens.length)];
        } else {
          color = midGreens[Math.floor(Math.random() * midGreens.length)];
        }

        addTreeParticle(tx, ty, tz, color, size, 'foliage', glow);

        // Record candidate positions on outer branch faces/tips for ornament clusters
        if (depthInShell > 0.92 && localT > 0.32 && Math.random() < 0.045) {
          ornamentAnchors.push({ x: tx, y: ty, z: tz, tier });
        }
      }
    }

    // D) Multi-Particle Glowing Ornament Clusters (NO spiral ribbon — matches zoom_tree_06.8.png 100%)
    const clusterPalettes = [
      { colors: ['#fffbeb', '#fef08a', '#fde047'], glow: 'gold' },   // Pastel yellow-gold
      { colors: ['#ffe4e6', '#fda4af', '#fb7185'], glow: 'pink' },   // Coral rose-pink
      { colors: ['#e0f2fe', '#7dd3fc', '#38bdf8'], glow: 'cyan' },   // Ice sky-cyan
      { colors: ['#ffffff', '#f0fdf4', '#d5fff0'], glow: 'white' },  // Pure snow-white light
    ];

    // Pick ~66 well-spaced ornament anchor points across the tree
    const chosenAnchors = [];
    const minDistSq = 0.019;
    for (let i = 0; i < ornamentAnchors.length && chosenAnchors.length < 68; i++) {
      const idx = Math.floor(Math.random() * ornamentAnchors.length);
      const cand = ornamentAnchors[idx];
      let tooClose = false;
      for (let j = 0; j < chosenAnchors.length; j++) {
        const dx = cand.x - chosenAnchors[j].x;
        const dy = cand.y - chosenAnchors[j].y;
        const dz = cand.z - chosenAnchors[j].z;
        if (dx * dx + dy * dy + dz * dz < minDistSq) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) chosenAnchors.push(cand);
    }

    chosenAnchors.forEach((anc, cIdx) => {
      const pal = clusterPalettes[cIdx % clusterPalettes.length];
      const dotsInCluster = 7;
      for (let k = 0; k < dotsInCluster; k++) {
        const spread = k === 0 ? 0 : 0.018;
        const ox = (Math.random() - 0.5) * spread;
        const oy = (Math.random() - 0.5) * spread;
        const oz = (Math.random() - 0.5) * spread;
        const col = k === 0 ? pal.colors[0] : pal.colors[1 + (k % 2)];
        addTreeParticle(
          anc.x + ox,
          anc.y + oy,
          anc.z + oz,
          col,
          k === 0 ? 2.25 : 1.45 + Math.random() * 0.85,
          'ornament',
          k < 2 ? pal.glow : null
        );
      }
    });

    // E) Extruded 3D 5-Pointed Solid Particle Star at Top (rotates in 3D just like f_05.5 -> f_06.8 -> f_08.2)
    const starCenterY = -0.945;
    const starOuter = 0.112;
    const starInner = 0.048;
    const starHalfDepth = 0.034;
    const starVerts = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? starOuter : starInner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      starVerts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
    }

    // Sample uniformly across the 10 triangles forming the 5-pointed star, extruded in Z
    for (let i = 0; i < 360; i++) {
      const seg = i % 10;
      const v1 = starVerts[seg];
      const v2 = starVerts[(seg + 1) % 10];

      // Uniform point in triangle (0,0) - v1 - v2
      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const sx = u * v1.x + v * v2.x;
      const sy = starCenterY + u * v1.y + v * v2.y;

      // Extruded slab thickness (concentrated on front/back faces and outer bevel edges)
      let sz;
      if (i % 3 === 0) {
        sz = (Math.random() < 0.5 ? -1 : 1) * starHalfDepth * (0.75 + 0.25 * Math.random());
      } else {
        sz = (Math.random() - 0.5) * 2 * starHalfDepth;
      }

      const distFromCenter = Math.hypot(sx, sy - starCenterY) / starOuter;
      const color = distFromCenter < 0.45 ? '#ffffff' : (Math.random() < 0.6 ? '#fff9c4' : '#fde047');
      addTreeParticle(
        sx,
        sy,
        sz,
        color,
        1.55 + Math.random() * 1.35,
        'star',
        i % 5 === 0 ? 'gold' : null
      );
    }

    // F) Wireframe-Edge & Ribbon 3D Particle Gift Boxes at Base (matches zoom_gifts_06.8.png 100%)
    const gifts = [
      // Front & side boxes matching zoom_gifts_06.8.png
      { cx: -0.34, cy: 0.89, cz: 0.28, w: 0.19, h: 0.14, d: 0.18, yaw: 0.22, edge: '#facc15', face: '#713f12', ribbon: '#fda4af', bow: '#fff1f2', glow: 'gold' },
      { cx: -0.15, cy: 0.885, cz: 0.35, w: 0.19, h: 0.15, d: 0.18, yaw: -0.15, edge: '#60a5fa', face: '#1e3a8a', ribbon: '#a5f3fc', bow: '#e0f2fe', glow: 'blue' },
      { cx: 0.04, cy: 0.875, cz: 0.37, w: 0.18, h: 0.17, d: 0.18, yaw: 0.08, edge: '#4ade80', face: '#881337', ribbon: '#fda4af', bow: '#ffffff', glow: 'pink' },
      { cx: 0.23, cy: 0.87, cz: 0.32, w: 0.20, h: 0.18, d: 0.19, yaw: -0.2, edge: '#fb7185', face: '#4c0519', ribbon: '#fde047', bow: '#fef9c3', glow: 'gold' },
      { cx: 0.41, cy: 0.905, cz: 0.21, w: 0.17, h: 0.11, d: 0.16, yaw: 0.32, edge: '#7dd3fc', face: '#0c4a6e', ribbon: '#ffffff', bow: '#ffffff', glow: 'cyan' },
      // Rear boxes so 360-degree rotation always shows gifts around the base
      { cx: -0.22, cy: 0.885, cz: -0.33, w: 0.19, h: 0.15, d: 0.18, yaw: 0.28, edge: '#fb7185', face: '#4c0519', ribbon: '#fef08a', bow: '#ffffff', glow: 'pink' },
      { cx: 0.08, cy: 0.88, cz: -0.35, w: 0.20, h: 0.16, d: 0.18, yaw: -0.18, edge: '#facc15', face: '#713f12', ribbon: '#ffffff', bow: '#fef08a', glow: 'gold' },
      { cx: 0.32, cy: 0.89, cz: -0.25, w: 0.18, h: 0.14, d: 0.18, yaw: -0.3, edge: '#60a5fa', face: '#1e3a8a', ribbon: '#bae6fd', bow: '#ffffff', glow: 'cyan' },
    ];

    gifts.forEach((g) => {
      const cosY = Math.cos(g.yaw);
      const sinY = Math.sin(g.yaw);
      const hw = g.w * 0.5;
      const hh = g.h * 0.5;
      const hd = g.d * 0.5;

      const pushLocal = (lx, ly, lz, col, sz, gl = null) => {
        const rx = lx * cosY - lz * sinY;
        const rz = lx * sinY + lz * cosY;
        addTreeParticle(g.cx + rx, g.cy + ly, g.cz + rz, col, sz, 'gift', gl);
      };

      // 1) 12 Crisp glowing cube edges (gives the distinctive particle-outline box look in zoom_gifts_06.8.png)
      const edgeSteps = 7;
      for (let s = 0; s <= edgeSteps; s++) {
        const u = -1 + (2 * s) / edgeSteps;
        // 4 top & 4 bottom horizontal edges
        pushLocal(u * hw, -hh, hd, g.edge, 1.55);
        pushLocal(u * hw, -hh, -hd, g.edge, 1.55);
        pushLocal(hw, -hh, u * hd, g.edge, 1.55);
        pushLocal(-hw, -hh, u * hd, g.edge, 1.55);

        pushLocal(u * hw, hh, hd, g.edge, 1.45);
        pushLocal(u * hw, hh, -hd, g.edge, 1.45);
        pushLocal(hw, hh, u * hd, g.edge, 1.45);
        pushLocal(-hw, hh, u * hd, g.edge, 1.45);

        // 4 vertical corner edges
        pushLocal(hw, u * hh, hd, g.edge, 1.55);
        pushLocal(-hw, u * hh, hd, g.edge, 1.55);
        pushLocal(hw, u * hh, -hd, g.edge, 1.55);
        pushLocal(-hw, u * hh, -hd, g.edge, 1.55);

        // Bright vertical & top cross-ribbons
        pushLocal(0, u * hh, hd, g.ribbon, 1.75, s % 4 === 0 ? g.glow : null);
        pushLocal(0, u * hh, -hd, g.ribbon, 1.75);
        pushLocal(hw, u * hh, 0, g.ribbon, 1.75);
        pushLocal(-hw, u * hh, 0, g.ribbon, 1.75);
        pushLocal(u * hw, -hh, 0, g.ribbon, 1.75);
        pushLocal(0, -hh, u * hd, g.ribbon, 1.75);
      }

      // 2) Semi-translucent sparse interior face dots
      for (let i = 0; i < 28; i++) {
        const face = i % 5;
        let lx = (Math.random() - 0.5) * g.w;
        let ly = (Math.random() - 0.5) * g.h;
        let lz = (Math.random() - 0.5) * g.d;
        if (face === 0) ly = -hh;
        else if (face === 1) lz = hd;
        else if (face === 2) lz = -hd;
        else if (face === 3) lx = -hw;
        else lx = hw;
        pushLocal(lx, ly, lz, g.face, 1.25);
      }

      // 3) Bright 3D bow knot & loops rising on top of lid
      for (let b = 0; b < 24; b++) {
        const ang = (b / 24) * Math.PI * 2;
        const petal = Math.abs(Math.sin(ang * 2));
        const loopR = g.w * 0.24 * petal;
        const lx = Math.cos(ang) * loopR;
        const lz = Math.sin(ang) * loopR;
        const ly = -hh - 0.01 - petal * 0.042;
        pushLocal(lx, ly, lz, g.bow, 1.75, b % 6 === 0 ? 'white' : null);
      }
    });
  }

  function addTreeParticle(tx, ty, tz, color, size, kind, glow = null) {
    // Wide 3D initial sky scatter (including near camera for soft bokeh dots as in f_03.5.png)
    const spreadAngle = Math.random() * Math.PI * 2;
    const spreadDist = 0.6 + Math.random() * 2.8;
    const sx = Math.cos(spreadAngle) * spreadDist;
    const sy = (Math.random() - 0.5) * 2.4;
    const sz = Math.sin(spreadAngle) * spreadDist;

    // Gentle conical stardust cloud expansion when clicked (matches f_10.8.png 100%)
    const outAngle = Math.atan2(tz, tx) + (Math.random() - 0.5) * 0.9;
    const outDist = 0.35 + Math.random() * 1.15;

    treeParticles.push({
      tx,
      ty,
      tz,
      sx,
      sy,
      sz,
      bx: tx + Math.cos(outAngle) * outDist,
      by: ty + (Math.random() - 0.48) * 0.85,
      bz: tz + Math.sin(outAngle) * outDist,
      x: sx,
      y: sy,
      z: sz,
      color,
      size,
      kind,
      glow,
      delay: Math.random() * 0.42,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.0028 + Math.random() * 0.0058,
    });
  }

  // =========================================================
  // 3. Exact 6 Dotted 4-Lobe Speckled Butterflies (matches zoom_tree_06.8.png)
  // =========================================================
  function createButterflyWingDots() {
    // Right-side wing template (mirrored for left wing):
    // Smooth rounded upper forewing + rounded lower hindwing + speckled interior + center body
    const dots = [];

    // Helper: rotated ellipse lobe anchored at (0,0)
    function sampleWingLobe(len, halfW, tiltAngle, borderCount, innerCount) {
      const cosA = Math.cos(tiltAngle);
      const sinA = Math.sin(tiltAngle);

      // Crisp bright outer perimeter dots
      for (let i = 0; i < borderCount; i++) {
        const a = (i / borderCount) * Math.PI * 2;
        // Shift ellipse so one end meets thorax (0,0) and outer end is slightly fuller/rounder
        const u = 0.5 + 0.5 * Math.cos(a); // 0 at base, 1 at outer tip
        const flare = 0.68 + 0.45 * u;
        const ex = u * len;
        const ey = Math.sin(a) * halfW * flare;

        const wx = ex * cosA - ey * sinA;
        const wy = ex * sinA + ey * cosA;
        if (wx >= 0.01) {
          dots.push({ x: wx, y: wy, r: 1.32, alpha: 0.98 });
        }
      }

      // Deterministic pseudo-random speckled interior dust dots (seen inside wings in zoom_tree_06.8.png)
      for (let i = 0; i < innerCount; i++) {
        const seed1 = Math.sin(i * 12.9898 + tiltAngle * 78.233) * 43758.5453;
        const seed2 = Math.sin(i * 93.9898 + tiltAngle * 19.133) * 24634.6345;
        const r1 = seed1 - Math.floor(seed1);
        const r2 = seed2 - Math.floor(seed2);

        const rad = 0.18 + 0.72 * Math.sqrt(r1);
        const a = r2 * Math.PI * 2;
        const u = 0.5 + 0.5 * rad * Math.cos(a);
        const flare = 0.68 + 0.45 * u;
        const ex = u * len;
        const ey = rad * Math.sin(a) * halfW * flare;

        const wx = ex * cosA - ey * sinA;
        const wy = ex * sinA + ey * cosA;
        if (wx >= 0.02) {
          dots.push({ x: wx, y: wy, r: 0.85 + (i % 3) * 0.18, alpha: 0.58 });
        }
      }
    }

    // Upper forewing (tall rounded lobe angled up-outward like bunny/butterfly ear in zoom_tree_06.8.png)
    sampleWingLobe(1.05, 0.34, -0.68, 34, 24);

    // Lower hindwing (smaller rounded oval lobe hanging below forewing)
    sampleWingLobe(0.68, 0.25, 0.74, 24, 14);

    // Center dotted thorax/body
    for (let b = -4; b <= 4; b++) {
      dots.push({ x: 0, y: b * 0.085, r: 1.25, alpha: 0.95, isBody: true });
    }

    return dots;
  }

  const wingTemplate = createButterflyWingDots();

  function initButterflies() {
    butterflies.length = 0;
    // Exact 6 butterflies & colors matching f_06.8.png & f_08.2.png
    const configs = [
      {
        color: '#c4b5fd', // Lavender-purple (upper left)
        glow: 'rgba(196, 181, 253, 0.55)',
        scale: 30,
        orbitRx: 0.24,
        orbitRy: 0.13,
        baseX: 0.35,
        baseY: 0.46,
        speed: 0.0005,
        phase: 0.4,
        flapSpeed: 0.0082,
        tilt: -0.14,
      },
      {
        color: '#7dd3fc', // Sky-blue (lower far left)
        glow: 'rgba(125, 211, 252, 0.55)',
        scale: 25,
        orbitRx: 0.22,
        orbitRy: 0.13,
        baseX: 0.29,
        baseY: 0.66,
        speed: 0.00056,
        phase: 3.6,
        flapSpeed: 0.0092,
        tilt: 0.22,
      },
      {
        color: '#67e8f9', // Bright mint-cyan (upper right)
        glow: 'rgba(103, 232, 249, 0.55)',
        scale: 30,
        orbitRx: 0.23,
        orbitRy: 0.13,
        baseX: 0.64,
        baseY: 0.36,
        speed: 0.00048,
        phase: 1.5,
        flapSpeed: 0.008,
        tilt: -0.12,
      },
      {
        color: '#fde047', // Large warm golden-yellow (far right)
        glow: 'rgba(253, 224, 71, 0.55)',
        scale: 40,
        orbitRx: 0.25,
        orbitRy: 0.14,
        baseX: 0.69,
        baseY: 0.50,
        speed: 0.00044,
        phase: 2.3,
        flapSpeed: 0.0074,
        tilt: 0.18,
      },
      {
        color: '#fdba74', // Medium peach-amber (mid right)
        glow: 'rgba(253, 186, 116, 0.52)',
        scale: 24,
        orbitRx: 0.21,
        orbitRy: 0.12,
        baseX: 0.61,
        baseY: 0.54,
        speed: 0.00058,
        phase: 4.5,
        flapSpeed: 0.0088,
        tilt: -0.08,
      },
      {
        color: '#f0abfc', // Orchid-pink (lower right)
        glow: 'rgba(240, 171, 252, 0.55)',
        scale: 22,
        orbitRx: 0.22,
        orbitRy: 0.12,
        baseX: 0.59,
        baseY: 0.62,
        speed: 0.00062,
        phase: 5.4,
        flapSpeed: 0.0095,
        tilt: -0.06,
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

  // Pre-allocated projection pool to eliminate per-frame GC pauses
  const projectedPool = treeParticles.map(() => ({
    x: 0,
    y: 0,
    z: 0,
    r: 0,
    alpha: 0,
    color: '#ffffff',
    glow: null,
  }));
  const activeProjected = [];
  const glowQueue = [];

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function getTreeScreenMetrics() {
    const isPortrait = height > width;
    const isMobile = width <= 600;

    // Snow SVG path crest is around y_svg = 22/160 = 13.75% from top of #snow-ground
    const snowBoxH = isMobile
      ? Math.max(110, Math.min(145, height * 0.16))
      : Math.max(88, Math.min(165, height * 0.182));
    const snowCrestY = height - snowBoxH * 0.855;

    const midPerspective = 3.2 / 4.5; // 0.7111

    let scale;
    if (isPortrait) {
      // Keep exact 1:1 triangular aspect ratio while fitting ~82% of phone width
      const maxScaleByWidth = (width * 0.84) / (1.92 * midPerspective);
      const maxScaleByHeight = (snowCrestY - Math.max(48, height * 0.12)) / (2.02 * midPerspective);
      scale = Math.min(maxScaleByWidth, maxScaleByHeight);
    } else {
      // Exact desktop video proportion: star top at ~0.223 vh, base at snowCrestY (~0.844 vh)
      scale = Math.min(width * 0.45, height * 0.436);
    }

    const centerX = width * 0.5;
    // Anchor gift & lowest branch base (ty = +0.96) right at the white snow crest!
    const centerY = snowCrestY - 0.96 * scale * midPerspective;
    const particleScale = isMobile ? 0.84 : 1;

    return { scale, centerX, centerY, isPortrait, isMobile, particleScale };
  }

  function drawScene(now) {
    sceneCtx.clearRect(0, 0, width, height);

    if (!treeActive) return;

    const elapsedSec = (now - sceneStartTime) / 1000;
    const { scale, centerX, centerY, isPortrait, isMobile, particleScale } = getTreeScreenMetrics();

    // 1. Subtle starry dust & soft bokeh orbs in the night sky
    const starGlobalAlpha = Math.min(1, elapsedSec / 1.1);
    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      const twinkle = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(now * s.speed + s.phase));
      if (s.isBokeh) {
        const bSize = s.r * 5.2;
        sceneCtx.globalAlpha = starGlobalAlpha * twinkle * 0.55;
        sceneCtx.drawImage(glowSprites[s.color], s.x * width - bSize * 0.5, s.y * height - bSize * 0.5, bSize, bSize);
      } else {
        sceneCtx.globalAlpha = starGlobalAlpha * twinkle * 0.72;
        sceneCtx.fillStyle = s.color;
        sceneCtx.beginPath();
        sceneCtx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        sceneCtx.fill();
      }
    }
    sceneCtx.globalAlpha = 1;

    // 2. Tree Particle Update & 3D Projection
    treeRotation += 0.0054;
    const cosR = Math.cos(treeRotation);
    const sinR = Math.sin(treeRotation);

    let disperseT = 0;
    if (appMode === 'dispersing' || appMode === 'greeting') {
      disperseT = Math.min(1, (now - disperseStartTime) / 1050);
    }

    const fov = 3.2;
    const drawTree = appMode === 'forming' || appMode === 'tree' || (appMode === 'dispersing' && disperseT < 1);

    if (drawTree) {
      const midPerspective = fov / (fov + 1.3);

      // Tight soft warm glow directly behind the 3D topper star (no artificial cross-lines)
      if (elapsedSec > 1.2 && appMode !== 'dispersing') {
        const starAlpha = Math.min(1, (elapsedSec - 1.2) / 0.7);
        const sy = centerY + -0.945 * scale * midPerspective;
        const starHaloR = scale * 0.135;

        sceneCtx.save();
        sceneCtx.globalCompositeOperation = 'lighter';
        const starGrad = sceneCtx.createRadialGradient(centerX, sy, 1, centerX, sy, starHaloR);
        starGrad.addColorStop(0, `rgba(255, 254, 230, ${0.65 * starAlpha})`);
        starGrad.addColorStop(0.45, `rgba(253, 224, 71, ${0.22 * starAlpha})`);
        starGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        sceneCtx.fillStyle = starGrad;
        sceneCtx.beginPath();
        sceneCtx.arc(centerX, sy, starHaloR, 0, Math.PI * 2);
        sceneCtx.fill();
        sceneCtx.restore();
      }

      // Project all particles & sort back-to-front by Z for true 3D volume (zero allocations)
      activeProjected.length = 0;
      glowQueue.length = 0;

      for (let i = 0; i < treeParticles.length; i++) {
        const p = treeParticles[i];
        let lx, ly, lz;
        let alpha = 1;

        if (appMode === 'forming' || appMode === 'tree') {
          const formProgress = Math.max(0, Math.min(1, (elapsedSec - p.delay) / 1.8));
          const ease = easeOutCubic(formProgress);
          const swirlAngle = (1 - ease) * 1.65;
          const swirlCos = Math.cos(swirlAngle);
          const swirlSin = Math.sin(swirlAngle);

          const rx0 = p.sx * swirlCos - p.sz * swirlSin;
          const rz0 = p.sx * swirlSin + p.sz * swirlCos;

          lx = rx0 + (p.tx - rx0) * ease;
          ly = p.sy + (p.ty - p.sy) * ease;
          lz = rz0 + (p.tz - rz0) * ease;
          alpha = Math.min(1, elapsedSec * 1.15);
        } else {
          // Dissolve outward into conical stardust cloud (matching f_10.8.png)
          const easeD = easeOutCubic(disperseT);
          lx = p.tx + (p.bx - p.tx) * easeD;
          ly = p.ty + (p.by - p.ty) * easeD;
          lz = p.tz + (p.bz - p.tz) * easeD;
          alpha = Math.max(0, 1 - Math.pow(disperseT, 1.35));
        }

        if (alpha <= 0.01) continue;

        const rx = lx * cosR - lz * sinR;
        const rz = lx * sinR + lz * cosR;

        const denom = Math.max(0.45, fov + rz + 1.3);
        const perspective = fov / denom;
        const screenX = centerX + rx * scale * perspective;
        const screenY = centerY + ly * scale * perspective;
        const radius = Math.max(0.48, p.size * perspective * particleScale);

        const depthFactor = p.kind === 'star'
          ? 1.0
          : Math.max(0.42, Math.min(1.08, 0.8 - rz * 0.36));
        const twinkle = 0.7 + 0.3 * Math.sin(now * p.twinkleSpeed + p.twinklePhase);
        const finalAlpha = Math.min(1, alpha * twinkle * depthFactor);

        const slot = projectedPool[i];
        slot.x = screenX;
        slot.y = screenY;
        slot.z = rz;
        slot.r = radius;
        slot.alpha = finalAlpha;
        slot.color = p.color;
        slot.glow = p.glow;
        activeProjected.push(slot);
      }

      activeProjected.sort((a, b) => b.z - a.z);

      for (let i = 0; i < activeProjected.length; i++) {
        const pt = activeProjected[i];
        sceneCtx.globalAlpha = pt.alpha;
        sceneCtx.fillStyle = pt.color;
        sceneCtx.beginPath();
        sceneCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        sceneCtx.fill();

        if (pt.glow) {
          glowQueue.push(pt);
        }
      }

      // Soft additive glow halos around ornament clusters, star, and snow glints
      if (glowQueue.length > 0) {
        sceneCtx.save();
        sceneCtx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < glowQueue.length; i++) {
          const g = glowQueue[i];
          const sprite = glowSprites[g.glow];
          if (sprite) {
            const haloSize = g.r * 5.0;
            sceneCtx.globalAlpha = Math.min(1, g.alpha * 0.62);
            sceneCtx.drawImage(
              sprite,
              g.x - haloSize * 0.5,
              g.y - haloSize * 0.5,
              haloSize,
              haloSize
            );
          }
        }

        sceneCtx.restore();
      }
      sceneCtx.globalAlpha = 1;
    }

    // 3. Exact 6 Dotted 4-Lobe Glowing Butterflies (emerge small near tree at ~1.7s, expand & orbit outward)
    if (elapsedSec > 1.7) {
      const bfAge = elapsedSec - 1.7;
      const bfFadeIn = Math.min(1, bfAge / 0.9);
      const emergeEase = easeOutCubic(Math.min(1, bfAge / 1.5));
      const bfSizeFactor = (isMobile ? Math.max(0.62, Math.min(0.85, width / 460)) : 1) * (0.35 + 0.65 * emergeEase);

      for (let i = 0; i < butterflies.length; i++) {
        const bf = butterflies[i];
        const t = now * bf.speed + bf.phase;

        let targetX, targetY;
        if (isPortrait) {
          const offsetX = (bf.baseX - 0.5) * 1.45 + Math.sin(t) * bf.orbitRx * 0.82;
          const offsetY = (bf.baseY - 0.5) * 1.32 + Math.sin(t * 1.7 + 0.8) * bf.orbitRy * 0.68;
          targetX = centerX + offsetX * Math.min(width * 0.86, scale * 1.45);
          targetY = centerY + offsetY * scale * 1.48;
        } else {
          targetX = (bf.baseX + Math.sin(t) * bf.orbitRx * 0.46) * width;
          targetY = (bf.baseY + Math.sin(t * 1.7 + 0.8) * bf.orbitRy * 0.46) * height;
        }

        // Emerge smoothly outward from the tree center just like f_05.5 -> f_06.8
        const bx = centerX + (targetX - centerX) * (0.28 + 0.72 * emergeEase);
        const by = centerY + (targetY - centerY) * (0.28 + 0.72 * emergeEase);

        const depthScale = (0.84 + 0.22 * Math.cos(t)) * bfSizeFactor;
        const flap = Math.cos(now * bf.flapSpeed + bf.phase * 2);
        const wingFold = 0.28 + 0.72 * Math.abs(flap);

        const vx = Math.cos(t);
        const rot = bf.tilt + vx * 0.16;

        sceneCtx.save();
        sceneCtx.translate(bx, by);
        sceneCtx.rotate(rot);
        const baseAlpha = bfFadeIn * (appMode === 'greeting' ? 0.65 : 0.96);

        // Soft ambient glow behind wings
        const glowR = bf.scale * depthScale * 1.1;
        sceneCtx.globalAlpha = baseAlpha * 0.35;
        const bfGrad = sceneCtx.createRadialGradient(0, 0, 1, 0, 0, glowR);
        bfGrad.addColorStop(0, bf.glow);
        bfGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        sceneCtx.fillStyle = bfGrad;
        sceneCtx.beginPath();
        sceneCtx.arc(0, 0, glowR, 0, Math.PI * 2);
        sceneCtx.fill();

        // Crisp perimeter & speckled interior wing dots
        sceneCtx.fillStyle = bf.color;
        const s = bf.scale * depthScale;

        for (let d = 0; d < wingTemplate.length; d++) {
          const dot = wingTemplate[d];
          const dotR = dot.r * Math.max(0.68, depthScale * 0.92);
          sceneCtx.globalAlpha = baseAlpha * dot.alpha;

          if (dot.isBody) {
            sceneCtx.beginPath();
            sceneCtx.arc(0, dot.y * s, dotR, 0, Math.PI * 2);
            sceneCtx.fill();
          } else {
            const wx = dot.x * s * wingFold;
            const wy = dot.y * s;

            sceneCtx.beginPath();
            sceneCtx.arc(wx, wy, dotR, 0, Math.PI * 2);
            sceneCtx.fill();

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
