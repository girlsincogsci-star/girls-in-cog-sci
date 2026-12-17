/* ==========================================================================
   Girls in Cog Sci — Interactive Glowing Butterfly & Neural Synapse Canvas
   Tuned for the light lavender (#efdff9) brand backdrop with luminous
   mint (#e9fff1) and vivid purple (#780abd) butterflies, aura trails,
   synaptic constellations, and click-to-dart interactivity.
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

  // Neural background nodes (soft brain-constellation dots)
  const NODE_COUNT = 26;
  const nodes = [];

  function initNodes() {
    nodes.length = 0;
    for (let i = 0; i < NODE_COUNT; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: 1.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        color: i % 2 === 0 ? '#780abd' : '#35a86b',
      });
    }
  }
  initNodes();

  // Ethereal butterfly palettes tuned to glow richly on #efdff9 lavender
  const BUTTERFLY_STYLES = [
    {
      // Vivid purple aura wings with luminous mint inner glow
      outerGlow: 'rgba(120, 10, 189, 0.55)',
      wingOuter: '#780abd',
      wingMid: '#b56cf2',
      wingInner: '#e9fff1',
      rim: '#780abd',
      vein: 'rgba(233, 255, 241, 0.85)',
      dot: '#e9fff1',
      trail: 'rgba(120, 10, 189, ',
    },
    {
      // Mint-filled butterfly with royal purple outline & dreamy aura (matches logo!)
      outerGlow: 'rgba(120, 10, 189, 0.45)',
      wingOuter: '#a04ee0',
      wingMid: '#e9fff1',
      wingInner: '#ffffff',
      rim: '#780abd',
      vein: 'rgba(120, 10, 189, 0.55)',
      dot: '#780abd',
      trail: 'rgba(155, 78, 224, ',
    },
    {
      // Iridescent twilight-purple & mint butterfly (evoking the butterfly effect poster)
      outerGlow: 'rgba(84, 199, 138, 0.55)',
      wingOuter: '#61d496',
      wingMid: '#8f2cd4',
      wingInner: '#3e0869',
      rim: '#780abd',
      vein: 'rgba(233, 255, 241, 0.85)',
      dot: '#e9fff1',
      trail: 'rgba(110, 212, 158, ',
    },
  ];

  const BUTTERFLY_COUNT = 4;
  const butterflies = [];

  function spawnButterfly(i) {
    const angle = Math.random() * Math.PI * 2;
    const baseSpeed = 0.45 + Math.random() * 0.55;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      angle: angle,
      baseSpeed: baseSpeed,
      size: 20 + Math.random() * 18,
      flapPhase: Math.random() * Math.PI * 2,
      flapSpeed: 0.1 + Math.random() * 0.05,
      dartEnergy: 0,
      wanderPhase: Math.random() * Math.PI * 2,
      style: BUTTERFLY_STYLES[i % BUTTERFLY_STYLES.length],
    };
  }

  for (let i = 0; i < BUTTERFLY_COUNT; i++) {
    butterflies.push(spawnButterfly(i));
  }

  function addSparkles(x, y, count, boostSpeed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 1.8) * (boostSpeed || 1);
      sparkles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 1.4 + Math.random() * 2.4,
        alpha: 0.9,
        decay: 0.017 + Math.random() * 0.018,
        color: Math.random() > 0.42 ? '#780abd' : '#ffffff',
      });
    }
  }

  function triggerBurst(x, y) {
    ripples.push({
      x,
      y,
      r: 8,
      maxR: 155,
      alpha: 0.68,
    });
    addSparkles(x, y, 14, 1.35);

    butterflies.forEach((b) => {
      const dx = b.x - x;
      const dy = b.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 260) {
        const force = (1 - dist / 260) * 5.2 + 1.8;
        const pushAngle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.45;
        b.vx = Math.cos(pushAngle) * force;
        b.vy = Math.sin(pushAngle) * force;
        b.dartEnergy = Math.min(1, b.dartEnergy + 0.95);
        addSparkles(b.x, b.y, 7, 1.0);
      }
    });
  }

  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
    if (Math.random() < 0.25 && !prefersReduced) {
      sparkles.push({
        x: e.clientX + (Math.random() - 0.5) * 10,
        y: e.clientY + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4 - 0.2,
        r: 1.3 + Math.random() * 1.6,
        alpha: 0.6,
        decay: 0.025,
        color: Math.random() > 0.45 ? '#780abd' : '#ffffff',
      });
    }
  });

  window.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  window.addEventListener('pointerdown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    triggerBurst(e.clientX, e.clientY);
  });

  function drawButterfly(b) {
    const flap = Math.sin(b.flapPhase);
    const wingScaleX = 0.34 + 0.66 * Math.abs(flap);
    const s = b.size;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle + Math.PI / 2);

    ctx.shadowColor = b.style.outerGlow;
    ctx.shadowBlur = 18 + b.dartEnergy * 10;

    for (let side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * wingScaleX, 1);

      // Upper Wing
      const gradUpper = ctx.createRadialGradient(s * 0.32, -s * 0.2, s * 0.06, s * 0.45, -s * 0.25, s * 1.05);
      gradUpper.addColorStop(0, b.style.wingInner);
      gradUpper.addColorStop(0.55, b.style.wingMid);
      gradUpper.addColorStop(1, b.style.wingOuter);

      ctx.beginPath();
      ctx.moveTo(0, -s * 0.12);
      ctx.bezierCurveTo(s * 0.36, -s * 0.98, s * 1.24, -s * 0.78, s * 0.96, -s * 0.04);
      ctx.bezierCurveTo(s * 0.82, s * 0.22, s * 0.32, s * 0.18, 0, s * 0.08);
      ctx.closePath();
      ctx.fillStyle = gradUpper;
      ctx.globalAlpha = 0.9;
      ctx.fill();

      ctx.strokeStyle = b.style.rim;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.85;
      ctx.stroke();

      // Lower Wing (swallowtail scallop)
      const gradLower = ctx.createRadialGradient(s * 0.24, s * 0.36, s * 0.05, s * 0.34, s * 0.45, s * 0.78);
      gradLower.addColorStop(0, b.style.wingInner);
      gradLower.addColorStop(0.6, b.style.wingMid);
      gradLower.addColorStop(1, b.style.wingOuter);

      ctx.beginPath();
      ctx.moveTo(0, s * 0.08);
      ctx.bezierCurveTo(s * 0.52, s * 0.14, s * 0.86, s * 0.58, s * 0.46, s * 0.84);
      ctx.bezierCurveTo(s * 0.36, s * 0.98, s * 0.22, s * 0.88, s * 0.18, s * 0.68);
      ctx.bezierCurveTo(s * 0.1, s * 0.56, s * 0.03, s * 0.36, 0, s * 0.22);
      ctx.closePath();
      ctx.fillStyle = gradLower;
      ctx.globalAlpha = 0.86;
      ctx.fill();
      ctx.stroke();

      // Delicate neural wing veins
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(s * 0.08, -s * 0.04);
      ctx.quadraticCurveTo(s * 0.48, -s * 0.48, s * 0.78, -s * 0.34);
      ctx.moveTo(s * 0.08, s * 0.04);
      ctx.quadraticCurveTo(s * 0.46, -s * 0.05, s * 0.74, -s * 0.04);
      ctx.moveTo(s * 0.06, s * 0.16);
      ctx.quadraticCurveTo(s * 0.34, s * 0.38, s * 0.42, s * 0.64);
      ctx.strokeStyle = b.style.vein;
      ctx.lineWidth = 1.05;
      ctx.globalAlpha = 0.8;
      ctx.stroke();

      // Wing-spot synapse dots
      ctx.fillStyle = b.style.dot;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(s * 0.72, -s * 0.28, s * 0.055, 0, Math.PI * 2);
      ctx.arc(s * 0.38, s * 0.56, s * 0.045, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Body & Antennae
    ctx.shadowBlur = 6;
    ctx.shadowColor = 'rgba(120, 10, 189, 0.45)';
    ctx.fillStyle = '#530784';
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.06, s * 0.075, s * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#780abd';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-s * 0.02, -s * 0.24);
    ctx.quadraticCurveTo(-s * 0.16, -s * 0.48, -s * 0.24, -s * 0.54);
    ctx.moveTo(s * 0.02, -s * 0.24);
    ctx.quadraticCurveTo(s * 0.16, -s * 0.48, s * 0.24, -s * 0.54);
    ctx.stroke();

    ctx.restore();
  }

  let t = 0;
  function animate() {
    t += 0.016;
    ctx.clearRect(0, 0, width, height);

    // 1. Subtle Neural Constellation Network
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (!prefersReduced) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x = width + 20;
        if (n.x > width + 20) n.x = -20;
        if (n.y < -20) n.y = height + 20;
        if (n.y > height + 20) n.y = -20;
      }

      for (let j = i + 1; j < nodes.length; j++) {
        const m = nodes[j];
        const d = Math.hypot(n.x - m.x, n.y - m.y);
        if (d < 165) {
          const alpha = (1 - d / 165) * 0.15;
          ctx.strokeStyle = `rgba(120, 10, 189, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
        }
      }

      if (pointer.active) {
        const dp = Math.hypot(n.x - pointer.x, n.y - pointer.y);
        if (dp < 175) {
          const alpha = (1 - dp / 175) * 0.34;
          ctx.strokeStyle = `rgba(120, 10, 189, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }

      const pulse = 0.4 + 0.45 * Math.sin(t * 2 + n.phase);
      ctx.fillStyle = n.color;
      ctx.globalAlpha = pulse * 0.42;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 2. Click/Tap Ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 3.8;
      rp.alpha *= 0.94;
      if (rp.alpha < 0.02 || rp.r > rp.maxR) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(120, 10, 189, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = '#e9fff1';
      ctx.shadowBlur = 12;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r * 0.68, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(74, 196, 130, ${(rp.alpha * 0.7).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Dreamy Mist Trails
    for (let i = trails.length - 1; i >= 0; i--) {
      const tr = trails[i];
      tr.alpha -= 0.018;
      tr.r += 0.25;
      if (tr.alpha <= 0) {
        trails.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(tr.x, tr.y, 0, tr.x, tr.y, tr.r);
      g.addColorStop(0, tr.colorPrefix + (tr.alpha * 0.34).toFixed(3) + ')');
      g.addColorStop(1, tr.colorPrefix + '0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Update & Draw Butterflies
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      if (!prefersReduced) {
        b.wanderPhase += 0.024;
        b.vx += Math.cos(b.wanderPhase) * 0.018;
        b.vy += Math.sin(b.wanderPhase * 1.15) * 0.018;

        if (pointer.active) {
          const dx = b.x - pointer.x;
          const dy = b.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 1) {
            const push = (1 - dist / 130) * 0.24;
            b.vx += (dx / dist) * push;
            b.vy += (dy / dist) * push;
            b.dartEnergy = Math.min(1, b.dartEnergy + 0.06);
          }
        }

        const speed = Math.hypot(b.vx, b.vy);
        const maxSpeed = b.baseSpeed + b.dartEnergy * 4.4;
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
        b.angle += diff * 0.1;

        b.flapPhase += b.flapSpeed + b.dartEnergy * 0.26;

        const pad = b.size * 2.2;
        if (b.x < -pad) b.x = width + pad;
        if (b.x > width + pad) b.x = -pad;
        if (b.y < -pad) b.y = height + pad;
        if (b.y > height + pad) b.y = -pad;

        if (Math.random() < 0.22 + b.dartEnergy * 0.55) {
          trails.push({
            x: b.x - Math.cos(b.angle) * b.size * 0.35,
            y: b.y - Math.sin(b.angle) * b.size * 0.35,
            r: b.size * 0.38,
            alpha: 0.4 + b.dartEnergy * 0.35,
            colorPrefix: b.style.trail,
          });
        }
      }

      drawButterfly(b);
    }

    // 5. Sparkles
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
      ctx.shadowColor = 'rgba(120, 10, 189, 0.45)';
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
