/*
  BriefReady ambient rings (burgundy and buttercream theme), playful edition

  Cursor layer (above the page, never blocks clicks)
  - Six detailed rings follow the cursor with a springy lag: a core ring, a jelly ring that wobbles
    when you move fast, a rotating dial with tick marks, spinning HUD arcs, a dotted ring and a
    wide wobbly halo
  - Satellites orbit the rings, some with comet tails, and speed up when you move
  - A sparkle trail follows the cursor, and the rings sprinkle sparkles when you stop
  - Click or tap: three ripples plus a burst of sparkles
  - Press and hold: the rings tighten, shake and pull in sparkles while they charge. Release for a
    shockwave (the longer the hold, the bigger the boom)

  Background layer (behind the page)
  - Ambient ring clusters drift, breathe and lean toward the cursor, with little moons orbiting them
    and some rings drawn as dials
  - Ripples with an echo ring, and an occasional shooting star crossing the sky

  Technical
  - Pointer Events: mouse, trackpad, pen and touch on Windows, macOS, Linux and mobile
  - Time-based motion (same speed at 60, 120 and 144 Hz)
  - Adapts to slower PCs by switching off the fanciest effects if frames get slow
  - Reduced-motion mode keeps calm rings and turns off ripples, particles and comets
*/
(() => {
  const canvas = document.getElementById('ambient-rings-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  // Cursor layer: a second transparent canvas above the page content.
  const topCanvas = document.createElement('canvas');
  topCanvas.setAttribute('aria-hidden', 'true');
  topCanvas.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none;display:block;opacity:.85';
  document.body.appendChild(topCanvas);
  const topCtx = topCanvas.getContext('2d', { alpha: true });
  if (!topCtx) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ringMode = 'landing';
  window.briefReadySetRingMode = (mode) => {
    const nextMode = mode === 'workspace' ? 'workspace' : 'landing';
    if (nextMode === ringMode) return;
    ringMode = nextMode;
    document.querySelector('.ambient-sky')?.classList.toggle('is-workspace', ringMode === 'workspace');
    pointer.down = false; pointer.charge = 0; pointer.seen = false; pointer.lastMove = 0;
    particles.length = 0; ripples.length = 0; comets.length = 0; flashes.length = 0;
    // Clear stale cursor/background frames immediately so a mode switch never flashes old rings.
    ctx.clearRect(0, 0, width, height);
    topCtx.clearRect(0, 0, width, height);
    topCanvas.style.opacity = ringMode === 'workspace' ? '0' : '.85';
  };
  document.querySelector('.ambient-sky')?.classList.remove('is-workspace');
  const TAU = Math.PI * 2;

  // Burgundy and buttercream palette.
  const ROSE = [204, 124, 128];
  const WINE = [146, 54, 82];
  const GOLD = [232, 201, 155];
  const CREAM = [251, 240, 222];
  const PLUM = [112, 38, 66];
  const PAIRS = [
    [ROSE, WINE],
    [GOLD, ROSE],
    [CREAM, PLUM],
    [WINE, GOLD],
    [ROSE, PLUM]
  ];
  const SPARK_COLORS = [GOLD, CREAM, ROSE, GOLD];

  // Read the active theme's ring colours from CSS tokens. The ring animation,
  // pointer behaviour and landing/workspace positioning remain unchanged.
  const readRgb = (token, fallback) => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
    const values = raw.split(',').map(v => Number(v.trim()));
    return values.length === 3 && values.every(Number.isFinite) ? values : fallback;
  };
  const syncRingPalette = () => {
    const palette = [
      ['--ring-rose', ROSE], ['--ring-wine', WINE], ['--ring-gold', GOLD],
      ['--ring-cream', CREAM], ['--ring-plum', PLUM]
    ];
    palette.forEach(([token, target]) => {
      const value = readRgb(token, target);
      target.splice(0, 3, ...value);
    });
  };
  syncRingPalette();
  new MutationObserver(syncRingPalette).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t;
  const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

  const MAX_PARTICLES = 280;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let lastFrame = 0;
  let isRunning = false;
  let clock = 0;
  let frameEma = 1 / 60; // smoothed frame time, used to detect slow machines
  let lowQuality = false;

  const pointer = {
    x: 0,
    y: 0,
    seen: false,
    lastMove: 0,
    lastRippleX: 0,
    lastRippleY: 0,
    lastRippleAt: 0,
    lastTrailX: 0,
    lastTrailY: 0,
    lastTrailAt: 0,
    speed: 0,
    down: false,
    downAt: 0,
    charge: 0
  };

  const followers = [];
  const groups = [];
  const ripples = [];
  const particles = [];
  const comets = [];
  const flashes = [];
  const orbiters = [];

  let cometTimer = random(1.5, 3);
  let idleSparkTimer = 0;
  let suctionCarry = 0;

  /* ---------- setup ---------- */

  function buildFollowers() {
    followers.length = 0;
    const spec = [
      { ease: 0.34, radius: 14, width: 2.0, alpha: 0.95, pair: 0 },
      { ease: 0.20, radius: 30, width: 1.8, alpha: 0.80, pair: 1 },
      { ease: 0.125, radius: 50, width: 1.6, alpha: 0.64, pair: 0 },
      { ease: 0.078, radius: 76, width: 1.4, alpha: 0.52, pair: 2 },
      { ease: 0.048, radius: 108, width: 1.2, alpha: 0.38, pair: 4 },
      { ease: 0.03, radius: 146, width: 1.0, alpha: 0.26, pair: 3 }
    ];
    for (const s of spec) followers.push({ x: width / 2, y: height / 2, ...s });

    // Satellites: ring index, angular speed, colour, size, tail length, sparkle shape.
    orbiters.length = 0;
    orbiters.push(
      { ring: 1, speed: 2.6, angle: 0.5, color: ROSE, size: 2.6, tail: 0, star: false },
      { ring: 2, speed: -3.4, angle: 2.4, color: GOLD, size: 2.1, tail: 0, star: false },
      { ring: 3, speed: -1.7, angle: 4.0, color: GOLD, size: 3.0, tail: 8, star: false },
      { ring: 4, speed: 1.25, angle: 1.2, color: CREAM, size: 4.6, tail: 0, star: true },
      { ring: 5, speed: -0.9, angle: 3.3, color: ROSE, size: 3.2, tail: 10, star: false }
    );
  }

  function buildGroups() {
    groups.length = 0;

    // Place ambient ring clusters in a loose, evenly spaced grid instead of
    // scattering large clusters randomly (which can pile up in one area).
    const mobile = width < 700;
    const cols = mobile ? 2 : 3;
    const rows = mobile ? 3 : 2;
    const count = mobile ? 4 : 6;
    const cellW = width / cols;
    const cellH = height / rows;

    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      // Keep each cluster comfortably inside its own cell with modest drift.
      const fx = clamp((col + 0.5 + random(-0.19, 0.19)) / cols, 0.12, 0.88);
      const fy = clamp((row + 0.5 + random(-0.17, 0.17)) / rows, 0.12, 0.88);
      groups.push({
        fx,
        fy,
        rings: Math.floor(random(2, 4)),
        baseR: random(20, 34),
        gap: random(12, 18),
        amp: Math.min(random(9, 25), Math.min(cellW, cellH) * 0.055),
        speed: random(0.025, 0.075),
        breathe: random(0.22, 0.48),
        phase: random(0, TAU),
        depth: random(0.008, 0.026),
        pair: i % PAIRS.length,
        dashed: Math.random() < 0.32,
        dial: Math.random() < 0.2,
        moonSpeed: random(0.2, 0.48) * (Math.random() < 0.5 ? -1 : 1),
        dashSpeed: random(3, 8) * (Math.random() < 0.5 ? -1 : 1),
        alpha: random(0.10, 0.19)
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    topCanvas.width = canvas.width;
    topCanvas.height = canvas.height;
    topCanvas.style.width = `${width}px`;
    topCanvas.style.height = `${height}px`;
    topCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!followers.length) buildFollowers();
    buildGroups();
  }

  /* ---------- drawing helpers ---------- */

  function ringGradient(c, x, y, r, pair, alpha) {
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, rgba(PAIRS[pair][0], alpha));
    g.addColorStop(1, rgba(PAIRS[pair][1], alpha));
    return g;
  }

  // Plain, dashed (ticks or dots) ring.
  function strokeRing(x, y, r, lineWidth, pair, alpha, c = ctx, dash = null, offset = 0, cap = 'butt') {
    if (alpha <= 0.005 || r <= 0.5) return;
    c.strokeStyle = ringGradient(c, x, y, r, pair, alpha);
    c.lineWidth = lineWidth;
    c.lineCap = cap;
    if (dash) {
      c.setLineDash(dash);
      c.lineDashOffset = offset;
    }
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    if (dash) {
      c.setLineDash([]);
      c.lineDashOffset = 0;
    }
    c.lineCap = 'butt';
  }

  // Dial: a ring of short radial tick marks.
  function strokeTicks(x, y, r, count, tickLen, pair, alpha, offset, c) {
    const circumference = TAU * r;
    const gap = Math.max(1, circumference / count - 1.3);
    strokeRing(x, y, r, tickLen, pair, alpha, c, [1.3, gap], offset);
  }

  function strokeArc(x, y, r, a0, a1, lineWidth, pair, alpha, c) {
    if (alpha <= 0.005) return;
    c.strokeStyle = ringGradient(c, x, y, r, pair, alpha);
    c.lineWidth = lineWidth;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y, r, a0, a1);
    c.stroke();
    c.lineCap = 'butt';
  }

  // Jelly ring: a circle whose edge ripples. amp is the wobble size in pixels.
  function strokeWobble(x, y, r, amp, freq, phase, lineWidth, pair, alpha, c) {
    if (alpha <= 0.005) return;
    if (amp < 0.2 || lowQuality) {
      strokeRing(x, y, r, lineWidth, pair, alpha, c);
      return;
    }
    const seg = 56;
    c.strokeStyle = ringGradient(c, x, y, r, pair, alpha);
    c.lineWidth = lineWidth;
    c.beginPath();
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      const rr = r + amp * Math.sin(a * freq + phase) + amp * 0.45 * Math.sin(a * (freq + 2) - phase * 1.3);
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.stroke();
  }

  // Four-point twinkling star with a soft glow.
  function drawSparkle(c, x, y, s, color, alpha) {
    if (alpha <= 0.01 || s <= 0.3) return;
    c.fillStyle = rgba(color, alpha * 0.22);
    c.beginPath();
    c.arc(x, y, s * 1.15, 0, TAU);
    c.fill();
    c.fillStyle = rgba(color, alpha);
    c.beginPath();
    c.moveTo(x, y - s);
    c.quadraticCurveTo(x, y, x + s, y);
    c.quadraticCurveTo(x, y, x, y + s);
    c.quadraticCurveTo(x, y, x - s, y);
    c.quadraticCurveTo(x, y, x, y - s);
    c.fill();
  }

  function drawDot(c, x, y, s, color, alpha) {
    if (alpha <= 0.01 || s <= 0.2) return;
    c.fillStyle = rgba(color, alpha * 0.25);
    c.beginPath();
    c.arc(x, y, s * 2.2, 0, TAU);
    c.fill();
    c.fillStyle = rgba(color, alpha);
    c.beginPath();
    c.arc(x, y, s, 0, TAU);
    c.fill();
  }

  /* ---------- spawners ---------- */

  function addRipple(x, y, maxR, duration, delay = 0, pair = 0) {
    if (reduceMotion.matches) return;
    ripples.push({ x, y, maxR, duration, age: -delay, pair });
    if (ripples.length > 52) ripples.shift();
  }

  function addParticle(p) {
    if (reduceMotion.matches) return;
    if (particles.length > MAX_PARTICLES) particles.splice(0, 20);
    particles.push(p);
  }

  function addSpark(x, y, vx, vy, opts = {}) {
    addParticle({
      x, y, vx, vy,
      age: 0,
      life: opts.life || random(0.7, 1.3),
      size: opts.size || random(3, 6.5),
      color: opts.color || SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
      drag: opts.drag === undefined ? 1.6 : opts.drag,
      gravity: opts.gravity === undefined ? 18 : opts.gravity,
      star: opts.star === undefined ? Math.random() < 0.65 : opts.star,
      phase: random(0, TAU),
      alpha: opts.alpha || 0.95
    });
  }

  function burst(x, y, count, minSpeed, maxSpeed) {
    const n = Math.round(count * (lowQuality ? 0.5 : 1));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + random(-0.2, 0.2);
      const sp = random(minSpeed, maxSpeed);
      addSpark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
        life: random(0.7, 1.4),
        size: random(3, 7),
        drag: 2.3,
        gravity: 30
      });
    }
  }

  function spawnComet() {
    const speed = random(520, 760);
    const a = random(2.2, 2.7); // heading down and to the left, in radians
    comets.push({
      x: random(width * 0.25, width * 1.05),
      y: -30,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      len: random(150, 260),
      age: 0
    });
  }

  /* ---------- input ---------- */

  function onPointerMove(event) {
    const now = performance.now();
    const x = event.clientX;
    const y = event.clientY;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;

    if (!pointer.seen) {
      for (const f of followers) {
        f.x = x;
        f.y = y;
      }
      pointer.lastRippleX = x;
      pointer.lastRippleY = y;
      pointer.lastTrailX = x;
      pointer.lastTrailY = y;
    }
    pointer.seen = true; if (ringMode === 'landing') topCanvas.style.opacity = '.85';
    pointer.x = x;
    pointer.y = y;
    pointer.lastMove = now;

    // Expanding ripple every so often while moving.
    if (Math.hypot(x - pointer.lastRippleX, y - pointer.lastRippleY) > 52 && now - pointer.lastRippleAt > 75) {
      addRipple(x, y, random(95, 160), random(1.0, 1.5), 0, Math.floor(random(0, PAIRS.length)));
      pointer.lastRippleX = x;
      pointer.lastRippleY = y;
      pointer.lastRippleAt = now;
    }

    // Sparkle trail.
    const trailDist = Math.hypot(x - pointer.lastTrailX, y - pointer.lastTrailY);
    if (trailDist > (lowQuality ? 30 : 16) && now - pointer.lastTrailAt > 28) {
      const n = trailDist > 60 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        addSpark(x + random(-7, 7), y + random(-7, 7), random(-26, 26), random(-34, 10));
      }
      pointer.lastTrailX = x;
      pointer.lastTrailY = y;
      pointer.lastTrailAt = now;
    }
  }

  function onPointerDown(event) {
    if (event.button !== undefined && event.button > 0) return;
    const x = event.clientX;
    const y = event.clientY;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const now = performance.now();
    pointer.seen = true; if (ringMode === 'landing') topCanvas.style.opacity = '.85';
    pointer.x = x;
    pointer.y = y;
    pointer.lastMove = now;
    pointer.down = true;
    pointer.downAt = now;

    // Instant feedback on every click or tap.
    addRipple(x, y, 150, 1.0, 0, 0);
    addRipple(x, y, 230, 1.3, 0.09, 1);
    addRipple(x, y, 320, 1.7, 0.2, 2);
    burst(x, y, 14, 90, 260);
  }

  function onPointerUp(event) {
    if (!pointer.down) return;
    const now = performance.now();
    const held = (now - pointer.downAt) / 1000;
    const charge = clamp((held - 0.18) / 1.2, 0, 1);
    pointer.down = false;
    pointer.charge = 0;

    if (charge > 0.2 && !reduceMotion.matches) {
      const x = Number.isFinite(event && event.clientX) ? event.clientX : pointer.x;
      const y = Number.isFinite(event && event.clientY) ? event.clientY : pointer.y;
      // Shockwave: bigger rings, bigger sparkle burst and a brief glow flash.
      const waves = 3 + Math.round(charge * 3);
      for (let i = 0; i < waves; i++) {
        addRipple(x, y, 240 + charge * 320 + i * 40, 1.2 + i * 0.12, i * 0.08, i % PAIRS.length);
      }
      burst(x, y, 26 + Math.round(charge * 64), 180, 360 + charge * 360);
      flashes.push({ x, y, age: 0, life: 0.5, size: 200 + charge * 240 });
    }
  }

  function onLeave() {
    pointer.seen = false;
    pointer.down = false;
    pointer.charge = 0;
  }

  /* ---------- background layer ---------- */

  function drawGroups(t) {
    const px = pointer.seen ? pointer.x : width / 2;
    const py = pointer.seen ? pointer.y : height / 2;
    const motion = reduceMotion.matches ? 0.35 : 1;

    for (const grp of groups) {
      let cx = grp.fx * width
        + Math.sin(t * grp.speed * motion + grp.phase) * grp.amp
        - (px - width / 2) * grp.depth;
      let cy = grp.fy * height
        + Math.cos(t * grp.speed * 0.83 * motion + grp.phase * 1.3) * grp.amp * 0.8
        - (py - height / 2) * grp.depth;

      const outer = grp.baseR + grp.rings * grp.gap;
      const dist = Math.hypot(px - cx, py - cy);
      const near = pointer.seen ? clamp(1 - dist / (outer + 150), 0, 1) : 0;

      // Clusters lean toward the cursor when it comes close.
      if (!reduceMotion.matches) {
        cx += (px - cx) * near * 0.035;
        cy += (py - cy) * near * 0.035;
      }

      for (let i = 0; i < grp.rings; i++) {
        const pulse = Math.sin(t * grp.breathe * motion + grp.phase + i * 0.7) * 4;
        const r = grp.baseR + i * grp.gap + pulse + near * (6 + i * 2);
        const fade = 1 - (i / (grp.rings + 1)) * 0.55;
        const alpha = (grp.alpha + near * 0.16) * fade;
        const lineWidth = 0.85 + near * 0.45;

        if (grp.dial && i === grp.rings - 1) {
          // Outer ring of a dial cluster: rotating tick marks.
          strokeRing(cx, cy, r, 0.8, grp.pair, alpha * 0.6);
          strokeTicks(cx, cy, r + 4, 40, 5, grp.pair, alpha * 1.1, t * grp.dashSpeed * 0.5 * motion, ctx);
        } else if (grp.dashed && i % 2 === 1) {
          strokeRing(cx, cy, r, lineWidth, grp.pair, alpha, ctx, [2, 9], t * grp.dashSpeed * motion);
        } else {
          strokeRing(cx, cy, r, lineWidth, grp.pair, alpha);
        }
      }

      // Little moons orbiting the ring cluster; they speed up and glow when the cursor is near.
      if (!lowQuality) {
        const moons = Math.min(2, grp.rings - 1);
        for (let m = 0; m < moons; m++) {
          const ringIndex = m * 2;
          const r = grp.baseR + ringIndex * grp.gap + near * (6 + ringIndex * 2);
          const a = t * grp.moonSpeed * motion * (1 + near * 2.5) * (m ? -1.3 : 1) + grp.phase + m * 2.1;
          drawDot(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.5 + near * 1.6, m ? GOLD : ROSE, 0.4 + near * 0.5);
        }
      }
    }
    ctx.setLineDash([]);
  }

  function drawRipples(dt) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.age += dt;
      if (rp.age < 0) continue;
      const p = rp.age / rp.duration;
      if (p >= 1) {
        ripples.splice(i, 1);
        continue;
      }
      const r = 6 + (rp.maxR - 6) * easeOut(p);
      const alpha = Math.pow(1 - p, 1.6) * 0.62;
      strokeRing(rp.x, rp.y, r, 1.2 + (1 - p) * 1.6, rp.pair, alpha);
      // Thin echo ring trailing just behind the main ripple.
      strokeRing(rp.x, rp.y, r * 0.84, 0.8, (rp.pair + 1) % PAIRS.length, alpha * 0.5);
    }
  }

  function drawComets(dt) {
    if (!reduceMotion.matches && !lowQuality) {
      cometTimer -= dt;
      if (cometTimer <= 0) {
        spawnComet();
        cometTimer = random(2.6, 5.8);
      }
    }
    for (let i = comets.length - 1; i >= 0; i--) {
      const c = comets[i];
      c.age += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.x < -320 || c.y > height + 320 || c.age > 6) {
        comets.splice(i, 1);
        continue;
      }
      const speed = Math.hypot(c.vx, c.vy);
      const tx = c.x - (c.vx / speed) * c.len;
      const ty = c.y - (c.vy / speed) * c.len;
      const g = ctx.createLinearGradient(c.x, c.y, tx, ty);
      g.addColorStop(0, rgba(GOLD, 0.9));
      g.addColorStop(0.4, rgba(ROSE, 0.35));
      g.addColorStop(1, rgba(WINE, 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.lineCap = 'butt';
      drawDot(ctx, c.x, c.y, 2.2, CREAM, 0.95);
    }
  }

  /* ---------- cursor layer ---------- */

  function drawParticles(dt, c) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      const t = p.age / p.life;
      if (p.suck) {
        // Charging sparkles fly into the leading ring.
        const lead = followers[0];
        const k = easeIn(t);
        p.x = lerp(p.sx, lead.x, k);
        p.y = lerp(p.sy, lead.y, k);
      } else {
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      const twinkle = 0.72 + 0.28 * Math.sin(p.age * 16 + p.phase);
      const alpha = Math.pow(1 - t, 1.15) * p.alpha;
      const size = p.size * (1 - 0.35 * t) * twinkle;
      if (p.star) drawSparkle(c, p.x, p.y, size, p.color, alpha);
      else drawDot(c, p.x, p.y, size * 0.45, p.color, alpha);
    }
  }

  function drawFlashes(dt, c) {
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.age += dt;
      const t = f.age / f.life;
      if (t >= 1) {
        flashes.splice(i, 1);
        continue;
      }
      const r = f.size * (0.4 + 0.6 * easeOut(t));
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      g.addColorStop(0, rgba(CREAM, 0.38 * (1 - t)));
      g.addColorStop(0.4, rgba(GOLD, 0.16 * (1 - t)));
      g.addColorStop(1, rgba(WINE, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(f.x, f.y, r, 0, TAU);
      c.fill();
    }
  }

  function drawCursorLayer(dt, t, now) {
    const c = topCtx;
    const calm = reduceMotion.matches;
    let tx;
    let ty;
    if (pointer.seen) {
      tx = pointer.x;
      ty = pointer.y;
    } else {
      // Idle wander (before the first move, or after the cursor leaves the window).
      tx = width * (0.5 + Math.sin(t * 0.33) * 0.3);
      ty = height * (0.5 + Math.cos(t * 0.27) * 0.24);
    }

    // Springy follow.
    const slow = calm ? 0.5 : 1;
    let moved = 0;
    for (const f of followers) {
      const k = 1 - Math.pow(1 - f.ease * slow, dt * 60);
      const ox = f.x;
      const oy = f.y;
      f.x += (tx - f.x) * k;
      f.y += (ty - f.y) * k;
      moved = Math.max(moved, Math.hypot(f.x - ox, f.y - oy));
    }
    const targetSpeed = clamp(moved / Math.max(dt, 0.001) / 1400, 0, 1);
    pointer.speed += (targetSpeed - pointer.speed) * 0.12;

    // Hold to charge.
    const held = pointer.down ? (now - pointer.downAt) / 1000 : 0;
    const charge = pointer.down && !calm ? clamp((held - 0.18) / 1.2, 0, 1) : 0;
    pointer.charge = charge;
    const contract = 1 - 0.36 * charge;
    const jitter = charge * 1.8;
    const wobbleOn = calm ? 0 : 1;
    const idle = !pointer.seen || now - pointer.lastMove > 1500;

    const lead = followers[0];

    // Ring radii for this frame (also used by the satellites).
    const radii = followers.map((f, i) => {
      const breathe = Math.sin(t * 1.6 + i * 0.8) * (idle ? 3.5 : 1.5);
      return (f.radius * (1 + pointer.speed * (0.18 + i * 0.05)) + breathe) * contract;
    });
    const pos = followers.map((f) => ({
      x: f.x + (jitter ? (Math.random() - 0.5) * jitter * 2 : 0),
      y: f.y + (jitter ? (Math.random() - 0.5) * jitter * 2 : 0)
    }));

    // Rings, outermost first.
    const spin = 1 + charge * 3;
    // 5: wide wobbly halo
    // Keep the outer halo almost perfectly circular; only the inner ring gets an organic wobble.
    strokeRing(pos[5].x, pos[5].y, radii[5], followers[5].width,
      followers[5].pair, followers[5].alpha, c);
    // 4: dotted ring
    strokeRing(pos[4].x, pos[4].y, radii[4], 2.4, followers[4].pair, followers[4].alpha + 0.1, c, [0.1, 8.5], -t * 10 * spin, 'round');
    // 3: spinning HUD arcs
    {
      const f = followers[3];
      strokeRing(pos[3].x, pos[3].y, radii[3], 0.8, f.pair, f.alpha * 0.4, c);
      for (let k = 0; k < 3; k++) {
        const a0 = t * 0.8 * spin + (k * TAU) / 3;
        strokeArc(pos[3].x, pos[3].y, radii[3], a0, a0 + 1.15, f.width + 1 + charge * 1.5, f.pair, f.alpha + 0.16, c);
      }
    }
    // 2: dial with tick marks
    {
      const f = followers[2];
      strokeRing(pos[2].x, pos[2].y, radii[2], 0.9, f.pair, f.alpha * 0.55, c);
      strokeTicks(pos[2].x, pos[2].y, radii[2] + 5, 48, 6, f.pair, f.alpha * 0.85, t * 6 * spin, c);
    }
    // 1: jelly ring
    // A subtle, imperfect inner orbit: organic, but never so distorted that it looks broken.
    strokeWobble(pos[1].x, pos[1].y, radii[1], (2.1 + pointer.speed * 2.2) * wobbleOn, 3, t * 2.1,
      followers[1].width, followers[1].pair, followers[1].alpha, c);
    // 0: core ring
    strokeRing(pos[0].x, pos[0].y, radii[0], followers[0].width + charge * 1.2, followers[0].pair, followers[0].alpha, c);

    // Glowing parts use additive blending.
    c.globalCompositeOperation = 'lighter';

    // Satellites orbiting the rings.
    if (!calm) {
      const orbitBoost = 1 + pointer.speed * 2 + charge * 4;
      for (const o of orbiters) {
        o.angle += o.speed * dt * orbitBoost;
        const r = radii[o.ring];
        const cx = pos[o.ring].x;
        const cy = pos[o.ring].y;
        if (o.tail) {
          for (let k = o.tail; k >= 1; k--) {
            const a = o.angle - Math.sign(o.speed) * k * 0.085;
            drawDot(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, o.size * (1 - k / (o.tail + 2)) * 0.9, o.color, 0.5 * (1 - k / (o.tail + 1)));
          }
        }
        const ox = cx + Math.cos(o.angle) * r;
        const oy = cy + Math.sin(o.angle) * r;
        if (o.star) drawSparkle(c, ox, oy, o.size * (0.85 + 0.25 * Math.sin(t * 5 + o.angle)), o.color, 0.95);
        else drawDot(c, ox, oy, o.size, o.color, 0.95);
      }
    }

    // Charging: sparkles get sucked in toward the core.
    if (charge > 0.05 && !lowQuality) {
      suctionCarry += dt * (28 + 80 * charge);
      while (suctionCarry >= 1) {
        suctionCarry -= 1;
        const a = random(0, TAU);
        const r = random(90, 190);
        addParticle({
          suck: true,
          sx: lead.x + Math.cos(a) * r,
          sy: lead.y + Math.sin(a) * r,
          x: lead.x, y: lead.y, vx: 0, vy: 0,
          age: 0, life: random(0.4, 0.75),
          size: random(2.5, 5),
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
          drag: 0, gravity: 0, star: Math.random() < 0.6,
          phase: random(0, TAU), alpha: 0.9
        });
      }
    }

    // When the cursor rests, the rings sprinkle sparkles by themselves.
    if (idle && !calm && !lowQuality) {
      idleSparkTimer -= dt;
      if (idleSparkTimer <= 0) {
        const a = random(0, TAU);
        const r = radii[2] + random(-6, 10);
        addSpark(lead.x + Math.cos(a) * r, lead.y + Math.sin(a) * r, random(-8, 8), random(-22, -6), {
          life: random(1.0, 1.8), size: random(2.5, 5), gravity: -6, drag: 0.8
        });
        idleSparkTimer = random(0.22, 0.5);
      }
    }

    drawParticles(dt, c);
    drawFlashes(dt, c);

    // Glowing core, bigger and brighter while charging.
    const glowR = 34 + charge * 46;
    const glow = c.createRadialGradient(lead.x, lead.y, 0, lead.x, lead.y, glowR);
    glow.addColorStop(0, rgba(ROSE, 0.3 + charge * 0.32));
    glow.addColorStop(0.5, rgba(WINE, 0.14 + charge * 0.12));
    glow.addColorStop(1, rgba(WINE, 0));
    c.fillStyle = glow;
    c.beginPath();
    c.arc(lead.x, lead.y, glowR, 0, TAU);
    c.fill();

    c.fillStyle = rgba(CREAM, 0.95);
    c.beginPath();
    c.arc(lead.x, lead.y, 2.4 + charge * 1.8, 0, TAU);
    c.fill();

    c.globalCompositeOperation = 'source-over';
  }

  /* ---------- main loop ---------- */

  let lastRingTheme = '';
  function syncRingTheme() {
    const theme = document.documentElement.dataset.theme || 'burgundy';
    if (theme === lastRingTheme) return;
    lastRingTheme = theme;
    const palettes = {
      burgundy: { rose:[204,124,128], wine:[146,54,82], gold:[232,201,155], cream:[251,240,222], plum:[112,38,66] },
      sky: { rose:[120,185,221], wine:[57,141,189], gold:[22,52,75], cream:[234,245,252], plum:[199,229,245] },
      pink: { rose:[230,169,192], wine:[198,109,145], gold:[75,38,56], cream:[255,240,244], plum:[166,111,145] },
      crimson: { rose:[224,90,99], wine:[181,47,67], gold:[224,161,106], cream:[255,241,240], plum:[104,30,43] }
    };
    const p = palettes[theme] || palettes.burgundy;
    ROSE.splice(0,3,...p.rose); WINE.splice(0,3,...p.wine); GOLD.splice(0,3,...p.gold);
    CREAM.splice(0,3,...p.cream); PLUM.splice(0,3,...p.plum);
  }

  function animate(timestamp) {
    syncRingTheme();
    if (!isRunning) return;
    const now = Number.isFinite(timestamp) ? timestamp : performance.now();
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 1 / 60;
    lastFrame = now;
    clock += dt;

    // Slower PCs: drop the fanciest effects if frames stay long, bring them back when it recovers.
    frameEma += (dt - frameEma) * 0.04;
    if (!lowQuality && frameEma > 0.03) lowQuality = true;
    else if (lowQuality && frameEma < 0.021) lowQuality = false;

    ctx.clearRect(0, 0, width, height);
    topCtx.clearRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'lighter';
    if (ringMode === 'landing') {
      drawGroups(clock); drawRipples(dt); drawComets(dt);
      drawCursorLayer(dt, clock, now);
    } else {
      // Demo-only cursor motif: fixed at the exact centre of the viewport.
      // The cursor-following animation is completely disabled outside the landing page.
      // Concentric rings and short orbital arcs rotate slowly in place.
      const cx = width * 0.5;
      const cy = height * 0.5;
      const scale = Math.min(1, Math.max(0.72, Math.min(width, height) / 760));
      const rings = [
        { r: 30, color: rgba(ROSE,0.24), width: 1.1 },
        { r: 48, color: rgba(GOLD,0.19), width: 1 },
        { r: 68, color: rgba(ROSE,0.15), width: 0.9 },
        { r: 91, color: rgba(GOLD,0.11), width: 0.8 }
      ];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      rings.forEach((ring, i) => {
        ctx.save();
        ctx.rotate(clock * (i % 2 ? -0.075 : 0.055) + i * 0.4);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.width;
        ctx.beginPath();
        ctx.arc(0, 0, ring.r, i * 0.48, i * 0.48 + Math.PI * (1.62 + i * 0.08));
        ctx.stroke();
        ctx.restore();
      });
      // Fine orbital ticks on the outer ring add detail without distracting from content.
      ctx.save();
      ctx.rotate(clock * 0.035);
      ctx.strokeStyle = rgba(GOLD,0.14);
      ctx.lineWidth = 0.8;
      for (let n = 0; n < 36; n++) {
        const a = (Math.PI * 2 * n) / 36;
        const inner = n % 3 === 0 ? 101 : 105;
        const outer = 109;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = rgba(CREAM,0.55);
      ctx.beginPath();
      ctx.arc(0, 0, 2.1, 0, TAU);
      ctx.fill();
      ctx.restore();
      topCtx.clearRect(0, 0, width, height);
    }
    ctx.globalCompositeOperation = 'source-over';

    raf = requestAnimationFrame(animate);
  }

  function start() {
    if (isRunning || document.visibilityState === 'hidden') return;
    isRunning = true;
    lastFrame = 0;
    raf = requestAnimationFrame(animate);
  }

  function stop() {
    isRunning = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function init() {
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Pointer Events cover mouse, trackpad, pen and touch. Older browsers fall back to mouse/touch.
    if (window.PointerEvent) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      window.addEventListener('pointercancel', onLeave, { passive: true });
    } else {
      window.addEventListener('mousemove', onPointerMove, { passive: true });
      window.addEventListener('mousedown', onPointerDown, { passive: true });
      window.addEventListener('mouseup', onPointerUp, { passive: true });
      window.addEventListener('touchmove', (e) => e.touches[0] && onPointerMove(e.touches[0]), { passive: true });
      window.addEventListener('touchstart', (e) => e.touches[0] && onPointerDown(e.touches[0]), { passive: true });
      window.addEventListener('touchend', () => onPointerUp(null), { passive: true });
    }
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        pointer.down = false;
        stop();
      } else {
        start();
      }
    });
    start();
  }

  init();
})();
