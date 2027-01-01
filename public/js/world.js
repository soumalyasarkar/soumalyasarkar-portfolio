import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import Lenis from "lenis";
import { COUNT, BACKGROUNDS, PALETTE, clamp, ease, span, mix, STEP } from "./config.js";
import { art } from "./card-art.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lenis = still ? null : new Lenis({ lerp: .09 });
// q is the scroll. p is the story, which stands still while the About card is open.
const STOP = 4.5, ABOUT = 4, RANGE = 4.6 + ABOUT;
const scrolled = () => scrollY / Math.max(document.documentElement.scrollHeight - innerHeight, 1) * RANGE + 1.1;
const position = () => { const q = scrolled(); return q < STOP ? q : Math.max(STOP, q - ABOUT); };

const canvas = document.querySelector("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
camera.position.z = 14;
scene.fog = new THREE.Fog("#ffc400", 12.5, 27);
const sun = new THREE.DirectionalLight("#ffffff", 1.2);
sun.position.set(4, 6, 8);
scene.add(sun);

const body = new RoundedBoxGeometry(1.7, 2.2, .16, 4, .07);
const face = new THREE.PlaneGeometry(1.56, 2.04);
const cards = Array.from({ length: COUNT }, (_, i) => {
  const [bg, fg] = PALETTE[i % 6];
  const card = new THREE.Mesh(body, new THREE.MeshPhysicalMaterial({ color: bg, metalness: .4, roughness: .2, clearcoat: 1 }));
  const skin = new THREE.MeshPhysicalMaterial({ map: art(i % 4, bg, fg), roughness: .35, clearcoat: 1, envMapIntensity: .35 });
  for (const side of [1, -1]) {
    const front = new THREE.Mesh(face, skin);
    front.position.z = .085 * side;
    if (side < 0) front.rotation.y = Math.PI;
    card.add(front);
  }
  scene.add(card);
  return card;
});

const flat = new THREE.MeshBasicMaterial({ color: "#2442ff", toneMapped: false, fog: false });
const skins = cards.map((card) => card.material);
let chosen = null, flow = 0;

// The figure eight is faster in some places than others. This table spaces the cards evenly along it.
const eight = (a) => new THREE.Vector3(Math.sin(a) * 7, Math.sin(2 * a) * 1.75, Math.cos(a) * 2.6);
const lengths = [0];
for (let k = 1; k <= 400; k++) lengths.push(lengths[k - 1] + eight(k / 400 * Math.PI * 2).distanceTo(eight((k - 1) / 400 * Math.PI * 2)));
function evenly(a) {
  const turns = a / (Math.PI * 2), want = (turns - Math.floor(turns)) * lengths[400];
  let k = 1;
  while (lengths[k] < want) k++;
  return (Math.floor(turns) + (k - 1 + (want - lengths[k - 1]) / (lengths[k] - lengths[k - 1])) / 400) * Math.PI * 2;
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const texts = [...document.querySelectorAll(".text")];
let shown = null, last = null, shape = position() < 1.75 ? 0 : 1;
let intro = still || shape ? 1e6 : -1500;

// loader, menu, ticker and cursor
const bar = document.querySelector(".bar"), big = document.querySelector(".big"), dot = document.querySelector(".dot");
const loader = document.querySelector(".load"), cta = document.querySelector(".cta");
const TICKER = ["", "Branding ✦ Posters ✦ Typography ✦ ", "Web apps ✦ APIs ✦ Databases ✦ ", "Illustration ✦ Surrealism ✦ Experiments ✦ ", ""];
let count = 0;
const counting = setInterval(() => {
  count = Math.min(count + 4, 100);
  loader.textContent = count;
  if (count === 100) { clearInterval(counting); loader.classList.add("done"); }
}, 40);
for (const link of document.querySelectorAll("[data-p]")) link.addEventListener("click", () => {
  const at = Number(link.dataset.p);
  const q = link.dataset.p === "about" ? STOP + 1 : at > STOP ? at + ABOUT : at;
  const y = (q - 1.1) / RANGE * (document.documentElement.scrollHeight - innerHeight);
  lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo(0, y);
});
addEventListener("pointermove", (e) => {
  dot.style.left = `${e.clientX}px`; dot.style.top = `${e.clientY}px`;
  dot.classList.toggle("big-dot", !!e.target.closest("button, a"));
  const box = cta.getBoundingClientRect(), dx = e.clientX - box.x - box.width / 2, dy = e.clientY - box.y - box.height / 2;
  cta.style.transform = Math.hypot(dx, dy) < 110 ? `translate(${dx * .25}px, ${dy * .25}px)` : "";
});
let speed = 0, lastScroll = scrollY;
// the camera: pull back at the start, drift, lean into fast scrolling
function film(time, p, rest) {
  speed += (Math.max(-60, Math.min(60, scrollY - lastScroll)) / 60 - speed) * .05;
  lastScroll = scrollY;
  const k = still ? 0 : rest;
  const opening = 1 - ease(clamp((intro + 600) / 4200));
  camera.position.set(
    (Math.sin(time * .00023) * .7 + Math.sin(p * 1.7) * .9) * k,
    (Math.sin(time * .00031) * .3 + opening * -1.6) * k,
    14 - (opening * 5.5 + Math.abs(speed) * 1.6) * k);
  camera.lookAt(0, -opening * 1.4 * k, -1);
  camera.rotateZ((speed * .07 + opening * -.09) * k);
}
// hover: the card under the cursor rolls over and comes forward
const pointer = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
let hover = -1, drift = 0, pace = 1;
const aim = (e) => pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
addEventListener("pointermove", aim);
addEventListener("pointerdown", aim);
document.documentElement.addEventListener("pointerleave", () => pointer.set(9, 9));
function react(card, i, dt) {
  const d = card.userData;
  d.lift = (d.lift || 0) + ((i === hover) - (d.lift || 0)) * .12;
  d.roll = clamp((d.roll || 0) + (i === hover ? dt : -dt) / 600);
  const gap = hover < 0 ? 99 : Math.min(Math.abs(i - hover), COUNT - Math.abs(i - hover));
  d.wave = (d.wave || 0) + ((gap === 1 ? 1 : gap === 2 ? .45 : 0) - (d.wave || 0)) * .1;
  if (still) return;
  const spin = ease(d.roll) * Math.PI;
  card.position.z += d.lift * 1.5 + d.wave * .4;
  card.position.y += d.lift * .2 + d.wave * .18;
  card.rotation.y = card.rotation.y * (1 - d.lift) + spin + d.lift * pointer.x * .25;
  card.rotation.x = -d.lift * pointer.y * .35;
  card.rotation.z += d.wave * (i > hover ? -.12 : .12);
  card.scale.multiplyScalar(1 + d.lift * .35);
}
// is the cursor inside the card's outline as it was before it turned or moved?
function over(card, margin) {
  const rest = card.userData.rest;
  if (!rest || !card.visible) return false;
  const c = rest.at.clone().project(camera);
  const half = camera.position.distanceTo(rest.at) * Math.tan(THREE.MathUtils.degToRad(17.5));
  return Math.abs(pointer.x - c.x) < .85 * rest.size * margin / (half * camera.aspect) &&
         Math.abs(pointer.y - c.y) < 1.1 * rest.size * margin / half;
}
const aboutPage = document.querySelector(".about"), aboutInner = document.querySelector(".about-inner");
const paper = new THREE.MeshBasicMaterial({ color: "#ffc400", toneMapped: false, fog: false });
let aboutCard = null;
// fly from the spiral to the centre, flip, and grow to fill the screen. Run backwards, it goes home.
function open_(index, k, colour) {
  const c = cards[index], start = c.userData;
  const arrive = span(k, 0, .5), grow = span(k, .5, 1);
  const viewHeight = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(17.5));
  const cover = Math.max(viewHeight * camera.aspect / 1.7, viewHeight / 2.2) * 1.15;
  const size = Math.min(1.3, viewHeight * camera.aspect / 2.4);
  c.visible = true;
  c.position.lerpVectors(start.from, new THREE.Vector3(0, 0, 8), arrive);
  c.rotation.set(0, start.yaw * (1 - arrive) + grow * Math.PI, start.roll * (1 - arrive));
  c.scale.setScalar(mix(mix(start.size, size, arrive), cover, grow * grow));
  const turned = grow > .5;
  c.material = turned ? colour : skins[index];
  c.children.forEach((f) => f.visible = !turned);
}
function pick() {
  const score = (c) => c.position.z - Math.abs(c.position.y) * 1.5;
  const index = cards.reduce((best, c, i) => score(c) > score(cards[best]) ? i : best, 0);
  const c = cards[index];
  c.userData = { from: c.position.clone(), yaw: c.rotation.y, roll: c.rotation.z, size: c.scale.x };
  return index;
}
function release(index) {
  const c = cards[index];
  c.material = skins[index];
  c.children.forEach((f) => f.visible = true);
}
function frame(time) {
  lenis?.raf(time);
  const dt = Math.min(time - (last ?? time), 33);
  last = time;
  intro += dt;
  const p = position();
  const a = scrolled() - STOP; // where we are inside the About stretch
  const openness = a <= 0 || a >= ABOUT ? 0 : clamp(Math.min(a, ABOUT - a) / .9);
  if (openness === 0 && aboutCard !== null) { release(aboutCard); aboutCard = null; }
  const narrow = innerWidth < 700;

  // 0 = flat ring with two rows, 1 = the same ring stretched into a spiral
  shape = clamp(shape + (p < 1.75 ? -dt : dt) / 1800);
  const m = ease(shape);
  // the ring eases to a stop under the cursor, then picks up again
  pace += ((hover < 0 && aboutCard === null ? 1 : 0) - pace) * .12;
  if (!still) drift += dt * .00016 * pace;
  const turn = drift + p * 1.4; // anticlockwise, scroll adds to it
  const pulled = ease(clamp((intro - 700) / 3000)) * STEP * (COUNT - 1);
  // cards stream along the spiral; it only starts once the spiral is formed
  flow += ((shape === 1 ? Math.max(p - 2.3, 0) * 6 : 0) - flow) * .1;
  const leave = span(p, 4.65, 5.15) * 16;
  if (p < 4.55 && chosen !== null) { const c = cards[chosen]; c.material = skins[chosen]; c.children.forEach((f) => f.visible = true); chosen = null; }

  // hold on to the current card until the cursor really leaves its outline
  let found = -1;
  if (p < 4.4 && openness === 0 && pointer.x <= 1) {
    if (hover >= 0 && over(cards[hover], 1.1)) found = hover;
    else {
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(cards.filter((c) => c.visible), false)[0];
      const next = hit ? cards.indexOf(hit.object) : -1;
      if (next >= 0 && over(cards[next], 1)) found = next;
    }
  }
  if (found !== hover) {
    hover = found;
    dot.classList.toggle("big-dot", hover >= 0);
  }

  cards.forEach((card, i) => {
    if (i === chosen || i === aboutCard) return;
    // u is this card's place in the line; it loops round, out of sight
    const u = (((i - flow) % COUNT) + COUNT) % COUNT;
    // card i always sits right behind card i - 1
    const a = turn + pulled - Math.min(u * STEP * (1 + m), pulled * (1 + m));
    const r = narrow ? a : mix(evenly(a), a, m); // even spacing in the hero
    const rx = mix(narrow ? 3.4 : 7.2, narrow ? 2.2 : 3.1, m);
    const rz = mix(narrow ? 3.6 : 2.6, 3, m);
    const ringY = narrow ? -2.75 - Math.cos(a) * .4 : -1.5 + Math.sin(2 * r) * 1.75; // the hero is a figure eight
    const spiralY = (COUNT / 2 - u) * .49;
    card.position.set(
      mix(narrow ? 0 : 1.2, narrow ? 0 : 3.7, m) + Math.sin(r) * mix(narrow ? rx : 7, rx, m),
      mix(ringY, spiralY, m) + leave,
      mix(-1.5, -1, m) + Math.cos(r) * rz);
    card.position.z -= clamp(u * STEP - pulled) * u * .012;
    card.rotation.set(0, Math.sin(r) * .45, mix(Math.sin(r + 1) * .12, -.08, m));
    card.scale.setScalar(narrow ? .42 : .72);
    card.visible = leave < 15.9;
    card.userData.rest = { at: card.position.clone(), size: card.scale.x };
    react(card, i, dt);
  });

  film(time, p, 1 - span(p, 4.4, 4.9));

  if (openness > 0) {
    if (aboutCard === null) aboutCard = pick();
    open_(aboutCard, openness, paper);
  }
  // text taller than the screen slides up while you keep scrolling
  const read = clamp((a - 1) / (ABOUT - 2));
  aboutInner.style.marginTop = `${-read * Math.max(aboutInner.offsetHeight - innerHeight, 0)}px`;

  // ending: the contact card comes out only after the About card is home
  if (p >= 4.55) {
    if (chosen === null) chosen = pick();
    open_(chosen, span(p, 4.55, 5.5), flat);
  }

  const chapter = openness >= 1 ? -2 : openness > 0 ? -1 : p < 1.75 ? 0 : p < 2.85 ? 1 : p < 3.85 ? 2 : p < 4.85 ? 3 : p < 5.47 ? -1 : 4;
  if (chapter !== shown) {
    shown = chapter;
    const c = chapter < 0 ? 3 : chapter;
    aboutPage.classList.toggle("on", chapter === -2);
    document.body.dataset.ch = chapter === -2 ? "a" : c;
    scene.fog.color.set(BACKGROUNDS[c]);
    big.textContent = ["WORK", "DESIGN", "BUILD", "DRAW", ""][c];
    document.querySelector(".band div").textContent = TICKER[c].repeat(8);
    document.body.style.backgroundColor = chapter === -2 ? "#ffc400" : BACKGROUNDS[c];
    texts.forEach((el, i) => el.classList.toggle("on", i === chapter));
  }
  bar.style.transform = `scaleX(${(scrolled() - 1.1) / RANGE})`;
  big.style.transform = `translateX(${still ? 0 : (3 - p) * 4}vw)`;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
