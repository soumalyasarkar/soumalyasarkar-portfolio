export const COUNT = 28, STEP = Math.PI * 2 / COUNT;
export const BACKGROUNDS = ["#ffc400", "#2442ff", "#ff4b2b", "#8b3dff", "#2442ff"];
export const PALETTE = [["#2442ff","#fff4d6"], ["#ff4b2b","#111111"], ["#fff4d6","#2442ff"], ["#8b3dff","#ffc400"], ["#111111","#00e08f"], ["#00b37a","#ffffff"]];
export const clamp = (v) => Math.min(Math.max(v, 0), 1);
export const ease = (v) => v * v * (3 - 2 * v);
export const span = (v, a, b) => ease(clamp((v - a) / (b - a)));
export const mix = (a, b, t) => a + (b - a) * t;
