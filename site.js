const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
root.classList.add("js");

// Sections fade in as they arrive and out as they leave, in either direction
const seen = new IntersectionObserver(es => es.forEach(({ target: t, isIntersecting, boundingClientRect: r }) => {
  t.classList.toggle("in", isIntersecting);
  t.classList.toggle("past", !isIntersecting && r.top < 0);
}), { rootMargin: "-7% 0px -7% 0px" });
$$(".show").forEach(el => seen.observe(el));

// The page is lit by whichever section, or shoe on the turntable, is in front
let shoeGlow = "#4f9fe0", section = $("#top");
const light = () => root.style.setProperty("--glow", section.dataset.glow || shoeGlow);
const mid = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { section = e.target; light(); } }), { rootMargin: "-50% 0px -50% 0px" });
$$("main > section").forEach(s => mid.observe(s));

// Turntable
const table = $(".turntable"), shoes = $$("li", table), step = Math.PI * 2 / shoes.length;
const pause = $(".pause", table), label = $(".controls p", table);
let turn = 0, goal = 0, front = -1, moving = false, playing = !calm, onScreen = true;
function draw() {
  turn += calm ? goal - turn : (goal - turn) * .075;
  if (Math.abs(goal - turn) < .0005) turn = goal;
  const reach = table.offsetWidth * .36;
  shoes.forEach((li, i) => {
    const a = i * step - turn, near = (Math.cos(a) + 1) / 2;
    li.style.transform = `translate(-50%) translate3d(${Math.sin(a) * reach}px, ${(near - 1) * 90}px, 0) scale(${.34 + near * .66})`;
    li.style.opacity = .12 + near ** 1.6 * .88;
    li.style.zIndex = Math.round(near * 100);
  });
  const now = ((Math.round(goal / step) % shoes.length) + shoes.length) % shoes.length;
  if (now !== front) {
    front = now;
    const d = shoes[now].dataset;
    $("strong", label).textContent = d.name; $("span", label).textContent = d.color;
    shoeGlow = d.glow; light();
    shoes.forEach((li, i) => li.ariaHidden = i !== now);
  }
  moving = turn !== goal;
  if (moving) requestAnimationFrame(draw);
}
const spin = to => { goal = to; if (!moving) { moving = true; requestAnimationFrame(draw); } };
const setPlaying = on => { playing = on; pause.textContent = on ? "Pause" : "Play"; };
setPlaying(playing);
setInterval(() => { if (playing && onScreen && !document.hidden) spin((Math.round(goal / step) + 1) * step); }, 3800);
new IntersectionObserver(([e]) => onScreen = e.isIntersecting).observe(table);
$$("[data-step]", table).forEach(b => b.onclick = () => { setPlaying(false); spin((Math.round(goal / step) + +b.dataset.step) * step); });
pause.onclick = () => setPlaying(!playing);
const stage = $(".stage", table);
let grab = null;
stage.onpointerdown = e => { grab = { x: e.clientX, goal }; stage.setPointerCapture(e.pointerId); setPlaying(false); };
stage.onpointermove = e => { if (grab) spin(grab.goal - (e.clientX - grab.x) / stage.offsetWidth * 3); };
stage.onpointerup = stage.onpointercancel = () => { if (grab) { grab = null; spin(Math.round(goal / step) * step); } };
draw(); addEventListener("resize", draw);

// The shoebox opens as it scrolls into view
const scene = $(".scene");
function open() {
  const r = scene.getBoundingClientRect();
  const p = calm ? 1 : Math.min(1, Math.max(0, (innerHeight * .92 - r.top) / (innerHeight * .5)));
  scene.style.setProperty("--open", p.toFixed(3));
}
open(); addEventListener("scroll", open, { passive: true }); addEventListener("resize", open);

// Cards lean toward the pointer, and glass catches the light under it
if (!calm && matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => {
  for (const el of [e.target.closest?.(".tilt"), e.target.closest?.(".glass")]) if (el) {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--x", x.toFixed(3)); el.style.setProperty("--y", y.toFixed(3));
  }
}, { passive: true });

// Phone menu
const menu = $(".menu"), setMenu = on => { menu.ariaExpanded = on; $("header").classList.toggle("open", on); };
menu.onclick = () => setMenu(menu.ariaExpanded !== "true");
$("#nav").onclick = () => setMenu(false);
addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

// Computers often have no email app, so there the email buttons open a Gmail draft in a new tab.
// Phones keep the plain email link, which opens their mail app.
if (matchMedia("(hover: hover) and (pointer: fine)").matches) $$('a[href^="mailto:"]').forEach(a => {
  const m = new URL(a.href), q = new URLSearchParams({ view: "cm", fs: 1, to: m.pathname });
  if (m.searchParams.has("subject")) q.set("su", m.searchParams.get("subject"));
  if (m.searchParams.has("body")) q.set("body", m.searchParams.get("body"));
  a.href = "https://mail.google.com/mail/?" + q.toString().replaceAll("+", "%20");
  a.target = "_blank"; a.rel = "noopener";
});

// For people who use another email service
const copy = $("#copy");
if (navigator.clipboard) {
  copy.hidden = false;
  copy.onclick = () => navigator.clipboard.writeText("exclusivegoodsllccontact@gmail.com").then(
    () => copy.textContent = "Copied", () => copy.textContent = "Could Not Copy");
}
