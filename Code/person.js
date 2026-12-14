(() => {
  const headline = document.getElementById('kinetic-headline');
  const aboutHeading = document.getElementById('about-heading');
  const loveHeading = document.getElementById('love-heading');
  const loveSubheading = document.getElementById('love-subheading');
  const failureHeading = document.getElementById('failure-heading');
  const failureSubheading = document.getElementById('failure-subheading');
  const inspireHeading = document.getElementById('inspire-heading');
  const inspireSubheading = document.getElementById('inspire-subheading');
  const stillBecomingHeading = document.getElementById('still-becoming');
  if (
    !headline &&
    !aboutHeading &&
    !loveHeading &&
    !loveSubheading &&
    !failureHeading &&
    !failureSubheading &&
    !inspireHeading &&
    !inspireSubheading &&
    !stillBecomingHeading
  ) {
    return;
  }

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionQuery.matches;
  reducedMotionQuery.addEventListener('change', (event) => {
    prefersReducedMotion = event.matches;
  });

  // Curated vibrant multi-color palette tuned for bold readability on #000000
  const PALETTE = [
    '#22c55e', // Vivid green
    '#60a5fa', // Electric sky blue
    '#facc15', // Canary yellow
    '#ff5c5c', // Punchy coral red
    '#a78bfa', // Vivid lavender
    '#fb923c', // Tangerine orange
    '#f472b6', // Rose pink
  ];

  // Four distinct typographic families scaled optically to keep punchy display weight
  const MORPH_FONTS = [
    {
      id: 'geometric-sans',
      fontFamily: '"Syne", "Plus Jakarta Sans", sans-serif',
      fontWeight: '800',
      fontStyle: 'normal',
      fontSize: '1.02em',
    },
    {
      id: 'high-contrast-serif',
      fontFamily: '"Playfair Display", Georgia, serif',
      fontWeight: '800',
      fontStyle: 'normal',
      fontSize: '1.08em',
    },
    {
      id: 'high-contrast-serif-italic',
      fontFamily: '"Playfair Display", Georgia, serif',
      fontWeight: '800',
      fontStyle: 'italic',
      fontSize: '1.08em',
    },
    {
      id: 'rounded-display',
      fontFamily: '"Fredoka", ui-rounded, sans-serif',
      fontWeight: '700',
      fontStyle: 'normal',
      fontSize: '1.06em',
    },
    {
      id: 'monospace',
      fontFamily: '"Space Mono", ui-monospace, monospace',
      fontWeight: '700',
      fontStyle: 'normal',
      fontSize: '0.96em',
    },
  ];

  // Deterministic high-rate spring physics constants
  const FIXED_STEP = 1 / 240;
  const DRAG_STIFFNESS = 2200;
  const DRAG_DAMPING = 94; // Critically damped for frame-paced drag tracking
  const RELEASE_STIFFNESS = 240;
  const RELEASE_DAMPING = 16; // Smooth elastic snap-back on release
  const GATHER_STIFFNESS = 85;
  const GATHER_DAMPING = 16; // Silky, near-critical convergence for Still Becoming
  const HOVER_SCALE_STIFFNESS = 340;
  const HOVER_SCALE_DAMPING = 17;
  const RESET_SCALE_STIFFNESS = 220;
  const RESET_SCALE_DAMPING = 20;
  const HOVER_SCALE = 1.15;
  const DRAG_SCALE = 1.22;
  const FONT_LINGER_MS = 320;
  const MAX_RELEASE_VELOCITY = 1400;

  // Track entrance pop-up completion
  if (headline) {
    headline.addEventListener('animationstart', (event) => {
      if (event.animationName === 'statement-pop') {
        headline.classList.add('is-visible');
      }
    });

    headline.addEventListener('animationend', (event) => {
      if (event.animationName === 'statement-pop') {
        headline.classList.add('is-visible', 'is-entered');
        measureBaselineLayout();
      }
    });

    window.setTimeout(() => {
      headline.classList.add('is-visible');
    }, 750);
  }

  const charStates = [];
  let activeDragState = null;
  let rafId = null;
  let lastFrameTime = 0;
  let lastPointerX = null;
  let lastPointerY = null;

  function pickDifferent(items, exclude) {
    if (items.length <= 1) return items[0];
    const candidates = items.filter((item) => item !== exclude);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function pickDifferentFont(exclude) {
    if (!exclude) {
      return MORPH_FONTS[Math.floor(Math.random() * MORPH_FONTS.length)];
    }
    const excludeGroup = exclude.id.startsWith('high-contrast-serif') ? 'serif' : exclude.id;
    const candidates = MORPH_FONTS.filter((f) => {
      const group = f.id.startsWith('high-contrast-serif') ? 'serif' : f.id;
      return group !== excludeGroup;
    });
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function randomTilt() {
    const sign = Math.random() < 0.5 ? -1 : 1;
    const magnitude = 2.5 + Math.random() * 4.5; // -7deg to +7deg
    return sign * magnitude;
  }

  /**
   * Splits a heading element into word groups and independent floating/draggable letter spans.
   */
  function splitKineticHeading(targetEl, getAccentClass) {
    if (!targetEl) return;
    const text = targetEl.textContent.replace(/\s+/g, ' ').trim();

    const srOnly = document.createElement('span');
    srOnly.className = 'visually-hidden';
    srOnly.textContent = text;

    const visualWrapper = document.createElement('span');
    visualWrapper.className = 'kinetic-text';
    visualWrapper.setAttribute('aria-hidden', 'true');

    const words = text.split(' ');

    words.forEach((word, wordIdx) => {
      const wordEl = document.createElement('span');
      wordEl.className = 'word';

      const cleanWord = word.replace(/[^a-zA-Z]/g, '').toLowerCase();
      const accentClass = getAccentClass(cleanWord);

      for (const ch of word) {
        const slotEl = document.createElement('span');
        slotEl.className = 'char-slot';

        // Organic per-letter ambient float parameters (negative delay starts mid-float immediately)
        const floatDur = (3.4 + Math.random() * 2.1).toFixed(2);
        const floatDelay = (-Math.random() * 5.2).toFixed(2);
        const floatY = (3.5 + Math.random() * 3.5).toFixed(2);
        const floatX = (0.6 + Math.random() * 1.2).toFixed(2);
        const floatRot = (0.5 + Math.random() * 1.1).toFixed(2);
        slotEl.style.setProperty('--float-dur', `${floatDur}s`);
        slotEl.style.setProperty('--float-delay', `${floatDelay}s`);
        slotEl.style.setProperty('--float-delay-pos', `${(Math.random() * 0.9).toFixed(2)}s`);
        slotEl.style.setProperty('--float-y', `${floatY}px`);
        slotEl.style.setProperty('--float-x', `${floatX}px`);
        slotEl.style.setProperty('--float-rot', `${floatRot}deg`);

        const charEl = document.createElement('span');
        const isLetter = /[a-zA-Z]/.test(ch);
        charEl.className = accentClass && isLetter ? `char ${accentClass}` : 'char';
        charEl.textContent = ch;

        slotEl.appendChild(charEl);
        wordEl.appendChild(slotEl);

        const state = {
          slotEl,
          charEl,
          slotWidth: 0,
          baseRect: null,
          fontOffsets: Object.create(null),
          centerOffsetX: 0,
          targetCenterOffsetX: 0,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          scale: 1,
          vScale: 0,
          rot: 0,
          vRot: 0,
          opacity: 1,
          targetOpacity: 1,
          baseTilt: 0,
          targetX: 0,
          targetY: 0,
          targetScale: 1,
          targetRot: 0,
          isHovered: false,
          isDragging: false,
          isGathering: false,
          pointerId: null,
          dragStartPointerX: 0,
          dragStartPointerY: 0,
          dragStartOffsetX: 0,
          dragStartOffsetY: 0,
          lastMoveTime: 0,
          lastMoveX: 0,
          lastMoveY: 0,
          dragVelX: 0,
          dragVelY: 0,
          currentFont: null,
          currentColor: null,
          fontResetTimer: null,
          lastRenderedTransform: '',
        };

        attachCharListeners(state);
        charStates.push(state);
      }

      visualWrapper.appendChild(wordEl);
      if (wordIdx < words.length - 1) {
        visualWrapper.appendChild(document.createTextNode(' '));
      }
    });

    targetEl.replaceChildren(srOnly, visualWrapper);
  }

  /**
   * Preloads all display morph fonts so zero network FOUT or raster stutter happens on first hover.
   */
  function preloadFonts() {
    if (!document.fonts || !document.fonts.load) return;
    const loads = [
      document.fonts.load('800 48px "Plus Jakarta Sans"'),
      document.fonts.load('800 48px "Syne"'),
      document.fonts.load('800 48px "Playfair Display"'),
      document.fonts.load('italic 800 48px "Playfair Display"'),
      document.fonts.load('700 48px "Fredoka"'),
      document.fonts.load('700 48px "Space Mono"'),
    ];
    Promise.allSettled(loads).then(() => {
      measureBaselineLayout();
    });
  }

  /**
   * Batches layout reads once when idle so zero getComputedStyle / getBoundingClientRect calls run per frame.
   */
  function measureBaselineLayout() {
    const idleStates = charStates.filter(
      (s) => !s.isHovered && !s.isDragging && s.fontResetTimer === null && s.x === 0 && s.y === 0
    );

    // Phase 1: Batch all DOM reads
    const measurements = idleStates.map((state) => ({
      state,
      width: parseFloat(getComputedStyle(state.slotEl).width) || state.slotEl.offsetWidth,
      rect: state.charEl.getBoundingClientRect(),
    }));

    // Phase 2: Store document-space coordinates so scrolling never invalidates hit-testing
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    for (const { state, width, rect } of measurements) {
      state.slotWidth = width;
      state.baseRect = {
        left: rect.left + scrollX,
        top: rect.top + scrollY,
        right: rect.right + scrollX,
        bottom: rect.bottom + scrollY,
      };
      state.fontOffsets = Object.create(null);
    }
  }

  let resizeTimer = null;
  window.addEventListener(
    'resize',
    () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        for (const state of charStates) {
          if (!state.isHovered && !state.isDragging && state.fontResetTimer === null) {
            state.slotEl.style.width = '';
            state.slotWidth = 0;
          }
        }
        measureBaselineLayout();
      }, 120);
    },
    { passive: true }
  );

  function lockSlotWidth(state) {
    if (!state.slotEl.style.width) {
      if (!state.slotWidth) {
        state.slotWidth = parseFloat(getComputedStyle(state.slotEl).width) || state.slotEl.offsetWidth;
      }
      if (!state.baseRect) {
        const rect = state.charEl.getBoundingClientRect();
        state.baseRect = {
          left: rect.left + window.scrollX,
          top: rect.top + window.scrollY,
          right: rect.right + window.scrollX,
          bottom: rect.bottom + window.scrollY,
        };
      }
      if (state.slotWidth > 0) {
        state.slotEl.style.width = `${state.slotWidth}px`;
      }
    }
    state.slotEl.classList.add('is-elevated');
  }

  function unlockSlotWidth(state) {
    state.slotEl.style.width = '';
    state.slotEl.classList.remove('is-elevated', 'is-dragging-slot');
    if (headline && !headline.classList.contains('is-entered') && state.slotEl.closest('#kinetic-headline')) {
      state.baseRect = null;
    }
  }

  function cancelPendingFontReset(state) {
    if (state.fontResetTimer !== null) {
      window.clearTimeout(state.fontResetTimer);
      state.fontResetTimer = null;
    }
  }

  function resetFontStyles(state) {
    state.currentFont = null;
    state.targetCenterOffsetX = 0;
    state.centerOffsetX = 0;
    state.charEl.style.fontFamily = '';
    state.charEl.style.fontWeight = '';
    state.charEl.style.fontStyle = '';
    state.charEl.style.fontSize = '';
  }

  function computeCenterOffset(state, font) {
    if (font.id in state.fontOffsets) {
      return state.fontOffsets[font.id];
    }
    const charW = state.charEl.offsetWidth;
    const offset = state.slotWidth && charW > state.slotWidth ? (state.slotWidth - charW) / 2 : 0;
    state.fontOffsets[font.id] = offset;
    return offset;
  }

  function applyMorph(state, { scaleTarget = HOVER_SCALE } = {}) {
    cancelPendingFontReset(state);
    lockSlotWidth(state);

    const nextFont = pickDifferentFont(state.currentFont);
    const nextColor = pickDifferent(PALETTE, state.currentColor);

    state.currentFont = nextFont;
    state.currentColor = nextColor;

    state.charEl.style.fontFamily = nextFont.fontFamily;
    state.charEl.style.fontWeight = nextFont.fontWeight;
    state.charEl.style.fontStyle = nextFont.fontStyle;
    state.charEl.style.fontSize = nextFont.fontSize;
    state.charEl.style.color = nextColor;

    const offset = computeCenterOffset(state, nextFont);
    state.targetCenterOffsetX = offset;
    state.centerOffsetX = offset;

    if (!prefersReducedMotion) {
      state.baseTilt = randomTilt();
      state.targetScale = scaleTarget;
      state.targetRot = state.baseTilt;
    } else {
      state.baseTilt = 0;
      state.targetScale = 1;
      state.targetRot = 0;
    }

    ensureLoop();
  }

  function clearMorph(state, { immediateFontReset = false } = {}) {
    state.currentColor = null;
    state.charEl.style.color = '';

    state.baseTilt = 0;
    state.targetScale = 1;
    state.targetRot = 0;

    if (prefersReducedMotion || immediateFontReset) {
      cancelPendingFontReset(state);
      resetFontStyles(state);
    } else {
      cancelPendingFontReset(state);
      state.fontResetTimer = window.setTimeout(() => {
        state.fontResetTimer = null;
        if (!state.isHovered && !state.isDragging) {
          resetFontStyles(state);
          applyTransform(state);
          if (isStateSettled(state)) {
            unlockSlotWidth(state);
          }
        }
      }, FONT_LINGER_MS);
    }

    if (prefersReducedMotion) {
      state.scale = 1;
      state.rot = 0;
      state.vScale = 0;
      state.vRot = 0;
      applyTransform(state);
    }

    ensureLoop();
  }

  function startHover(state) {
    if (state.isHovered) return;
    state.isHovered = true;
    state.charEl.classList.add('is-hovered');
    applyMorph(state, { scaleTarget: HOVER_SCALE });
  }

  function endHover(state) {
    if (!state.isHovered) return;
    state.isHovered = false;
    state.charEl.classList.remove('is-hovered');
    clearMorph(state);
  }

  function finishDrag(state, { cancelled = false } = {}) {
    if (!state.isDragging) return;
    state.isDragging = false;
    state.charEl.classList.remove('is-dragging');
    state.slotEl.classList.remove('is-dragging-slot');
    document.body.classList.remove('is-dragging-char');

    if (activeDragState === state) {
      activeDragState = null;
    }

    if (state.pointerId !== null && state.charEl.hasPointerCapture(state.pointerId)) {
      try {
        state.charEl.releasePointerCapture(state.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }
    state.pointerId = null;

    // Hand off smoothed drag momentum into the elastic release spring
    if (!prefersReducedMotion) {
      state.vx = state.dragVelX;
      state.vy = state.dragVelY;
    } else {
      state.x = 0;
      state.y = 0;
      state.vx = 0;
      state.vy = 0;
      applyTransform(state);
    }
    state.dragVelX = 0;
    state.dragVelY = 0;
    state.targetX = 0;
    state.targetY = 0;

    if (cancelled || lastPointerX === null || lastPointerY === null) {
      endHover(state);
    } else if (!isPointInsideState(state, lastPointerX, lastPointerY)) {
      endHover(state);
    } else {
      state.targetScale = prefersReducedMotion ? 1 : HOVER_SCALE;
      state.targetRot = state.baseTilt;
    }

    ensureLoop();
  }

  /**
   * Zero-reflow pointer hit test using cached baseRect + current spring coordinates.
   */
  function isPointInsideState(state, clientX, clientY) {
    if (!state.baseRect) {
      const rect = state.charEl.getBoundingClientRect();
      return (
        clientX >= rect.left - 4 &&
        clientX <= rect.right + 4 &&
        clientY >= rect.top - 4 &&
        clientY <= rect.bottom + 4
      );
    }
    const pad = 6;
    const pageX = clientX + window.scrollX;
    const pageY = clientY + window.scrollY;
    const left = state.baseRect.left + state.x - pad;
    const right = state.baseRect.right + state.x + pad;
    const top = state.baseRect.top + state.y - pad;
    const bottom = state.baseRect.bottom + state.y + pad;
    return pageX >= left && pageX <= right && pageY >= top && pageY <= bottom;
  }

  function attachCharListeners(state) {
    const { charEl } = state;

    charEl.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      if (activeDragState && activeDragState !== state) return;
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      startHover(state);
    });

    charEl.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse') return;
      if (state.isDragging) return;
      endHover(state);
    });

    charEl.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();

      lastPointerX = event.clientX;
      lastPointerY = event.clientY;

      if (!state.isHovered) {
        state.isHovered = true;
        charEl.classList.add('is-hovered');
        applyMorph(state, { scaleTarget: DRAG_SCALE });
      } else if (!prefersReducedMotion) {
        state.targetScale = DRAG_SCALE;
      }

      state.isDragging = true;
      state.pointerId = event.pointerId;
      state.dragStartPointerX = event.clientX;
      state.dragStartPointerY = event.clientY;
      state.dragStartOffsetX = state.x;
      state.dragStartOffsetY = state.y;
      state.targetX = state.x;
      state.targetY = state.y;
      state.lastMoveTime = performance.now();
      state.lastMoveX = event.clientX;
      state.lastMoveY = event.clientY;
      state.dragVelX = 0;
      state.dragVelY = 0;

      activeDragState = state;
      charEl.classList.add('is-dragging');
      state.slotEl.classList.add('is-dragging-slot');
      document.body.classList.add('is-dragging-char');

      try {
        charEl.setPointerCapture(event.pointerId);
      } catch {
        // Fallback handled via document pointer listeners
      }

      ensureLoop();
    });

    charEl.addEventListener('pointermove', (event) => {
      if (!state.isDragging || event.pointerId !== state.pointerId) return;
      recordDragTarget(state, event);
    });

    charEl.addEventListener('pointerup', (event) => {
      if (!state.isDragging || event.pointerId !== state.pointerId) return;
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      finishDrag(state, { cancelled: event.pointerType !== 'mouse' });
    });

    charEl.addEventListener('pointercancel', (event) => {
      if (!state.isDragging || event.pointerId !== state.pointerId) return;
      finishDrag(state, { cancelled: true });
    });

    charEl.addEventListener('lostpointercapture', () => {
      if (state.isDragging) {
        finishDrag(state);
      }
    });
  }

  function recordDragTarget(state, event) {
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;

    const now = performance.now();
    const dtMs = Math.max(now - state.lastMoveTime, 6);
    const stepDx = event.clientX - state.lastMoveX;
    const stepDy = event.clientY - state.lastMoveY;

    if (!prefersReducedMotion) {
      const instantVx = (stepDx / dtMs) * 1000;
      const instantVy = (stepDy / dtMs) * 1000;
      state.dragVelX = Math.max(
        -MAX_RELEASE_VELOCITY,
        Math.min(MAX_RELEASE_VELOCITY, state.dragVelX * 0.45 + instantVx * 0.55)
      );
      state.dragVelY = Math.max(
        -MAX_RELEASE_VELOCITY,
        Math.min(MAX_RELEASE_VELOCITY, state.dragVelY * 0.45 + instantVy * 0.55)
      );
      // Subtle velocity-reactive tilt while dragging like elastic putty
      const sway = Math.max(-5, Math.min(5, state.dragVelX * 0.005));
      state.targetRot = state.baseTilt + sway;
    }

    state.lastMoveTime = now;
    state.lastMoveX = event.clientX;
    state.lastMoveY = event.clientY;

    state.targetX = state.dragStartOffsetX + (event.clientX - state.dragStartPointerX);
    state.targetY = state.dragStartOffsetY + (event.clientY - state.dragStartPointerY);

    if (prefersReducedMotion) {
      state.x = state.targetX;
      state.y = state.targetY;
      applyTransform(state);
    } else {
      ensureLoop();
    }
  }

  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'mouse') {
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
      }
      if (activeDragState && event.pointerId === activeDragState.pointerId) {
        if (!activeDragState.charEl.hasPointerCapture(event.pointerId)) {
          recordDragTarget(activeDragState, event);
        }
      }
    },
    { passive: true }
  );

  document.addEventListener('pointerup', (event) => {
    if (activeDragState && event.pointerId === activeDragState.pointerId) {
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      finishDrag(activeDragState, { cancelled: event.pointerType !== 'mouse' });
    }
  });

  window.addEventListener('blur', () => {
    if (activeDragState) {
      finishDrag(activeDragState, { cancelled: true });
    }
  });

  function stepSpring(value, velocity, target, stiffness, damping, dt) {
    const force = -stiffness * (value - target);
    const damper = -damping * velocity;
    const nextVel = velocity + (force + damper) * dt;
    const nextVal = value + nextVel * dt;
    return [nextVal, nextVel];
  }

  function isStateSettled(state) {
    return (
      Math.abs(state.x - state.targetX) < 0.01 &&
      Math.abs(state.vx) < 0.1 &&
      Math.abs(state.y - state.targetY) < 0.01 &&
      Math.abs(state.vy) < 0.1 &&
      Math.abs(state.scale - state.targetScale) < 0.0005 &&
      Math.abs(state.vScale) < 0.002 &&
      Math.abs(state.rot - state.targetRot) < 0.01 &&
      Math.abs(state.vRot) < 0.1
    );
  }

  function applyTransform(state) {
    const tx = state.x + state.centerOffsetX;
    let nextTransform = '';

    if (
      Math.abs(tx) >= 0.005 ||
      Math.abs(state.y) >= 0.005 ||
      Math.abs(state.rot) >= 0.005 ||
      Math.abs(state.scale - 1) >= 0.0003
    ) {
      nextTransform = `translate3d(${tx.toFixed(3)}px, ${state.y.toFixed(3)}px, 0) rotate(${state.rot.toFixed(3)}deg) scale(${state.scale.toFixed(4)})`;
    }

    if (nextTransform !== state.lastRenderedTransform) {
      state.lastRenderedTransform = nextTransform;
      state.charEl.style.transform = nextTransform;
    }
  }

  function ensureLoop() {
    if (rafId !== null) return;
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.032);
    const substeps = Math.max(1, Math.ceil(dt / FIXED_STEP));
    const subDt = dt / substeps;

    let anyActive = false;

    for (const state of charStates) {
      if (state.isGathering) continue;

      if (state.isDragging) {
        if (!prefersReducedMotion) {
          // Decay drag velocity slightly if pointer stops moving while holding button
          if (now - state.lastMoveTime > 36) {
            state.dragVelX *= 0.85;
            state.dragVelY *= 0.85;
            state.targetRot = state.baseTilt;
          }

          for (let i = 0; i < substeps; i++) {
            [state.x, state.vx] = stepSpring(
              state.x,
              state.vx,
              state.targetX,
              DRAG_STIFFNESS,
              DRAG_DAMPING,
              subDt
            );
            [state.y, state.vy] = stepSpring(
              state.y,
              state.vy,
              state.targetY,
              DRAG_STIFFNESS,
              DRAG_DAMPING,
              subDt
            );
            [state.scale, state.vScale] = stepSpring(
              state.scale,
              state.vScale,
              state.targetScale,
              HOVER_SCALE_STIFFNESS,
              HOVER_SCALE_DAMPING,
              subDt
            );
            [state.rot, state.vRot] = stepSpring(
              state.rot,
              state.vRot,
              state.targetRot,
              HOVER_SCALE_STIFFNESS,
              HOVER_SCALE_DAMPING,
              subDt
            );
          }
          applyTransform(state);
        }
        anyActive = true;
        continue;
      }

      // Check cursor containment during spring return without triggering layout reads
      if (
        state.isHovered &&
        lastPointerX !== null &&
        lastPointerY !== null &&
        (Math.abs(state.x) > 1.5 || Math.abs(state.y) > 1.5)
      ) {
        if (!isPointInsideState(state, lastPointerX, lastPointerY)) {
          endHover(state);
        }
      }

      if (isStateSettled(state)) {
        state.x = state.targetX;
        state.y = state.targetY;
        state.vx = 0;
        state.vy = 0;
        state.scale = state.targetScale;
        state.vScale = 0;
        state.rot = state.targetRot;
        state.vRot = 0;
        state.opacity = state.targetOpacity;
        if (state.isGathering && state.targetX === 0 && state.targetY === 0) {
          state.isGathering = false;
          state.charEl.style.opacity = '';
          if (onEndingGatherSettle) onEndingGatherSettle();
        }
        applyTransform(state);

        if (!state.isHovered && state.fontResetTimer === null && !state.isGathering) {
          state.charEl.classList.remove('is-animating');
          unlockSlotWidth(state);
        }
        continue;
      }

      anyActive = true;
      state.charEl.classList.add('is-animating');
      const scaleStiff = state.isGathering
        ? GATHER_STIFFNESS
        : state.isHovered
          ? HOVER_SCALE_STIFFNESS
          : RESET_SCALE_STIFFNESS;
      const scaleDamp = state.isGathering
        ? GATHER_DAMPING
        : state.isHovered
          ? HOVER_SCALE_DAMPING
          : RESET_SCALE_DAMPING;

      if (Math.abs(state.opacity - state.targetOpacity) > 0.002) {
        state.opacity += (state.targetOpacity - state.opacity) * (1 - Math.exp(-6 * dt));
        state.charEl.style.opacity = state.opacity.toFixed(3);
      }

      for (let i = 0; i < substeps; i++) {
        const posStiff = state.isGathering ? GATHER_STIFFNESS : RELEASE_STIFFNESS;
        const posDamp = state.isGathering ? GATHER_DAMPING : RELEASE_DAMPING;
        [state.x, state.vx] = stepSpring(
          state.x,
          state.vx,
          state.targetX,
          posStiff,
          posDamp,
          subDt
        );
        [state.y, state.vy] = stepSpring(
          state.y,
          state.vy,
          state.targetY,
          posStiff,
          posDamp,
          subDt
        );
        [state.scale, state.vScale] = stepSpring(
          state.scale,
          state.vScale,
          state.targetScale,
          scaleStiff,
          scaleDamp,
          subDt
        );
        [state.rot, state.vRot] = stepSpring(
          state.rot,
          state.vRot,
          state.targetRot,
          scaleStiff,
          scaleDamp,
          subDt
        );
      }

      applyTransform(state);
    }

    if (anyActive) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  splitKineticHeading(headline, (cleanWord) =>
    cleanWord === 'me'
      ? 'char-me'
      : cleanWord === 'build'
        ? 'char-build'
        : cleanWord === 'create'
          ? 'char-create'
          : ''
  );

  splitKineticHeading(aboutHeading, (cleanWord) =>
    cleanWord === 'about' || cleanWord === 'me' ? 'char-me' : ''
  );

  splitKineticHeading(loveHeading, (cleanWord) =>
    cleanWord === 'love' ? 'char-love' : ''
  );

  splitKineticHeading(loveSubheading, (cleanWord) =>
    cleanWord === 'do' ? 'char-do' : ''
  );

  splitKineticHeading(failureHeading, (cleanWord) =>
    cleanWord === 'failure'
      ? 'char-failure'
      : cleanWord === 'me'
        ? 'char-me'
        : ''
  );

  splitKineticHeading(failureSubheading, () => '');

  splitKineticHeading(inspireHeading, (cleanWord) =>
    cleanWord === 'inspire'
      ? 'char-inspire'
      : cleanWord === 'me'
        ? 'char-me'
        : ''
  );

  splitKineticHeading(inspireSubheading, () => '');

  splitKineticHeading(stillBecomingHeading, (cleanWord) =>
    cleanWord === 'becoming' ? 'char-me' : ''
  );

  let onEndingGatherSettle = null;

  preloadFonts();
  initLoveCarousel();
  initEndingSection();

  /**
   * Assembles "Still Becoming" when viewing #ending; detaches into bouncing/colliding floating letters when leaving.
   */
  function initEndingSection() {
    const endingSection = document.getElementById('ending');
    const workBtn = document.getElementById('lets-work-btn');
    const workDialog = document.getElementById('work-dialog');
    const workDialogClose = document.getElementById('work-dialog-close');

    if (workBtn && workDialog && typeof workDialog.showModal === 'function') {
      workBtn.addEventListener('click', () => {
        workDialog.showModal();
      });

      if (workDialogClose) {
        workDialogClose.addEventListener('click', () => {
          workDialog.close();
        });
      }

      workDialog.addEventListener('click', (event) => {
        if (event.target === workDialog) {
          workDialog.close();
        }
      });
    }

    if (!endingSection || !stillBecomingHeading) return;

    const endingStates = charStates.filter((s) => stillBecomingHeading.contains(s.charEl));
    if (!endingStates.length) return;

    if (prefersReducedMotion) {
      stillBecomingHeading.classList.add('is-ready', 'is-assembled');
      return;
    }

    const SCATTER_SLOTS = [
      [-0.92, -0.55, -24, 0.88],
      [-0.62, -0.95, 16, 0.92],
      [-0.82, 0.04, -14, 0.85],
      [-0.34, -0.45, 22, 0.94],
      [-0.18, -1.04, -18, 0.86],
      [-0.48, 0.10, 12, 1.04],
      [0.04, -0.68, -22, 0.90],
      [0.26, -1.02, 18, 0.86],
      [0.48, -0.42, -15, 0.96],
      [0.18, 0.08, 14, 0.92],
      [0.74, -0.88, -20, 0.88],
      [0.94, -0.35, 20, 0.94],
      [0.70, 0.08, -16, 0.90],
    ];

    function getBounds() {
      const isMobile = window.innerWidth <= 640;
      const spreadX = isMobile
        ? Math.min(window.innerWidth * 0.34, 155)
        : Math.min(window.innerWidth * 0.38, 400);
      const spreadY = isMobile
        ? Math.min(window.innerHeight * 0.18, 130)
        : Math.min(window.innerHeight * 0.26, 220);
      return {
        minX: -spreadX,
        maxX: spreadX,
        minY: -spreadY,
        maxY: isMobile ? 32 : 48, // Stay safely above the Let's Work pill
      };
    }

    // Measure resting offsets relative to the heading center for accurate pairwise collisions
    const headingRect = stillBecomingHeading.getBoundingClientRect();
    const headingCenterX = headingRect.left + headingRect.width / 2;
    const headingCenterY = headingRect.top + headingRect.height / 2;

    const particles = endingStates.map((state, idx) => {
      const rect = state.charEl.getBoundingClientRect();
      const restX = rect.left + rect.width / 2 - headingCenterX;
      const restY = rect.top + rect.height / 2 - headingCenterY;
      const radius = Math.max(rect.width, rect.height) * 0.42 || 22;

      const [rx, ry, srot, sscale] = SCATTER_SLOTS[idx % SCATTER_SLOTS.length];
      const bounds = getBounds();
      const sx = rx * bounds.maxX;
      const sy = ry * Math.abs(bounds.minY);
      const angle = idx * 1.17 + 0.4;
      const speed = 75 + (idx % 4) * 18;

      state.isGathering = true;
      state.charEl.classList.add('is-animating');

      return {
        state,
        restX,
        restY,
        radius,
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot: srot,
        vRot: ((idx % 2 === 0 ? 1 : -1) * (18 + (idx % 3) * 10)),
        scale: sscale,
        opacity: 0.65,
        // Snapshot values when assembly begins
        fromX: sx,
        fromY: sy,
        fromRot: srot,
        fromScale: sscale,
        fromOpacity: 0.65,
        delay: idx * 45,
      };
    });

    const GATHER_DURATION = 2200;
    const START_HOLD_MS = 400;
    const RESTITUTION = 0.96;
    const MIN_SPEED = 45;
    const MAX_SPEED = 165;

    let mode = 'free'; // 'free' | 'waiting' | 'assembling' | 'assembled'
    let endingRaf = null;
    let lastSimTime = performance.now();
    let gatherStartTime = 0;
    let holdTimer = null;
    let isNearViewport = false;
    let isViewingEnding = false;

    function easeInOutCubic(u) {
      return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    }

    function applyParticleDOM(p) {
      if (
        Math.abs(p.x) < 0.01 &&
        Math.abs(p.y) < 0.01 &&
        Math.abs(p.rot) < 0.01 &&
        Math.abs(p.scale - 1) < 0.001
      ) {
        p.state.charEl.style.transform = '';
        p.state.charEl.style.opacity = '';
      } else {
        p.state.charEl.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(${p.rot.toFixed(2)}deg) scale(${p.scale.toFixed(4)})`;
        p.state.charEl.style.opacity = p.opacity.toFixed(3);
      }
    }

    function stepFreePhysics(dt) {
      const bounds = getBounds();

      // Integrate position & bounce off arena walls
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        p.vRot *= Math.pow(0.96, dt * 60);

        const cx = p.restX + p.x;
        const cy = p.restY + p.y;

        if (cx - p.radius < bounds.minX) {
          p.x = bounds.minX + p.radius - p.restX;
          p.vx = Math.abs(p.vx);
        } else if (cx + p.radius > bounds.maxX) {
          p.x = bounds.maxX - p.radius - p.restX;
          p.vx = -Math.abs(p.vx);
        }

        if (cy - p.radius < bounds.minY) {
          p.y = bounds.minY + p.radius - p.restY;
          p.vy = Math.abs(p.vy);
        } else if (cy + p.radius > bounds.maxY) {
          p.y = bounds.maxY - p.radius - p.restY;
          p.vy = -Math.abs(p.vy);
        }
      }

      // Pairwise elastic collisions between letters
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.restX + a.x;
        const ay = a.restY + a.y;

        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const bx = b.restX + b.x;
          const by = b.restY + b.y;

          const dx = bx - ax;
          const dy = by - ay;
          const minDist = a.radius + b.radius;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;

            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const impulse = -(1 + RESTITUTION) * velAlongNormal * 0.5;
              a.vx -= impulse * nx;
              a.vy -= impulse * ny;
              b.vx += impulse * nx;
              b.vy += impulse * ny;

              // Gentle spin impulse on collision
              const spin = Math.max(-28, Math.min(28, velAlongNormal * 0.14));
              a.vRot -= spin;
              b.vRot += spin;
            }
          }
        }
      }

      // Keep speeds calmly floating within [MIN_SPEED, MAX_SPEED]
      for (const p of particles) {
        const spd = Math.hypot(p.vx, p.vy) || 1;
        if (spd < MIN_SPEED) {
          const factor = MIN_SPEED / spd;
          p.vx *= factor;
          p.vy *= factor;
        } else if (spd > MAX_SPEED) {
          const factor = MAX_SPEED / spd;
          p.vx *= factor;
          p.vy *= factor;
        }
        p.opacity += (0.72 - p.opacity) * (1 - Math.exp(-5 * dt));
        p.scale += (0.94 - p.scale) * (1 - Math.exp(-5 * dt));
        applyParticleDOM(p);
      }
    }

    function tickEnding(now) {
      const dt = Math.min(Math.max((now - lastSimTime) / 1000, 0.001), 0.032);
      lastSimTime = now;

      if (mode === 'free' || mode === 'waiting') {
        stepFreePhysics(dt);
        if (isNearViewport || isViewingEnding) {
          endingRaf = requestAnimationFrame(tickEnding);
        } else {
          endingRaf = null;
        }
        return;
      }

      if (mode === 'assembling') {
        let allDone = true;

        for (const p of particles) {
          const elapsed = now - gatherStartTime - p.delay;
          if (elapsed <= 0) {
            allDone = false;
            continue;
          }
          const u = Math.min(1, elapsed / GATHER_DURATION);
          const e = easeInOutCubic(u);
          if (u < 1) allDone = false;

          p.x = p.fromX * (1 - e);
          p.y = p.fromY * (1 - e);
          p.rot = p.fromRot * (1 - e);
          p.scale = p.fromScale + (1 - p.fromScale) * e;
          p.opacity = p.fromOpacity + (1 - p.fromOpacity) * e;
          applyParticleDOM(p);
        }

        if (allDone) {
          mode = 'assembled';
          endingRaf = null;
          stillBecomingHeading.classList.add('is-assembled');
          for (const p of particles) {
            p.state.isGathering = false;
            p.state.x = 0;
            p.state.y = 0;
            p.state.targetX = 0;
            p.state.targetY = 0;
            p.state.rot = 0;
            p.state.targetRot = 0;
            p.state.scale = 1;
            p.state.targetScale = 1;
            p.state.lastRenderedTransform = '';
            p.state.charEl.classList.remove('is-animating');
            p.state.charEl.style.transform = '';
            p.state.charEl.style.opacity = '';
          }
          measureBaselineLayout();
          return;
        }

        endingRaf = requestAnimationFrame(tickEnding);
        return;
      }

      endingRaf = null;
    }

    function ensureEndingLoop() {
      if (endingRaf !== null) return;
      lastSimTime = performance.now();
      endingRaf = requestAnimationFrame(tickEnding);
    }

    function beginAssemble() {
      if (mode === 'assembling' || mode === 'assembled' || mode === 'waiting') return;
      mode = 'waiting';
      if (holdTimer !== null) window.clearTimeout(holdTimer);
      holdTimer = window.setTimeout(() => {
        holdTimer = null;
        if (!isViewingEnding) return;
        mode = 'assembling';
        gatherStartTime = performance.now();
        for (const p of particles) {
          p.fromX = p.x;
          p.fromY = p.y;
          p.fromRot = p.rot;
          p.fromScale = p.scale;
          p.fromOpacity = p.opacity;
        }
        ensureEndingLoop();
      }, START_HOLD_MS);
    }

    function detachIntoParticles() {
      if (holdTimer !== null) {
        window.clearTimeout(holdTimer);
        holdTimer = null;
      }
      if (mode === 'free') return;

      stillBecomingHeading.classList.remove('is-assembled');
      mode = 'free';

      particles.forEach((p, idx) => {
        if (p.state.isDragging) finishDrag(p.state, { cancelled: true });
        if (p.state.isHovered) endHover(p.state);

        // Snapshot current position (0 if assembled, or mid-gather position)
        p.x = p.state.x || p.x || 0;
        p.y = p.state.y || p.y || 0;
        p.rot = p.state.rot || p.rot || 0;
        p.scale = p.state.scale || p.scale || 1;
        p.opacity = 0.95;

        // Give each letter an organic burst outward so it detaches and collides naturally
        const angle = (idx / particles.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
        const speed = 95 + Math.random() * 55;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 35;
        p.vRot = (Math.random() - 0.5) * 48;

        p.state.isGathering = true;
        p.state.charEl.classList.add('is-animating');
      });

      ensureEndingLoop();
    }

    // Paint initial scattered positions before revealing
    for (const p of particles) applyParticleDOM(p);
    void stillBecomingHeading.offsetWidth;
    stillBecomingHeading.classList.add('is-ready');

    if ('IntersectionObserver' in window) {
      const nearObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            isNearViewport = entry.isIntersecting;
            if (isNearViewport && mode === 'free') {
              ensureEndingLoop();
            }
          }
        },
        { rootMargin: '600px 0px' }
      );
      nearObserver.observe(endingSection);

      const viewObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            isViewingEnding = entry.intersectionRatio >= 0.28;
            if (isViewingEnding) {
              beginAssemble();
            } else if (entry.intersectionRatio < 0.08) {
              detachIntoParticles();
            }
          }
        },
        { threshold: [0, 0.08, 0.28, 0.5] }
      );
      viewObserver.observe(endingSection);
    } else {
      isViewingEnding = true;
      beginAssemble();
    }
  }

  /**
   * Wires accessible horizontal controls, markers, and live status for the Things I Love cards.
   */
  function initLoveCarousel() {
    const carousel = document.querySelector('.love-carousel');
    if (!carousel) return;

    const track = carousel.querySelector('.love-track');
    const prevBtn = carousel.querySelector('[data-love-dir="previous"]');
    const nextBtn = carousel.querySelector('[data-love-dir="next"]');
    const markersNav = carousel.querySelector('.love-markers');
    const statusEl = carousel.querySelector('#love-status');
    const slides = Array.from(track.querySelectorAll('.love-card'));
    if (!slides.length) return;

    const markers = slides.map((slide, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'love-marker-btn';
      btn.setAttribute('aria-label', slide.dataset.markerName || `Go to card ${idx + 1}`);
      if (idx === 0) btn.setAttribute('aria-current', 'true');
      btn.addEventListener('click', () => scrollToSlide(idx, { announce: true }));
      markersNav.appendChild(btn);
      return btn;
    });

    let currentIdx = 0;
    let settledIdx = 0;
    let pendingTargetIdx = null;
    let scrollRaf = null;
    let settleTimer = null;

    function getNearestIndex() {
      const scrollLeft = track.scrollLeft;
      let bestIdx = 0;
      let bestDist = Infinity;
      slides.forEach((slide, idx) => {
        const dist = Math.abs(slide.offsetLeft - track.offsetLeft - scrollLeft);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      return bestIdx;
    }

    function syncMarkersAndButtons(activeIdx) {
      if (activeIdx !== currentIdx) {
        currentIdx = activeIdx;
        markers.forEach((m, idx) => {
          if (idx === activeIdx) {
            m.setAttribute('aria-current', 'true');
          } else {
            m.removeAttribute('aria-current');
          }
        });
      }

      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const atStart = track.scrollLeft <= 4;
      const atEnd = track.scrollLeft >= maxScroll - 4;

      if (prevBtn && nextBtn) {
        const prevWasFocused = document.activeElement === prevBtn;
        const nextWasFocused = document.activeElement === nextBtn;
        prevBtn.disabled = atStart;
        nextBtn.disabled = atEnd;
        if (atStart && prevWasFocused && !nextBtn.disabled) nextBtn.focus();
        if (atEnd && nextWasFocused && !prevBtn.disabled) prevBtn.focus();
      }
    }

    function scrollToSlide(targetIdx, { announce = true } = {}) {
      const clamped = Math.max(0, Math.min(slides.length - 1, targetIdx));
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const targetOffset = Math.min(maxScroll, slides[clamped].offsetLeft - track.offsetLeft);

      if (Math.abs(targetOffset - track.scrollLeft) < 1) {
        syncMarkersAndButtons(clamped);
        pendingTargetIdx = null;
        return;
      }

      pendingTargetIdx = clamped;
      syncMarkersAndButtons(clamped);

      track.scrollTo({
        left: targetOffset,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });

      if (announce && !('onscrollend' in window)) {
        scheduleDebouncedSettle();
      }
    }

    function handleSettled() {
      pendingTargetIdx = null;
      const idx = getNearestIndex();
      syncMarkersAndButtons(idx);
      if (idx !== settledIdx) {
        settledIdx = idx;
        if (statusEl) {
          statusEl.textContent = slides[idx].getAttribute('aria-label') || `Card ${idx + 1} of ${slides.length}`;
        }
      }
    }

    function scheduleDebouncedSettle() {
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        handleSettled();
      }, 120);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const base = pendingTargetIdx !== null ? pendingTargetIdx : getNearestIndex();
        scrollToSlide(base - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const base = pendingTargetIdx !== null ? pendingTargetIdx : getNearestIndex();
        scrollToSlide(base + 1);
      });
    }

    track.addEventListener(
      'scroll',
      () => {
        if (pendingTargetIdx === null && scrollRaf === null) {
          scrollRaf = requestAnimationFrame(() => {
            scrollRaf = null;
            syncMarkersAndButtons(getNearestIndex());
          });
        }
        if (!('onscrollend' in window)) {
          scheduleDebouncedSettle();
        }
      },
      { passive: true }
    );

    if ('onscrollend' in window) {
      track.addEventListener('scrollend', handleSettled);
    }

    window.addEventListener('resize', () => syncMarkersAndButtons(getNearestIndex()), { passive: true });
    syncMarkersAndButtons(0);
  }
})();
