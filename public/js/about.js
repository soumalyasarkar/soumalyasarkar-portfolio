{
const clamp = (v) => Math.min(Math.max(v, 0), 1);
const ease = (v) => v * v * (3 - 2 * v);
const [shot, words, strip, credits] = document.querySelectorAll(".scene");
const now = document.querySelector(".now"), block = document.querySelector("#about");

const text = document.querySelector("[data-words]");
text.innerHTML = text.textContent.split(" ").map((w) => `<span>${w}</span>`).join(" ");
const spans = text.querySelectorAll("span");
const lines = document.querySelectorAll("[data-line]");
const film = document.querySelector(".film");

// 0 when a scene reaches the top of the screen, 1 when it is about to leave
const progress = (el) => clamp(-el.getBoundingClientRect().top / (el.offsetHeight - innerHeight));
const small = [[36,22],[58,22],[64,30],[61,78],[39,78],[36,66]];
const full = [[0,0],[70,0],[100,0],[100,100],[0,100],[0,60]];
const colours = [[shot, "#ffc400"], [words, "#2442ff"], [strip, "#ff4b2b"], [now, "#fff4d6"], [credits, "#111111"]];
const dark = ["#2442ff", "#111111", "#ff4b2b"];

const frame = () => {
  const s = progress(shot), grow = ease(clamp(s / .6));
  const style = shot.style;
  style.setProperty("--clip", `polygon(${small.map(([x, y], i) => `${x + (full[i][0] - x) * grow}% ${y + (full[i][1] - y) * grow}%`)})`);
  style.setProperty("--z", 1.35 - .35 * grow);
  style.setProperty("--g", 1 - ease(clamp((s - .5) / .3)));
  style.setProperty("--x", `${(.5 - s) * 30}vw`);
  style.setProperty("--t", `${-110 * (1 - ease(clamp((s - .55) / .25)))}%`);

  const lit = progress(words) * 1.25 * spans.length;
  spans.forEach((span, i) => span.classList.toggle("lit", i < lit));
  film.style.setProperty("--x", `${-progress(strip) * Math.max(film.scrollWidth - innerWidth, 0)}px`);
  const c = progress(credits) * 1.3;
  lines.forEach((line, i) => line.classList.toggle("lit", c > (i + .3) / lines.length));

  let colour = colours[0][1];
  for (const [el, value] of colours) if (el.getBoundingClientRect().top < innerHeight * .5) colour = value;
  block.style.backgroundColor = colour;
  block.style.color = dark.includes(colour) ? "#fff" : "#111";
  const box = block.getBoundingClientRect();
  document.body.classList.toggle("in-about", box.top < 60 && box.bottom > 60);
  requestAnimationFrame(frame);
};
frame();
}
