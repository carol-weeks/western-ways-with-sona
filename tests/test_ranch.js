// SPDX-License-Identifier: AGPL-3.0-or-later
// Western Ways With Sona: a robot plays the whole story many times, choosing every future,
// and checks every screen, the activities, the points, the badges, and saving and loading.
// Run: node tests/test_ranch.js
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const www = path.join(__dirname, "..", "www");
const c = { console, Math, Date, JSON, String, Number, Array, Object, RegExp, parseInt, Error };
vm.createContext(c);
for (const f of ["story.js", "ranch.js"]) vm.runInContext(fs.readFileSync(path.join(www, f), "utf8"), c, { filename: f });
const G = vm.runInContext("({ AREAS, JOBS, RANCH_PLACES, RANKS, OPENING, HOMES, newState, fixState, view, journal, rankOf, TOTAL_LESSONS, MAX_POINTS, HELP_TEXT, makeRng })", c);
let fails = 0, screens = 0;
function ok(v, m) { if (!v) { fails++; if (fails < 30) console.log("FAIL:", m); } }

// ---- the story itself
ok(G.AREAS.length === 8 && G.AREAS[0].id === "way", "eight training areas, Finding Your Way first");
const seenQ = new Set();
for (const a of G.AREAS) {
  ok(a.lessons.length >= 8 && a.intro && a.outro && a.badge && a.teacher, a.name + " is complete");
  for (const L of a.lessons) {
    ok(L.length === 5 && L.every(x => typeof x === "string" && x.length > 2), "activity has a question, three answers and a reason: " + L[0]);
    ok(new Set([L[1], L[2], L[3]]).size === 3, "three different answers: " + L[0]);
    ok(!seenQ.has(L[0]), "activity only once: " + L[0]); seenQ.add(L[0]);
  }
}
ok(G.TOTAL_LESSONS === 64 && G.MAX_POINTS === 640, "64 activities, 640 points");
ok(G.JOBS.length >= 8 && G.RANCH_PLACES.length === 3 && G.HOMES.length === 3, "jobs, places and homes");
ok(G.HELP_TEXT.length > 1000, "help text");

// ---- playing
function check(s) {
  screens++;
  ok(s.title && s.text && s.text.length > 10, "screen has words");
  ok(!/undefined|NaN|\[object|null|\{name\}|\{age\}/.test(s.title + s.text + s.choices.map(x => x.label).join("|")), "no broken words: " + s.text.slice(0, 150));
  ok(s.choices.length || s.input, "something to do: " + s.text.slice(0, 100));
  return s;
}
// Pick a choice the way a player might. Activities: right with chance "skill".
function step(st, s, rng, skill, futureIdx) {
  if (s.input) return s.input.go(st.page === "name" ? ["Clara", "Eli", "Josiah Brown", "Mae"][Math.floor(rng() * 4)] : "Rocking R");
  if (st.page === "age") return s.choices[Math.floor(rng() * 11)].go();
  if (st.page === "home") return s.choices[Math.floor(rng() * 3)].go();
  if (st.page === "lesson") {
    const a = G.AREAS.find(x => x.id === st.area), L = a.lessons[st.queue[0]];
    const rightIdx = s.choices.findIndex(x => x.label === L[1]);
    ok(rightIdx >= 0 && rightIdx < 3, "the right answer is one of the three choices");
    ok(s.choices.length === 5, "three answers plus hear again and take a break");
    if (rng() < 0.03) return s.choices[4].go(); // take a break
    if (rng() < 0.03) return s.choices[3].go(); // hear it again
    if (rng() < skill) return s.choices[rightIdx].go();
    return s.choices[[0, 1, 2].filter(i => i !== rightIdx)[Math.floor(rng() * 2)]].go();
  }
  if (st.page === "future") return s.choices[futureIdx % s.choices.length].go();
  if (st.page === "ranchplace") return s.choices[Math.floor(rng() * 3)].go();
  if (st.page === "board") {
    const learn = s.choices.findIndex(x => !/^Practice |^Hear my journal/.test(x.label));
    if (rng() < 0.03) return s.choices[s.choices.length - 1].go(); // journal
    return s.choices[learn >= 0 ? (rng() < 0.5 ? learn : s.choices.findIndex(x => !/^Practice |^Hear my journal/.test(x.label))) : 0].go();
  }
  return s.choices[0].go();
}
let endings = new Set(), perfectRuns = 0;
for (let run = 0; run < 60; run++) {
  const rng = G.makeRng(run + 1), skill = run % 3 === 0 ? 1 : 0.4 + rng() * 0.5;
  let st = G.newState(run * 31 + 7), s = check(G.view(st)), n = 0;
  while (!s.done && n++ < 3000) {
    s = check(step(st, s, rng, skill, run));
    // Saving and loading at any point gives back the same screen.
    if (rng() < 0.15) {
      const loaded = G.fixState(JSON.parse(JSON.stringify(st)));
      const again = G.view(loaded);
      ok(again.title === s.title && JSON.stringify(again.choices.map(x => x.label)) === JSON.stringify(s.choices.map(x => x.label)), "saved story loads back at the same place (" + st.page + ")");
      st = loaded; s = check(again);
    }
  }
  ok(s.done, "story reached the end (run " + run + ")");
  const learned = Object.values(st.areas).reduce((t, a) => t + a.learned.length, 0);
  ok(learned === 64 && G.AREAS.every(a => st.areas[a.id].done), "every activity was learned before graduation");
  ok(st.badges.indexOf("graduate") >= 0 && G.AREAS.every(a => st.badges.indexOf(a.id) >= 0), "graduation and area badges");
  ok(st.age >= 16 && st.age <= 26 && st.name, "character has a name and an age from 16 to 26");
  ok(st.points >= 320 && st.points <= 640, "points in range: " + st.points);
  if (skill === 1) { ok(st.points === 640 && G.rankOf(st.points) === "Master Rancher" && st.badges.indexOf("perfect") >= 0, "a player who knows it all is a Master Rancher"); perfectRuns++; }
  endings.add(st.future);
  if (st.future === "ranch") ok(st.ranchName === "Rocking R" && st.ranchPlace, "ranch has a name and a place");
  ok(!/undefined/.test(G.journal(st)), "journal reads well");
  // After the end, the ranch is still open for practice.
  const back = s.choices[0].go();
  ok(st.page === "board" && back.choices.some(x => /^Practice /.test(x.label)), "practice is open after graduation");
}
ok(endings.size >= 8 && endings.has("ranch"), "many different futures were chosen: " + endings.size);
ok(G.fixState(null) === null && G.fixState({ page: "lesson", area: "nope", seed: 3 }).page === "board", "broken saves are fixed");
console.log(fails ? "FAILED " + fails : "OK: 64 activities checked; 60 full stories played (" + perfectRuns + " perfect), " + endings.size + " different futures, " + screens + " screens, saving and loading at every kind of page");
process.exit(fails ? 1 : 0);
