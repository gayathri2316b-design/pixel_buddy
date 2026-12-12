window.CatSprites = (() => {
  const SIZE = 16;

  const COATS = {
    ginger: {
      label: 'Ginger',
      O: '#2d1e2f',
      B: '#f79d5c',
      S: '#d96b38',
      L: '#fff1e0',
      E: '#222034',
      C: '#ff7b9c',
      A: '#ff5d73',
    },
    tuxedo: {
      label: 'Tuxedo',
      O: '#16161d',
      B: '#333647',
      S: '#212330',
      L: '#f5f7fa',
      E: '#7df9aa',
      C: '#ff8da1',
      A: '#ff708d',
    },
    lavender: {
      label: 'Lavender',
      O: '#2b2038',
      B: '#c39be8',
      S: '#9a6dc9',
      L: '#fbf2ff',
      E: '#2b2038',
      C: '#ff8ec7',
      A: '#ff66b3',
    },
    matcha: {
      label: 'Matcha',
      O: '#1b302b',
      B: '#7ee0b8',
      S: '#48b58b',
      L: '#effef7',
      E: '#1b302b',
      C: '#ff8fa3',
      A: '#ff6b8b',
    },
  };

  const FRAMES = {
    idle: [
      [
        '................',
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBBEBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO...',
        '..OBBLLLLLLBBOOO',
        '..OBBBBBBBBBOBSO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBBOO.',
        '..OO.OO..OO.OO..',
        '................',
      ],
      [
        '................',
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBBEBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO.OO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBOOBO',
        '..OBBLLLLLLBBOO.',
        '..OBBBBBBBBBOO..',
        '..OO.OO..OO.OO..',
        '................',
      ],
    ],
    blink: [
      [
        '................',
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBOOBBBBBBOOBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO...',
        '..OBBLLLLLLBBOOO',
        '..OBBBBBBBBBOBSO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBBOO.',
        '..OO.OO..OO.OO..',
        '................',
      ],
    ],
    walk: [
      [
        '................',
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBBEBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO...',
        '..OBBLLLLLLBBOOO',
        '..OBBBBBBBBBOBSO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBBOO.',
        '.OO..OO...OO..OO',
        '................',
      ],
      [
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBBEBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO.OO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBOOBO',
        '..OBBLLLLLLBBOO.',
        '..OBBBBBBBBBOO..',
        '...OO.OO.OO.OO..',
        '................',
        '................',
      ],
      [
        '................',
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBBEBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO...',
        '..OBBLLLLLLBBOOO',
        '..OBBBBBBBBBOBSO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBBOO.',
        '...OO..OO..OO...',
        '................',
      ],
      [
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBBEBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO...',
        '..OBBLLLLLLBBOOO',
        '..OBBBBBBBBBOBSO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBBOO.',
        '..OO...OO.OO....',
        '................',
        '................',
      ],
    ],
    happy: [
      [
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBOOBBBBBBOOBO.',
        '.OBOBBBBBBBBOBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '..OOBBBBBBBBOO..',
        '.OBBBLLLLLLBBBOO',
        '.OBBBBBBBBBBOBSO',
        '..OBBLLLLLLBOOBO',
        '...OBBBBBBBBOO..',
        '..OO.OO..OO.OO..',
        '................',
        '................',
      ],
      [
        '................',
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBOOBBBBBBOOBO.',
        '.OBOBBBBBBBBOBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '..OOBBBBBBBBOO..',
        '.OBBBLLLLLLBBBBO',
        '.OBBBBBBBBBBOBSO',
        '..OBBLLLLLLBBOO.',
        '..OO.OO..OO.OO..',
        '................',
        '................',
      ],
    ],
    eat: [
      [
        '................',
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBOOBBBBBBOOBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLOOLLBBO..',
        '...OOBBOOBBOO...',
        '..OBBLLLLLLBBOOO',
        '..OBBBBBBBBBOBSO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBBOO.',
        '..OO.OO..OO.OO..',
        '................',
      ],
      [
        '................',
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBSBBBBBBBBSBO.',
        '.OBBEBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO.OO',
        '..OBBLLLLLLBOOBO',
        '..OBBBBBBBBBOOBO',
        '..OBBLLLLLLBBOO.',
        '..OBBBBBBBBBOO..',
        '..OO.OO..OO.OO..',
        '................',
      ],
    ],
    sleep: [
      [
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '....OO....OO....',
        '...OBSOOOOSBO...',
        '..OBBBBBBBBBBO..',
        '.OBOOBBBBBBOOBO.',
        '.OBCBBBAABBBCBO.',
        '.OBBBBBBBBBBBBOO',
        '.OBSSLLLLLLSBBSO',
        '.OOBBBBBBBBBBOO.',
        '..OOOOOOOOOOOO..',
        '................',
      ],
      [
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '....OO....OO....',
        '...OBSOOOOSBO...',
        '..OBBBBBBBBBBO..',
        '.OBOOBBBBBBOOBO.',
        '.OBCBBBAABBBCBOO',
        '.OBSSLLLLLLSBBSO',
        '.OOBBBBBBBBBBOO.',
        '..OOOOOOOOOOOO..',
        '................',
      ],
    ],
    drag: [
      [
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBEBBBBBBBBEBO.',
        '.OBEBBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO...',
        '.OOOBBLLLLBBOOO.',
        '.OBOBBBBBBBBOBO.',
        '.OO.OBBLLBBO.OO.',
        '....OBBBBBBO....',
        '....OBBOOBBO....',
        '....OO....OO....',
        '................',
      ],
      [
        '..OO........OO..',
        '.OBSO......OSBO.',
        '.OBBOOOOOOOBBBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBEBBBBBBBBEBO.',
        '.OBEBBBBBBBBEBO.',
        '.OBCBBBAABBBCBO.',
        '..OBBLLLLLLBBO..',
        '...OOBBBBBBOO...',
        '..OOBBLLLLBBOO..',
        '.OBOBBBBBBBBOBO.',
        '.OO.OBBLLBBO.OO.',
        '....OBBBBBBO....',
        '...OBBO..OBBO...',
        '...OO......OO...',
        '................',
      ],
    ],
  };

  const ACCESSORIES = {
    none: { label: 'None', pixels: [] },
    bell: {
      label: 'Gold Bell',
      pixels: [
        { x: 5, y: 9, color: '#e63946' },
        { x: 6, y: 9, color: '#e63946' },
        { x: 7, y: 9, color: '#ffd166' },
        { x: 8, y: 9, color: '#ffd166' },
        { x: 9, y: 9, color: '#e63946' },
        { x: 10, y: 9, color: '#e63946' },
        { x: 7, y: 10, color: '#ffb703' },
        { x: 8, y: 10, color: '#ffd166' },
      ],
    },
    bow: {
      label: 'Pink Bow',
      pixels: [
        { x: 10, y: 2, color: '#ff5c8a' },
        { x: 12, y: 2, color: '#ff5c8a' },
        { x: 10, y: 3, color: '#c92a5b' },
        { x: 11, y: 3, color: '#ffc2d4' },
        { x: 12, y: 3, color: '#c92a5b' },
      ],
    },
    crown: {
      label: 'Crown',
      pixels: [
        { x: 5, y: 0, color: '#ffd54f' },
        { x: 7, y: 0, color: '#ffd54f' },
        { x: 8, y: 0, color: '#ffd54f' },
        { x: 10, y: 0, color: '#ffd54f' },
        { x: 5, y: 1, color: '#ffd54f' },
        { x: 6, y: 1, color: '#b27b16' },
        { x: 7, y: 1, color: '#ff5277' },
        { x: 8, y: 1, color: '#ff5277' },
        { x: 9, y: 1, color: '#b27b16' },
        { x: 10, y: 1, color: '#ffd54f' },
        { x: 5, y: 2, color: '#b27b16' },
        { x: 6, y: 2, color: '#ffd54f' },
        { x: 7, y: 2, color: '#ffd54f' },
        { x: 8, y: 2, color: '#ffd54f' },
        { x: 9, y: 2, color: '#ffd54f' },
        { x: 10, y: 2, color: '#b27b16' },
      ],
    },
  };

  function drawCat(ctx, { coatId, accessoryId, state, frameIndex, x, y, scale, flipX }) {
    const coat = COATS[coatId] || COATS.ginger;
    const anim = FRAMES[state] || FRAMES.idle;
    const grid = anim[frameIndex % anim.length];

    const put = (gx, gy, color) => {
      const px = flipX ? SIZE - 1 - gx : gx;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + px * scale), Math.round(y + gy * scale), scale, scale);
    };

    for (let r = 0; r < SIZE; r++) {
      const row = grid[r];
      for (let c = 0; c < SIZE; c++) {
        const ch = row[c];
        if (ch === '.' || !coat[ch]) continue;
        put(c, r, coat[ch]);
      }
    }

    const acc = ACCESSORIES[accessoryId];
    if (acc && acc.pixels.length > 0 && state !== 'sleep') {
      const bounce = state === 'walk' && frameIndex % 2 === 1 ? -1 : 0;
      for (const p of acc.pixels) {
        if (p.y + bounce >= 0 && p.y + bounce < SIZE) {
          put(p.x, p.y + bounce, p.color);
        }
      }
    }
  }

  function drawFish(ctx, x, y, scale) {
    const fish = [
      '..OOOO....',
      '.OLLLLOO..',
      'OLLBBLOLLO',
      'OLLLLLLLLO',
      '.OLLLLOO..',
      '..OOOO....',
    ];
    const map = { O: '#1f2937', L: '#7dd3fc', B: '#0ea5e9' };
    for (let r = 0; r < fish.length; r++) {
      for (let c = 0; c < fish[r].length; c++) {
        const ch = fish[r][c];
        if (map[ch]) {
          ctx.fillStyle = map[ch];
          ctx.fillRect(Math.round(x + c * scale), Math.round(y + r * scale), scale, scale);
        }
      }
    }
  }

  return { SIZE, COATS, FRAMES, ACCESSORIES, drawCat, drawFish };
})();
