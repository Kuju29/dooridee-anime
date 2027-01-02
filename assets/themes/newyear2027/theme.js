(() => {
  "use strict";
  const T = window.AW_THEME, root = document.documentElement, main = document.getElementById("main"), bar = document.querySelector("header.bar");
  if (!T || !main || !bar) return;
  const now = () => (T.now ? T.now() : Date.now());
  const ict = (d) => Date.parse(d + "T00:00:00+07:00");
  const NEW = ict("2027-01-01"), LOW = ict("2027-01-05"), END = T.until * 1000;
  const phaseAt = (t) => (t < NEW ? "eve" : t < LOW ? "dawn" : t < END ? "late" : "");
  if (!phaseAt(now())) { const h = document.getElementById("themeHold"); if (h) h.remove(); return; }

  const url = (f) => T.dir + f + "?v=" + T.v;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = () => innerWidth < 720;
  const base = new URL(document.baseURI).pathname.replace(/[^/]*$/, "");
  const el = (tag, cls, html) => { const x = document.createElement(tag); if (cls) x.className = cls; if (html) x.innerHTML = html; return x; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const link = (href) => { const l = el("link"); l.rel = "stylesheet"; l.href = href; document.head.append(l); return l; };
  const css = link(url("theme.css"));
  link("https://fonts.googleapis.com/css2?family=Bai+Jamjuree:wght@600;700&family=Trirong:wght@600;800&display=swap");

  const HORNS = '<path class="ny-horn" d="M8.6 6.9C5.2 6.4 3 4.6 3.3 2.5 3.5.9 5.5.3 6.3 1.6c.6 1-.3 1.9-1 1.6"/><path class="ny-horn" d="M15.4 6.9c3.4-.5 5.6-2.3 5.3-4.4-.2-1.6-2.2-2.2-3-.9-.6 1 .3 1.9 1 1.6"/>';
  const HINT = { eve: "แตะเพื่อนๆ แตะทีวี หรือลากบนฟ้าวาดไฟเย็น", dawn: "แตะเกาะให้แพะกระโดดขึ้นไป หรือแตะกล่องของขวัญ", late: "ลูบหัวแพะ แตะของขวัญ หรือแตะฟ้าปล่อยบอลลูน" };
  const TINT = { eve: "#090D1D", dawn: "#17101E", late: "#17101E" };
  const kindOf = (p) => (p === "eve" ? "eve" : "dawn");

  let phase = "", scene = null, stage = null, ant = null, bulbs = null, meta = null, metaWas = "", kind = "", P3 = null, building = 0, narrow = false, tick = 0, lastView = 0;

  function pageOf() {
    let rel = location.pathname; if (rel.startsWith(base)) rel = rel.slice(base.length);
    const cat = main.querySelector(":scope > .wrap > .tb"), wait = main.querySelector(":scope > .sk-page");
    if (main.querySelector(":scope > .sch-tools") || (wait && /^schedule/.test(rel))) return "sched";
    if ((cat || (wait && !rel)) && !/[?&](?:view=(?:fav|recent)|tag=)/.test(location.search)) return "home";
    return "other";
  }

  function days() {
    if (!phase) return;
    for (const a of main.querySelectorAll(".daynav a[href]")) {
      const m = a.getAttribute("href").match(/(2026-12-31|2027-01-01)/), s = a.querySelector("small");
      if (!m || !s || a.classList.contains("ny-day")) continue;
      a.classList.add("ny-day", m[1] === "2027-01-01" ? "ny-first" : "ny-last");
      s.textContent += m[1] === "2027-01-01" ? " · ปีใหม่" : " · คืนข้ามปี";
    }
  }

  function rest() {
    if (!scene || pageOf() !== "home" || main.querySelector(":scope > .sk-page")) return;
    for (const i of scene.querySelectorAll("img[data-src]")) { i.src = i.dataset.src; i.removeAttribute("data-src"); }
    const q = scene.querySelector(".ny-quay"); if (q && !q.style.backgroundImage) q.style.backgroundImage = 'url("' + url("quay.webp") + '")';
  }
  const unhold = () => { const h = document.getElementById("themeHold"); if (h) h.remove(); };
  function sync() {
    if (!phase) return;
    rest();
    const was = scene.offsetHeight, p = pageOf();
    root.dataset.nyPage = p;
    scene.hidden = p !== "home";
    const d = scene.offsetHeight - was;
    if (d && performance.now() - lastView < 400) scrollBy(0, d);
    days(); fit();
    if (p === "home") soon();
  }

  const box = () => { const a = scene.getBoundingClientRect(), b = stage.getBoundingClientRect(); return { w: scene.clientWidth, h: scene.clientHeight, x: b.left - a.left, y: b.top - a.top, u: b.width / 2200, l: edge() }; };
  const edge = () => { const e = scene.querySelector(".ny-ledge"); return e ? { x: e.offsetLeft, y: e.offsetTop, h: e.offsetHeight, w: e.offsetWidth } : null; };
  let B = null;
  function fit() {
    if (!scene || scene.hidden) return;
    B = box();
    fxSize();
    if (P3) { P3.size(B); alive(); }
  }

  const watching = () => !!(scene && !scene.hidden && !document.hidden && root.dataset.nyPage === "home" && B && scrollY < B.h - 60);
  function alive() { if (P3) P3.live(watching()); }

  function soon() {
    if (building || P3 || !scene || scene.hidden || root.dataset.nyPage !== "home") return;
    if (main.querySelector(":scope > .sk-page") || document.hidden) return;
    building = 1;
    (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => load3().catch((e) => { console.warn("theme 3D:", e); flat(); }), { timeout: 2500 });
  }
  function script(src) { return new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("not loaded: " + src)); document.head.append(s); }); }
  const can3 = () => { try { const c = el("canvas"); return !!(c.getContext("webgl2")); } catch (e) { return false; } };
  async function load3() {
    const mine = scene;
    if (calm || (navigator.connection && navigator.connection.saveData) || !can3()) { flat(); return; }
    if (!window.NYScene) await script(url("scene.js"));
    if (kind === "eve") { await Promise.race([fonts(), new Promise((r) => setTimeout(r, 2500))]); draw(); }
    const cv = mine.querySelector(".ny-gl");
    B = box();
    const p = await window.NYScene.create({ kind, canvas: cv, box: B, url, screen: TV.c, hooks: HOOKS, late: phase === "late" });
    if (mine !== scene) { p.dispose(); return; }
    cv.addEventListener("webglcontextlost", (e) => { if (P3 !== p) return; e.preventDefault(); P3 = null; cv.classList.remove("on"); scene.classList.remove("live"); flat(); });
    P3 = p; fit(); scene.classList.add("live"); setTimeout(used, 14000);
  }
  function flat() {
    if (!scene || scene.querySelector(".ny-flat")) return;
    if (kind !== "eve") scene.insertAdjacentHTML("beforeend", '<div class="ny-nums">' + [1, 2, 3, 4].map((i) => '<img src="' + url("num" + i + ".webp") + '" alt="">').join("") + "</div>");
    const f = el("div", "ny-flat", '<img src="' + url(kind === "eve" ? "tv.webp" : "goat.webp") + '" alt="">');
    if (kind === "eve") f.append(TV.c);
    (kind === "eve" ? stage : scene).append(f); scene.classList.add("flat"); if (kind === "eve") draw();
  }

  const fonts = () => Promise.all([document.fonts.load('700 90px "Bai Jamjuree"', "0123456789"), document.fonts.load('600 40px "Anuphan"', "อีกปี")]).catch(() => {});
  const TV = { c: el("canvas", "ny-screen"), ch: 0, img: null, show: null, noise: 0, back: 0, num: 0, bag: [], off: false, shut: 0, play: 0, reel: null, drill: 0 };
  TV.c.width = 640; TV.c.height = 532;
  const pad = (n) => String(n).padStart(2, "0");
  function draw() {
    const c = TV.c, g = c.getContext("2d"), w = c.width, h = c.height;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    g.save(); g.beginPath(); g.moveTo(66, 10);
    g.quadraticCurveTo(w / 2, -4, w - 66, 10); g.quadraticCurveTo(w - 12, 14, w - 8, 66); g.quadraticCurveTo(w + 4, h / 2, w - 8, h - 66); g.quadraticCurveTo(w - 12, h - 14, w - 66, h - 10);
    g.quadraticCurveTo(w / 2, h + 4, 66, h - 10); g.quadraticCurveTo(12, h - 14, 8, h - 66); g.quadraticCurveTo(-4, h / 2, 8, 66); g.quadraticCurveTo(12, 14, 66, 10); g.closePath(); g.clip();
    const r = g.createRadialGradient(w / 2, h * 0.45, 40, w / 2, h * 0.5, w * 0.62);
    r.addColorStop(0, "#2b407f"); r.addColorStop(1, "#0a1130"); g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    if (TV.off) {
      g.fillStyle = "#070A14"; g.fillRect(0, 0, w, h);
      if (TV.shut > 0) { const a = TV.shut; g.fillStyle = "rgba(230,240,255," + a + ")"; g.fillRect(w * 0.5 * (1 - a), h / 2 - 3 - 90 * a * a * a, w * a, 6 + 180 * a * a * a); }
    } else if (TV.noise) {
      const n = g.createImageData(160, 133), d = n.data;
      for (let i = 0; i < d.length; i += 4) { const v = 40 + Math.random() * 190; d[i] = d[i + 1] = v; d[i + 2] = v + 16; d[i + 3] = 255; }
      const t = el("canvas"); t.width = 160; t.height = 133; t.getContext("2d").putImageData(n, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, w, h); g.imageSmoothingEnabled = true;
    } else if (TV.img) {
      const r = TV.reel, t = performance.now();
      const pic1 = (im, from, a) => { const z = 1.03 + Math.min(1, (t - from) / 6500) * 0.1, k = Math.max(w / im.width, h / im.height) * z, iw = im.width * k, ih = im.height * k; g.globalAlpha = a; g.drawImage(im, (w - iw) / 2, (h - ih) * 0.42, iw, ih); g.globalAlpha = 1; };
      if (r && r.next && t >= r.swap) { const q = Math.min(1, (t - r.swap) / 1100); pic1(TV.img, r.from, 1); pic1(r.next, r.swap, q * q * (3 - 2 * q)); if (q >= 1) { TV.img = r.next; r.from = r.swap; r.next = null; r.more(); } }
      else pic1(TV.img, r ? r.from : t, 1);
      g.font = '700 46px "Bai Jamjuree", sans-serif'; g.textAlign = "right"; g.lineWidth = 7; g.strokeStyle = "rgba(0,0,0,.55)"; g.fillStyle = "#9CF5A5";
      g.strokeText("CH " + pad(TV.num), w - 44, 78); g.fillText("CH " + pad(TV.num), w - 44, 78);
    } else if (TV.drill) {
      const go = TV.drill < 0; g.fillStyle = "#C9D6FF"; g.font = '600 50px "Anuphan", sans-serif'; g.fillText(go ? "คืนวันที่ 31 เจอกัน" : "ซ้อมนับถอยหลัง", w / 2, go ? 430 : 122);
      g.fillStyle = go ? "#9CF5A5" : "#FFE3A1"; g.font = go ? '600 132px "Anuphan", sans-serif' : '700 300px "Bai Jamjuree", sans-serif'; g.fillText(go ? "ซ้อมผ่าน!" : String(TV.drill), w / 2, go ? 300 : 400);
    } else if (TV.bang) {
      g.fillStyle = "#C9D6FF"; g.font = '600 58px "Anuphan", sans-serif'; g.fillText("สวัสดีปีใหม่", w / 2, 186);
      g.fillStyle = "#FFE3A1"; g.font = '700 212px "Bai Jamjuree", sans-serif'; g.fillText("2027", w / 2, 386);
    } else {
      const s = Math.max(0, Math.ceil((NEW - now()) / 1000)), dd = Math.floor(s / 86400), hh = Math.floor(s / 3600) % 24, mm = Math.floor(s / 60) % 60, ss = s % 60;
      g.fillStyle = "#C9D6FF"; g.font = '600 47px "Anuphan", sans-serif'; g.fillText(s <= 10 ? "นับถอยหลัง" : "อีกนิดเดียวก็ปี 2027", w / 2, 122);
      g.fillStyle = "#FFE3A1";
      if (s <= 10) { g.font = '700 300px "Bai Jamjuree", sans-serif'; g.fillText(String(s), w / 2, 400); }
      else if (!dd) { g.font = '700 142px "Bai Jamjuree", sans-serif'; g.fillText(pad(hh) + ":" + pad(mm) + ":" + pad(ss), w / 2, 330); }
      else {
        g.font = '700 236px "Bai Jamjuree", sans-serif'; const a = g.measureText(String(dd)).width;
        g.font = '600 74px "Anuphan", sans-serif'; const b = g.measureText("วัน").width, x = (w - a - b - 26) / 2;
        g.textAlign = "left"; g.fillText("วัน", x + a + 26, 344); g.font = '700 236px "Bai Jamjuree", sans-serif'; g.fillText(String(dd), x, 344);
        g.textAlign = "center"; g.font = '600 72px "Bai Jamjuree", sans-serif'; g.fillText(pad(hh) + ":" + pad(mm) + ":" + pad(ss), w / 2, 446);
      }
    }
    g.fillStyle = "rgba(0,0,10,.13)"; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
    const e = g.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, w * 0.66); e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(1, "rgba(0,0,12,.62)"); g.fillStyle = e; g.fillRect(0, 0, w, h);
    const hi = g.createLinearGradient(0, 0, w * 0.5, h * 0.5); hi.addColorStop(0, "rgba(255,255,255,.17)"); hi.addColorStop(0.55, "rgba(255,255,255,0)"); g.fillStyle = hi; g.fillRect(0, 0, w, h);
    g.restore();
    if (P3 && P3.tv) P3.tv.screen();
  }

  function pool() {
    const D = [window.AW_FULL_DATA, window.ANIME_DATA].find((d) => d && d.shows && d.shows.some((s) => s.trailer || s.banner));
    if (!D) return [];
    const ok = D.shows.filter((s) => s.slug && !s.na && (s.trailer || (s.vids && s.vids.trailer) || /^https:\/\/s4\.anilist\.co\//.test(s.banner || "")) && !(s.genres || []).some((x) => x === "Ecchi" || x === "Hentai") && (s.prov || []).some((p) => p.r === "TH"));
    const best = ok.filter((s) => (s.score || 0) >= 70 && (s.pop || 0) > 20000);
    return best.length >= 12 ? best : ok;
  }
  function pick() {
    if (!TV.bag.length) { TV.bag = pool().map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).slice(0, 60).map((x) => x[1]); }
    return TV.bag.pop();
  }
  const pic = (u) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = "anonymous"; i.referrerPolicy = "no-referrer"; i.onload = () => ok(i); i.onerror = no; i.src = u; });
  function clock() { TV.off = false; TV.ch++; quiet(); TV.img = null; cap(null); draw(); }
  function drill() {
    if (TV.bang || TV.drill || !P3 || !P3.tv || NEW - now() < 20000) return;
    clock(); const turn = TV.ch, mine = P3; TV.drill = 5;
    const beat = () => {
      if (turn !== TV.ch || P3 !== mine) return; draw();
      if (TV.drill > 0) { P3.crew("count", TV.drill); P3.tv.jump(0.1); setTimeout(() => { if (turn === TV.ch) { TV.drill = TV.drill - 1 || -1; beat(); } }, 1000); return; }
      P3.crew("drill"); P3.tv.jump(0.6); P3.rockets.forEach((k, i) => setTimeout(() => { if (P3 === mine) k.light(); }, i * 220));
      for (let i = 0; i < 6; i++) setTimeout(() => { if (P3 === mine) burst(B.w * (0.1 + Math.random() * 0.8), 90 + Math.random() * B.h * 0.3, i, 0.8 + Math.random() * 0.3); }, 500 + i * 420);
      setTimeout(() => { if (turn === TV.ch) clock(); }, 4600);
    };
    beat();
  }
  function quiet() { TV.drill = 0; clearTimeout(TV.back); clearInterval(TV.noise); TV.noise = 0; clearInterval(TV.play); TV.play = 0; TV.reel = null; }
  function power() {
    if (TV.bang) return;
    if (TV.off) { clock(); return; }
    clock(); TV.off = true; TV.shut = 1;
    const fall = setInterval(() => { TV.shut = Math.max(0, TV.shut - 0.14); draw(); if (!TV.shut || !TV.off) clearInterval(fall); }, 33);
  }
  function fuzz() { if (TV.off || TV.noise || TV.bang) return; TV.noise = setInterval(draw, 55); const n = TV.noise; setTimeout(() => { if (TV.noise !== n) return; clearInterval(n); TV.noise = 0; draw(); }, 420); }
  function usable(im) {
    if (im.naturalWidth < 640 || im.naturalHeight < 300) return false;
    const ar = im.naturalWidth / im.naturalHeight; if (ar < 1.6 || ar > 1.9) return false;
    const W = 64, H = 36, c = el("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, col = new Float32Array(W), row = new Float32Array(H); let sum = 0, sq = 0;
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const k = (y * W + i) * 4, l = (0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]) / 255; sum += l; sq += l * l; col[i] += l / H; row[y] += l / W; }
    const n = W * H, mean = sum / n, dark = (a) => a.every((v) => v < 0.05);
    if (mean < 0.06 || Math.sqrt(Math.max(0, sq / n - mean * mean)) < 0.05) return false;
    return !(dark([...col.slice(0, 7)]) && dark([...col.slice(W - 7)])) && !(dark([...row.slice(0, 4)]) && dark([...row.slice(H - 4)]));
  }
  const still = (u) => Promise.race([pic(u).then((im) => { try { return usable(im) ? im : null; } catch (e) { return null; } }).catch(() => null), new Promise((r) => setTimeout(r, 6000, null))]);
  function frames(s) {
    const id = (x) => /^[\w-]{11}$/.test(x) && x, ids = [], out = [];
    for (const v of ((s.vids && s.vids.trailer) || []).slice().sort((a, b) => (b[2] || 0) - (a[2] || 0))) if (String(v[1] || "").startsWith("y:")) ids.push(id(v[1].slice(2)));
    ids.push(id(String(s.trailer || "").trim()));
    const eps = new Map(); for (const p of s.prov || []) for (const e of p.eps || []) { const n = parseFloat(e[0]), u = String(e[1] || ""); if (u.startsWith("y:") && n >= 1 && n <= 3 && !eps.has(n)) eps.set(n, id(u.slice(2))); }
    for (const v of new Set([...ids.filter(Boolean).slice(0, 8), ...[...eps.values()].filter(Boolean)])) for (const f of [1, 2, 3]) out.push("https://i.ytimg.com/vi/" + v + "/maxres" + f + ".jpg");
    return out.map((u) => [Math.random(), u]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, 30);
  }
  async function channel() {
    if (TV.bang) return;
    TV.off = false; const turn = ++TV.ch; quiet(); TV.img = null;
    TV.noise = setInterval(draw, 55); draw(); cap(null);
    let img = null, s = null, list = [];
    const t0 = performance.now(), mine = () => turn === TV.ch;
    for (let i = 0; i < 4 && !img && mine(); i++) {
      s = pick(); if (!s) break; list = frames(s);
      for (let k = 0; k < 4 && list.length && !img && mine(); k++) img = await still(list.shift());
      if (!img && /^https:\/\/s4\.anilist\.co\//.test(s.banner || "")) { list = []; img = await Promise.race([pic(s.banner).catch(() => null), new Promise((r) => setTimeout(r, 4000, null))]); }
    }
    await new Promise((r) => setTimeout(r, Math.max(0, 380 - (performance.now() - t0))));
    if (!mine()) return;
    clearInterval(TV.noise); TV.noise = 0; TV.img = img; TV.show = img ? s : null;
    if (!img) { draw(); return; }
    TV.num = (TV.num % 99) + 1; cap(s); if (P3 && P3.crew) P3.crew("show");
    const r = TV.reel = { from: performance.now(), swap: Infinity, next: null, seen: [img], at: 0, more: async () => {
      let im = null; while (!im && list.length && mine()) im = await still(list.shift());
      if (!mine()) return; if (im) r.seen.push(im); else if (r.seen.length > 1) { r.at = (r.at + 1) % r.seen.length; if (r.seen[r.at] === TV.img) r.at = (r.at + 1) % r.seen.length; im = r.seen[r.at]; }
      if (im) { r.next = im; r.swap = Math.max(performance.now(), r.from + 3000); }
    } };
    r.more();
    TV.play = setInterval(() => { if (scene && !scene.hidden && !document.hidden && B && scrollY < B.h) draw(); }, 42);
    TV.back = setTimeout(() => { if (mine()) clock(); }, 45000); draw();
  }
  const LUCK = ["ดูตอนเดียวแล้วนอน… ทำไม่ได้หรอก", "ปีนี้กองดองจะลดลงหนึ่งเรื่อง", "จะเจอเพลงเปิดที่ข้ามไม่ลง", "เพื่อนจะยอมดูเรื่องที่คุณแนะนำ", "ตัวละครโปรดรอดถึงตอนจบ", "จะได้ดูจบซีซันในวันหยุดเดียว", "เรื่องที่รอจะมีข่าวดี", "ขนมไม่หมดก่อนตอนจบ", "จะเจอเรื่องโปรดเรื่องใหม่", "ปีนี้ไม่โดนสปอยล์สักครั้ง"];
  let lot = Math.floor(Math.random() * LUCK.length), lots = 0;
  function luck() { clearTimeout(lots); cap(pick(), LUCK[lot++ % LUCK.length]); lots = setTimeout(() => cap(null), 11000); }
  function cap(s, word) {
    const c = scene && scene.querySelector(".ny-cap"); if (!c) return;
    c.hidden = !s && !word; c.classList.toggle("lot", !!word); if (c.hidden) { c.textContent = ""; return; }
    if (word) {
      const n = s && (s.t.th || s.t.en || s.t.ro || s.t.na);
      c.innerHTML = '<div class="ny-lot"><p>' + esc(word) + "</p>" + (s ? '<a href="' + base + "anime/" + encodeURIComponent(s.slug) + '/"><small>เรื่องเปิดปีของคุณ</small><b>' + esc(n) + "</b><span>ดูเรื่องนี้</span></a>" : "") + '<button type="button" aria-label="ปิด">×</button></div>';
      c.querySelector("button").onclick = () => cap(null); used(); return;
    }
    const n = s.t.th || s.t.en || s.t.ro || s.t.na;
    c.innerHTML = '<a href="' + base + "anime/" + encodeURIComponent(s.slug) + '/"><b>' + esc(n) + '</b><span>ดูเรื่องนี้</span></a>';
  }

  const FX = { list: [], raf: 0, last: 0, c: null, g: null, r: 1 };
  function fxSize() {
    FX.c = scene.querySelector(".ny-fx"); if (!FX.c) return;
    const r = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(B.w * r), h = Math.round(B.h * r);
    if (FX.c.width !== w || FX.c.height !== h) { FX.c.width = w; FX.c.height = h; }
    FX.g = FX.c.getContext("2d"); FX.r = r;
  }
  const HUES = [["#FFE9B0", "#FFC45A"], ["#FFC9D2", "#FF6B7E"], ["#C8FFF6", "#46D9CF"], ["#FFE0B8", "#FF9A4D"], ["#E6D6FF", "#A98BFF"]];
  const put = (p) => { if (FX.list.length < 1400) FX.list.push(p); if (!FX.raf) { FX.last = performance.now(); FX.raf = requestAnimationFrame(fxFrame); } };
  const spark = (x, y, a, v, z, d, c, w) => put({ k: "s", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z, t: 0, d, c, w });
  const SHAPE = {
    heart(g, r) { g.beginPath(); g.moveTo(0, r * 0.9); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.15, 0, -r * 0.35); g.bezierCurveTo(r * 0.8, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.9); g.fill(); },
    star(g, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, q = i % 2 ? r * 0.45 : r; g.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } g.fill(); },
    note(g, r) { g.beginPath(); g.ellipse(-r * 0.3, r * 0.6, r * 0.42, r * 0.32, -0.4, 0, 7); g.fill(); g.lineWidth = r * 0.2; g.beginPath(); g.moveTo(r * 0.06, r * 0.52); g.lineTo(r * 0.06, -r * 0.9); g.quadraticCurveTo(r * 0.75, -r * 0.65, r * 0.62, -r * 0.05); g.stroke(); },
    z(g, r) { g.lineWidth = r * 0.3; g.beginPath(); g.moveTo(-r * 0.6, -r * 0.6); g.lineTo(r * 0.6, -r * 0.6); g.lineTo(-r * 0.6, r * 0.6); g.lineTo(r * 0.6, r * 0.6); g.stroke(); },
    bang(g, r) { g.beginPath(); g.moveTo(-r * 0.3, -r * 1.2); g.lineTo(r * 0.3, -r * 1.2); g.lineTo(r * 0.14, r * 0.3); g.lineTo(-r * 0.14, r * 0.3); g.fill(); g.beginPath(); g.arc(0, r * 0.75, r * 0.22, 0, 7); g.fill(); },
  };
  SHAPE.orbit = SHAPE.star;
  const TONE = { heart: ["#FF6B86", "#FF9DB0"], star: ["#FFE08A", "#FFC44D"], orbit: ["#FFE08A", "#FFC44D"], note: ["#FFF3DC", "#FFD27A"], z: ["#E9DDF7", "#E9DDF7"], bang: ["#FFE08A", "#FFE08A"] };
  function burst(x, y, hue, big = 1, own) {
    if (calm || !B) return;
    if (P3 && P3.fire) { (own ? P3.near : P3.fire).burst(x, y, hue, big); return; }
    const c = HUES[hue % HUES.length], sp = (small() ? 165 : 225) * big, kind2 = Math.floor(Math.random() * 4);
    put({ k: "f", x, y, t: 0, d: 0.32, c: c[0], r: sp * 0.55 });
    if (kind2 === 1) {
      const tilt = 0.25 + Math.random() * 0.5, turn = Math.random() * 3;
      for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2, X = Math.cos(a), Y = Math.sin(a) * tilt, q = Math.cos(turn), r = Math.sin(turn); const vx = (X * q - Y * r) * sp * 1.1, vy = (X * r + Y * q) * sp * 1.1; put({ k: "s", x, y, vx, vy, z: Math.sin(a), t: 0, d: 1.5, c: c[1], w: 2 }); }
      for (let i = 0; i < 30; i++) spark(x, y, Math.random() * 7, sp * 0.45 * Math.sqrt(Math.random()), 0.6, 1.2, c[0], 1.5);
      return;
    }
    if (kind2 === 2) { for (let i = 0; i < 70; i++) { const a = (i / 70) * Math.PI * 2, X = 16 * Math.sin(a) ** 3, Y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)), k = (sp * 0.062) * (0.93 + Math.random() * 0.1); put({ k: "s", x, y, vx: X * k, vy: Y * k, z: 0.7, t: 0, d: 1.7, c: "#FF7E92", w: 2 }); } return; }
    const n = small() ? 74 : 112;
    for (let i = 0; i < n; i++) { const z = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, r = Math.sqrt(1 - z * z), v = sp * (0.92 + Math.random() * 0.14); spark(x, y, a, v * r, z, 1.25 + Math.random() * 0.6, c[Math.random() < 0.4 ? 0 : 1], kind2 === 3 ? 2.3 : 1.7); }
  }
  const HOOKS = {
    channel, power, fuzz, burst, drill, luck,
    clock() { if (TV.img || TV.off || TV.noise) clock(); else drill(); },
    comet() { const l = Math.random() < 0.5, v = 520 + Math.random() * 200; put({ k: "c", x: B.w * (l ? 0.12 + Math.random() * 0.3 : 0.58 + Math.random() * 0.3), y: 74 + Math.random() * B.h * 0.12, vx: l ? v : -v, vy: v * 0.36, t: 0, d: 1.15 }); },
    flash(x, y, c, r) {
      const d = scene.querySelector(".ny-light"); if (!d) return; const f = el("i"); f.style.cssText = "left:" + (x - r * 2.4) + "px;top:" + (y - r * 2.4) + "px;width:" + r * 4.8 + "px;height:" + r * 4.8 + "px;background:radial-gradient(circle closest-side," + c + "66," + c + "1f 45%,transparent)";
      d.append(f); f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 0 }], { duration: 1500, easing: "ease-out" }).onfinish = () => f.remove();
    },
    peek(on) { scene.classList.toggle("peek", on); },
    icons(x, y, s, n) { const r = small() ? 9 : 11; for (let i = 0; i < n; i++) put({ k: "i", s, x: s === "orbit" ? x : x + (n > 1 ? (Math.random() - 0.5) * 70 : 0), y: y + (n > 1 && s !== "orbit" ? Math.random() * 18 : 0), t: s === "orbit" ? 0 : -i * 0.07, d: s === "orbit" ? 2.8 : s === "z" ? 2.2 : 1.25, r: s === "bang" ? r * 1.9 : r * (0.8 + Math.random() * 0.5), v: s === "bang" ? 10 : s === "z" ? 24 : 58, p: s === "orbit" ? (i / n) * 6.283 : Math.random() * 6, c: TONE[s][i % 2] }); },
    say(t, x, y) { const b = scene.querySelector(".ny-say"); if (!b) return; b.textContent = t; const h = b.offsetWidth / 2 + 8; b.style.left = Math.min(B.w - h, Math.max(h, x)) + "px"; b.style.top = Math.max(108, y) + "px"; b.classList.remove("in"); void b.offsetWidth; b.classList.add("in"); },
    day(k) { const d = scene.querySelector(".ny-light"); if (!d) return; d.style.setProperty("--up", Math.max(0, k).toFixed(3)); d.style.setProperty("--down", Math.max(0, -k * 2.2).toFixed(3)); },
    trail(x, y, n) { for (let i = 0; i < n; i++) spark(x + (Math.random() - 0.5) * 5, y + Math.random() * 8, 1.57 + (Math.random() - 0.5) * 0.9, 50 + Math.random() * 110, 0.8, 0.35 + Math.random() * 0.4, Math.random() < 0.5 ? "#FFE3A1" : "#FF9A4D", 1.7); },
    sparks(x, y, n = 14) { for (let i = 0; i < n; i++) spark(x, y, Math.random() * 6.3, 40 + Math.random() * 110, 0.9, 0.6 + Math.random() * 0.5, Math.random() < 0.6 ? "#FFE3A1" : "#FFB765", 1.6); },
    petals(x, y, w) { for (let i = 0; i < 16; i++) put({ k: "p", x: x + (Math.random() - 0.5) * w * 1.7, y: y + Math.random() * 10, t: -Math.random() * 0.4, d: 3.2 + Math.random() * 1.4, p: Math.random() * 6, s: 4 + Math.random() * 3.5, v: 34 + Math.random() * 26, c: ["#FFC9D6", "#FFDFE6", "#FFB3C4"][i % 3] }); },
    drops(x, y, n) { for (let i = 0; i < n; i++) { const a = -1.57 + (Math.random() - 0.5) * 1.9, v = 70 + Math.random() * 130; put({ k: "d", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: 0.7 + Math.random() * 0.4, r: 1.6 + Math.random() * 2.2 }); } },
    puff(x, y) { for (let i = 0; i < 7; i++) put({ k: "m", x: x + (Math.random() - 0.5) * 70, y, t: -i * 0.05, d: 1.3, s: 12 + Math.random() * 12, v: 34 + Math.random() * 26 }); },
  };
  function pen(g, p, dt) {
    for (const q of p.pts) q.t += dt; while (p.pts.length && p.pts[0].t > 6) p.pts.shift();
    const P = p.pts, n = P.length; if (!n) return !p.done; if (n < 2) return true;
    const line = () => { g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke(); };
    g.lineJoin = "round";
    g.globalCompositeOperation = "lighter"; const f = 0.86 + 0.14 * Math.sin(p.t * 21); for (const [w, c, a] of [[15, "#FF9A3D", 0.13], [7, "#FFC45A", 0.4], [2.4, "#FFF6DC", 1]]) { g.lineWidth = w; g.strokeStyle = c; g.globalAlpha = a * f; line(); }
    for (let i = p.done ? 1 : 3; i--;) { const q = P[Math.floor(n * (p.done ? Math.random() : 1 - Math.random() ** 3 * 0.4)) % n]; if (Math.random() < 0.6) spark(q.x, q.y, Math.random() * 6.3, 20 + Math.random() * 90, 0.9, 0.3 + Math.random() * 0.4, Math.random() < 0.5 ? "#FFF0C4" : "#FFB765", 1.4); }
    return true;
  }
  function fxFrame(t) {
    FX.raf = -1;
    const g = FX.g, dt = Math.min(0.04, (t - FX.last) / 1000); FX.last = t;
    if (!g || !scene || scene.hidden) { FX.list = []; FX.raf = 0; return; }
    g.setTransform(FX.r, 0, 0, FX.r, 0, 0); g.clearRect(0, 0, B.w, B.h); g.lineCap = "round";
    const live = [];
    for (const p of FX.list) {
      p.t += dt; if (p.k === "w") { if (pen(g, p, dt)) live.push(p); continue; }
      const q = p.t / p.d; if (q >= 1) continue; live.push(p); if (q < 0) continue;
      if (p.k === "s") {
        const f = Math.exp(-2.1 * dt), near = 0.72 + 0.28 * p.z; p.vx *= f; p.vy = p.vy * f + 62 * dt; const x0 = p.x, y0 = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalCompositeOperation = "lighter"; g.globalAlpha = (1 - q) ** 1.2 * (0.45 + 0.55 * near); g.strokeStyle = p.c; g.lineWidth = p.w * near;
        g.beginPath(); g.moveTo(x0 - p.vx * 0.055, y0 - p.vy * 0.055); g.lineTo(p.x, p.y); g.stroke();
      } else if (p.k === "c") {
        p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.sin(Math.PI * Math.min(1, q * 1.05)), L = 0.3 * f, h = g.createLinearGradient(p.x, p.y, p.x - p.vx * L, p.y - p.vy * L); h.addColorStop(0, "rgba(255,250,232,.95)"); h.addColorStop(0.3, "rgba(190,214,255,.45)"); h.addColorStop(1, "rgba(150,180,255,0)");
        g.globalCompositeOperation = "lighter"; g.globalAlpha = f; g.strokeStyle = h; g.lineWidth = 2.4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * L, p.y - p.vy * L); g.stroke(); g.fillStyle = "#FFFBEA"; g.beginPath(); g.arc(p.x, p.y, 2.3, 0, 7); g.fill();
      } else if (p.k === "f") {
        g.globalCompositeOperation = "lighter"; g.globalAlpha = (1 - q) * 0.55; const h = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); h.addColorStop(0, p.c); h.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = h; g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      } else if (p.k === "i") {
        const orb = p.s === "orbit", a = p.p + p.t * 4.2, pop = Math.min(1, p.t * 9), px = orb ? p.x + Math.cos(a) * 50 : p.x + Math.sin(p.t * 3 + p.p) * 9 + (p.s === "z" ? p.t * 12 : 0), py = orb ? p.y + Math.sin(a) * 13 : p.y - p.v * p.t; g.globalCompositeOperation = "source-over"; g.globalAlpha = Math.min(1, (p.d - p.t) * 3); g.fillStyle = g.strokeStyle = p.c;
        g.save(); g.translate(px, py); if (p.s !== "bang" && p.s !== "z") g.rotate(Math.sin(p.t * 3 + p.p) * 0.35); g.scale(pop, pop); g.shadowColor = "rgba(60,20,30,.45)"; g.shadowBlur = 5; SHAPE[p.s](g, p.s === "z" ? p.r * (0.6 + p.t * 0.4) : p.r); g.restore();
      } else if (p.k === "d") {
        p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalCompositeOperation = "source-over"; g.globalAlpha = Math.min(1, (1 - q) * 2); g.fillStyle = "#E9FBFF"; g.strokeStyle = "#5FB4CF"; g.lineWidth = 0.8; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.stroke();
      } else if (p.k === "p") {
        p.y += p.v * dt; p.x += Math.sin(p.t * 2.2 + p.p) * 26 * dt; g.globalCompositeOperation = "source-over"; g.globalAlpha = Math.min(1, p.t * 4) * Math.min(1, (p.d - p.t) * 1.4); g.fillStyle = p.c;
        g.save(); g.translate(p.x, p.y); g.rotate(p.t * 1.5 + p.p); g.scale(1, 0.45 + 0.5 * Math.abs(Math.sin(p.t * 2.6 + p.p))); g.beginPath(); g.ellipse(0, 0, p.s, p.s * 0.72, 0, 0, 7); g.fill(); g.restore();
      } else {
        p.y -= p.v * dt; const r = p.s * (0.6 + q * 1.5); g.globalCompositeOperation = "source-over"; g.globalAlpha = (1 - q) * 0.2; g.fillStyle = "#FFF2DC"; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; FX.list = live;
    if (FX.list.length) FX.raf = requestAnimationFrame(fxFrame); else { FX.raf = 0; g.clearRect(0, 0, B.w, B.h); }
  }

  function tapFlat(x, y, e) {
    if (kind === "eve") { burst(x, Math.max(90, Math.min(y, B.h * 0.5)), Math.floor(Math.random() * 5)); return; }
    for (const s of scene.querySelectorAll(".ny-nums img")) { const r = s.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { s.classList.remove("hop"); void s.offsetWidth; s.classList.add("hop"); return; } }
    HOOKS.sparks(x, y);
  }
  function ink(d, x, y) {
    if (!d.draw) { d.draw = { k: "w", t: 0, pts: [{ x: d.x, y: d.y, t: 0 }], len: 0 }; put(d.draw); scene.classList.add("ink"); try { scene.setPointerCapture(d.id); } catch (e) {} }
    const w = d.draw, q = w.last || w.pts[0], L = Math.hypot(x - q.x, y - q.y); if (L < 4) return; const n = Math.ceil(L / 14);
    for (let i = 1; i <= n; i++) w.pts.push({ x: q.x + ((x - q.x) * i) / n, y: q.y + ((y - q.y) * i) / n, t: 0 }); w.len += L; w.last = { x, y }; const b = w.box || (w.box = [d.x, d.y, d.x, d.y]); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); w.from = w.from || { x: d.x, y: d.y };
    if (w.pts.length > 900) w.pts.splice(0, w.pts.length - 900);
  }
  function loop(w) {
    w.done = true; if (!w.last || w.len < 240 || Math.hypot(w.last.x - w.from.x, w.last.y - w.from.y) > Math.max(46, w.len * 0.13)) return;
    const [a, b, c, e] = w.box; if (c - a < 60 || e - b < 45) return; const x = (a + c) / 2, y = (b + e) / 2;
    setTimeout(() => { if (!scene || kind !== "eve") return; burst(x, y, Math.floor(Math.random() * 7), Math.min(1.3, 0.5 + (c - a) / 420), true); }, 160);
  }
  function wire() {
    let d = null, hov = 0;
    const at = (e) => { const r = scene.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const flatHit = (e) => { const f = scene.querySelector(".ny-flat"); if (!f) return false; const r = f.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
    scene.addEventListener("pointerdown", (e) => {
      if (e.button || d || e.target.closest("a, button") || root.dataset.nyPage !== "home") return;
      const [x, y] = at(e), got = P3 ? P3.down(x, y) : null, on = !!got;
      d = { id: e.pointerId, x, y, t: performance.now(), on, lift: on && got.a.lifts(got.part), flat: !P3 && flatHit(e), move: false, draw: null };
      if (on) { scene.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    scene.addEventListener("touchmove", (e) => {
      if (!d || !d.on) return;
      if (!d.way) { const r = scene.getBoundingClientRect(), t = e.touches[0], dx = Math.abs(t.clientX - r.left - d.x), dy = Math.abs(t.clientY - r.top - d.y); if (dx + dy < 3) return; d.way = d.lift || dx > dy ? "take" : "scroll"; }
      if (d.way === "take" && e.cancelable) e.preventDefault();
    }, { passive: false });
    scene.addEventListener("pointermove", (e) => {
      const [x, y] = at(e);
      if (!d) { if (e.pointerType === "mouse" && P3 && !hov) hov = requestAnimationFrame(() => { hov = 0; if (P3 && scene && !d) { scene.classList.toggle("over", !!P3.pick(x, y)); if (P3.goat) P3.goat.see(x, y); if (P3.look) P3.look(x, y); } }); return; }
      if (e.pointerId !== d.id || d.way === "scroll" || (e.pointerType === "touch" && d.on && !d.way && !d.lift && Math.abs(y - d.y) > Math.abs(x - d.x))) return;
      if (!d.move && Math.hypot(x - d.x, y - d.y) > 7) { d.move = true; if (d.on && P3 && P3.held && P3.held.a.still) { P3.up(false); d.on = false; } if (d.on) { scene.classList.add("held"); used(); } }
      if (d.on && P3) P3.move(x, y); else if (kind === "eve" && !d.on && !d.flat && d.move && !calm) ink(d, x, y);
    });
    const end = (e, ok) => {
      if (!d || e.pointerId !== d.id) return;
      const c = d, tap = ok && !c.move && performance.now() - c.t < 700; d = null; scene.classList.remove("held", "ink"); if (c.draw) { loop(c.draw); used(); }
      if (c.on) { if (P3) P3.up(tap); if (tap) used(); return; }
      if (!tap) return;
      used();
      if (c.flat) { if (kind === "eve") channel(); else { const f = scene.querySelector(".ny-flat"); f.classList.remove("hop"); void f.offsetWidth; f.classList.add("hop"); } } else if (P3) P3.empty(c.x, c.y); else tapFlat(c.x, c.y, e);
    };
    scene.addEventListener("pointerup", (e) => end(e, true));
    scene.addEventListener("pointercancel", (e) => end(e, false));
  }
  function used() { const h = scene && scene.querySelector(".ny-hint"); if (h) h.classList.add("gone"); }

  function build() {
    kind = kindOf(phase); building = 0; narrow = small();
    scene = el("section", "ny-scene ny-" + kind); scene.hidden = true; scene.setAttribute("aria-label", kind === "eve" ? "นับถอยหลังสู่ปีใหม่ 2027" : "สวัสดีปีใหม่ 2027");
    scene.innerHTML = kind === "eve"
      ? '<div class="ny-back"><div class="ny-st"><picture><source media="(max-width:560px)" srcset="' + url("fair-m.webp") + '"><source media="(min-width:1681px)" srcset="' + url("fair-w.webp") + '"><img class="ny-bg" src="' + url("fair.webp") + '" alt="" fetchpriority="low"></picture></div><div class="ny-light"></div></div><div class="ny-quay"></div>'
      : '<div class="ny-back"><picture class="ny-sky"><source media="(max-width:719px)" srcset="' + url("sky-m.webp") + '"><img src="' + url("sky.webp") + '" alt="" fetchpriority="low"></picture><div class="ny-light"></div></div><div class="ny-st">' + (phase === "dawn" && !narrow ? '<img class="ny-mid" data-src="' + url("isles.webp") + '" alt="">' : "") + '</div><img class="ny-ledge" data-src="' + url("ledge.webp") + '" alt="">';
    scene.insertAdjacentHTML("beforeend", '<canvas class="ny-gl"></canvas><canvas class="ny-fx"></canvas><div class="ny-say" aria-hidden="true"></div><div class="ny-cap" hidden></div>' + (calm ? "" : '<p class="ny-hint"><span>' + HINT[phase] + "</span></p>"));
        stage = scene.querySelector(".ny-st"); main.before(scene); scene.hidden = false; unhold(); wire();
  }
  function drop3() { if (P3) { P3.dispose(); P3 = null; } FX.list = []; quiet(); if (scene) scene.remove(); scene = null; }

  const SETS = [["#FFD77A", "#FF8A6B", "#FFD77A", "#8FE3D6"], ["#FFE3A1", "#FFC96B", "#FFF0C9", "#FFB55E"], ["#FFB4C6", "#FFE9EE", "#FF8FAB", "#FFF3E6"], ["#A6E9DC", "#8FBEFF", "#E4F6FF", "#7FD9EE"], null];
  const kept = () => { try { return Math.min(SETS.length - 1, Math.max(0, parseInt(localStorage.getItem("ny-bulbs"), 10) || 0)); } catch (e) { return 0; } };
  function hang() {
    let n = kept(); bulbs = el("div", "ny-bulbs", "<i></i>".repeat(40)); bulbs.setAttribute("aria-hidden", "true"); const all = [...bulbs.children];
    const dye = (b, i) => { const c = SETS[n]; b.classList.toggle("off", !c); if (c) b.style.setProperty("--b", c[(innerWidth <= 720 ? i >> 2 : innerWidth <= 1100 ? i >> 1 : i) % 4]); };
    all.forEach(dye);
    bulbs.addEventListener("click", (e) => {
      const b = e.target.closest("i"); if (!b) return; n = (n + 1) % SETS.length; try { localStorage.setItem("ny-bulbs", n); } catch (x) {} const turn = (hang.n = (hang.n || 0) + 1), x0 = b.offsetLeft;
      all.forEach((o, i) => { if (!o.offsetWidth) { dye(o, i); return; } const w = calm ? 0 : Math.abs(o.offsetLeft - x0) * 0.85; setTimeout(() => { if (turn !== hang.n) return; dye(o, i); if (!calm) o.animate([{ filter: "brightness(1)", transform: "none" }, { filter: "brightness(1.5)", transform: "translateY(3px) scale(1.22)", offset: 0.25 }, { filter: "brightness(1)", transform: "none" }], { duration: 520, easing: "ease-out" }); }, w); });
    });
    bar.append(bulbs); far();
  }
  const far = () => { if (bulbs) bulbs.classList.toggle("far", scrollY > 140); };
  function apply(p) {
    if (p === phase) return;
    const old = phase; phase = p;
    if (!p) {
      drop3(); if (bulbs) bulbs.remove(); delete root.dataset.ny; delete root.dataset.nyPage;
      const s = bar.querySelector(".logo-mark svg"); if (s && ant) { s.querySelectorAll(".ny-horn").forEach((x) => x.remove()); s.prepend(ant); }
      if (meta) meta.content = metaWas; clearInterval(tick); watch.disconnect(); return;
    }
    root.dataset.ny = p;
    if (!old) {
      const s = bar.querySelector(".logo-mark svg"); ant = s && s.querySelector(".lm-ant"); if (ant) { ant.remove(); s.insertAdjacentHTML("afterbegin", HORNS); }
      meta = document.querySelector('meta[name="theme-color"]'); if (meta) metaWas = meta.content;
      hang();
    }
    if (meta) meta.content = TINT[p];
    if (!scene || kind !== kindOf(p) || (old && p === "late")) { drop3(); build(); }
    sync();
  }

  function midnight() {
    TV.bang = true; TV.off = false; TV.ch++; quiet(); TV.img = null; cap(null); draw(); used();
    if (P3) { P3.crew("year"); P3.tv.jump(0.9); P3.rockets.forEach((r, i) => setTimeout(() => { if (P3 && P3.rockets) r.light(); }, i * 260)); }
    for (let i = 0; i < 18; i++) setTimeout(() => { if (scene && kind === "eve") burst(B.w * (0.08 + Math.random() * 0.84), 84 + Math.random() * B.h * 0.36, i, 0.8 + Math.random() * 0.5); }, 900 + i * 380);
    setTimeout(() => { scene.classList.add("bye"); setTimeout(() => { TV.bang = false; apply(phaseAt(now())); }, 700); }, 8200);
  }
  tick = setInterval(() => {
    if (!phase) return;
    const p = phaseAt(now());
    if (p !== phase && !TV.bang) {
      if (phase === "eve" && p === "dawn" && !document.hidden && !calm && scene && !scene.hidden && B && scrollY < B.h) midnight(); else apply(p);
      return;
    }
    if (phase === "eve" && !document.hidden && !TV.noise && !TV.img && !TV.off && scene && !scene.hidden && scrollY < (B ? B.h : 600)) draw();
  }, 1000);
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#main [data-view]")) lastView = performance.now(); }, true);
  document.addEventListener("visibilitychange", () => { alive(); if (!document.hidden) { draw(); soon(); } });
  addEventListener("scroll", () => { if (!fit.s) fit.s = requestAnimationFrame(() => { fit.s = 0; alive(); far(); }); }, { passive: true });
  addEventListener("resize", () => { clearTimeout(fit.t); fit.t = setTimeout(() => { if (scene && kind === "dawn" && narrow !== small()) { drop3(); build(); sync(); } else fit(); }, 120); });
  const watch = new MutationObserver(sync);
  css.onload = () => { watch.observe(main, { childList: true }); apply(phaseAt(now())); };
  css.onerror = () => { clearInterval(tick); unhold(); console.warn("theme: theme.css not loaded"); };
})();
