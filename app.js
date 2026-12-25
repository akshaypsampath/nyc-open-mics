const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const EVENT_MINUTES = 90; // The list has start times only, so calendar events assume this length.
const DAY_MS = 86400000;

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");

// Reads quoted CSV fields too, so commas and quotes in names are safe.
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift().map((h) => h.trim());
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
}

// The current date and time in New York, wherever the visitor is. Dates are held as UTC midnights.
function nowInNewYork() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric",
  }).formatToParts(new Date()).map((x) => [x.type, Number(x.value)]));
  return { date: Date.UTC(p.year, p.month - 1, p.day), minutes: p.hour * 60 + p.minute };
}

const minutesOf = (time) => { const [h, m] = time.split(":").map(Number); return h * 60 + m; };
const dateOfDay = (day, now) => now.date + ((DAYS.indexOf(day) - new Date(now.date).getUTCDay() + 7) % 7) * DAY_MS;
const showDate = (ms) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric" }).format(ms);

function showTime(time) {
  const t = minutesOf(time), h = Math.floor(t / 60), m = t % 60;
  return (h % 12 || 12) + (m ? ":" + pad(m) : "") + (h < 12 ? "am" : "pm");
}

function calendarLink(mic, now) {
  let date = dateOfDay(mic.day, now);
  if (date === now.date && minutesOf(mic.time) <= now.minutes) date += 7 * DAY_MS; // already started today
  const start = date + minutesOf(mic.time) * 60000;
  const stamp = (ms) => new Date(ms).toISOString().slice(0, 19).replace(/[-:]/g, "");
  const q = new URLSearchParams({
    action: "TEMPLATE", text: mic.name,
    dates: stamp(start) + "/" + stamp(start + EVENT_MINUTES * 60000),
    ctz: "America/New_York", location: mic.venue + ", " + mic.address,
  });
  if (mic.instagram_url) q.set("details", mic.instagram_url);
  return { url: "https://calendar.google.com/calendar/render?" + q, date };
}

const ICONS = {
  Instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
  Calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 12.5v5M9.5 15h5"/>',
};

function link(href, text, className) {
  const a = document.createElement("a");
  a.href = /^https:\/\//.test(href) ? href : "#";
  a.target = "_blank";
  a.rel = "noopener";
  a.className = className;
  a.textContent = text;
  return a;
}

function button(href, label, description) {
  const a = link(href, "", "btn");
  a.setAttribute("aria-label", description);
  a.innerHTML = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' + ICONS[label] + "</svg><span>" + label + "</span>";
  return a;
}

function micRow(mic, now) {
  const tr = document.createElement("tr");
  const time = tr.insertCell();
  time.className = "time";
  time.textContent = showTime(mic.time);

  const th = document.createElement("th");
  th.scope = "row";
  const box = document.createElement("div");
  box.className = "mic";
  const left = document.createElement("div");
  const name = document.createElement("span");
  name.className = "name";
  name.textContent = mic.name.replaceAll("/", "/\u200b"); // lets long names wrap after a slash
  left.append(name);
  if (mic.biweekly.toLowerCase() === "true") {
    const bi = document.createElement("span");
    bi.className = "bi";
    bi.textContent = "Every other week";
    left.append(bi);
  }
  const right = document.createElement("div");
  right.append(link(mic.maps_url, mic.venue, "venue"));
  box.append(left, right);
  th.append(box);
  tr.append(th);

  const links = tr.insertCell();
  links.className = "links";
  const group = document.createElement("div");
  if (mic.instagram_url) group.append(button(mic.instagram_url, "Instagram", mic.name + " on Instagram"));
  const cal = calendarLink(mic, now);
  group.append(button(cal.url, "Calendar", "Add " + mic.name + " to calendar, " + showDate(cal.date)));
  links.append(group);
  return tr;
}

const dayFromHash = () => DAYS.find((d) => d.toLowerCase() === location.hash.slice(1).toLowerCase());

let mics = [];
let current = dayFromHash() || DAYS[new Date(nowInNewYork().date).getUTCDay()];

function render() {
  const now = nowInNewYork();
  const date = dateOfDay(current, now);
  document.documentElement.dataset.day = current;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  $("day").textContent = current;
  $("date").textContent = (date === now.date ? "Today, " : "") + showDate(date);
  const i = DAYS.indexOf(current);
  $("prev").setAttribute("aria-label", "Previous day, " + DAYS[(i + 6) % 7]);
  $("next").setAttribute("aria-label", "Next day, " + DAYS[(i + 1) % 7]);
  if (!mics.length) return;
  const list = mics.filter((m) => m.day === current).sort((a, b) => minutesOf(a.time) - minutesOf(b.time));
  $("rows").replaceChildren(...list.map((m) => micRow(m, now)));
}

function move(step) {
  current = DAYS[(DAYS.indexOf(current) + step + 7) % 7];
  history.replaceState(null, "", "#" + current.toLowerCase());
  render();
}

$("prev").addEventListener("click", () => move(-1));
$("next").addEventListener("click", () => move(1));
addEventListener("hashchange", () => { const d = dayFromHash(); if (d) { current = d; render(); } });
// Keeps dates right when a tab has been left open.
document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });

render();
fetch("mics.csv")
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
  .then((text) => { mics = parseCSV(text); render(); })
  .catch(() => {
    const p = document.createElement("p");
    p.className = "msg";
    p.textContent = "The mic list didn't load. Refresh the page to try again.";
    document.querySelector("table").replaceWith(p);
  });
