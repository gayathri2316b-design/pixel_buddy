const assert = require('assert');
const { SPRITE_SIZE, PALETTES, CHARACTERS, ACCESSORIES, renderSprite } = require('../src/sprites');
const { STATES, BuddyEngine } = require('../src/buddyEngine');
const { createTrayPngBuffer } = require('../src/trayIcon');

function testSprites() {
  const requiredStates = ['idle', 'blink', 'walk', 'sleep', 'happy', 'drag'];
  const validKeys = new Set(['.', 'O', 'B', 'S', 'L', 'E', 'C', 'A']);

  for (const [petId, pet] of Object.entries(CHARACTERS)) {
    assert(PALETTES[petId], `Missing palettes for ${petId}`);
    assert(PALETTES[petId][pet.defaultPalette], `Invalid default palette for ${petId}`);
    assert(Array.isArray(pet.chatter) && pet.chatter.length > 0, `Missing chatter for ${petId}`);

    for (const state of requiredStates) {
      const frames = pet.frames[state];
      assert(Array.isArray(frames) && frames.length >= 1, `${petId} missing frames for ${state}`);
      for (let f = 0; f < frames.length; f++) {
        const grid = frames[f];
        assert.strictEqual(grid.length, SPRITE_SIZE, `${petId}.${state}[${f}] height must be ${SPRITE_SIZE}`);
        for (let r = 0; r < grid.length; r++) {
          assert.strictEqual(
            grid[r].length,
            SPRITE_SIZE,
            `${petId}.${state}[${f}] row ${r} width must be ${SPRITE_SIZE}, got ${grid[r].length}`
          );
          for (const ch of grid[r]) {
            assert(validKeys.has(ch), `Unknown pixel key '${ch}' in ${petId}.${state}[${f}] row ${r}`);
          }
        }
      }
    }
  }
}

function testRenderSprite() {
  for (const petId of Object.keys(CHARACTERS)) {
    for (const accId of Object.keys(ACCESSORIES)) {
      const rects = [];
      const mockCtx = {
        fillStyle: '',
        fillRect(x, y, w, h) {
          rects.push({ x, y, w, h, color: this.fillStyle });
        },
      };
      renderSprite(mockCtx, {
        petId,
        paletteId: CHARACTERS[petId].defaultPalette,
        state: 'idle',
        frameIndex: 0,
        accessoryId: accId,
        pixelScale: 5,
        flipX: true,
      });
      assert(rects.length > 20, `Expected drawn pixels for ${petId} with ${accId}`);
    }
  }
}

function testBuddyEngine() {
  // Deterministic RNG returning 0.2 (triggers walk on roll < 0.78, direction -1 since < 0.5)
  const engine = new BuddyEngine({
    petId: 'cat',
    paletteId: 'ginger',
    rng: () => 0.2,
  });

  // Petting triggers happy state, hearts, and speech
  engine.pet(['Meow~!']);
  assert.strictEqual(engine.state, STATES.HAPPY);
  assert.strictEqual(engine.speechText, 'Meow~!');
  assert.strictEqual(engine.particles.length, 5);

  // Advance past happy duration -> back to idle
  engine.tick(1900);
  assert.strictEqual(engine.state, STATES.IDLE);

  // Toggle sleep -> sleep state, then toggle again -> idle
  engine.toggleSleep();
  assert.strictEqual(engine.state, STATES.SLEEP);
  engine.tick(1000);
  assert(engine.particles.some((p) => p.type === 'zzz'), 'Expected Zzz particle while sleeping');
  engine.toggleSleep();
  assert.strictEqual(engine.state, STATES.IDLE);

  // Dragging and dropping in air with gravity lands smoothly on groundY
  engine.startDrag();
  assert.strictEqual(engine.state, STATES.DRAG);
  engine.endDrag(false);
  assert.strictEqual(engine.isFalling, true);

  let bounds = { currentX: 200, currentY: 100, minX: 0, maxX: 1000, groundY: 300 };
  for (let i = 0; i < 60; i++) {
    const step = engine.tick(20, bounds);
    bounds.currentX += step.dx;
    bounds.currentY += step.dy;
  }
  assert.strictEqual(engine.isFalling, false);
  assert.strictEqual(Math.round(bounds.currentY), 300);

  // Walking reverses direction at minX boundary
  engine.setState(STATES.WALK, { durationMs: 3000 });
  engine.direction = -1;
  bounds = { currentX: 2, currentY: 300, minX: 0, maxX: 500, groundY: 300 };
  const walkStep = engine.tick(100, bounds);
  assert.strictEqual(walkStep.dx, -2);
  assert.strictEqual(engine.direction, 1);
}

function testTrayIconPng() {
  const buf = createTrayPngBuffer();
  assert(Buffer.isBuffer(buf));
  assert(buf.length > 50);
  assert.strictEqual(buf[0], 137);
  assert.strictEqual(buf[1], 80); // P
  assert.strictEqual(buf[2], 78); // N
  assert.strictEqual(buf[3], 71); // G
}

testSprites();
testRenderSprite();
testBuddyEngine();
testTrayIconPng();
console.log('All Pixel Buddy tests passed!');
