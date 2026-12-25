// SPDX-License-Identifier: AGPL-3.0-or-later
// Western Ways With Sona: the game engine. The whole game is one small "state" object that can be
// saved and loaded. view(state) returns a screen:
//   { title, text, choices: [{ label, go }], input: { label, go(text) }, sound, sounds, done }
// go() changes the state and returns the next screen. The Linux app and the phone, Windows and
// web app show the screens, speak them, and save the state after every choice.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
var APP_NAME = "Western Ways With Sona", VERSION = "1.1.0";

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
var ALL_UNITS = AREAS.concat(EVENTS);
function areaById(id) { for (var i = 0; i < ALL_UNITS.length; i++) if (ALL_UNITS[i].id === id) return ALL_UNITS[i]; return null; }
function isEvent(id) { return EVENTS.some(function (e) { return e.id === id; }); }
var PRAISE = ["That's right!", "Exactly right!", "Good thinking!", "You've got it!", "Well done, partner!", "Right as rain!"];
var GENTLE = ["Not quite, but that's how we learn.", "Close, but here's the way we do it.", "Not this time. Let me show you."];
var TOTAL_LESSONS = 0;
for (var _a = 0; _a < AREAS.length; _a++) TOTAL_LESSONS += AREAS[_a].lessons.length;
var MAX_POINTS = TOTAL_LESSONS * 10;

// ---- the state ------------------------------------------------------------------------------------
function newState(seed) {
  return { v: VERSION, seed: seed >>> 0, page: "name", name: "", gender: "", age: 0, home: "", editing: false, openingStep: 0, area: null, queue: [], tries: {}, practice: false,
    feedback: "", areas: {}, points: 0, badges: [], future: null, ranchPlace: "", ranchName: "", started: today(), finished: "",
    lifeNote: "", returnTo: "board", spouseName: "", spouseAbout: "", spouseKind: "", married: false, single: false, children: [], kidsWanted: 0,
    rodeoVisits: 0, rodeoBest: "", prize: 0, gatherings: 0,
    year: 0, season: 0, money: 0, herd: 0, joy: 60, hay: false, specials: [], recent: [], seasonsLived: 0, kidsBorn: 0, happening: "", outcome: "" };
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
function learnedCount(st) { var n = 0; AREAS.forEach(function (a) { if (st.areas[a.id]) n += st.areas[a.id].learned.length; }); return n; }
function rankOf(points) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (points >= x[0]) r = x[1]; }); return r; }
function allDone(st) { return AREAS.every(function (a) { return st.areas[a.id] && st.areas[a.id].done; }); }
function badgeName(id) {
  for (var i = 0; i < ALL_UNITS.length; i++) if (ALL_UNITS[i].id === id) return ALL_UNITS[i].badge;
  var more = EXTRA_BADGES.concat(LIFE_BADGES);
  for (var j = 0; j < more.length; j++) if (more[j][0] === id) return more[j][1];
  return id;
}
function giveBadge(st, id) { if (st.badges.indexOf(id) >= 0) return ""; st.badges.push(id); return " You earned the badge: " + badgeName(id) + "!"; }
function spouseFirst(st) { return (st.spouseName || "").split(" ")[0]; }
function personWord(st) { for (var i = 0; i < GENDERS.length; i++) if (GENDERS[i][0] === st.gender) return GENDERS[i][2]; return "young person"; }
function genderText(st) { return st.gender === "man" ? "a young man" : st.gender === "woman" ? "a young woman" : "gender not given"; }
function fill(text, st) { return text.replace(/\{person\}/g, personWord(st)).replace(/\{name\}/g, st.name).replace(/\{age\}/g, String(st.age)).replace(/\{spouse\}/g, spouseFirst(st)).replace(/\{child\}/g, st.children[0] || "your child"); }
// The three answers of an activity, always in the same order for this player.
function answerOrder(st, areaId, i) { return shuffle(makeRng(st.seed ^ ((ALL_UNITS.indexOf(areaById(areaId)) + 1) * 7919 + i * 104729)), [1, 2, 3]); }
function journal(st) {
  var lines = [st.name + ", " + genderText(st) + ", age " + st.age + ", from " + st.home + ". Started " + st.started + (st.finished ? ", graduated " + st.finished : "") + ".",
    "Rank: " + rankOf(st.points) + ". Know-How points: " + st.points + " of " + MAX_POINTS + ". Activities learned: " + learnedCount(st) + " of " + TOTAL_LESSONS + "."];
  AREAS.forEach(function (a) {
    var s = st.areas[a.id];
    lines.push(a.name + ", taught by " + a.teacher + ": " + (!s ? "not started." : s.done ? "learned! " + s.first.length + " of " + a.lessons.length + " right the first time." : s.learned.length + " of " + a.lessons.length + " learned so far."));
  });
  lines.push("Badges: " + (st.badges.length ? listAnd(st.badges.map(badgeName)) : "none yet") + ".");
  if (st.future) lines.push("After graduation: " + (st.future === "ranch" ? "owner of the " + st.ranchName + " ranch in " + st.ranchPlace + "." : st.future + "."));
  if (st.single && !st.married) lines.push("A single mother, raising your family on your own.");
  if (st.married) lines.push("Married to " + st.spouseName + ", " + st.spouseAbout + "." + (st.single ? " Before the wedding, you were a single mother." : ""));
  if (st.children.length) lines.push("Children: " + listAnd(st.children) + ".");
  if (st.rodeoVisits) lines.push("Rodeos: " + st.rodeoVisits + ". Best finish: " + st.rodeoBest + ". Prize money: $" + st.prize + ".");
  if (st.gatherings) lines.push("Summer gatherings with Annie and Joseph: " + st.gatherings + ".");
  if (st.year) lines.push(statusLine(st));
  return lines.join("\n");
}

// ---- screens -----------------------------------------------------------------------------------------
function view(st) {
  var T = APP_NAME;
  if (st.page === "name") {
    return screen(T, st.editing ? "What is your character's new name? It is " + st.name + " now." : "Welcome to Western Ways With Sona, a story of the Old West in the 1880s. First, make your character. What is your character's name?", st.editing ? [choice("Keep the name " + st.name, function () { st.page = "edit"; return view(st); })] : [], {
      sound: "fiddle", input: { label: "Type your character's name, then press Enter", go: function (t) {
        var n = String(t).replace(/\s+/g, " ").trim().slice(0, 30);
        if (!n) return view(st);
        st.name = n; st.page = st.editing ? "edit" : "gender"; return view(st);
      } } });
  }
  if (st.page === "gender") {
    return screen(T, (st.editing ? "" : "Hello, " + st.name + ". ") + "Is your character a young man or a young woman?", GENDERS.map(function (g) {
      return choice(g[1], function () { st.gender = g[0]; st.page = st.editing ? "edit" : "age"; return view(st); });
    }).concat([choice(st.editing ? "Go back" : "Go back and change the name", function () { st.page = st.editing ? "edit" : "name"; return view(st); })]));
  }
  if (st.page === "age") {
    var ages = []; for (var a = 16; a <= 26; a++) ages.push(a);
    return screen(T, st.name + ", " + personWord(st) + ". How old is your character? Choose any age from 16 to 26.", ages.map(function (n) { return choice(n + " years old", function () { st.age = n; st.page = st.editing ? "edit" : "home"; return view(st); }); }));
  }
  if (st.page === "edit") {
    return screen(T + ": your character", "Your character: " + st.name + ", " + genderText(st) + ", " + st.age + " years old. What would you like to change?", [
      choice("Change the name", function () { st.page = "name"; return view(st); }),
      choice("Change the gender", function () { st.page = "gender"; return view(st); }),
      choice("Change the age", function () { st.page = "age"; return view(st); }),
      choice("Done: back to the ranch", function () { st.editing = false; return board(st, "Your character is " + st.name + ", " + genderText(st) + ", " + st.age + " years old. "); })]);
  }
  if (st.page === "home") {
    return screen(T, st.name + ", " + personWord(st) + ", " + st.age + " years old. Where does your character come from?", HOMES.map(function (h) { return choice(cap(h[0]), function () { st.home = h[1]; st.page = "opening"; st.openingStep = 0; return view(st); }); }).concat([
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
  if (st.page === "life") return life(st, "");
  if (st.page === "courtkind") return courtKind(st);
  if (st.page === "courtpick") return courtPick(st);
  if (st.page === "kidscount") return kidsCount(st);
  if (st.page === "kidname") return kidName(st);
  if (st.page === "rodeo") return rodeo(st);
  if (st.page === "season") return seasonEvent(st);
  if (st.page === "seasonresult") return seasonResult(st);
  st.page = "board"; return board(st, "");
}
// The training board: choose what to learn next.
function board(st, lead) {
  st.page = "board"; st.area = null; st.practice = false;
  if (allDone(st) && !st.future) return graduation(st);
  var way = areaState(st, "way");
  var text = lead + (st.future ? "You have graduated, but you are always welcome back at the Double S to practice. " : "");
  // The journal and your character always come first, so they are always keys 1 and 2.
  var cs = [choice("Hear my journal", function () { var s = board(st, ""); s.text = journal(st) + "\n\n" + s.text; return s; })];
  if (!st.future) cs.push(choice("Change my character's name, gender or age", function () { st.editing = true; st.page = "edit"; return view(st); }));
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
    if (!st.future) cs = cs.concat(outings(st, "board"));
  }
  // Life, your character and the journal come before the practice list, so the number keys reach them.
  if (st.future) cs.push(choice("Back to my life", function () { return life(st, ""); }));
  if (way.done) AREAS.filter(function (a) { return areaState(st, a.id).done; }).forEach(function (a) {
    cs.push(choice("Practice " + a.name + " again", function () { return startArea(st, a.id, true); }));
  });
  return screen(APP_NAME + ": the Double S Ranch", text, cs);
}
// Rodeo and the summer gathering, from the Double S or, after graduation, from your own life.
function outings(st, from) {
  return [
    choice(st.rodeoVisits ? "Go to the rodeo again" : "Go to the Fourth of July rodeo in Bozeman", function () { st.returnTo = from; st.page = "rodeo"; return rodeo(st); }),
    choice(st.gatherings ? "Go back to the summer gathering" : "Accept Annie and Joseph's invitation to their summer gathering", function () { st.returnTo = from; return startArea(st, "powwow", false); })
  ];
}
function goBack(st, lead) { return st.returnTo === "life" ? life(st, lead) : board(st, lead); }
function startArea(st, id, practice) {
  var a = areaById(id), s = areaState(st, id);
  if (!isEvent(id) && !st.future) st.returnTo = "board";
  st.area = id; st.practice = practice; st.page = "intro";
  st.queue = []; st.tries = {};
  for (var i = 0; i < a.lessons.length; i++) if (practice || isEvent(id) || s.learned.indexOf(i) < 0) st.queue.push(i);
  return areaIntro(st);
}
function areaIntro(st) {
  var a = areaById(st.area);
  var ev = isEvent(st.area);
  return screen(APP_NAME + ": " + fill(a.name, st), (st.practice ? "Practice, just for fun; it won't change your points. " : "") + fill(a.intro, st) + " There " + (st.queue.length === 1 ? "is 1 choice" : "are " + st.queue.length + " choices") + " to make" + (ev ? "" : " and learn") + ". Each has three answers.",
    [choice("Begin", function () { st.page = "lesson"; return lesson(st); }), choice(ev ? "Not now; go back" : "Back to the ranch", function () { return ev ? goBack(st, "") : board(st, ""); })], { sound: a.sound });
}
function lesson(st) {
  var a = areaById(st.area), i = st.queue[0], L = a.lessons[i], order = answerOrder(st, st.area, i), s = areaState(st, st.area);
  var done = a.lessons.length - st.queue.length + (st.practice ? 0 : 0);
  var cs = order.map(function (k) { return choice(L[k], function () { return answer(st, i, k === 1); }); });
  cs.push(choice("Hear it again", function () { return lesson(st); }));
  var ev = isEvent(st.area);
  cs.push(choice(ev ? "Take a break: go back" : "Take a break: back to the ranch", function () { return ev ? goBack(st, "You can come back to it any time. ") : board(st, "You can pick up " + a.name + " where you left off. "); }));
  var count = (st.practice || ev ? "" : s.learned.length + " of " + a.lessons.length + " learned. ");
  var cs2 = cs.map(function (c) { return choice(fill(c.label, st), c.go); });
  return screen(APP_NAME + ": " + fill(a.name, st), count + (ev ? "" : a.teacher + " asks: ") + fill(L[0], st) + " Your choices: " + order.map(function (k, n) { return (n + 1) + ", " + fill(L[k], st); }).join(" "), cs2);
}
function answer(st, i, right) {
  var a = areaById(st.area), L = a.lessons[i], s = areaState(st, st.area), firstTry = !st.tries[i];
  st.tries[i] = (st.tries[i] || 0) + 1;
  var text, sound;
  if (right) {
    st.queue.shift();
    var pts = 0;
    if (isEvent(st.area)) { if (firstTry && s.first.indexOf(i) < 0) s.first.push(i); }
    else if (!st.practice) {
      if (s.learned.indexOf(i) < 0) { s.learned.push(i); pts = firstTry ? 10 : 5; st.points += pts; }
      if (firstTry && s.first.indexOf(i) < 0) s.first.push(i);
    }
    text = PRAISE[(i + st.tries[i]) % PRAISE.length] + " " + fill(L[4], st) + (pts ? " You earn " + pts + " Know-How points." : "");
    sound = "right";
  } else {
    st.queue.push(st.queue.shift());
    text = GENTLE[(i + st.tries[i]) % GENTLE.length] + " The best answer is: " + fill(L[1] + " " + L[4], st) + " This one will come around again.";
    sound = "wrong";
  }
  st.feedback = text; st.page = "feedback";
  var f = feedback(st); f.sound = sound; return f;
}
function feedback(st) {
  var a = areaById(st.area);
  if (!st.queue.length) {
    return screen(APP_NAME + ": " + fill(a.name, st), st.feedback, [choice(isEvent(st.area) ? "Continue" : "Finish " + a.name, function () { return areaDone(st); })]);
  }
  var ev = isEvent(st.area);
  return screen(APP_NAME + ": " + fill(a.name, st), st.feedback, [choice(ev ? "Next" : "Next activity", function () { st.page = "lesson"; return lesson(st); }),
    choice(ev ? "Take a break: go back" : "Take a break: back to the ranch", function () { return ev ? goBack(st, "You can come back to it any time. ") : board(st, "You can pick up " + a.name + " where you left off. "); })]);
}
function areaDone(st) {
  var a = areaById(st.area), s = areaState(st, st.area), text;
  if (isEvent(st.area)) return eventDone(st);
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
    "Samuel clears his throat. \"This " + personWord(st) + ", " + st.name + ", came to us not knowing how to cross the yard. Now there's nothing on this ranch " + st.name + " can't do.\" " +
    "Sally presses a certificate into your hands, with raised letters you can read by touch: Graduate of the Double S Ranch, Montana Territory. Everyone cheers, and baby Rose claps along. " +
    "You finished with " + st.points + " Know-How points, as a " + rankOf(st.points) + "." + giveBadge(st, "graduate") + (st.points >= RANKS[RANKS.length - 1][0] ? giveBadge(st, "master") : "") +
    " \"Now,\" Sally says, \"what will you do with your life?\"";
  return screen(APP_NAME + ": graduation", text, [choice("Choose my future", function () { st.page = "future"; return future(st); })], { sounds: [[0, "fiddle"], [3500, "cheer"]] });
}
function future(st) {
  st.page = "future";
  var cs = [choice("Own a ranch of my own", function () { st.page = "ranchplace"; return ranchPlace(st); })].concat(
    JOBS.map(function (j) { return choice(j[0], function () { st.future = j[0]; st.lifeNote = j[1]; return life(st, j[1] + giveBadge(st, "worker") + " "); }); }));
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
      st.ranchName = n; st.future = "ranch";
      st.lifeNote = "You buy land in " + st.ranchPlace + " and register your brand for the " + n + " ranch. Sally and Samuel give you two heifers and a young horse as a graduation gift. You string guide ropes between the house and the barn, tie a rope handle on every door, and plant your garden in straight rows. Before long, the " + n + " is a fine ranch, and one day you open your own gate to newly blind students, just as the Double S opened its gate to you.";
      return life(st, st.lifeNote + giveBadge(st, "owner") + " ");
    } } });
}
// ---- Your life after graduation ------------------------------------------------------------------------
function startLife(st) {
  if (st.year) return;
  st.year = 1886; st.season = 0; st.money = 100; st.joy = 60;
  st.herd = st.future === "ranch" ? 40 : 0;
}
function joyWord(j) { return j < 30 ? "worn down" : j < 55 ? "getting by" : j < 80 ? "happy" : "joyful"; }
function childAges(st) {
  if (!st.children.length || !st.kidsBorn) return "";
  return st.children.map(function (k, i) { var age = st.year - st.kidsBorn - i * 2; return age < 0 ? k + " is on the way" : age === 0 ? k + " is a baby" : k + " is " + age; }).join(", ");
}
function statusLine(st) {
  var t = cap(SEASONS[st.season]) + " of " + st.year + ". You are " + st.age + ". Money saved: $" + st.money + ".";
  if (st.future === "ranch") t += " Your herd: " + st.herd + " head of cattle.";
  t += " Your family is " + joyWord(st.joy) + ".";
  var ages = childAges(st);
  if (ages) t += " " + ages + ".";
  return t;
}
function life(st, lead) {
  startLife(st);
  st.page = "life"; st.area = null; st.returnTo = "life";
  var cs = [choice("Live the next season: " + SEASONS[st.season] + " of " + st.year, function () { return seasonEvent(st); })];
  if (!st.married && !st.single && !st.children.length) {
    // Two ways to have a family: marry and start one together, or have a baby on your own.
    cs.push(choice("Go courting, to marry and start a family", function () { return courtKind(st); }));
    if (st.gender !== "man") cs.push(choice("Have a baby on my own, as a single mother", function () { return soloStart(st); }));
  }
  else if (st.single && !areaState(st, "solo").done) cs.push(choice("Keep getting ready for your baby", function () { return startArea(st, "solo", false); }));
  else if (st.single && !st.children.length) cs.push(choice("Name your baby", function () { st.kidsWanted = 1; st.page = "kidname"; return kidName(st); }));
  else if (!st.children.length) cs.push(choice("Start a family with " + spouseFirst(st), function () { return kidsCount(st); }));
  else if (st.children.length < st.kidsWanted) cs.push(choice("Name your next child", function () { st.page = "kidname"; return kidName(st); }));
  else if (!areaState(st, "family").done) cs.push(choice("Keep raising your family", function () { return startArea(st, "family", false); }));
  else if (!st.married) cs.push(choice("Go courting", function () { return courtKind(st); }));
  cs = cs.concat(outings(st, "life"));
  cs.push(choice("Hear the story of my life so far", function () { return ending(st); }));
  cs.push(choice("Visit the Double S to practice", function () { return board(st, ""); }));
  cs.push(choice("Hear my journal", function () { var s2 = life(st, ""); s2.text = journal(st) + "\n\n" + s2.text; return s2; }));
  var where = st.future === "ranch" ? "on your own ranch, the " + st.ranchName : "as a " + st.future.toLowerCase();
  var family = st.married ? " You are married to " + st.spouseName + (st.children.length ? ", and your children are " + listAnd(st.children) : "") + "." :
    st.single ? (st.children.length ? " You are raising " + listAnd(st.children) + " on your own, with the whole Double S cheering you on." : " You are expecting a baby, and you will raise your family on your own.") : "";
  return screen(APP_NAME + ": your life", lead + "Your life, " + where + "." + family + " " + statusLine(st) + " The story goes on as long as you like. What would you like to do?", cs);
}
// ---- the endless seasons --------------------------------------------------------------------------------
function pickHappening(st) {
  var owner = st.future === "ranch";
  if (st.year === 1886 && st.season === 3 && st.specials.indexOf("hardwinter") < 0) return HARD_WINTER;
  if (st.year === 1889 && st.season === 2 && st.specials.indexOf("statehood") < 0) return STATEHOOD;
  if (st.children.length && st.kidsBorn && st.year - st.kidsBorn >= 6 && st.specials.indexOf("firstschool") < 0) return FIRST_SCHOOL;
  if (st.season === 1 && st.recent.indexOf("haying" + st.year) < 0) { return LIFE_EVENTS.filter(function (e) { return e.id === "haying"; })[0]; }
  var pool = LIFE_EVENTS.filter(function (e) { return e.id !== "haying" && e.seasons.indexOf(st.season) >= 0 && (!e.ranch || owner) && st.recent.indexOf(e.id) < 0; });
  if (!pool.length) pool = LIFE_EVENTS.filter(function (e) { return e.id !== "haying" && e.seasons.indexOf(st.season) >= 0 && (!e.ranch || owner); });
  var rng = makeRng(st.seed ^ (st.seasonsLived * 2654435761 + 97));
  return pool[Math.floor(rng() * pool.length)];
}
function findHappening(id) {
  if (id === "hardwinter") return HARD_WINTER;
  if (id === "statehood") return STATEHOOD;
  if (id === "firstschool") return FIRST_SCHOOL;
  return LIFE_EVENTS.filter(function (e) { return e.id === id; })[0] || null;
}
function seasonEvent(st) {
  startLife(st);
  var h = st.happening ? findHappening(st.happening) : null;
  if (!h) { h = pickHappening(st); st.happening = h.id; }
  st.page = "season";
  var order = shuffle(makeRng(st.seed ^ (st.seasonsLived * 40503 + 11)), [0, 1, 2]);
  var cs = order.map(function (k) { return choice(fill(h.choices[k][0], st), function () { return chooseHappening(st, h, k); }); });
  cs.push(choice("Hear it again", function () { return seasonEvent(st); }));
  cs.push(choice("Not yet: back to my life", function () { return life(st, ""); }));
  var sound = st.season === 3 ? "wind" : st.season === 1 ? "birds" : st.season === 2 ? "cattle" : "birds";
  return screen(APP_NAME + ": " + SEASONS[st.season] + " of " + st.year, cap(SEASONS[st.season]) + " of " + st.year + ". " + fill(h.text, st) + " Your choices: " + order.map(function (k, n) { return (n + 1) + ", " + fill(h.choices[k][0], st); }).join(" "), cs, { sound: sound });
}
function chooseHappening(st, h, k) {
  var c = h.choices[k], owner = st.future === "ranch", text = fill(c[1], st), money = c[2], herd = c[3], joy = c[4], flag = c[5];
  if (flag === "hay") st.hay = true;
  if (flag === "feedhay") {
    if (st.hay) text = "Your haystack feeds the herd through the deep snow. Putting up hay in summer has paid off.";
    else { text = "Your little haystack runs out in a week, and five head are lost before the snow melts. Next summer, you'll put up plenty of hay."; herd = -5; joy = -5; }
  }
  if (flag === "hardhay" || flag === "hardwait" || flag === "hardshare") {
    if (st.hay) {
      text = flag === "hardshare" ? "You share hay with a neighbor whose herd is starving. You lose a few head yourself, but your neighbor will never forget it, and the whole valley hears what you did." : "Your haystacks carry your animals through the worst winter anyone can remember. You lose only a few head, while ranchers all around you lose most of theirs.";
      herd = owner ? -Math.round(st.herd * (flag === "hardshare" ? 0.15 : 0.1)) : 0; joy = flag === "hardshare" ? 10 : 2; money = 0;
    } else {
      text = "Without enough hay, the Hard Winter is cruel. " + (owner ? "Half your herd is lost before spring, like so many herds across Montana." : "Your horse and milk cow barely make it, and you spend your savings on feed.") + " It's a lesson the whole territory learns that year.";
      herd = owner ? -Math.round(st.herd * 0.5) : 0; joy = -10; money = owner ? 0 : -40;
    }
    st.specials.push("hardwinter");
  }
  if (h.id === "statehood" || h.id === "firstschool") st.specials.push(h.id);
  if (h.id === "haying") st.recent.push("haying" + st.year);
  else { st.recent.push(h.id); if (st.recent.length > 8) st.recent = st.recent.filter(function (x) { return /^haying/.test(x); }).concat(st.recent.filter(function (x) { return !/^haying/.test(x); }).slice(-6)); }
  st.money = Math.max(0, st.money + money);
  if (owner) st.herd = Math.max(0, st.herd + herd);
  st.joy = Math.max(0, Math.min(100, st.joy + joy));
  var parts = [];
  if (money) parts.push((money > 0 ? "You earn $" : "It costs $") + Math.abs(money) + ".");
  if (owner && herd) parts.push(herd > 0 ? "Your herd grows by " + herd + "." : "Your herd loses " + Math.abs(herd) + " head.");
  if (joy >= 8) parts.push("Your family is glad."); else if (joy <= -5) parts.push("Your family is a little down.");
  st.outcome = text + (parts.length ? " " + parts.join(" ") : "") + advanceSeason(st);
  st.happening = ""; st.page = "seasonresult";
  return seasonResult(st);
}
// Moving on to the next season: wages for a trade, calves in spring, and a new year after winter.
function advanceSeason(st) {
  var owner = st.future === "ranch", note = "";
  st.seasonsLived++;
  if (!owner) st.money += 40;
  st.season++;
  if (st.season > 3) {
    st.season = 0; st.year++; st.age++; st.hay = false;
    note += " A new year begins: it's " + st.year + ", and you are " + st.age + ".";
    if (owner) { var calves = Math.max(2, Math.round(st.herd * 0.2)); st.herd += calves; note += " This spring, " + calves + " calves are born on your ranch."; }
    var ages = childAges(st);
    if (ages) note += " " + ages + ".";
  }
  return note;
}
function seasonResult(st) {
  return screen(APP_NAME + ": " + SEASONS[st.season] + " of " + st.year, st.outcome + " " + statusLine(st), [
    choice("Live the next season: " + SEASONS[st.season] + " of " + st.year, function () { return seasonEvent(st); }),
    choice("Back to my life", function () { return life(st, ""); })], { sound: "page" });
}
// A single mother: get ready for the baby with Sally and the midwife, then name and raise your child.
function soloStart(st) {
  var older = "";
  if (st.age < 19) { older = "A few years go by, and you are now 19. "; st.age = 19; }
  st.single = true; st.kidsWanted = 1;
  var s = startArea(st, "solo", false); s.text = older + s.text; return s;
}
// Courting: choose who, then make three-choice decisions like training.
function courtKind(st) {
  st.page = "courtkind";
  var older = "";
  if (st.age < 19) { older = "A few years go by, and you are now 19. "; st.age = 19; }
  return screen(APP_NAME + ": courting", older + "Sally says the best families grow from friendship. Would you like to court a man or a woman?", [
    choice("A man", function () { st.spouseKind = "man"; st.page = "courtpick"; return courtPick(st); }),
    choice("A woman", function () { st.spouseKind = "woman"; st.page = "courtpick"; return courtPick(st); }),
    choice("Not now; go back", function () { return life(st, ""); })]);
}
function courtPick(st) {
  var list = SUITORS[st.spouseKind] || SUITORS.man;
  return screen(APP_NAME + ": courting", "Who catches your interest?", list.map(function (p) {
    return choice(p[0] + ", " + p[1] + ", " + p[2], function () { st.spouseName = p[0]; st.spouseAbout = p[2]; return startArea(st, "court", false); });
  }).concat([choice("Go back", function () { return courtKind(st); })]));
}
function kidsCount(st) {
  st.page = "kidscount";
  return screen(APP_NAME + ": your family", "You and " + spouseFirst(st) + " talk long into the night about the family you dream of. How many children will you raise?", [
    choice("One child", function () { st.kidsWanted = 1; st.page = "kidname"; return kidName(st); }),
    choice("Two children", function () { st.kidsWanted = 2; st.page = "kidname"; return kidName(st); }),
    choice("Three children", function () { st.kidsWanted = 3; st.page = "kidname"; return kidName(st); }),
    choice("Not yet; go back", function () { return life(st, ""); })]);
}
function kidName(st, lead) {
  var n = st.children.length + 1, word = ["first", "second", "third"][n - 1], alone = st.single && !st.married;
  var ask = alone ? "What is your baby's name?" : "What is your " + word + " child's name?";
  return screen(APP_NAME + ": your family", (lead || (alone ? "Your baby is here, healthy and loud! " : n === 1 ? "Your first baby is born in the spring, healthy and loud! " : "Another baby joins the family! ")) + ask, [], { sound: "laugh",
    input: { label: alone ? "Type your baby's name, then press Enter" : "Type your " + word + " child's name, then press Enter", go: function (t) {
      var nm = String(t).replace(/\s+/g, " ").trim().slice(0, 30);
      if (!nm) return kidName(st);
      st.children.push(nm);
      if (st.children.length === 1) st.kidsBorn = st.year || 1886;
      if (st.children.length < st.kidsWanted) return kidName(st);
      return startArea(st, "family", false);
    } } });
}
// The rodeo: choose an event.
function rodeo(st) {
  st.page = "rodeo";
  var events = EVENTS.filter(function (e) { return e.rodeo; });
  return screen(APP_NAME + ": the Fourth of July rodeo", "It's the Fourth of July in Bozeman! The fairground is full of whoops and hoofbeats, the smell of roasting corn, and a brass band playing. Cowboys from every outfit in the valley have come to show their skills. Which contest will you enter?",
    events.map(function (e) { return choice(e.name, function () { return startArea(st, e.id, false); }); }).concat([choice("Not today; go back", function () { return goBack(st, ""); })]), { sounds: [[0, "cheer"], [1200, "horse"]] });
}
// When courting, raising children, a rodeo event or a gathering is finished.
function eventDone(st) {
  var a = areaById(st.area), s = areaState(st, st.area), text = "";
  s.done = true;
  if (a.id === "court") {
    st.married = true;
    text = "Under the big cottonwood tree, " + spouseFirst(st) + " says yes! The wedding is held at the Double S in the fall. Samuel stands up beside you, Sally cries happy tears, Little Sam carries the rings, and the whole valley dances to the fiddle until midnight. You are married to " + st.spouseName + "!" + giveBadge(st, "court");
    st.area = null;
    var w = life(st, text + " "); w.sounds = [[0, "fiddle"], [3500, "cheer"]]; return w;
  }
  if (a.id === "family") {
    text = "The years are full and happy. " + listAnd(st.children) + (st.children.length > 1 ? " grow up strong and kind" : " grows up strong and kind") + ", with a little brass bell on every pair of boots, and " + (st.married ? spouseFirst(st) + " says you are the best parent in Montana." : "Sally says you are the best mother in Montana, and you raised " + listAnd(st.children) + " with your own two hands.") + giveBadge(st, "family") + (st.children.length === 3 ? giveBadge(st, "parentsmany") : "");
    st.area = null;
    var k = life(st, text + " "); k.sounds = [[0, "laugh"], [900, "badge"]]; return k;
  }
  if (a.id === "solo") {
    st.kidsWanted = 1; st.area = null; st.page = "kidname";
    text = "One spring night, with Mrs. Pruitt the midwife and Sally beside you, your baby is born, healthy and loud! You hold the tiny warm bundle against your heart and count ten fingers and ten toes by touch." + giveBadge(st, "solo");
    var bb = kidName(st, text + " "); bb.sounds = [[0, "laugh"], [900, "badge"]]; return bb;
  }
  if (a.rodeo) {
    var good = s.first.length; s.first = []; s.done = false;
    var roll = makeRng(st.seed ^ (st.rodeoVisits * 7717 + 13))();
    var place = good === 3 ? (roll < 0.6 ? 0 : 1) : good === 2 ? (roll < 0.5 ? 1 : 2) : good === 1 ? 2 : 3;
    var pr = RODEO_PRIZES[place];
    st.rodeoVisits++; st.prize += pr[1];
    var order = ["first place", "second place", "third place", "a fine try"];
    if (!st.rodeoBest || order.indexOf(pr[0]) < order.indexOf(st.rodeoBest)) st.rodeoBest = pr[0];
    text = "The judges call out the results for " + a.name + ". " + (place < 3 ? "You win " + pr[0] + ", and a prize of $" + pr[1] + "!" : "You don't place this time, but the crowd cheers for you all the same.") +
      " Folks can't stop talking about the blind rider from the Double S." + giveBadge(st, a.id) + (place === 0 ? giveBadge(st, "rodeochamp") : "");
    st.area = null;
    var r = goBack(st, text + " "); r.sounds = [[0, place < 3 ? "cheer" : "horse"]]; return r;
  }
  if (a.id === "powwow") {
    s.done = false; st.gatherings++;
    text = fill(a.outro, st) + giveBadge(st, "powwow");
    st.area = null;
    var g = goBack(st, text + " "); g.sounds = [[0, "drum"]]; return g;
  }
  st.area = null;
  return goBack(st, "");
}
function ending(st) {
  st.page = "ending";
  var where = st.future === "ranch" ? "On the " + st.ranchName + " in " + st.ranchPlace + ", you" : "As a " + st.future.toLowerCase() + ", you";
  st.page = "ending";
  var family = st.married ? " " + st.spouseName + " is by your side" + (st.children.length ? ", and " + listAnd(st.children) + " fill the house with laughter" : "") + "." :
    st.single && st.children.length ? " You are raising " + listAnd(st.children) + " on your own, and the house is full of laughter." : "";
  var fun = (st.rodeoVisits ? " Every Fourth of July you ride in the rodeo." : "") + (st.gatherings ? " Every summer, Annie and Joseph welcome you back to their gathering." : "");
  return screen(APP_NAME + ": the story of your life so far", (st.lifeNote ? st.lifeNote + " " : "") + where + " are building a good life with your own hands." + family + fun + (st.year ? " " + statusLine(st) : "") + " Every year at roundup, you visit the Double S, where Sally and Samuel are still teaching the Western ways. Your story isn't over. There's always another season ahead.",
    [choice("Back to my life: the story goes on", function () { return life(st, ""); }), choice("Hear my journal", function () { var s2 = ending(st); s2.text = journal(st) + "\n\n" + s2.text; return s2; })], { sounds: [[0, "fiddle"]] });
}
var HELP_TEXT = [
  APP_NAME + ", version " + VERSION + ". A role-playing story of the Old West for blind and sighted players. Copyright 2026 Carol and Josh (jhdrummer3). Free software under the GNU Affero General Public License, version 3 or later. The whole story was written for this game.",
  "The story: it's 1884 in Montana Territory. Sally and Samuel, a married couple who are both totally blind, run the Double S cattle ranch in the Gallatin Valley with their children, Little Sam and baby Rose. They have opened their ranch to teens and adults who have recently lost their sight. You are one of their first students.",
  "Make your character: type a name, choose a young man, a young woman or I'd rather not say, choose an age from 16 to 26, and choose where you come from. Before graduation, Change my character on the ranch page lets you change the name, gender or age.",
  "Training: there are eight areas: Finding Your Way, Cooking, Raising Children, Caring for Animals, Fixing Things, Planting, Running the Ranch and Keeping House. Finding Your Way comes first; after that, choose any order. Every activity has three choices. A wrong answer is explained, and the activity comes around again, so you always learn everything. Take a break any time; you pick up where you left off.",
  "Know-How points: 10 for an activity answered right the first time, 5 after a retry. Your rank grows from Greenhorn to Ranch Hand, Top Hand, Trail Boss and Master Rancher. Each area earns a badge.",
  "Graduation: when every area is learned, you graduate. Then choose to own a ranch, naming it and choosing where, or take up a trade of the 1880s: piano tuner, broom maker, chair caner and basket weaver, music teacher and fiddler, teacher at a school for the blind, chuck wagon cook, horse trainer, harness and saddle maker, general store keeper, or newspaper writer.",
  "Your life after graduation: go courting, choosing whether to court a man or a woman and then one of three people, and win their heart with three-choice decisions, from the church social to the proposal under the cottonwood tree. After the wedding, choose to raise one, two or three children, type each child's name, and raise them with what Sally and Samuel taught you. Or, if your character is a woman or you'd rather not say, choose to have a baby on your own as a single mother: get ready with Sally and Mrs. Pruitt the midwife, name your baby, and raise your child yourself. You can still go courting later if you like. Finish the story whenever you like; the ending tells of your life, your family and your adventures.",
  "Outings: once you have learned Finding Your Way, and again after you graduate, go to the Fourth of July rodeo in Bozeman and enter bronc riding, team roping with a sighted partner calling the calf, or the horse race with a friend calling the turns. Your answers decide how you place and your prize money. Or accept Annie and Joseph's invitation to their Crow family's summer gathering, and learn to be a respectful guest: greet your hosts, honor the drum, ask before touching regalia, accept food with thanks, and join a dance when everyone is invited.",
  "The endless story: after graduation the story never ends. Live the next season brings something new every spring, summer, fall and winter, each with three choices that change your money, your family's happiness and, on a ranch, your herd. The years roll on, you grow older, your children grow up and start at Miss Hart's school, and history happens around you, like the Hard Winter of 1886 and Montana becoming a state in 1889. Hear the story of my life so far whenever you like, then keep going.",
  "Saving: sign in with a profile, which can have a password. Your story saves itself after every choice. Each profile has its own character. Guests can play, but nothing is saved.",
  "Settings: choose Settings on any story page, press S, or open the Settings tab. Change the overall volume, turn the music on or off, set the music volume, pick one of three tunes written for this game, turn sound effects on or off and set their volume, change the voice and its speed, use large text or high contrast, or restore the default settings.",
  "Keys: number keys choose. R or F5 hears it again. S opens Settings. F1 help, F2 voice on or off, F3 sound effects on or off, F4 music on or off, Escape goes back. Control plus 1 to 5 open the tabs.",
  "A note on history: the white cane came later, in the 1930s, so the folks at the Double S use walking sticks. In the 1880s, blind people in America read raised letters and raised-dot writing by touch."
].join("\n\n");
