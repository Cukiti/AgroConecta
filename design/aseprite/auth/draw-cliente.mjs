import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const width = 96;
const height = 128;
const palette = {
  o: '#16392C',
  k: '#102C2B',
  d: '#28573C',
  g: '#518349',
  l: '#88AC60',
  h: '#C4D58B',
  t: '#51362F',
  b: '#8F6042',
  a: '#BA8955',
  y: '#D4AC65',
  w: '#FFF5DB',
  r: '#AE5545',
  v: '#D9E5BF',
};

function canvas() {
  const cells = Array.from({ length: height }, () => Array(width).fill('.'));
  return {
    p(x, y, color) {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && x < width && y >= 0 && y < height) cells[y][x] = color;
    },
    rect(x, y, w, h, color) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, color);
    },
    line(x, y, u, v, color, stroke = 1) {
      const steps = Math.max(Math.abs(u - x), Math.abs(v - y));
      for (let i = 0; i <= steps; i++) {
        const px = x + (u - x) * (steps ? i / steps : 0);
        const py = y + (v - y) * (steps ? i / steps : 0);
        this.rect(px - (stroke >> 1), py - (stroke >> 1), stroke, stroke, color);
      }
    },
    ell(cx, cy, rx, ry, color) {
      for (let y = -ry; y <= ry; y++)
        for (let x = -rx; x <= rx; x++)
          if (x * x / (rx * rx) + y * y / (ry * ry) <= 1) this.p(cx + x, cy + y, color);
    },
    rows() {
      return cells.map((row) => row.join(''));
    },
  };
}

function mix(side, front, turn) {
  return side + (front - side) * turn;
}

function pose(frame) {
  if (frame <= 6) {
    return { bob: [0, 0, 1, 1, 0, 0][frame - 1], blink: frame === 4, lift: 0.1, turn: 0, smile: 0 };
  }
  if (frame <= 14) {
    const lift = [0.3, 0.55, 0.8, 1, 1, 0.85, 0.65, 0.45][frame - 7];
    return { bob: frame === 11 ? 1 : 0, blink: false, lift, turn: 0, smile: 0 };
  }
  const step = (frame - 15) / 7;
  return { bob: 0, blink: false, lift: 0.25, turn: step, smile: Math.max(0, (step - 0.35) / 0.65) };
}

function fruit(layer, x, y) {
  layer.ell(x, y, 5, 5, 'o');
  layer.ell(x, y, 4, 4, 'r');
  layer.p(x - 2, y - 1, 'y');
  layer.p(x - 1, y - 2, 'w');
  layer.rect(x, y - 6, 2, 3, 'd');
  layer.p(x + 2, y - 5, 'g');
}

function hand(layer, x, y) {
  layer.rect(x, y, 6, 5, 'o');
  layer.rect(x + 1, y, 4, 4, 'a');
  layer.p(x + 1, y, 'y');
  layer.p(x + 3, y + 1, 't');
}

function limb(layer, x, y, u, v) {
  layer.line(x, y, u, v, 'o', 5);
  layer.line(x, y, u, v, 'a', 3);
}

function eyes(face, cx, y, p, side) {
  const dy = p.lift > 0.65 ? -1 : 0;
  if (p.blink) {
    face.line(cx - 6, y + 1, cx - 2, y + 1, 't');
    if (!side) face.line(cx + 2, y + 1, cx + 6, y + 1, 't');
    return;
  }
  const spots = side ? [cx - 6] : [cx - 6, cx + 2];
  for (const ex of spots) {
    face.rect(ex, y - 3 + dy, 5, 2, 't');
    face.rect(ex, y + dy, 4, 4, 'w');
    face.rect(ex + 1, y + 1 + dy, 2, 2, 'k');
    face.p(ex + 2, y + dy, 'y');
  }
  if (side) face.rect(cx - 9, y + 5, 3, 2, 't');
  else face.rect(cx - 1, y + 6, 2, 3, 't');
  if (p.smile > 0.45 && !side) {
    face.p(cx - 5, y + 11, 't');
    face.p(cx - 3, y + 13, 't');
    face.p(cx - 1, y + 13, 'r');
    face.p(cx + 1, y + 13, 'r');
    face.p(cx + 3, y + 13, 't');
    face.p(cx + 5, y + 11, 't');
    face.p(cx - 6, y + 9, 'r');
    face.p(cx + 6, y + 9, 'r');
  } else if (side) face.line(cx - 8, y + 10, cx - 5, y + 10, 't');
  else face.line(cx - 3, y + 12, cx + 3, y + 12, 't');
}

function draw(frame) {
  const ground = canvas();
  const body = canvas();
  const faceLayer = canvas();
  const p = pose(frame);
  const side = p.turn < 0.45;
  const y = 16 + p.bob;
  const cx = side ? 50 : 48;

  ground.ell(48, 122, 24, 4, 't');
  ground.ell(48, 121, 16, 2, 'b');

  const hip = y + 64;
  if (side) {
    body.line(cx + 1, hip, cx + 3, 116, 'o', 6);
    body.line(cx - 3, hip, cx - 7, 116, 'o', 6);
    body.line(cx + 1, hip, cx + 3, 116, 'k', 4);
    body.line(cx - 3, hip, cx - 7, 116, 'k', 4);
    body.rect(cx, 114, 8, 3, 't');
    body.rect(cx - 10, 114, 8, 3, 't');
    body.rect(cx, 117, 8, 2, 'o');
    body.rect(cx - 10, 117, 8, 2, 'o');
  } else {
    body.line(cx - 6, hip, cx - 8, 116, 'o', 6);
    body.line(cx + 6, hip, cx + 8, 116, 'o', 6);
    body.line(cx - 6, hip, cx - 8, 116, 'k', 4);
    body.line(cx + 6, hip, cx + 8, 116, 'k', 4);
    body.rect(cx - 12, 114, 8, 3, 't');
    body.rect(cx + 4, 114, 8, 3, 't');
    body.rect(cx - 12, 117, 8, 2, 'o');
    body.rect(cx + 4, 117, 8, 2, 'o');
  }

  const shirtX = side ? cx - 11 : cx - 16;
  const shirtW = side ? 22 : 32;
  const shirtY = y + 38;
  body.rect(shirtX - 1, shirtY - 1, shirtW + 2, 28, 'o');
  body.rect(shirtX, shirtY, shirtW, 26, 'w');
  body.rect(shirtX + 2, shirtY + 1, Math.max(4, shirtW - 8), 3, 'v');
  const placket = shirtX + Math.round(shirtW / 2);
  body.line(placket, shirtY, placket, shirtY + 14, 'y');
  body.line(placket - 4, shirtY, placket, shirtY + 6, 'y');
  body.line(placket + 3, shirtY, placket, shirtY + 6, 'y');

  const fruitX = side ? cx - 22 : cx - 1;
  const fruitY = Math.round(mix(shirtY + 16, y + 20, p.lift));
  const elbowX = side ? cx - 16 : cx - 14;
  const elbowY = Math.round(mix(shirtY + 12, y + 28, p.lift));
  limb(body, side ? cx - 8 : cx - 14, shirtY + 4, elbowX, elbowY);
  limb(body, elbowX, elbowY, fruitX, fruitY);
  hand(body, fruitX - 2, fruitY);
  fruit(body, fruitX, fruitY - 8);
  if (side) {
    limb(body, cx + 8, shirtY + 4, cx + 12, shirtY + 20);
    hand(body, cx + 10, shirtY + 20);
  } else {
    limb(body, cx + 14, shirtY + 4, cx + 18, shirtY + 18);
    hand(body, cx + 16, shirtY + 18);
  }

  body.rect(cx - 3, y + 32, 6, 6, 'a');
  body.rect(cx - 4, y + 32, 1, 6, 'o');
  body.rect(cx + 3, y + 32, 1, 6, 'o');

  body.ell(cx, y + 20, side ? 11 : 13, 13, 'o');
  body.ell(cx, y + 20, side ? 9 : 11, 11, 'a');
  body.rect(cx - (side ? 7 : 9), y + 14, side ? 7 : 9, 4, 'y');
  if (side) {
    body.ell(cx + 3, y + 8, 11, 8, 'o');
    body.ell(cx + 3, y + 8, 9, 6, 't');
    body.rect(cx - 4, y + 12, 16, 6, 't');
    body.rect(cx + 6, y + 16, 7, 8, 't');
    body.p(cx + 8, y + 7, 'b');
    body.rect(cx + 9, y + 22, 4, 6, 'a');
    body.rect(cx + 12, y + 23, 2, 4, 'o');
  } else {
    body.ell(cx, y + 8, 14, 8, 'o');
    body.ell(cx, y + 8, 12, 6, 't');
    body.rect(cx - 13, y + 12, 26, 8, 't');
    body.rect(cx - 15, y + 16, 6, 10, 't');
    body.rect(cx + 9, y + 16, 6, 10, 't');
    body.p(cx - 8, y + 7, 'b');
    body.p(cx + 6, y + 7, 'b');
    body.rect(cx - 16, y + 22, 4, 6, 'a');
    body.rect(cx + 12, y + 22, 4, 6, 'a');
    body.rect(cx - 17, y + 23, 2, 4, 'o');
    body.rect(cx + 15, y + 23, 2, 4, 'o');
  }

  eyes(faceLayer, cx, y + 18, p, side);
  return [ground.rows(), body.rows(), faceLayer.rows()];
}

const frames = Array.from({ length: 22 }, (_, index) => draw(index + 1));
fs.writeFileSync(
  path.join(root, 'cliente-data.json'),
  JSON.stringify({
    jobs: [
      {
        id: 'cliente',
        width,
        height,
        palette,
        tags: [
          { name: 'reposo', from: 1, to: 6 },
          { name: 'encima', from: 7, to: 14 },
          { name: 'elegido', from: 15, to: 22 },
        ],
        frames,
      },
    ],
  }),
);
console.log('Cliente: 22 fotogramas de 96 x 128');
