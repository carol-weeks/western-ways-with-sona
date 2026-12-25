// SPDX-License-Identifier: AGPL-3.0-or-later
// Western Ways With Sona for Linux: GTK 3, run with GJS.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
// The story, game and sounds are shared with the phone, Windows and web app (in ../www).
imports.gi.versions.Gtk = "3.0";
imports.gi.versions.Gdk = "3.0";
imports.gi.versions.Atk = "1.0";
const { Gtk, Gdk, GLib, Gio, Atk } = imports.gi;
const System = imports.system;
let Gst = null;
try { imports.gi.versions.Gst = "1.0"; Gst = imports.gi.Gst; Gst.init(null); } catch (e) { Gst = null; }

const APP_ID = "org.sona.WesternWays";
const HERE = GLib.path_get_dirname(System.programPath || System.programInvocationName);
const WWW = GLib.getenv("WESTERN_WAYS_WWW") || GLib.build_filenamev([HERE, "..", "www"]);
const SILENT = !!GLib.getenv("WESTERN_WAYS_SILENT");   // tests: no speech, no sound
function readText(path) { const [, bytes] = GLib.file_get_contents(path); return new TextDecoder().decode(bytes); }
const FILES = ["sounds.js", "story.js", "seasons.js", "ranch.js"];
const NS = (0, eval)(FILES.map(f => readText(GLib.build_filenamev([WWW, f]))).join("\n;\n") +
  "\n;({ VERSION, APP_NAME, SK, HELP_TEXT, AREAS, EVENTS, TOTAL_LESSONS, makeRng, newState, fixState, view, journal, rankOf, learnedCount, fill })");
const NAME = NS.APP_NAME;

// ---- Settings and profiles ---------------------------------------------------------------
const CONFIG_DIR = GLib.build_filenamev([GLib.get_user_config_dir(), "western-ways-with-sona"]);
const PROFILES = GLib.build_filenamev([CONFIG_DIR, "profiles.json"]);
const DEFAULTS = { speech: true, speakMenus: null, rate: 175, masterVolume: 100, music: true, musicVolume: 30, musicTune: "music1", sounds: true, effectsVolume: 80, large: false, contrast: false };
function loadStore() { try { const st = JSON.parse(readText(PROFILES)); st.users = st.users || {}; return st; } catch (e) { return { last: null, users: {} }; } }
function saveStore(st) { try { GLib.mkdir_with_parents(CONFIG_DIR, 0o700); GLib.file_set_contents(PROFILES, JSON.stringify(st, null, 1)); GLib.chmod(PROFILES, 0o600); return true; } catch (e) { return false; } }
function hashPin(pin, salt) { return GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, salt + ":" + pin, -1); }
let readerCache = null;
function screenReaderRunning() {
  if (readerCache !== null) return readerCache;
  try { const [, out] = GLib.spawn_command_line_sync("pgrep -f -i -c /linda-|orca"); readerCache = parseInt(new TextDecoder().decode(out), 10) > 0; } catch (e) { readerCache = false; }
  return readerCache;
}
function fillSettings(s) {
  s = s || {};
  for (const k in DEFAULTS) if (!(k in s)) s[k] = DEFAULTS[k];
  for (const k of Object.keys(s)) if (!(k in DEFAULTS)) delete s[k];
  if (NS.SK.MUSIC_NAMES.indexOf(s.musicTune) < 0) s.musicTune = DEFAULTS.musicTune;
  // With a screen reader, it reads the buttons itself; the host still reads every screen.
  if (s.speakMenus === null) s.speakMenus = !screenReaderRunning();
  return s;
}

// ---- Speech and sound ---------------------------------------------------------------------
class Speaker {
  constructor() { this.pipe = null; this.proc = null; if (SILENT) return; try { this.proc = Gio.Subprocess.new(["python3", GLib.build_filenamev([HERE, "speak_helper.py"])], Gio.SubprocessFlags.STDIN_PIPE); this.pipe = this.proc.get_stdin_pipe(); } catch (e) { this.proc = null; } }
  send(line) { if (!this.pipe) return; try { this.pipe.write_all(new TextEncoder().encode(line + "\n"), null); } catch (e) { this.pipe = null; } }
  say(text, urgent, rate) { this.send("SAY " + Math.round(rate || 175) + " " + (urgent ? 1 : 0) + " 0 " + String(text).replace(/\s+/g, " ")); }
  stop() { this.send("STOP"); }
  close() { this.stop(); if (this.proc) this.proc.force_exit(); }
}
class Audio {
  constructor(settings) {
    this.settings = settings; this.playing = new Set(); this.music = null; this.musicName = ""; this.musicWait = 0; this.musicTries = 0; this.wantMusic = false;
    this.dir = GLib.build_filenamev([GLib.get_user_cache_dir(), "western-ways-with-sona", "sounds-" + NS.VERSION]);
    this.ok = Gst !== null && Gst.ElementFactory.find("playbin") !== null && !SILENT;
    if (this.ok) { try { this.maker = Gio.Subprocess.new(["gjs", GLib.build_filenamev([HERE, "makesounds.js"]), this.dir, WWW], Gio.SubprocessFlags.NONE); } catch (e) { this.maker = null; } }
  }
  path(name) { return GLib.build_filenamev([this.dir, name + ".wav"]); }
  play(name, vol) {
    if (!this.ok || !this.settings.sounds || this.playing.size > 20 || !GLib.file_test(this.path(name), GLib.FileTest.EXISTS)) return;
    const pb = Gst.ElementFactory.make("playbin", null); if (!pb) return;
    pb.set_property("uri", GLib.filename_to_uri(this.path(name), null)); pb.set_property("volume", Math.max(0, Math.min(1.5, (vol === undefined ? 1 : vol) * this.settings.effectsVolume / 100 * this.settings.masterVolume / 100)));
    const bus = pb.get_bus(); bus.add_signal_watch();
    bus.connect("message", (_b, msg) => { if (msg.type === Gst.MessageType.EOS || msg.type === Gst.MessageType.ERROR) { pb.set_state(Gst.State.NULL); bus.remove_signal_watch(); this.playing.delete(pb); } });
    this.playing.add(pb); pb.set_state(Gst.State.PLAYING);
  }
  // Background music: one tune at a time, looping without a gap, at the music volume times the overall volume.
  startMusic() { this.wantMusic = true; this.musicTries = 0; this.updateMusic(); }
  updateMusic() {
    if (!this.ok) return;
    const s = this.settings, name = s.musicTune;
    if (!this.wantMusic || !s.music) { this.stopMusic(); return; }
    const vol = Math.max(0, Math.min(1, s.musicVolume / 100 * s.masterVolume / 100));
    if (this.music && this.musicName === name) { this.music.set_property("volume", vol); return; }
    this.stopMusic();
    const path = this.path(name);
    if (!GLib.file_test(path, GLib.FileTest.EXISTS)) {
      // The tunes are still being made the first time; look again in a moment.
      if (this.musicTries++ < 90) this.musicWait = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 2000, () => { this.musicWait = 0; this.updateMusic(); return false; });
      return;
    }
    const pb = Gst.ElementFactory.make("playbin", null); if (!pb) return;
    const uri = GLib.filename_to_uri(path, null);
    pb.set_property("uri", uri); pb.set_property("volume", vol);
    pb.connect("about-to-finish", () => pb.set_property("uri", uri));
    const bus = pb.get_bus(); bus.add_signal_watch();
    bus.connect("message", (_b, msg) => {
      if (msg.type === Gst.MessageType.EOS) pb.seek_simple(Gst.Format.TIME, Gst.SeekFlags.FLUSH, 0);
      else if (msg.type === Gst.MessageType.ERROR && this.music === pb) this.stopMusic();
    });
    this.music = pb; this.musicName = name; this.musicBus = bus; pb.set_state(Gst.State.PLAYING);
  }
  stopMusic() {
    if (this.musicWait) { GLib.source_remove(this.musicWait); this.musicWait = 0; }
    if (this.music) { this.music.set_state(Gst.State.NULL); try { this.musicBus.remove_signal_watch(); } catch (e) { /* gone */ } }
    this.music = null; this.musicName = "";
  }
  stopAll() { this.wantMusic = false; this.stopMusic(); for (const pb of this.playing) pb.set_state(Gst.State.NULL); this.playing.clear(); if (this.maker) this.maker.force_exit(); }
}

// ---- The window --------------------------------------------------------------------------------
const TABS = [["story", "_Story"], ["journal", "_Journal"], ["account", "Sign _In"], ["settings", "Setti_ngs"], ["about", "_About"]];
class Win {
  constructor(app) {
    this.store = loadStore(); this.user = null; this.signedIn = false; this.timers = [];
    this.settings = fillSettings({}); this.guestGame = null;
    this.speaker = new Speaker(); this.audio = new Audio(this.settings);
    this.rng = NS.makeRng((Date.now() ^ 0x5eed) >>> 0);
    this.win = new Gtk.ApplicationWindow({ application: app, title: NAME, default_width: 960, default_height: 760 });
    this.css = new Gtk.CssProvider();
    Gtk.StyleContext.add_provider_for_screen(Gdk.Screen.get_default(), this.css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);
    const outer = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    this.stack = new Gtk.Stack({ vexpand: true });
    this.status = new Gtk.Label({ label: "", wrap: true, xalign: 0, margin: 8, selectable: true });
    this.status.get_style_context().add_class("status");
    outer.pack_start(this.stack, true, true, 0); outer.pack_start(this.status, false, false, 0);
    this.win.add(outer);
    this.win.connect("key-press-event", (_w, ev) => this.onKey(ev));
    this.win.connect("set-focus", (_w, widget) => this.onFocus(widget));
    this.win.connect("delete-event", () => { this.quit(); return false; });
    this.applyStyle();
    this.signInPage(true);
    this.win.show_all();
  }
  // ---- helpers
  // spoken: what the host says, when it differs from what is shown (the Spelling Bee word). It is spoken even if the voice is off.
  say(text, urgent, spoken) { if (!text) return; this.lastText = spoken || text; this.status.set_text(text); if (spoken) this.speaker.say(spoken, urgent, this.settings.rate); else if (this.settings.speech) this.speaker.say(text, urgent, this.settings.rate); }
  name(widget, name, desc) {
    const acc = widget.get_accessible();
    if (acc) { if (name) Atk.Object.prototype.set_name.call(acc, name); if (desc) Atk.Object.prototype.set_description.call(acc, desc); }
    if (desc) widget.set_tooltip_text(desc);
    return widget;
  }
  button(label, fn, desc, spoken) {
    const b = Gtk.Button.new_with_mnemonic(label);
    b.connect("clicked", () => { this.audio.play("click", 0.5); fn(); });
    this.name(b, spoken || label.replace(/_/g, ""), desc);
    const l = b.get_child(); if (l instanceof Gtk.Label) { l.set_line_wrap(true); l.set_xalign(0); }
    return b;
  }
  // A plain button whose label has no mnemonic (for text that may hold underscores).
  plain(label, fn, desc) { const b = new Gtk.Button({ label: label }); b.connect("clicked", () => { this.audio.play("click", 0.5); fn(); }); this.name(b, label, desc); const l = b.get_child(); if (l instanceof Gtk.Label) { l.set_line_wrap(true); l.set_xalign(0); } return b; }
  label(text, cls) { const l = new Gtk.Label({ label: text, wrap: true, xalign: 0, selectable: false }); if (cls) l.get_style_context().add_class(cls); return l; }
  reading(text, name) { const l = new Gtk.Label({ label: text, wrap: true, xalign: 0, selectable: true, can_focus: true }); l.get_style_context().add_class("reading"); if (name) this.name(l, name); return l; }
  entry(labelText, secret) {
    const box = new Gtk.Box({ spacing: 8 }), e = new Gtk.Entry({ visibility: !secret }), l = Gtk.Label.new_with_mnemonic(labelText);
    l.set_mnemonic_widget(e); this.name(e, labelText.replace(/_/g, "").replace(/:$/, ""));
    box.pack_start(l, false, false, 0); box.pack_start(e, true, true, 0); return [box, e];
  }
  navBar(current) {
    const bar = new Gtk.FlowBox({ selection_mode: Gtk.SelectionMode.NONE, max_children_per_line: 6, min_children_per_line: 2 });
    TABS.forEach(([id, label], i) => {
      const b = this.button(label + (id === current ? " (open)" : ""), () => this.openTab(id), "Control+" + (i + 1), label.replace(/_/g, "") + " tab" + (id === current ? ", open" : ""));
      if (id === current) b.get_style_context().add_class("current");
      bar.add(b);
    });
    return bar;
  }
  clearTimers() { for (const t of this.timers) GLib.source_remove(t); this.timers = []; }
  later(ms, fn) { const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => { this.timers = this.timers.filter(t => t !== id); fn(); return false; }); this.timers.push(id); }
  page(id, title, widgets, focus, back, tab) {
    this.clearTimers(); this.keyFn = null;
    const old = this.stack.get_child_by_name(id); if (old) this.stack.remove(old);
    const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 8, margin: 18 });
    if (tab !== null && this.signedIn) box.pack_start(this.navBar(tab || ""), false, false, 0);
    const h = this.label(title, "title"); box.pack_start(h, false, false, 0);
    for (const w of widgets) if (w) box.pack_start(w, false, false, 0);
    const scroll = new Gtk.ScrolledWindow({ hscrollbar_policy: Gtk.PolicyType.NEVER }); scroll.add(box);
    this.stack.add_named(scroll, id); scroll.show_all(); this.stack.set_visible_child_name(id);
    this.pageId = id; this.backFn = back || null; this.win.set_title(title + " - " + NAME);
    if (focus) { this.quiet = true; focus.grab_focus(); this.quiet = false; }
  }
  onFocus(widget) {
    if (!widget || this.quiet || !this.settings.speech || !this.settings.speakMenus) return;
    const acc = widget.get_accessible(); let text = acc ? Atk.Object.prototype.get_name.call(acc) || "" : "";
    if (widget instanceof Gtk.CheckButton) text += widget.get_active() ? ", on" : ", off";
    if (widget instanceof Gtk.Scale) text += ", " + Math.round(widget.get_value());
    if (widget instanceof Gtk.Label && widget.get_selectable()) text = widget.get_text().slice(0, 300);
    const desc = acc ? Atk.Object.prototype.get_description.call(acc) : ""; if (desc && !(widget instanceof Gtk.Label)) text += ". " + desc;
    if (text) { this.audio.play("click", 0.3); this.speaker.say(text, true, this.settings.rate); }
  }
  applyStyle() {
    const size = this.settings.large ? 24 : 17;
    const colors = this.settings.contrast
      ? "window, scrolledwindow, viewport, box, label, flowbox, flowboxchild { background: #000; color: #fff; } button { background: #000; color: #ff0; border: 3px solid #ff0; } button:focus { background: #ff0; color: #000; } button label { background: transparent; color: inherit; } .current { border-width: 6px; }"
      : "window, viewport { background: #f7efe2; color: #3a2412; } button { background: #ffffff; color: #3a2412; border: 2px solid #8a4b1f; border-radius: 12px; } button:focus { background: #f3d9b5; outline: 4px solid #1c71d8; } .current { background: #e8b86b; font-weight: bold; } .status { background: #efe1cc; } .reading { background: #ffffff; padding: 12px; } .title { color: #8a4b1f; }";
    this.css.load_from_data(`* { font-size: ${size}px; } .title { font-size: ${size + 10}px; font-weight: bold; } .big { font-size: ${size + 4}px; font-weight: bold; } button { padding: 8px; } ${colors}`);
  }
  persist() { return saveStore(this.store); }
  storyOf() { const u = this.user ? this.store.users[this.user] : null; if (!u) return this.guestGame; u.game = NS.fixState(u.game); return u.game; }
  setStory(s) { const u = this.user ? this.store.users[this.user] : null; if (u) { u.game = s; this.persist(); } else this.guestGame = s; }
  openTab(id) {
    if (!this.signedIn) return;
    ({ story: () => this.storyPage(), journal: () => this.journalPage(), account: () => this.accountPage(), settings: () => this.settingsPage(), about: () => this.helpPage(() => this.storyPage()) })[id]();
  }
  // ---- sign in
  signInPage(first) {
    this.signedIn = false; this.user = null; this.audio.wantMusic = false; this.audio.stopMusic();
    const names = Object.keys(this.store.users).sort((a, b) => (b === this.store.last) - (a === this.store.last) || a.localeCompare(b));
    const people = names.map(n => this.plain(n, () => this.signIn(n), (this.store.users[n].salt ? "Has a password. " : "") + (this.store.users[n].game && this.store.users[n].game.name ? "Character: " + this.store.users[n].game.name : "No character yet")));
    const fresh = this.button("_New profile", () => this.newProfilePage(), "Make a profile so your story is saved");
    this.page("signin", "Welcome to " + NAME, [this.label(names.length ? "Who is playing today? Choose your name. Your story and settings are saved for you." : "Make a profile to save your story, or play as a guest."),
      ...people, fresh, this.button("Play as a _guest", () => this.useProfile(null), "Nothing is saved"), this.button("_Help", () => this.helpPage(() => this.signInPage())), this.button("_Quit", () => this.quit())], people[0] || fresh, null, null);
    this.audio.play("hello");
    this.say((first ? "Welcome to " + NAME + "! " : "") + "Who is playing today? Choose your name, make a new profile, or play as a guest. Press F1 for help.", false);
  }
  signIn(name) {
    const u = this.store.users[name]; if (!u.salt) { this.useProfile(name); return; }
    const [box, e] = this.entry("_Password:", true);
    const ok = this.button("_Sign in", () => { if (hashPin(e.get_text(), u.salt) === u.hash) this.useProfile(name); else { this.audio.play("wrong"); this.say("That password is not right. Try again.", true); e.set_text(""); e.grab_focus(); } });
    e.connect("activate", () => ok.clicked());
    this.page("password", "Password for " + name, [box, ok, this.button("_Back", () => this.signInPage())], e, () => this.signInPage(), null);
    this.say("Type the password for " + name + ", then press Enter.", true);
  }
  newProfilePage(keepGuest, made) {
    const [nb, name] = this.entry("_Name:", false), [pb, pin] = this.entry("_Password (you can leave it empty):", true), [pb2, pin2] = this.entry("_Type the password again:", true);
    const back = () => (made ? this.storyPage() : this.signedIn ? this.accountPage() : this.signInPage());
    const make = this.button("_Make my profile", () => {
      const n = name.get_text().trim(); let err = "";
      if (!n) err = "Type your name first."; else if (n.length > 30) err = "Use a shorter name, 30 letters or fewer.";
      else if (Object.keys(this.store.users).some(k => k.toLowerCase() === n.toLowerCase())) err = "There is already a profile called " + n + ".";
      else if (pin.get_text() !== pin2.get_text()) err = "The two passwords are not the same.";
      if (err) { this.audio.play("wrong"); this.say(err, true); return; }
      const salt = pin.get_text() ? GLib.uuid_string_random() : "";
      this.store.users[n] = { salt: salt, hash: salt ? hashPin(pin.get_text(), salt) : "", settings: fillSettings({}), game: keepGuest && !this.user ? this.guestGame : null };
      if (!saveStore(this.store)) this.say("Your profile could not be saved to disk.", true);
      if (made) { this.audio.play("hello"); made(n); return; }
      this.useProfile(n, true);
    });
    name.connect("activate", () => pin.grab_focus());
    this.page("newprofile", "New profile", [nb, pb, pb2, make, this.button("_Back", back)], name, back, null);
    this.say("Make a new profile. Type your name. A password is only needed if you want one. Then press Make my profile.", true);
  }
  useProfile(name, fresh) {
    this.user = name; this.signedIn = true;
    if (name) { const u = this.store.users[name]; u.settings = fillSettings(u.settings); u.game = NS.fixState(u.game); this.settings = u.settings; this.store.last = name; saveStore(this.store); }
    else { this.settings = fillSettings({}); this.guestGame = null; }
    this.audio.settings = this.settings; this.applyStyle(); this.audio.startMusic();
    this.storyPage(name ? (fresh ? "Welcome, " + name + "!" : "Welcome back, " + name + "!") : "Hi, guest! Your story will not be saved. Choose Sign In to make a profile.");
  }
  // ---- story
  storyPage(greet) {
    const g = this.storyOf();
    if (!g || !g.name) { this.beginNew(greet); return; }
    const cont = this.plain("1. Continue " + g.name + "'s story", () => this.play(g), NS.rankOf(g.points) + ", " + NS.learnedCount(g) + " of " + NS.TOTAL_LESSONS + " activities learned");
    const fresh = this.plain("2. Start a new character", () => this.confirmNew());
    this.page("story", "Western Ways With Sona", [this.label(g.name + ", age " + g.age + ". Rank: " + NS.rankOf(g.points) + ". " + NS.learnedCount(g) + " of " + NS.TOTAL_LESSONS + " activities learned" + (g.future ? ", graduated." : ".")), cont, fresh, this.button("Hear the _journal", () => this.journalPage()), this.button("Se_ttings", () => this.settingsPage(), "Key S. Volume, music, voice and looks")], cont, null, "story");
    this.keyFn = k => { if (k === "1") { cont.clicked(); return true; } if (k === "2") { fresh.clicked(); return true; } if (k === "s" || k === "S") { this.settingsPage(); return true; } return false; };
    this.say((greet ? greet + " " : "") + "Story. Press 1 to continue " + g.name + "'s story, or 2 to start a new character.", true);
  }
  beginNew(greet) { const g = NS.newState((Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0); this.setStory(g); this.play(g, greet); }
  confirmNew() {
    const g = this.storyOf(), no = this.button("_No, keep " + g.name, () => this.storyPage());
    this.page("new", "Start a new character?", [this.label("This replaces " + g.name + "'s story with a new character. It cannot be undone."), no, this.button("_Yes, start a new character", () => this.beginNew())], no, () => this.storyPage(), "story");
    this.say("Start a new character? This replaces " + g.name + "'s story. Choose No or Yes.", true);
  }
  play(g, greet) { this.st = g; this.showScreen(NS.view(g), greet); }
  // Every choice changes the story, and the story is saved right away.
  act(fn) {
    let next;
    try { next = fn(); } catch (e) { logError(e); this.say("Something went wrong: " + e.message, true); return; }
    this.setStory(this.st); this.showScreen(next);
  }
  showScreen(scr, greet) {
    this.shown = scr;
    const kids = [this.reading(scr.text, "The story")];
    let focus = null;
    if (scr.input) {
      const [box, e] = this.entry(scr.input.label + ":", false);
      e.set_max_length(40);
      const send = () => { if (!e.get_text().trim()) { this.audio.play("wrong"); this.say("Type something first.", true); e.grab_focus(); return; } const v = e.get_text(); this.act(() => scr.input.go(v)); };
      e.connect("activate", send);
      kids.push(box, this.button("_Enter", send));
      focus = e;
    }
    const bs = scr.choices.map((c, i) => this.plain((i < 9 ? (i + 1) + ". " : (i === 9 ? "0. " : "")) + c.label, () => this.act(() => c.go())));
    kids.push(...bs);
    kids.push(this.button("_Hear it again", () => this.say(scr.text, true), "Key R"));
    kids.push(this.button("Se_ttings", () => this.settingsPage(() => this.play(this.st)), "Key S. Volume, music, voice and looks"));
    kids.push(this.button(this.user ? "_Save and leave" : "_Leave the story", () => { this.speaker.stop(); this.setStory(this.st); this.storyPage(this.user ? "Your story is saved." : ""); }, this.user ? "Your story saves after every choice" : "Guests' stories are not saved"));
    this.page("game", scr.title, kids, focus || bs[0], () => this.storyPage(), "story");
    this.keyFn = k => {
      const n = k === "0" ? 10 : parseInt(k, 10);
      if (n >= 1 && n <= Math.min(10, scr.choices.length)) { this.audio.play("click", 0.5); this.act(() => scr.choices[n - 1].go()); return true; }
      if (k === "r" || k === "R") { this.say(scr.text, true); return true; }
      if (k === "s" || k === "S") { this.settingsPage(() => this.play(this.st)); return true; }
      return false;
    };
    if (scr.sound) this.audio.play(scr.sound);
    (scr.sounds || []).forEach(([ms, n]) => { if (ms) this.later(ms, () => this.audio.play(n)); else this.audio.play(n); });
    if (/You earned the badge/.test(scr.text) && !(scr.sounds || []).some(x => x[1] === "badge")) this.later(900, () => this.audio.play("badge"));
    this.say((greet ? greet + " " : "") + scr.text, true);
  }
  journalPage() {
    const g = this.storyOf(), text = g && g.name ? NS.journal(g) : "No character yet. Start the story to make one.";
    const body = this.reading(text, "Journal");
    this.page("journal", "Journal", [body, this.button("_Back to the story", () => this.storyPage())], body, () => this.storyPage(), "journal");
    this.say("Journal. " + (g && g.name ? g.name + ", " + NS.rankOf(g.points) + ", " + NS.learnedCount(g) + " of " + NS.TOTAL_LESSONS + " activities learned. " : "") + "The journal has focus.", true);
  }
  // ---- account, settings, help
  accountPage() {
    const items = [];
    let text;
    if (this.user) {
      const g = this.storyOf();
      text = "You are signed in as " + this.user + ". Your story saves by itself after every choice." + (g && g.name ? " Your character is " + g.name + "." : "");
      items.push(this.label(text), this.button("_Save my story now", () => { const okSaved = saveStore(this.store); this.audio.play(okSaved ? "badge" : "wrong"); this.say(okSaved ? "Saved! Your story is safe." : "Could not save. Is the disk full?", true); }),
        this.button("_Change my password", () => this.passwordPage()), this.button("S_witch profile", () => this.signInPage()), this.button("Make a _new profile", () => this.newProfilePage()));
    } else {
      text = "You are a guest, so your story is not saved yet. Make a profile to keep it.";
      items.push(this.label(text), this.button("_Make a profile and keep my story", () => this.newProfilePage(true)), this.button("Sign _in as someone else", () => this.signInPage()));
    }
    items.push(this.label("Your story is kept on this computer, in your own folder: " + PROFILES + ". Nothing is sent anywhere."));
    this.page("account", "Sign In", items, items[1], () => this.storyPage(), "account");
    this.say("Sign In. " + text, true);
  }
  passwordPage() {
    const u = this.store.users[this.user];
    const [ob, old] = this.entry("_Old password:", true), [pb, pin] = this.entry("_New password (empty for none):", true), [pb2, pin2] = this.entry("_Type the new password again:", true);
    const ok = this.button("_Change password", () => {
      if (u.salt && hashPin(old.get_text(), u.salt) !== u.hash) { this.audio.play("wrong"); this.say("The old password is not right.", true); return; }
      if (pin.get_text() !== pin2.get_text()) { this.audio.play("wrong"); this.say("The two new passwords are not the same.", true); return; }
      u.salt = pin.get_text() ? GLib.uuid_string_random() : ""; u.hash = u.salt ? hashPin(pin.get_text(), u.salt) : "";
      saveStore(this.store); this.accountPage(); this.say(u.salt ? "Your new password is saved." : "Your password is removed.", true);
    });
    this.page("password2", "Change my password", (u.salt ? [ob] : []).concat([pb, pb2, ok, this.button("_Back", () => this.accountPage())]), u.salt ? old : pin, () => this.accountPage(), "account");
    this.say("Change your password. " + (u.salt ? "Type your old password first." : "Type a new password, twice."), true);
  }
  settingsPage(back, focusKey) {
    const st = this.settings, again = () => this.settingsPage(back, "restore");
    back = back || (() => this.storyPage());
    const music = () => this.audio.updateMusic();
    const focusOn = {};
    const check = (label, key, after) => { const c = Gtk.CheckButton.new_with_mnemonic(label); c.set_active(!!st[key]); this.name(c, label.replace(/_/g, "")); c.connect("toggled", () => { st[key] = c.get_active(); this.persist(); if (after) after(); this.audio.play("click"); }); focusOn[key] = c; return c; };
    const scale = (label, key, lo, hi, step, after) => { const box = new Gtk.Box({ spacing: 8 }), sc = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, lo, hi, step); sc.set_value(st[key]); sc.set_hexpand(true);
      const l = Gtk.Label.new_with_mnemonic(label); l.set_mnemonic_widget(sc); this.name(sc, label.replace(/_/g, "").replace(/:$/, ""));
      sc.connect("value-changed", () => { st[key] = Math.round(sc.get_value()); this.persist(); if (after) after(); }); box.pack_start(l, false, false, 0); box.pack_start(sc, true, true, 0); focusOn[key] = sc; return box; };
    // Music tune: three radio buttons, one for each tune.
    const tuneBox = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 4 });
    tuneBox.pack_start(this.label("Music tune:"), false, false, 0);
    let group = null;
    NS.SK.MUSIC.forEach(([id, title]) => {
      const r = new Gtk.RadioButton({ label: title, group: group });
      group = group || r; this.name(r, "Music tune: " + title); r.set_active(st.musicTune === id);
      r.connect("toggled", () => { if (!r.get_active()) return; st.musicTune = id; this.persist(); if (!st.music) { st.music = true; if (focusOn.music) focusOn.music.set_active(true); } music(); });
      tuneBox.pack_start(r, false, false, 0);
    });
    const restore = this.button("_Restore default settings", () => {
      for (const k of Object.keys(st)) delete st[k];
      fillSettings(st); this.persist(); this.applyStyle(); music(); again();
      this.say("Settings are back to the defaults.", true);
    }, "Voice, volume, music, sound effects and looks go back to how they started");
    focusOn.restore = restore;
    const first = this.label("Settings change right away and are kept for next time.");
    const items = [first,
      check("Story _voice (reads every screen)", "speech"), check("Read _buttons aloud as I move", "speakMenus"), scale("Voice _speed:", "rate", 90, 320, 5),
      scale("O_verall volume:", "masterVolume", 0, 100, 5, music),
      check("_Music", "music", music), scale("Music vol_ume:", "musicVolume", 0, 100, 5, music), tuneBox,
      check("Sound e_ffects", "sounds"), scale("Effects vo_lume:", "effectsVolume", 0, 100, 5),
      check("_Large text", "large", () => this.applyStyle()), check("High c_ontrast", "contrast", () => this.applyStyle()),
      restore,
      this.label(this.user ? "Settings are saved for " + this.user + "." : "You are a guest: settings are not saved."), this.button("He_lp", () => this.helpPage(() => this.settingsPage(back))), this.button("_Back", back)];
    this.page("settings", "Settings", items, focusOn[focusKey] || focusOn.speech, back, "settings");
    if (!focusKey) this.say("Settings. Voice, volume, music, sound effects and looks. Press Escape to go back.", true);
  }
  helpPage(back) {
    const text = NS.HELP_TEXT + "\n\nSound effects:\n" + Object.keys(NS.SK.SOUND_GUIDE).map(k => NS.SK.SOUND_GUIDE[k]).join(".\n") + ".";
    const l = this.reading(text, "Help"), b = this.button("_Back", back);
    this.page("help", "About and Help", [l, b], l, back, this.signedIn ? "about" : null);
    this.say("About and Help. The help text has focus. Press Escape to go back.", true);
  }
  onKey(ev) {
    const name = Gdk.keyval_name(ev.get_keyval()[1]) || "", st = this.settings, mods = ev.get_state()[1], ctrl = mods & Gdk.ModifierType.CONTROL_MASK;
    if (name === "F1") { if (this.pageId !== "help") this.helpPage(this.signedIn ? () => this.storyPage() : () => this.signInPage()); return true; }
    if (name === "F2") { st.speech = !st.speech; this.persist(); if (!st.speech) this.speaker.stop(); this.speaker.say(st.speech ? "Voice on." : "Voice off.", true, st.rate); return true; }
    if (name === "F3") { st.sounds = !st.sounds; this.persist(); this.say(st.sounds ? "Sound effects on." : "Sound effects off.", true); return true; }
    if (name === "F4") { st.music = !st.music; this.persist(); this.audio.updateMusic(); this.say(st.music ? "Music on." : "Music off.", true); return true; }
    if (name === "F5") { if (this.lastText) this.say(this.lastText, true); return true; }
    if (ctrl && /^[1-5]$/.test(name) && this.signedIn) { this.openTab(TABS[parseInt(name, 10) - 1][0]); return true; }
    if (name === "Escape") { this.speaker.stop(); if (this.backFn) this.backFn(); return true; }
    const focus = this.win.get_focus(), typing = focus instanceof Gtk.Entry || focus instanceof Gtk.TextView;
    if (this.keyFn && !typing && !(mods & (Gdk.ModifierType.CONTROL_MASK | Gdk.ModifierType.MOD1_MASK))) {
      if (this.keyFn(name.replace(/^KP_/, ""))) return true;
    }
    return false;
  }
  quit() { this.clearTimers(); this.audio.stopAll(); this.speaker.close(); this.persist(); this.win.destroy(); }
}
function logError(e) { try { printerr("Western Ways With Sona: " + e.message + "\n" + e.stack); } catch (x) { /* nothing */ } }
// A check for tests: play the whole story with the number keys on a hidden screen, then quit.
function selfTest(w) {
  const check = (c, m) => { if (!c) throw new Error("self test: " + m); };
  w.store.users.Sam = { salt: "s1", hash: hashPin("pw", "s1"), settings: fillSettings({}), game: null };
  w.useProfile("Sam");
  for (const t of TABS) w.openTab(t[0]);
  w.openTab("story");
  check(w.pageId === "game" && w.shown.input, "a new character starts with the name box");
  let e = w.win.get_focus(); check(e instanceof Gtk.Entry, "the name box has focus"); e.set_text("Clara Mae"); e.activate();
  check(/young man or a young woman/.test(w.shown.text) && w.keyFn("3"), "gender by number key"); check(w.st.gender === "", "I'd rather not say chosen");
  check(w.keyFn("5"), "age by number key"); check(w.st.age === 20, "age 20 chosen");
  check(w.keyFn("1"), "home by number key");
  let guard = 0, screens = 0, wrongs = 0, resumed = false, edited = false;
  const settled = () => w.st.future && w.st.married && w.st.children.length === w.st.kidsWanted && w.st.areas.family && w.st.areas.family.done && w.st.rodeoVisits && w.st.gatherings && w.st.year >= 1890;
  while (!settled() && guard++ < 3000) {
    screens++;
    const st = w.st, sc = w.shown;
    check(w.pageId === "game", "a story page is open");
    if (sc.input) { e = w.win.get_focus(); check(e instanceof Gtk.Entry, "the box has focus"); e.set_text(st.page === "kidname" ? ["Abigail", "Tom", "Ezra"][st.children.length] : "Rocking R"); e.activate(); continue; }
    if (st.page === "courtkind") { check(w.keyFn("1"), "court a man"); continue; }
    if (st.page === "courtpick") { check(w.keyFn("2"), "court Jonah"); continue; }
    if (st.page === "kidscount") { check(w.keyFn("3"), "three children"); continue; }
    if (st.page === "life") {
      const want = sc.choices.findIndex(x => /^Go courting|^Start a family|^Name your next child|^Keep raising|^Go to the Fourth of July rodeo|^Accept Annie and Joseph/.test(x.label));
      check(/^Live the next season/.test(sc.choices[0].label), "live the next season is key 1");
      check(w.keyFn(String((want >= 0 ? want : 0) + 1)), "life page key"); continue;
    }
    if (st.page === "season") { check(sc.choices.length === 5, "three choices in every happening"); check(w.keyFn(String(1 + (guard % 3))), "happening by number key"); continue; }
    if (st.page === "seasonresult") { check(w.keyFn("1"), "next season"); continue; }
    if (st.page === "lesson") {
      const a = NS.AREAS.concat(NS.EVENTS).find(x => x.id === st.area), L = a.lessons[st.queue[0]];
      const right = sc.choices.findIndex(x => x.label === NS.fill(L[1], st));
      check(right >= 0 && right < 3 && sc.choices.length === 5, "three choices in every activity");
      const pickIdx = guard % 7 === 0 ? (right + 1) % 3 : right;
      if (pickIdx !== right) wrongs++;
      check(w.keyFn(String(pickIdx + 1)), "number key answers");
      continue;
    }
    if (st.page === "board" && !edited && NS.learnedCount(st) > 10) {
      // Change the character's gender and age from the ranch page.
      edited = true;
      const ei = sc.choices.findIndex(x => /^Change my character/.test(x.label));
      check(ei >= 0 && ei < 10 && w.keyFn(ei === 9 ? "0" : String(ei + 1)), "change my character by number key");
      check(w.keyFn("2") && w.keyFn("2"), "change the gender to a young woman"); check(w.st.gender === "woman", "gender changed");
      check(w.keyFn("3") && w.keyFn("7"), "change the age to 22"); check(w.st.age === 22, "age changed");
      check(w.keyFn("4"), "done");
      continue;
    }
    if (st.page === "board" && !resumed && NS.learnedCount(st) > 20) {
      // Save and leave, then continue from the Story tab.
      resumed = true;
      const before = NS.learnedCount(st);
      w.storyPage();
      check(w.pageId === "story", "story page"); check(w.keyFn("1"), "continue");
      check(NS.learnedCount(w.st) === before, "the story continued where it was");
      continue;
    }
    if (st.page === "future") { check(w.keyFn("1"), "own a ranch"); continue; }
    const learn = sc.choices.findIndex(x => !/^Practice |^Hear my journal|^Change my character|rodeo|gathering|^Back to my life/.test(x.label));
    check(w.keyFn(String((learn >= 0 ? learn : 0) + 1)), "number key on " + sc.title);
  }
  check(settled(), "the story went on to " + w.st.year);
  check(w.st.specials.indexOf("hardwinter") >= 0 && w.st.specials.indexOf("statehood") >= 0, "the Hard Winter and statehood");
  check(NS.learnedCount(w.st) === NS.TOTAL_LESSONS && w.st.future === "ranch" && w.st.ranchName === "Rocking R", "everything learned, and a ranch of your own");
  check(w.st.married && w.st.spouseName === "Jonah Reyes" && w.st.children.length === 3, "married to Jonah with three children");
  check(w.st.rodeoVisits >= 1 && w.st.gatherings >= 1 && w.st.badges.indexOf("parentsmany") >= 0, "rodeo, gathering and the Full House badge");
  check(JSON.parse(readText(PROFILES)).users.Sam.game.year >= 1890, "the story so far is saved to disk");
  // Settings from a story page, and back to the same page.
  w.openTab("story"); check(w.keyFn("1") && w.pageId === "game", "back in the story");
  const before = w.shown.title; check(w.keyFn("s") && w.pageId === "settings", "S opens Settings from a story page");
  const was = Object.assign({}, w.settings);
  w.settings.musicVolume = 55; w.settings.masterVolume = 70; w.settings.musicTune = "music3"; w.settings.music = false; w.audio.updateMusic();
  check(JSON.parse(readText(PROFILES)).users.Sam.settings.musicTune !== undefined, "music settings are saved");
  w.settingsPage(w.backFn, "restore"); w.win.get_focus().clicked();
  check(w.settings.musicVolume === 30 && w.settings.masterVolume === 100 && w.settings.music === true && w.settings.musicTune === "music1", "restore default settings");
  check(w.pageId === "settings", "still on Settings after restoring"); w.backFn(); check(w.pageId === "game" && w.shown.title === before, "Back returns to the same story page");
  void was;
  w.journalPage(); w.accountPage(); w.settingsPage(); w.helpPage(() => {}); w.signInPage(); w.newProfilePage();
  print("SELFTEST OK settings and restore, the endless story to " + w.st.year + " with number keys, the name box, gender and age changed on the way, married to " + w.st.spouseName + " with " + w.st.children.join(", ") + ", rodeo and gathering, " + screens + " screens, " + wrongs + " wrong answers retried, save and continue, " + w.st.points + " points, " + NS.rankOf(w.st.points));
  w.quit();
}
const app = new Gtk.Application({ application_id: APP_ID, flags: Gio.ApplicationFlags.FLAGS_NONE });
let main = null;
app.connect("activate", () => {
  if (main) { main.win.present(); return; }
  main = new Win(app);
  if (GLib.getenv("WESTERN_WAYS_SELFTEST")) GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => { try { selfTest(main); } catch (e) { print("SELFTEST FAILED " + e.message + "\n" + e.stack); main.quit(); } return false; });
});
app.run([System.programInvocationName].concat(ARGV));
