/* ==========================================================================
   Miley Jewellers — GSAP Animations & Motion Choreography
   All GSAP / ScrollTrigger code lives exclusively in this file.
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /**
   * Immediately dismiss preloader (fallback for reduced motion or missing GSAP).
   */
  function hidePreloaderInstant(preloader) {
    if (!preloader) return;
    preloader.classList.add('is-done');
    preloader.style.display = 'none';
  }

  /**
   * Desktop-only custom cursor ring using transform-only quickTo.
   */
  function initCursorRing() {
    const ring = document.querySelector('.cursor-ring');
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!ring || !isFinePointer || typeof gsap === 'undefined') return;

    ring.classList.add('is-ready');

    const moveX = gsap.quickTo(ring, 'x', { duration: 0.24, ease: 'power3.out' });
    const moveY = gsap.quickTo(ring, 'y', { duration: 0.24, ease: 'power3.out' });
    const interactiveSelector = 'a, button, [role="button"], input, select, textarea';

    let isVisible = false;

    function hideRing() {
      if (!isVisible) return;
      isVisible = false;
      ring.classList.remove('is-visible');
    }

    window.addEventListener(
      'pointermove',
      function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') {
          hideRing();
          return;
        }
        if (!isVisible) {
          isVisible = true;
          ring.classList.add('is-visible');
        }
        moveX(e.clientX);
        moveY(e.clientY);
      },
      { passive: true }
    );

    document.addEventListener('pointerover', function (e) {
      const target = e.target.closest(interactiveSelector);
      if (!target || (e.relatedTarget && target.contains(e.relatedTarget))) return;
      gsap.to(ring, { scale: 1.45, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
    });

    document.addEventListener('pointerout', function (e) {
      const target = e.target.closest(interactiveSelector);
      if (!target || (e.relatedTarget && target.contains(e.relatedTarget))) return;
      gsap.to(ring, { scale: 1, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
    });

    document.documentElement.addEventListener('mouseleave', hideRing);
    window.addEventListener('blur', hideRing);
  }

  /**
   * Gentle scroll reveal for [data-reveal] elements using transform/opacity only.
   */
  function initScrollReveals(reduced) {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    const targets = document.querySelectorAll('[data-reveal]');
    if (!targets.length) return;

    targets.forEach(function (el) {
      const fromVars = reduced
        ? { opacity: 0, duration: 0.4, ease: 'power1.out', clearProps: 'opacity' }
        : { opacity: 0, y: 24, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity' };

      fromVars.scrollTrigger = {
        trigger: el,
        start: 'top 88%',
        once: true
      };

      gsap.from(el, fromVars);
    });
  }

  /**
   * Staggered scroll reveal for [data-reveal-stagger] groups (0.1s stagger).
   */
  function initStaggerReveals(reduced) {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    const groups = document.querySelectorAll('[data-reveal-stagger]');
    if (!groups.length) return;

    groups.forEach(function (group) {
      const items = group.querySelectorAll('[data-reveal-item]');
      if (!items.length) return;

      const fromVars = reduced
        ? { opacity: 0, duration: 0.4, stagger: 0.05, ease: 'power1.out', clearProps: 'opacity' }
        : { opacity: 0, y: 24, duration: 0.9, stagger: 0.1, ease: 'power3.out', clearProps: 'transform,opacity' };

      fromVars.scrollTrigger = {
        trigger: group,
        start: 'top 86%',
        once: true
      };

      gsap.from(items, fromVars);
    });
  }

  /**
   * Subtle vertical scroll parallax on Our Story media frame (<= 10% travel).
   */
  function initStoryParallax(reduced) {
    if (reduced || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    const storyFrame = document.querySelector('.story__frame');
    const storyParallax = document.querySelector('.story__parallax');
    if (!storyFrame || !storyParallax) return;

    gsap.fromTo(
      storyParallax,
      { yPercent: -5 },
      {
        yPercent: 5,
        ease: 'none',
        scrollTrigger: {
          trigger: storyFrame,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      }
    );
  }

  /**
   * Scroll-scrubbed connecting line across the 4 custom design process steps.
   */
  function initProcessLine(reduced) {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    const container = document.querySelector('.process-steps');
    const hFill = document.querySelector('.process-track__fill--h');
    const vFill = document.querySelector('.process-track__fill--v');
    if (!container || (!hFill && !vFill)) return;

    if (reduced) {
      if (hFill) gsap.set(hFill, { scaleX: 1 });
      if (vFill) gsap.set(vFill, { scaleY: 1 });
      return;
    }

    const mm = gsap.matchMedia();

    if (hFill) {
      mm.add('(min-width: 900px)', function () {
        gsap.fromTo(
          hFill,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: container,
              start: 'top 78%',
              end: 'bottom 58%',
              scrub: true
            }
          }
        );
      });
    }

    if (vFill) {
      mm.add('(max-width: 899px)', function () {
        gsap.fromTo(
          vFill,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: container,
              start: 'top 78%',
              end: 'bottom 56%',
              scrub: true
            }
          }
        );
      });
    }
  }

  /**
   * Phase 3 scroll choreography: staggered groups, story parallax, process scrub line.
   */
  function initPhase3ScrollAnimations(reduced) {
    initStaggerReveals(reduced);
    initStoryParallax(reduced);
    initProcessLine(reduced);

    if (typeof ScrollTrigger !== 'undefined') {
      window.addEventListener(
        'load',
        function () {
          ScrollTrigger.refresh();
        },
        { once: true }
      );
    }
  }

  /**
   * Phase 2 scroll choreography: transform-only curtain reveal, Why Miley stagger + counters, gold shimmer.
   */
  function initPhase2ScrollAnimations(reduced) {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    // Collections: transform/opacity-only curtain reveal on scroll + inner scale settle
    const collectionsGrid = document.querySelector('.collections-grid');
    if (collectionsGrid) {
      const curtains = collectionsGrid.querySelectorAll('.collection-card__curtain');
      const visuals = collectionsGrid.querySelectorAll('.collection-card__visual');
      const contents = collectionsGrid.querySelectorAll('.collection-card__content');
      const cards = collectionsGrid.querySelectorAll('.collection-card');

      if (reduced) {
        gsap.from(cards, {
          opacity: 0,
          duration: 0.4,
          stagger: 0.06,
          ease: 'power1.out',
          clearProps: 'opacity',
          scrollTrigger: { trigger: collectionsGrid, start: 'top 88%', once: true }
        });
      } else {
        const veils = [];
        curtains.forEach(function (curtain) {
          let veil = curtain.querySelector('.collection-card__veil');
          if (!veil) {
            veil = document.createElement('span');
            veil.className = 'collection-card__veil';
            veil.setAttribute('aria-hidden', 'true');
            curtain.appendChild(veil);
          }
          veils.push(veil);
        });

        if (veils.length) {
          gsap.fromTo(
            veils,
            { scaleY: 1, opacity: 1 },
            {
              scaleY: 0,
              opacity: 0,
              duration: 1.0,
              stagger: 0.12,
              ease: 'power3.out',
              scrollTrigger: { trigger: collectionsGrid, start: 'top 84%', once: true },
              onComplete: function () {
                veils.forEach(function (v) {
                  if (v.parentNode) v.parentNode.removeChild(v);
                });
              }
            }
          );
        }

        if (visuals.length) {
          gsap.fromTo(
            visuals,
            { scale: 1.08 },
            {
              scale: 1,
              duration: 1.25,
              stagger: 0.12,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: collectionsGrid, start: 'top 84%', once: true }
            }
          );
        }

        if (contents.length) {
          gsap.fromTo(
            contents,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.85,
              stagger: 0.12,
              delay: 0.15,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: collectionsGrid, start: 'top 84%', once: true }
            }
          );
        }
      }
    }

    // Why Miley: 3 pillars fade-up stagger + factual counters once per view
    const whyGrid = document.querySelector('.why-grid');
    if (whyGrid) {
      const pillars = whyGrid.querySelectorAll('.why-pillar');
      if (pillars.length) {
        if (reduced) {
          gsap.from(pillars, {
            opacity: 0,
            duration: 0.4,
            stagger: 0.06,
            ease: 'power1.out',
            clearProps: 'opacity',
            scrollTrigger: { trigger: whyGrid, start: 'top 88%', once: true }
          });
        } else {
          gsap.from(pillars, {
            opacity: 0,
            y: 24,
            duration: 0.9,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: whyGrid, start: 'top 85%', once: true }
          });
        }
      }

      const counterNodes = whyGrid.querySelectorAll('[data-count-target]');
      counterNodes.forEach(function (node) {
        const target = parseInt(node.getAttribute('data-count-target'), 10);
        if (Number.isNaN(target)) return;

        if (reduced) {
          node.textContent = String(target);
          return;
        }

        const state = { val: 0 };
        gsap.to(state, {
          val: target,
          duration: 1.15,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: whyGrid,
            start: 'top 84%',
            once: true
          },
          onUpdate: function () {
            node.textContent = String(Math.round(state.val));
          }
        });
      });
    }

    // Gold shimmer sweep on below-the-fold key headings (once per view; hero triggers after reveal)
    if (!reduced) {
      const shimmerHeadings = document.querySelectorAll('.shimmer-heading:not(#hero-title)');
      shimmerHeadings.forEach(function (heading) {
        ScrollTrigger.create({
          trigger: heading,
          start: 'top 86%',
          once: true,
          onEnter: function () {
            heading.classList.add('is-shimmered');
          }
        });
      });
    }
  }

  /**
   * Animate asynchronously rendered Featured Pieces cards and refresh ScrollTrigger offsets.
   */
  function revealProducts(container) {
    if (!container || typeof gsap === 'undefined') return;

    const cards = container.querySelectorAll('.product-card');
    if (!cards.length) return;

    const reduced = prefersReducedMotion.matches;

    if (typeof ScrollTrigger === 'undefined') {
      if (!reduced) {
        gsap.from(cards, {
          opacity: 0,
          y: 20,
          duration: 0.8,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        });
      }
      return;
    }

    if (reduced) {
      gsap.from(cards, {
        opacity: 0,
        duration: 0.4,
        stagger: 0.04,
        ease: 'power1.out',
        clearProps: 'opacity',
        scrollTrigger: { trigger: container, start: 'top 88%', once: true }
      });
    } else {
      gsap.from(cards, {
        opacity: 0,
        y: 24,
        duration: 0.85,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: container, start: 'top 86%', once: true }
      });
    }

    ScrollTrigger.refresh();
  }

  /**
   * Subtle gold sparkle particles and 4-point glints on #hero-sparkles canvas.
   * Disabled completely when prefers-reduced-motion is active and paused off-screen.
   */
  function initHeroSparkles(reduced) {
    const canvas = document.getElementById('hero-sparkles');
    const hero = document.getElementById('hero');
    if (!canvas || !hero) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (reduced) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const palette = [
      '226, 201, 138',
      '201, 162, 77',
      '251, 248, 241'
    ];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];
    let rafId = null;
    let isHeroVisible = true;
    let isStopped = false;
    let lastTime = 0;

    function createParticles() {
      const area = width * height;
      const count = Math.max(16, Math.min(34, Math.round(area / 38000)));
      particles = [];

      for (let i = 0; i < count; i += 1) {
        const isGlint = i % 5 === 0;
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: isGlint ? 1.6 + Math.random() * 1.1 : 0.65 + Math.random() * 1.05,
          vy: 3.5 + Math.random() * 6.5,
          vx: (Math.random() - 0.5) * 2.5,
          baseAlpha: isGlint ? 0.34 + Math.random() * 0.22 : 0.14 + Math.random() * 0.2,
          phase: Math.random() * Math.PI * 2,
          speed: 0.7 + Math.random() * 1.1,
          rgb: palette[i % palette.length],
          glint: isGlint
        });
      }
    }

    function resize() {
      const rect = hero.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      createParticles();
    }

    function drawParticle(p, alpha) {
      ctx.fillStyle = 'rgba(' + p.rgb + ', ' + alpha.toFixed(3) + ')';
      if (p.glint) {
        const arm = p.r * 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - arm);
        ctx.quadraticCurveTo(p.x, p.y, p.x + arm, p.y);
        ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + arm);
        ctx.quadraticCurveTo(p.x, p.y, p.x - arm, p.y);
        ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - arm);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function step(now) {
      if (isStopped || !isHeroVisible || document.hidden) {
        rafId = null;
        return;
      }

      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.y -= p.vy * dt;
        p.x += p.vx * dt;

        if (p.y < -8) {
          p.y = height + 8;
          p.x = Math.random() * width;
        }
        if (p.x < -8) p.x = width + 8;
        if (p.x > width + 8) p.x = -8;

        const twinkle = 0.45 + 0.55 * Math.sin((t * p.speed) + p.phase);
        drawParticle(p, p.baseAlpha * twinkle);
      }

      rafId = window.requestAnimationFrame(step);
    }

    function startLoop() {
      if (isStopped || rafId || !isHeroVisible || document.hidden) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(step);
    }

    function stopLoop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          isHeroVisible = entries[0] ? entries[0].isIntersecting : true;
          if (isHeroVisible) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.02 }
      );
      observer.observe(hero);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    });

    if (typeof prefersReducedMotion.addEventListener === 'function') {
      prefersReducedMotion.addEventListener('change', function (e) {
        if (e.matches) {
          isStopped = true;
          stopLoop();
          ctx.clearRect(0, 0, width, height);
        }
      });
    }

    startLoop();
  }

  /**
   * Initialize motion: preloader, hero reveal, Ken Burns, parallax, scroll reveals, cursor.
   */
  function init() {
    const preloader = document.getElementById('preloader');
    const reduced = prefersReducedMotion.matches;

    if (typeof gsap === 'undefined') {
      hidePreloaderInstant(preloader);
      initHeroSparkles(reduced);
      const hFillFallback = document.querySelector('.process-track__fill--h');
      const vFillFallback = document.querySelector('.process-track__fill--v');
      if (hFillFallback) hFillFallback.style.transform = 'scaleX(1)';
      if (vFillFallback) vFillFallback.style.transform = 'scaleY(1)';
      return;
    }

    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    const heroEyebrow = document.querySelector('.hero__eyebrow');
    const heroTitle = document.querySelector('.hero__title');
    const heroWords = document.querySelectorAll('.hero__title .word-inner');
    const heroLead = document.querySelector('.hero__lead');
    const heroActions = document.querySelector('.hero__actions');
    const heroFooter = document.querySelector('.hero__footer');
    const heroBgSlot = document.querySelector('.hero__bg-slot') || document.querySelector('.hero__scene');
    const heroMedia = document.querySelector('.hero__media');

    initHeroSparkles(reduced);

    if (reduced) {
      // Reduced motion: opacity fades only, no translations/Ken Burns/cursor
      const heroTargets = [heroEyebrow, heroTitle, heroLead, heroActions, heroFooter].filter(Boolean);
      gsap.set(heroTargets, { opacity: 0 });

      const tl = gsap.timeline();
      if (preloader) {
        tl.to(preloader, {
          opacity: 0,
          duration: 0.3,
          ease: 'power1.out',
          onComplete: function () {
            hidePreloaderInstant(preloader);
          }
        });
      }

      if (heroTargets.length) {
        tl.to(heroTargets, { opacity: 1, duration: 0.35, ease: 'power1.out' }, '<0.1');
      }
      initScrollReveals(true);
      initPhase2ScrollAnimations(true);
      initPhase3ScrollAnimations(true);
      return;
    }

    // Prepare hero elements behind preloader so no FOUC occurs
    gsap.set([heroEyebrow, heroLead, heroActions, heroFooter].filter(Boolean), {
      opacity: 0,
      y: 20
    });
    if (heroWords.length) {
      gsap.set(heroWords, { yPercent: 112, opacity: 0 });
    }

    const introTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // Preloader sequence (<= 1.0s total, strictly under 1.2s spec cap)
    if (preloader) {
      const line = preloader.querySelector('.preloader__line');
      if (line) {
        introTl.to(line, {
          scaleX: 1,
          duration: 0.45,
          ease: 'power2.inOut'
        });
      }
      introTl.to(
        preloader,
        {
          opacity: 0,
          duration: 0.38,
          ease: 'power2.out',
          onComplete: function () {
            hidePreloaderInstant(preloader);
          }
        },
        '+=0.06'
      );
    }

    // Hero reveal overlapping slightly with preloader fade
    introTl.addLabel('heroStart', preloader ? '-=0.16' : 0);

    if (heroEyebrow) {
      introTl.to(heroEyebrow, { opacity: 1, y: 0, duration: 0.7, clearProps: 'transform,opacity' }, 'heroStart');
    }
    if (heroWords.length) {
      introTl.to(
        heroWords,
        { yPercent: 0, opacity: 1, duration: 0.85, stagger: 0.065, clearProps: 'transform,opacity' },
        'heroStart+=0.05'
      );
    }
    if (heroTitle && heroTitle.classList.contains('shimmer-heading')) {
      introTl.call(
        function () {
          heroTitle.classList.add('is-shimmered');
        },
        null,
        '>-0.15'
      );
    }
    if (heroLead) {
      introTl.to(heroLead, { opacity: 1, y: 0, duration: 0.8, clearProps: 'transform,opacity' }, '-=0.5');
    }
    if (heroActions) {
      introTl.to(heroActions, { opacity: 1, y: 0, duration: 0.8, clearProps: 'transform,opacity' }, '-=0.55');
    }
    if (heroFooter) {
      introTl.to(heroFooter, { opacity: 1, y: 0, duration: 0.8, clearProps: 'transform,opacity' }, '-=0.55');
    }

    // Slow Ken Burns zoom on swappable hero background slot (transform-only)
    let kenBurnsTween = null;
    if (heroBgSlot) {
      kenBurnsTween = gsap.fromTo(
        heroBgSlot,
        { scale: 1 },
        {
          scale: 1.08,
          duration: 20,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true
        }
      );
    }

    // Subtle hero scroll parallax (<= 10%, within <= 12% budget)
    if (heroMedia && typeof ScrollTrigger !== 'undefined') {
      gsap.to(heroMedia, {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true
        }
      });
    }

    if (typeof prefersReducedMotion.addEventListener === 'function') {
      prefersReducedMotion.addEventListener('change', function (e) {
        if (!e.matches) return;
        if (kenBurnsTween) kenBurnsTween.kill();
        if (heroBgSlot) gsap.set(heroBgSlot, { clearProps: 'transform' });
        if (heroMedia) gsap.set(heroMedia, { clearProps: 'transform' });
        if (typeof ScrollTrigger !== 'undefined') {
          ScrollTrigger.getAll().forEach(function (st) {
            st.kill();
          });
        }
      });
    }

    initScrollReveals(false);
    initPhase2ScrollAnimations(false);
    initPhase3ScrollAnimations(false);
    initCursorRing();

    if (document.fonts && document.fonts.ready && typeof ScrollTrigger !== 'undefined') {
      document.fonts.ready.then(function () {
        ScrollTrigger.refresh();
      });
    }
  }

  window.MileyAnimations = {
    init: init,
    hidePreloaderInstant: hidePreloaderInstant,
    revealProducts: revealProducts
  };
})();
