// SPDX-License-Identifier: AGPL-3.0-or-later
// Western Ways With Sona: the game engine. The whole game is one small "state" object that can be
// saved and loaded. view(state) returns a screen:
//   { title, text, choices: [{ label, go }], input: { label, go(text) }, sound, sounds, done }
// go() changes the state and returns the next screen. The Linux app and the phone, Windows and
// web app show the screens, speak them, and save the state after every choice.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
var APP_NAME = "Western Ways With Sona", VERSION = "1.0.0";

function makeRng(seed) {
  var s = seed >>> 0;
  return function () { s = (s + 0x6d2b79f5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(rng, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function listAnd(a) { return a.length < 2 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
function choice(label, go) { return { label: label, go: go }; }
function screen(title, text, choices, extra) { var s = { title: title, text: text, choices: choices || [] }; for (var k in extra || {}) s[k] = extra[k]; return s; }
function today() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
function areaById(id) { for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return AREAS[i]; return null; }
var PRAISE = ["That's right!", "Exactly right!", "Good thinking!", "You've got it!", "Well done, partner!", "Right as rain!"];
var GENTLE = ["Not quite, but that's how we learn.", "Close, but here's the way we do it.", "Not this time. Let me show you."];
var TOTAL_LESSONS = 0;
for (var _a = 0; _a < AREAS.length; _a++) TOTAL_LESSONS += AREAS[_a].lessons.length;
var MAX_POINTS = TOTAL_LESSONS * 10;

// ---- the state ------------------------------------------------------------------------------------
function newState(seed) {
  return { v: VERSION, seed: seed >>> 0, page: "name", name: "", age: 0, home: "", openingStep: 0, area: null, queue: [], tries: {}, practice: false,
    feedback: "", areas: {}, points: 0, badges: [], future: null, ranchPlace: "", ranchName: "", started: today(), finished: "" };
}
function fixState(st) {
  if (!st || typeof st !== "object") return null;
  var d = newState(st.seed || 1);
  for (var k in d) if (k !== "area" && k !== "future" && (!(k in st) || typeof st[k] !== typeof d[k] || Array.isArray(d[k]) !== Array.isArray(st[k]))) st[k] = d[k];
  if (!("area" in st) || (st.area !== null && typeof st.area !== "string")) st.area = null;
  if (!("future" in st) || (st.future !== null && typeof st.future !== "string")) st.future = null;
  if (st.area && !areaById(st.area)) st.area = null;
  if (!st.area && ["intro", "lesson", "feedback"].indexOf(st.page) >= 0) st.page = "board";
  if (st.page === "lesson" && !st.queue.length) st.page = "board";
  return st;
}
function areaState(st, id) { if (!st.areas[id]) st.areas[id] = { learned: [], first: [], done: false }; return st.areas[id]; }
function learnedCount(st) { var n = 0; for (var k in st.areas) n += st.areas[k].learned.length; return n; }
function rankOf(points) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (points >= x[0]) r = x[1]; }); return r; }
function allDone(st) { return AREAS.every(function (a) { return st.areas[a.id] && st.areas[a.id].done; }); }
function badgeName(id) {
  for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return AREAS[i].badge;
  for (var j = 0; j < EXTRA_BADGES.length; j++) if (EXTRA_BADGES[j][0] === id) return EXTRA_BADGES[j][1];
  return id;
}
function giveBadge(st, id) { if (st.badges.indexOf(id) >= 0) return ""; st.badges.push(id); return " You earned the badge: " + badgeName(id) + "!"; }
function fill(text, st) { return text.replace(/\{name\}/g, st.name).replace(/\{age\}/g, String(st.age)); }
// The three answers of an activity, always in the same order for this player.
function answerOrder(st, areaId, i) { return shuffle(makeRng(st.seed ^ ((AREAS.indexOf(areaById(areaId)) + 1) * 7919 + i * 104729)), [1, 2, 3]); }
function journal(st) {
  var lines = [st.name + ", age " + st.age + ", from " + st.home + ". Started " + st.started + (st.finished ? ", graduated " + st.finished : "") + ".",
    "Rank: " + rankOf(st.points) + ". Know-How points: " + st.points + " of " + MAX_POINTS + ". Activities learned: " + learnedCount(st) + " of " + TOTAL_LESSONS + "."];
  AREAS.forEach(function (a) {
    var s = st.areas[a.id];
    lines.push(a.name + ", taught by " + a.teacher + ": " + (!s ? "not started." : s.done ? "learned! " + s.first.length + " of " + a.lessons.length + " right the first time." : s.learned.length + " of " + a.lessons.length + " learned so far."));
  });
  lines.push("Badges: " + (st.badges.length ? listAnd(st.badges.map(badgeName)) : "none yet") + ".");
  if (st.future) lines.push("After graduation: " + (st.future === "ranch" ? "owner of the " + st.ranchName + " ranch in " + st.ranchPlace + "." : st.future + "."));
  return lines.join("\n");
}

// ---- screens -----------------------------------------------------------------------------------------
function view(st) {
  var T = APP_NAME;
  if (st.page === "name") {
    return screen(T, "Welcome to Western Ways With Sona, a story of the Old West in the 1880s. First, make your character. What is your character's name?", [], {
      sound: "fiddle", input: { label: "Type your character's name, then press Enter", go: function (t) {
        var n = String(t).replace(/\s+/g, " ").trim().slice(0, 30);
        if (!n) return view(st);
        st.name = n; st.page = "age"; return view(st);
      } } });
  }
  if (st.page === "age") {
    var ages = []; for (var a = 16; a <= 26; a++) ages.push(a);
    return screen(T, "Hello, " + st.name + ". How old is your character? Choose any age from 16 to 26.", ages.map(function (n) { return choice(n + " years old", function () { st.age = n; st.page = "home"; return view(st); }); }));
  }
  if (st.page === "home") {
    return screen(T, st.name + ", " + st.age + " years old. Where does your character come from?", HOMES.map(function (h) { return choice(cap(h[0]), function () { st.home = h[1]; st.page = "opening"; st.openingStep = 0; return view(st); }); }).concat([
      choice("Start over with a different name", function () { st.page = "name"; return view(st); })]));
  }
  if (st.page === "opening") {
    var last = st.openingStep >= OPENING.length - 1;
    return screen(T + ": arriving in Montana", fill(OPENING[st.openingStep], st), [choice(last ? "Ride on to the Double S" : "Continue", function () {
      if (last) { st.page = "board"; return board(st, "The wagon rolls into the yard of the Double S Ranch. Ranger the dog barks hello, and Little Sam shouts, \"They're here!\" Your training begins tomorrow, with Samuel. "); }
      st.openingStep++; return view(st);
    })], { sound: st.openingStep === 0 ? "train" : st.openingStep === 2 ? "horse" : null });
  }
  if (st.page === "board") return board(st, "");
  if (st.page === "intro") return areaIntro(st);
  if (st.page === "lesson") return lesson(st);
  if (st.page === "feedback") return feedback(st);
  if (st.page === "graduation") return graduation(st);
  if (st.page === "future") return future(st);
  if (st.page === "ranchplace") return ranchPlace(st);
  if (st.page === "ranchname") return ranchName(st);
  if (st.page === "ending") return ending(st);
  st.page = "board"; return board(st, "");
}
// The training board: choose what to learn next.
function board(st, lead) {
  st.page = "board"; st.area = null; st.practice = false;
  if (allDone(st) && !st.future) return graduation(st);
  var way = areaState(st, "way");
  var text = lead + (st.future ? "You have graduated, but you are always welcome back at the Double S to practice. " : "");
  var cs = [];
  if (!way.done) {
    text += "Every student starts with Finding Your Way. Samuel is waiting on the porch.";
    cs.push(choice("Begin Finding Your Way with Samuel", function () { return startArea(st, "way", false); }));
  } else {
    var left = AREAS.filter(function (a) { return !areaState(st, a.id).done; });
    text += left.length ? "Your training so far: " + learnedCount(st) + " of " + TOTAL_LESSONS + " activities learned. Choose what to learn next. " + left.length + " area" + (left.length > 1 ? "s are" : " is") + " left." : "";
    left.forEach(function (a) {
      var s = areaState(st, a.id);
      cs.push(choice(a.name + ", with " + a.teacher + (s.learned.length ? ", " + s.learned.length + " of " + a.lessons.length + " learned" : ""), function () { return startArea(st, a.id, false); }));
    });
    AREAS.filter(function (a) { return areaState(st, a.id).done; }).forEach(function (a) {
      cs.push(choice("Practice " + a.name + " again", function () { return startArea(st, a.id, true); }));
    });
  }
  cs.push(choice("Hear my journal", function () { var s = board(st, ""); s.text = journal(st) + "\n\n" + s.text; return s; }));
  return screen(APP_NAME + ": the Double S Ranch", text, cs);
}
function startArea(st, id, practice) {
  var a = areaById(id), s = areaState(st, id);
  st.area = id; st.practice = practice; st.page = "intro";
  st.queue = []; st.tries = {};
  for (var i = 0; i < a.lessons.length; i++) if (practice || s.learned.indexOf(i) < 0) st.queue.push(i);
  return areaIntro(st);
}
function areaIntro(st) {
  var a = areaById(st.area);
  return screen(APP_NAME + ": " + a.name, (st.practice ? "Practice, just for fun; it won't change your points. " : "") + a.intro + " There are " + st.queue.length + " activit" + (st.queue.length === 1 ? "y" : "ies") + " to learn. Each has three choices.",
    [choice("Begin", function () { st.page = "lesson"; return lesson(st); }), choice("Back to the ranch", function () { return board(st, ""); })], { sound: a.sound });
}
function lesson(st) {
  var a = areaById(st.area), i = st.queue[0], L = a.lessons[i], order = answerOrder(st, st.area, i), s = areaState(st, st.area);
  var done = a.lessons.length - st.queue.length + (st.practice ? 0 : 0);
  var cs = order.map(function (k) { return choice(L[k], function () { return answer(st, i, k === 1); }); });
  cs.push(choice("Hear it again", function () { return lesson(st); }));
  cs.push(choice("Take a break: back to the ranch", function () { return board(st, "You can pick up " + a.name + " where you left off. "); }));
  var count = (st.practice ? "" : s.learned.length + " of " + a.lessons.length + " learned. ");
  return screen(APP_NAME + ": " + a.name, count + a.teacher + " asks: " + L[0] + " Your choices: " + order.map(function (k, n) { return (n + 1) + ", " + L[k]; }).join(" ") , cs);
}
function answer(st, i, right) {
  var a = areaById(st.area), L = a.lessons[i], s = areaState(st, st.area), firstTry = !st.tries[i];
  st.tries[i] = (st.tries[i] || 0) + 1;
  var text, sound;
  if (right) {
    st.queue.shift();
    var pts = 0;
    if (!st.practice) {
      if (s.learned.indexOf(i) < 0) { s.learned.push(i); pts = firstTry ? 10 : 5; st.points += pts; }
      if (firstTry && s.first.indexOf(i) < 0) s.first.push(i);
    }
    text = PRAISE[(i + st.tries[i]) % PRAISE.length] + " " + L[4] + (pts ? " You earn " + pts + " Know-How points." : "");
    sound = "right";
  } else {
    st.queue.push(st.queue.shift());
    text = GENTLE[(i + st.tries[i]) % GENTLE.length] + " The best answer is: " + L[1] + " " + L[4] + " This one will come around again.";
    sound = "wrong";
  }
  st.feedback = text; st.page = "feedback";
  var f = feedback(st); f.sound = sound; return f;
}
function feedback(st) {
  var a = areaById(st.area);
  if (!st.queue.length) {
    return screen(APP_NAME + ": " + a.name, st.feedback, [choice("Finish " + a.name, function () { return areaDone(st); })]);
  }
  return screen(APP_NAME + ": " + a.name, st.feedback, [choice("Next activity", function () { st.page = "lesson"; return lesson(st); }),
    choice("Take a break: back to the ranch", function () { return board(st, "You can pick up " + a.name + " where you left off. "); })]);
}
function areaDone(st) {
  var a = areaById(st.area), s = areaState(st, st.area), text;
  if (st.practice) return board(st, "Practice is over. Well done! ");
  s.done = true;
  text = a.outro + " You have learned " + a.name + "!" + giveBadge(st, a.id);
  if (s.first.length === a.lessons.length) text += giveBadge(st, "perfect");
  if (st.points >= RANKS[RANKS.length - 1][0]) text += giveBadge(st, "master");
  text += " Your rank is now " + rankOf(st.points) + ".";
  var s2 = board(st, text + " ");
  s2.sounds = [[0, "badge"], [900, a.sound]];
  return s2;
}
function graduation(st) {
  st.page = "graduation";
  if (!st.finished) st.finished = today();
  var text = "It's a crisp autumn evening, and the whole Double S has gathered in the barn. Lanterns are lit for the sighted neighbors, a fiddle is playing, and Little Sam is bouncing on his toes. " +
    "Samuel clears his throat. \"" + st.name + " came to us not knowing how to cross the yard. Now there's nothing on this ranch " + st.name + " can't do.\" " +
    "Sally presses a certificate into your hands, with raised letters you can read by touch: Graduate of the Double S Ranch, Montana Territory. Everyone cheers, and baby Rose claps along. " +
    "You finished with " + st.points + " Know-How points, as a " + rankOf(st.points) + "." + giveBadge(st, "graduate") + (st.points >= RANKS[RANKS.length - 1][0] ? giveBadge(st, "master") : "") +
    " \"Now,\" Sally says, \"what will you do with your life?\"";
  return screen(APP_NAME + ": graduation", text, [choice("Choose my future", function () { st.page = "future"; return future(st); })], { sounds: [[0, "fiddle"], [3500, "cheer"]] });
}
function future(st) {
  st.page = "future";
  var cs = [choice("Own a ranch of my own", function () { st.page = "ranchplace"; return ranchPlace(st); })].concat(
    JOBS.map(function (j) { return choice(j[0], function () { st.future = j[0]; st.page = "ending"; st.feedback = j[1] + giveBadge(st, "worker"); return ending(st); }); }));
  return screen(APP_NAME + ": your future", "You can own a ranch of your own, or take up a trade. Many blind people in the 1880s did these jobs, and did them well. Choose your future.", cs);
}
function ranchPlace(st) {
  return screen(APP_NAME + ": your own ranch", "Samuel nods slowly. \"A ranch of your own. I knew it.\" Where will your ranch be?", RANCH_PLACES.map(function (p) {
    return choice(cap(p[0]), function () { st.ranchPlace = p[1]; st.page = "ranchname"; return ranchName(st); });
  }).concat([choice("Go back and choose a different future", function () { st.page = "future"; return future(st); })]));
}
function ranchName(st) {
  return screen(APP_NAME + ": your own ranch", "Every ranch needs a name and a brand. What will you call your ranch?", [choice("Go back", function () { st.page = "ranchplace"; return ranchPlace(st); })], {
    input: { label: "Type your ranch's name, then press Enter", go: function (t) {
      var n = String(t).replace(/\s+/g, " ").trim().slice(0, 40);
      if (!n) return ranchName(st);
      st.ranchName = n; st.future = "ranch"; st.page = "ending";
      st.feedback = "You buy land in " + st.ranchPlace + " and register your brand for the " + n + " ranch. Sally and Samuel give you two heifers and a young horse as a graduation gift. You string guide ropes between the house and the barn, tie a rope handle on every door, and plant your garden in straight rows. Before long, the " + n + " is a fine ranch, and one day you open your own gate to newly blind students, just as the Double S opened its gate to you." + giveBadge(st, "owner");
      return ending(st);
    } } });
}
function ending(st) {
  return screen(APP_NAME + ": the end of the trail", st.feedback + " Every year at roundup, you visit the Double S. Little Sam is grown and riding herd, Rose is learning her letters, and Sally and Samuel are still teaching the Western ways. Thank you for playing Western Ways With Sona.",
    [choice("Visit the Double S to practice", function () { return board(st, ""); }), choice("Hear my journal", function () { var s = ending(st); s.text = journal(st) + "\n\n" + s.text; return s; })], { done: true, sounds: [[0, "fiddle"]] });
}
var HELP_TEXT = [
  APP_NAME + ", version " + VERSION + ". A role-playing story of the Old West for blind and sighted players. Copyright 2026 Carol and Josh (jhdrummer3). Free software under the GNU Affero General Public License, version 3 or later. The whole story was written for this game.",
  "The story: it's 1884 in Montana Territory. Sally and Samuel, a married couple who are both totally blind, run the Double S cattle ranch in the Gallatin Valley with their children, Little Sam and baby Rose. They have opened their ranch to teens and adults who have recently lost their sight. You are one of their first students.",
  "Make your character: type a name, choose an age from 16 to 26, and choose where you come from.",
  "Training: there are eight areas: Finding Your Way, Cooking, Raising Children, Caring for Animals, Fixing Things, Planting, Running the Ranch and Keeping House. Finding Your Way comes first; after that, choose any order. Every activity has three choices. A wrong answer is explained, and the activity comes around again, so you always learn everything. Take a break any time; you pick up where you left off.",
  "Know-How points: 10 for an activity answered right the first time, 5 after a retry. Your rank grows from Greenhorn to Ranch Hand, Top Hand, Trail Boss and Master Rancher. Each area earns a badge.",
  "Graduation: when every area is learned, you graduate. Then choose to own a ranch, naming it and choosing where, or take up a trade of the 1880s: piano tuner, broom maker, chair caner and basket weaver, music teacher and fiddler, teacher at a school for the blind, chuck wagon cook, horse trainer, harness and saddle maker, general store keeper, or newspaper writer.",
  "Saving: sign in with a profile, which can have a password. Your story saves itself after every choice. Each profile has its own character. Guests can play, but nothing is saved.",
  "Keys: number keys choose. R or F5 hears it again. F1 help, F2 voice on or off, F3 sound effects on or off, Escape goes back. Control plus 1 to 5 open the tabs.",
  "A note on history: the white cane came later, in the 1930s, so the folks at the Double S use walking sticks. In the 1880s, blind people in America read raised letters and raised-dot writing by touch."
].join("\n\n");
