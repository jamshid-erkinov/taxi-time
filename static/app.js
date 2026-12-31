const form = $("#form"), f = form.elements, map = $("#map");
const VIEWS = { manhattan: [-60, -190, 270, 362], city: [-120, -415, 730, 830] };
let zones, weekday = 4, view = "manhattan", next = "start", turn = 0;
const zone = id => zones.find(z => z.id === +id);

function frame() {
  const [x, y, w, h] = VIEWS[view], box = map.getBoundingClientRect(), side = Math.max(h, w * box.height / box.width);
  map.setAttribute("viewBox", `${x + w / 2 - side * box.width / box.height / 2} ${y + h / 2 - side / 2} ${side * box.width / box.height} ${side}`);
  $("#zoom").textContent = t(view === "city" ? "manhattan" : "city");
  return side / box.height; // map units in one pixel
}

function drawMap() {
  const px = frame(), a = zone(f.start.value), b = zone(f.end.value), r = 11 * px;
  $$("#zones path").forEach(p => p.setAttribute("class", +p.dataset.id === b.id ? "b" : +p.dataset.id === a.id ? "a" : ""));
  const pin = (z, name, color) => `<g><circle cx="${z.x}" cy="${z.y}" r="${r}" fill="${color}"/><text transform="translate(${z.x} ${z.y}) scale(${r * 1.5})" fill="#111">${name}</text></g>`;
  $("#route").innerHTML = `<path d="M${a.x} ${a.y}L${b.x} ${b.y}"/>` + pin(a, "A", "#ffc700") + pin(b, "B", "#fff");
  $("#tap").textContent = t(next === "start" ? "tap_a" : "tap_b");
}

async function update() {
  drawMap();
  const mine = ++turn, hour = +f.hour.value;
  $("output", form).textContent = `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 ? "30" : "00"}`;
  $("#days").innerHTML = t("days").split(" ").map((d, i) => `<button type="button" value="${i}" aria-pressed="${i === weekday}">${d}</button>`).join("");
  const r = await api("api/predict", { start: +f.start.value, end: +f.end.value, hour, weekday });
  if (mine !== turn) return;
  $("#minutes").textContent = t("minutes", { n: num(r.minutes) });
  $("#range").textContent = t(r.known ? "range" : "rare", { low: num(r.low), high: num(r.high), km: num(r.km, 1) });
  const top = Math.max(...r.day);
  $("#day").innerHTML = r.day.map((m, h) => `<rect class="${h === Math.floor(hour) ? "on" : ""}" x="${h * 10 + 1}" width="8" y="${44 - m / top * 44}" height="${m / top * 44}" rx="1.500"/>`).join("");
}

// A tap chooses the zone under the finger, first A, then B.
map.onclick = e => {
  let id = e.target.dataset?.id;
  if (!id) { // between the zones: take the nearest centre
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(map.getScreenCTM().inverse());
    id = zones.reduce((best, z) => { const d = Math.hypot(z.x - p.x, z.y - p.y); return d < best[0] ? [d, z.id] : best; }, [1e9])[1];
  }
  f[next].value = id; next = next === "start" ? "end" : "start"; update();
};
$("#zoom").onclick = () => { view = view === "city" ? "manhattan" : "city"; drawMap(); };
$("#days").onclick = e => { if (e.target.value) { weekday = +e.target.value; update(); $(`#days [value="${weekday}"]`).focus(); } };
form.oninput = e => { // show the whole city when the new place is outside the Manhattan view
  if (e.target.tagName === "SELECT" && zone(e.target.value).borough !== "Manhattan") view = "city";
  update();
};
form.onsubmit = e => e.preventDefault();
addEventListener("resize", () => zones && drawMap());
start(async () => {
  if (!zones) {
    zones = await fetch("zones.json").then(r => r.json());
    $("#zones").innerHTML = zones.map(z => `<path data-id="${z.id}" d="${z.path}"><title>${z.name}</title></path>`).join("");
    const groups = ["Manhattan", "Queens", "Brooklyn", "Bronx", "Staten Island"].map(b => `<optgroup label="${b}">${zones.filter(z => z.borough === b).map(z => `<option value="${z.id}">${z.name}</option>`).join("")}</optgroup>`).join("");
    f.start.innerHTML = f.end.innerHTML = groups; f.start.value = 230; f.end.value = 87;
  }
  update();
});
