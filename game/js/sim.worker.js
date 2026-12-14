// Step to Victory - simulation thread (keeps game logic off the render thread)
let speed = 0;               // 0 = paused, 1..5
const SEC_PER_DAY = [Infinity, 2.0, 1.0, 0.5, 0.25, 0.1];
let t = Date.UTC(2019, 0, 1, 8);   // game time in ms
let acc = 0, last = performance.now();
let lastPost = 0;

function step() {
  const now = performance.now();
  const dt = (now - last) / 1000; last = now;
  if (speed > 0) {
    acc += dt * 24 / SEC_PER_DAY[speed];        // in-game hours
    let newDays = 0;
    while (acc >= 1) {
      acc -= 1;
      const before = new Date(t).getUTCDate();
      t += 3600 * 1000;
      if (new Date(t).getUTCDate() !== before) newDays++;
    }
    if (newDays) postMessage({ type: 'days', n: newDays, time: t });
    if (now - lastPost > 50) { postMessage({ type: 'time', time: t }); lastPost = now; }
  }
  setTimeout(step, 16);
}
onmessage = (e) => {
  const m = e.data;
  if (m.type === 'speed') { speed = m.speed; last = performance.now(); postMessage({ type: 'time', time: t }); }
  if (m.type === 'setTime') { t = m.time; postMessage({ type: 'time', time: t }); }
};
step();
