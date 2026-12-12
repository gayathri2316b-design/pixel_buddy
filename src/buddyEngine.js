/**
 * Pure state machine and physics/animation controller for Pixel Buddy.
 * Works in both Electron renderer (window.BuddyEngine) and Node.js tests.
 */

const STATES = {
  IDLE: 'idle',
  BLINK: 'blink',
  WALK: 'walk',
  SLEEP: 'sleep',
  HAPPY: 'happy',
  DRAG: 'drag',
};

const FRAME_DURATIONS_MS = {
  idle: 420,
  blink: 150,
  walk: 140,
  sleep: 650,
  happy: 180,
  drag: 160,
};

class BuddyEngine {
  constructor(options = {}) {
    this.petId = options.petId || 'cat';
    this.paletteId = options.paletteId || 'ginger';
    this.accessoryId = options.accessoryId || 'none';
    this.pixelScale = options.pixelScale || 5;
    this.gravityEnabled = options.gravityEnabled !== undefined ? options.gravityEnabled : true;
    this.autoWalkEnabled = options.autoWalkEnabled !== undefined ? options.autoWalkEnabled : true;
    this.chatterEnabled = options.chatterEnabled !== undefined ? options.chatterEnabled : true;

    this.state = STATES.IDLE;
    this.direction = 1; // 1 = right, -1 = left
    this.frameIndex = 0;
    this.frameElapsedMs = 0;
    this.stateElapsedMs = 0;
    this.nextActionMs = 2600;
    this.nextBlinkMs = 2800;
    this.idleCyclesBeforeSleep = 0;

    // Velocity & falling physics (in screen coordinates)
    this.vy = 0;
    this.isFalling = false;

    // Particles & speech
    this.particles = [];
    this.particleAccumulatorMs = 0;
    this.speechText = '';
    this.speechRemainingMs = 0;

    // Random source (injectable for deterministic testing)
    this.rng = options.rng || Math.random;
  }

  setState(nextState, { durationMs = null } = {}) {
    if (this.state === nextState && durationMs === null) return;
    this.state = nextState;
    this.frameIndex = 0;
    this.frameElapsedMs = 0;
    this.stateElapsedMs = 0;
    if (durationMs !== null) {
      this.nextActionMs = durationMs;
    }
  }

  pet(chatterList = []) {
    if (this.state === STATES.DRAG) return;
    this.setState(STATES.HAPPY, { durationMs: 1800 });
    this.idleCyclesBeforeSleep = 0;
    this.spawnBurst('heart', 5);
    if (this.chatterEnabled && chatterList.length > 0) {
      const idx = Math.floor(this.rng() * chatterList.length);
      this.showSpeech(chatterList[idx], 2600);
    }
  }

  toggleSleep() {
    if (this.state === STATES.SLEEP) {
      this.setState(STATES.IDLE, { durationMs: 2400 });
      this.idleCyclesBeforeSleep = 0;
      this.spawnBurst('sparkle', 3);
      this.showSpeech('Yawn~ awake!', 2000);
    } else {
      this.setState(STATES.SLEEP, { durationMs: 14000 });
      this.showSpeech('Zzz...', 1800);
    }
  }

  startDrag() {
    this.isFalling = false;
    this.vy = 0;
    this.setState(STATES.DRAG, { durationMs: 999999 });
  }

  endDrag(onGround = false) {
    if (this.gravityEnabled && !onGround) {
      this.isFalling = true;
      this.vy = 0;
    } else {
      this.isFalling = false;
      this.vy = 0;
    }
    this.setState(STATES.IDLE, { durationMs: 1800 });
    this.idleCyclesBeforeSleep = 0;
  }

  showSpeech(text, durationMs = 2600) {
    this.speechText = text;
    this.speechRemainingMs = durationMs;
  }

  spawnParticle(type, xOffset = 0, yOffset = 0) {
    this.particles.push({
      type,
      x: xOffset + (this.rng() - 0.5) * 28,
      y: yOffset,
      vx: (this.rng() - 0.5) * 18,
      vy: -24 - this.rng() * 18,
      lifeMs: 0,
      maxLifeMs: type === 'zzz' ? 1700 : 1100,
    });
  }

  spawnBurst(type, count = 4) {
    for (let i = 0; i < count; i++) {
      this.spawnParticle(type, (i - (count - 1) / 2) * 8, -4);
    }
  }

  /**
   * Advance animation, autonomous behavior, particles, and optional horizontal/vertical motion.
   * Returns { dx, dy, stateChanged } where dx/dy are screen-pixel deltas to move the window.
   */
  tick(dtMs, boundsInfo = null) {
    const dtSec = dtMs / 1000;
    let dx = 0;
    let dy = 0;
    const prevState = this.state;

    // Advance sprite frame
    const frameDur = FRAME_DURATIONS_MS[this.state] || 300;
    this.frameElapsedMs += dtMs;
    if (this.frameElapsedMs >= frameDur) {
      this.frameElapsedMs %= frameDur;
      this.frameIndex += 1;
    }

    // Speech bubble timer
    if (this.speechRemainingMs > 0) {
      this.speechRemainingMs = Math.max(0, this.speechRemainingMs - dtMs);
      if (this.speechRemainingMs === 0) {
        this.speechText = '';
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.lifeMs += dtMs;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      if (p.lifeMs >= p.maxLifeMs) {
        this.particles.splice(i, 1);
      }
    }

    // Sleep Zzz particle emitter
    if (this.state === STATES.SLEEP) {
      this.particleAccumulatorMs += dtMs;
      if (this.particleAccumulatorMs >= 950) {
        this.particleAccumulatorMs = 0;
        this.spawnParticle('zzz', 12, -10);
      }
    } else {
      this.particleAccumulatorMs = 0;
    }

    // Gravity fall when released in air
    if (this.isFalling && this.state !== STATES.DRAG) {
      this.vy = Math.min(this.vy + 1400 * dtSec, 900);
      dy += this.vy * dtSec;
      if (boundsInfo && boundsInfo.currentY + dy >= boundsInfo.groundY) {
        dy = boundsInfo.groundY - boundsInfo.currentY;
        this.isFalling = false;
        this.vy = 0;
        this.spawnBurst('sparkle', 3);
      }
    }

    // State timers & transitions
    this.stateElapsedMs += dtMs;

    if (this.state === STATES.IDLE) {
      this.nextBlinkMs -= dtMs;
      if (this.nextBlinkMs <= 0) {
        this.nextBlinkMs = 2400 + this.rng() * 3200;
        this.setState(STATES.BLINK, { durationMs: 160 });
        return { dx: Math.round(dx), dy: Math.round(dy), stateChanged: this.state !== prevState };
      }

      if (this.stateElapsedMs >= this.nextActionMs) {
        this.idleCyclesBeforeSleep += 1;
        const roll = this.rng();

        if (this.idleCyclesBeforeSleep >= 5 && roll < 0.45) {
          this.idleCyclesBeforeSleep = 0;
          this.setState(STATES.SLEEP, { durationMs: 9000 + this.rng() * 6000 });
        } else if (this.autoWalkEnabled && roll < 0.78) {
          this.direction = this.rng() < 0.5 ? -1 : 1;
          this.setState(STATES.WALK, { durationMs: 1800 + this.rng() * 2600 });
        } else {
          this.setState(STATES.IDLE, { durationMs: 2000 + this.rng() * 2200 });
        }
      }
    } else if (this.state === STATES.BLINK) {
      if (this.stateElapsedMs >= this.nextActionMs) {
        this.setState(STATES.IDLE, { durationMs: 1800 + this.rng() * 2200 });
      }
    } else if (this.state === STATES.WALK) {
      const speedPxPerSec = 58;
      dx = this.direction * speedPxPerSec * dtSec;

      if (boundsInfo) {
        const nextX = boundsInfo.currentX + dx;
        if (nextX <= boundsInfo.minX) {
          dx = boundsInfo.minX - boundsInfo.currentX;
          this.direction = 1;
        } else if (nextX >= boundsInfo.maxX) {
          dx = boundsInfo.maxX - boundsInfo.currentX;
          this.direction = -1;
        }
      }

      if (this.stateElapsedMs >= this.nextActionMs) {
        this.setState(STATES.IDLE, { durationMs: 2200 + this.rng() * 2600 });
      }
    } else if (this.state === STATES.HAPPY) {
      if (this.stateElapsedMs >= this.nextActionMs) {
        this.setState(STATES.IDLE, { durationMs: 2200 + this.rng() * 2000 });
      }
    } else if (this.state === STATES.SLEEP) {
      if (this.stateElapsedMs >= this.nextActionMs) {
        this.setState(STATES.IDLE, { durationMs: 2600 });
      }
    }

    return {
      dx,
      dy,
      stateChanged: this.state !== prevState,
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    STATES,
    FRAME_DURATIONS_MS,
    BuddyEngine,
  };
}
if (typeof window !== 'undefined') {
  window.BuddyEngineModule = {
    STATES,
    FRAME_DURATIONS_MS,
    BuddyEngine,
  };
}
