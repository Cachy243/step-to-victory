// Step to Victory - clock thread: emits in-game hours so logic and rendering stay smooth
let speed = 0;
const SEC_PER_DAY = [Infinity, 2.4, 1.2, 0.6, 0.3, 0.12];
let t = Date.UTC(2019, 0, 1, 8);
let acc = 0, last = performance.now(), pending = 0, busy = false;
function step() {
  const now = performance.now();
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  if (speed > 0) acc = Math.min(72, acc + dt * 24 / SEC_PER_DAY[speed]);
  if (speed > 0 && !busy) {
    const h = Math.floor(acc);
    if (h > 0) { acc -= h; const before = t; t += h * 3600e3; busy = true; postMessage({ type: 'tick', hours: h, from: before, time: t }); }
  }
  setTimeout(step, 16);
}
onmessage = (e) => {
  const m = e.data;
  if (m.type === 'speed') { speed = m.speed; last = performance.now(); postMessage({ type: 'time', time: t }); }
  if (m.type === 'setTime') { t = m.time; postMessage({ type: 'time', time: t }); }
  if (m.type === 'done') busy = false;
};
step();
