import os
root=os.path.dirname(os.path.abspath(__file__))
t=open(root+"/../_src/template.html",encoding="utf-8").read()
def rep(a,b,n=1):
    global t
    c=t.count(a)
    assert c==n,(a,c)
    t=t.replace(a,b)
rep("<title>Pauly's Recipe Book</title>",'<title>__TITLE__</title><meta name="apple-mobile-web-app-title" content="__TITLE__"><!--META-->')
rep('const RECIPES = /*RECIPES*/;','const RECIPES = /*RECIPES*/;\nconst CFG = /*CFG*/;')
rep('localStorage.getItem(k)','localStorage.getItem((CFG.slug || "") + ":" + k)')
rep('localStorage.setItem(k,','localStorage.setItem((CFG.slug || "") + ":" + k,')
rep('L.push("", "Source: " + r.source, "From Pauly\'s Recipe Book");','L.push("", "Source: " + r.source, "From " + CFG.title);')
rep('"   ·   From Pauly\'s Recipe Book"','"   ·   From " + CFG.title')
rep('const BOOK_URL = "/*SITE*/";\nfunction linkFor(r) { return BOOK_URL + "r/" + r.id + "/" }','const BOOK_URL = location.origin + "/b/" + CFG.slug;\nfunction linkFor(r) { return location.origin + "/r/" + r.pid }')
rep('<h1>Pauly\'s Recipe Book</h1></div>','<h1>${esc(CFG.title)}</h1></div>')
rep('    <div class="chips">','    ${CFG.readOnly ? "" : homeBar()}\n    <div class="top-acts"><button class="big main" data-add>＋ Add a recipe</button><button class="big" data-settings>My Stores</button></div>\n    ${CFG.readOnly ? "" : `<div class="top-acts"><button class="big" data-help>❓ How to use this</button></div>`}\n    <div class="chips">')
rep('<p class="howto">To add a recipe, send Claude a screenshot or PDF in this project and ask to add it to the recipe book.</p>','${CFG.readOnly || onHomeScreen() || store.get("noHome", false) ? "" : `<p class="howto"><button class="big" data-a2hs>Add to Mobile Home Screen (optional)</button></p>`}')
rep('"No recipes match that search."','(RECIPES.length ? "No recipes match that search." : "Your cookbook is empty. Tap Add a recipe to start.")')
old='${IOS ? `<button class="heb" type="button" data-heb="${esc(i.name)}" aria-label="Find ${esc(i.name)} at H-E-B" title="Find at H-E-B">🛒</button>` : ""}'
rep(old,'${CFG.readOnly ? "" : storeBtn(i.name)}',2)
a=t.index('document.addEventListener("click", e => { const a = e.target.closest("button.heb")'); b=t.index('document.addEventListener("click", e => {\n  const t = e.target.closest("button")')
t=t[:a]+t[b:]
rep('<p class="credit">Photo: ${esc(r.source)}</p>','')
rep('${sharedView() ? "" : `<button class="back" data-home>← All recipes</button>`}','${sharedView() ? addBar() : `<button class="back" data-home>← All recipes</button>`}')
rep('navigator.share({ url: linkFor(r) })','navigator.share({ text: "Exclusively for Pauly’s Recipe Posse: " + r.title + ". Add it to your cookbook with one click.", url: linkFor(r) })')
rep('<header class="r-head">','${CFG.readOnly ? "" : `<div class="top-acts"><label class="big">📷 ${r.image ? "Change photo" : "Add photo"}<input type="file" accept="image/*" data-dish="${r.id}" hidden></label><button class="big" data-edit>✏️ Modify recipe</button></div>`}\n    <header class="r-head">')
a=t.index('<button class="sharebtn" data-share'); b=t.index('<button class="cookbtn" data-cook="0">')
t=t[:a]+'${CFG.readOnly ? "" : `'+t[a:b].rstrip()+'`}\n      '+t[b:]
rep('function sharedView() { return location.hash.startsWith("#s/") }','function sharedView() { return CFG.readOnly }')
rep('function current() { const h = location.hash.slice(1).replace(/^s\\//, "");','function current() { const h = CFG.open || location.hash.slice(1);')
rep('if (u === "g" && q >= 1000)','if (!["g","kg","ml","l"].includes(u)) return frac(q) + " " + u;\n  if (u === "g" && q >= 1000)')
rep('<div><span class="label">${RECIPES.length} recipe${RECIPES.length === 1 ? "" : "s"}</span><h1>${esc(CFG.title)}</h1></div>',
    '<div class="who"><img src="/img/icon-v4" alt=""><div><span class="label">${RECIPES.length} recipe${RECIPES.length === 1 ? "" : "s"}</span><h1>${esc(CFG.title)}</h1></div></div>')
rep('.masthead h1 { font-size: clamp(30px, 6vw, 44px) }',
    '.masthead h1 { font-size: clamp(30px, 6vw, 44px) }\n.who { display: flex; align-items: center; gap: 14px; min-width: 0 }\n.who img { flex: none; width: calc(clamp(30px, 6vw, 44px) * 1.2 + 22px); aspect-ratio: 1; border-radius: 14px }\n.who div { min-width: 0 }')
rep('data-settings>My Stores</button></div>',
    'data-settings>My Stores</button>${CFG.readOnly ? "" : `<button class="big" data-help>❓ How to use this</button>`}</div>')
rep('\n    ${CFG.readOnly ? "" : `<div class="top-acts"><button class="big" data-help>❓ How to use this</button></div>`}', '')
rep('.join(" ")).toLowerCase().includes(q)));',
    '.join(" ")).toLowerCase().includes(q)))\n    .sort((a, b) => cats.indexOf(a.category) - cats.indexOf(b.category) || a.title.localeCompare(b.title));')
rep('const cats = ["All", WK, ...new Set(RECIPES.map(r => r.category))];',
    'const cats = ["All", FAV, NEW, WK, ...new Set(RECIPES.map(r => r.category))];\n  const latest = RECIPES.slice(-10).reverse(); // newest first')
rep('(filter === "All" || (filter === WK ? week.includes(r.id) : r.category === filter)) &&',
    '(filter === "All" || (filter === FAV ? r.fav : filter === NEW ? latest.includes(r) : filter === WK ? week.includes(r.id) : r.category === filter)) &&')
rep('.sort((a, b) => cats.indexOf(a.category) - cats.indexOf(b.category) || a.title.localeCompare(b.title));',
    '.sort((a, b) => filter === NEW ? latest.indexOf(a) - latest.indexOf(b) : cats.indexOf(a.category) - cats.indexOf(b.category) || a.title.localeCompare(b.title));')
rep('<span class="label">${esc(r.category)}</span>\n        <h2>',
    '<span class="label">${esc(r.category)}${r.fav && !CFG.readOnly ? " ♥" : ""}</span>\n        <h2>')
rep('(RECIPES.length ? "No recipes match that search." :',
    '(filter === FAV && !RECIPES.some(r => r.fav) ? "No favorites yet. Open a recipe and tap ♡ Favorite." : RECIPES.length ? "No recipes match that search." :')
rep('<button class="sharebtn" data-week ',
    '<button class="sharebtn" data-fav aria-pressed="${!!r.fav}">${r.fav ? "♥" : "♡"} Favorite</button>\n      <button class="sharebtn" data-week ')
rep('else if (t.hasAttribute("data-closecook")) closeCook();',
    'else if (t.hasAttribute("data-closecook")) closeCook();\n  else if (t.hasAttribute("data-fav")) toggleFav(r, t);')
rep('let weekMsg = "";',
    'let weekMsg = "";\nconst FAV = "♥ Favorites", NEW = "New";\nasync function toggleFav(r, b) { // saved in the cookbook, so it shows on every device\n  const paint = on => { r.fav = on; b.setAttribute("aria-pressed", on); b.textContent = (on ? "♥" : "♡") + " Favorite" };\n  paint(!r.fav);\n  try { await call("recipes/" + r.id + "/fav", "POST", { on: r.fav }) } catch { paint(!r.fav); alert("That did not save. Please try again.") }\n}')
rep('${r.image ? `<img class="hero" src="${r.image}" alt="${esc(r.title)}">` : ""}\n    ${CFG.readOnly ? "" : `<div class="top-acts"><label class="big">📷 ${r.image ? "Change photo" : "Add photo"}<input type="file" accept="image/*" data-dish="${r.id}" hidden></label><button class="big" data-edit>✏️ Modify recipe</button></div>`}',
    '${CFG.readOnly ? "" : `<div class="top-acts pair"><label class="big">📷 ${r.image ? "Change photo" : "Add photo"}<input type="file" accept="image/*" data-dish="${r.id}" hidden></label><button class="big" data-edit>✏️ Modify recipe</button></div>`}\n    ${r.image ? `<img class="hero" src="${r.image}" alt="${esc(r.title)}">` : ""}')
rep('${CFG.readOnly ? "" : homeBar()}',
    '${posseBar()}\n    ${CFG.readOnly ? "" : homeBar()}')
rep('.hero { width: 100%; max-width: 100%; aspect-ratio: 16 / 9; max-height: 440px; object-fit: cover;',
    '.hero { width: 100%; max-width: 100%; height: auto; max-height: 75vh; object-fit: contain;')
rep('url: linkFor(r) }).catch(',
    'url: linkFor(r) }).then(closeShare).catch(')
rep('await navigator.share({ files: [file], title: r.title }); shareMsg("PDF ready to send."); return }',
    'await navigator.share({ files: [file], title: r.title }); closeShare(); return }')
rep('function sendLink(r) {',
    'function closeShare() { // once sent, put the panel away\n  shareOpen = false; shareMsg("");\n  const p = $("#share-panel"), b = document.querySelector("[data-share]");\n  if (p) p.hidden = true; if (b) b.setAttribute("aria-expanded", false);\n}\nfunction sendLink(r) {')
css='''.pg { margin: 0 0 16px }
.pg figcaption { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px }
.pg img { width: 100%; height: auto; display: block; border: 1px solid var(--sunk); border-radius: 12px }
.homebar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 12px }
.nothanks { border: 0; background: none; color: var(--muted); text-decoration: underline; font: inherit; padding: 10px; cursor: pointer }
.shareicon { width: 72px; height: 72px; margin: 8px 0; color: #0a7aff }
.steps { font-size: 18px; display: grid; gap: 16px; padding-left: 22px }
.srow { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 4px 0; border-bottom: 1px solid var(--line) }
.sname { flex: 1; padding: 10px 0 }
.del { border: 0; background: none; font-size: 20px; padding: 6px 14px; color: var(--muted); cursor: pointer }
.grip { touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; font-size: 22px; padding: 6px 14px; color: var(--muted) }
.srow.dragging { background: var(--accent-soft) }
.posse { display: grid; gap: 8px; margin-bottom: 18px; padding: 14px; background: var(--accent-soft); border-radius: 14px }
.posse p { margin: 0 }
#take-msg:empty { display: none }
#take-msg { display: grid; gap: 8px; font-size: 16px }
#take-msg input { display: block; width: 100%; font-size: 18px; padding: 10px; margin-top: 4px; border-radius: 10px; border: 1px solid var(--line) }
.top-acts { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px }
.big { display: flex; align-items: center; justify-content: center; min-height: 52px; padding: 12px 18px; border: 1px solid var(--line); background: var(--surface); border-radius: 12px; font-weight: 700; font-size: 17px; cursor: pointer }
.big.main { background: var(--accent); color: var(--on-accent); border-color: var(--accent) }
.big.danger { color: var(--warm) }
.top-acts.pair { flex-wrap: nowrap }
.pair .big { flex: 1; padding: 12px 6px; font-size: 15px; text-align: center }
.sheet { position: fixed; inset: 0; z-index: 40; background: var(--bg); overflow-y: auto; padding: calc(env(safe-area-inset-top, 0px) + 16px) 16px calc(env(safe-area-inset-bottom, 0px) + 40px) }
.sheet-in { max-width: 640px; margin: 0 auto; display: grid; gap: 12px }
.sheet p { margin: 0 }
.sheet input, .sheet select, .sheet textarea { font: inherit; font-size: 17px; color: var(--fg); background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 10px; width: 100%; min-width: 0 }
.f { display: grid; gap: 4px; font-weight: 600 }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: end }
.ingrow { display: grid; grid-template-columns: 62px 62px minmax(0, 1fr) 40px; gap: 6px }
.ingrow .rm { padding: 0; min-width: 0; font-size: 18px; color: var(--warm); background: none; border: 1px solid var(--line); border-radius: 8px; cursor: pointer }
.steprow { display: grid; gap: 6px }
.small { justify-self: start; border: 0; background: none; color: var(--accent); font-weight: 700; padding: 6px 0 }
.check { display: flex; gap: 12px; align-items: center; font-size: 17px; min-height: 36px }
.sheet .check input { width: 22px; height: 22px }
.err { color: var(--warm); font-weight: 700 }
.hint { color: var(--muted); font-size: 14px }
.spin { width: 48px; height: 48px; border-radius: 50%; border: 5px solid var(--line); border-top-color: var(--accent); animation: sp 1s linear infinite }
@keyframes sp { to { transform: rotate(360deg) } }
@media (prefers-reduced-motion: reduce)'''
rep('@media (prefers-reduced-motion: reduce)',css)
rep('\nroute();\n</script>','\n'+open(root+"/addon.js",encoding="utf-8").read()+'route();\n</script>')
rep('<img class="ph" src=', '<img class="ph" loading="lazy" decoding="async" src=')  # photos load as you scroll
rep('<title>__TITLE__</title><meta name="apple-mobile-web-app-title" content="__TITLE__">','<title>My Cookbook</title><meta name="apple-mobile-web-app-title" content="My Cookbook">')  # short so it fits under the Home Screen icon
open(root+"/app.html","w",encoding="utf-8").write(t)
print("ok",len(t))
