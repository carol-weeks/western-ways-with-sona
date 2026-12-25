// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests the phone, Windows and web app on a hidden display: electron tests/web_smoke.js
// (WW_URL: test the page from a web address). Speech is a list; sound is muted.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
const { app, BrowserWindow } = require("electron");
const fs = require("fs"), os = require("os"), path = require("path");
app.commandLine.appendSwitch("mute-audio");
app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), "ww-")));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 420, height: 860, show: false });
  const errors = [];
  win.webContents.on("console-message", (e, level, message) => { const m = e.message || message, l = e.level !== undefined ? e.level : level; if (l === "error" || l === 3 || l === "warning" || l === 2) errors.push(m); });
  let out;
  try {
    if (process.env.WW_URL) await win.loadURL(process.env.WW_URL); else await win.loadFile(path.join(__dirname, "..", "www", "index.html"));
    out = await win.webContents.executeJavaScript(`(async () => {
      const tick = ms => new Promise(r => setTimeout(r, ms));
      const btns = () => [...document.querySelectorAll("#main button")];
      const go = t => { const b = btns().find(b => b.textContent === t) || btns().find(b => b.textContent.startsWith(t)); if (!b) throw new Error("no button " + t + " on " + document.title + ": " + btns().map(b => b.textContent).join(" | ")); b.click(); };
      const key = k => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
      const ok = (c, m) => { if (!c) throw new Error(m); };
      const said = []; window.speechSynthesis.speak = u => said.push(u.text); window.speechSynthesis.cancel = () => {};
      const saved = () => JSON.parse(localStorage.getItem("westernways"));
      go("New profile"); const ins = document.querySelectorAll("#main input"); ins[0].value = "Sam"; ins[1].value = ins[2].value = "pw1"; go("Make my profile"); await tick(300);
      ok(document.activeElement && document.activeElement.id === "answer", "the name box has focus");
      const nm = document.getElementById("answer"); nm.value = "Josiah"; nm.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      ok(/young man or a young woman/.test(shown.text), "the gender question comes after the name");
      key("2"); ok(st.gender === "woman", "gender chosen: " + st.gender);
      key("0"); ok(st.age === 25, "age by key 0 is 25: " + st.age);
      key("2"); ok(st.home === "Chicago", "home chosen");
      let screens = 0, wrongs = 0, guard = 0, resumed = false;
      while (!shown.done && guard++ < 2000) {
        screens++;
        ok(document.querySelector(".reading").textContent === shown.text, "the screen shows the story");
        if (shown.input) { const b = document.getElementById("answer"); b.value = "Lazy J"; b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); continue; }
        if (st.page === "lesson") {
          const a = AREAS.concat(EVENTS).find(x => x.id === st.area), L = a.lessons[st.queue[0]];
          const right = shown.choices.findIndex(x => x.label === fill(L[1], st));
          ok(right >= 0 && right < 3 && shown.choices.length === 5, "three choices in every activity");
          const p = guard % 5 === 0 ? (right + 2) % 3 : right; if (p !== right) wrongs++;
          key(String(p + 1)); continue;
        }
        if (st.page === "board" && !resumed && learnedCount(st) > 30) {
          resumed = true; const before = learnedCount(st);
          go("Save and leave"); ok(saved().users.Sam.game.name === "Josiah", "story saved");
          location.reload(); return "RELOAD";
        }
        if (st.page === "future") { key("6"); continue; }
        const learn = shown.choices.findIndex(x => !/^Practice |^Hear my journal|^Change my character|rodeo|gathering|^Back to my life/.test(x.label));
        key(String((learn >= 0 ? learn : 0) + 1));
      }
      return "NO RELOAD";
    })()`);
    if (out === "RELOAD") {
      await new Promise(r => setTimeout(r, 1500));
      out = await win.webContents.executeJavaScript(`(async () => {
        const tick = ms => new Promise(r => setTimeout(r, ms));
        const btns = () => [...document.querySelectorAll("#main button")];
        const go = t => { const b = btns().find(b => b.textContent === t) || btns().find(b => b.textContent.startsWith(t)); if (!b) throw new Error("no button " + t + " on " + document.title + ": " + btns().map(b => b.textContent).join(" | ")); b.click(); };
        const key = k => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
        const ok = (c, m) => { if (!c) throw new Error(m); };
        const said = []; window.speechSynthesis.speak = u => said.push(u.text); window.speechSynthesis.cancel = () => {};
        const saved = () => JSON.parse(localStorage.getItem("westernways"));
        go("Sam"); document.querySelector("#main input").value = "pw1"; go("Sign in"); await tick(300);
        ok(/Continue Josiah's story/.test(btns().map(b => b.textContent).join("|")), "continue offered after closing the app");
        key("1");
        ok(learnedCount(st) > 30, "continued with everything learned so far");
        let guard = 0;
        const settled = () => st.future && st.married && st.children.length === st.kidsWanted && st.areas.family && st.areas.family.done && st.rodeoVisits && st.gatherings && st.year >= 1890;
        while (!settled() && guard++ < 3000) {
          if (shown.input) { const b = document.getElementById("answer"); b.value = st.page === "kidname" ? ["Abigail", "Ezra"][st.children.length] : "Lazy J"; b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); continue; }
          if (st.page === "lesson") { const a = AREAS.concat(EVENTS).find(x => x.id === st.area), L = a.lessons[st.queue[0]]; key(String(shown.choices.findIndex(x => x.label === fill(L[1], st)) + 1)); continue; }
          if (st.page === "future") { key("6"); continue; }
          if (st.page === "courtkind") { key("2"); continue; }
          if (st.page === "courtpick") { key("3"); continue; }
          if (st.page === "kidscount") { key("2"); continue; }
          if (st.page === "life") {
            const want = shown.choices.findIndex(x => /^Go courting|^Start a family|^Name your next child|^Keep raising|^Go to the Fourth of July rodeo|^Accept Annie and Joseph/.test(x.label));
            key(String((want >= 0 ? want : 0) + 1)); continue;
          }
          if (st.page === "season") { ok(shown.choices.length === 5, "a happening has three choices"); key(String(1 + (guard % 3))); continue; }
          if (st.page === "seasonresult") { key("1"); continue; }
          const learn = shown.choices.findIndex(x => !/^Practice |^Hear my journal|^Change my character|rodeo|gathering|^Back to my life/.test(x.label));
          key(String((learn >= 0 ? learn : 0) + 1));
        }
        ok(settled() && learnedCount(st) === TOTAL_LESSONS, "graduated with every activity learned, and lived on to " + st.year);
        ok(st.specials.indexOf("hardwinter") >= 0 && st.specials.indexOf("statehood") >= 0, "the Hard Winter and statehood");
        const pageBefore = st.page;
        key("Escape"); go("Continue"); ok(st.page === pageBefore, "continue comes back to the same page: " + st.page);
        if (st.page !== "life") key(String(shown.choices.findIndex(x => x.label === "Back to my life") + 1));
        ok(st.page === "life" && /^Live the next season/.test(shown.choices[0].label), "the story goes on: live the next season is key 1");
        key(String(shown.choices.findIndex(x => x.label === "Hear the story of my life so far") + 1)); ok(shown.text.indexOf("Martha Quinn") >= 0 && /There's always another season ahead/.test(shown.text), "the story of my life so far, with more to come");
        const g = saved().users.Sam.game;
        ok(g.finished && g.future && g.badges.indexOf("graduate") >= 0, "the finished story is saved: " + g.future);
        ok(g.married && g.spouseName === "Martha Quinn" && g.children.length === 2, "married to Martha with two children: " + g.spouseName + ", " + g.children.join(" and "));
        ok(g.rodeoVisits >= 1 && g.gatherings >= 1, "went to the rodeo and the gathering");
        ok(g.gender === "woman" && /a young woman/.test(journal(g)), "gender saved and in the journal");

        // Settings from a story page: volume, music and tune, restore, and back to the same page.
        await tick(4000);
        ok(musicSrc && musicName === "music1" && musicSrc.loop && Math.abs(musicGain.gain.value - 0.3) < 0.01, "the music plays and loops, at 30 percent");
        const title = shown.title; key("s"); ok(pageId === "settings", "S opens Settings");
        const mv = document.getElementById("s_musicVolume"); mv.value = "60"; mv.dispatchEvent(new Event("change"));
        const ov = document.getElementById("s_masterVolume"); ov.value = "50"; ov.dispatchEvent(new Event("change"));
        ok(Math.abs(musicGain.gain.value - 0.3) < 0.01 && saved().users.Sam.settings.musicVolume === 60, "music volume and overall volume work together, and are saved");
        const tn = document.getElementById("s_musicTune"); tn.value = "music2"; tn.dispatchEvent(new Event("change")); await tick(6000);
        ok(musicName === "music2" && saved().users.Sam.settings.musicTune === "music2", "a different tune: " + musicName);
        key("F4"); ok(!S.music && !musicSrc, "F4 turns the music off"); key("F4"); ok(S.music, "F4 turns it back on");
        go("Restore default settings"); ok(S.musicVolume === 30 && S.masterVolume === 100 && S.musicTune === "music1" && pageId === "settings", "restore default settings");
        go("Back"); ok(pageId === "game" && shown.title === title, "Back returns to the same story page");
        go("Journal"); ok(/Rank: /.test(document.querySelector(".reading").textContent), "journal page");
        go("About"); ok(document.querySelector(".reading").textContent.indexOf("Double S") > 0, "help page");
        key("Escape"); ok(document.title.startsWith("Western Ways"), "Escape goes back");
        return "OK: profile, password, name box, gender, age 16 to 26 by keys, three choices in every activity with retries, save, close and continue, graduation and the endless seasons to " + g.year + " as " + g.future + ", " + rankOf(g.points) + ", married to " + g.spouseName + " with " + g.children.join(" and ") + ", rodeo and gathering, journal and help, settings, music, tunes and restore; " + said.length + " messages spoken after the reload";
      })()`);
    }
  } catch (e) { out = "FAILED: " + e.message; }
  console.log(out);
  if (errors.length) console.log("Console problems: " + errors.slice(0, 5).join(" | "));
  app.exit(out.startsWith("OK") && !errors.length ? 0 : 1);
});
