/* ============================================================
   A WINTER GOODBYE — Multi-Layer Canvas Snowfall & Bursts
   Uses requestAnimationFrame, pauses when tab hidden,
   honors prefers-reduced-motion.
   ============================================================ */

(function () {
  "use strict";

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const snowCanvas = document.getElementById("snowfall-canvas");
  const burstCanvas = document.getElementById("burst-canvas");

  if (!snowCanvas || !burstCanvas) return;

  const snowCtx = snowCanvas.getContext("2d");
  const burstCtx = burstCanvas.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let running = true;
  let boostFactor = 1;
  let boostUntil = 0;

  let flakes = [];
  let motes = [];
  let burstParticles = [];

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    snowCanvas.width = Math.floor(width * dpr);
    snowCanvas.height = Math.floor(height * dpr);
    snowCanvas.style.width = width + "px";
    snowCanvas.style.height = height + "px";
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    burstCanvas.width = Math.floor(width * dpr);
    burstCanvas.height = Math.floor(height * dpr);
    burstCanvas.style.width = width + "px";
    burstCanvas.style.height = height + "px";
    burstCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    initParticles();
  }

  function initParticles() {
    const isMobile = width < 640;
    const flakeCount = prefersReduced ? 24 : isMobile ? 65 : 135;
    const moteCount = prefersReduced ? 6 : isMobile ? 12 : 24;

    flakes = [];
    for (let i = 0; i < flakeCount; i++) {
      const layer = Math.random();
      const radius =
        layer < 0.55
          ? random(0.9, 1.8)
          : layer < 0.88
            ? random(1.9, 3.2)
            : random(3.3, 4.9);
      const speedY =
        layer < 0.55
          ? random(0.32, 0.72)
          : layer < 0.88
            ? random(0.68, 1.35)
            : random(1.2, 2.1);

      flakes.push({
        x: random(0, width),
        y: random(0, height),
        r: radius,
        sy: speedY,
        sx: random(-0.28, 0.28),
        wobble: random(0, Math.PI * 2),
        wobbleSpeed: random(0.008, 0.022),
        alpha:
          layer < 0.55
            ? random(0.22, 0.45)
            : layer < 0.88
              ? random(0.42, 0.74)
              : random(0.55, 0.88),
        tint:
          Math.random() < 0.14
            ? "169, 221, 245"
            : Math.random() < 0.06
              ? "200, 185, 240"
              : "248, 252, 255",
      });
    }

    motes = [];
    for (let i = 0; i < moteCount; i++) {
      motes.push({
        x: random(0, width),
        y: random(0, height),
        r: random(1.1, 2.6),
        sy: random(-0.34, -0.1),
        sx: random(-0.18, 0.18),
        phase: random(0, Math.PI * 2),
        alpha: random(0.2, 0.62),
        color:
          Math.random() < 0.65
            ? "245, 213, 139"
            : Math.random() < 0.5
              ? "116, 215, 242"
              : "200, 185, 240",
      });
    }
  }

  function spawnBurst(originX, originY, colorHex, count) {
    const amount = prefersReduced ? 10 : count || 42;
    const palette = Array.isArray(colorHex)
      ? colorHex
      : [colorHex || "#F5D58B", "#F8FCFF", "#A9DDF5"];

    for (let i = 0; i < amount; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(1.2, 6.2);
      burstParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - random(0.8, 2.6),
        r: random(1.5, 4.1),
        life: 1,
        decay: random(0.008, 0.02),
        gravity: random(0.03, 0.075),
        color: palette[Math.floor(Math.random() * palette.length)],
        star: Math.random() < 0.35,
      });
    }
  }

  function drawStar(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.9);
    ctx.lineTo(r * 0.45, -r * 0.45);
    ctx.lineTo(r * 1.9, 0);
    ctx.lineTo(r * 0.45, r * 0.45);
    ctx.lineTo(0, r * 1.9);
    ctx.lineTo(-r * 0.45, r * 0.45);
    ctx.lineTo(-r * 1.9, 0);
    ctx.lineTo(-r * 0.45, -r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function step(now) {
    if (!running) return;

    if (now < boostUntil) {
      boostFactor += (2.8 - boostFactor) * 0.08;
    } else {
      boostFactor += (1 - boostFactor) * 0.03;
    }

    snowCtx.clearRect(0, 0, width, height);

    // Draw Snowflakes
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (!prefersReduced) {
        f.wobble += f.wobbleSpeed;
        f.y += f.sy * boostFactor;
        f.x += f.sx + Math.sin(f.wobble) * 0.36;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = random(0, width);
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;
      }

      const alphaBoost = Math.min(1, f.alpha * (0.85 + 0.15 * boostFactor));
      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fillStyle = "rgba(" + f.tint + ", " + alphaBoost.toFixed(3) + ")";
      snowCtx.fill();
    }

    // Draw Floating Golden & Ice Motes
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (!prefersReduced) {
        m.phase += 0.025;
        m.y += m.sy;
        m.x += m.sx + Math.sin(m.phase) * 0.18;

        if (m.y < -12) {
          m.y = height + 12;
          m.x = random(0, width);
        }
      }

      const pulse = 0.55 + Math.sin(m.phase) * 0.45;
      const a = m.alpha * pulse;
      const grad = snowCtx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.4);
      grad.addColorStop(0, "rgba(" + m.color + ", " + a.toFixed(3) + ")");
      grad.addColorStop(1, "rgba(" + m.color + ", 0)");

      snowCtx.beginPath();
      snowCtx.arc(m.x, m.y, m.r * 3.4, 0, Math.PI * 2);
      snowCtx.fillStyle = grad;
      snowCtx.fill();
    }

    // Draw Burst Particles (Gift boxes, stars, farewell fireworks)
    if (burstParticles.length > 0) {
      burstCtx.clearRect(0, 0, width, height);
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.985;
        p.life -= p.decay;

        if (p.life <= 0) {
          burstParticles.splice(i, 1);
          continue;
        }

        if (p.star) {
          drawStar(burstCtx, p.x, p.y, p.r, p.color, p.life);
        } else {
          burstCtx.save();
          burstCtx.globalAlpha = Math.max(0, p.life);
          burstCtx.fillStyle = p.color;
          burstCtx.beginPath();
          burstCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          burstCtx.fill();
          burstCtx.restore();
        }
      }
    } else {
      burstCtx.clearRect(0, 0, width, height);
    }

    rafId = window.requestAnimationFrame(step);
  }

  function start() {
    if (running && rafId) return;
    running = true;
    rafId = window.requestAnimationFrame(step);
  }

  function stop() {
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.WinterSnow = {
    intensify: function (durationMs) {
      boostUntil = performance.now() + (durationMs || 3200);
    },
    burst: spawnBurst,
    pause: stop,
    resume: start,
  };

  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  resize();
  rafId = window.requestAnimationFrame(step);
})();
