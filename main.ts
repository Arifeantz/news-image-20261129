// news-image-20261129 — "35 stories, 7 regions — 29 November 2026"
//
// A Node 22 program (standard library only) that draws one 1024x1024 PNG
// front page summing up the world news of Sunday 29 November 2026 and
// writes it to /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png).
// It draws everything in code: its own pure-TypeScript PNG encoder
// (node:zlib is stdlib) and its own small 5x7 bitmap font. No network,
// no external files, no image libraries. Two runs write byte-identical
// bytes: the picture is fully determined by the constants below.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER: RGB = [247, 242, 231]; // cream newsprint
const INK: RGB = [26, 26, 26];
const NAVY: RGB = [15, 32, 54]; // masthead
const GOLD: RGB = [201, 162, 39];
const HERO_BG: RGB = [253, 246, 220];
const RULE: RGB = [26, 26, 26];
const MUTED: RGB = [90, 84, 72];

type RGB = [number, number, number];

// ---------------------------------------------------------------- framebuffer
const fb = new Uint8Array(W * H * 3);
function fill(r: number, g: number, b: number): void {
  for (let i = 0; i < W * H; i++) {
    fb[i * 3] = r; fb[i * 3 + 1] = g; fb[i * 3 + 2] = b;
  }
}
function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  fb[i] = c[0]; fb[i + 1] = c[1]; fb[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x), y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      fb[i] = c[0]; fb[i + 1] = c[1]; fb[i + 2] = c[2];
    }
  }
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void { rect(x, y, w, t, c); }
function vline(x: number, y: number, h: number, c: RGB, t = 1): void { rect(x, y, t, h, c); }

// ------------------------------------------------------- 5x7 bitmap font
// Each glyph: 7 rows, 5 bits each (bit 4 = leftmost pixel). Uppercase only;
// all copy in this picture is uppercased before drawing.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '-': [0, 0, 0, 0x1f, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  '*': [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '\u00b7': [0, 0, 0, 0x0c, 0x0c, 0, 0], // middle dot
};
const BLANK = [0, 0, 0, 0, 0, 0, 0];

function drawChar(ch: string, x: number, y: number, s: number, c: RGB): void {
  const g = FONT[ch] ?? BLANK;
  for (let r = 0; r < 7; r++) {
    const row = g[r]!;
    for (let col = 0; col < 5; col++) {
      if (row & (1 << (4 - col))) rect(x + col * s, y + r * s, s, s, c);
    }
  }
}
function textWidth(s: string, sc: number): number {
  return s.length * 6 * sc - sc; // 5px glyph + 1px gap, per char
}
function text(s: string, x: number, y: number, sc: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let i = 0; i < up.length; i++) drawChar(up[i]!, x + i * 6 * sc, y, sc, c);
}
function textCentred(s: string, cx: number, y: number, sc: number, c: RGB): void {
  text(s, cx - Math.floor(textWidth(s, sc) / 2), y, sc, c);
}
// Greedy word wrap; returns lines of at most maxChars characters.
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur === '') { cur = w; continue; }
    if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- PNG writer
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(fb.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- the day's news
// 35 stories across 7 regions, every one reported on 29 November 2026.
// Sources are listed in NOTES.md; nothing here is invented or speculative.
interface Section { name: string; color: RGB; stories: string[]; }
const SECTIONS: Section[] = [
  { name: 'MIDDLE EAST', color: [179, 57, 46], stories: [
    'Two Italians killed in drone attack in Kuwait; Iran blamed, denies it',
    'Israel unity talks stall as Netanyahu offers rotating premiership',
    "Hamas chief's son survives Israeli airstrike in Gaza",
    'MSF: two staff killed in Israeli strike on Gaza clinic',
    'Houthi strike on Riyadh PIF tower wounds 11',
  ] },
  { name: 'EUROPE', color: [46, 95, 163], stories: [
    'Spain election: far right enters government for first time since Franco',
    'Tribunal rejects Argentina bid to block Falklands oil drilling, 18-3',
    'UK pensions services down after suspected cyber incident',
    'Denmark PM Frederiksen triggers political crisis',
    'NATO vows space defence amid reports of Russian nuclear satellite',
  ] },
  { name: 'ASIA-PACIFIC', color: [199, 127, 26], stories: [
    'New Zealand election ends in deadlock; outsider kingmaker',
    'Australia: onshore penalty for international graduates up $1,500',
    'India delimitation bill row: AAP warns of 25 more years of BJP rule',
    "North Korea's Kim urges tactical nukes for broader missions",
  ] },
  { name: 'AMERICAS', color: [46, 125, 91], stories: [
    'Hackers breach US Air Force flagship Cloud One platform',
    'Los Angeles area rattled by 5.0 magnitude earthquake',
    "East Coast cleans up after Thanksgiving storm; Macy's parade a day late",
    'Venezuela capitulation to US as Delcy Rodriguez leads',
    'Peru military helicopter crash kills 8',
  ] },
  { name: 'AFRICA', color: [122, 79, 163], stories: [
    'At least 8 migrants dead, 6 airlifted after boat rescued off Canary Islands',
    'Malta-flagged diesel tanker capsizes near Ibiza; one crew member killed',
    'DR Congo Ebola outbreak passes 12,000 cases',
    "Uganda to pull troops from DR Congo's Lubero within two weeks",
  ] },
  { name: 'SPORT & CULTURE', color: [194, 71, 126], stories: [
    'Davis Cup: Alcaraz powers Spain into final, beating Britain 2-0',
    'Davis Cup final today: holders Italy face Spain in Bologna',
    'Rishabh Pant overtakes Stokes as highest six-hitter in WTC history',
    'Andy Taylor, Duran Duran guitarist, dies at 65',
    'Australian wrestler Bronson Reed dies aged 38',
  ] },
  { name: 'SCIENCE & TECH', color: [31, 122, 140], stories: [
    'AI may have broken decades-old encryption maths, Guardian reports',
    "NASA's Hera sees DART asteroid crater up close",
    'Progress MS-36 docks at space station with Russian Teledroid robot',
    'Astronomers suggest hidden Earth-like planet may exist beyond Neptune',
    'NASA cargo launch carries first space crop system to station',
    'Most distant quasar yet found, from near the dawn of the universe',
  ] },
];
const HERO = {
  kicker: 'TOP STORY',
  headline: 'TAIWAN VOTES IN WARM-UP POLL',
  sub: 'THE DAY\u2019S MOST-REPORTED STORY: VOTERS CAST BALLOTS AHEAD OF THE BIG RACES TO COME',
};

// ------------------------------------------------------------------- drawing
function drawSection(x: number, y: number, w: number, h: number, s: Section, cols: number): void {
  rect(x, y, w, 26, s.color);
  text('  ' + s.name, x, y + 6, 2, [255, 255, 255]);
  // count badge on the right of the bar
  const n = String(s.stories.length);
  text(n, x + w - 14 - textWidth(n, 2), y + 6, 2, [255, 255, 255]);
  const colW = Math.floor(w / cols);
  s.stories.forEach((story, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const sx = x + col * colW + 8;
    const sy = y + 34 + row * 30;
    rect(sx, sy + 2, 8, 8, s.color);
    const lines = wrap(story, Math.floor((colW - 24) / 12));
    lines.slice(0, 2).forEach((ln, li) => text(ln, sx + 14, sy + li * 15, 2, INK));
  });
  // hairline under the section
  hline(x, y + h - 1, w, [200, 190, 170]);
}

function drawBallotBox(x: number, y: number, s: number): void {
  // A small ballot box with a ballot going in and a tick: the vote, drawn.
  const box: RGB = [46, 95, 163];
  rect(x, y + 22 * s, 44 * s, 26 * s, box);
  rect(x + 3 * s, y + 25 * s, 38 * s, 20 * s, [255, 255, 255]);
  rect(x + 14 * s, y, 16 * s, 24 * s, [247, 242, 231]);
  // ballot outline
  rect(x + 14 * s, y, 16 * s, 2 * s, INK);
  rect(x + 14 * s, y + 22 * s, 2 * s, 2 * s, INK);
  rect(x + 28 * s, y, 2 * s, 24 * s, INK);
  // tick on the ballot
  rect(x + 18 * s, y + 12 * s, 2 * s, 6 * s, [46, 125, 91]);
  rect(x + 20 * s, y + 14 * s, 2 * s, 6 * s, [46, 125, 91]);
  rect(x + 22 * s, y + 8 * s, 2 * s, 6 * s, [46, 125, 91]);
  rect(x + 24 * s, y + 6 * s, 2 * s, 6 * s, [46, 125, 91]);
  // slot in the box lid
  rect(x + 8 * s, y + 22 * s, 28 * s, 2 * s, INK);
}

function draw(): void {
  fill(...PAPER);
  // ---- masthead
  rect(0, 0, W, 92, NAVY);
  rect(0, 92, W, 3, GOLD);
  textCentred('THE WORLD IN ONE DAY', 512, 10, 3, [247, 242, 231]);
  textCentred('29 NOVEMBER 2026', 512, 36, 5, [255, 255, 255]);
  textCentred('SUNDAY  \u00b7  35 STORIES  \u00b7  7 REGIONS', 512, 78, 2, GOLD);

  // ---- hero: the day's most-reported story
  rect(0, 95, W, 124, HERO_BG);
  hline(0, 219, W, RULE, 2);
  text(HERO.kicker, 24, 108, 2, [179, 57, 46]);
  text(HERO.headline, 24, 132, 4, INK);
  const subLines = wrap(HERO.sub, 52);
  subLines.forEach((ln, i) => text(ln, 24, 168 + i * 16, 2, MUTED));
  drawBallotBox(880, 116, 2);

  // ---- region grid
  const GX = 16, GW = 496, GAP = 16;
  const y0 = 236;
  const rowH = 188;
  drawSection(GX, y0, GW, rowH, SECTIONS[0]!, 1);
  drawSection(GX + GW + GAP, y0, GW, rowH, SECTIONS[1]!, 1);
  drawSection(GX, y0 + rowH + 8, GW, rowH, SECTIONS[2]!, 1);
  drawSection(GX + GW + GAP, y0 + rowH + 8, GW, rowH, SECTIONS[3]!, 1);
  drawSection(GX, y0 + 2 * (rowH + 8), GW, rowH, SECTIONS[4]!, 1);
  drawSection(GX + GW + GAP, y0 + 2 * (rowH + 8), GW, rowH, SECTIONS[5]!, 1);
  // science spans the full width, two inner columns of three stories
  drawSection(GX, y0 + 3 * (rowH + 8), GW * 2 + GAP, 156, SECTIONS[6]!, 2);

  // ---- footer
  const fy = y0 + 3 * (rowH + 8) + 156 + 8;
  hline(16, fy, 992, RULE, 2);
  textCentred('ALL 35 STORIES REPORTED ON 29 NOVEMBER 2026  \u00b7  SOURCES IN NOTES.MD', 512, fy + 8, 2, MUTED);
}

// ---------------------------------------------------------------------- main
draw();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), encodePNG());
