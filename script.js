/**
 * IAN YEN PORTFOLIO — Interactive Motion & Physics Engine
 * Exact recreation of https://leomarlowe.framer.website/ custom Framer components:
 * 1. Theme Manager (Defaults to Dark Mode `#121110` with Light/Dark Toggle)
 * 2. Top Pill Nav Bar (`U(e)`): Scroll-Progress SVG Ring, Spring Hover Pill, Live NYC Clock
 * 3. Interactive GIF Avatar Stage (`wd`): 3D Cursor Tilt, Cycling Speech Bubble, 360° Spin + GIF Cycle
 * 4. Hero Project Dock (`Kt`): Spring Magnification Physics (`translateY` + `scale`) + Preview Popovers
 * 5. Work Cards (`Ot`): Clip-Path Unveil, Scroll Parallax + Cursor Opposition Pan,
 *    Centered-to-Cursor-Following Glass `"View case ↗"` Badge, Character Slot-Machine Titles
 * 6. Tool Dock (`Yt`): macOS-Style Spring Magnification Physics
 * 7. Magnetic Ripple Buttons (`g(e)`): Cursor Pull + Entry-Point Radial Fill + Slot Text
 */

// Immediately preload and decode the Apple Memoji avatars and real photo before DOMContentLoaded
const AVATAR_GIF_VARIANTS = [
  'assets/memoji_about_bust.png?v=202',
  'assets/memoji_hero_sitting_wave.png?v=202',
  'assets/avatar_real_photo.jpg?v=153',
];
const preloadedAvatarGifs = AVATAR_GIF_VARIANTS.map((src) => {
  const img = new Image();
  img.decoding = 'sync';
  img.fetchPriority = 'high';
  img.src = src;
  return img;
});

document.addEventListener('DOMContentLoaded', () => {
  /* ==========================================================================
     1. THEME MANAGER (Default to Light/White Mode) & ON-LOAD REVEAL
     ========================================================================== */
  try {
    localStorage.removeItem('ian-leo-theme');
  } catch (_) {}
  const savedTheme = sessionStorage.getItem('ian-theme-session') || 'light';
  document.body.setAttribute('data-theme', savedTheme);
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-checked', savedTheme === 'dark' ? 'true' : 'false');
  });

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.body.classList.add('is-loaded');
    });
  });

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const root = document.documentElement;
      const current = document.body.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      root.classList.add('theme-changing');
      document.body.setAttribute('data-theme', next);
      document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
        b.setAttribute('aria-checked', next === 'dark' ? 'true' : 'false');
      });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          root.classList.remove('theme-changing');
        });
      });
      try {
        sessionStorage.setItem('ian-theme-session', next);
      } catch (_) {}
    });
  });

  /* ==========================================================================
     2. CHARACTER-BY-CHARACTER SLOT MACHINE TEXT (`[data-slot-chars]`)
     ========================================================================== */
  document.querySelectorAll('[data-slot-chars]').forEach((el) => {
    if (el.dataset.slotInitialized) return;
    el.dataset.slotInitialized = 'true';
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = '';

    [...text].forEach((ch, idx) => {
      const slot = document.createElement('span');
      slot.className = 'char-slot';
      slot.setAttribute('aria-hidden', 'true');

      const track = document.createElement('span');
      track.className = 'char-slot-track';
      track.style.setProperty('--char-index', idx);

      const topChar = document.createElement('span');
      topChar.textContent = ch === ' ' ? '\u00A0' : ch;

      const bottomChar = document.createElement('span');
      bottomChar.textContent = ch === ' ' ? '\u00A0' : ch;

      track.appendChild(topChar);
      track.appendChild(bottomChar);
      slot.appendChild(track);
      el.appendChild(slot);
    });
  });

  /* ==========================================================================
     3. TOP PILL NAV BAR (`U(e)`): SCROLL-PROGRESS RING, SPRING HIGHLIGHT & NYC CLOCK
     ========================================================================== */
  const progressCircle = document.querySelector('.ring-progress');
  const navProgressBar = document.querySelector('.leo-nav-progress-bar');
  const circumference = 2 * Math.PI * 15; // r = 15 => 94.2477

  const updateScrollRing = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const progress = Math.min(1, Math.max(0, scrollTop / docHeight));
    if (progressCircle) {
      const offset = circumference * (1 - progress);
      progressCircle.style.strokeDasharray = `${circumference}`;
      progressCircle.style.strokeDashoffset = `${offset}`;
    }
    if (navProgressBar) {
      navProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  };

  window.addEventListener('scroll', updateScrollRing, { passive: true });
  updateScrollRing();

  // Spring Sliding Nav Highlight Pill
  const nav = document.querySelector('.leo-nav');
  const navHighlight = document.querySelector('.leo-nav-highlight');
  if (nav && navHighlight) {
    let curX = 0;
    let curW = 0;
    let targetX = 0;
    let targetW = 0;
    let velX = 0;
    let velW = 0;
    let isHovered = false;
    let rafId = null;

    const animateNavPill = () => {
      const dt = 0.016;
      const stiffness = 380;
      const damping = 34;

      const forceX = (targetX - curX) * stiffness - velX * damping;
      const forceW = (targetW - curW) * stiffness - velW * damping;
      velX += forceX * dt;
      velW += forceW * dt;
      curX += velX * dt;
      curW += velW * dt;

      navHighlight.style.transform = `translate3d(${curX}px, 0, 0)`;
      navHighlight.style.width = `${Math.max(0, curW)}px`;

      if (
        Math.abs(targetX - curX) > 0.2 ||
        Math.abs(targetW - curW) > 0.2 ||
        Math.abs(velX) > 0.2
      ) {
        rafId = requestAnimationFrame(animateNavPill);
      } else {
        rafId = null;
      }
    };

    let activeNavItem = null;
    let hasPillPosition = false;

    const movePillTo = (item, instant = false) => {
      if (!item) {
        navHighlight.style.opacity = '0';
        hasPillPosition = false;
        return;
      }
      const navRect = nav.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();
      targetX = itemRect.left - navRect.left;
      targetW = itemRect.width;

      if (instant || !hasPillPosition) {
        curX = targetX;
        curW = targetW;
        velX = 0;
        velW = 0;
        navHighlight.style.transform = `translate3d(${curX}px, 0, 0)`;
        navHighlight.style.width = `${Math.max(0, curW)}px`;
        hasPillPosition = true;
      }
      navHighlight.style.opacity = '1';
      if (!rafId) rafId = requestAnimationFrame(animateNavPill);
    };

    const hoverTargets = nav.querySelectorAll('[data-nav-hover]');
    hoverTargets.forEach((item) => {
      item.addEventListener('mouseenter', () => {
        isHovered = true;
        movePillTo(item);
      });
    });

    nav.addEventListener('mouseleave', () => {
      isHovered = false;
      if (activeNavItem) {
        movePillTo(activeNavItem);
      } else {
        navHighlight.style.opacity = '0';
        hasPillPosition = false;
      }
    });

    // Scroll-spy: highlight the active section tab in its hover state while scrolling
    const navSectionPairs = Array.from(nav.querySelectorAll('.leo-nav-link[href^="#"]'))
      .map((link) => {
        const id = link.getAttribute('href').slice(1);
        const section = id && id !== 'top' ? document.getElementById(id) : null;
        return section ? { link, section } : null;
      })
      .filter(Boolean);

    const updateActiveNavSection = () => {
      if (!navSectionPairs.length) return;
      const probeY = window.innerHeight * 0.38;
      const firstRect = navSectionPairs[0].section.getBoundingClientRect();
      const lastRect = navSectionPairs[navSectionPairs.length - 1].section.getBoundingClientRect();

      let matched = null;
      if (firstRect.top <= probeY && lastRect.bottom > probeY) {
        for (const pair of navSectionPairs) {
          if (pair.section.getBoundingClientRect().top <= probeY) {
            matched = pair.link;
          }
        }
      }

      if (matched !== activeNavItem) {
        if (activeNavItem) activeNavItem.classList.remove('active');
        activeNavItem = matched;
        if (activeNavItem) activeNavItem.classList.add('active');
        if (!isHovered) {
          movePillTo(activeNavItem);
        }
      }
    };

    window.addEventListener('scroll', updateActiveNavSection, { passive: true });
    window.addEventListener('resize', () => {
      if (!isHovered && activeNavItem) movePillTo(activeNavItem, true);
    }, { passive: true });
    updateActiveNavSection();
  }

  // Live NYC Time Clock (`America/New_York`)
  const clockEl = document.querySelector('[data-nyc-time]');
  const fullClockEls = document.querySelectorAll('[data-nyc-time-full]');
  const updateClock = () => {
    const now = new Date();
    if (clockEl) {
      try {
        const formatter = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/New_York',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });
        clockEl.textContent = formatter.format(now);
      } catch (e) {
        clockEl.textContent = now.toTimeString().slice(0, 5);
      }
    }
    if (fullClockEls.length) {
      try {
        const fullFormatter = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/New_York',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        });
        const formatted = fullFormatter.format(now);
        fullClockEls.forEach((el) => {
          el.textContent = formatted;
        });
      } catch (e) {
        fullClockEls.forEach((el) => {
          el.textContent = now.toLocaleTimeString();
        });
      }
    }
  };
  updateClock();
  setInterval(updateClock, 1000);

  /* ==========================================================================
     4. ABOUTDEAN HERO AVATAR (`[data-dean-avatar]`) & LEGACY AVATAR STAGE
     ========================================================================== */
  const deanAvatarCard = document.querySelector('[data-dean-avatar]');
  if (deanAvatarCard) {
    const deanAvatarImg = deanAvatarCard.querySelector('.dean-avatar-img');
    const deanAvatars = ['ian-dean-avatar.jpg', 'ian-dean-avatar-alt.jpg'];
    let deanIdx = 0;

    deanAvatarCard.addEventListener('click', () => {
      if (!deanAvatarImg) return;
      deanIdx = (deanIdx + 1) % deanAvatars.length;
      deanAvatarImg.src = deanAvatars[deanIdx];
      deanAvatarCard.animate(
        [
          { transform: 'translateY(-3px) scale(0.92) rotate(-4deg)' },
          { transform: 'translateY(-5px) scale(1.08) rotate(3deg)' },
          { transform: 'translateY(-3px) scale(1.04) rotate(-1.5deg)' },
        ],
        { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    });
  }

  const heroSittingMemoji = document.querySelector('.hero-sitting-memoji');
  let sittingMemojiAppearTimer = null;

  let triggerAvatarExplosionLook = () => {
    if (!heroSittingMemoji) return;
    if (sittingMemojiAppearTimer) {
      clearTimeout(sittingMemojiAppearTimer);
      sittingMemojiAppearTimer = null;
    }

    if (!heroSittingMemoji.classList.contains('is-appeared')) {
      sittingMemojiAppearTimer = setTimeout(() => {
        heroSittingMemoji.classList.add('is-appeared');
        sittingMemojiAppearTimer = null;
      }, 320);
    }
  };
  const avatarStage = document.querySelector('.avatar-stage');
  if (avatarStage) {
    const tiltCard = avatarStage.querySelector('.avatar-tilt-card');
    let isShowingRealPhoto = false;

    // Alternate between the 3D black hoodie avatar and the real image every 3 seconds
    setInterval(() => {
      isShowingRealPhoto = !isShowingRealPhoto;
      avatarStage.classList.toggle('is-teasing-photo', isShowingRealPhoto);
    }, 3000);

    const resetAvatarTilt = () => {
      if (tiltCard) {
        tiltCard.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
      }
    };

    avatarStage.addEventListener('mousemove', (e) => {
      if (!tiltCard) return;
      const rect = avatarStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const rotY = nx * 14;
      const rotX = -ny * 14;
      tiltCard.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg) scale(1.04)`;
    });

    avatarStage.addEventListener('mouseleave', resetAvatarTilt);
  }

  /* ==========================================================================
     5. SPRING MAGNIFICATION DOCKS (`Kt` Hero Project Dock & `Yt` Tool Dock)
        Exact physics from `Kt`: `vel += ((target - v) * 260 - vel * 30) * dt`,
        `translateY(-(v - 1) * 26px) scale(v)`
     ========================================================================== */
  const setupSpringDock = (dockSelector, itemSelector, maxScale = 1.22, liftPx = 26) => {
    const dock = document.querySelector(dockSelector);
    if (!dock) return;
    const items = Array.from(dock.querySelectorAll(itemSelector));
    if (!items.length) return;

    const state = items.map(() => ({ v: 1, target: 1, vel: 0 }));
    let raf = null;

    const step = () => {
      let moving = false;
      const dt = 0.016;
      state.forEach((s, i) => {
        const force = (s.target - s.v) * 260 - s.vel * 30;
        s.vel += force * dt;
        s.v += s.vel * dt;
        const lift = -(s.v - 1) * liftPx;
        items[i].style.transform = `translateY(${lift.toFixed(2)}px) scale(${s.v.toFixed(4)})`;
        if (Math.abs(s.target - s.v) + Math.abs(s.vel) > 0.0005) {
          moving = true;
        }
      });
      if (moving) {
        raf = requestAnimationFrame(step);
      } else {
        raf = null;
      }
    };

    dock.addEventListener('mousemove', (e) => {
      items.forEach((item, i) => {
        const rect = item.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const dist = Math.abs(e.clientX - center);
        const radius = rect.width * 2.3;
        const raw = Math.max(0, 1 - dist / radius);
        const smooth = raw * raw * (3 - 2 * raw); // smoothstep exact match to Kt
        state[i].target = 1 + (maxScale - 1) * smooth;
      });
      if (!raf) raf = requestAnimationFrame(step);
    });

    dock.addEventListener('mouseleave', () => {
      state.forEach((s) => {
        s.target = 1;
      });
      if (!raf) raf = requestAnimationFrame(step);
    });
  };

  setupSpringDock('.hero-project-dock', '.dock-tile', 1.2, 26);
  setupSpringDock('.leo-tool-dock', '.tool-dock-item', 1.32, 20);

  /* ==========================================================================
     6. INTERACTIVE WORK CARDS (`Ot` in leomarlowe.framer.website)
        - Scroll-triggered clip-path unveil (`inset(14% 7% 0% 7% round 24px)`)
        - Vertical scroll parallax (`±22px`) + Magnetic cursor opposition image pan
        - Centered-at-rest (`50% / 50%`) to Cursor-following (`lerp 0.14`) Glass Badge
     ========================================================================== */
  const workCards = Array.from(document.querySelectorAll('.leo-work-card'));

  if (workCards.length) {
    const cardObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = workCards.indexOf(entry.target);
            const delay = idx % 2 === 1 ? 140 : 0;
            setTimeout(() => {
              entry.target.classList.add('is-revealed');
            }, delay);
            cardObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    workCards.forEach((card) => {
      cardObserver.observe(card);

      const cover = card.querySelector('.leo-work-cover');
      const mediaInner = card.querySelector('.leo-work-media-inner');
      const badge = card.querySelector('.leo-work-cursor-badge');
      if (!cover || !mediaInner) return;

      let hovered = false;
      // Normalized badge coordinates (0.5, 0.5 at rest, exact match to Ot)
      let bx = 0.5;
      let by = 0.5;
      let tbx = 0.5;
      let tby = 0.5;
      let cardRaf = null;

      const renderCardMotion = () => {
        bx += (tbx - bx) * 0.14;
        by += (tby - by) * 0.14;

        if (badge) {
          badge.style.left = `${(bx * 100).toFixed(2)}%`;
          badge.style.top = `${(by * 100).toFixed(2)}%`;
          badge.style.transform = `translate(-50%, -50%) scale(${hovered ? 1 : 0.96})`;
        }

        const stillMoving =
          Math.abs(tbx - bx) * 300 + Math.abs(tby - by) * 300 > 0.1;

        if (hovered || stillMoving) {
          cardRaf = requestAnimationFrame(renderCardMotion);
        } else {
          cardRaf = null;
        }
      };

      cover.addEventListener('mouseenter', () => {
        hovered = true;
        if (!cardRaf) cardRaf = requestAnimationFrame(renderCardMotion);
      });

      cover.addEventListener('mousemove', (e) => {
        const rect = cover.getBoundingClientRect();
        tbx = (e.clientX - rect.left) / rect.width;
        tby = (e.clientY - rect.top) / rect.height;
        if (!cardRaf) cardRaf = requestAnimationFrame(renderCardMotion);
      });

      cover.addEventListener('mouseleave', () => {
        hovered = false;
        tbx = 0.5;
        tby = 0.5;
        if (!cardRaf) cardRaf = requestAnimationFrame(renderCardMotion);
      });
    });
  }

  /* ==========================================================================
     7. ACTION & FOOTER BUTTONS (Clean CSS Hover Sheen & Subtle Lift)
     ========================================================================== */
  // Buttons use pure CSS hover transitions (`.leo-magnetic-btn:hover`) for centered, refined motion.

  /* ==========================================================================
     8. INTERACTIVE HOVER-REVEAL PHOTO LENS (About Section)
     ========================================================================== */
  const revealWords = document.querySelectorAll('.hover-reveal-word[data-reveal-img]');
  if (revealWords.length) {
    const lens = document.createElement('div');
    lens.className = 'hover-reveal-lens';
    const lensImg = document.createElement('img');
    lens.appendChild(lensImg);
    document.body.appendChild(lens);

    revealWords.forEach((word) => {
      word.addEventListener('mouseenter', () => {
        const src = word.getAttribute('data-reveal-img');
        if (src) {
          lensImg.src = src;
          lens.classList.add('active');
        }
      });

      word.addEventListener('mousemove', (e) => {
        lens.style.left = `${e.clientX}px`;
        lens.style.top = `${e.clientY - 145}px`;
      });

      word.addEventListener('mouseleave', () => {
        lens.classList.remove('active');
      });
    });
  }

  /* ==========================================================================
     9. SCROLL REVEAL OBSERVER (`.framer-reveal`) & ROCKET TOP-BORDER TORCH FLASH
     ========================================================================== */
  const heroTorchFlash = document.querySelector('.hero-top-torch-flash');
  let rocketTorchScheduled = false;
  let activeRocketTrackRaf = null;

  // True only while the user is still in the hero section (the 1/4-height top torch explosion stays inside the hero section and never bleeds into the work section below)
  const isUserInHeroSection = () => {
    const targetSection = document.querySelector('.hero-viewport-wrap') || document.getElementById('process');
    if (!targetSection) return false;
    const rect = targetSection.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 80;
  };

  const syncHeroTorchBounds = () => {
    if (!heroTorchFlash) return;
    if (!isUserInHeroSection()) {
      heroTorchFlash.classList.remove('is-flashing');
      heroTorchFlash.classList.add('is-outside-hero');
    } else {
      heroTorchFlash.classList.remove('is-outside-hero');
    }
  };
  window.addEventListener('scroll', syncHeroTorchBounds, { passive: true });
  window.addEventListener('resize', syncHeroTorchBounds, { passive: true });
  syncHeroTorchBounds();

  const rocketRelaunchBtns = document.querySelectorAll('[data-rocket-relaunch]');
  let rocketIdleBtnTimer = null;

  // Prepare breakable text pieces in the hero headline & subtitle so they part around the ascending rocket
  const breakableHeroPieces = [];
  document.querySelectorAll('.hero-fraunces-title .hero-hover-word').forEach((wordEl) => {
    const textTarget = wordEl.querySelector('.hero-word-text') || wordEl;
    const nodes = Array.from(textTarget.childNodes);
    if (!nodes.length) return;
    textTarget.innerHTML = '';
    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const rawText = node.textContent || '';
        Array.from(rawText).forEach((ch) => {
          const span = document.createElement('span');
          span.className = 'rocket-breakable-piece is-char';
          span.textContent = ch;
          textTarget.appendChild(span);
          breakableHeroPieces.push(span);
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        node.classList.add('rocket-breakable-piece', 'is-char');
        textTarget.appendChild(node);
        breakableHeroPieces.push(node);
      }
    });
  });

  const subtitleEl = document.querySelector('.hero-subtitle-line');
  if (subtitleEl) {
    const tokens = (subtitleEl.textContent || '').trim().split(/\s+/);
    if (tokens.length > 0) {
      subtitleEl.textContent = '';
      tokens.forEach((tok, idx) => {
        const span = document.createElement('span');
        span.className = 'rocket-breakable-piece is-subword';
        span.textContent = tok;
        subtitleEl.appendChild(span);
        if (idx < tokens.length - 1) {
          subtitleEl.appendChild(document.createTextNode(' '));
        }
        breakableHeroPieces.push(span);
      });
    }
  }

  const resetBreakableHeroPieces = () => {
    breakableHeroPieces.forEach((p) => {
      if (p.classList.contains('is-parting')) {
        p.classList.remove('is-parting');
        p.style.transform = '';
      }
    });
  };

  const setRocketActionState = (inAction) => {
    if (rocketIdleBtnTimer) {
      clearTimeout(rocketIdleBtnTimer);
      rocketIdleBtnTimer = null;
    }
    rocketRelaunchBtns.forEach((btn) => {
      btn.classList.toggle('is-hidden', inAction);
    });
    if (inAction) {
      // Show the rocket launch button next to "Ship" as soon as the 2.3s rocket launch sequence finishes
      rocketIdleBtnTimer = setTimeout(() => {
        rocketRelaunchBtns.forEach((btn) => {
          btn.classList.remove('is-hidden');
        });
        rocketIdleBtnTimer = null;
      }, 2400);
    }
  };

  const aiHeroWord = document.querySelector('.hero-fraunces-title .hero-hover-word.is-ai-word');
  let aiFreezeTimer = null;

  const freezeAiWord = () => {
    if (aiFreezeTimer) {
      clearTimeout(aiFreezeTimer);
      aiFreezeTimer = null;
    }
    if (aiHeroWord) {
      aiHeroWord.classList.remove('is-ai-morphing');
      aiHeroWord.classList.add('is-ai-frozen');
    }
  };

  const startAiWordMorph = () => {
    if (!aiHeroWord) return;
    aiHeroWord.classList.remove('is-ai-frozen', 'is-ai-morphing');
    void aiHeroWord.offsetWidth;
    aiHeroWord.classList.add('is-ai-morphing');
  };

  if (heroTorchFlash) {
    heroTorchFlash.addEventListener('animationend', (e) => {
      if (e.animationName === 'heroTopTorchPulse') {
        freezeAiWord();
      }
    });
  }

  const startRocketTorchTracker = (processSectionEl) => {
    if (!heroTorchFlash || !processSectionEl) return;
    if (activeRocketTrackRaf) {
      cancelAnimationFrame(activeRocketTrackRaf);
      activeRocketTrackRaf = null;
    }
    if (aiFreezeTimer) {
      clearTimeout(aiFreezeTimer);
      aiFreezeTimer = null;
    }
    if (aiHeroWord) {
      aiHeroWord.classList.remove('is-ai-frozen');
    }
    resetBreakableHeroPieces();
    setRocketActionState(true);
    heroTorchFlash.classList.remove('is-flashing');
    syncHeroTorchBounds();

    const rocketEl = processSectionEl.querySelector('.ship-rocket-launch');
    let torchFired = false;
    let pieceCenters = null;

    const triggerHeroTorch = () => {
      if (torchFired) return;
      torchFired = true;
      resetBreakableHeroPieces();
      // Only show the explosion effect if the user has NOT scrolled past the hero section
      if (isUserInHeroSection()) {
        heroTorchFlash.classList.remove('is-outside-hero');
        heroTorchFlash.classList.remove('is-flashing');
        void heroTorchFlash.offsetWidth;
        heroTorchFlash.classList.add('is-flashing');
        triggerAvatarExplosionLook();
        // Activate the word "AI" in its frozen state at the same time as the explosion effect
        freezeAiWord();
      } else {
        heroTorchFlash.classList.remove('is-flashing');
        heroTorchFlash.classList.add('is-outside-hero');
        if (heroSittingMemoji) heroSittingMemoji.classList.add('is-appeared');
        freezeAiWord();
      }
    };

    const startTrack = performance.now();
    const trackRocketArrival = () => {
      if (torchFired) return;
      if (!isUserInHeroSection()) {
        torchFired = true;
        resetBreakableHeroPieces();
        heroTorchFlash.classList.remove('is-flashing');
        if (heroSittingMemoji) heroSittingMemoji.classList.add('is-appeared');
        return;
      }
      const elapsed = performance.now() - startTrack;
      if (rocketEl) {
        const rRect = rocketEl.getBoundingClientRect();

        // While the rocket is ascending (after 2.45s), break/part any hero text pieces in its flight path
        if (elapsed >= 2450 && breakableHeroPieces.length > 0) {
          if (!pieceCenters) {
            pieceCenters = breakableHeroPieces.map((el) => {
              const rect = el.getBoundingClientRect();
              return {
                el,
                cx: rect.left + rect.width * 0.5,
                cy: rect.top + rect.height * 0.5,
              };
            });
          }
          const rx = rRect.left + rRect.width * 0.5;
          const rMidY = rRect.top + rRect.height * 0.42;
          const halfSpanY = 88;
          const maxSpanX = 175;

          for (let i = 0; i < pieceCenters.length; i++) {
            const item = pieceCenters[i];
            const dy = item.cy - rMidY;
            const dx = item.cx - rx;
            if (Math.abs(dy) < halfSpanY && Math.abs(dx) < maxSpanX) {
              const fy = Math.sin((1 - Math.abs(dy) / halfSpanY) * (Math.PI * 0.5));
              const fx = Math.pow(1 - Math.abs(dx) / maxSpanX, 1.3);
              const dir = dx < 0 ? -1 : 1;
              const pushX = dir * (52 * fx + 22) * fy;
              const pushY = -10 * fx * fy;
              const rot = dir * 15 * fx * fy;
              item.el.classList.add('is-parting');
              item.el.style.transform = `translate3d(${pushX.toFixed(1)}px, ${pushY.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
            } else if (item.el.classList.contains('is-parting')) {
              item.el.classList.remove('is-parting');
              item.el.style.transform = '';
            }
          }
        }

        const heroCardEl = document.querySelector('.hero-card-inner');
        const heroTopEdge = heroCardEl ? heroCardEl.getBoundingClientRect().top : 0;
        if (rRect.top <= heroTopEdge + 55 && elapsed > 1100) {
          triggerHeroTorch();
          return;
        }
      }
      if (elapsed < 2600) {
        activeRocketTrackRaf = requestAnimationFrame(trackRocketArrival);
      } else {
        triggerHeroTorch();
      }
    };
    activeRocketTrackRaf = requestAnimationFrame(trackRocketArrival);
  };

  // Relaunch the Ship rocket & left-to-right torch sequence every time the user switches the theme or clicks the rocket icon button
  const relaunchProcessRocket = () => {
    const processSection = document.getElementById('process');
    if (!processSection) return;
    rocketTorchScheduled = true;
    processSection.classList.remove('is-rocket-launched');

    const animatedSelectors = [
      '.leo-process-title',
      '.fold-process-word',
      '.process-hand-arrow',
      '.ship-launch-smoke',
      '.ship-rocket-launch',
      '.rocket-side-booster-left',
      '.rocket-side-booster-right',
    ];
    const animatedEls = processSection.querySelectorAll(animatedSelectors.join(','));
    animatedEls.forEach((el) => {
      el.style.animation = 'none';
    });
    // Force reflow so the browser cleanly restarts all CSS keyframe animations (including ::before and ::after torch sweeps)
    void processSection.offsetWidth;
    animatedEls.forEach((el) => {
      el.style.animation = '';
    });
    processSection.classList.add('is-visible', 'is-rocket-launched');
    startAiWordMorph();

    startRocketTorchTracker(processSection);
  };

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      relaunchProcessRocket();
    });
  });

  rocketRelaunchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      relaunchProcessRocket();
    });
  });

  // Immediately hide the top torch explosion if the user scrolls past the hero section
  window.addEventListener(
    'scroll',
    () => {
      if (heroTorchFlash && !isUserInHeroSection()) {
        heroTorchFlash.classList.remove('is-flashing');
      }
    },
    { passive: true }
  );

  // Auto-launch the rocket & L->R highlight every time the user enters the PROTOTYPE. MEASURE. SHIP. section
  const processSectionEl = document.getElementById('process');
  const processTrayEl = document.querySelector('.leo-process-tray');
  let wasInProcessSection = false;

  const checkAndLaunchProcessRocket = () => {
    if (!processSectionEl || !processTrayEl) return;
    const trayRect = processTrayEl.getBoundingClientRect();
    const opacity = parseFloat(window.getComputedStyle(processSectionEl).opacity || '1');
    const inView = opacity > 0.5 && trayRect.top < window.innerHeight - 20 && trayRect.bottom > 60;

    if (inView && !wasInProcessSection) {
      wasInProcessSection = true;
      relaunchProcessRocket();
    } else if (!inView && wasInProcessSection) {
      wasInProcessSection = false;
      processSectionEl.classList.remove('is-rocket-launched');
    }
  };

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      checkAndLaunchProcessRocket();
    });
  });

  window.addEventListener('scroll', checkAndLaunchProcessRocket, { passive: true });
  window.addEventListener('resize', checkAndLaunchProcessRocket, { passive: true });

  const revealElements = document.querySelectorAll('.framer-reveal');
  if (revealElements.length) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            if (entry.target.id === 'process') {
              checkAndLaunchProcessRocket();
            }
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    revealElements.forEach((el) => revealObs.observe(el));
  }

  /* ==========================================================================
     9B. APPLE iPHONE DUO MOTION SYSTEM (STAGGERED GRIDS, SCROLL DEPTH, NAV MORPH)
     ========================================================================== */
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. StaggeredFadeIn child cascade across all homepage & case study grids (120ms per item)
  const staggerGridSelectors = [
    '.mock-grid-2 > .mock-col',
    '.mock-grid-3 > .mock-col',
    '.mock-grid-4 > .mock-col',
    '.metrics-grid > .metric-card',
    '.principles-grid > .principle-card',
    '.case-meta-grid > .case-meta-item',
    '.hitl-card-masonry .hitl-card-item',
    '.leo-proto-grid > .leo-proto-card'
  ];
  const staggerParents = new Set();
  staggerGridSelectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((child) => {
      if (child.parentElement) staggerParents.add(child.parentElement);
    });
  });

  if (!prefersReducedMotion && staggerParents.size) {
    const staggerObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.querySelectorAll(':scope > .apple-stagger-item').forEach((item) => {
              item.classList.add('is-stagger-in');
            });
            staggerObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    staggerParents.forEach((parent) => {
      const children = Array.from(parent.children);
      children.forEach((child, idx) => {
        child.classList.add('apple-stagger-item');
        child.style.setProperty('--stagger-i', String(Math.min(idx, 5)));
      });
      staggerObs.observe(parent);
    });
  }

  // 2. Continuous scroll-scrubbed subtle scale/depth on major media containers + scrolled nav morph
  const navWrapper = document.querySelector('.leo-nav-wrapper');
  const depthTargets = prefersReducedMotion
    ? []
    : Array.from(
        document.querySelectorAll(
          '.leo-work-cover, .case-hero-stage, .sk-sankey-card, .eval-dataset-card, .gmail-problem-flow'
        )
      );
  depthTargets.forEach((el) => el.classList.add('apple-scroll-depth'));

  let appleScrollRaf = null;
  const updateAppleScroll = () => {
    appleScrollRaf = null;
    if (navWrapper) {
      navWrapper.classList.toggle('is-scrolled', window.scrollY > 48);
    }
    if (!depthTargets.length) return;
    const vh = window.innerHeight || 800;
    for (let i = 0; i < depthTargets.length; i++) {
      const el = depthTargets[i];
      const r = el.getBoundingClientRect();
      if (r.bottom < -60 || r.top > vh + 60) continue;
      // Smoothly settles from 0.972 -> 1.0 and 14px -> 0px as element enters the lower half of the viewport
      const progress = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.58)));
      const eased = 1 - Math.pow(1 - progress, 3);
      const scale = 0.972 + 0.028 * eased;
      const ty = (1 - eased) * 14;
      el.style.setProperty('--apple-ss', scale.toFixed(4));
      el.style.setProperty('--apple-sy', `${ty.toFixed(2)}px`);
    }
  };
  const scheduleAppleScroll = () => {
    if (!appleScrollRaf) appleScrollRaf = requestAnimationFrame(updateAppleScroll);
  };
  window.addEventListener('scroll', scheduleAppleScroll, { passive: true });
  window.addEventListener('resize', scheduleAppleScroll, { passive: true });
  updateAppleScroll();

  /* ==========================================================================
     10. CASE STUDY & PROTOTYPE PASSWORD PROTECTION (SHA-256 HASHED, SESSION-SCOPED)
     ========================================================================== */
  const CASE_PASSWORD_HASH = '208984112481814036c6a8fb96017106d2c7ba8bf1b64c2ae5b44a5d7b283cec';
  const AUTH_STORAGE_KEY = 'ian-case-auth-session';
  try { localStorage.removeItem('ian-case-auth'); } catch (e) {}

  const sha256Hex = async (str) => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };
  const isCaseStudyPage =
    document.body.classList.contains('case-study-body') ||
    Boolean(document.querySelector('.case-page'));

  if (isCaseStudyPage) {
    document.body.classList.add('case-study-body');
    let gate = document.getElementById('case-password-gate');

    if (!gate) {
      gate = document.createElement('div');
      gate.id = 'case-password-gate';
      gate.className = 'case-password-gate';
      gate.innerHTML = `
        <div class="case-password-card" role="dialog" aria-modal="true" aria-labelledby="case-gate-title">
          <a href="index.html" class="case-password-back" aria-label="Back to home" title="Back to home">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </a>
          <div class="case-password-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <h2 class="case-password-title" id="case-gate-title">The NDA made me do it</h2>
          <p class="case-password-desc">Enter the password to continue</p>
          <form class="case-password-form" id="case-password-form" autocomplete="off">
            <div class="case-password-input-wrap">
              <input
                type="password"
                id="case-password-input"
                class="case-password-input"
                placeholder="Password"
                aria-label="Case study password"
                required
              />
              <button type="button" class="case-password-toggle" id="case-password-toggle" aria-label="Show password">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </button>
            </div>
            <p class="case-password-help">Don’t have the password? <a href="mailto:ianyenyh@gmail.com?subject=Portfolio%20Access%20Request&amp;body=Hi%20Ian%2C%0A%0AI%27d%20love%20to%20request%20the%20password%20to%20view%20your%20portfolio%20case%20studies%20and%20prototypes.%0A%0AThanks!">email me</a></p>
            <button type="submit" class="case-password-submit" disabled>Continue</button>
            <div class="case-password-error" id="case-password-error" role="alert">Incorrect password. Please try again.</div>
          </form>
        </div>
      `;
      document.body.appendChild(gate);
    }

    try {
      const hashMatch = location.hash.match(/(?:^|[#&])unlocked=([a-f0-9]{64})/i);
      if (hashMatch && hashMatch[1].toLowerCase() === CASE_PASSWORD_HASH) {
        try { sessionStorage.setItem(AUTH_STORAGE_KEY, CASE_PASSWORD_HASH); } catch (e) {}
        history.replaceState(null, '', location.pathname + location.search);
      }
    } catch (e) {}

    const PROTO_LINK_SELECTOR = 'a[href*="ianyen.net/prototypes/magic-cue"], a[href*="ianyen.net/prototypes/gemini-contacts-sync"], a[href*="ianyen.net/prototypes/instant-curation"], a[href*="ianyen.net/prototypes/prompt-sharing"], a[href*="ianyen.net/prototypes/splitti-theme-generator"], a[href*="ianyen.net/magic-cue-contacts"], a[href*="ianyen.net/contacts-crud-remy"], a[href*="ianyen.net/instant-curation"], a[href*="ianyen.net/prompt-sharing"], a[href*="ianyen.net/splitti"]';

    const syncCaseStudyPrototypeLinks = () => {
      document.querySelectorAll(PROTO_LINK_SELECTOR).forEach((link) => {
        const href = link.getAttribute('href') || '';
        if (!href.includes('#unlock=')) {
          link.setAttribute('href', href.split('#')[0] + '#unlock=dXhpYW4xMg==');
        }
      });
    };

    const isUnlocked = sessionStorage.getItem(AUTH_STORAGE_KEY) === CASE_PASSWORD_HASH;

    if (isUnlocked) {
      document.body.classList.remove('is-locked');
      gate.classList.add('is-hidden');
      gate.inert = true;
      syncCaseStudyPrototypeLinks();
    } else {
      document.body.classList.add('is-locked');
      gate.classList.remove('is-hidden');
      gate.inert = false;

      const form = document.getElementById('case-password-form');
      const input = document.getElementById('case-password-input');
      const toggleBtn = document.getElementById('case-password-toggle');
      const errorEl = document.getElementById('case-password-error');
      const submitBtn = form ? form.querySelector('.case-password-submit') : null;
      const card = gate.querySelector('.case-password-card');

      const syncSubmitState = () => {
        if (submitBtn && input) {
          submitBtn.disabled = input.value.trim().length === 0;
        }
      };
      syncSubmitState();

      setTimeout(() => {
        if (input) input.focus();
      }, 80);

      if (toggleBtn && input) {
        toggleBtn.addEventListener('click', () => {
          const isPwd = input.type === 'password';
          input.type = isPwd ? 'text' : 'password';
          toggleBtn.setAttribute('aria-label', isPwd ? 'Hide password' : 'Show password');
          input.focus();
        });
      }

      if (input) {
        input.addEventListener('input', () => {
          syncSubmitState();
          input.classList.remove('is-error');
          if (errorEl) errorEl.classList.remove('is-visible');
        });
      }

      if (form && input) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const val = input.value.trim();
          const inputHash = await sha256Hex(val);
          if (inputHash === CASE_PASSWORD_HASH) {
            try { sessionStorage.setItem(AUTH_STORAGE_KEY, CASE_PASSWORD_HASH); } catch (ex) {}
            document.body.classList.remove('is-locked');
            gate.classList.add('is-hidden');
            gate.inert = true;
            syncCaseStudyPrototypeLinks();
            input.blur();
          } else {
            input.classList.add('is-error');
            if (errorEl) errorEl.classList.add('is-visible');
            if (card) {
              card.classList.remove('is-shaking');
              void card.offsetWidth;
              card.classList.add('is-shaking');
            }
            input.select();
          }
        });
      }
    }
  } else {
    // Homepage password gate for individual Interactive Prototype & protected live project links (excluding the Prototype Directory page itself)
    const homepageProtoLinks = Array.from(
      document.querySelectorAll('a[data-password-gate], a.proto-launcher-item, a[href*="ianyen.net/prototypes/magic-cue"], a[href*="ianyen.net/prototypes/gemini-contacts-sync"], a[href*="ianyen.net/prototypes/instant-curation"], a[href*="ianyen.net/prototypes/prompt-sharing"], a[href*="ianyen.net/prototypes/splitti-theme-generator"], a[href*="ianyen.net/magic-cue-contacts"], a[href*="ianyen.net/contacts-crud-remy"], a[href*="ianyen.net/instant-curation"], a[href*="ianyen.net/prompt-sharing"], a[href*="ianyen.net/splitti"]')
    );
    if (homepageProtoLinks.length) {
      let protoGate = document.getElementById('proto-password-gate');
      let pendingProtoUrl = null;

      if (!protoGate) {
        protoGate = document.createElement('div');
        protoGate.id = 'proto-password-gate';
        protoGate.className = 'case-password-gate is-hidden';
        protoGate.inert = true;
        protoGate.innerHTML = `
          <div class="case-password-card" role="dialog" aria-modal="true" aria-labelledby="proto-gate-title">
            <button type="button" class="case-password-back" id="proto-password-cancel" aria-label="Back" title="Back">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </button>
            <div class="case-password-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </div>
            <div class="case-password-kicker">Protected Prototype</div>
            <h2 class="case-password-title" id="proto-gate-title">The NDA made me do it</h2>
            <p class="case-password-desc">Enter the password to launch this prototype</p>
            <form class="case-password-form" id="proto-password-form" autocomplete="off">
              <div class="case-password-input-wrap">
                <input
                  type="password"
                  id="proto-password-input"
                  class="case-password-input"
                  placeholder="Password"
                  aria-label="Prototype password"
                  required
                />
                <button type="button" class="case-password-toggle" id="proto-password-toggle" aria-label="Show password">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </button>
              </div>
              <p class="case-password-help">Don’t have the password? <a href="mailto:ianyenyh@gmail.com?subject=Portfolio%20Access%20Request&amp;body=Hi%20Ian%2C%0A%0AI%27d%20love%20to%20request%20the%20password%20to%20view%20your%20portfolio%20case%20studies%20and%20prototypes.%0A%0AThanks!">email me</a></p>
              <button type="submit" class="case-password-submit" disabled>Continue</button>
              <div class="case-password-error" id="proto-password-error" role="alert">Incorrect password. Please try again.</div>
            </form>
          </div>
        `;
        document.body.appendChild(protoGate);
      }

      const protoForm = document.getElementById('proto-password-form');
      const protoInput = document.getElementById('proto-password-input');
      const protoToggle = document.getElementById('proto-password-toggle');
      const protoError = document.getElementById('proto-password-error');
      const protoCancel = document.getElementById('proto-password-cancel');
      const protoSubmit = protoForm ? protoForm.querySelector('.case-password-submit') : null;
      const protoCard = protoGate.querySelector('.case-password-card');
      const protoKicker = protoGate.querySelector('.case-password-kicker');
      const protoDesc = protoGate.querySelector('.case-password-desc');
      let pendingIsExternal = false;

      const syncProtoSubmitState = () => {
        if (protoSubmit && protoInput) {
          protoSubmit.disabled = protoInput.value.trim().length === 0;
        }
      };
      syncProtoSubmitState();

      const closeProtoGate = () => {
        protoGate.classList.add('is-hidden');
        protoGate.inert = true;
        pendingProtoUrl = null;
        pendingIsExternal = false;
        if (protoInput) {
          protoInput.value = '';
          protoInput.classList.remove('is-error');
        }
        syncProtoSubmitState();
        if (protoError) protoError.classList.remove('is-visible');
      };

      const openProtoGate = (targetUrl, isExternal) => {
        pendingProtoUrl = targetUrl.split('#')[0];
        pendingIsExternal = !!isExternal;
        if (protoKicker) protoKicker.textContent = pendingIsExternal ? 'Live Personal Project' : 'Protected Prototype';
        if (protoDesc) protoDesc.textContent = pendingIsExternal ? 'Enter the password to open the live site' : 'Enter the password to launch this prototype';
        protoGate.inert = false;
        protoGate.classList.remove('is-hidden');
        if (protoInput) {
          protoInput.value = '';
          protoInput.classList.remove('is-error');
          setTimeout(() => protoInput.focus(), 60);
        }
        syncProtoSubmitState();
        if (protoError) protoError.classList.remove('is-visible');
      };

      homepageProtoLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
          if (e.defaultPrevented) return;
          const baseHref = (link.getAttribute('href') || '').split('#')[0];
          if (!baseHref) return;
          const isExternal = link.dataset.passwordGate === 'external';

          const unlockedInSession = sessionStorage.getItem(AUTH_STORAGE_KEY) === CASE_PASSWORD_HASH;
          if (unlockedInSession) {
            if (!isExternal) {
              link.setAttribute('href', baseHref + '#unlock=dXhpYW4xMg==');
            }
            return;
          }

          e.preventDefault();
          openProtoGate(baseHref, isExternal);
        });
      });

      if (protoToggle && protoInput) {
        protoToggle.addEventListener('click', () => {
          const isPwd = protoInput.type === 'password';
          protoInput.type = isPwd ? 'text' : 'password';
          protoToggle.setAttribute('aria-label', isPwd ? 'Hide password' : 'Show password');
          protoInput.focus();
        });
      }

      if (protoInput) {
        protoInput.addEventListener('input', () => {
          syncProtoSubmitState();
          protoInput.classList.remove('is-error');
          if (protoError) protoError.classList.remove('is-visible');
        });
      }

      if (protoCancel) {
        protoCancel.addEventListener('click', closeProtoGate);
      }

      protoGate.addEventListener('click', (e) => {
        if (e.target === protoGate) closeProtoGate();
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !protoGate.classList.contains('is-hidden')) {
          closeProtoGate();
        }
      });

      if (protoForm && protoInput) {
        protoForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const val = protoInput.value.trim();
          const inputHash = await sha256Hex(val);
          if (inputHash === CASE_PASSWORD_HASH) {
            try { sessionStorage.setItem(AUTH_STORAGE_KEY, CASE_PASSWORD_HASH); } catch (ex) {}
            const launchUrl = pendingIsExternal
              ? (pendingProtoUrl || 'https://ianyen.net/')
              : (pendingProtoUrl || 'https://ianyen.net/prototypes/') + '#unlock=dXhpYW4xMg==';
            closeProtoGate();
            window.open(launchUrl, '_blank', 'noopener,noreferrer');
          } else {
            protoInput.classList.add('is-error');
            if (protoError) protoError.classList.add('is-visible');
            if (protoCard) {
              protoCard.classList.remove('is-shaking');
              void protoCard.offsetWidth;
              protoCard.classList.add('is-shaking');
            }
            protoInput.select();
          }
        });
      }
    }
  }

  /* =========================================================================
     9. INTERACTIVE PROTOTYPE PREVIEW CAROUSEL (`[data-proto-carousel]`)
     ========================================================================= */
  const protoCarousel = document.querySelector('[data-proto-carousel]');
  if (protoCarousel) {
    const viewport = protoCarousel.querySelector('[data-proto-viewport]');
    const cards = Array.from(protoCarousel.querySelectorAll('.proto-carousel-card'));
    const dots = Array.from(protoCarousel.querySelectorAll('[data-proto-dot]'));
    const prevBtn = protoCarousel.querySelector('[data-proto-prev]');
    const nextBtn = protoCarousel.querySelector('[data-proto-next]');

    const getStepWidth = () => {
      if (!cards.length) return 460;
      const rect = cards[0].getBoundingClientRect();
      return rect.width + 20;
    };

    const updateCarouselState = () => {
      if (!viewport || !cards.length) return;
      const scrollLeft = viewport.scrollLeft;
      const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      const step = getStepWidth();
      let activeIdx = Math.round(scrollLeft / step);
      if (scrollLeft >= maxScroll - 8) {
        activeIdx = cards.length - 1;
      }
      activeIdx = Math.max(0, Math.min(cards.length - 1, activeIdx));

      dots.forEach((dot, idx) => {
        dot.classList.toggle('is-active', idx === activeIdx);
      });

      if (prevBtn) prevBtn.disabled = scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = scrollLeft >= maxScroll - 4;
    };

    if (prevBtn && viewport) {
      prevBtn.addEventListener('click', () => {
        viewport.scrollBy({ left: -getStepWidth(), behavior: 'smooth' });
      });
    }

    if (nextBtn && viewport) {
      nextBtn.addEventListener('click', () => {
        viewport.scrollBy({ left: getStepWidth(), behavior: 'smooth' });
      });
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.getAttribute('data-proto-dot') || 0);
        if (viewport && cards[idx]) {
          viewport.scrollTo({ left: cards[idx].offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
        }
      });
    });

    if (viewport) {
      viewport.addEventListener('scroll', updateCarouselState, { passive: true });
      window.addEventListener('resize', updateCarouselState, { passive: true });

      // Mouse drag-to-scroll without triggering accidental link clicks
      let isDown = false;
      let didDrag = false;
      let startX = 0;
      let startScrollLeft = 0;

      viewport.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        isDown = true;
        didDrag = false;
        startX = e.pageX;
        startScrollLeft = viewport.scrollLeft;
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        const dx = e.pageX - startX;
        if (Math.abs(dx) > 6) {
          didDrag = true;
          viewport.classList.add('is-dragging');
          viewport.scrollLeft = startScrollLeft - dx;
        }
      });

      window.addEventListener('mouseup', () => {
        if (!isDown) return;
        isDown = false;
        viewport.classList.remove('is-dragging');
      });

      viewport.addEventListener(
        'click',
        (e) => {
          if (didDrag) {
            e.preventDefault();
            e.stopPropagation();
            didDrag = false;
          }
        },
        true
      );

      updateCarouselState();
    }
  }

  /* =========================================================================
     10. SINGLE PHONE PROTOTYPE ROTATOR (ROTATES EVERY 4 SECONDS)
     ========================================================================= */
  const protoRotator = document.querySelector('[data-proto-rotator]');
  if (protoRotator) {
    const videos = Array.from(protoRotator.querySelectorAll('[data-proto-video]'));
    const tabs = Array.from(protoRotator.querySelectorAll('[data-proto-tab]'));
    if (videos.length > 1) {
      let currentIdx = 0;
      setInterval(() => {
        currentIdx = (currentIdx + 1) % videos.length;
        videos.forEach((vid, i) => {
          const isActive = i === currentIdx;
          vid.classList.toggle('is-active', isActive);
          if (isActive) {
            try {
              vid.currentTime = 0;
              vid.play().catch(() => {});
            } catch (e) {}
          }
        });
        tabs.forEach((tab, i) => {
          tab.classList.toggle('is-active', i === currentIdx);
        });
      }, 4000);
    }
  }

  /* =========================================================================
     11. CONTACTS CASE STUDY BRIEF 3-VIDEO CAROUSEL (ROTATES EVERY 5 SECONDS)
     ========================================================================= */
  const briefCarousel = document.querySelector('[data-brief-carousel]');
  if (briefCarousel) {
    const slides = Array.from(briefCarousel.querySelectorAll('[data-brief-slide]'));
    const dots = Array.from(briefCarousel.querySelectorAll('[data-brief-dot]'));
    const labelEl = briefCarousel.querySelector('[data-brief-carousel-label]');
    const pauseBtn = briefCarousel.querySelector('[data-brief-pause]');
    const pauseLabel = briefCarousel.querySelector('[data-brief-pause-label]');

    if (slides.length > 1) {
      let activeSlideIdx = 0;
      let briefTimer = null;
      let isPaused = false;

      const showBriefSlide = (nextIdx) => {
        activeSlideIdx = ((nextIdx % slides.length) + slides.length) % slides.length;
        slides.forEach((slide, i) => {
          const isActive = i === activeSlideIdx;
          slide.classList.toggle('is-active', isActive);
          const vid = slide.querySelector('video');
          if (vid && isActive) {
            try {
              vid.currentTime = 0;
              vid.play().catch(() => {});
            } catch (e) {}
          }
        });

        dots.forEach((dot, i) => {
          const isActive = i === activeSlideIdx;
          dot.classList.remove('is-active');
          dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
          if (isActive) {
            // Restart 5s CSS progress fill animation
            void dot.offsetWidth;
            dot.classList.add('is-active');
          }
        });

        if (labelEl) {
          const newLabel = slides[activeSlideIdx].getAttribute('data-feature-label');
          if (newLabel) {
            labelEl.classList.add('is-switching');
            setTimeout(() => {
              labelEl.innerHTML = newLabel;
              labelEl.classList.remove('is-switching');
            }, 110);
          }
        }
      };

      const stopBriefTimer = () => {
        if (briefTimer) {
          clearInterval(briefTimer);
          briefTimer = null;
        }
      };

      const startBriefTimer = () => {
        stopBriefTimer();
        if (isPaused) return;
        briefTimer = setInterval(() => {
          showBriefSlide(activeSlideIdx + 1);
        }, 5000);
      };

      const setPaused = (paused) => {
        isPaused = paused;
        briefCarousel.classList.toggle('is-paused', isPaused);
        if (pauseBtn) {
          pauseBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
          pauseBtn.setAttribute('aria-label', isPaused ? 'Resume auto-advance' : 'Pause auto-advance');
        }
        if (pauseLabel) {
          pauseLabel.textContent = isPaused ? 'Resume' : 'Pause';
        }
        if (isPaused) {
          stopBriefTimer();
        } else {
          // Restart progress bar on active dot and resume auto-advance
          const activeDot = dots[activeSlideIdx];
          if (activeDot) {
            activeDot.classList.remove('is-active');
            void activeDot.offsetWidth;
            activeDot.classList.add('is-active');
          }
          startBriefTimer();
        }
      };

      if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
          setPaused(!isPaused);
        });
      }

      dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => {
          showBriefSlide(idx);
          if (!isPaused) startBriefTimer();
        });
      });

      startBriefTimer();
    }
  }

  /* =========================================================================
     12. PAUSE AMBIENT LOOPS OFFSCREEN (charles-ux-animation: Loops)
     ========================================================================= */
  if ('IntersectionObserver' in window) {
    const loopTargets = document.querySelectorAll(
      '.fold-float-device, .fold-floor-shadow.is-floating-shadow, .fold-inside-name, .fold-call-name, .ai-ecosystem-diagram'
    );
    if (loopTargets.length) {
      const loopObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
          });
        },
        { rootMargin: '80px 0px' }
      );
      loopTargets.forEach((el) => loopObserver.observe(el));
    }
  }

  /* =========================================================================
     13. WORK SECTION TABS (PROFESSIONAL / PERSONAL)
     ========================================================================= */
  {
    const workFilterTabs = Array.from(document.querySelectorAll('[data-work-tab]'));
    const workFilterCards = Array.from(document.querySelectorAll('.leo-work-card[data-work-category]'));
    if (workFilterTabs.length && workFilterCards.length) {
      const activateWorkTab = (tabKey) => {
        workFilterTabs.forEach((btn) => {
          const isActive = btn.dataset.workTab === tabKey;
          btn.classList.toggle('is-active', isActive);
          btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        workFilterCards.forEach((card) => {
          const match = card.dataset.workCategory === tabKey;
          card.classList.toggle('is-tab-hidden', !match);
          card.hidden = !match;
          if (match) {
            card.classList.add('is-visible');
            const vid = card.querySelector('video');
            if (vid && vid.paused) {
              vid.play().catch(() => {});
            }
          }
        });
      };

      workFilterTabs.forEach((btn) => {
        btn.addEventListener('click', () => {
          activateWorkTab(btn.dataset.workTab);
        });
      });
    }
  }
});
