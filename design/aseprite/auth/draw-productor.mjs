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
    return { bob: [0, 0, 1, 1, 0, 0][frame - 1], blink: frame === 4, bend: 0, harvest: 0, fill: 0, turn: 0, smile: 0 };
  }
  if (frame <= 14) {
    const step = frame - 7;
    const bend = [0.25, 0.55, 0.9, 0.9, 0.6, 0.25, 0.08, 0][step];
    const harvest = [0.35, 0.7, 1, 1, 0.45, 0.1, 0, 0][step];
    const fill = [0, 0.2, 0.55, 0.8, 1, 1, 1, 1][step];
    return { bob: frame === 13 ? 1 : 0, blink: false, bend, harvest, fill, turn: 0, smile: 0 };
  }
  const step = (frame - 15) / 7;
  return { bob: 0, blink: false, bend: 0, harvest: 0, fill: 1, turn: step, smile: Math.max(0, (step - 0.35) / 0.65) };
}

function draw(frame) {
  const ground = canvas();
  const body = canvas();
  const face = canvas();
  const p = pose(frame);
  const drop = Math.round(p.bend * 28);
  const lean = Math.round(p.bend * 10);
  const headX = mix(54, 48, p.turn) + lean * (1 - p.turn);
  const headY = 40 + p.bob + drop;
  const hipY = headY + 46;

  ground.ell(48, 120, 22, 4, 't');
  ground.ell(48, 119, 16, 2, 'b');
  for (const [x, height] of [[70, 18], [78, 14], [86, 16]]) {
    const stem = Math.max(4, Math.round(height * (1 - p.harvest * 0.75)));
    ground.line(x, 116, x, 116 - stem, 'd', 2);
    ground.ell(x - 2, 116 - stem, 4, 3, 'g');
    ground.p(x - 3, 114 - stem, 'h');
    if (p.harvest < 0.8) ground.p(x + 2, 115 - stem, 'y');
  }

  const legSpread = mix(5, 8, p.turn);
  body.line(46 - lean, hipY, 44 - legSpread, 116, 'o', 5);
  body.line(52 + lean * 0.3, hipY, 52 + legSpread, 116, 'o', 5);
  body.line(46 - lean, hipY, 44 - legSpread, 116, 'b', 3);
  body.line(52 + lean * 0.3, hipY, 52 + legSpread, 116, 'b', 3);
  body.rect(41 - legSpread, 114, 7, 5, 'k');
  body.rect(49 + legSpread, 114, 7, 5, 'k');

  const torsoW = Math.round(mix(20, 30, p.turn));
  const torsoX = Math.round(headX - torsoW / 2);
  const torsoY = headY + 12;
  body.rect(torsoX - 1, torsoY - 1, torsoW + 2, 36, 'o');
  body.rect(torsoX, torsoY, torsoW, 34, 'd');
  body.rect(torsoX + 2, torsoY + 2, Math.max(4, torsoW - 8), 6, 'g');
  body.rect(torsoX + Math.round(torsoW * 0.42), torsoY, 3, 34, 'g');

  const basketX = mix(30, 40, p.turn);
  const basketY = mix(78, 74, p.turn) + drop * 0.4;
  body.rect(basketX, basketY, 16, 14, 'o');
  body.rect(basketX + 2, basketY + 3, 12, 9, 'a');
  body.line(basketX + 2, basketY + 7, basketX + 13, basketY + 7, 't');
  if (p.fill > 0) {
    body.ell(basketX + 5, basketY + 4, 3, 2, 'g');
    body.ell(basketX + 10, basketY + 5, 3, 2, 'l');
    if (p.fill > 0.6) body.p(basketX + 8, basketY + 3, 'y');
  }

  const handX = mix(62, 76, p.harvest) + lean;
  const handY = mix(hipY - 10, 112, p.harvest);
  body.line(headX + 8, torsoY + 8, handX, handY, 'o', 4);
  body.line(headX + 8, torsoY + 8, handX, handY, 'a', 2);
  body.rect(handX - 2, handY - 2, 5, 5, 'a');
  if (p.harvest > 0.7) body.p(handX + 2, handY - 3, 'g');
  const otherX = mix(basketX + 8, headX - 12, p.turn);
  const otherY = mix(basketY, basketY + 2, p.turn);
  body.line(headX - 6, torsoY + 10, otherX, otherY, 'o', 4);
  body.line(headX - 6, torsoY + 10, otherX, otherY, 'a', 2);

  body.ell(headX, headY, Math.round(mix(11, 13, p.turn)), 12, 'o');
  body.ell(headX, headY, Math.round(mix(9, 11, p.turn)), 10, 'a');
  body.rect(headX - 8, headY - 16, Math.round(mix(16, 18, p.turn)), 10, 'y');
  body.rect(headX - 14, headY - 8, Math.round(mix(28, 30, p.turn)), 4, 'y');
  body.rect(headX - 12, headY - 7, Math.round(mix(24, 26, p.turn)), 2, 'a');
  body.line(headX - 6, headY - 4, headX + 4, headY - 6, 't');

  const eyeY = headY - 1;
  if (!p.blink) {
    if (p.turn < 0.45) {
      face.rect(headX + 4, eyeY, 3, 3, 'w');
      face.p(headX + 5, eyeY + 1, 'k');
    } else {
      face.rect(headX - 6, eyeY, 3, 3, 'w');
      face.rect(headX + 3, eyeY, 3, 3, 'w');
      face.p(headX - 5, eyeY + 1, 'k');
      face.p(headX + 4, eyeY + 1, 'k');
    }
  } else {
    face.line(headX + 3, eyeY + 1, headX + 7, eyeY + 1, 't', 1);
  }
  if (p.smile > 0.45 && p.turn > 0.45) {
    face.p(headX - 4, headY + 5, 't');
    face.p(headX - 2, headY + 7, 't');
    face.p(headX, headY + 7, 'r');
    face.p(headX + 2, headY + 7, 't');
    face.p(headX + 4, headY + 5, 't');
    face.p(headX - 5, headY + 3, 'r');
    face.p(headX + 5, headY + 3, 'r');
  } else {
    face.line(headX + 3, headY + 5, headX + 6, headY + 5, 't', 1);
  }
  return [ground.rows(), body.rows(), face.rows()];
}

const frames = Array.from({ length: 22 }, (_, index) => draw(index + 1));
const job = {
  id: 'productor',
  width,
  height,
  palette,
  tags: [
    { name: 'reposo', from: 1, to: 6 },
    { name: 'encima', from: 7, to: 14 },
    { name: 'elegido', from: 15, to: 22 },
  ],
  frames,
};
fs.writeFileSync(path.join(root, 'drawing-data.json'), JSON.stringify({ jobs: [job] }));
console.log('Productor: 22 fotogramas de 96 x 128');
