/* ==========================================================================
   Girls in Cog Sci — 3D Pearlescent Morpho Butterfly Canvas
   Realistic, ethereal 3D-perspective pearlescent butterflies with scalloped
   wings, smoky-violet depth, double-exposure ghost aura, mother-of-pearl
   iridescence, fine wing venation, and gentle interactive flutter.
   ========================================================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('butterfly-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);

  const pointer = { x: -9999, y: -9999, active: false };
  const ripples = [];
  const sparkles = [];
  const trails = [];

  // Define realistic scalloped right-side forewing & hindwing paths in a 220x280 space
  // Body hinge runs along x = 22, y = 132 (center of thorax)
  function traceForewing(c) {
    c.beginPath();
    c.moveTo(22, 126);
    // Sweeping costal margin up to rounded apex
    c.bezierCurveTo(46, 74, 114, 18, 182, 22);
    c.bezierCurveTo(196, 23, 200, 38, 193, 52);
    // 5-scallop undulating outer margin
    c.quadraticCurveTo(198, 63, 188, 72);
    c.quadraticCurveTo(193, 83, 181, 92);
    c.quadraticCurveTo(185, 103, 173, 111);
    c.quadraticCurveTo(176, 122, 162, 129);
    c.quadraticCurveTo(164, 138, 148, 142);
    // Inner margin back to thorax
    c.bezierCurveTo(106, 147, 56, 144, 22, 138);
    c.closePath();
  }

  function traceHindwing(c) {
    c.beginPath();
    c.moveTo(22, 136);
    // Upper edge tucked slightly under forewing
    c.bezierCurveTo(64, 132, 122, 134, 152, 152);
    // 4-scallop undulating outer hindwing margin
    c.quadraticCurveTo(162, 165, 150, 176);
    c.quadraticCurveTo(157, 191, 142, 202);
    c.quadraticCurveTo(145, 217, 128, 226);
    c.quadraticCurveTo(126, 241, 106, 244);
    // Softly scalloped anal angle returning along abdomen
    c.bezierCurveTo(78, 248, 44, 226, 30, 194);
    c.bezierCurveTo(23, 174, 20, 152, 22, 136);
    c.closePath();
  }

  function drawWingVenation(c) {
    c.save();
    c.lineCap = 'round';

    // Forewing discal cell + 7 radiating veins
    const fwVeins = [
      [[26, 124], [86, 62], [176, 34]],
      [[54, 102], [118, 68], [186, 56]],
      [[84, 96], [136, 86], [183, 76]],
      [[90, 110], [138, 102], [175, 96]],
      [[84, 120], [132, 118], [168, 115]],
      [[64, 128], [114, 132], [156, 132]],
      [[34, 134], [84, 141], [140, 140]],
    ];

    // Hindwing discal cell + radiating veins
    const hwVeins = [
      [[26, 140], [88, 145], [146, 162]],
      [[48, 150], [102, 164], [146, 184]],
      [[54, 162], [98, 184], [136, 208]],
      [[46, 172], [84, 204], [116, 232]],
      [[34, 176], [62, 212], [90, 238]],
    ];

    const allVeins = fwVeins.concat(hwVeins);

    // Subtle dark violet vein core
    c.strokeStyle = 'rgba(38, 12, 68, 0.34)';
    c.lineWidth = 0.9;
    allVeins.forEach(([p0, p1, p2]) => {
      c.beginPath();
      c.moveTo(p0[0], p0[1]);
      c.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
      c.stroke();
    });

    // Faint pearly highlight beside each vein for 3D silk relief
    c.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    c.lineWidth = 0.65;
    allVeins.forEach(([p0, p1, p2]) => {
      c.beginPath();
      c.moveTo(p0[0], p0[1] - 1.2);
      c.quadraticCurveTo(p1[0], p1[1] - 1.2, p2[0], p2[1] - 1.2);
      c.stroke();
    });

    // Discal cell closure arcs
    c.strokeStyle = 'rgba(38, 12, 68, 0.28)';
    c.lineWidth = 0.85;
    c.beginPath();
    c.moveTo(86, 62);
    c.quadraticCurveTo(96, 94, 84, 120);
    c.moveTo(48, 150);
    c.quadraticCurveTo(60, 160, 46, 172);
    c.stroke();

    c.restore();
  }

  function renderWingHalf(c, palette, traceFn, isForewing) {
    c.save();
    traceFn(c);
    c.clip();

    // Base smoky-violet / orchid silk gradient
    const baseGrad = isForewing
      ? c.createLinearGradient(20, 130, 195, 26)
      : c.createLinearGradient(20, 140, 145, 240);
    baseGrad.addColorStop(0, palette.baseDeep);
    baseGrad.addColorStop(0.45, palette.baseMid);
    baseGrad.addColorStop(0.82, palette.baseLight);
    baseGrad.addColorStop(1, palette.rimTint);
    c.fillStyle = baseGrad;
    c.fillRect(0, 0, 220, 280);

    // Mottled pearlescent / mother-of-pearl radial sheen patches
    c.globalCompositeOperation = 'screen';
    const patches = isForewing
      ? [
          { x: 112, y: 82, rx: 64, ry: 44, rot: -0.45, col: palette.pearl1, a: 0.78 },
          { x: 148, y: 58, rx: 46, ry: 30, rot: -0.3, col: palette.pearl2, a: 0.85 },
          { x: 168, y: 92, rx: 32, ry: 24, rot: 0.2, col: palette.pearl1, a: 0.65 },
          { x: 84, y: 116, rx: 42, ry: 22, rot: -0.15, col: palette.pearl3, a: 0.52 },
          { x: 132, y: 120, rx: 36, ry: 18, rot: 0.1, col: palette.pearl2, a: 0.58 },
        ]
      : [
          { x: 88, y: 182, rx: 48, ry: 42, rot: 0.4, col: palette.pearl1, a: 0.74 },
          { x: 116, y: 204, rx: 36, ry: 28, rot: 0.25, col: palette.pearl2, a: 0.8 },
          { x: 74, y: 214, rx: 30, ry: 22, rot: 0.5, col: palette.pearl3, a: 0.58 },
          { x: 112, y: 166, rx: 34, ry: 20, rot: 0.1, col: palette.pearl1, a: 0.52 },
        ];

    patches.forEach((p) => {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.scale(1, p.ry / p.rx);
      const rg = c.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      rg.addColorStop(0, p.col);
      rg.addColorStop(0.55, palette.pearlMid);
      rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      c.globalAlpha = p.a;
      c.fillStyle = rg;
      c.beginPath();
      c.arc(0, 0, p.rx, 0, Math.PI * 2);
      c.fill();
      c.restore();
    });

    // Subtle smoky shadow near thorax hinge for depth
    c.globalCompositeOperation = 'source-over';
    const rootShade = c.createRadialGradient(22, 134, 4, 34, 134, 62);
    rootShade.addColorStop(0, 'rgba(24, 6, 46, 0.62)');
    rootShade.addColorStop(1, 'rgba(24, 6, 46, 0)');
    c.fillStyle = rootShade;
    c.fillRect(0, 0, 220, 280);

    // Delicate luminous pearly inner rim glow along scalloped outer edge
    traceFn(c);
    c.strokeStyle = palette.edgeGlow;
    c.lineWidth = 4.2;
    c.stroke();

    traceFn(c);
    c.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    c.lineWidth = 1.1;
    c.stroke();

    c.restore();
  }

  function createWingSprites() {
    const PALETTES = [
      {
        // 1. Pearly Lilac & Smoky Violet
        baseDeep: '#311052',
        baseMid: '#7e3af2',
        baseLight: '#e9d5ff',
        rimTint: '#ffffff',
        pearl1: 'rgba(255, 255, 255, 0.92)',
        pearl2: 'rgba(233, 213, 255, 0.88)',
        pearl3: 'rgba(196, 181, 253, 0.72)',
        pearlMid: 'rgba(233, 213, 255, 0.36)',
        edgeGlow: 'rgba(255, 255, 255, 0.42)',
        aura: 'rgba(126, 58, 242, 0.38)',
        trail: 'rgba(167, 139, 250, ',
      },
      {
        // 2. Opalescent Ice-Mint & Periwinkle
        baseDeep: '#381663',
        baseMid: '#9874f8',
        baseLight: '#d6fff0',
        rimTint: '#ffffff',
        pearl1: 'rgba(255, 255, 255, 0.94)',
        pearl2: 'rgba(214, 255, 240, 0.86)',
        pearl3: 'rgba(221, 214, 254, 0.74)',
        pearlMid: 'rgba(214, 255, 240, 0.34)',
        edgeGlow: 'rgba(233, 255, 241, 0.48)',
        aura: 'rgba(120, 10, 189, 0.34)',
        trail: 'rgba(196, 243, 214, ',
      },
      {
        // 3. Velvet Plum & Moonlit Lavender
        baseDeep: '#2b0d49',
        baseMid: '#6d28d9',
        baseLight: '#f3e8ff',
        rimTint: '#ffffff',
        pearl1: 'rgba(255, 255, 255, 0.92)',
        pearl2: 'rgba(243, 232, 255, 0.9)',
        pearl3: 'rgba(167, 139, 250, 0.72)',
        pearlMid: 'rgba(243, 232, 255, 0.38)',
        edgeGlow: 'rgba(243, 232, 255, 0.46)',
        aura: 'rgba(109, 40, 217, 0.38)',
        trail: 'rgba(181, 140, 245, ',
      },
    ];

    const SCALE = 2; // 440x560 high-DPI backing buffer for crisp rendering
    const W = 220;
    const H = 280;

    // Smoky-violet silhouette sprite for double-exposure ghost aura & far-wing depth
    const shadowSprite = document.createElement('canvas');
    shadowSprite.width = W * SCALE;
    shadowSprite.height = H * SCALE;
    const sctx = shadowSprite.getContext('2d');
    sctx.scale(SCALE, SCALE);
    sctx.fillStyle = '#250a42';
    traceHindwing(sctx);
    sctx.fill();
    traceForewing(sctx);
    sctx.fill();

    const wingSprites = PALETTES.map((palette) => {
      const off = document.createElement('canvas');
      off.width = W * SCALE;
      off.height = H * SCALE;
      const c = off.getContext('2d');
      c.scale(SCALE, SCALE);

      // Hindwing behind forewing
      renderWingHalf(c, palette, traceHindwing, false);
      renderWingHalf(c, palette, traceForewing, true);
      drawWingVenation(c);

      return { canvas: off, palette };
    });

    return { wingSprites, shadowSprite, W, H, hingeX: 22, hingeY: 132 };
  }

  const SPRITES = createWingSprites();
  const BUTTERFLY_COUNT = 4;
  const butterflies = [];

  function spawnButterfly(i) {
    const angle = Math.random() * Math.PI * 2;
    const baseSpeed = 0.42 + Math.random() * 0.48;
    const size = 34 + Math.random() * 14; // 34..48px half-span -> rich 3D detail
    return {
      x: (0.14 + 0.72 * ((i + 0.5) / BUTTERFLY_COUNT)) * width + (Math.random() - 0.5) * 80,
      y: (0.16 + Math.random() * 0.68) * height,
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      angle: angle,
      baseSpeed: baseSpeed,
      size: size,
      flapPhase: Math.random() * Math.PI * 2,
      flapSpeed: 0.085 + Math.random() * 0.04,
      dartEnergy: 0,
      wanderPhase: Math.random() * Math.PI * 2,
      sprite: SPRITES.wingSprites[i % SPRITES.wingSprites.length],
    };
  }

  for (let i = 0; i < BUTTERFLY_COUNT; i++) {
    butterflies.push(spawnButterfly(i));
  }

  function addSparkles(x, y, count, boostSpeed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 1.55) * (boostSpeed || 1);
      sparkles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 1.1 + Math.random() * 1.9,
        alpha: 0.85,
        decay: 0.018 + Math.random() * 0.018,
        color: Math.random() > 0.45 ? '#ffffff' : '#9d3be0',
      });
    }
  }

  function triggerBurst(x, y) {
    ripples.push({
      x,
      y,
      r: 8,
      maxR: 150,
      alpha: 0.58,
    });
    addSparkles(x, y, 12, 1.3);

    butterflies.forEach((b) => {
      const dx = b.x - x;
      const dy = b.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 280) {
        const force = (1 - dist / 280) * 4.8 + 1.6;
        const pushAngle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.45;
        b.vx = Math.cos(pushAngle) * force;
        b.vy = Math.sin(pushAngle) * force;
        b.dartEnergy = Math.min(1, b.dartEnergy + 0.95);
        addSparkles(b.x, b.y, 6, 1.0);
      }
    });
  }

  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
    if (Math.random() < 0.18 && !prefersReduced) {
      sparkles.push({
        x: e.clientX + (Math.random() - 0.5) * 12,
        y: e.clientY + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35 - 0.18,
        r: 1.0 + Math.random() * 1.4,
        alpha: 0.55,
        decay: 0.025,
        color: Math.random() > 0.45 ? '#ffffff' : '#780abd',
      });
    }
  });

  window.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  window.addEventListener('pointerdown', (e) => {
    if (
      e.target &&
      e.target.closest &&
      e.target.closest('a, button, input, textarea, select, label')
    ) {
      return;
    }
    triggerBurst(e.clientX, e.clientY);
  });

  // Draw one wing sprite anchored at the butterfly's thorax hinge
  function drawWingImage(img, scaleX, scaleY, skewY, alpha) {
    const drawW = 68;
    const drawH = (SPRITES.H / SPRITES.W) * drawW;
    const hx = (SPRITES.hingeX / SPRITES.W) * drawW;
    const hy = (SPRITES.hingeY / SPRITES.H) * drawH;

    ctx.save();
    ctx.transform(scaleX, skewY, 0, scaleY, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, -hx, -hy, drawW, drawH);
    ctx.restore();
  }

  function drawButterfly(b) {
    const flap = Math.sin(b.flapPhase);
    // Gentle 3D bank/roll so one wing reads broader (near wing) and one foreshortens (far wing)
    const bank = 0.24 + 0.14 * Math.sin(b.wanderPhase * 0.7);
    const openFactor = 0.42 + 0.58 * (0.5 + 0.5 * flap);
    const nearScaleX = Math.min(1.06, openFactor * (1 + bank * 0.32));
    const farScaleX = Math.max(0.24, openFactor * (1 - bank * 0.72));
    const unitScale = b.size / 42;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle + Math.PI / 2);
    ctx.scale(unitScale, unitScale);

    // 1. Soft double-exposure ghost-wing aura (reference photo's signature glow)
    ctx.save();
    ctx.shadowColor = b.sprite.palette.aura;
    ctx.shadowBlur = 22 + b.dartEnergy * 10;
    drawWingImage(SPRITES.shadowSprite, -farScaleX * 1.16, 0.98, -0.08, 0.16);
    drawWingImage(SPRITES.shadowSprite, nearScaleX * 1.12, 1.04, 0.06, 0.15);
    ctx.restore();

    // 2. Far wing (three-quarter perspective, slightly deeper smoky shadow)
    ctx.save();
    ctx.shadowColor = b.sprite.palette.aura;
    ctx.shadowBlur = 16;
    drawWingImage(SPRITES.shadowSprite, -farScaleX, 0.94, -0.1, 0.46);
    drawWingImage(b.sprite.canvas, -farScaleX, 0.94, -0.1, 0.78);
    ctx.restore();

    // 3. Slender tapered dark plum-indigo body & hair-thin curved antennae
    ctx.save();
    ctx.fillStyle = '#240a3d';
    ctx.shadowColor = 'rgba(36, 10, 61, 0.35)';
    ctx.shadowBlur = 6;
    // Thorax
    ctx.beginPath();
    ctx.ellipse(0, -1, 2.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Slender tapered abdomen
    ctx.beginPath();
    ctx.ellipse(0, 9.5, 1.45, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(0, -6.5, 1.85, 0, Math.PI * 2);
    ctx.fill();

    // Hair-thin curved antennae with tiny tips
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(36, 10, 61, 0.78)';
    ctx.lineWidth = 0.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.7, -7.8);
    ctx.bezierCurveTo(-3.2, -14.5, -6.8, -17.5, -9.2, -18.8);
    ctx.moveTo(0.7, -7.8);
    ctx.bezierCurveTo(3.2, -14.5, 6.8, -17.5, 9.2, -18.8);
    ctx.stroke();

    ctx.fillStyle = '#240a3d';
    ctx.beginPath();
    ctx.arc(-9.4, -18.9, 1.0, 0, Math.PI * 2);
    ctx.arc(9.4, -18.9, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Near wing (catching light with dynamic pearlescent flash)
    ctx.save();
    ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
    ctx.shadowBlur = 18 + b.dartEnergy * 10;
    drawWingImage(b.sprite.canvas, nearScaleX, 1.0, 0.05, 0.96);

    // Extra pearlescent highlight peaking when wing opens toward the light
    const shimmer = Math.max(0, flap) * 0.28 + b.dartEnergy * 0.14;
    if (shimmer > 0.02) {
      ctx.globalCompositeOperation = 'lighter';
      drawWingImage(b.sprite.canvas, nearScaleX, 1.0, 0.05, shimmer);
    }
    ctx.restore();

    ctx.restore();
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    // 1. Click/Tap Ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 3.6;
      rp.alpha *= 0.94;
      if (rp.alpha < 0.02 || rp.r > rp.maxR) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(120, 10, 189, ${(rp.alpha * 0.72).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 12;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r * 0.68, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(rp.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Soft Pearly Mist Trails
    for (let i = trails.length - 1; i >= 0; i--) {
      const tr = trails[i];
      tr.alpha -= 0.016;
      tr.r += 0.22;
      if (tr.alpha <= 0) {
        trails.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(tr.x, tr.y, 0, tr.x, tr.y, tr.r);
      g.addColorStop(0, tr.colorPrefix + (tr.alpha * 0.28).toFixed(3) + ')');
      g.addColorStop(1, tr.colorPrefix + '0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Update & Draw 4 Pearlescent Butterflies
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      if (!prefersReduced) {
        b.wanderPhase += 0.022;
        b.vx += Math.cos(b.wanderPhase) * 0.016;
        b.vy += Math.sin(b.wanderPhase * 1.12) * 0.016;

        if (pointer.active) {
          const dx = b.x - pointer.x;
          const dy = b.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            const push = (1 - dist / 140) * 0.24;
            b.vx += (dx / dist) * push;
            b.vy += (dy / dist) * push;
            b.dartEnergy = Math.min(1, b.dartEnergy + 0.06);
          }
        }

        const speed = Math.hypot(b.vx, b.vy);
        const maxSpeed = b.baseSpeed + b.dartEnergy * 4.2;
        if (speed > maxSpeed) {
          b.vx = (b.vx / speed) * maxSpeed;
          b.vy = (b.vy / speed) * maxSpeed;
        } else if (speed < b.baseSpeed * 0.65) {
          b.vx *= 1.04;
          b.vy *= 1.04;
        }

        b.x += b.vx;
        b.y += b.vy;
        b.dartEnergy *= 0.965;

        const targetAngle = Math.atan2(b.vy, b.vx);
        let diff = targetAngle - b.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        b.angle += diff * 0.09;

        b.flapPhase += b.flapSpeed + b.dartEnergy * 0.24;

        const pad = b.size * 2.1;
        if (b.x < -pad) b.x = width + pad;
        if (b.x > width + pad) b.x = -pad;
        if (b.y < -pad) b.y = height + pad;
        if (b.y > height + pad) b.y = -pad;

        if (Math.random() < 0.2 + b.dartEnergy * 0.5) {
          trails.push({
            x: b.x - Math.cos(b.angle) * b.size * 0.28,
            y: b.y - Math.sin(b.angle) * b.size * 0.28,
            r: b.size * 0.34,
            alpha: 0.36 + b.dartEnergy * 0.32,
            colorPrefix: b.sprite.palette.trail,
          });
        }
      }

      drawButterfly(b);
    }

    // 4. Fine Stardust Sparkles
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const sp = sparkles[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vx *= 0.97;
      sp.vy *= 0.97;
      sp.alpha -= sp.decay;
      if (sp.alpha <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = sp.alpha;
      ctx.fillStyle = sp.color;
      ctx.shadowColor = 'rgba(120, 10, 189, 0.4)';
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(animate);
  }

  animate();
})();
