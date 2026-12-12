(() => {
  const { SPRITE_SIZE, PALETTES, CHARACTERS, ACCESSORIES, renderSprite } = window.PixelSprites;

  const canvas = document.getElementById('preview-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const previewStage = document.getElementById('preview-stage');
  const previewTitle = document.getElementById('preview-title');
  const statePillsEl = document.getElementById('state-pills');
  const charGridEl = document.getElementById('char-grid');
  const paletteRowEl = document.getElementById('palette-row');
  const accessoryRowEl = document.getElementById('accessory-row');
  const sizeRowEl = document.getElementById('size-row');
  const customNameInput = document.getElementById('custom-name');

  const optWalk = document.getElementById('opt-walk');
  const optGravity = document.getElementById('opt-gravity');
  const optChatter = document.getElementById('opt-chatter');
  const optOnTop = document.getElementById('opt-ontop');

  const btnGround = document.getElementById('btn-ground');
  const btnQuit = document.getElementById('btn-quit');

  const PREVIEW_STATES = [
    { id: 'idle', label: 'Idle' },
    { id: 'walk', label: 'Walk' },
    { id: 'sleep', label: 'Sleep' },
    { id: 'happy', label: 'Happy' },
    { id: 'drag', label: 'Picked Up' },
  ];

  const SIZES = [
    { scale: 4, label: 'S' },
    { scale: 5, label: 'M' },
    { scale: 6, label: 'L' },
  ];

  let config = {
    petId: 'cat',
    paletteId: 'ginger',
    accessoryId: 'none',
    pixelScale: 5,
    autoWalkEnabled: true,
    gravityEnabled: true,
    chatterEnabled: true,
    alwaysOnTop: true,
    customName: '',
  };

  let previewState = 'idle';
  let previewFrame = 0;
  let lastFrameAt = performance.now();

  async function savePartial(partial) {
    const updated = await window.buddyAPI.saveConfig(partial);
    if (updated) {
      config = updated;
      renderControls();
    }
  }

  function renderControls() {
    const pet = CHARACTERS[config.petId] || CHARACTERS.cat;
    const displayName = (config.customName || '').trim() || pet.name;
    previewTitle.textContent = `${displayName} — ${pet.species}`;

    // State pills
    statePillsEl.innerHTML = '';
    for (const s of PREVIEW_STATES) {
      const btn = document.createElement('button');
      btn.className = `pill ${previewState === s.id ? 'active' : ''}`;
      btn.textContent = s.label;
      btn.addEventListener('click', () => {
        previewState = s.id;
        previewFrame = 0;
        renderControls();
      });
      statePillsEl.appendChild(btn);
    }

    // Characters
    charGridEl.innerHTML = '';
    for (const petItem of Object.values(CHARACTERS)) {
      const card = document.createElement('div');
      card.className = `char-card ${config.petId === petItem.id ? 'active' : ''}`;
      card.innerHTML = `<div class="char-name">${petItem.name}</div><div class="char-species">${petItem.species}</div>`;
      card.addEventListener('click', () => {
        savePartial({
          petId: petItem.id,
          paletteId: petItem.defaultPalette,
        });
      });
      charGridEl.appendChild(card);
    }

    // Palettes
    paletteRowEl.innerHTML = '';
    const petPalettes = PALETTES[pet.id];
    for (const [palId, pal] of Object.entries(petPalettes)) {
      const sw = document.createElement('button');
      sw.className = `swatch ${config.paletteId === palId ? 'active' : ''}`;
      sw.innerHTML = `<span class="swatch-dot" style="background:${pal.B}"></span><span>${pal.label}</span>`;
      sw.addEventListener('click', () => savePartial({ paletteId: palId }));
      paletteRowEl.appendChild(sw);
    }

    // Accessories
    accessoryRowEl.innerHTML = '';
    for (const acc of Object.values(ACCESSORIES)) {
      const chip = document.createElement('button');
      chip.className = `pill ${config.accessoryId === acc.id ? 'active' : ''}`;
      chip.textContent = acc.label;
      chip.addEventListener('click', () => savePartial({ accessoryId: acc.id }));
      accessoryRowEl.appendChild(chip);
    }

    // Sizes
    sizeRowEl.innerHTML = '';
    for (const sz of SIZES) {
      const chip = document.createElement('button');
      chip.className = `pill ${config.pixelScale === sz.scale ? 'active' : ''}`;
      chip.textContent = sz.label;
      chip.addEventListener('click', () => savePartial({ pixelScale: sz.scale }));
      sizeRowEl.appendChild(chip);
    }

    if (document.activeElement !== customNameInput) {
      customNameInput.value = config.customName || '';
    }

    optWalk.checked = !!config.autoWalkEnabled;
    optGravity.checked = !!config.gravityEnabled;
    optChatter.checked = !!config.chatterEnabled;
    optOnTop.checked = !!config.alwaysOnTop;
  }

  function renderPreview(timestamp) {
    const interval = previewState === 'walk' ? 150 : previewState === 'sleep' ? 600 : 320;
    if (timestamp - lastFrameAt >= interval) {
      lastFrameAt = timestamp;
      previewFrame += 1;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = 5;
    const size = SPRITE_SIZE * scale;
    const offset = Math.round((canvas.width - size) / 2);

    renderSprite(ctx, {
      petId: config.petId,
      paletteId: config.paletteId,
      state: previewState,
      frameIndex: previewFrame,
      accessoryId: config.accessoryId,
      pixelScale: scale,
      offsetX: offset,
      offsetY: offset,
    });

    requestAnimationFrame(renderPreview);
  }

  previewStage.addEventListener('click', () => {
    previewState = 'happy';
    previewFrame = 0;
    renderControls();
  });

  customNameInput.addEventListener('input', () => {
    savePartial({ customName: customNameInput.value });
  });

  optWalk.addEventListener('change', () => savePartial({ autoWalkEnabled: optWalk.checked }));
  optGravity.addEventListener('change', () => savePartial({ gravityEnabled: optGravity.checked }));
  optChatter.addEventListener('change', () => savePartial({ chatterEnabled: optChatter.checked }));
  optOnTop.addEventListener('change', () => savePartial({ alwaysOnTop: optOnTop.checked }));

  btnGround.addEventListener('click', () => window.buddyAPI.resetToGround());
  btnQuit.addEventListener('click', () => window.buddyAPI.quitApp());

  window.buddyAPI.onConfigUpdated((next) => {
    config = next;
    renderControls();
  });

  async function init() {
    const initial = await window.buddyAPI.getConfig();
    if (initial) config = initial;
    renderControls();
    requestAnimationFrame(renderPreview);
  }

  init();
})();
