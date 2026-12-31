// Language and small helpers. ?lang=en|ru|uz wins, then the last choice, then English.
const LANGS = ["en", "ru", "uz"];
let lang = new URLSearchParams(location.search).get("lang");
if (!LANGS.includes(lang)) try { lang = localStorage.getItem("lang"); } catch {}
if (!LANGS.includes(lang)) lang = "en";
let facts = {}; // measured numbers from model/report.json, used as {name} or {name:digits} in the texts

const $ = (query, root = document) => root.querySelector(query);
const $$ = (query, root = document) => [...root.querySelectorAll(query)];
const num = (value, digits = 0) => value.toLocaleString(lang === "en" ? "en-US" : "ru-RU",
  { minimumFractionDigits: digits, maximumFractionDigits: digits });
const fill = (text, vars) => text.replace(/\{(\w+)(?::(\d))?\}/g, (all, key, digits) => {
  const value = { ...facts, ...vars }[key];
  return typeof value === "number" ? num(value, +(digits || 0)) : value ?? all;
});
const t = (key, vars) => fill(TEXT[lang][key] ?? key, vars);

async function api(path, body) {
  const reply = await fetch(path, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await reply.json().catch(() => ({}));
  if (!reply.ok) throw new Error(typeof data.detail === "string" ? data.detail : "bad_input");
  return data;
}

function drawTexts() {
  document.documentElement.lang = lang;
  document.title = t("title");
  $$("[data-t]").forEach(e => e.innerHTML = t(e.dataset.t));
  $$("[data-aria]").forEach(e => e.setAttribute("aria-label", t(e.dataset.aria)));
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $("#notes").innerHTML = TEXT[lang].notes.map(([head, body]) => `<h3>${head}</h3>${fill(body)}`).join("");
}

// Call once: loads the numbers, draws the texts, then runs the page's own draw() now and after every language change.
async function start(draw) {
  const report = await api("api/report");
  facts = report.facts;
  $$("[data-lang]").forEach(b => b.onclick = () => {
    lang = b.dataset.lang;
    try { localStorage.setItem("lang", lang); } catch {}
    const url = new URL(location); url.searchParams.set("lang", lang); history.replaceState(null, "", url);
    drawTexts(); draw(report);
  });
  const sheet = $("#details");
  $("#more").onclick = () => { sheet.showModal(); sheet.scrollTop = 0; };
  sheet.onclick = e => { if (e.target === sheet || e.target.closest("[data-close]")) sheet.close(); };
  drawTexts(); draw(report);
}
