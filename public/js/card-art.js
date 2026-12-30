import * as THREE from "three";

// The pictures on the cards. Real work will replace these.
export function art(kind, bg, fg) {
  const c = document.createElement("canvas");
  c.width = 340; c.height = 440;
  const g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, 340, 440);
  g.fillStyle = g.strokeStyle = fg;
  if (kind === 0) { g.beginPath(); g.arc(170, 170, 115, 0, 7); g.fill(); g.font = "800 84px system-ui"; g.fillText("Aa", 28, 400); }
  if (kind === 1) { g.fillRect(28, 28, 284, 36); g.fillRect(28, 84, 284, 170); for (let i = 0; i < 3; i++) g.fillRect(28 + i * 98, 276, 88, 120); }
  if (kind === 2) for (let i = 0; i < 13; i++) g.fillRect(28 + (i % 4) * 22, 34 + i * 30, 80 + (i * 73) % 150, 12);
  if (kind === 3) { g.lineWidth = 14; for (let r = 30; r < 260; r += 34) { g.beginPath(); g.arc(340, 440, r, 0, 7); g.stroke(); } g.fillRect(28, 28, 110, 110); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

