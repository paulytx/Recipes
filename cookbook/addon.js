/* ---------- cookbook features: add, review, photo, stores, settings ---------- */
const STORES = { heb: ["H-E-B", "https://www.heb.com/search/?q=%s"], walmart: ["Walmart", "https://www.walmart.com/search?q=%s"], kroger: ["Kroger", "https://www.kroger.com/search?query=%s"], target: ["Target", "https://www.target.com/s?searchTerm=%s"], instacart: ["Instacart", "https://www.instacart.com/store/s?k=%s"], amazon: ["Amazon", "https://www.amazon.com/s?k=%s"], ralphs: ["Ralphs", "https://www.ralphs.com/search?query=%s&searchType=default_search"], tomthumb: ["Tom Thumb", "https://www.tomthumb.com/shop/search-results.html?q=%s"], albertsons: ["Albertsons", "https://www.albertsons.com/shop/search-results.html?q=%s"], safeway: ["Safeway", "https://www.safeway.com/shop/search-results.html?q=%s"], publix: ["Publix", "https://www.publix.com/search?searchTerm=%s"], randalls: ["Randalls", "https://www.randalls.com/shop/search-results.html?q=%s"], doordash: ["DoorDash", "https://www.doordash.com/search/store/%s/"], wholefoods: ["Whole Foods", "https://www.wholefoodsmarket.com/search?text=%s"], traderjoes: ["Trader Joe’s", "https://www.traderjoes.com/home/search?q=%s&section=products"], costco: ["Costco", "https://www.costco.com/CatalogSearch?keyword=%s"], samsclub: ["Sam’s Club", "https://www.samsclub.com/s/%s"], sprouts: ["Sprouts", "https://shop.sprouts.com/search?search_term=%s"] };
const CATS = ["Breads","Mains","Pasta","Sides","Soups","Desserts","Ice Cream","Breakfast","Snacks","Drinks"];
const myStores = () => (CFG.stores || []).map(s => STORES[s.id] ? { name: STORES[s.id][0], url: STORES[s.id][1] } : s).filter(s => s.url);
const storeBtn = name => myStores().length ? `<button class="heb" type="button" data-shop="${esc(name)}" aria-label="Find ${esc(name)} at your store">🛒</button>` : "";
const sheet = document.createElement("div"); sheet.className = "sheet"; sheet.hidden = true; document.body.appendChild(sheet);
let pages = [], dish = "", draft = null, editing = null, busy = false, dirty = false;
function openSheet(html) { sheet.innerHTML = `<div class="sheet-in">${html}</div>`; sheet.hidden = false; sheet.scrollTop = 0; document.body.style.overflow = "hidden" }
function closeSheet() { sheet.hidden = true; sheet.innerHTML = ""; document.body.style.overflow = ""; pages = []; dish = ""; draft = editing = null; dirty = false }
async function call(path, method, body) {
  const res = await fetch("/api/b/" + CFG.slug + "/" + path, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "Something went wrong. Please try again.");
  return j;
}
function loadImage(file) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im) }; im.onerror = () => no(new Error("That file isn't a photo we can read.")); im.src = u }) }
function toB64(file) { return new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(",")[1]); f.readAsDataURL(file) }) }
async function shrink(file, max, crop) {
  const im = await loadImage(file); let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
  if (crop) { if (sw / sh > crop) { sx = (sw - sh * crop) / 2; sw = sh * crop } else { sy = (sh - sw / crop) / 2; sh = sw / crop } }
  const k = Math.min(1, max / Math.max(sw, sh)), c = document.createElement("canvas");
  c.width = Math.round(sw * k); c.height = Math.round(sh * k);
  c.getContext("2d").drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .82).split(",")[1];
}
const picker = (label, attrs, main) => `<label class="big ${main ? "main" : ""}">${label}<input type="file" ${attrs} hidden></label>`;
function addSheet(msg = "") {
  openSheet(`<h2>Add a recipe</h2>
  <p>${pages.length ? `${pages.length} page${pages.length > 1 ? "s" : ""} ready. Add another page if the recipe continues, or read it now.` : "Take a picture of the recipe. Lay it flat in good light."}</p>
  <p class="err">${esc(msg)}</p>
  ${pages.map((p, i) => `<figure class="pg"><figcaption><b>Page ${i + 1} of ${pages.length}</b><button type="button" class="big" data-rmpage="${i}">✕ Remove</button></figcaption>${p.type === "application/pdf" ? `<p class="hint">📄 PDF file</p>` : `<img src="data:image/jpeg;base64,${p.data}" alt="Page ${i + 1}">`}</figure>`).join("")}
  ${pages.length ? `<button class="big main" data-read>Read this recipe</button>` : ""}
  ${picker(pages.length ? "📷 Photograph another page" : "📷 Take a photo", 'accept="image/*" capture="environment" data-page', !pages.length)}
  ${picker("🖼 Choose a saved photo, screenshot, or PDF", 'accept="image/*,application/pdf" multiple data-page')}
  <button class="big" data-close>Cancel</button>`);
}
async function addPages(files) {
  try {
    for (const f of files) {
      if (pages.length >= 6) break;
      if (f.type === "application/pdf") { if (f.size > 8e6) throw new Error("That PDF is too large."); pages.push({ type: "application/pdf", data: await toB64(f) }) }
      else pages.push({ type: "image/jpeg", data: await shrink(f, 1600) });
    }
    addSheet();
  } catch (e) { addSheet(e.message) }
}
async function readRecipe() {
  openSheet(`<h2>Reading your recipe…</h2><p>This takes about half a minute. Please keep this screen open.</p><div class="spin"></div>`);
  try { const j = await call("extract", "POST", { files: pages }); const photo = j.dishPhoto ? await cropDish(j.dishPhoto) : ""; if (sheet.hidden) return; dish = photo; editor(allFahr(j.recipe), null); dirty = true }
  catch (e) { addSheet(e.message) }
}
/* temperatures: Fahrenheit only */
function fahr(s) {
  const n = "\\d{2,3}(?:\\s?[–-]\\s?\\d{2,3})?";
  const C = `${n}\\s?°C(?:\\s?fan)?`, gas = "gas(?:\\s?mark)?\\s?[\\d¼½¾]+", cs = `${C}(?:\\s*\\/\\s*${C})*(?:\\s*\\/\\s*${gas})?`, F = `${n}°F`;
  const re = (p, f = "gi") => new RegExp(p, f);
  s = s.replace(/º/g, "°")
    .replace(/(\d)\s?(?:°|degrees?|deg\.?)\s?(?:fahrenheit|F)\b/gi, "$1°F")
    .replace(/(\d)\s?(?:°|degrees?|deg\.?)\s?(?:celsius|centigrade|C)\b/gi, "$1°C")
    .replace(/\b(\d{3})\s?F\b/g, "$1°F")
    .replace(/\b(2[5-9]\d|[34]\d\d|500)\s?(?:degrees\b|°(?![CF]))/g, "$1°F");
  s = s.replace(re(`${cs}\\s*(?:\\/\\s*(${F})|\\(\\s*(${F})\\s*\\))`), (m, a, b) => a || b)
    .replace(re(`(${F})\\s*(?:\\/\\s*${cs}|\\(\\s*${cs}\\s*\\))`), "$1");
  const to = c => { const f = c * 9 / 5 + 32; return c >= 140 ? Math.round(f / 25) * 25 : Math.round(f) };
  return s.replace(re(`(\\d{2,3})(?:(\\s?[–-]\\s?)(\\d{2,3}))?\\s?°C(?:\\s?fan)?`), (m, a, d, b) => to(+a) + (b ? d + to(+b) : "") + "°F")
    .replace(/\s*\/\s*gas(?:\s?mark)?\s?[\d¼½¾]+/gi, "")
    .replace(/\bgas mark\s?([1-9])\b/gi, (m, g) => (250 + 25 * g) + "°F");
}
function allFahr(o) {
  if (typeof o === "string") return fahr(o);
  if (o && typeof o === "object") for (const k in o) if (!["id", "pid", "image", "key", "added"].includes(k)) o[k] = allFahr(o[k]);
  return o;
}
RECIPES.forEach(allFahr);
(CFG.posse || []).forEach(p => allFahr(p.r));
/* share and add: remember the cookbooks opened on this device */
function myBooks() { try { return JSON.parse(localStorage.getItem("myBooks")) || [] } catch { return [] } }
if (!CFG.readOnly) try { localStorage.setItem("myBooks", JSON.stringify([{ slug: CFG.slug, title: CFG.title }, ...myBooks().filter(b => b.slug !== CFG.slug)].slice(0, 6))) } catch {}
/* optional "Add to Home Screen" (iPhone and iPad only allow it through the Share button, so show a picture) */
const onHomeScreen = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
function homeBar() {
  if (onHomeScreen() || store.get("noHome", false)) return "";
  return `<div class="homebar"><button class="big" data-a2hs>📱 Add to Mobile Home Screen (optional)</button><button class="nothanks" data-nohome>No thanks</button></div>`;
}
const SHARE_ICON = `<svg class="shareicon" viewBox="0 0 24 24" role="img" aria-label="Share symbol: a square with an arrow pointing up"><path d="M8 9H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1h-2M12 15V3M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function homeSheet() {
  openSheet(`<h2>Add to Mobile Home Screen</h2><p class="hint">Optional. It puts your cookbook on your screen like an app.</p>
  <ol class="steps"><li>Tap this symbol, at the top or bottom of your screen:<div>${SHARE_ICON}</div><span class="hint">Don’t see it? Tap ••• first.</span></li>
  <li>Scroll down and tap <b>Add to Home Screen</b> ⊞</li><li>Tap <b>Add</b>.</li></ol>
  <button class="big main" data-close data-added>✓ I added it</button><button class="big" data-close>Not yet</button>`);
}
function helpSheet() { // the tutorial, in the words on the buttons
  const part = (title, steps) => `<h3>${title}</h3><ol class="steps">${steps.map(x => `<li>${x}</li>`).join("")}</ol>`;
  openSheet(`<h2>How to use this</h2>
  ${part("Add a recipe from a picture", ["Tap <b>＋ Add a recipe</b>.", "Tap <b>📷 Take a photo</b>. Lay the recipe flat in good light.<br>Or tap <b>🖼 Choose a saved photo, screenshot, or PDF</b>.", "More than one page? Tap <b>Photograph another page</b>.", "Tap <b>Read this recipe</b> and wait about half a minute.", "Look it over, then tap <b>Save recipe</b>."])}
  ${part("Add a picture of the dish later", ["<b>Only if your recipe did not have a photo.</b> If it did, the photo is added for you.<br>Open the recipe.", "Tap <b>📷 Add photo</b>.", "Take or choose your picture."])}
  ${part("Your grocery store", ["Tap <b>My Stores</b>.", "Type your store’s name, then tap <b>Add my store</b>.", "Keep your favorite at the top. Drag <b>☰</b> to move it.", "In a recipe, tap <b>🛒</b> next to an ingredient to find it at that store. Signing in is optional."])}
  ${part("Send a recipe to a friend", ["Open the recipe and tap <b>Share</b>.", "If nothing pops up, tap <b>Send link</b>."])}
  ${part("Save a recipe a friend sent you", ["Open their link.", "Tap <b>＋ Add to My Recipe Book</b>.", "The first time, type your first name and tap <b>Add it</b>."])}
  <button class="big main" data-close>Done</button>`);
}
function addBar() { // never guess the book from this browser: it may have opened someone else's link
  const me = store.get("me", null);
  return `<div class="posse"><p class="label">Exclusively for Pauly’s Recipe Posse, add shared recipes here.</p>
  <button class="big main" ${me ? "data-addname" : "data-takelink"}>＋ Add to My Recipe Book</button>
  <div class="hint" id="take-msg">${me ? `<span>Adds to ${esc(me.title)}. <button class="nothanks" data-takelink>Not you?</button></span><span id="take-out" role="status"></span>` : ""}</div></div>`;
}
function takeLink() { // ask who is adding
  $("#take-msg").innerHTML = `<label>Your first name<input id="take-name" autocomplete="given-name" enterkeyhint="done"></label><button class="big main" data-addname>Add it</button><span id="take-out" role="status"></span>`;
  $("#take-name").focus();
}
async function addByName(btn) {
  const box = $("#take-name"), name = box ? box.value.trim() : store.get("me", {}).name, out = $("#take-out");
  if (!name) { out.textContent = "Type your first name."; return }
  if (busy) return; busy = true; const label = btn.textContent; btn.textContent = "Adding…";
  try {
    const res = await fetch("/api/addto", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, pid: current().pid }) });
    const j = await res.json(); if (!res.ok) throw new Error(j.error);
    store.set("me", { name, title: j.title });
    const mine = myBooks().find(b => b.title === j.title);
    $("#take-msg").innerHTML = `<span>${j.had ? "Already in" : "Added to"} ${esc(j.title)}.</span>${mine ? `<a class="big" href="/b/${esc(mine.slug)}">Open my cookbook</a>` : "<span>Open your cookbook to see it.</span>"}`;
  } catch (e) { out.textContent = e.message || "That did not work. Please try again."; btn.textContent = label }
  finally { busy = false }
}
/* dish photo taken from the uploaded pages */
let pdfLib;
function loadPdfJs() {
  const base = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  return pdfLib ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = base + "pdf.min.js";
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.js"; ok(window.pdfjsLib) };
    s.onerror = () => { pdfLib = null; no(new Error("load")) }; document.head.appendChild(s) });
}
async function pageImage(n) { // n counts from 1 across photos and PDF pages
  for (const p of pages) {
    if (p.type !== "application/pdf") { if (--n) continue; const im = new Image(); im.src = "data:image/jpeg;base64," + p.data; await im.decode(); return im }
    const lib = await loadPdfJs(), doc = await lib.getDocument({ data: Uint8Array.from(atob(p.data), c => c.charCodeAt(0)), isEvalSupported: false }).promise;
    if (n > doc.numPages) { n -= doc.numPages; continue }
    const pg = await doc.getPage(n), v = pg.getViewport({ scale: 1 }), view = pg.getViewport({ scale: 2400 / Math.max(v.width, v.height) });
    const c = document.createElement("canvas"); c.width = view.width; c.height = view.height;
    await pg.render({ canvasContext: c.getContext("2d"), viewport: view }).promise; return c;
  }
}
async function cropDish(found) {
  try {
    const [l, t, r, b] = found.box.map(x => Math.min(1, Math.max(0, +x))), im = await pageImage(found.page | 0);
    let x = l * im.width, y = t * im.height, w = (r - l) * im.width, h = (b - t) * im.height;
    if (!(w > 80 && h > 80)) return "";
    const k = Math.min(1, 1200 / Math.max(w, h)), c = document.createElement("canvas"); // keep the whole photo, in its own shape
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(im, x, y, w, h, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .82).split(",")[1];
  } catch { return "" }
}
/* review and edit */
const braces = t => t.replace(/\{(\w+)\}/g, "[$1]"), unbraces = t => t.replace(/\[(\w+)\]/g, "{$1}");
const fmtQty = q => { if (q == null) return ""; const w = Math.floor(q), f = q - w, m = [[.125,"1/8"],[.25,"1/4"],[1/3,"1/3"],[.5,"1/2"],[2/3,"2/3"],[.75,"3/4"]].find(x => Math.abs(x[0] - f) < .01); return m ? (w ? w + " " : "") + m[1] : String(Math.round(q * 100) / 100) };
function parseQty(s) {
  s = s.trim().replace(/[½⅓⅔¼¾⅛]/g, c => " " + ({ "½":"1/2","⅓":"1/3","⅔":"2/3","¼":"1/4","¾":"3/4","⅛":"1/8" })[c]).trim();
  if (!s) return null;
  let t = 0; for (const p of s.split(/\s+/)) { const [a, b] = p.split("/"); const v = b ? a / b : +a; if (!Number.isFinite(v)) return NaN; t += v }
  return t;
}
const field = (label, name, value, extra = "") => `<label class="f"><span>${label}</span><input data-f="${name}" value="${esc(value ?? "")}" ${extra}></label>`;
function ingRow(i, g, k) { return `<div class="ingrow" data-g="${g}" data-i="${k}"><input class="q" aria-label="Amount" placeholder="Amount" value="${esc(fmtQty(i.qty))}"><input class="u" aria-label="Unit" placeholder="Unit" value="${esc(i.unit || "")}"><input class="n" aria-label="Ingredient" placeholder="Ingredient" value="${esc(i.name || "")}"><button type="button" class="rm" data-delrow="${g},${k}" aria-label="Delete ingredient ${esc(i.name || "")}">✕</button></div>` }
function editor(r, id) {
  draft = JSON.parse(JSON.stringify(r)); editing = id;
  drawEditor();
}
function drawEditor(msg = "") {
  const r = draft;
  openSheet(`<h2>${editing ? "Modify recipe" : "Check your recipe"}</h2>
  <p>${editing ? "Tap anything to change it, then Save." : "Compare it with the original. Tap anything that is wrong, then Save."}</p>
  ${dish ? `<img class="hero" alt="Photo of the dish" src="data:image/jpeg;base64,${dish}">` : ""}
  ${field("Name", "title", r.title)}
  <label class="f"><span>Kind</span><select data-f="category">${CATS.map(c => `<option ${c === r.category ? "selected" : ""}>${c}</option>`).join("")}</select></label>
  ${field("Short description", "description", r.description)}
  <div class="two">${field("Makes", "servings", r.servings, 'inputmode="decimal"')}${field("Of what", "servingWord", r.servingWord)}</div>
  <div class="two">${field("Hands-on minutes", "activeTime", r.activeTime, 'inputmode="numeric"')}${field("Total minutes", "totalTime", r.totalTime, 'inputmode="numeric"')}</div>
  <h3>Ingredients</h3>
  ${r.groups.map((g, gi) => `<p class="label">${esc(g.name)}</p>${g.items.map((i, k) => ingRow(i, gi, k)).join("")}<button class="small" data-adding="${gi}">＋ Add ingredient</button>`).join("")}
  <h3>Steps</h3>
  <p class="hint">A word in [brackets] shows that ingredient's amount. Leave it as it is.</p>
  ${r.steps.map((s, i) => `<div class="steprow" data-s="${i}"><input class="st" aria-label="Step ${i + 1} title" value="${esc(s.title)}"><textarea class="sx" rows="4" aria-label="Step ${i + 1}">${esc(braces(s.text))}</textarea></div>`).join("")}
  <button class="small" data-addstep>＋ Add step</button>
  ${field("Where it is from", "source", r.source)}
  <p class="err">${esc(msg)}</p>
  <button class="big main" data-save>Save recipe</button>
  <button class="big" data-cancel>Cancel</button>
  ${editing ? `<button class="big danger" data-delete>Delete this recipe</button>` : ""}`);
}
function collect() {
  const r = draft; let bad = "";
  sheet.querySelectorAll("[data-f]").forEach(e => { const k = e.dataset.f; r[k] = ["servings","activeTime","totalTime"].includes(k) ? parseFloat(e.value) || 0 : e.value.trim() });
  sheet.querySelectorAll(".ingrow").forEach(row => {
    const i = r.groups[row.dataset.g].items[row.dataset.i], q = parseQty(row.querySelector(".q").value), u = row.querySelector(".u").value.trim();
    if (Number.isNaN(q)) { bad = "Please write amounts like 2, 1/2 or 1 1/2."; return }
    if (fmtQty(i.qty) !== fmtQty(q) || (i.unit || "") !== u) delete i.us;
    if (q == null) delete i.qty; else i.qty = q;
    if (u) i.unit = u; else delete i.unit;
    const n = row.querySelector(".n").value.trim();
    if (n !== i.name) delete i.short;
    i.name = n;
  });
  sheet.querySelectorAll(".steprow").forEach(row => { const s = r.steps[row.dataset.s]; s.title = row.querySelector(".st").value.trim(); s.text = unbraces(row.querySelector(".sx").value.trim()) });
  r.yieldNote = r.servings + " " + r.servingWord;
  allFahr(r);
  return bad;
}
function done(id) { closeSheet(); if (id != null) history.replaceState(null, "", location.pathname + (id ? "#" + id : "")); location.reload() }
/* share with the Posse: others get a preview next time they open and choose whether to add it */
function askPosse(id) {
  openSheet(`<h2>Saved. Share it with the Posse?</h2><p>The others will see a preview next time they open their cookbook, and decide whether to add it.</p>
    <button class="big main" data-pyes="${esc(id)}">Yes, share it</button><button class="big" data-pno="${esc(id)}">No, just mine</button>`);
}
async function sharePosse(b) {
  const id = b.dataset.pyes; b.disabled = true;
  try { await call("recipes/" + id + "/posse", "POST") } catch { alert("The recipe is saved, but it did not share.") }
  done(id);
}
const posseNew = () => (!CFG.readOnly && CFG.posse) || [];
function posseBar() {
  const n = posseNew().length;
  return n ? `<div class="top-acts posse"><button class="big main" data-posse>✨ ${n} new from the Posse. Take a look</button></div>` : "";
}
let posseAdded = false;
function posseSheet() {
  const p = posseNew()[0];
  if (!p) { if (posseAdded) return done(""); closeSheet(); document.querySelector(".posse")?.remove(); return }
  const r = p.r, f = factor(r);
  openSheet(`<span class="label">Shared by ${esc(p.from)}</span><h2>${esc(r.title)}</h2>
    ${r.image ? `<img class="hero" src="${r.image}" alt="">` : ""}<p>${esc(r.description)}</p>
    <button class="big main" data-padd>＋ Add to my book</button><button class="big" data-pskip>No thanks</button><button class="big" data-close>Decide later</button>
    <h3>Ingredients</h3><ul>${r.groups.map(g => g.items.map(i => `<li>${esc(ingLine(i, f))}</li>`).join("")).join("")}</ul>
    <h3>Method</h3><ol>${r.steps.map(s => `<li>${esc(stepPlain(r, s.text))}</li>`).join("")}</ol>`);
}
async function answerPosse(b, add) {
  const p = posseNew()[0]; if (!p || busy) return; busy = true; b.disabled = true;
  try { await call("posse", "POST", { pid: p.r.pid, add }); CFG.posse.shift(); if (add) posseAdded = true; posseSheet() }
  catch (e) { b.disabled = false; alert(e.message) } finally { busy = false }
}
async function saveRecipe(btn) {
  const bad = collect(); if (bad) return drawEditor(bad);
  if (busy) return; busy = true; btn.textContent = "Saving…";
  try { const j = await call(editing ? "recipes/" + editing : "recipes", editing ? "PUT" : "POST", { recipe: draft });
    if (!editing && dish) await call("recipes/" + j.id + "/photo", "POST", { data: dish }).catch(() => alert("The recipe is saved, but the photo did not save. Open it and tap Add photo."));
    if (editing) done(j.id); else askPosse(j.id) }
  catch (e) { drawEditor(e.message) } finally { busy = false }
}
async function dishPhoto(file, id, label) {
  label.firstChild.textContent = "Saving photo…";
  try { await call("recipes/" + id + "/photo", "POST", { data: await shrink(file, 1200) }); location.reload() }
  catch (e) { label.firstChild.textContent = "📷 Add photo"; alert(e.message) }
}
const STORE_NOTE = "Tapping 🛒 searches for the item at your store, either on the store’s website or with a web search. You may sign in there if you like, but you don’t have to. Pick your local store on that site to see curbside pickup and, where the store offers it, the aisle or row (number or letter) for each item.";
function storeRow(s) {
  return `<div class="srow" data-id="${esc(s.id)}" data-name="${esc(s.name)}" data-url="${esc(s.url || "")}"><span class="sname">${esc(s.name)}</span><button type="button" class="del" data-del aria-label="Remove ${esc(s.name)}">✕</button><span class="grip" role="button" tabindex="0" aria-label="Move ${esc(s.name)}: drag, or use the up and down arrow keys">☰</span></div>`;
}
function settingsSheet(msg = "") {
  const mine = (CFG.stores || []).map(s => STORES[s.id] ? { id: s.id, name: STORES[s.id][0] } : s);
  openSheet(`<h2>My cookbook</h2>
  ${field("Cookbook name", "title", CFG.title)}${field("Your name", "owner", CFG.owner)}
  <h3>My grocery stores</h3><p class="hint">🛒 uses the top store. Drag ☰ to move, ✕ to remove. Changes save by themselves.</p>
  <div id="storelist">${mine.map(storeRow).join("")}</div>
  <p class="hint">${STORE_NOTE}</p>
  <h3>Add my store</h3><p class="hint">Just type the store’s name.</p>
  ${field("Store name", "sname", "")}
  <button class="big" data-addstore>Add my store</button>
  <p class="hint saved" role="status"></p>
  <p class="err">${esc(msg)}</p>
  <button class="big main" data-savesettings>Save</button><button class="big" data-close>Close</button>`);
}
const plain = n => n.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/(market|wholesale)$/, "");
const storeList = () => [...sheet.querySelectorAll(".srow")]
  .map(r => STORES[r.dataset.id] ? { id: r.dataset.id } : { id: r.dataset.id, name: r.dataset.name, url: r.dataset.url });
let storeSaving = Promise.resolve();
function saveStores() { // every change to the store list is saved at once, in order
  const stores = storeList(), note = sheet.querySelector(".saved");
  note.textContent = "Saving…";
  storeSaving = storeSaving.then(async () => {
    try { await call("settings", "PUT", { title: CFG.title, owner: CFG.owner, stores }); CFG.stores = stores; note.textContent = "Stores saved ✓" }
    catch (e) { note.textContent = "Not saved: " + e.message }
  });
  return storeSaving;
}
function addStore() { // by name only; the store goes to the top of the list
  const box = sheet.querySelector('[data-f="sname"]'), name = box.value.trim(), err = sheet.querySelector(".err");
  if (!name) { err.textContent = "Type the store’s name first."; return false }
  const key = plain(name);
  let row = [...sheet.querySelectorAll(".srow")].find(r => plain(r.dataset.name) === key);
  if (!row) {
    const s = STORES[key] ? { id: key, name: STORES[key][0] } : { id: "own-" + Date.now().toString(36), name, url: `https://www.google.com/search?q=${encodeURIComponent(name)}+%s` };
    $("#storelist").insertAdjacentHTML("afterbegin", storeRow(s));
    row = $("#storelist").firstElementChild;
  }
  $("#storelist").prepend(row);
  box.value = err.textContent = ""; row.scrollIntoView({ block: "center" }); saveStores(); return true;
}
async function saveSettings() {
  const v = n => sheet.querySelector(`[data-f="${n}"]`).value.trim();
  if (v("sname")) addStore();
  await storeSaving; const stores = storeList();
  try { await call("settings", "PUT", { title: v("title"), owner: v("owner"), stores }); location.reload() }
  catch (e) { sheet.querySelector(".err").textContent = e.message }
}
/* drag ☰ to reorder stores (finger or mouse) */
let dragRow = null;
document.addEventListener("pointerdown", e => { const g = e.target.closest(".grip"); if (!g) return; e.preventDefault(); dragRow = g.closest(".srow"); dragRow.classList.add("dragging") });
document.addEventListener("pointermove", e => {
  if (!dragRow) return;
  const over = [...dragRow.parentNode.children].find(r => { const b = r.getBoundingClientRect(); return r !== dragRow && e.clientY >= b.top && e.clientY <= b.bottom });
  if (over) over[dragRow.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING ? "after" : "before"](dragRow);
});
["pointerup", "pointercancel"].forEach(n => document.addEventListener(n, () => { if (dragRow) { dragRow.classList.remove("dragging"); dragRow = null; saveStores() } }));
document.addEventListener("keydown", e => {
  const g = e.target.closest?.(".grip"); if (!g || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
  e.preventDefault(); const r = g.closest(".srow"), o = e.key === "ArrowUp" ? r.previousElementSibling : r.nextElementSibling;
  if (o) { o[e.key === "ArrowUp" ? "before" : "after"](r); g.focus(); saveStores() }
});
function shopAt(url, item) { const w = window.open(url.replace("%s", encodeURIComponent(item)), "_blank"); if (url.includes("heb.com")) setTimeout(() => { try { w && w.close() } catch {} }, 1500) }
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.shop != null) { const s = myStores()[0]; if (s) { shopAt(s.url, d.shop); b.textContent = "✓" } } // straight to the top store
  else if (b.hasAttribute("data-del")) { const r = b.closest(".srow"); if (confirm(`Remove ${r.dataset.name}?`)) { r.remove(); saveStores() } }
  else if (b.hasAttribute("data-addstore")) addStore();
  else if (b.hasAttribute("data-a2hs")) homeSheet();
  else if (b.hasAttribute("data-added")) { closeSheet(); store.set("noHome", true); document.querySelectorAll(".homebar, .howto").forEach(x => x.remove()) }
  else if (b.hasAttribute("data-nohome")) { store.set("noHome", true); b.closest(".homebar").remove() }
  else if (b.hasAttribute("data-add")) { pages = []; addSheet() }
  else if (b.hasAttribute("data-rmpage")) { pages.splice(+b.dataset.rmpage, 1); addSheet() }
  else if (b.hasAttribute("data-settings")) settingsSheet();
  else if (b.hasAttribute("data-close")) { if (posseAdded) done(""); else closeSheet() }
  else if (b.hasAttribute("data-pyes")) sharePosse(b);
  else if (b.hasAttribute("data-pno")) done(d.pno);
  else if (b.hasAttribute("data-posse")) posseSheet();
  else if (b.hasAttribute("data-padd")) answerPosse(b, true);
  else if (b.hasAttribute("data-pskip")) answerPosse(b, false);
  else if (b.hasAttribute("data-read")) readRecipe();
  else if (b.hasAttribute("data-takelink")) takeLink();
  else if (b.hasAttribute("data-addname")) addByName(b);
  else if (b.hasAttribute("data-help")) helpSheet();
  else if (b.hasAttribute("data-edit")) editor(current(), current().id);
  else if (b.hasAttribute("data-save")) saveRecipe(b);
  else if (b.hasAttribute("data-savesettings")) saveSettings();
  else if (b.hasAttribute("data-cancel")) { if (!dirty || confirm("Leave without saving?")) closeSheet() }
  else if (d.delrow != null) { // Cancel still brings it back; nothing is stored until Save
    collect(); const [g, k] = d.delrow.split(",").map(Number), [gone] = draft.groups[g].items.splice(k, 1);
    if (gone?.key) { // steps that showed this amount point at the twin line, or just name it
      const all = draft.groups.flatMap(x => x.items), twin = all.find(x => x.key && (x.name || "").toLowerCase() === (gone.name || "").toLowerCase());
      if (!all.some(x => x.key === gone.key)) draft.steps.forEach(s => { s.text = s.text.split("{" + gone.key + "}").join(twin ? "{" + twin.key + "}" : gone.short || gone.name || "") });
    }
    dirty = true; const y = sheet.scrollTop; drawEditor(); sheet.scrollTop = y }
  else if (d.adding != null) { collect(); draft.groups[d.adding].items.push({ name: "" }); dirty = true; drawEditor() }
  else if (b.hasAttribute("data-addstep")) { collect(); draft.steps.push({ title: "", text: "" }); dirty = true; drawEditor() }
  else if (b.hasAttribute("data-delete")) { if (confirm("Delete this recipe for good?")) call("recipes/" + editing, "DELETE").then(() => done("")).catch(err => alert(err.message)) }
});
document.addEventListener("input", e => { if (sheet.contains(e.target)) dirty = true });
document.addEventListener("change", e => {
  const t = e.target; if (t.type !== "file" || !t.files.length) return;
  if (t.hasAttribute("data-page")) addPages([...t.files]);
  else if (t.dataset.dish) dishPhoto(t.files[0], t.dataset.dish, t.closest("label"));
});
