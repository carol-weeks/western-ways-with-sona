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
const G = vm.runInContext("({ AREAS, EVENTS, SUITORS, JOBS, RANCH_PLACES, RANKS, OPENING, HOMES, newState, fixState, view, journal, rankOf, TOTAL_LESSONS, MAX_POINTS, HELP_TEXT, makeRng })", c);
let fails = 0, screens = 0;
function ok(v, m) { if (!v) { fails++; if (fails < 30) console.log("FAIL:", m); } }

// ---- the story itself
ok(G.AREAS.length === 8 && G.AREAS[0].id === "way", "eight training areas, Finding Your Way first");
ok(new Set(G.AREAS.concat(G.EVENTS).map(x => x.id)).size === G.AREAS.length + G.EVENTS.length, "every area and event has its own name");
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
for (const e of G.EVENTS) for (const L of e.lessons) { ok(L.length === 5 && new Set([L[1], L[2], L[3]]).size === 3, "event activity has three different answers: " + L[0]); ok(!seenQ.has(L[0]), "event activity only once: " + L[0]); seenQ.add(L[0]); }
ok(G.EVENTS.filter(e => e.rodeo).length === 3 && G.EVENTS.some(e => e.id === "powwow") && G.EVENTS.some(e => e.id === "court") && G.EVENTS.some(e => e.id === "family"), "courting, children, three rodeo events and the gathering");
ok(G.SUITORS.man.length === 3 && G.SUITORS.woman.length === 3, "three people to court of each kind");
ok(G.JOBS.length >= 8 && G.RANCH_PLACES.length === 3 && G.HOMES.length === 3, "jobs, places and homes");
ok(G.HELP_TEXT.length > 1000, "help text");

// ---- playing
function check(s) {
  screens++;
  ok(s.title && s.text && s.text.length > 10, "screen has words");
  ok(!/undefined|NaN|\[object|null|\{name\}|\{age\}|\{spouse\}|\{child\}|\{person\}/.test(s.title + s.text + s.choices.map(x => x.label).join("|")), "no broken words: " + s.text.slice(0, 150));
  ok(s.choices.length || s.input, "something to do: " + s.text.slice(0, 100));
  return s;
}
// Pick a choice the way a player might. Activities: right with chance "skill".
function step(st, s, rng, skill, futureIdx) {
  if (s.input) return s.input.go(st.page === "name" ? ["Clara", "Eli", "Josiah Brown", "Mae"][Math.floor(rng() * 4)] : st.page === "kidname" ? ["Abigail", "Tom", "Ezra"][st.children.length] : "Rocking R");
  if (st.page === "gender") return s.choices[futureIdx % 3].go();
  if (st.page === "edit") return s.choices[3].go();
  if (st.page === "courtkind") return s.choices[futureIdx % 2].go();
  if (st.page === "courtpick") return s.choices[futureIdx % 3].go();
  if (st.page === "kidscount") return s.choices[futureIdx % 3].go();
  if (st.page === "rodeo") return s.choices[(futureIdx + st.rodeoVisits) % 3].go();
  if (st.page === "life") {
    // Court, then start a family, then one rodeo and one gathering, then finish.
    const want = s.choices.findIndex(x => /^Go courting|^Start a family|^Name your next child|^Keep raising your family|^Go to the Fourth of July rodeo|^Accept Annie and Joseph/.test(x.label));
    if (want >= 0) return s.choices[want].go();
    if (rng() < 0.05) return s.choices[s.choices.length - 1].go();
    return s.choices.find(x => x.label === "Finish the story").go();
  }
  if (st.page === "age") return s.choices[Math.floor(rng() * 11)].go();
  if (st.page === "home") return s.choices[Math.floor(rng() * 3)].go();
  if (st.page === "lesson") {
    const a = G.AREAS.concat(G.EVENTS).find(x => x.id === st.area), L = a.lessons[st.queue[0]];
    const fillIt = t => t.replace(/\{spouse\}/g, st.spouseName.split(" ")[0]).replace(/\{child\}/g, st.children[0] || "your child");
    const rightIdx = s.choices.findIndex(x => x.label === fillIt(L[1]));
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
    // Now and then, change the character, then go back.
    const edit = s.choices.findIndex(x => /^Change my character/.test(x.label));
    if (edit >= 0) ok(edit < 10, "change my character is within the number keys");
    if (edit >= 0 && rng() < 0.02) { const e = s.choices[edit].go(); ok(st.page === "edit" && /What would you like to change/.test(e.text), "change my character page"); return e.choices[1].go(); }
    // Sometimes go to the rodeo or the gathering during training.
    const outing = s.choices.findIndex(x => /^Go to the Fourth of July rodeo|^Accept Annie and Joseph/.test(x.label));
    if (outing >= 0 && rng() < 0.1) return s.choices[outing].go();
    const learn = s.choices.findIndex(x => !/^Practice |^Hear my journal|rodeo|gathering|^Back to my life/.test(x.label));
    if (rng() < 0.03) return s.choices[s.choices.length - 1].go(); // journal
    ok(s.choices.findIndex(x => x.label === "Hear my journal") < 11, "the journal is near the top");
    if (learn < 0) { const back = s.choices.findIndex(x => x.label === "Back to my life"); if (back >= 0) return s.choices[back].go(); }
    return s.choices[learn >= 0 ? learn : 0].go();
  }
  return s.choices[0].go();
}
let endings = new Set(), perfectRuns = 0, spouses = new Set(), kidCounts = new Set(), genders = new Set();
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
  ok(["man", "woman", ""].indexOf(st.gender) >= 0 && G.journal(st).indexOf(st.gender === "man" ? "a young man" : st.gender === "woman" ? "a young woman" : "gender not given") >= 0, "gender chosen and in the journal");
  genders.add(st.gender);
  ok(st.points >= 320 && st.points <= 640, "points in range: " + st.points);
  if (skill === 1) { ok(st.points === 640 && G.rankOf(st.points) === "Master Rancher" && st.badges.indexOf("perfect") >= 0, "a player who knows it all is a Master Rancher"); perfectRuns++; }
  endings.add(st.future);
  if (st.future === "ranch") ok(st.ranchName === "Rocking R" && st.ranchPlace, "ranch has a name and a place");
  ok(st.married && st.spouseName && st.badges.indexOf("court") >= 0, "married: " + st.spouseName);
  ok(st.children.length === st.kidsWanted && st.children.length >= 1 && st.children.length <= 3 && st.badges.indexOf("family") >= 0, "children named and raised: " + st.children.join(", "));
  ok(st.age >= 19, "married characters are 19 or older: " + st.age);
  ok(st.rodeoVisits >= 1 && st.rodeoBest && st.gatherings >= 1 && st.badges.indexOf("powwow") >= 0, "went to the rodeo and the gathering");
  ok(s.text.indexOf(st.spouseName) >= 0 && st.children.every(k => s.text.indexOf(k) >= 0), "the ending tells of the family");
  spouses.add(st.spouseName); kidCounts.add(st.children.length);
  ok(!/undefined/.test(G.journal(st)), "journal reads well");
  // After the end, life goes on, and the Double S is still open for practice.
  const back = s.choices[0].go();
  ok(st.page === "life", "back to your life after the end");
  const visit = back.choices.find(x => x.label === "Visit the Double S to practice").go();
  ok(st.page === "board" && visit.choices.some(x => /^Practice /.test(x.label)), "practice is open after graduation");
}
ok(endings.size >= 8 && endings.has("ranch"), "many different futures were chosen: " + endings.size);
ok(genders.size === 3, "all three gender choices were made");
ok(spouses.size === 6 && kidCounts.size === 3, "all six people courted and one to three children: " + spouses.size + ", " + kidCounts.size);
ok(G.fixState(null) === null && G.fixState({ page: "lesson", area: "nope", seed: 3 }).page === "board", "broken saves are fixed");
console.log(fails ? "FAILED " + fails : "OK: 64 training activities and every event checked; 60 full stories played (" + perfectRuns + " perfect), " + endings.size + " different futures, " + spouses.size + " different spouses, 1 to 3 children, rodeos and gatherings, " + screens + " screens, saving and loading at every kind of page");
process.exit(fails ? 1 : 0);
