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
for (const f of ["story.js", "seasons.js", "ranch.js"]) vm.runInContext(fs.readFileSync(path.join(www, f), "utf8"), c, { filename: f });
const G = vm.runInContext("({ LIFE_EVENTS, HARD_WINTER, STATEHOOD, FIRST_SCHOOL, AREAS, EVENTS, SUITORS, JOBS, RANCH_PLACES, RANKS, OPENING, HOMES, newState, fixState, view, journal, rankOf, TOTAL_LESSONS, MAX_POINTS, HELP_TEXT, makeRng })", c);
let fails = 0, screens = 0;
function ok(v, m) { if (!v) { fails++; if (fails < 30) console.log("FAIL:", m); } }

// ---- the story itself
ok(G.AREAS.length === 10 && G.AREAS[0].id === "way", "ten training areas, Finding Your Way first");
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
ok(G.TOTAL_LESSONS === 80 && G.MAX_POINTS === 800 && G.AREAS.some(a => a.id === "school") && G.AREAS.some(a => a.id === "horses"), "80 activities, 800 points, with Miss Hart and Toby Wells");
for (const e of G.EVENTS) for (const L of e.lessons) { ok(L.length === 5 && new Set([L[1], L[2], L[3]]).size === 3, "event activity has three different answers: " + L[0]); ok(!seenQ.has(L[0]), "event activity only once: " + L[0]); seenQ.add(L[0]); }
ok(G.EVENTS.some(e => e.id === "solo" && e.lessons.length === 6), "the single mother's six choices");
ok(G.EVENTS.filter(e => e.rodeo).length === 3 && G.EVENTS.some(e => e.id === "powwow") && G.EVENTS.some(e => e.id === "court") && G.EVENTS.some(e => e.id === "family"), "courting, children, three rodeo events and the gathering");
for (const h of G.LIFE_EVENTS.concat([G.HARD_WINTER, G.STATEHOOD, G.FIRST_SCHOOL])) ok(h.choices.length === 3 && h.choices.every(c => c[0] && typeof c[2] === "number" && typeof c[3] === "number" && typeof c[4] === "number") && new Set(h.choices.map(c => c[0])).size === 3, "a happening with three choices: " + h.id);
for (const season of [0, 1, 2, 3]) ok(G.LIFE_EVENTS.filter(h => h.seasons.indexOf(season) >= 0 && !h.ranch).length >= 4, "enough happenings for every season");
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
let soloRun = false;
function step(st, s, rng, skill, futureIdx) {
  if (s.input) return s.input.go(st.page === "name" ? ["Clara", "Eli", "Josiah Brown", "Mae"][Math.floor(rng() * 4)] : st.page === "kidname" ? ["Abigail", "Tom", "Ezra"][st.children.length] : "Rocking R");
  if (st.page === "gender") return s.choices[futureIdx % 3].go();
  if (st.page === "edit") return s.choices[3].go();
  if (st.page === "courtkind") return s.choices[futureIdx % 2].go();
  if (st.page === "courtpick") return s.choices[futureIdx % 3].go();
  if (st.page === "kidscount") return s.choices[futureIdx % 3].go();
  if (st.page === "rodeo") return s.choices[(futureIdx + st.rodeoVisits) % 3].go();
  if (st.page === "life") {
    // Court, start a family, one rodeo and one gathering; otherwise live the next season. The story never ends.
    ok(/^Live the next season/.test(s.choices[0].label), "living the next season is the first choice");
    // Both ways to a family: a woman (or "rather not say") may have a baby on her own; a man may not.
    const solo = s.choices.findIndex(x => /^Have a baby on my own/.test(x.label));
    if (!st.married && !st.single && !st.children.length) { ok((solo >= 0) === (st.gender !== "man"), "the single mother choice is offered to women and to I'd rather not say"); ok(s.choices.some(x => /^Go courting, to marry/.test(x.label)), "going courting is offered too"); }
    if (solo >= 0 && soloRun) return s.choices[solo].go();
    const want = s.choices.findIndex(x => /^Go courting|^Start a family|^Name your next child|^Name your baby|^Keep getting ready|^Keep raising your family|^Go to the Fourth of July rodeo|^Accept Annie and Joseph/.test(x.label));
    if (want >= 0 && rng() < 0.5) return s.choices[want].go();
    if (rng() < 0.03) return s.choices[s.choices.length - 1].go();
    if (rng() < 0.03) { const e = s.choices.find(x => x.label === "Hear the story of my life so far").go(); ok(st.page === "ending" && !e.done, "the story of my life so far does not end the game"); return e; }
    return s.choices[0].go();
  }
  if (st.page === "season") {
    ok(s.choices.length === 5, "a happening has three choices plus hear again and back");
    if (rng() < 0.03) return s.choices[3].go();
    return s.choices[Math.floor(rng() * 3)].go();
  }
  if (st.page === "seasonresult") return s.choices[rng() < 0.85 ? 0 : 1].go();
  if (st.page === "ending") return s.choices[0].go();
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
    const learn = s.choices.findIndex(x => !/^Practice |^Hear my journal|^Change my character|rodeo|gathering|^Back to my life/.test(x.label));
    if (rng() < 0.03) return s.choices[0].go(); // journal
    ok(s.choices[0].label === "Hear my journal", "the journal is always key 1");
    ok(s.choices.findIndex(x => x.label === "Hear my journal") < 11, "the journal is near the top");
    if (learn < 0) { const back = s.choices.findIndex(x => x.label === "Back to my life"); if (back >= 0) return s.choices[back].go(); }
    return s.choices[learn >= 0 ? learn : 0].go();
  }
  return s.choices[0].go();
}
let singles = 0, years = new Set(), seasonsLived = 0, endings = new Set(), perfectRuns = 0, spouses = new Set(), kidCounts = new Set(), genders = new Set();
for (let run = 0; run < 60; run++) {
  soloRun = run % 5 === 1;
  const rng = G.makeRng(run + 1), skill = run % 3 === 0 ? 1 : 0.4 + rng() * 0.5;
  let st = G.newState(run * 31 + 7), s = check(G.view(st)), n = 0;
  const settled = () => st.future && st.married && st.children.length === st.kidsWanted && st.areas.family && st.areas.family.done && st.rodeoVisits && st.gatherings && st.year >= 1895;
  while (!settled() && n++ < 6000) {
    s = check(step(st, s, rng, skill, run));
    // Saving and loading at any point gives back the same screen.
    if (rng() < 0.15) {
      const loaded = G.fixState(JSON.parse(JSON.stringify(st)));
      const again = G.view(loaded);
      ok(again.title === s.title && JSON.stringify(again.choices.map(x => x.label)) === JSON.stringify(s.choices.map(x => x.label)), "saved story loads back at the same place (" + st.page + ")");
      st = loaded; s = check(again);
    }
  }
  ok(settled(), "story lived on to 1895, with every milestone (run " + run + ", year " + st.year + ")");
  const learned = G.AREAS.reduce((t, a) => t + (st.areas[a.id] ? st.areas[a.id].learned.length : 0), 0);
  ok(learned === 80 && G.AREAS.every(a => st.areas[a.id].done), "every activity was learned before graduation");
  ok(st.badges.indexOf("graduate") >= 0 && G.AREAS.every(a => st.badges.indexOf(a.id) >= 0), "graduation and area badges");
  ok(st.age >= 19 && st.age <= 26 + (st.year - 1886) + 4 && st.name, "character has a name and has grown older: " + st.age);
  ok(st.specials.indexOf("hardwinter") >= 0 && st.specials.indexOf("statehood") >= 0, "the Hard Winter and statehood happened");
  ok(st.year - st.kidsBorn < 7 || st.specials.indexOf("firstschool") >= 0, "the oldest child started at Miss Hart's school");
  ok(st.money >= 0 && st.joy >= 0 && st.joy <= 100 && st.herd >= 0, "money, happiness and herd stay sensible");
  years.add(st.year); seasonsLived += st.seasonsLived;
  ok(["man", "woman", ""].indexOf(st.gender) >= 0 && G.journal(st).indexOf(st.gender === "man" ? "a young man" : st.gender === "woman" ? "a young woman" : "gender not given") >= 0, "gender chosen and in the journal");
  genders.add(st.gender);
  ok(st.points >= 400 && st.points <= 800, "points in range: " + st.points);
  if (skill === 1) { ok(st.points === 800 && G.rankOf(st.points) === "Master Rancher" && st.badges.indexOf("perfect") >= 0, "a player who knows it all is a Master Rancher"); perfectRuns++; }
  endings.add(st.future);
  if (st.future === "ranch") ok(st.ranchName === "Rocking R" && st.ranchPlace, "ranch has a name and a place");
  ok(st.married && st.spouseName && st.badges.indexOf("court") >= 0, "married: " + st.spouseName);
  if (st.single) {
    singles++;
    ok(soloRun && st.gender !== "man" && st.children.length === 1 && st.kidsWanted === 1 && st.badges.indexOf("solo") >= 0 && st.badges.indexOf("family") >= 0, "a single mother had her baby, named it and raised it, then married later");
    ok(/single mother/.test(G.journal(st)), "the journal tells she was a single mother");
  } else ok(!(soloRun && st.gender !== "man"), "the single mother runs took that path");
  ok(st.children.length === st.kidsWanted && st.children.length >= 1 && st.children.length <= 3 && st.badges.indexOf("family") >= 0, "children named and raised: " + st.children.join(", "));
  ok(st.age >= 19, "married characters are 19 or older: " + st.age);
  ok(st.rodeoVisits >= 1 && st.rodeoBest && st.gatherings >= 1 && st.badges.indexOf("powwow") >= 0, "went to the rodeo and the gathering");
  const lifeNow = G.view(st); st.page = "life";
  const story = (lifeNow.choices.find(x => x.label === "Hear the story of my life so far") || G.view(st).choices.find(x => x.label === "Hear the story of my life so far")).go();
  ok(story.text.indexOf(st.spouseName) >= 0 && st.children.every(k => story.text.indexOf(k) >= 0) && !story.done, "the story of my life tells of the family, and goes on");
  s = story;
  spouses.add(st.spouseName); kidCounts.add(st.children.length);
  ok(!/undefined/.test(G.journal(st)), "journal reads well");
  // After the end, life goes on, and the Double S is still open for practice.
  const back = s.choices[0].go();
  ok(st.page === "life", "back to your life, and the story goes on");
  const visit = back.choices.find(x => x.label === "Visit the Double S to practice").go();
  ok(st.page === "board" && visit.choices.some(x => /^Practice /.test(x.label)), "practice is open after graduation");
}
ok(endings.size >= 8 && endings.has("ranch"), "many different futures were chosen: " + endings.size);
ok(genders.size === 3, "all three gender choices were made");
ok(spouses.size === 6 && kidCounts.size === 3, "all six people courted and one to three children: " + spouses.size + ", " + kidCounts.size);
ok(singles >= 6, "single mothers were played: " + singles);
// A single mother who has not married: the life page, the family and the story of her life.
{
  const st = G.newState(99); st.name = "Mae"; st.gender = "woman"; st.age = 17; st.home = "Iowa"; st.future = "Piano tuner"; st.lifeNote = "You tune pianos.";
  G.AREAS.forEach(a => { st.areas[a.id] = { learned: a.lessons.map((_, i) => i), first: [], done: true }; });
  st.page = "life"; let s = check(G.view(st));
  s = check(s.choices.find(x => /^Have a baby on my own/.test(x.label)).go());
  ok(st.single && st.age === 19 && /now 19/.test(s.text) && /Expecting Your Baby/.test(s.title), "a single mother begins, grown to 19");
  s = check(s.choices[0].go());
  const a = G.EVENTS.find(e => e.id === "solo");
  while (st.page === "lesson" || st.page === "feedback") { if (st.page === "lesson") { const L = a.lessons[st.queue[0]]; s = check(s.choices.find(x => x.label === L[1]).go()); } else s = check(s.choices[0].go()); }
  ok(st.page === "kidname" && s.input && /baby is born/.test(s.text) && /baby's name/.test(s.text), "the baby is born and you name it");
  s = check(s.input.go("Lily"));
  ok(st.children.length === 1 && st.children[0] === "Lily" && st.area === "family", "Lily is named, and raising her begins");
  st.page = "life"; st.area = null; s = check(G.view(st));
  ok(/raising Lily on your own/.test(s.text) && s.choices.some(x => x.label === "Keep raising your family") && !s.choices.some(x => /^Start a family/.test(x.label)), "life page tells of raising Lily alone");
  const end = check(s.choices.find(x => x.label === "Hear the story of my life so far").go());
  ok(/raising Lily on your own/.test(end.text), "the story of her life tells of Lily");
  ok(/single mother/.test(G.journal(st)), "journal: single mother");
  ok(G.HELP_TEXT.indexOf("single mother") >= 0 && G.HELP_TEXT.indexOf("F4 music") >= 0, "help tells of the single mother choice and the music key");
}
ok(G.fixState(null) === null && G.fixState({ page: "lesson", area: "nope", seed: 3 }).page === "board", "broken saves are fixed");
console.log(fails ? "FAILED " + fails : "OK: " + seasonsLived + " seasons of the endless story lived; 80 training activities and every event checked; 60 full stories played (" + perfectRuns + " perfect, " + singles + " single mothers), " + endings.size + " different futures, " + spouses.size + " different spouses, 1 to 3 children, rodeos and gatherings, " + screens + " screens, saving and loading at every kind of page");
process.exit(fails ? 1 : 0);
