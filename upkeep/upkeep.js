// shortcut: months are set for four-season climates (Michigan); add a "mild winters" switch if southern hosts ask.
// Loops form endpoint (Loops → Forms → Settings). Empty = the email box stays hidden.
const LOOPS_FORM = "https://app.loops.so/api/newsletter-form/cmxnd20pr05w20kvt9howmvkj";
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

// Month (0-11) for each yearly task, keyed "Type|task". Anything missing lands in its type's default month below.
const WHEN = {
  "Thermostat|Replace batteries":2, "Thermostat|Calibrate temperature reading":2,
  "Smoke Detector|Replace batteries":2, "CO Detector|Replace batteries":2,
  "Sump Pump|Clean sump pit":2, "Sump Pump|Replace backup battery":2, "Hot Tub|Replace the filter":2,
  "Gutters|Clean gutters (spring)":3, "Gutters|Clean gutters (fall)":10, "Gutters|Inspect for sagging/leaks":10,
  "Irrigation System|Spring system startup":4, "Irrigation System|Winterize irrigation system":9,
  "Deck/Patio|Seal or stain wood surfaces":5, "Fence|Treat or seal wood fence":5, "Driveway|Inspect and seal cracks":5,
  "Driveway|Power wash driveway":4, "Air Purifier|Replace HEPA filter":4, "Ceiling Fan|Tighten screws and balance blades":5,
  "Window/Door|Clean tracks and lubricate":4, "Window/Door|Inspect seals and caulking":7, "Window/Door|Schedule annual inspection":7,
  "Window/Door|Check and replace weatherstripping":8, "Humidifier|Replace water panel/evaporator pad":9,
  "Water Heater|Inspect anode rod":0, "Hot Tub|Check the cover and straps":9,
};
const DEFAULT_MONTH = {
  "Central Air Conditioner":3, "Heat Pump":3, "Mini-Split":3, "Generator":3, "Roof":3,
  "Furnace":8, "Boiler":8, "Fireplace":8,
  "Refrigerator":11, "Oven/Range":0, "Microwave":0, "Electrical Panel":0,
  "Water Heater":1, "Water Softener":1, "Water Filter":1, "Dishwasher":1, "Washing Machine":1, "Garbage Disposal":1,
  "Deck/Patio":4, "Solar Panels":4, "Garage Door":4, "Fence":5, "EV Charger":5, "Dryer":6,
};

const GROUPS = [
  ["Heating & cooling", ["Furnace","Central Air Conditioner","Heat Pump","Boiler","Mini-Split","Thermostat","Humidifier","Air Purifier","Fireplace","Ceiling Fan"]],
  ["Water", ["Water Heater","Water Softener","Water Filter","Sump Pump","Garbage Disposal","Hot Tub"]],
  ["Kitchen & laundry", ["Refrigerator","Dishwasher","Oven/Range","Microwave","Washing Machine","Dryer"]],
  ["Outside", ["Roof","Gutters","Deck/Patio","Fence","Driveway","Garage Door","Irrigation System","Window/Door"]],
  ["Safety & power", ["Smoke Detector","CO Detector","Electrical Panel","Generator","Solar Panels","EV Charger"]],
];
const LABEL = { "Central Air Conditioner":"Central AC", "Irrigation System":"Sprinklers", "Window/Door":"Windows & doors", "Oven/Range":"Oven / range", "Deck/Patio":"Deck / patio" };
const PRESETS = {
  cabin: ["Furnace","Thermostat","Fireplace","Ceiling Fan","Water Heater","Water Softener","Sump Pump","Hot Tub","Refrigerator","Dishwasher","Oven/Range","Microwave","Washing Machine","Dryer","Roof","Gutters","Deck/Patio","Window/Door","Smoke Detector","CO Detector","Electrical Panel"],
  condo: ["Heat Pump","Thermostat","Water Heater","Garbage Disposal","Refrigerator","Dishwasher","Oven/Range","Microwave","Washing Machine","Dryer","Window/Door","Smoke Detector","CO Detector"],
  house: ["Furnace","Central Air Conditioner","Thermostat","Humidifier","Water Heater","Sump Pump","Garbage Disposal","Refrigerator","Dishwasher","Oven/Range","Microwave","Washing Machine","Dryer","Roof","Gutters","Deck/Patio","Driveway","Garage Door","Window/Door","Smoke Detector","CO Detector","Electrical Panel"],
};

const ALL = GROUPS.flatMap(g => g[1]);
const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" })[c]);
let picked = new Set();

// The month(s) a task falls in: every month, every quarter, or one month a year.
function monthsFor(type, task, freq) {
  if (freq === "monthly") return "every";
  if (freq === "quarterly") return [0, 3, 6, 9];
  return [WHEN[type + "|" + task] ?? DEFAULT_MONTH[type] ?? 4];
}

function build() {
  const every = new Map(), months = MONTHS.map(() => []);
  let jobs = 0;
  for (const type of ALL) {
    if (!picked.has(type)) continue;
    for (const [task, freq, hint] of DATA[type] || []) {
      const m = monthsFor(type, task, freq);
      if (m === "every") {
        // Same task on several appliances (air filter on furnace + AC) shows once, listing both.
        if (!every.has(task)) every.set(task, []);
        every.get(task).push(LABEL[type] || type);
        jobs += 12;
      } else {
        m.forEach(i => months[i].push({ task, type: LABEL[type] || type, hint }));
        jobs += m.length;
      }
    }
  }
  return { every, months, jobs };
}

function render() {
  const { every, months, jobs } = build();
  const name = $("name").value.trim();
  $("title").textContent = name ? name + "'s year" : "Your year";
  $("sum").textContent = picked.size
    ? `${picked.size} things to look after · about ${jobs} jobs a year, ${Math.round(jobs / 12)} a month`
    : "Tick a few things above, or start from a cabin, condo or house.";
  $("every").innerHTML = every.size ? `<h3>Every month</h3><ul>${[...every].map(([t, on]) =>
    `<li><b>${esc(t)}</b><span>${esc(on.join(", "))}</span></li>`).join("")}</ul>` : "";
  const now = new Date().getMonth();
  $("months").innerHTML = months.map((list, i) => `<li class="${i === now ? "now" : ""}">
    <h3>${MONTHS[i]}${i === now ? " <small>now</small>" : ""}</h3>
    ${list.length ? `<ul>${list.map(j => `<li title="${esc(j.hint || "")}"><b>${esc(j.task)}</b><span>${esc(j.type)}</span></li>`).join("")}</ul>`
      : `<p class="quiet">${picked.size ? "Just the monthly ones." : ""}</p>`}</li>`).join("");
  // Selections live in the URL so a calendar can be shared or linked from a post.
  const q = new URLSearchParams();
  if (picked.size) q.set("has", [...picked].map(t => ALL.indexOf(t)).join("."));
  if (name) q.set("name", name);
  history.replaceState(null, "", q.toString() ? "?" + q : location.pathname);
}

function drawChips() {
  $("groups").innerHTML = GROUPS.map(([g, types]) => `<fieldset><legend>${g}</legend>${types.map(t =>
    `<label class="chip"><input type="checkbox" value="${esc(t)}"${picked.has(t) ? " checked" : ""}><span>${esc(LABEL[t] || t)}</span></label>`).join("")}</fieldset>`).join("");
}

$("groups").addEventListener("change", e => { e.target.checked ? picked.add(e.target.value) : picked.delete(e.target.value); render(); });
document.querySelector(".presets").addEventListener("click", e => {
  const p = e.target.dataset.preset; if (!p) return;
  picked = new Set(PRESETS[p] || []); drawChips(); render();
});
$("name").addEventListener("input", render);
$("print").addEventListener("click", () => window.print());
$("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(location.href); $("copy").firstChild.textContent = "Link copied "; }
  catch { prompt("Copy this link:", location.href); }
});

if (LOOPS_FORM) {
  $("mail").hidden = false;
  $("mail").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = e.target.querySelector("button"), msg = $("mail-msg");
    btn.disabled = true; msg.textContent = "Sending…";
    try {
      const res = await fetch(LOOPS_FORM, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ email: $("mail-email").value.trim(), userGroup: "Upkeep calendar" }) });
      if (res.status === 429) throw new Error("Too many tries. Wait a minute and try again.");
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.message || "That didn't go through. Try again?");
      msg.textContent = "You're in. First email arrives at the start of next month.";
      e.target.reset();
    } catch (err) { msg.textContent = err.message; btn.disabled = false; return; }
    btn.disabled = false;
  });
}

// Restore a shared calendar from the URL; ignore anything that isn't a known index.
const q = new URLSearchParams(location.search);
(q.get("has") || "").split(".").filter(Boolean).map(Number).forEach(i => ALL[i] && picked.add(ALL[i]));
$("name").value = (q.get("name") || "").slice(0, 28);
drawChips(); render();
