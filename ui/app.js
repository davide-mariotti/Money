"use strict";
// Money's window. It draws the pages app.py builds and sends back every choice and click through pywebview's bridge,
// a direct call into Python in this same process: no server, no network.

let api, page = "", params = {}, running = null, queued = null;
const VALUES = {};  // widget values per page: coming back to a page keeps its choices
const UI = {};  // open tab / expander, per page
const main = document.getElementById("main");
const dark = matchMedia("(prefers-color-scheme: dark)");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const vals = () => VALUES[page] || (VALUES[page] = {});

function go(p, q) {
  if (p !== page || JSON.stringify(q || {}) !== JSON.stringify(params)) main.scrollTop = 0;
  page = p; params = q || {};
  return draw();
}

// one render at a time; a change made meanwhile runs right after (only the last one)
function draw(event) {
  if (running) { queued = { event }; return running; }
  document.body.classList.add("busy");
  running = (async () => {
    try {
      const r = JSON.parse(await api.render(page, params, vals(), event || null, dark.matches));
      page = r.page; params = r.params; VALUES[page] = r.values;
      document.title = `${r.title} · Money`;
      nav(r.nav);
      const top = main.scrollTop, box = el("div", "page");
      build(r.items, box);
      main.replaceChildren(box);
      main.scrollTop = top;
      charts(box);
    } catch (e) {
      main.replaceChildren(el("div", "page", `<div class="note error"><span class="ms">error</span><pre>${esc(e && e.message || e)}</pre></div>`));
    } finally {
      running = null;
      document.body.classList.remove("busy");
      if (queued) { const q = queued; queued = null; draw(q.event); }
    }
  })();
  return running;
}

function nav(groups) {
  document.getElementById("nav").innerHTML = groups.map(([g, items]) => (g ? `<h6>${esc(g)}</h6>` : "") + items.map(([url, title, icon]) =>
    `<a href="${url || "./"}" class="${url === page ? "on" : ""}"><span class="ms">${icon}</span>${esc(title)}</a>`).join("")).join("");
}

function build(items, parent) {
  for (const it of items) {
    const make = KINDS[it.t];
    if (make) make(it, parent);
  }
}

const KINDS = {
  html(it, p) { p.insertAdjacentHTML("beforeend", it.html); },
  cols(it, p) {
    const row = el("div", "cols" + (it.align ? " " + it.align : ""));
    row.style.gridTemplateColumns = it.w.map(w => `minmax(0, ${w}fr)`).join(" ");
    build(it.items, row); p.append(row);
  },
  col(it, p) { const c = el("div", "col"); build(it.items, c); p.append(c); },
  box(it, p) { p.append(sized(it, el("div", "box"))); },
  card(it, p) { p.append(sized(it, el("div", "card"))); },
  tabs(it, p) {
    const id = `${page}:${it.labels.join("|").replace(/\(\d+\)/g, "")}`, on = UI[id] || 0;
    const wrap = el("div", "tabs"), heads = el("div", "heads");
    const panes = it.items.map((t, i) => { const pane = el("div", "tab"); pane.hidden = i !== on; build(t.items, pane); return pane; });
    it.labels.forEach((l, i) => {
      const b = el("button", i === on ? "on" : "", l);
      b.onclick = () => {
        UI[id] = i;
        heads.querySelectorAll("button").forEach((x, j) => x.classList.toggle("on", j === i));
        panes.forEach((x, j) => { x.hidden = j !== i; });
        charts(panes[i]);
      };
      heads.append(b);
    });
    wrap.append(heads, ...panes); p.append(wrap);
  },
  details(it, p) {
    const id = `${page}:${it.label}`, d = el("details", "", `<summary>${it.label}</summary>`), body = el("div");
    d.open = !!UI[id]; d.ontoggle = () => { UI[id] = d.open; charts(body); };
    build(it.items, body); d.append(body); p.append(d);
  },
  chart(it, p) { const c = el("div", "chart"); c.style.height = it.h + "px"; c.fig = it.fig; p.append(c); },
  pills(it, p) {
    const box = el("div", "pills");
    for (const [id, label] of it.opts) {
      const b = el("button", id === it.value ? "on" : "", esc(label));
      b.onclick = () => { vals()[it.key] = id; draw(); };
      box.append(b);
    }
    p.append(box);
  },
  select(it, p) {
    const s = el("select", "", it.opts.map(([id, l]) => `<option value="${esc(id)}"${id === it.value ? " selected" : ""}>${esc(l)}</option>`).join(""));
    s.onchange = () => { vals()[it.key] = s.value; draw(); };
    p.append(s);
  },
  input(it, p) {
    const f = el("div", "field", it.icon ? `<span class="ms">${it.icon}</span>` : "");
    const i = el("input");
    i.type = it.kind; i.value = it.value == null ? "" : it.value; i.placeholder = it.placeholder || "";
    i.title = it.label;
    if (it.min != null) i.min = it.min;
    if (it.step != null) i.step = it.step;
    if (it.kind !== "text" || it.placeholder === "") i.setAttribute("aria-label", it.label);
    i.onchange = () => { vals()[it.key] = i.value; draw(); };
    f.append(i);
    if (it.kind === "date" || it.kind === "number") { const w = el("div"); w.append(el("label", "lab", esc(it.label)), f); p.append(w); }
    else p.append(f);
  },
  button(it, p) {
    const b = el("button", "btn" + (it.primary ? " primary" : ""), (it.icon ? `<span class="ms">${it.icon}</span>` : "") + esc(it.label));
    b.disabled = it.disabled;
    b.onclick = () => draw(it.key);
    p.append(b);
  },
  editor: editor,
  drop(it, p) {
    const d = el("div", "drop", `<span class="ms">upload_file</span><b>Trascina qui i tuoi file, o clicca per sceglierli</b>
      <span class="hint">PDF e CSV: estratti conto e carte, export PayPal e Revolut, bollette, buste paga</span>`);
    d.onclick = () => importing(() => api.import_files(null));
    p.append(d);
  },
};

function sized(it, box) {
  if (it.h) { box.style.height = it.h + "px"; box.classList.add("scroll"); }
  build(it.items, box);
  return box;
}

// Plotly draws only visible charts with their real width: hidden tabs are drawn when opened
function charts(root) {
  for (const c of root.querySelectorAll(".chart")) {
    if (!c.fig || !c.offsetWidth || !window.Plotly) continue;
    window.Plotly.newPlot(c, c.fig.data, c.fig.layout, { displayModeBar: false, responsive: true });
    c.fig = null;
  }
}

// Editable table. Fixed rows: the edits are kept per row id; dynamic tables (rows can be added and removed): the whole list.
function editor(it, p) {
  const v = vals(), wrap = el("div", "box");
  const st = v[it.key] || (v[it.key] = it.dynamic ? { rows: it.rows.map(r => ({ ...r })) } : { edits: {} });
  const rows = it.dynamic ? st.rows : it.rows;
  const lists = it.cols.filter(c => c[2] === "select").map(c =>
    `<datalist id="dl-${it.key}-${c[0]}">${c[3].map(o => `<option value="${esc(o)}">`).join("")}</datalist>`).join("");
  const table = el("div", "table editor");
  if (it.h) table.style.maxHeight = it.h + "px";
  const paint = () => {
    table.innerHTML = lists + `<table><thead><tr>${it.cols.map(c => `<th>${esc(c[1])}</th>`).join("")}${it.dynamic ? "<th></th>" : ""}</tr></thead><tbody></tbody></table>`;
    const body = table.querySelector("tbody");
    rows.forEach((r, i) => {
      const tr = el("tr");
      for (const [field, , kind] of it.cols) {
        const td = el("td");
        if (kind === "ro") { td.textContent = r[field] == null ? "" : r[field]; td.title = td.textContent; }
        else {
          const inp = el("input");
          if (kind === "select") inp.setAttribute("list", `dl-${it.key}-${field}`);
          if (kind === "number") { inp.type = "number"; inp.min = 0; }
          const edited = !it.dynamic && st.edits[r[it.id]] && field in st.edits[r[it.id]];
          inp.value = (edited ? st.edits[r[it.id]][field] : r[field]) ?? "";
          if (edited) inp.classList.add("changed");
          inp.onchange = () => {
            const val = kind === "number" ? (inp.value === "" ? null : Number(inp.value)) : (inp.value || null);
            if (it.dynamic) r[field] = val;
            else { (st.edits[r[it.id]] || (st.edits[r[it.id]] = {}))[field] = val; inp.classList.add("changed"); }
          };
          td.append(inp);
        }
        tr.append(td);
      }
      if (it.dynamic) {
        const x = el("button", "x", '<span class="ms">close</span>');
        x.title = "Togli la riga"; x.onclick = () => { rows.splice(i, 1); paint(); };
        const td = el("td"); td.append(x); tr.append(td);
      }
      body.append(tr);
    });
  };
  paint();
  wrap.append(table);
  if (it.dynamic) {
    const add = el("button", "btn add", '<span class="ms">add</span>Aggiungi una riga');
    add.onclick = () => { rows.push(Object.fromEntries(it.cols.map(c => [c[0], null]))); paint(); table.scrollTop = table.scrollHeight; };
    wrap.append(add);
  }
  p.append(wrap);
}

// links drawn by app.py: pages of Money (with their ?parameters); web links open in the browser (pywebview does it)
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a || /^https?:/.test(a.getAttribute("href"))) return;
  e.preventDefault();
  const u = new URL(a.getAttribute("href"), "money://app/");
  go(u.pathname.replace(/^\/+/, "").replace(/^\.\//, ""), Object.fromEntries(u.searchParams));
});

// files dropped anywhere on the window: read here, filed by Python
async function importing(call) {
  document.body.classList.add("busy");
  try { await call(); } finally { if (page !== "importa") await go("importa"); else await draw(); }
}
const read = f => new Promise((ok, ko) => {
  const r = new FileReader();
  r.onload = () => ok({ name: f.name, data: String(r.result).split(",")[1] || "", modified: f.lastModified });
  r.onerror = () => ko(r.error);
  r.readAsDataURL(f);
});
let depth = 0;
const dragging = on => document.body.classList.toggle("dragging", on);
addEventListener("dragenter", e => { e.preventDefault(); depth++; dragging(true); });
addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; dragging(false); } });
addEventListener("dragover", e => e.preventDefault());  // without it WebView2 opens the file instead
addEventListener("drop", e => {
  e.preventDefault(); depth = 0; dragging(false);
  const files = [...e.dataTransfer.files];
  if (files.length && api) importing(async () => api.import_files(await Promise.all(files.map(read))));
});

dark.addEventListener("change", () => draw());

async function start() {
  if (api) return;
  api = window.pywebview.api;
  const init = await api.init();
  await new Promise(ok => {  // Plotly comes with the plotly package: no copy of it in this folder, no download
    const s = document.createElement("script");
    s.src = init.plotly; s.onload = ok; s.onerror = ok;  // without charts the pages still work
    document.head.append(s);
  });
  await draw();
}

if (window.pywebview && window.pywebview.api) start();
else addEventListener("pywebviewready", start);
