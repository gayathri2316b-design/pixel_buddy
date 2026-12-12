(() => {
  const { SIZE, COATS, ACCESSORIES, drawCat, drawFish } = window.CatSprites;
  const Sound = window.CatSound;

  const canvas = document.getElementById('buddy-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const roomEl = document.getElementById('room');
  const speechEl = document.getElementById('speech-bubble');
  const btnTheme = document.getElementById('btn-theme');
  const themeLabel = document.getElementById('theme-label');
  const btnSound = document.getElementById('btn-sound');
  const soundLabel = document.getElementById('sound-label');

  const btnPet = document.getElementById('btn-pet');
  const btnFeed = document.getElementById('btn-feed');
  const btnPlay = document.getElementById('btn-play');
  const btnSleep = document.getElementById('btn-sleep');

  const barMood = document.getElementById('bar-mood');
  const barHunger = document.getElementById('bar-hunger');
  const barEnergy = document.getElementById('bar-energy');

  const coatButtonsEl = document.getElementById('coat-buttons');
  const accButtonsEl = document.getElementById('acc-buttons');

  const W = canvas.width;
  const H = canvas.height;
  const SCALE = 5;
  const SPRITE_PX = SIZE * SCALE;
  const GROUND_Y = 252 - SPRITE_PX;

  const CHATTER = [
    'Meow~! *purrs*',
    'Got any fishies?',
    'Warm sunbeams...',
    'Mrrp! Look at me!',
    'Head pats please~',
    'So cozy here!',
  ];

  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem('mochi_web_prefs') || '{}');
    } catch {
      return {};
    }
  })();

  const buddy = {
    x: Math.round((W - SPRITE_PX) / 2),
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    dir: 1,
    state: 'idle',
    frameIndex: 0,
    frameElapsed: 0,
    stateElapsed: 0,
    stateDuration: 2200,
    blinkTimer: 2600,
    coatId: saved.coatId || 'ginger',
    accessoryId: saved.accessoryId || 'bell',
    theme: saved.theme || 'day',
    soundOn: saved.soundOn !== undefined ? saved.soundOn : true,
    mood: 85,
    hunger: 80,
    energy: 90,
    speechText: '',
    speechTimer: 0,
    particles: [],
    fishTreat: null,
    sleepZTimer: 0,
    stepSoundCooldown: 0,
  };

  let isDragging = false;
  let dragMoved = false;
  let dragStartPointer = { x: 0, y: 0 };
  let dragOffset = { x: 0, y: 0 };
  let lastClickTime = 0;
  let cloudOffset = 0;
  let lastTime = performance.now();

  function savePrefs() {
    try {
      localStorage.setItem(
        'mochi_web_prefs',
        JSON.stringify({
          coatId: buddy.coatId,
          accessoryId: buddy.accessoryId,
          theme: buddy.theme,
          soundOn: buddy.soundOn,
        })
      );
    } catch {
      // Ignore storage failures
    }
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function setState(nextState, durationMs = 2400) {
    buddy.state = nextState;
    buddy.frameIndex = 0;
    buddy.frameElapsed = 0;
    buddy.stateElapsed = 0;
    buddy.stateDuration = durationMs;
  }

  function say(text, duration = 2400) {
    buddy.speechText = text;
    buddy.speechTimer = duration;
    speechEl.textContent = text;
    speechEl.classList.add('visible');
  }

  function spawnParticle(type, count = 1, baseX = buddy.x + SPRITE_PX / 2, baseY = buddy.y + 8) {
    for (let i = 0; i < count; i++) {
      buddy.particles.push({
        type,
        x: baseX + (Math.random() - 0.5) * 32,
        y: baseY + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 26,
        vy: -28 - Math.random() * 24,
        life: 0,
        maxLife: type === 'zzz' ? 1600 : 1000,
      });
    }
  }

  function updateStatBars() {
    barMood.style.width = `${Math.round(buddy.mood)}%`;
    barHunger.style.width = `${Math.round(buddy.hunger)}%`;
    barEnergy.style.width = `${Math.round(buddy.energy)}%`;
  }

  function applyTheme() {
    roomEl.classList.toggle('day', buddy.theme === 'day');
    roomEl.classList.toggle('night', buddy.theme === 'night');
    themeLabel.textContent = buddy.theme === 'day' ? 'Day' : 'Night';
  }

  function applySoundUI() {
    Sound.setEnabled(buddy.soundOn);
    btnSound.classList.toggle('active', buddy.soundOn);
    soundLabel.textContent = buddy.soundOn ? 'SFX: ON' : 'SFX: OFF';
  }

  function renderChips() {
    coatButtonsEl.innerHTML = '';
    Object.entries(COATS).forEach(([id, coat]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip ${buddy.coatId === id ? 'active' : ''}`;
      btn.innerHTML = `<span class="chip-swatch" style="background:${coat.B}"></span>${coat.label}`;
      btn.addEventListener('click', () => {
        buddy.coatId = id;
        savePrefs();
        renderChips();
        Sound.playMeow();
        setState('happy', 1100);
        spawnParticle('sparkle', 4);
      });
      coatButtonsEl.appendChild(btn);
    });

    accButtonsEl.innerHTML = '';
    Object.entries(ACCESSORIES).forEach(([id, acc]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip ${buddy.accessoryId === id ? 'active' : ''}`;
      btn.textContent = acc.label;
      btn.addEventListener('click', () => {
        buddy.accessoryId = id;
        savePrefs();
        renderChips();
        Sound.playHappyJump();
        setState('happy', 1000);
      });
      accButtonsEl.appendChild(btn);
    });
  }

  function actionPet() {
    if (isDragging) return;
    buddy.mood = clamp(buddy.mood + 12, 0, 100);
    setState('happy', 1700);
    spawnParticle('heart', 5);
    Sound.playMeow();
    setTimeout(() => Sound.playPurr(), 140);
    const line = CHATTER[Math.floor(Math.random() * CHATTER.length)];
    say(line, 2400);
    updateStatBars();
  }

  function actionFeed() {
    if (isDragging) return;
    buddy.hunger = clamp(buddy.hunger + 22, 0, 100);
    buddy.mood = clamp(buddy.mood + 6, 0, 100);
    buddy.fishTreat = {
      x: buddy.dir >= 0 ? buddy.x + SPRITE_PX - 6 : buddy.x - 24,
      y: GROUND_Y + SPRITE_PX - 22,
      timer: 1400,
    };
    setState('eat', 1500);
    spawnParticle('heart', 3);
    Sound.playEat();
    say('Yum! Fishy treat!', 2200);
    updateStatBars();
  }

  function actionPlay() {
    if (isDragging) return;
    if (buddy.energy < 12) {
      Sound.playYawn();
      say('Too sleepy to jump...', 2000);
      return;
    }
    buddy.energy = clamp(buddy.energy - 10, 0, 100);
    buddy.mood = clamp(buddy.mood + 14, 0, 100);
    buddy.vy = -340;
    buddy.y = Math.min(buddy.y, GROUND_Y - 2);
    setState('happy', 1400);
    spawnParticle('sparkle', 6);
    Sound.playHappyJump();
    say('Wheee!! *boing*', 1900);
    updateStatBars();
  }

  function actionToggleSleep() {
    if (isDragging) return;
    if (buddy.state === 'sleep') {
      setState('idle', 2400);
      Sound.playMeow();
      spawnParticle('sparkle', 3);
      say('Good morning~!', 2000);
      btnSleep.textContent = 'Sleep';
    } else {
      setState('sleep', 12000);
      Sound.playYawn();
      say('Zzz... nap time', 2000);
      btnSleep.textContent = 'Wake Up';
    }
  }

  function getCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((evt.clientX - rect.left) / rect.width) * W,
      y: ((evt.clientY - rect.top) / rect.height) * H,
    };
  }

  function isOnCat(cx, cy) {
    return (
      cx >= buddy.x - 10 &&
      cx <= buddy.x + SPRITE_PX + 10 &&
      cy >= buddy.y - 10 &&
      cy <= buddy.y + SPRITE_PX + 10
    );
  }

  canvas.addEventListener('pointerdown', (e) => {
    const pt = getCanvasCoords(e);
    if (!isOnCat(pt.x, pt.y)) return;

    isDragging = true;
    dragMoved = false;
    dragStartPointer = pt;
    dragOffset = { x: pt.x - buddy.x, y: pt.y - buddy.y };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const pt = getCanvasCoords(e);
    if (!dragMoved && (Math.abs(pt.x - dragStartPointer.x) > 5 || Math.abs(pt.y - dragStartPointer.y) > 5)) {
      dragMoved = true;
      setState('drag', 999999);
      buddy.vy = 0;
      Sound.playPickup();
      say('Whoa! Flying!', 1600);
    }
    if (dragMoved) {
      buddy.x = clamp(pt.x - dragOffset.x, 8, W - SPRITE_PX - 8);
      buddy.y = clamp(pt.y - dragOffset.y, 18, GROUND_Y);
    }
  });

  function endPointer(e) {
    if (!isDragging) return;
    isDragging = false;
    canvas.classList.remove('dragging');
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }

    if (dragMoved) {
      setState('idle', 2000);
      btnSleep.textContent = 'Sleep';
    } else {
      const now = performance.now();
      if (now - lastClickTime < 300) {
        lastClickTime = 0;
        actionToggleSleep();
      } else {
        lastClickTime = now;
        actionPet();
      }
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  btnPet.addEventListener('click', actionPet);
  btnFeed.addEventListener('click', actionFeed);
  btnPlay.addEventListener('click', actionPlay);
  btnSleep.addEventListener('click', actionToggleSleep);

  btnTheme.addEventListener('click', () => {
    buddy.theme = buddy.theme === 'day' ? 'night' : 'day';
    applyTheme();
    savePrefs();
  });

  btnSound.addEventListener('click', () => {
    buddy.soundOn = !buddy.soundOn;
    applySoundUI();
    savePrefs();
    if (buddy.soundOn) Sound.playMeow();
  });

  function drawScene() {
    ctx.clearRect(0, 0, W, H);
    const isNight = buddy.theme === 'night';

    // Pixel window on back wall
    const wx = 54;
    const wy = 34;
    const ww = 96;
    const wh = 76;
    ctx.fillStyle = isNight ? '#10162f' : '#7ac7ff';
    ctx.fillRect(wx, wy, ww, wh);

    if (isNight) {
      // Moon & twinkling stars
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(wx + 62, wy + 14, 16, 16);
      ctx.fillStyle = '#10162f';
      ctx.fillRect(wx + 66, wy + 14, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wx + 16, wy + 18, 4, 4);
      ctx.fillRect(wx + 38, wy + 34, 4, 4);
      ctx.fillRect(wx + 24, wy + 52, 4, 4);
    } else {
      // Sun & drifting cloud
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(wx + 14, wy + 12, 16, 16);
      const cx = wx + ((Math.floor(cloudOffset) % 64) + 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx, wy + 34, 24, 8);
      ctx.fillRect(cx + 4, wy + 28, 14, 6);
    }

    // Window frame & sill
    ctx.strokeStyle = isNight ? '#3d345c' : '#8c5a3c';
    ctx.lineWidth = 4;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.fillStyle = isNight ? '#3d345c' : '#8c5a3c';
    ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
    ctx.fillRect(wx, wy + wh / 2 - 2, ww, 4);
    ctx.fillRect(wx - 6, wy + wh, ww + 12, 6);

    // Floor planks
    ctx.fillStyle = isNight ? '#3a2e47' : '#c69367';
    ctx.fillRect(0, 204, W, 3);
    ctx.fillStyle = isNight ? '#3e314d' : '#cc996e';
    ctx.fillRect(0, 248, W, 3);

    // Cozy rug
    ctx.fillStyle = isNight ? '#6e4568' : '#e07a94';
    ctx.fillRect(150, 232, 220, 40);
    ctx.fillStyle = isNight ? '#8c5b82' : '#f29eb3';
    ctx.fillRect(160, 238, 200, 28);

    // Shadow under cat
    const heightAboveGround = Math.max(0, GROUND_Y - buddy.y);
    const shadowScale = clamp(1 - heightAboveGround / 220, 0.4, 1);
    const shadowW = Math.round(56 * shadowScale);
    ctx.fillStyle = 'rgba(18, 12, 28, 0.28)';
    ctx.fillRect(Math.round(buddy.x + (SPRITE_PX - shadowW) / 2), GROUND_Y + SPRITE_PX - 4, shadowW, 7);

    // Optional fish snack
    if (buddy.fishTreat) {
      drawFish(ctx, buddy.fishTreat.x, buddy.fishTreat.y, 3);
    }

    // Draw Mochi
    drawCat(ctx, {
      coatId: buddy.coatId,
      accessoryId: buddy.accessoryId,
      state: buddy.state,
      frameIndex: buddy.frameIndex,
      x: buddy.x,
      y: buddy.y,
      scale: SCALE,
      flipX: buddy.dir < 0,
    });

    // Particles
    for (const p of buddy.particles) {
      const alpha = clamp(1 - p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.type === 'heart') {
        ctx.fillStyle = '#ff5d8f';
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        ctx.fillRect(px - 4, py - 3, 3, 3);
        ctx.fillRect(px + 1, py - 3, 3, 3);
        ctx.fillRect(px - 5, py, 10, 3);
        ctx.fillRect(px - 3, py + 3, 6, 3);
        ctx.fillRect(px - 1, py + 6, 2, 2);
      } else if (p.type === 'sparkle') {
        ctx.fillStyle = '#ffe066';
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        ctx.fillRect(px, py - 4, 3, 11);
        ctx.fillRect(px - 4, py, 11, 3);
      } else if (p.type === 'zzz') {
        ctx.fillStyle = isNight ? '#e0e7ff' : '#312e81';
        ctx.font = 'bold 14px Consolas, monospace';
        ctx.fillText('z', Math.round(p.x), Math.round(p.y));
      }
      ctx.restore();
    }
  }

  function tick(dt) {
    cloudOffset += dt * 0.008;

    // Gentle stat drift
    buddy.hunger = clamp(buddy.hunger - dt * 0.0007, 0, 100);
    if (buddy.state === 'sleep') {
      buddy.energy = clamp(buddy.energy + dt * 0.004, 0, 100);
    } else {
      buddy.energy = clamp(buddy.energy - dt * 0.0005, 0, 100);
    }

    // Speech timer
    if (buddy.speechTimer > 0) {
      buddy.speechTimer -= dt;
      if (buddy.speechTimer <= 0) {
        buddy.speechText = '';
        speechEl.classList.remove('visible');
      }
    }

    // Fish treat timer
    if (buddy.fishTreat) {
      buddy.fishTreat.timer -= dt;
      if (buddy.fishTreat.timer <= 0) buddy.fishTreat = null;
    }

    // Particles
    for (let i = buddy.particles.length - 1; i >= 0; i--) {
      const p = buddy.particles[i];
      p.life += dt;
      p.x += p.vx * (dt / 1000);
      p.y += p.vy * (dt / 1000);
      if (p.life >= p.maxLife) buddy.particles.splice(i, 1);
    }

    // Frame animation
    const frameDur =
      buddy.state === 'walk' ? 140 :
      buddy.state === 'happy' ? 180 :
      buddy.state === 'eat' ? 220 :
      buddy.state === 'sleep' ? 600 :
      buddy.state === 'drag' ? 160 : 400;

    buddy.frameElapsed += dt;
    if (buddy.frameElapsed >= frameDur) {
      buddy.frameElapsed %= frameDur;
      buddy.frameIndex += 1;
      if (buddy.state === 'walk' && buddy.frameIndex % 2 === 0 && buddy.stepSoundCooldown <= 0) {
        Sound.playStep();
        buddy.stepSoundCooldown = 220;
      }
    }
    buddy.stepSoundCooldown = Math.max(0, buddy.stepSoundCooldown - dt);

    // Gravity when airborne & not dragging
    if (!isDragging && buddy.y < GROUND_Y) {
      buddy.vy = Math.min(buddy.vy + 1150 * (dt / 1000), 750);
      buddy.y += buddy.vy * (dt / 1000);
      if (buddy.y >= GROUND_Y) {
        buddy.y = GROUND_Y;
        if (buddy.vy > 140) {
          Sound.playLand();
          spawnParticle('sparkle', 3, buddy.x + SPRITE_PX / 2, GROUND_Y + SPRITE_PX - 8);
        }
        buddy.vy = 0;
      }
    }

    if (isDragging) return;

    // Autonomous AI
    buddy.stateElapsed += dt;

    if (buddy.state === 'idle') {
      buddy.blinkTimer -= dt;
      if (buddy.blinkTimer <= 0) {
        buddy.blinkTimer = 2400 + Math.random() * 2800;
        setState('blink', 150);
        return;
      }
      if (buddy.stateElapsed >= buddy.stateDuration) {
        const roll = Math.random();
        if (buddy.energy < 25 || roll < 0.16) {
          setState('sleep', 7500 + Math.random() * 4500);
          btnSleep.textContent = 'Wake Up';
          Sound.playYawn();
        } else if (roll < 0.78) {
          buddy.dir = Math.random() < 0.5 ? -1 : 1;
          setState('walk', 1800 + Math.random() * 2200);
        } else {
          setState('idle', 2000 + Math.random() * 2000);
        }
      }
    } else if (buddy.state === 'blink') {
      if (buddy.stateElapsed >= buddy.stateDuration) {
        setState('idle', 1800 + Math.random() * 2000);
      }
    } else if (buddy.state === 'walk') {
      buddy.x += buddy.dir * 66 * (dt / 1000);
      if (buddy.x <= 20) {
        buddy.x = 20;
        buddy.dir = 1;
      } else if (buddy.x >= W - SPRITE_PX - 20) {
        buddy.x = W - SPRITE_PX - 20;
        buddy.dir = -1;
      }
      if (buddy.stateElapsed >= buddy.stateDuration) {
        setState('idle', 2000 + Math.random() * 2000);
      }
    } else if (buddy.state === 'sleep') {
      buddy.sleepZTimer += dt;
      if (buddy.sleepZTimer >= 950) {
        buddy.sleepZTimer = 0;
        spawnParticle('zzz', 1, buddy.x + SPRITE_PX * 0.72, buddy.y + 16);
      }
      if (buddy.stateElapsed >= buddy.stateDuration) {
        setState('idle', 2400);
        btnSleep.textContent = 'Sleep';
      }
    } else if (buddy.state === 'happy' || buddy.state === 'eat') {
      if (buddy.stateElapsed >= buddy.stateDuration) {
        setState('idle', 2000);
      }
    }
  }

  let statTick = 0;
  function loop(now) {
    const dt = Math.min(50, Math.max(1, now - lastTime));
    lastTime = now;

    tick(dt);
    drawScene();

    statTick += dt;
    if (statTick >= 500) {
      statTick = 0;
      updateStatBars();
    }
    requestAnimationFrame(loop);
  }

  applyTheme();
  applySoundUI();
  renderChips();
  updateStatBars();
  say('Meow! Click me!', 2600);
  requestAnimationFrame(loop);
})();
