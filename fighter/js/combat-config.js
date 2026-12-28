const c = $("fight").getContext("2d"),
  clamp = (v) => Math.max(0, Math.min(1, v));
Object.assign(moves[0], { reach: 140, height: 411 });
Object.assign(moves[1], { reach: 159, height: 459 });
Object.assign(moves[2], { reach: 176, height: 364 });
const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
let ko = false,
  heavy = false,
  freeze = 0,
  swung = false,
  landed = false,
  ac,
  bank,
  muted = false;
