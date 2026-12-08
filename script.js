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
  let gl = null;
  let fallbackCtx = null;
  try {
    gl =
      sceneCanvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        depth: true,
        premultipliedAlpha: true,
      }) ||
      sceneCanvas.getContext('experimental-webgl', {
        alpha: true,
        antialias: true,
        depth: true,
        premultipliedAlpha: true,
      });
  } catch (_) {
    gl = null;
  }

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

    if (gl) {
      gl.viewport(0, 0, sceneCanvas.width, sceneCanvas.height);
    } else if (fallbackCtx) {
      fallbackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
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
  // 2. WebGL Sparkling 3D Particle Christmas Tree, Star & Gifts
  //    (Matched to reference video frames; butterflies removed)
  // =========================================================
  let sceneStartTime = 0;
  let disperseStartTime = 0;
  let treeRotation = 0;
  let treeActive = false;

  // Deterministic PRNG for consistent organic branch & ornament layout
  let rngSeed = 19093009;
  function rand() {
    rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0;
    return rngSeed / 4294967296;
  }

  function getTreeScreenMetrics() {
    const isPortrait = height > width;
    const isMobile = width <= 600;

    const snowBoxH = isMobile
      ? Math.max(110, Math.min(145, height * 0.16))
      : Math.max(88, Math.min(165, height * 0.182));
    const snowCrestY = height - snowBoxH * 0.855;

    const midPerspective = 3.2 / 4.5; // 0.7111

    let scale;
    if (isPortrait) {
      const maxScaleByWidth = (width * 0.84) / (1.88 * midPerspective);
      const maxScaleByHeight = (snowCrestY - Math.max(46, height * 0.11)) / (1.96 * midPerspective);
      scale = Math.min(maxScaleByWidth, maxScaleByHeight);
    } else {
      scale = Math.min(width * 0.45, height * 0.44);
    }

    const centerX = width * 0.5;
    // Anchor gift & lowest branch base (ty = +0.91) right on top of the white snow crest
    const centerY = snowCrestY - 0.91 * scale * midPerspective;

    return { scale, centerX, centerY, isPortrait, isMobile };
  }

  // Build 3D tree data into separate Shadow Occluder & Additive Luminous Sparkle buffers
  const shadowVerts = [];
  const lightVerts = [];
  const STRIDE_FLOATS = 16;
  // [0..2]  aTarget (tx, ty, tz)
  // [3..5]  aStart  (sx, sy, sz)
  // [6..8]  aBurst  (bx, by, bz)
  // [9..11] aColor  (r, g, b)
  // [12]    aSize
  // [13]    aAlpha
  // [14]    aPhase  (0..2pi, also encodes delay = fract(aPhase)*0.42)
  // [15]    aSparkle (twinkle speed & diamond glint intensity; negative => static 2D sky star)

  function pushParticle(isShadow, tx, ty, tz, col255, size, alpha, sparkleBoost = 0.0, isSkyStar = false) {
    const spreadAngle = rand() * Math.PI * 2;
    const spreadDist = 0.65 + rand() * 2.75;
    const sx = isSkyStar ? tx : Math.cos(spreadAngle) * spreadDist;
    const sy = isSkyStar ? ty : (rand() - 0.5) * 2.4;
    const sz = isSkyStar ? tz : Math.sin(spreadAngle) * spreadDist;

    const outAngle = Math.atan2(tz, tx) + (rand() - 0.5) * 0.95;
    const outDist = 0.38 + rand() * 1.18;
    const bx = isSkyStar ? tx : tx + Math.cos(outAngle) * outDist;
    const by = isSkyStar ? ty : ty + (rand() - 0.48) * 0.88;
    const bz = isSkyStar ? tz : tz + Math.sin(outAngle) * outDist;

    const phase = rand() * Math.PI * 2;
    const sp = isSkyStar ? -1.0 : sparkleBoost;

    const arr = isShadow ? shadowVerts : lightVerts;
    arr.push(
      tx, ty, tz,
      sx, sy, sz,
      bx, by, bz,
      col255[0] / 255, col255[1] / 255, col255[2] / 255,
      size,
      alpha,
      phase,
      sp
    );
  }

  function generateTreeGeometry() {
    shadowVerts.length = 0;
    lightVerts.length = 0;

    // Ambient starry dust & soft bokeh orbs in the night sky behind the tree
    for (let i = 0; i < 145; i++) {
      const isBokeh = i < 16;
      // Normalized screen coords stored in tx (0..1), ty (0..0.83)
      const sx = rand();
      const sy = rand() * 0.83;
      const col = isBokeh
        ? (rand() < 0.55 ? [255, 240, 150] : [220, 245, 255])
        : (rand() < 0.2 ? [255, 242, 165] : [226, 236, 248]);
      pushParticle(
        false,
        sx,
        sy,
        0.0,
        col,
        isBokeh ? 4.2 + rand() * 3.0 : 1.1 + rand() * 1.3,
        isBokeh ? 0.36 : 0.68,
        0.0,
        true
      );
    }

    // Gift boxes placed cleanly on top of the snow crest around the base skirt
    const gifts = [
      // Front 5 matching reference video
      [-0.35, 0.818, 0.37, 0.155, 0.130, 0.150, 0.22, [255, 212, 58], [218, 98, 32], [255, 138, 162], [255, 238, 244]],
      [-0.17, 0.810, 0.45, 0.150, 0.145, 0.150, -0.16, [118, 194, 255], [68, 108, 238], [198, 248, 255], [242, 253, 255]],
      [0.03, 0.796, 0.48, 0.145, 0.170, 0.150, 0.08, [112, 246, 178], [238, 56, 96], [255, 232, 128], [255, 236, 246]],
      [0.22, 0.794, 0.43, 0.165, 0.175, 0.160, -0.18, [255, 138, 152], [208, 50, 74], [255, 224, 92], [255, 250, 208]],
      [0.40, 0.836, 0.31, 0.145, 0.098, 0.145, 0.28, [168, 236, 255], [78, 174, 248], [255, 255, 255], [255, 255, 255]],
      // Rear 3 for full 360-degree rotation
      [-0.26, 0.810, -0.41, 0.155, 0.145, 0.150, 0.30, [255, 134, 152], [198, 52, 76], [255, 232, 112], [255, 250, 222]],
      [0.04, 0.804, -0.46, 0.165, 0.155, 0.150, -0.14, [255, 212, 58], [208, 92, 32], [255, 255, 255], [255, 246, 182]],
      [0.32, 0.814, -0.36, 0.150, 0.140, 0.150, -0.26, [118, 196, 255], [68, 112, 238], [212, 248, 255], [255, 255, 255]],
    ];

    function inGiftZone(x, y, z) {
      if (y < 0.65) return false;
      const pRad = Math.hypot(x, z);
      const pAng = Math.atan2(z, x);
      for (let i = 0; i < gifts.length; i++) {
        const [gx, gy, gz, gw, gh] = gifts[i];
        const dx = x - gx;
        const dy = y - gy;
        const dz = z - gz;
        if (dx * dx + dz * dz < (gw * 0.96) * (gw * 0.96) && Math.abs(dy) < gh * 0.96) {
          return true;
        }
        const gRad = Math.hypot(gx, gz);
        if (pRad > gRad - 0.08 && Math.abs(dy) < gh * 0.9) {
          let angDiff = Math.abs(pAng - Math.atan2(gz, gx));
          if (angDiff > Math.PI) angDiff = Math.PI * 2 - angDiff;
          if (angDiff < 0.32) return true;
        }
      }
      return false;
    }

    // 1. Top pine spire right under topper star (y: -0.83 to -0.63)
    for (let i = 0; i < 440; i++) {
      const u = Math.pow(rand(), 0.75);
      const y = -0.83 + u * 0.20;
      const ang = rand() * Math.PI * 2;
      const lobe = 0.74 + 0.26 * Math.cos(5 * ang + u * 3.0);
      const rad = (0.016 + u * 0.155) * lobe * (0.35 + 0.65 * Math.sqrt(rand()));
      const hi = rand();
      let col, al, sp;
      if (hi < 0.25) {
        col = [245, 255, 250];
        al = 0.96;
        sp = 1.15;
      } else if (hi < 0.56) {
        col = [115, 248, 182];
        al = 0.86;
        sp = 0.65;
      } else {
        col = [28, 182, 106];
        al = 0.78;
        sp = 0.35;
      }
      pushParticle(false, Math.cos(ang) * rad, y, Math.sin(ang) * rad, col, 2.05, al, sp);
    }

    // 2. Dense sculpted inner evergreen body
    for (let i = 0; i < 3400; i++) {
      const t = Math.pow(rand(), 0.70);
      const y = -0.66 + t * 1.52;
      const coneR = 0.11 + Math.pow(t, 0.88) * 0.66;
      const ang = rand() * Math.PI * 2;
      const bump = 0.82 + 0.18 * Math.sin(7 * ang + t * 18.0) * Math.cos(5 * ang - t * 11.0);
      const shell = 0.28 + 0.72 * Math.pow(rand(), 0.45);
      const r = coneR * bump * shell;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      if (inGiftZone(x, y, z)) continue;

      if (shell < 0.66) {
        pushParticle(true, x, y, z, [7, 48, 28], 2.55, 0.64, 0.0);
      } else {
        const rv = rand();
        if (rv < 0.17) {
          pushParticle(false, x, y, z, [232, 255, 246], 1.9, 0.88, 1.0);
        } else if (rv < 0.49) {
          pushParticle(false, x, y, z, [75, 228, 155], 2.0, 0.78, 0.45);
        } else {
          pushParticle(false, x, y, z, [22, 158, 92], 2.05, 0.72, 0.25);
        }
      }
    }

    // 3. 18 Golden-Angle Staggered Whorls of Plump, Bushy 3D Pine Branches
    const ornamentSpots = [];
    const numWhorls = 18;

    for (let w = 0; w < numWhorls; w++) {
      const wt = w / (numWhorls - 1);
      const y0 = -0.65 + Math.pow(wt, 0.91) * 1.44;
      const boughLenBase = 0.18 + Math.pow(wt, 0.88) * 0.77;
      const nBoughs = Math.floor(7 + wt * 12);
      const angOffset = w * 2.39996;

      for (let b = 0; b < nBoughs; b++) {
        const az = angOffset + (b / nBoughs) * Math.PI * 2 + (rand() - 0.5) * 0.26;
        const blen = boughLenBase * (0.78 + 0.34 * rand());
        const yJit = (rand() - 0.5) * (0.032 + wt * 0.042);
        const slope = 0.18 + wt * 0.13 + (rand() - 0.5) * 0.05;
        const cosA = Math.cos(az);
        const sinA = Math.sin(az);

        const ptsPerBough = Math.floor(36 + wt * 46);
        for (let p = 0; p < ptsPerBough; p++) {
          const u = 0.20 + 0.80 * Math.pow(rand(), 0.64);
          const tuftR = (0.030 + wt * 0.058) * (0.45 + 0.75 * Math.sin(u * Math.PI * 0.88));
          const brAng = rand() * Math.PI * 2;
          const brDist = tuftR * Math.pow(rand(), 0.55);
          const across = Math.cos(brAng) * brDist * 1.25;
          const vert = Math.sin(brAng) * brDist * 0.95;

          const along = u * blen;
          const droop = along * slope + Math.pow(u, 2.1) * (0.028 + wt * 0.042);

          const bx = cosA * along - sinA * across;
          const bz = sinA * along + cosA * across;
          const by = y0 + yJit + droop + vert;

          if (inGiftZone(bx, by, bz)) continue;

          if (vert > tuftR * 0.20) {
            pushParticle(true, bx, by, bz, [6, 44, 26], 2.35, 0.66, 0.0);
          } else {
            const rv = rand();
            const tipBoost = Math.pow(u, 1.35) * 0.60;
            if (rv < tipBoost * 0.55) {
              // Sparkling snow-crystal needle tip!
              const extraGlint = rand() < 0.45 ? 1.45 : 0.9;
              pushParticle(false, bx, by, bz, [245, 255, 250], 1.95 + rand() * 1.1, 0.98, extraGlint);
            } else if (rv < tipBoost) {
              pushParticle(false, bx, by, bz, [115, 248, 182], 2.0 + rand() * 0.9, 0.88, 0.6);
            } else {
              pushParticle(false, bx, by, bz, [26, 182, 106], 1.95 + rand() * 0.8, 0.80, 0.3);
            }
          }
        }

        if (wt > 0.02 && rand() < 0.58) {
          const ou = 0.62 + 0.33 * rand();
          const odist = ou * blen;
          const ox = cosA * odist;
          const oz = sinA * odist;
          const oy = y0 + yJit + odist * slope + Math.pow(ou, 2.1) * (0.028 + wt * 0.042);
          if (!inGiftZone(ox, oy, oz) && oy < 0.72) {
            ornamentSpots.push([ox, oy, oz]);
          }
        }
      }
    }

    // 4. Plump Blazing Multi-Particle Ornaments (Warm Gold, Coral Pink, Ice Cyan, Champagne, White)
    for (let i = ornamentSpots.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = ornamentSpots[i];
      ornamentSpots[i] = ornamentSpots[j];
      ornamentSpots[j] = tmp;
    }

    const chosenOrnaments = [];
    for (let i = 0; i < ornamentSpots.length && chosenOrnaments.length < 70; i++) {
      const sp = ornamentSpots[i];
      let ok = true;
      for (let j = 0; j < chosenOrnaments.length; j++) {
        const dx = sp[0] - chosenOrnaments[j][0];
        const dy = sp[1] - chosenOrnaments[j][1];
        const dz = sp[2] - chosenOrnaments[j][2];
        if (dx * dx + dy * dy + dz * dz <= 0.018) {
          ok = false;
          break;
        }
      }
      if (ok) chosenOrnaments.push(sp);
    }

    const ornPalettes = [
      [[255, 225, 65], [255, 253, 215]],
      [[255, 90, 125], [255, 225, 235]],
      [[65, 225, 255], [225, 252, 255]],
      [[255, 232, 95], [255, 255, 240]],
      [[235, 250, 255], [255, 255, 255]],
    ];

    chosenOrnaments.forEach(([ox, oy, oz], idx) => {
      const [cMain, cCore] = ornPalettes[idx % ornPalettes.length];
      for (let k = 0; k < 30; k++) {
        const th = rand() * Math.PI * 2;
        const ph = Math.acos(2 * rand() - 1);
        const rr = 0.029 * Math.pow(rand(), 0.55);
        const dx = rr * Math.sin(ph) * Math.cos(th);
        const dy = rr * Math.cos(ph);
        const dz = rr * Math.sin(ph) * Math.sin(th);
        const isHot = rr < 0.014;
        pushParticle(
          false,
          ox + dx,
          oy + dy,
          oz + dz,
          isHot ? cCore : cMain,
          isHot ? 2.75 : 2.2,
          1.0,
          isHot ? 1.55 : 0.85
        );
      }
    });

    // 5. Solid Blazing Plump 3D 5-Pointed Topper Star
    const starY = -0.915;
    const outerR = 0.112;
    const innerR = 0.056;
    const depthZ = 0.038;
    const sverts = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? outerR : innerR;
      const aa = -Math.PI / 2 + (i * Math.PI) / 5;
      sverts.push([Math.cos(aa) * rr, Math.sin(aa) * rr]);
    }

    for (let i = 0; i < 720; i++) {
      const seg = i % 10;
      const v1 = sverts[seg];
      const v2 = sverts[(seg + 1) % 10];
      let u = rand();
      let v = rand();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const sx = u * v1[0] + v * v2[0];
      const sy = u * v1[1] + v * v2[1];
      const edgeFrac = Math.max(u, v, u + v);
      const sz = (rand() * 2 - 1) * depthZ * (1.1 - 0.65 * edgeFrac);
      const col = edgeFrac < 0.6 ? [255, 253, 230] : [255, 235, 115];
      pushParticle(false, sx, starY + sy, sz, col, 2.7, 1.0, i % 6 === 0 ? 1.5 : 0.7);
    }

    // 6. Crisp Vivid 3D Gift Boxes with Dark Shadow Core + Glowing Edges, Ribbons & Bows
    gifts.forEach(([cx, cy, cz, gw, gh, gd, yaw, cEdge, cFace, cRib, cBow]) => {
      const cyaw = Math.cos(yaw);
      const syaw = Math.sin(yaw);
      const hw = gw * 0.5;
      const hh = gh * 0.5;
      const hd = gd * 0.5;

      const gp = (lx, ly, lz, col, sz, al, isSh, sp = 0.6) => {
        const rx = cx + lx * cyaw - lz * syaw;
        const rz = cz + lx * syaw + lz * cyaw;
        pushParticle(isSh, rx, cy + ly, rz, col, sz, al, isSh ? 0.0 : sp);
      };

      for (let f = 0; f < 110; f++) {
        gp(
          (rand() - 0.5) * gw * 0.94,
          (rand() - 0.5) * gh * 0.94,
          (rand() - 0.5) * gd * 0.94,
          [14, 10, 22],
          2.9,
          0.92,
          true
        );
      }

      for (let f = 0; f < 185; f++) {
        const fc = f % 5;
        let lx = (rand() - 0.5) * gw;
        let ly = (rand() - 0.5) * gh;
        let lz = (rand() - 0.5) * gd;
        if (fc === 0) ly = -hh;
        else if (fc === 1) lz = hd;
        else if (fc === 2) lz = -hd;
        else if (fc === 3) lx = -hw;
        else lx = hw;

        const nearEdgeCount =
          (Math.abs(Math.abs(lx) - hw) < 0.022 ? 1 : 0) +
          (Math.abs(Math.abs(ly) - hh) < 0.022 ? 1 : 0) +
          (Math.abs(Math.abs(lz) - hd) < 0.022 ? 1 : 0);
        const onRib =
          ((fc === 1 || fc === 2) && Math.abs(lx) < gw * 0.15) ||
          ((fc === 3 || fc === 4) && Math.abs(lz) < gd * 0.15) ||
          (fc === 0 && (Math.abs(lx) < gw * 0.15 || Math.abs(lz) < gd * 0.15));

        if (onRib) {
          gp(lx, ly, lz, cRib, 2.25, 1.0, false, 1.2);
        } else if (nearEdgeCount >= 2) {
          gp(
            lx + (rand() - 0.5) * 0.006,
            ly + (rand() - 0.5) * 0.006,
            lz + (rand() - 0.5) * 0.006,
            cEdge,
            2.25,
            1.0,
            false,
            1.05
          );
        } else {
          gp(lx, ly, lz, cFace, 1.95, 0.82, false, 0.45);
        }
      }

      for (let b = 0; b < 46; b++) {
        const ang = (b / 46) * Math.PI * 2;
        const pet = Math.abs(Math.sin(ang * 2));
        const lr = gw * 0.28 * pet;
        gp(
          Math.cos(ang) * lr + (rand() - 0.5) * 0.009,
          -hh - 0.012 - pet * 0.046 + (rand() - 0.5) * 0.009,
          Math.sin(ang) * lr + (rand() - 0.5) * 0.009,
          cBow,
          2.35,
          1.0,
          false,
          1.35
        );
      }
    });
  }

  generateTreeGeometry();

  // =========================================================
  // 3. WebGL Shader Program & GPU Buffers
  // =========================================================
  let glProgram = null;
  let shadowBuffer = null;
  let lightBuffer = null;
  let shadowCount = 0;
  let lightCount = 0;
  const glLocs = {};

  function initWebGL() {
    if (!gl) return false;

    const highpFmt = gl.getShaderPrecisionFormat
      ? gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)
      : null;
    const floatPrec = highpFmt && highpFmt.precision > 0 ? 'highp' : 'mediump';

    const vsSource = `
      precision ${floatPrec} float;

      attribute vec3 aTarget;
      attribute vec3 aStart;
      attribute vec3 aBurst;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      attribute float aPhase;
      attribute float aSparkle;

      uniform float uTime;
      uniform float uElapsed;
      uniform float uDisperse;
      uniform float uMode;
      uniform float uRot;
      uniform float uWidth;
      uniform float uHeight;
      uniform float uDpr;
      uniform float uScale;
      uniform float uCenterX;
      uniform float uCenterY;
      uniform float uPass;

      varying vec3 vColor;
      varying float vAlpha;
      varying float vSparkleFlash;

      float easeOutCubic(float x) {
        float inv = 1.0 - x;
        return 1.0 - inv * inv * inv;
      }

      void main() {
        vColor = aColor;

        // Ambient 2D night-sky star / bokeh mote
        if (aSparkle < -0.5) {
          float fadeIn = clamp(uElapsed / 1.1, 0.0, 1.0);
          float tw = 0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 2.2 + aPhase * 3.0));
          vAlpha = aAlpha * fadeIn * tw;
          vSparkleFlash = 0.0;
          float sx = aTarget.x * uWidth;
          float sy = aTarget.y * uHeight;
          float ndcX = (sx / uWidth) * 2.0 - 1.0;
          float ndcY = 1.0 - (sy / uHeight) * 2.0;
          gl_Position = vec4(ndcX, ndcY, 0.98, 1.0);
          gl_PointSize = min(63.0, aSize * uDpr * 3.4);
          return;
        }

        float delay = fract(aPhase * 0.6366) * 0.42;
        vec3 pos;
        float alpha = aAlpha;

        if (uMode < 0.5) {
          float prog = clamp((uElapsed - delay) / 1.8, 0.0, 1.0);
          float ease = easeOutCubic(prog);
          float sw = (1.0 - ease) * 1.65;
          float cs = cos(sw);
          float sn = sin(sw);
          vec3 sRot = vec3(
            aStart.x * cs - aStart.z * sn,
            aStart.y,
            aStart.x * sn + aStart.z * cs
          );
          pos = mix(sRot, aTarget, ease);
          alpha *= clamp(uElapsed * 1.15, 0.0, 1.0);
        } else {
          float dClamp = clamp(uDisperse, 0.0, 1.0);
          float easeD = easeOutCubic(dClamp);
          pos = mix(aTarget, aBurst, easeD);
          alpha *= max(0.0, 1.0 - dClamp * sqrt(dClamp));
        }

        if (alpha <= 0.005) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          vAlpha = 0.0;
          vSparkleFlash = 0.0;
          return;
        }

        float cr = cos(uRot);
        float sr = sin(uRot);
        float rx = pos.x * cr - pos.z * sr;
        float rz = pos.x * sr + pos.z * cr;

        float fov = 3.2;
        float persp = fov / max(0.45, fov + rz + 1.3);

        float screenX = uCenterX + rx * uScale * persp;
        float screenY = uCenterY + pos.y * uScale * persp;

        float ndcX = (screenX / uWidth) * 2.0 - 1.0;
        float ndcY = 1.0 - (screenY / uHeight) * 2.0;
        float depthBias = uPass > 0.5 ? -0.026 : 0.0;
        float ndcZ = clamp(rz * 0.45 + depthBias, -0.95, 0.95);

        float depthDim = clamp(0.84 - rz * 0.38, 0.38, 1.14);

        // Live shimmering wave + crisp diamond-sparkle flashes (NaN-free polynomial power)
        float speed = 3.2 + fract(aPhase * 1.73) * 4.8;
        float wave = clamp(0.5 + 0.5 * sin(uTime * speed + aPhase * 5.0), 0.0, 1.0);
        float shimmer = 0.72 + 0.34 * wave;
        float w2 = wave * wave;
        float w4 = w2 * w2;
        float flash = w4 * w4 * w2 * aSparkle;

        vSparkleFlash = uPass > 0.5 ? flash : 0.0;
        vAlpha = clamp(alpha * depthDim * shimmer + flash * 0.45, 0.0, 1.35);

        float prCss = max(0.95, aSize * persp * 1.55 * (uScale / 420.0));
        float flashScale = 1.0 + flash * 0.48;

        gl_Position = vec4(ndcX, ndcY, ndcZ, 1.0);
        gl_PointSize = min(63.0, prCss * flashScale * uDpr * 3.8);
      }
    `;

    const fsSource = `
      precision ${floatPrec} float;

      uniform float uPass;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vSparkleFlash;

      void main() {
        vec2 uv = (gl_PointCoord - 0.5) * 2.0;
        float rNorm = length(uv);
        if (rNorm > 1.0) discard;

        float dNorm = rNorm * 1.9;

        if (uPass < 0.5) {
          float mask = clamp(exp(-(dNorm * dNorm) * 1.9) * vAlpha * 0.78, 0.0, 1.0);
          if (mask < 0.16) discard;
          gl_FragColor = vec4(vColor * mask, mask);
        } else {
          float cDist = dNorm / 0.50;
          float hDist = dNorm / 1.15;
          float core = exp(-(cDist * cDist) * 2.4);
          float halo = exp(-(hDist * hDist) * 1.9);

          float glint = 0.0;
          if (vSparkleFlash > 0.04) {
            float ax = abs(uv.x);
            float ay = abs(uv.y);
            float rays = exp(-ax * 15.0) * exp(-ay * 2.3) + exp(-ay * 15.0) * exp(-ax * 2.3);
            glint = rays * vSparkleFlash * 0.95;
          }

          float kern = (0.78 * core + 0.45 * halo + glint) * vAlpha * 0.55;
          vec3 rgb = kern * (vColor + vec3(0.25 * core + 0.48 * glint));
          float maxC = max(rgb.r, max(rgb.g, rgb.b));
          float outA = clamp(maxC * 0.85, 0.0, 1.0);
          gl_FragColor = vec4(rgb, outA);
        }
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('Shader compile error:', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vsSource);
    const fs = compile(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return false;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(prog));
      glProgram = null;
      return false;
    }
    glProgram = prog;

    const attrs = ['aTarget', 'aStart', 'aBurst', 'aColor', 'aSize', 'aAlpha', 'aPhase', 'aSparkle'];
    attrs.forEach((name) => {
      glLocs[name] = gl.getAttribLocation(glProgram, name);
    });

    const uniforms = [
      'uTime', 'uElapsed', 'uDisperse', 'uMode', 'uRot',
      'uWidth', 'uHeight', 'uDpr', 'uScale', 'uCenterX', 'uCenterY', 'uPass',
    ];
    uniforms.forEach((name) => {
      glLocs[name] = gl.getUniformLocation(glProgram, name);
    });

    shadowBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, shadowBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shadowVerts), gl.STATIC_DRAW);
    shadowCount = shadowVerts.length / STRIDE_FLOATS;

    lightBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lightBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lightVerts), gl.STATIC_DRAW);
    lightCount = lightVerts.length / STRIDE_FLOATS;
    return true;
  }

  function bindParticleAttributes(buffer) {
    const BPE = 4;
    const stride = STRIDE_FLOATS * BPE;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    gl.enableVertexAttribArray(glLocs.aTarget);
    gl.vertexAttribPointer(glLocs.aTarget, 3, gl.FLOAT, false, stride, 0 * BPE);

    gl.enableVertexAttribArray(glLocs.aStart);
    gl.vertexAttribPointer(glLocs.aStart, 3, gl.FLOAT, false, stride, 3 * BPE);

    gl.enableVertexAttribArray(glLocs.aBurst);
    gl.vertexAttribPointer(glLocs.aBurst, 3, gl.FLOAT, false, stride, 6 * BPE);

    gl.enableVertexAttribArray(glLocs.aColor);
    gl.vertexAttribPointer(glLocs.aColor, 3, gl.FLOAT, false, stride, 9 * BPE);

    gl.enableVertexAttribArray(glLocs.aSize);
    gl.vertexAttribPointer(glLocs.aSize, 1, gl.FLOAT, false, stride, 12 * BPE);

    gl.enableVertexAttribArray(glLocs.aAlpha);
    gl.vertexAttribPointer(glLocs.aAlpha, 1, gl.FLOAT, false, stride, 13 * BPE);

    gl.enableVertexAttribArray(glLocs.aPhase);
    gl.vertexAttribPointer(glLocs.aPhase, 1, gl.FLOAT, false, stride, 14 * BPE);

    gl.enableVertexAttribArray(glLocs.aSparkle);
    gl.vertexAttribPointer(glLocs.aSparkle, 1, gl.FLOAT, false, stride, 15 * BPE);
  }

  const webglReady = initWebGL();
  if (!webglReady && !gl) {
    fallbackCtx = sceneCanvas.getContext('2d');
    if (fallbackCtx) {
      fallbackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function drawFallback2D(now, elapsedSec, disperseT) {
    if (!fallbackCtx) return;
    fallbackCtx.clearRect(0, 0, width, height);
    const { scale, centerX, centerY } = getTreeScreenMetrics();
    const cr = Math.cos(treeRotation);
    const sr = Math.sin(treeRotation);
    const isDisp = appMode === 'dispersing' || appMode === 'greeting';
    const timeSec = (now % 62831.853) * 0.001;

    fallbackCtx.save();
    fallbackCtx.globalCompositeOperation = 'lighter';
    // Step by 2 in 2D software fallback to maintain smooth 60fps
    for (let i = 0; i < lightVerts.length; i += STRIDE_FLOATS * 2) {
      const sp = lightVerts[i + 15];
      if (sp < -0.5) continue;
      const phase = lightVerts[i + 14];
      const delay = ((phase * 0.6366) % 1) * 0.42;
      let px, py, pz;
      let alpha = lightVerts[i + 13];

      if (!isDisp) {
        const prog = Math.max(0, Math.min(1, (elapsedSec - delay) / 1.8));
        const inv = 1 - prog;
        const ease = 1 - inv * inv * inv;
        px = lightVerts[i + 3] + (lightVerts[i] - lightVerts[i + 3]) * ease;
        py = lightVerts[i + 4] + (lightVerts[i + 1] - lightVerts[i + 4]) * ease;
        pz = lightVerts[i + 5] + (lightVerts[i + 2] - lightVerts[i + 5]) * ease;
        alpha *= Math.min(1, elapsedSec * 1.15);
      } else {
        const inv = 1 - disperseT;
        const easeD = 1 - inv * inv * inv;
        px = lightVerts[i] + (lightVerts[i + 6] - lightVerts[i]) * easeD;
        py = lightVerts[i + 1] + (lightVerts[i + 7] - lightVerts[i + 1]) * easeD;
        pz = lightVerts[i + 2] + (lightVerts[i + 8] - lightVerts[i + 2]) * easeD;
        alpha *= Math.max(0, 1 - disperseT * Math.sqrt(disperseT));
      }
      if (alpha <= 0.01) continue;

      const rx = px * cr - pz * sr;
      const rz = px * sr + pz * cr;
      const persp = 3.2 / Math.max(0.45, 4.5 + rz);
      const sx = centerX + rx * scale * persp;
      const sy = centerY + py * scale * persp;
      const r = Math.max(0.9, lightVerts[i + 12] * persp * (scale / 420) * 1.8);
      const wave = 0.5 + 0.5 * Math.sin(timeSec * 4.5 + phase * 5);

      const cr255 = Math.round(lightVerts[i + 9] * 255);
      const cg255 = Math.round(lightVerts[i + 10] * 255);
      const cb255 = Math.round(lightVerts[i + 11] * 255);
      fallbackCtx.globalAlpha = Math.min(1, alpha * (0.55 + 0.45 * wave));
      fallbackCtx.fillStyle = `rgb(${cr255},${cg255},${cb255})`;
      fallbackCtx.beginPath();
      fallbackCtx.arc(sx, sy, r, 0, Math.PI * 2);
      fallbackCtx.fill();
    }
    fallbackCtx.restore();
    fallbackCtx.globalAlpha = 1;
  }

  function drawScene(now) {
    const elapsedSec = (now - sceneStartTime) / 1000;
    let disperseT = 0;
    if (appMode === 'dispersing' || appMode === 'greeting') {
      disperseT = Math.min(1, (now - disperseStartTime) / 1050);
    }
    const drawTree = treeActive && (appMode === 'forming' || appMode === 'tree' || (appMode === 'dispersing' && disperseT < 1));

    if (!webglReady || !gl || !glProgram) {
      if (fallbackCtx) {
        if (!drawTree) {
          fallbackCtx.clearRect(0, 0, width, height);
          return;
        }
        treeRotation += 0.0055;
        drawFallback2D(now, elapsedSec, disperseT);
        if (appMode === 'forming' && elapsedSec >= 2.1) {
          appMode = 'tree';
          sceneCanvas.classList.add('clickable');
        }
      }
      return;
    }

    gl.viewport(0, 0, sceneCanvas.width, sceneCanvas.height);
    gl.clearDepth(1.0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (!drawTree) return;

    treeRotation += 0.0055;
    const { scale, centerX, centerY } = getTreeScreenMetrics();
    const wrappedTimeSec = (now % 62831.853) * 0.001;

    gl.useProgram(glProgram);
    gl.uniform1f(glLocs.uTime, wrappedTimeSec);
    gl.uniform1f(glLocs.uElapsed, elapsedSec);
    gl.uniform1f(glLocs.uDisperse, disperseT);
    gl.uniform1f(glLocs.uMode, appMode === 'dispersing' || appMode === 'greeting' ? 1.0 : 0.0);
    gl.uniform1f(glLocs.uRot, treeRotation);
    gl.uniform1f(glLocs.uWidth, width);
    gl.uniform1f(glLocs.uHeight, height);
    gl.uniform1f(glLocs.uDpr, dpr);
    gl.uniform1f(glLocs.uScale, scale);
    gl.uniform1f(glLocs.uCenterX, centerX);
    gl.uniform1f(glLocs.uCenterY, centerY);

    gl.enable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);

    // Pass 0: 3D Shadow & Gift-Core Occluders (writes depth buffer & carves 3D pine bough pockets)
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(glLocs.uPass, 0.0);
    bindParticleAttributes(shadowBuffer);
    gl.drawArrays(gl.POINTS, 0, shadowCount);

    // Pass 1: 18,000+ Additive Luminous Sparkling Needles, Ornaments, 3D Star & Gifts
    gl.depthMask(false);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform1f(glLocs.uPass, 1.0);
    bindParticleAttributes(lightBuffer);
    gl.drawArrays(gl.POINTS, 0, lightCount);

    gl.depthMask(true);

    if (appMode === 'forming' && elapsedSec >= 2.1) {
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
