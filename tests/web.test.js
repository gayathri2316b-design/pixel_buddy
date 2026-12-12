const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const WEB_DIR = path.resolve(__dirname, '..', 'web');

function testWebSprites() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(WEB_DIR, 'sprites.js'), 'utf8'), ctx);

  const sprites = ctx.window.CatSprites;
  assert(sprites, 'CatSprites should attach to window');

  const states = ['idle', 'blink', 'walk', 'happy', 'eat', 'sleep', 'drag'];
  for (const state of states) {
    const frames = sprites.FRAMES[state];
    assert(Array.isArray(frames) && frames.length > 0, `Missing frames for ${state}`);
    frames.forEach((grid, idx) => {
      assert.strictEqual(grid.length, sprites.SIZE, `${state}[${idx}] height mismatch`);
      grid.forEach((row, r) => {
        assert.strictEqual(row.length, sprites.SIZE, `${state}[${idx}] row ${r} width mismatch`);
      });
    });
  }

  for (const coatId of Object.keys(sprites.COATS)) {
    for (const accessoryId of Object.keys(sprites.ACCESSORIES)) {
      const rects = [];
      const mockCtx = {
        fillStyle: '',
        fillRect(x, y, w, h) {
          rects.push({ x, y, w, h, color: this.fillStyle });
        },
      };
      sprites.drawCat(mockCtx, {
        coatId,
        accessoryId,
        state: 'idle',
        frameIndex: 0,
        x: 10,
        y: 20,
        scale: 5,
        flipX: false,
      });
      assert(rects.length > 30, `Expected drawn pixels for coat=${coatId}, acc=${accessoryId}`);
    }
  }
}

function testWebSound() {
  function mkParam() {
    return {
      setValueAtTime() {},
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
    };
  }

  class MockAudioContext {
    constructor() {
      this.currentTime = 0;
      this.state = 'running';
      this.destination = {};
    }
    resume() {
      return Promise.resolve();
    }
    createOscillator() {
      return { type: '', frequency: mkParam(), connect() {}, start() {}, stop() {} };
    }
    createGain() {
      return { gain: mkParam(), connect() {} };
    }
  }

  const ctx = { window: { AudioContext: MockAudioContext } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(WEB_DIR, 'sound.js'), 'utf8'), ctx);

  const sound = ctx.window.CatSound;
  assert(sound, 'CatSound should attach to window');

  sound.setEnabled(true);
  assert.strictEqual(sound.isEnabled(), true);
  sound.playMeow();
  sound.playPurr();
  sound.playStep();
  sound.playHappyJump();
  sound.playEat();
  sound.playYawn();
  sound.playPickup();
  sound.playLand();

  sound.setEnabled(false);
  assert.strictEqual(sound.isEnabled(), false);
}

testWebSprites();
testWebSound();
console.log('All web Pixel Cat tests passed!');
