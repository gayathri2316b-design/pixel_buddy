(() => {
  const { getSpriteSize, CHARACTERS, renderSprite } = window.PixelSprites;
  const { STATES, BuddyEngine } = window.BuddyEngineModule;
  const Sound = window.BuddySound;

  const WIN_W = 260;
  const WIN_H = 260;
  const BOTTOM_PAD = 6;
  const TOP_PAD = 10;

  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const hitbox = document.getElementById('hitbox');
  const toolbar = document.getElementById('toolbar');
  const speechEl = document.getElementById('speech');
  const nametagEl = document.getElementById('nametag');
  const btnPet = document.getElementById('btn-pet');
  const btnSleep = document.getElementById('btn-sleep');
  const btnCustomize = document.getElementById('btn-customize');

  let config = {
    petId: 'bunny',
    paletteId: 'classic',
    accessoryId: 'none',
    pixelScale: 4,
    cornerAnchor: 'top-right',
    autoWalkEnabled: true,
    gravityEnabled: false,
    chatterEnabled: true,
    soundEnabled: true,
    customName: '',
  };

  const engine = new BuddyEngine(config);

  let ignoreMouse = true;
  let isHovering = false;
  let isDragging = false;
  let dragMoved = false;
  let dragStartScreenX = 0;
  let dragStartScreenY = 0;
  let winStartX = 0;
  let winStartY = 0;
  let lastClickAt = 0;
  let lastStepFrame = -1;
  let wasFalling = false;

  let boundsInfo = null;
  let boundsRefreshAccum = 0;
  let accumDx = 0;
  let accumDy = 0;
  let lastTimestamp = performance.now();

  function isTopAnchored() {
    return (config.cornerAnchor || 'top-right').startsWith('top-');
  }

  function getSpriteMetrics() {
    const gridSize = getSpriteSize(config.petId);
    const scale = config.pixelScale || (gridSize >= 24 ? 4 : 5);
    const spritePx = gridSize * scale;
    const offsetX = Math.round((WIN_W - spritePx) / 2);
    const offsetY = isTopAnchored() ? TOP_PAD : (WIN_H - BOTTOM_PAD - spritePx);
    return { gridSize, scale, spritePx, offsetX, offsetY };
  }

  function setMouseIgnore(shouldIgnore) {
    if (ignoreMouse === shouldIgnore) return;
    ignoreMouse = shouldIgnore;
    window.buddyAPI.setIgnoreMouse(shouldIgnore);
  }

  function updateLayoutFromConfig() {
    const { spritePx, offsetY } = getSpriteMetrics();
    hitbox.style.width = `${spritePx}px`;
    hitbox.style.height = `${spritePx}px`;
    hitbox.style.top = `${offsetY}px`;
    hitbox.style.bottom = 'auto';

    if (isTopAnchored()) {
      const belowY = offsetY + spritePx + 6;
      toolbar.style.top = `${belowY}px`;
      toolbar.style.bottom = 'auto';
      speechEl.style.top = `${belowY + (isHovering ? 34 : 4)}px`;
      speechEl.style.bottom = 'auto';
      nametagEl.style.top = `${belowY + 34}px`;
      nametagEl.style.bottom = 'auto';
      speechEl.classList.remove('arrow-down');
      speechEl.classList.add('arrow-up');
    } else {
      const aboveBottom = WIN_H - offsetY + 6;
      toolbar.style.bottom = `${aboveBottom}px`;
      toolbar.style.top = 'auto';
      speechEl.style.bottom = `${aboveBottom + (isHovering ? 32 : 6)}px`;
      speechEl.style.top = 'auto';
      nametagEl.style.bottom = `${aboveBottom + 32}px`;
      nametagEl.style.top = 'auto';
      speechEl.classList.remove('arrow-up');
      speechEl.classList.add('arrow-down');
    }

    const pet = CHARACTERS[config.petId] || CHARACTERS.bunny;
    const displayName = (config.customName || '').trim() || pet.name;
    nametagEl.textContent = displayName;
  }

  function applyConfig(next) {
    const prevPet = config.petId;
    config = { ...config, ...next };
    engine.petId = config.petId;
    engine.paletteId = config.paletteId;
    engine.accessoryId = config.accessoryId;
    engine.pixelScale = config.pixelScale;
    engine.autoWalkEnabled = config.autoWalkEnabled;
    engine.gravityEnabled = config.gravityEnabled;
    engine.chatterEnabled = config.chatterEnabled;
    Sound.setEnabled(config.soundEnabled !== false);

    if (prevPet !== config.petId) {
      engine.setState(STATES.HAPPY, { durationMs: 1200 });
      engine.spawnBurst('sparkle', 4);
      Sound.playPet(config.petId);
    }
    updateLayoutFromConfig();
  }

  async function refreshBoundsInfo() {
    const info = await window.buddyAPI.getBoundsInfo();
    if (info) {
      boundsInfo = info;
    }
  }

  function isPointInteractive(clientX, clientY) {
    const { spritePx, offsetY } = getSpriteMetrics();
    const left = (WIN_W - spritePx) / 2 - 10;
    const right = (WIN_W + spritePx) / 2 + 10;
    if (isTopAnchored()) {
      const top = offsetY - 4;
      const bottom = offsetY + spritePx + (isHovering ? 40 : 8);
      return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
    }
    const bottom = offsetY + spritePx + 4;
    const top = offsetY - (isHovering ? 38 : 6);
    return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
  }

  document.addEventListener('mousemove', (e) => {
    if (isDragging) {
      setMouseIgnore(false);
      return;
    }
    const over = isPointInteractive(e.clientX, e.clientY);
    if (over !== isHovering) {
      isHovering = over;
      toolbar.classList.toggle('visible', isHovering);
      nametagEl.classList.toggle('visible', isHovering && !engine.speechText);
      updateLayoutFromConfig();
    }
    setMouseIgnore(!over);
  });

  document.addEventListener('mouseleave', () => {
    if (isDragging) return;
    isHovering = false;
    toolbar.classList.remove('visible');
    nametagEl.classList.remove('visible');
    setMouseIgnore(true);
  });

  hitbox.addEventListener('pointerdown', async (e) => {
    if (e.button === 2) {
      e.preventDefault();
      window.buddyAPI.showContextMenu();
      return;
    }
    if (e.button !== 0) return;

    isDragging = true;
    dragMoved = false;
    dragStartScreenX = e.screenX;
    dragStartScreenY = e.screenY;

    const info = await window.buddyAPI.getBoundsInfo();
    if (info) {
      boundsInfo = info;
      winStartX = info.currentX;
      winStartY = info.currentY;
    }

    hitbox.setPointerCapture(e.pointerId);
    hitbox.classList.add('dragging');
    setMouseIgnore(false);
  });

  hitbox.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.screenX - dragStartScreenX;
    const dy = e.screenY - dragStartScreenY;

    if (!dragMoved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      dragMoved = true;
      engine.startDrag();
      Sound.playPickup();
    }

    if (dragMoved && boundsInfo) {
      const nextX = winStartX + dx;
      const nextY = winStartY + dy;
      boundsInfo.currentX = nextX;
      boundsInfo.currentY = nextY;
      window.buddyAPI.moveWindow(nextX, nextY);
    }
  });

  async function finishPointerDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    hitbox.classList.remove('dragging');
    try {
      hitbox.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }

    if (dragMoved) {
      await refreshBoundsInfo();
      const onGround = boundsInfo ? boundsInfo.currentY >= boundsInfo.groundY - 2 : true;
      engine.endDrag(onGround);
    } else {
      const now = Date.now();
      if (now - lastClickAt < 320) {
        lastClickAt = 0;
        engine.toggleSleep();
        if (engine.state === STATES.SLEEP) Sound.playYawn();
        else Sound.playPet(config.petId);
      } else {
        lastClickAt = now;
        const pet = CHARACTERS[config.petId] || CHARACTERS.bunny;
        engine.pet(pet.chatter);
        Sound.playPet(config.petId);
      }
    }
  }

  hitbox.addEventListener('pointerup', finishPointerDrag);
  hitbox.addEventListener('pointercancel', finishPointerDrag);

  hitbox.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    window.buddyAPI.showContextMenu();
  });

  btnPet.addEventListener('click', (e) => {
    e.stopPropagation();
    const pet = CHARACTERS[config.petId] || CHARACTERS.bunny;
    engine.pet(pet.chatter);
    Sound.playPet(config.petId);
  });

  btnSleep.addEventListener('click', (e) => {
    e.stopPropagation();
    engine.toggleSleep();
    if (engine.state === STATES.SLEEP) Sound.playYawn();
    else Sound.playPet(config.petId);
  });

  btnCustomize.addEventListener('click', (e) => {
    e.stopPropagation();
    window.buddyAPI.openCustomizer();
  });

  function drawParticle(p, centerX, baseY) {
    const alpha = Math.max(0, 1 - p.lifeMs / p.maxLifeMs);
    const x = Math.round(centerX + p.x);
    const y = Math.round(baseY + p.y);
    ctx.save();
    ctx.globalAlpha = alpha;

    if (p.type === 'heart') {
      const s = 3;
      const heart = [
        '.X.X.',
        'XXXXX',
        'XXXXX',
        '.XXX.',
        '..X..',
      ];
      ctx.fillStyle = '#ff5d8f';
      for (let r = 0; r < heart.length; r++) {
        for (let c = 0; c < heart[r].length; c++) {
          if (heart[r][c] === 'X') {
            ctx.fillRect(x + (c - 2) * s, y + r * s, s, s);
          }
        }
      }
    } else if (p.type === 'sparkle') {
      const s = 3;
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(x, y - s, s, s * 3);
      ctx.fillRect(x - s, y, s * 3, s);
    } else if (p.type === 'zzz') {
      ctx.fillStyle = '#cdd6f4';
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.fillText('z', x, y);
    }

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, WIN_W, WIN_H);

    const { scale, spritePx, offsetX, offsetY } = getSpriteMetrics();

    // Soft shadow under buddy
    const airRatio = engine.state === STATES.DRAG || engine.isFalling ? 0.55 : 1;
    const shadowW = Math.round(spritePx * 0.58 * airRatio);
    const shadowH = Math.max(4, Math.round(scale * 1.1));
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(
      Math.round(WIN_W / 2 - shadowW / 2),
      offsetY + spritePx - Math.round(shadowH * 1.5),
      shadowW,
      shadowH
    );
    ctx.restore();

    renderSprite(ctx, {
      petId: config.petId,
      paletteId: config.paletteId,
      state: engine.state,
      frameIndex: engine.frameIndex,
      accessoryId: config.accessoryId,
      pixelScale: scale,
      flipX: engine.direction < 0,
      offsetX,
      offsetY,
    });

    // Particles
    const particleBaseY = isTopAnchored() ? (offsetY + spritePx + 24) : (offsetY + 12);
    for (const p of engine.particles) {
      drawParticle(p, WIN_W / 2, particleBaseY);
    }

    // Speech bubble sync
    if (engine.speechText) {
      if (speechEl.textContent !== engine.speechText) {
        speechEl.textContent = engine.speechText;
      }
      speechEl.classList.add('visible');
      nametagEl.classList.remove('visible');
    } else {
      speechEl.classList.remove('visible');
      nametagEl.classList.toggle('visible', isHovering);
    }
  }

  function loop(timestamp) {
    const dtMs = Math.min(60, Math.max(1, timestamp - lastTimestamp));
    lastTimestamp = timestamp;

    boundsRefreshAccum += dtMs;
    if (boundsRefreshAccum >= 220 && !isDragging) {
      boundsRefreshAccum = 0;
      refreshBoundsInfo();
    }

    const step = engine.tick(dtMs, boundsInfo);

    if (engine.state === STATES.WALK && engine.frameIndex !== lastStepFrame) {
      lastStepFrame = engine.frameIndex;
      if (engine.frameIndex % 2 === 0) Sound.playStep();
    } else if (engine.state !== STATES.WALK) {
      lastStepFrame = -1;
    }

    if (wasFalling && !engine.isFalling) {
      Sound.playLand();
    }
    wasFalling = engine.isFalling;

    if ((step.dx !== 0 || step.dy !== 0) && !isDragging) {
      accumDx += step.dx;
      accumDy += step.dy;
      const moveDx = Math.trunc(accumDx);
      const moveDy = Math.trunc(accumDy);
      if (moveDx !== 0 || moveDy !== 0) {
        accumDx -= moveDx;
        accumDy -= moveDy;
        if (boundsInfo) {
          boundsInfo.currentX += moveDx;
          boundsInfo.currentY += moveDy;
        }
        window.buddyAPI.moveWindowBy(moveDx, moveDy);
      }
    } else {
      accumDx = 0;
      accumDy = 0;
    }

    render();
    requestAnimationFrame(loop);
  }

  window.buddyAPI.onConfigUpdated((nextConfig) => {
    applyConfig(nextConfig);
  });

  window.buddyAPI.onCommand((cmd) => {
    if (!cmd) return;
    if (cmd.type === 'pet') {
      const pet = CHARACTERS[config.petId] || CHARACTERS.bunny;
      engine.pet(pet.chatter);
      Sound.playPet(config.petId);
    } else if (cmd.type === 'toggle-sleep') {
      engine.toggleSleep();
      if (engine.state === STATES.SLEEP) Sound.playYawn();
      else Sound.playPet(config.petId);
    } else if (cmd.type === 'landed') {
      engine.isFalling = false;
      engine.vy = 0;
      engine.setState(STATES.HAPPY, { durationMs: 1100 });
      engine.spawnBurst('sparkle', 4);
      refreshBoundsInfo();
    }
  });

  async function init() {
    const initial = await window.buddyAPI.getConfig();
    if (initial) {
      applyConfig(initial);
    } else {
      updateLayoutFromConfig();
    }
    await refreshBoundsInfo();
    engine.showSpeech('Carrot gains!!', 2400);
    requestAnimationFrame(loop);
  }

  init();
})();
