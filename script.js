/* ============================================================
   FLOWER GIFT — DIGITAL FLOWER ANIMATION ENGINE
   ============================================================
   Flow:
   1. Hero: closed envelope with "Tap to open"
   2. Click → envelope opens (flap lifts)
   3. Flowers explode outward in concentric circular waves
   4. Each flower spins on its own axis
   5. Flowers fade downward to reveal the final section (no scroll)
   6. Final section appears with tulip bouquet + pinned note
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Digital Flower Image Sources ---------- */
  const FLOWER_IMAGES = [
    "digital-flower-1.png",
    "digital-flower-2.png",
    "digital-flower-3.png",
    "digital-flower-4.png",
    "digital-flower-5.png",
    "digital-flower-6.png",
    "digital-flower-7.png"
  ];

  /* ---------- Preload all flower images ---------- */
  const loadedImages = [];
  let imagesLoaded = 0;

  function preloadImages(callback) {
    FLOWER_IMAGES.forEach((src) => {
      const img = new Image();
      img.onload = () => {
        imagesLoaded++;
        if (imagesLoaded === FLOWER_IMAGES.length) callback();
      };
      img.onerror = () => {
        imagesLoaded++;
        if (imagesLoaded === FLOWER_IMAGES.length) callback();
      };
      img.src = src;
      loadedImages.push(img);
    });
  }

  /* ---------- Utility ---------- */
  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInQuad(t) {
    return t * t;
  }

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  /* ---------- DOM Refs ---------- */
  const hero = document.getElementById("hero");
  const heroTitle = document.getElementById("hero-title");
  const envelopeWrapper = document.getElementById("envelope-wrapper");
  const openText = document.getElementById("open-text");
  const flowerCanvas = document.getElementById("flower-canvas");
  const ctx = flowerCanvas.getContext("2d");
  const finalSection = document.getElementById("final-section");
  const bouquetWrapper = document.getElementById("bouquet-wrapper");
  const pinnedNoteWrapper = document.getElementById("pinned-note-wrapper");
  const finalPetalsContainer = document.getElementById("final-petals");

  let hasOpened = false;
  let animationId = null;

  /* ---------- Canvas sizing ---------- */
  function resizeCanvas() {
    flowerCanvas.width = window.innerWidth;
    flowerCanvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  /* ---------- Ambient floating dots ---------- */
  function createAmbientDots() {
    const container = document.getElementById("ambient-particles");
    for (let i = 0; i < 20; i++) {
      const dot = document.createElement("div");
      dot.className = "ambient-dot";
      const size = random(3, 8);
      const colors = [
        "rgba(232, 160, 180, 0.3)",
        "rgba(212, 165, 116, 0.2)",
        "rgba(181, 196, 161, 0.25)",
        "rgba(216, 204, 229, 0.25)",
        "rgba(244, 207, 198, 0.3)"
      ];
      dot.style.cssText = `
        width: ${size}px;
        height: ${size}px;
        background: ${pick(colors)};
        left: ${random(5, 95)}%;
        top: ${random(5, 95)}%;
      `;
      container.appendChild(dot);

      gsap.to(dot, {
        opacity: random(0.3, 0.7),
        duration: random(2, 4),
        delay: random(0, 3),
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      gsap.to(dot, {
        y: random(-30, 30),
        x: random(-20, 20),
        duration: random(5, 10),
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: random(0, 2),
      });
    }
  }

  /* ============================================================
     DIGITAL FLOWER PARTICLE SYSTEM (Canvas)
     ============================================================
     Flowers spawn from the envelope center and travel outward
     in concentric circular waves. Each ring expands outward one
     after another, and flowers keep orbiting on their ring radius
     so the motion looks like continuously expanding living circles.
     ============================================================ */

  const flowers = [];
  const RINGS = 24;

  function createFlowers() {
    // Use envelope center as origin — flowers burst from the letter
    const cx = originX;
    const cy = originY;
    // maxRadius must reach the furthest screen corner from the origin
    const corners = [
      Math.sqrt(cx * cx + cy * cy),
      Math.sqrt((flowerCanvas.width - cx) ** 2 + cy ** 2),
      Math.sqrt(cx ** 2 + (flowerCanvas.height - cy) ** 2),
      Math.sqrt((flowerCanvas.width - cx) ** 2 + (flowerCanvas.height - cy) ** 2),
    ];
    const maxRadius = Math.max(...corners) + 120;

    // --- Ring-based flowers (dense concentric circles) ---
    for (let ring = 0; ring < RINGS; ring++) {
      const ringRadius = (maxRadius / RINGS) * (ring + 1);
      const circumference = 2 * Math.PI * ringRadius;
      const flowerSpacing = 45;
      const flowersInRing = Math.max(8, Math.ceil(circumference / flowerSpacing));

      for (let j = 0; j < flowersInRing; j++) {
        const baseAngle = (j / flowersInRing) * Math.PI * 2;
        const angle = baseAngle + random(-0.12, 0.12);

        const r = ringRadius + random(-35, 35);
        const targetX = cx + Math.cos(angle) * r;
        const targetY = cy + Math.sin(angle) * r;

        const size = random(80, 160);

        flowers.push({
          x: cx,
          y: cy,
          targetX: targetX,
          targetY: targetY,
          angle: angle,
          ringRadius: r,
          size: size,
          rotation: random(0, Math.PI * 2),
          spinSpeed: random(0.012, 0.04) * (Math.random() > 0.5 ? 1 : -1),
          orbitSpeed: random(0.1, 0.3) * (Math.random() > 0.5 ? 1 : -1),
          image: pick(loadedImages),
          opacity: 0,
          phase: "waiting",
          ring: ring,
          progress: 0,
          fallSpeed: random(1.2, 3.5),
          delay: ring * 0.10 + random(0, 0.04),
          breatheOffset: random(0, Math.PI * 2),
        });
      }
    }

    // --- Extra scatter flowers to fill any remaining gaps ---
    const scatterCount = 300;
    for (let i = 0; i < scatterCount; i++) {
      const tx = random(-80, flowerCanvas.width + 80);
      const ty = random(-80, flowerCanvas.height + 80);
      const dx = tx - cx;
      const dy = ty - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);
      const size = random(70, 140);
      const virtualRing = Math.min(RINGS - 1, Math.floor((dist / maxRadius) * RINGS));

      flowers.push({
        x: cx,
        y: cy,
        targetX: tx,
        targetY: ty,
        angle: angle,
        ringRadius: dist,
        size: size,
        rotation: random(0, Math.PI * 2),
        spinSpeed: random(0.012, 0.04) * (Math.random() > 0.5 ? 1 : -1),
        orbitSpeed: random(0.1, 0.3) * (Math.random() > 0.5 ? 1 : -1),
        image: pick(loadedImages),
        opacity: 0,
        phase: "waiting",
        ring: virtualRing,
        progress: 0,
        fallSpeed: random(1.2, 3.5),
        delay: virtualRing * 0.10 + random(0, 0.04),
        breatheOffset: random(0, Math.PI * 2),
      });
    }
  }

  /* ---------- Animation State Machine ---------- */
  let animPhase = "idle"; // 'idle' | 'exploding' | 'settled' | 'fading' | 'done'
  let phaseStartTime = 0;
  const EXPLODE_DURATION = 3.2; // seconds for the full circular wave expansion
  const SETTLE_HOLD = 1.8;     // seconds to hold after settling (flowers orbit)
  const FADE_DURATION = 2.8;   // seconds for flowers to fall/fade

  // Origin point — where flowers burst from (the envelope center)
  let originX = 0;
  let originY = 0;

  function startExplosion() {
    // Get the envelope's center on screen
    const rect = envelopeWrapper.getBoundingClientRect();
    originX = rect.left + rect.width / 2;
    originY = rect.top + rect.height / 2;

    animPhase = "exploding";
    phaseStartTime = performance.now() / 1000;
    flowerCanvas.style.display = "block";
    createFlowers();
    animate();
  }

  function animate() {
    const now = performance.now() / 1000;
    const elapsed = now - phaseStartTime;

    ctx.clearRect(0, 0, flowerCanvas.width, flowerCanvas.height);

    if (animPhase === "exploding") {
      let allSettled = true;

      flowers.forEach((f) => {
        const ringDuration = EXPLODE_DURATION - f.delay;
        const t = Math.max(0, Math.min(1, (elapsed - f.delay) / Math.max(0.5, ringDuration)));

        if (t <= 0) {
          allSettled = false;
          return;
        }

        const easedT = easeOutQuart(t);

        // Move from envelope center outward along the angle
        f.x = originX + Math.cos(f.angle) * f.ringRadius * easedT;
        f.y = originY + Math.sin(f.angle) * f.ringRadius * easedT;

        // Fade in quickly
        f.opacity = Math.min(1, easedT * 3);
        // Spin on own axis
        f.rotation += f.spinSpeed;

        // Slight orbit even during explosion for living feel
        f.angle += f.orbitSpeed * 0.01;

        if (t < 1) allSettled = false;
      });

      if (allSettled) {
        animPhase = "settled";
        phaseStartTime = now;
      }
    } else if (animPhase === "settled") {
      // Flowers orbit gently in their ring circles + breathe
      flowers.forEach((f) => {
        // Continuous circular orbit
        f.angle += f.orbitSpeed * 0.008;
        f.x = originX + Math.cos(f.angle) * f.ringRadius;
        f.y = originY + Math.sin(f.angle) * f.ringRadius;

        // Breathing pulse
        const breathe = Math.sin(now * 0.8 + f.breatheOffset) * 4;
        f.x += breathe;
        f.y += Math.cos(now * 0.6 + f.breatheOffset) * 3;

        f.rotation += f.spinSpeed * 0.5;
        f.opacity = 1;
      });

      if (elapsed > SETTLE_HOLD) {
        animPhase = "fading";
        phaseStartTime = now;
        // Fade the hero section behind
        gsap.to(hero, { opacity: 0, duration: 0.8, ease: "power2.inOut" });
      }
    } else if (animPhase === "fading") {
      const fadeProgress = Math.min(1, elapsed / FADE_DURATION);

      flowers.forEach((f) => {
        const individualFade = Math.min(1, (elapsed * f.fallSpeed) / FADE_DURATION);
        const easedFade = easeInQuad(individualFade);

        // Flowers fall downward
        f.y = (originY + Math.sin(f.angle) * f.ringRadius) + easedFade * (flowerCanvas.height * 0.9);
        f.opacity = Math.max(0, 1 - easedFade);
        f.rotation += f.spinSpeed * (1 - easedFade * 0.5);
      });

      // Start revealing final section partway through the fade
      if (fadeProgress > 0.3 && !finalSection.classList.contains("revealing")) {
        finalSection.classList.add("revealing");
        revealFinalSection();
      }

      if (fadeProgress >= 1) {
        animPhase = "done";
        flowerCanvas.style.display = "none";
        return;
      }
    }

    // Draw all flowers
    flowers.forEach((f) => {
      if (f.opacity <= 0) return;

      ctx.save();
      ctx.globalAlpha = f.opacity;
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rotation);

      if (f.image && f.image.complete && f.image.naturalWidth > 0) {
        ctx.drawImage(f.image, -f.size / 2, -f.size / 2, f.size, f.size);
      } else {
        // Fallback: draw a colored circle
        ctx.beginPath();
        ctx.arc(0, 0, f.size / 2, 0, Math.PI * 2);
        ctx.fillStyle = pick(["#e8a0b4", "#f5d5c8", "#d8cce5", "#f2d4d7", "#c9a0dc"]);
        ctx.fill();
      }

      ctx.restore();
    });

    if (animPhase !== "done") {
      animationId = requestAnimationFrame(animate);
    }
  }

  /* ---------- Reveal Final Section ---------- */
  function revealFinalSection() {
    // The final section sits behind the canvas; we make it visible
    finalSection.style.visibility = "visible";

    gsap.to(finalSection, {
      opacity: 1,
      duration: 1.4,
      ease: "power2.out",
    });

    // Bouquet entrance
    gsap.to(bouquetWrapper, {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 1.4,
      delay: 0.3,
      ease: "power3.out",
      onComplete: () => {
        document.querySelector(".bouquet-anim-container").style.animationPlayState = "running";
      },
    });

    // Pinned note entrance
    gsap.to(pinnedNoteWrapper, {
      opacity: 1,
      y: 0,
      duration: 1.2,
      delay: 0.7,
      ease: "power3.out",
      onComplete: () => {
        document.querySelector(".pinned-note-card").style.animationPlayState = "running";
      },
    });

    // Floating petals in final scene
    createFinalPetals();
  }

  /* ---------- Create Final Floating Petals ---------- */
  function createFinalPetals() {
    const petalEmojis = ["🌷", "🌸", "✿", "❀", "🌹"];
    for (let i = 0; i < 15; i++) {
      const petal = document.createElement("span");
      petal.className = "floating-petal";
      petal.textContent = pick(petalEmojis);

      petal.style.left = `${random(2, 98)}%`;
      petal.style.top = `${random(2, 98)}%`;
      petal.style.fontSize = `${random(1, 2)}rem`;

      finalPetalsContainer.appendChild(petal);

      gsap.to(petal, {
        opacity: random(0.15, 0.35),
        duration: random(1, 2),
        delay: 1.2 + i * 0.08,
        ease: "power2.out",
      });

      gsap.to(petal, {
        y: random(-25, 25),
        x: random(-15, 15),
        rotation: random(-30, 30),
        duration: random(4, 8),
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: random(0, 3),
      });
    }
  }

  /* ============================================================
     ENVELOPE OPEN ANIMATION
     ============================================================
     Flow: flap 3D-rotates open → brief pause → flowers start
     bursting from inside the envelope → envelope fades as
     flowers cover it → flowers carpet the screen.
     ============================================================ */
  function startAnimation() {
    if (hasOpened) return;
    hasOpened = true;

    const tl = gsap.timeline();

    // 1. Hide text
    tl.to(openText, {
      opacity: 0,
      y: 10,
      duration: 0.3,
      ease: "power2.in",
    })
      .to(heroTitle, {
        opacity: 0,
        y: -20,
        duration: 0.4,
        ease: "power2.in",
      }, "<")

      // 2. Crossfade to open image
      .to("#envelope-closed", {
        opacity: 0,
        duration: 0.6,
        ease: "power2.inOut",
      })
      .to("#envelope-open", {
        opacity: 1,
        duration: 0.6,
        ease: "power2.inOut",
      }, "<")

      // 3. Brief hold with open envelope showing
      .to({}, { duration: 0.2 })

      // 3. Brief hold with flap open
      .to({}, { duration: 0.4 })

      // 4. Start flower explosion — envelope stays visible
      .add(() => {
        startExplosion();
      })

      // 5. Envelope fades out gradually as flowers cover it
      .to(envelopeWrapper, {
        opacity: 0,
        scale: 0.9,
        duration: 1.5,
        delay: 0.6,
        ease: "power2.inOut",
      });
  }

  /* ---------- Event Listeners ---------- */
  envelopeWrapper.addEventListener("click", startAnimation);
  openText.addEventListener("click", startAnimation);

  /* ---------- Init ---------- */
  preloadImages(() => {
    createAmbientDots();

    // Entrance animation
    gsap.to(heroTitle, {
      opacity: 0.9,
      y: 0,
      duration: 1,
      ease: "power3.out",
      delay: 0.2,
    });

    gsap.fromTo(
      envelopeWrapper,
      { opacity: 0, y: 40, scale: 0.85 },
      { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: "power3.out", delay: 0.4 }
    );

    gsap.to(openText, {
      opacity: 0.7,
      duration: 1,
      ease: "power3.out",
      delay: 0.7,
    });
  });
})();
