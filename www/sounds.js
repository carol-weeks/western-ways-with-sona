// SPDX-License-Identifier: AGPL-3.0-or-later
// Western Ways With Sona: every sound is made here, by a small
// synthesizer, at 48,000 samples a second in stereo. The Linux app saves them
// as 24-bit WAV files; the phone, Windows and web app plays them with Web Audio.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
function SonaSoundKit() {
var SOUND_RATE = 48000;
function sbuf(sec) { var n = Math.max(1, Math.ceil(sec * SOUND_RATE)); return { l: new Float32Array(n), r: new Float32Array(n) }; }
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
var WAVES = {
  square: function (x) { return x < 0.5 ? 0.55 : -0.55; },
  pulse: function (x) { return x < 0.25 ? 0.55 : -0.55; },
  tri: function (x) { return 4 * Math.abs(x - 0.5) - 1; },
  saw: function (x) { return 2 * x - 1; },
  sine: function (x) { return Math.sin(6.2832 * x); }
};
function tone(b, t0, dur, f0, f1, kind, vol, pan, env, vib) {
  var R = SOUND_RATE, s0 = Math.floor(t0 * R), n = Math.min(Math.floor(dur * R), b.l.length - s0);
  if (n <= 0) return;
  var w = WAVES[kind] || WAVES.sine, L = b.l, Rr = b.r;
  var gl = vol * Math.min(1, 1 - (pan || 0)), gr = vol * Math.min(1, 1 + (pan || 0));
  var full = Math.floor(dur * R);
  var att = env === "pad" ? Math.min(0.25, dur / 3) * R : 0.004 * R, rel = Math.min(0.06, dur / 4) * R;
  var decay = env === "pluck" ? Math.exp(-5 / full) : 1, df = (f1 - f0) / full / R;
  var ph = 0, e2 = 1, f = f0 / R, vm = 1;
  for (var i = 0; i < n; i++) {
    if (vib && (i & 31) === 0) vm = 1 + vib * Math.sin(2 * Math.PI * 5.5 * i / R);
    ph += f * vm; if (ph >= 1) ph -= 1;
    f += df;
    var e = e2; e2 *= decay;
    if (i < att) e *= i / att;
    if (i > full - rel) e *= (full - i) / rel;
    var v = w(ph) * e, k = s0 + i;
    L[k] += v * gl; Rr[k] += v * gr;
  }
}
function noise(b, t0, dur, vol, pan, bright, decay) {
  var R = SOUND_RATE, s0 = Math.floor(t0 * R), n = Math.floor(dur * R);
  var last = 0, seed = 12345 + s0;
  var gl = vol * Math.min(1, 1 - (pan || 0)), gr = vol * Math.min(1, 1 + (pan || 0));
  for (var i = 0; i < n; i++) {
    var k = s0 + i; if (k >= b.l.length) break;
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    var w = seed / 0x3fffffff - 1;
    var v = bright ? w - last * 0.9 : last * 0.9 + w * 0.1 * 3;
    last = w;
    var e = Math.exp(-(decay || 8) * i / R) * (i < 48 ? i / 48 : 1) * (i > n - 200 ? (n - i) / 200 : 1);
    b.l[k] += v * e * gl; b.r[k] += v * e * gr;
  }
}
function arp(b, t0, notes, step, kind, vol, pan, len) { notes.forEach(function (m, i) { tone(b, t0 + i * step, len || step * 1.6, mtof(m), mtof(m), kind, vol, pan, "pluck"); }); }

// ---- Sound effects (all made here; the fiddle tune is our own) -----------------------------------
var SOUND_GUIDE = {
  click: "a soft tick when you press a button", hello: "a ranch bell when you sign in", right: "a bright chime for a right answer",
  wrong: "a gentle low note when the answer needs another try", badge: "a pop and chimes for a new badge", fiddle: "a lively fiddle tune",
  train: "a steam train whistle", horse: "a horse nickering", cattle: "cattle lowing", wind: "wind across the prairie grass",
  fire: "a cookstove fire crackling", hammer: "a hammer in the workshop", birds: "meadowlarks singing", laugh: "children laughing",
  page: "a page turning", drum: "a big drum, deep and steady like a heartbeat", schoolbell: "Miss Hart's school bell", cheer: "friends cheering"
};
function fiddleNote(b, t, m, d, v, p) { tone(b, t, d, mtof(m), mtof(m), "saw", v || 0.13, p || 0, "", 0.012); tone(b, t, d, mtof(m + 12), mtof(m + 12), "tri", (v || 0.13) * 0.35, p || 0, "", 0.012); }
var SOUNDS = {
  click: function (b) { tone(b, 0, 0.04, 1400, 1200, "sine", 0.25, 0, "pluck"); },
  hello: function (b) { for (var i = 0; i < 3; i++) { tone(b, i * 0.35, 0.9, 880, 880, "sine", 0.22, -0.3, "pluck"); tone(b, i * 0.35, 0.9, 1320, 1320, "sine", 0.08, 0.3, "pluck"); } },
  right: function (b) { arp(b, 0, [72, 76, 79, 84], 0.07, "tri", 0.35, 0.2); tone(b, 0.28, 0.35, mtof(88), mtof(88), "sine", 0.18, -0.2, "pluck"); },
  wrong: function (b) { tone(b, 0, 0.35, 262, 247, "tri", 0.3, 0, "pluck"); tone(b, 0.18, 0.4, 220, 220, "tri", 0.25, 0, "pluck"); },
  badge: function (b) { tone(b, 0, 0.08, 300, 900, "sine", 0.4, 0, "pluck"); arp(b, 0.08, [84, 88, 91, 96], 0.06, "tri", 0.22, 0.3); },
  fiddle: function (b) {
    var tune = [[67, .2], [69, .2], [71, .4], [74, .2], [71, .2], [69, .2], [67, .2], [64, .4], [62, .4], [67, .2], [71, .2], [74, .4], [76, .2], [74, .2], [71, .2], [69, .2], [67, .8]], t = 0;
    tune.forEach(function (n, i) { fiddleNote(b, t, n[0], n[1] * 0.95, 0.13, i % 2 ? 0.15 : -0.15); t += n[1]; });
    for (var k = 0; k < 9; k++) { tone(b, k * 0.4, 0.15, mtof(43), mtof(43), "sine", 0.12, 0, "pluck"); tone(b, k * 0.4 + 0.2, 0.12, mtof(55), mtof(59), "tri", 0.06, 0.3, "pluck"); }
  },
  train: function (b) { tone(b, 0, 1.6, 587, 560, "saw", 0.08, -0.2, "pad", 0.004); tone(b, 0, 1.6, 740, 712, "saw", 0.07, 0.2, "pad", 0.004); tone(b, 0, 1.6, 880, 850, "sine", 0.06, 0, "pad"); for (var i = 0; i < 8; i++) noise(b, 1.2 + i * 0.12, 0.08, 0.12, 0, false, 30); },
  horse: function (b) { tone(b, 0, 0.9, 520, 300, "saw", 0.12, 0, "pluck", 0.08); tone(b, 0.05, 0.8, 780, 420, "tri", 0.08, 0.2, "pluck", 0.09); noise(b, 0.9, 0.4, 0.15, -0.3, false, 6); },
  cattle: function (b) { tone(b, 0, 1.3, 140, 110, "saw", 0.18, -0.4, "pad", 0.02); tone(b, 0.6, 1.2, 120, 100, "saw", 0.14, 0.4, "pad", 0.02); },
  wind: function (b) { noise(b, 0, 2.2, 0.22, -0.5, false, 0.8); noise(b, 0.3, 1.9, 0.16, 0.5, false, 1.2); },
  fire: function (b) { noise(b, 0, 1.8, 0.1, 0, false, 1); for (var i = 0; i < 22; i++) noise(b, (i * 0.083) % 1.7, 0.02, 0.35, ((i * 7) % 10) / 5 - 1, true, 120); },
  hammer: function (b) { for (var i = 0; i < 3; i++) { noise(b, i * 0.38, 0.05, 0.45, 0, true, 60); tone(b, i * 0.38, 0.12, 1800, 1500, "sine", 0.2, 0, "pluck"); tone(b, i * 0.38, 0.1, 160, 110, "sine", 0.3, 0, "pluck"); } },
  birds: function (b) { var t = 0; [[84, 88], [91, 86], [88, 93], [86, 84]].forEach(function (p, i) { tone(b, t, 0.18, mtof(p[0]), mtof(p[1]), "sine", 0.16, i % 2 ? 0.5 : -0.4, "pluck", 0.03); t += 0.24; }); tone(b, t + 0.1, 0.4, mtof(96), mtof(91), "sine", 0.14, 0.2, "pluck", 0.05); },
  laugh: function (b) { for (var i = 0; i < 6; i++) tone(b, i * 0.13, 0.1, 700 - i * 30, 620 - i * 30, "tri", 0.16, i % 2 ? 0.3 : -0.3, "pluck", 0.04); },
  page: function (b) { noise(b, 0, 0.25, 0.12, -0.6, false, 10); noise(b, 0.1, 0.2, 0.08, 0.6, true, 18); },
  schoolbell: function (b) { for (var i = 0; i < 10; i++) { var t = i * 0.16; tone(b, t, 0.5, 1320, 1320, "sine", 0.18, i % 2 ? 0.4 : -0.4, "pluck"); tone(b, t, 0.5, 1980, 1980, "sine", 0.06, 0, "pluck"); tone(b, t, 0.4, 3100, 3050, "sine", 0.03, 0, "pluck"); } },
  drum: function (b) { for (var i = 0; i < 8; i++) { var t = i * 0.42, v = i % 2 ? 0.45 : 0.6; tone(b, t, 0.35, 95, 62, "sine", v, 0, "pluck"); noise(b, t, 0.06, 0.12, 0, false, 40); } },
  cheer: function (b) { for (var i = 0; i < 90; i++) { var t = (i * 0.019) % 1.5; noise(b, t, 0.09, 0.07, ((i * 53) % 20) / 10 - 1, true, 25); } for (var k = 0; k < 6; k++) tone(b, 0.1 + k * 0.17, 0.3, 500 + k * 60, 800 + k * 40, "sine", 0.05, k % 2 ? 0.6 : -0.6, "pluck"); }
};
var SOUND_LEN = { schoolbell: 2.1, drum: 3.5, fiddle: 4.0, train: 2.3, horse: 1.4, cattle: 2.0, wind: 2.4, fire: 1.9, hammer: 1.2, birds: 1.6, laugh: 0.9, page: 0.4, cheer: 1.7, hello: 1.7, right: 0.7, wrong: 0.7, badge: 0.5 };
var SOUND_NAMES = Object.keys(SOUNDS);
function finish(b) { for (var c = 0; c < 2; c++) { var ch = c ? b.r : b.l; for (var i = 0; i < ch.length; i++) ch[i] = Math.tanh(ch[i] * 1.1) * 0.92; } return b; }
function makeSound(name) { var b = sbuf(SOUND_LEN[name] || 0.6); if (SOUNDS[name]) SOUNDS[name](b); return finish(b); }

function kick(b, t, v) { tone(b, t, 0.18, 120, 40, "sine", v || 0.7, 0, "pluck"); }
function snare(b, t, v, p) { noise(b, t, 0.14, v || 0.25, p || 0, true, 22); tone(b, t, 0.08, 220, 180, "tri", (v || 0.25) * 0.6, 0, "pluck"); }

// ---- Background music: three tunes written for this game, made bar by bar, that loop without a seam ----
var MUSIC = [["music1", "The Double S Waltz"], ["music2", "Campfire Guitar"], ["music3", "Prairie Morning"]];
var MUSIC_NAMES = MUSIC.map(function (m) { return m[0]; });
function triad(root, minor) { return [root, root + (minor ? 3 : 4), root + 7]; }
// A note that always ends before the loop point, so the tune joins up smoothly.
function mnote(b, total, t, d, m, kind, vol, pan, env, vib) { d = Math.min(d, total - t - 0.002); if (d > 0.01) tone(b, t, d, mtof(m), mtof(m), kind, vol, pan, env, vib); }
var TUNES = {
  // A gentle waltz in G: bass, oom-pah-pah on the guitar, and a fiddle melody.
  music1: function () {
    var beat = 0.5, bar = 3 * beat;
    var chords = [[55], [55], [48], [55], [50], [55], [45, 1], [50], [55], [48], [55], [52, 1], [48], [55], [50], [55]];
    var mel = [[67, 1], [71, 1], [74, 1], [79, 2], [78, 1], [76, 1], [72, 1], [76, 1], [74, 3], [72, 1], [69, 1], [72, 1], [71, 2], [67, 1], [69, 1], [71, 1], [72, 1], [74, 3],
      [67, 1], [71, 1], [74, 1], [76, 2], [74, 1], [71, 1], [74, 1], [79, 1], [76, 3], [76, 1], [74, 1], [72, 1], [71, 1], [69, 1], [67, 1], [69, 2], [66, 1], [67, 3]];
    var total = chords.length * bar, b = sbuf(total);
    chords.forEach(function (c, i) {
      var t = i * bar, tr = triad(c[0], c[1]);
      mnote(b, total, t, beat * 0.9, c[0] - 12, "sine", 0.22, 0, "pluck");
      for (var k = 1; k < 3; k++) tr.forEach(function (m, j) { mnote(b, total, t + k * beat + j * 0.01, beat * 0.8, m, "tri", 0.05, (j - 1) * 0.3, "pluck"); });
    });
    var t = 0;
    mel.forEach(function (n, i) { var d = n[1] * beat; mnote(b, total, t, d * 0.95, n[0], "saw", 0.06, i % 2 ? 0.12 : -0.12, "", 0.012); mnote(b, total, t, d * 0.95, n[0] + 12, "tri", 0.025, 0, "", 0.012); t += d; });
    return b;
  },
  // Slow fingerpicked guitar in D by the campfire, with a soft whistle.
  music2: function () {
    var beat = 0.714, bar = 4 * beat, eighth = beat / 2;
    var chords = [[50], [50], [55], [50], [59, 1], [55], [57], [57], [50], [50], [55], [50], [55], [57], [50], [50]];
    var total = chords.length * bar, b = sbuf(total);
    var pick = [0, 2, 1, 2, 3, 2, 1, 2], whistle = [[2, 1], [1, 0], [0, 1], [2, 2]];
    chords.forEach(function (c, i) {
      var t = i * bar, tr = triad(c[0], c[1]), tones = [c[0] - 12, tr[1], tr[2], tr[0] + 12];
      pick.forEach(function (p, k) { mnote(b, total, t + k * eighth, 0.6, tones[p], "tri", p === 0 ? 0.14 : 0.07, p === 0 ? 0 : (k % 2 ? 0.35 : -0.35), "pluck"); });
      if (i >= 4 && i < 14) {
        var w = whistle[i % 4];
        mnote(b, total, t, bar / 2 * 0.95, tr[w[0]] + 12, "sine", 0.06, 0.1, "pad", 0.01);
        mnote(b, total, t + bar / 2, bar / 2 * 0.95, tr[w[1]] + 12, "sine", 0.06, 0.1, "pad", 0.01);
      }
    });
    return b;
  },
  // A bright, open morning in F: soft chords held like a breeze, and a flute.
  music3: function () {
    var beat = 0.6, bar = 4 * beat;
    var chords = [[53], [48], [50, 1], [46], [53], [48], [46], [48], [50, 1], [46], [53], [48], [46], [48], [53], [53]];
    var total = chords.length * bar, b = sbuf(total);
    var steps = [[0, 1, 2, 1], [2, 1, 0, 1], [1, 2, 3, 2], [3, 2, 1, 0]];
    chords.forEach(function (c, i) {
      var t = i * bar, tr = triad(c[0], c[1]);
      tr.forEach(function (m, j) { mnote(b, total, t, bar * 0.98, m, "sine", 0.045, (j - 1) * 0.4, "pad"); });
      mnote(b, total, t, beat * 0.9, c[0] - 12, "sine", 0.16, 0, "pluck");
      mnote(b, total, t + 2 * beat, beat * 0.9, c[0] - 5, "sine", 0.1, 0, "pluck");
      var flute = [tr[0] + 12, tr[1] + 12, tr[2] + 12, tr[0] + 24], st = steps[i % 4];
      if (i === chords.length - 1) mnote(b, total, t, bar * 0.9, tr[0] + 12, "tri", 0.07, 0.15, "", 0.01);
      else st.forEach(function (s, k) { mnote(b, total, t + k * beat, beat * 0.92, flute[s], "tri", 0.07, 0.15, "", 0.01); });
    });
    return b;
  }
};
// Every tune is brought to the same loudness, so the music volume means the same for all three.
function makeMusic(name) {
  var b = finish((TUNES[name] || TUNES.music1)()), peak = 0.0001, i;
  for (i = 0; i < b.l.length; i++) peak = Math.max(peak, Math.abs(b.l[i]), Math.abs(b.r[i]));
  var g = 0.5 / peak; for (i = 0; i < b.l.length; i++) { b.l[i] *= g; b.r[i] *= g; }
  return b;
}

// 24-bit PCM WAV, 48,000 Hz, two channels.
function wavBytes(b) {
  var n = b.l.length, data = n * 6, out = new Uint8Array(44 + data), v = new DataView(out.buffer);
  var str = function (o, s) { for (var i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); };
  str(0, "RIFF"); v.setUint32(4, 36 + data, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, SOUND_RATE, true); v.setUint32(28, SOUND_RATE * 6, true); v.setUint16(32, 6, true); v.setUint16(34, 24, true);
  str(36, "data"); v.setUint32(40, data, true);
  var o = 44;
  for (var i = 0; i < n; i++) for (var c = 0; c < 2; c++) {
    var ch = c ? b.r : b.l;
    var s = Math.round(Math.max(-1, Math.min(1, ch[i])) * 8388607); if (s < 0) s += 16777216;
    out[o++] = s & 255; out[o++] = (s >> 8) & 255; out[o++] = (s >> 16) & 255;
  }
  return out;
}
return { SOUND_RATE: SOUND_RATE, SOUND_GUIDE: SOUND_GUIDE, SOUND_NAMES: SOUND_NAMES, MUSIC: MUSIC, MUSIC_NAMES: MUSIC_NAMES, makeSound: makeSound, makeMusic: makeMusic, wavBytes: wavBytes };
}
var SK = SonaSoundKit();
