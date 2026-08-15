'use strict';
/*
 * Headless harness: runs the REAL game script from angry-birds.html with the
 * REAL Matter.js physics and a stubbed DOM/canvas. Demo mode (?demo=1) drives
 * launches through the same aiming+release path a player uses.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'angry-birds.html'), 'utf8');
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const gameSrc = blocks[blocks.length - 1][1];

// ---- canvas 2d context: every method is a no-op, properties storable ----
const ctxProxy = new Proxy({}, {
  get(t, p) { return p in t ? t[p] : () => undefined; },
  set(t, p, v) { t[p] = v; return true; },
});

// ---- DOM element stubs ----
const log = []; // recorded UI history for assertions
const elements = {};

function makeEl(id) {
  const el = {
    id, style: {}, _text: '', _html: '',
    set textContent(v) { this._text = String(v); },
    get textContent() { return this._text; },
    set innerHTML(v) {
      this._html = String(v);
      if (id === 'card' && this._html) log.push({ t: T, kind: 'card', html: this._html.slice(0, 90) });
    },
    get innerHTML() { return this._html; },
    classList: {
      _set: new Set(id === 'overlay' ? ['hidden'] : []),
      add(c) { this._set.add(c); if (id === 'overlay' && c === 'hidden') log.push({ t: T, kind: 'overlay-hidden' }); },
      remove(c) { this._set.delete(c); if (id === 'overlay' && c === 'hidden') log.push({ t: T, kind: 'overlay-shown' }); },
      contains(c) { return this._set.has(c); },
    },
    addEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 1600, height: 900 }; },
  };
  if (id === 'game') el.getContext = () => ctxProxy;
  return el;
}

global.document = {
  getElementById(id) {
    if (!elements[id]) elements[id] = makeEl(id);
    return elements[id];
  },
};

// ---- browser globals ----
let T = 0;
let rafCb = null;
global.window = global;
global.location = { search: '?demo=1' };
global.innerWidth = 1600;
global.innerHeight = 900;
global.devicePixelRatio = 1;
global.addEventListener = () => {};
global.requestAnimationFrame = (cb) => { rafCb = cb; };
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
global.Matter = require('./matter.min.js');

// ---- run the game ----
try {
  vm.runInThisContext(gameSrc, { filename: 'angry-birds-inline.js' });
} catch (e) {
  console.error('BOOT FAILED:', e.stack);
  process.exit(1);
}
console.log('boot OK — demo:', elements['levelPill'] && elements['levelPill']._text);

// ---- drive the frame loop (fixed 60fps virtual clock) ----
function tick(n) {
  for (let i = 0; i < n; i++) {
    T += 1000 / 60;
    const cb = rafCb;
    if (!cb) throw new Error('rAF chain broken at frame ' + T);
    rafCb = null;
    cb(T);
  }
}

const MAX_FRAMES = 60000; // ~16.6 minutes of game time
let errors = 0;
try {
  for (let f = 0; f < MAX_FRAMES; f += 60) {
    tick(60);
    if (f % 1800 === 0) {
      console.log('t=' + (T / 1000).toFixed(0) + 's  ' +
        elements['levelPill']._text + '  score=' + elements['scorePill']._text +
        '  overlayHidden=' + elements['overlay'].classList.contains('hidden'));
    }
    const card = elements['card']._html || '';
    if (/All Levels Cleared/.test(card)) {
      console.log('t=' + (T / 1000).toFixed(0) + 's  COMPLETE: ' + card.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
      break;
    }
  }
} catch (e) {
  errors++;
  console.error('RUNTIME ERROR:', e.stack);
}

// ---- report ----
const cards = log.filter(l => l.kind === 'card');
const wins = cards.filter(c => /Cleared/.test(c.html));
const fails = cards.filter(c => /Out of Birds/.test(c.html));
console.log('---- summary ----');
console.log('card screens shown:', cards.length, '| win screens:', wins.length, '| fail screens:', fails.length);
console.log('final: ' + elements['levelPill']._text + '  score=' + elements['scorePill']._text);
if (fails.length) console.log('fail screens at t(s):', fails.map(f => (f.t / 1000).toFixed(0)));
console.log('errors:', errors);
process.exit(errors ? 1 : 0);
