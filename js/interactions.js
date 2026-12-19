/* ============================================================
   A WINTER GOODBYE — Interactions & Web Audio Soundscape
   Includes:
   - Optional Web Audio winter ambience (OFF by default)
   - Cinematic movie opening & personalized name reveal
   - 3D gift box opening + spark bursts
   - Final farewell trigger + Three Glowing Stars surprise
   - Desktop mouse-following gentle aura
   ============================================================ */

(function () {
  "use strict";

  const SESSION_AUDIO_KEY = "winter_farewell_audio_enabled";

  /* ----------------------------------------------------------
     1. WEB AUDIO WINTER SOUNDSCAPE (Never Autoplays)
     ---------------------------------------------------------- */
  const WinterAudio = (function () {
    let ctx = null;
    let masterGain = null;
    let windSource = null;
    let padNodes = [];
    let chimeTimer = null;
    let isEnabled = false;

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.001;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function startWind() {
      if (!ctx || windSource) return;
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 1.8;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 340;
      filter.Q.value = 0.7;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.09;

      // Subtle breeze LFO
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      source.connect(filter);
      filter.connect(windGain);
      windGain.connect(masterGain);
      source.start();

      windSource = { source: source, lfo: lfo };
    }

    function startPad() {
      if (!ctx || padNodes.length > 0) return;
      // Soft ethereal winter chord (F3, C4, A4, E5)
      const freqs = [174.61, 261.63, 329.63, 440.0];
      freqs.forEach(function (f, idx) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.value = f;
        gain.gain.value = idx === 0 ? 0.04 : 0.018;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 680;

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        osc.start();
        padNodes.push(osc);
      });
    }

    function playChimeNote(freq, delay, volume, duration) {
      if (!ctx || !isEnabled) return;
      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.075, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (duration || 2.4));

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + (duration || 2.4) + 0.1);
    }

    function scheduleAmbientChimes() {
      if (chimeTimer) window.clearInterval(chimeTimer);
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      chimeTimer = window.setInterval(function () {
        if (!isEnabled || document.hidden) return;
        const note = scale[Math.floor(Math.random() * scale.length)];
        playChimeNote(note, 0, 0.032, 3.2);
        if (Math.random() < 0.45) {
          const second = scale[Math.floor(Math.random() * scale.length)];
          playChimeNote(second, 0.48, 0.02, 2.8);
        }
      }, 4200);
    }

    function enable() {
      const audioCtx = ensureContext();
      if (!audioCtx) return false;
      isEnabled = true;
      startWind();
      startPad();
      scheduleAmbientChimes();
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.28, audioCtx.currentTime + 1.2);
      try {
        sessionStorage.setItem(SESSION_AUDIO_KEY, "on");
      } catch (e) {}
      playSparkle();
      return true;
    }

    function disable() {
      isEnabled = false;
      if (ctx && masterGain) {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
      }
      if (chimeTimer) {
        window.clearInterval(chimeTimer);
        chimeTimer = null;
      }
      try {
        sessionStorage.setItem(SESSION_AUDIO_KEY, "off");
      } catch (e) {}
    }

    function playSparkle() {
      if (!isEnabled || !ctx) return;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        playChimeNote(f, i * 0.09, 0.06, 1.8);
      });
    }

    function playFinaleChord() {
      if (!isEnabled || !ctx) return;
      [349.23, 440.0, 523.25, 659.25, 880.0, 1046.5].forEach(function (f, i) {
        playChimeNote(f, i * 0.14, 0.065, 3.6);
      });
    }

    function playSoftBell(pitch) {
      if (!isEnabled || !ctx) return;
      playChimeNote(pitch || 659.25, 0, 0.075, 2.2);
      playChimeNote((pitch || 659.25) * 1.5, 0.12, 0.035, 1.8);
    }

    return {
      enable: enable,
      disable: disable,
      isOn: function () {
        return isEnabled;
      },
      sparkle: playSparkle,
      finale: playFinaleChord,
      bell: playSoftBell,
    };
  })();

  window.WinterAudio = WinterAudio;

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3200);
  }

  window.WinterToast = showToast;

  function updateSoundButton(btn, isOn) {
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(isOn));
    const label = btn.querySelector(".sound-toggle__label");
    const onIcon = btn.querySelector(".icon-sound-on");
    const offIcon = btn.querySelector(".icon-sound-off");
    if (label) label.textContent = isOn ? "Sound On" : "Sound Off";
    if (onIcon) onIcon.style.display = isOn ? "block" : "none";
    if (offIcon) offIcon.style.display = isOn ? "none" : "block";
    btn.setAttribute(
      "aria-label",
      isOn ? "Mute winter ambience" : "Enable winter ambience"
    );
  }

  /* ----------------------------------------------------------
     2. INIT SOUND TOGGLE (Always starts OFF until clicked)
     ---------------------------------------------------------- */
  const soundBtn = document.getElementById("sound-toggle");
  if (soundBtn) {
    updateSoundButton(soundBtn, false);
    soundBtn.addEventListener("click", function () {
      if (WinterAudio.isOn()) {
        WinterAudio.disable();
        updateSoundButton(soundBtn, false);
        showToast("Winter ambience muted.");
      } else {
        const ok = WinterAudio.enable();
        updateSoundButton(soundBtn, ok);
        showToast(
          ok
            ? "Winter ambience gently enabled."
            : "Audio is unavailable in this browser."
        );
      }
    });

    // Respect session preference indicator without forcing blocked autoplay
    try {
      if (sessionStorage.getItem(SESSION_AUDIO_KEY) === "on") {
        const unlockOnce = function () {
          if (!WinterAudio.isOn()) {
            const ok = WinterAudio.enable();
            updateSoundButton(soundBtn, ok);
          }
          document.removeEventListener("pointerdown", unlockOnce);
        };
        document.addEventListener("pointerdown", unlockOnce, { once: true });
      }
    } catch (e) {}
  }

  /* ----------------------------------------------------------
     3. CINEMATIC ENTRANCE & PERSONALIZED NAME REVEAL
     ---------------------------------------------------------- */
  const slides = Array.from(document.querySelectorAll(".cinema-slide"));
  const dotBtns = Array.from(document.querySelectorAll(".cinema-dot-btn"));
  let currentSlide = 0;
  let slideTimer = null;

  function setCinemaSlide(index) {
    currentSlide = (index + slides.length) % slides.length;
    slides.forEach(function (slide, idx) {
      slide.classList.toggle("is-active", idx === currentSlide);
    });
    dotBtns.forEach(function (btn, idx) {
      const active = idx === currentSlide;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  function startCinemaAutoplay() {
    stopCinemaAutoplay();
    slideTimer = window.setInterval(function () {
      if (!document.hidden) {
        setCinemaSlide(currentSlide + 1);
      }
    }, 5200);
  }

  function stopCinemaAutoplay() {
    if (slideTimer) {
      window.clearInterval(slideTimer);
      slideTimer = null;
    }
  }

  dotBtns.forEach(function (btn, idx) {
    btn.addEventListener("click", function () {
      setCinemaSlide(idx);
      WinterAudio.bell([587.33, 659.25, 783.99][idx % 3]);
      startCinemaAutoplay();
    });
  });

  if (slides.length > 0) {
    setCinemaSlide(0);
    startCinemaAutoplay();
  }

  const enterBtn = document.getElementById("enter-memories-btn");
  const replayBtn = document.getElementById("replay-opening-btn");
  const curtain = document.getElementById("cinema-curtain");
  const curtainText = document.getElementById("cinema-curtain-text");
  const cinemaSection = document.getElementById("cinema-sequence");

  function playCinematicTransition() {
    if (window.WinterSnow) {
      window.WinterSnow.intensify(3800);
      window.WinterSnow.burst(
        window.innerWidth * 0.5,
        window.innerHeight * 0.45,
        ["#F5D58B", "#F8FCFF", "#A9DDF5"],
        52
      );
    }

    if (WinterAudio.isOn()) {
      WinterAudio.sparkle();
    }

    if (curtain && curtainText) {
      curtainText.textContent = "Seasons Change. Journeys Continue. Memories Stay Forever.";
      curtain.classList.add("is-active");
      curtain.setAttribute("aria-hidden", "false");

      window.setTimeout(function () {
        if (cinemaSection) {
          cinemaSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        setCinemaSlide(0);
        startCinemaAutoplay();
      }, 650);

      window.setTimeout(function () {
        curtain.classList.remove("is-active");
        curtain.setAttribute("aria-hidden", "true");
      }, 1700);
    } else if (cinemaSection) {
      cinemaSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  if (enterBtn) {
    enterBtn.addEventListener("click", playCinematicTransition);
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
      window.setTimeout(playCinematicTransition, 620);
    });
  }

  /* ----------------------------------------------------------
     4. INTERACTIVE 3D GIFT BOXES
     ---------------------------------------------------------- */
  const giftSlots = Array.from(document.querySelectorAll(".gift-slot"));
  const themeColors = {
    gold: ["#F5D58B", "#FFEAB4", "#F8FCFF"],
    cyan: ["#74D7F2", "#A9DDF5", "#F8FCFF"],
    lavender: ["#C8B9F0", "#F5D58B", "#F8FCFF"],
  };
  const themePitches = {
    gold: 587.33,
    cyan: 659.25,
    lavender: 783.99,
  };

  giftSlots.forEach(function (slot) {
    const boxBtn = slot.querySelector(".gift-box-btn");
    const hintBtn = slot.querySelector(".gift-action-hint");
    const theme = slot.getAttribute("data-theme") || "gold";

    function toggleGift() {
      const opening = !slot.classList.contains("is-open");
      slot.classList.toggle("is-open", opening);

      if (boxBtn) boxBtn.setAttribute("aria-expanded", String(opening));
      if (hintBtn) {
        hintBtn.textContent = opening ? "Close Keepsake" : "Open Memory Box";
        hintBtn.setAttribute("aria-expanded", String(opening));
      }

      if (opening && boxBtn && window.WinterSnow) {
        const rect = boxBtn.getBoundingClientRect();
        window.WinterSnow.burst(
          rect.left + rect.width / 2,
          rect.top + rect.height * 0.35,
          themeColors[theme],
          48
        );
        WinterAudio.bell(themePitches[theme]);
      }
    }

    if (boxBtn) boxBtn.addEventListener("click", toggleGift);
    if (hintBtn) hintBtn.addEventListener("click", toggleGift);
  });

  /* ----------------------------------------------------------
     5. FINAL FAREWELL — Keep the Memories Alive & Three Stars
     ---------------------------------------------------------- */
  const finaleBtn = document.getElementById("keep-memories-btn");
  const starsSurprise = document.getElementById("stars-surprise");
  const starNodes = Array.from(document.querySelectorAll(".star-node"));
  const starWishBox = document.getElementById("star-wish-box");

  const starWishes = {
    sobia:
      "“Sobia Manzoor — May your wisdom, grace, and kindness continue lighting the way for every team you lead.”",
    arsal:
      "“Syed Ali Arsal — May every new road greet you with the same warmth, laughter, and encouragement you gave us.”",
    kawaljot:
      "“Kawaljot Singh — May your horizon stay bright with bold dreams, genuine joy, and unforgettable victories.”",
  };

  function selectStar(node) {
    const key = node.getAttribute("data-star");
    starNodes.forEach(function (n) {
      const active = n === node;
      n.classList.toggle("is-active", active);
      n.setAttribute("aria-pressed", String(active));
    });
    if (starWishBox && starWishes[key]) {
      starWishBox.textContent = starWishes[key];
    }
    if (window.WinterSnow) {
      const rect = node.getBoundingClientRect();
      window.WinterSnow.burst(
        rect.left + rect.width / 2,
        rect.top + 32,
        key === "sobia"
          ? themeColors.gold
          : key === "arsal"
            ? themeColors.cyan
            : themeColors.lavender,
        36
      );
    }
    WinterAudio.bell(
      key === "sobia" ? 587.33 : key === "arsal" ? 659.25 : 783.99
    );
  }

  starNodes.forEach(function (node) {
    node.addEventListener("click", function () {
      selectStar(node);
    });
  });

  if (finaleBtn) {
    finaleBtn.addEventListener("click", function () {
      if (window.WinterSnow) {
        window.WinterSnow.intensify(5600);
        const w = window.innerWidth;
        const h = window.innerHeight;
        window.WinterSnow.burst(w * 0.25, h * 0.42, themeColors.gold, 44);
        window.setTimeout(function () {
          window.WinterSnow.burst(w * 0.5, h * 0.34, themeColors.cyan, 48);
        }, 240);
        window.setTimeout(function () {
          window.WinterSnow.burst(w * 0.75, h * 0.42, themeColors.lavender, 44);
        }, 480);
      }

      WinterAudio.finale();

      if (starsSurprise) {
        starsSurprise.classList.add("is-revealed");
        starsSurprise.setAttribute("aria-hidden", "false");
        window.setTimeout(function () {
          starsSurprise.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 320);
      }

      finaleBtn.textContent = "Send Another Shower of Snow";
      showToast("Three glowing stars now shine for Sobia, Arsal & Kawaljot.");
    });
  }

  /* ----------------------------------------------------------
     6. DESKTOP MOUSE-FOLLOWING SUBTLE GLOW
     ---------------------------------------------------------- */
  const cursorGlow = document.getElementById("cursor-glow");
  const finePointer =
    window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  const reducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (cursorGlow && finePointer && !reducedMotion) {
    let mouseX = -9999;
    let mouseY = -9999;
    let glowX = -9999;
    let glowY = -9999;
    let moved = false;

    window.addEventListener(
      "pointermove",
      function (e) {
        mouseX = e.clientX - 180;
        mouseY = e.clientY - 180;
        if (!moved) {
          moved = true;
          glowX = mouseX;
          glowY = mouseY;
          cursorGlow.classList.add("active");
        }
      },
      { passive: true }
    );

    window.addEventListener("pointerleave", function () {
      cursorGlow.classList.remove("active");
      moved = false;
    });

    function animateGlow() {
      if (moved && !document.hidden) {
        glowX += (mouseX - glowX) * 0.12;
        glowY += (mouseY - glowY) * 0.12;
        cursorGlow.style.transform =
          "translate3d(" + glowX.toFixed(1) + "px, " + glowY.toFixed(1) + "px, 0)";
      }
      window.requestAnimationFrame(animateGlow);
    }
    window.requestAnimationFrame(animateGlow);
  }
})();
