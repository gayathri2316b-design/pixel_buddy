const zlib = require('zlib');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function hexToRgba(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    255,
  ];
}

/**
 * Generate a 16x16 PNG Buffer for the system tray icon.
 */
function createTrayPngBuffer(petId = 'bunny') {
  const width = 16;
  const height = 16;
  const catGrid = [
    '................',
    '..OO........OO..',
    '.OBSO......OSBO.',
    '.OBBOOOOOOOBBBO.',
    '.OBBBBBBBBBBBBO.',
    '.OBBEBBBBBBBEBO.',
    '.OBCBBBAABBBCBO.',
    '..OBBLLLLLLBBO..',
    '...OOBBBBBBOO...',
    '..OBBLLLLLLBBO..',
    '..OBBBBBBBBBBO..',
    '..OBBLLLLLLBBO..',
    '..OBBBBBBBBBBO..',
    '..OO.OO..OO.OO..',
    '................',
    '................',
  ];

  const bunnyGrid = [
    '.......OOO......',
    '......OBPO..OOO.',
    '.....OBPO..OBPO.',
    '....OBBO..OBBO..',
    '....OOBBBBBBOO..',
    '...OBBBBBBBBBBO.',
    '..OBBEBBBBBEBBBO',
    '..OBCBBAAABBCBO.',
    '..OKKBBBBBBBKKO.',
    '.OKKKOBBBBOKKKO.',
    '.OKDKOBBBBOKDKO.',
    '..OKOOBBBBOOKO..',
    '...O.OBBBBO.O...',
    '.....OB..BO.....',
    '.....OO..OO.....',
    '................',
  ];

  const grid = petId === 'bunny' ? bunnyGrid : catGrid;

  const colors = petId === 'bunny'
    ? {
        O: hexToRgba('#1b1f4b'),
        B: hexToRgba('#ffffff'),
        P: hexToRgba('#ff758f'),
        E: hexToRgba('#141840'),
        C: hexToRgba('#ff7a90'),
        A: hexToRgba('#ff90a6'),
        K: hexToRgba('#ff7d1a'),
        D: hexToRgba('#d9531e'),
      }
    : {
        O: hexToRgba('#2d1e2f'),
        B: hexToRgba('#f79d5c'),
        S: hexToRgba('#d96b38'),
        L: hexToRgba('#fff1e0'),
        E: hexToRgba('#222034'),
        C: hexToRgba('#ff7b9c'),
        A: hexToRgba('#ff5d73'),
      };

  const stride = 1 + width * 4;
  const raw = Buffer.alloc(stride * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // PNG filter type 0
    const row = grid[y] || '';
    for (let x = 0; x < width; x++) {
      const ch = row[x];
      const rgba = colors[ch] || [0, 0, 0, 0];
      const idx = rowStart + 1 + x * 4;
      raw[idx] = rgba[0];
      raw[idx + 1] = rgba[1];
      raw[idx + 2] = rgba[2];
      raw[idx + 3] = rgba[3];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw);

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

module.exports = { createTrayPngBuffer };
