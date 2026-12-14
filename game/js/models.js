// Step to Victory - small side-view unit models drawn with canvas paths (original, lightweight)
// draw(c, type, x, y, s): x,y = centre, s = scale (1 = ~20px wide)
const DARK = '#1b1e23';
function soldier(c, x, y, s, col) {
  c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 1;
  // helmet + head
  c.beginPath(); c.arc(x - 1 * s, y - 6 * s, 2.6 * s, Math.PI, 0); c.fill(); c.stroke();
  c.fillStyle = '#e3c9a8'; c.fillRect(x - 2.6 * s, y - 6 * s, 3.2 * s, 2 * s);
  // body
  c.fillStyle = col; c.fillRect(x - 3 * s, y - 4 * s, 4.2 * s, 5.5 * s); c.strokeRect(x - 3 * s, y - 4 * s, 4.2 * s, 5.5 * s);
  // legs
  c.fillStyle = DARK; c.fillRect(x - 3 * s, y + 1.5 * s, 1.7 * s, 4.5 * s); c.fillRect(x - 0.5 * s, y + 1.5 * s, 1.7 * s, 4.5 * s);
  // rifle
  c.strokeStyle = '#3a2b1c'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(x - 4.5 * s, y + 0.5 * s); c.lineTo(x + 6.5 * s, y - 3.5 * s); c.stroke();
}
function tank(c, x, y, s, col) {
  c.fillStyle = DARK; c.beginPath(); c.roundRect ? c.roundRect(x - 9 * s, y + 1 * s, 18 * s, 5 * s, 2.5 * s) : c.rect(x - 9 * s, y + 1 * s, 18 * s, 5 * s); c.fill();
  c.fillStyle = '#666'; for (let i = -6; i <= 6; i += 4) { c.beginPath(); c.arc(x + i * s, y + 3.5 * s, 1.3 * s, 0, 7); c.fill(); }
  c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - 9 * s, y + 1 * s); c.lineTo(x - 7 * s, y - 2.5 * s); c.lineTo(x + 8 * s, y - 2.5 * s); c.lineTo(x + 9.5 * s, y + 1 * s); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 4 * s, y - 2.5 * s); c.lineTo(x - 3 * s, y - 6 * s); c.lineTo(x + 3 * s, y - 6 * s); c.lineTo(x + 4 * s, y - 2.5 * s); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = DARK; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(x + 3 * s, y - 4.5 * s); c.lineTo(x + 11 * s, y - 4.5 * s); c.stroke();
}
function artillery(c, x, y, s, col) {
  c.strokeStyle = DARK; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x - 3 * s, y); c.lineTo(x + 9 * s, y - 7 * s); c.stroke();
  c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - 6 * s, y + 2 * s); c.lineTo(x - 1 * s, y - 3 * s); c.lineTo(x + 3 * s, y + 1 * s); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = DARK; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(x - 2 * s, y + 1 * s); c.lineTo(x - 9 * s, y + 5 * s); c.stroke();
  c.fillStyle = '#555'; c.beginPath(); c.arc(x - 1 * s, y + 3 * s, 3.2 * s, 0, 7); c.fill(); c.fillStyle = DARK; c.beginPath(); c.arc(x - 1 * s, y + 3 * s, 1.2 * s, 0, 7); c.fill();
}
function antiair(c, x, y, s, col) {
  c.fillStyle = DARK; c.fillRect(x - 8 * s, y + 3 * s, 16 * s, 3 * s);
  c.fillStyle = '#666'; c.beginPath(); c.arc(x - 5 * s, y + 6 * s, 1.6 * s, 0, 7); c.arc(x + 5 * s, y + 6 * s, 1.6 * s, 0, 7); c.fill();
  c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 1; c.fillRect(x - 4 * s, y - 1 * s, 8 * s, 4 * s); c.strokeRect(x - 4 * s, y - 1 * s, 8 * s, 4 * s);
  c.strokeStyle = DARK; c.lineWidth = 1.3 * s;
  c.beginPath(); c.moveTo(x - 1 * s, y - 1 * s); c.lineTo(x + 6 * s, y - 9 * s); c.moveTo(x + 1.5 * s, y - 1 * s); c.lineTo(x + 8.5 * s, y - 9 * s); c.stroke();
}
function plane(c, x, y, s, col, kind) {
  const len = kind === 'bomber' ? 11 : kind === 'attacker' ? 9 : 8, span = kind === 'bomber' ? 9 : 6;
  c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x + len * s, y); c.lineTo(x - len * s, y - 1.3 * s); c.lineTo(x - len * s, y + 1.3 * s); c.closePath(); c.fill(); c.stroke();      // fuselage
  c.beginPath(); c.moveTo(x + 2 * s, y); c.lineTo(x - 2 * s, y - span * s); c.lineTo(x - 4 * s, y - span * s); c.lineTo(x - 2.5 * s, y); c.lineTo(x - 4 * s, y + span * s); c.lineTo(x - 2 * s, y + span * s); c.closePath(); c.fill(); c.stroke(); // wings
  c.beginPath(); c.moveTo(x - len * s + 1 * s, y); c.lineTo(x - len * s - 1.5 * s, y - 3 * s); c.lineTo(x - len * s - 1.5 * s, y + 3 * s); c.closePath(); c.fill(); c.stroke(); // tail
  if (kind === 'attacker') { c.fillStyle = DARK; c.fillRect(x - 1 * s, y + 2 * s, 2 * s, 1.2 * s); c.fillRect(x - 1 * s, y - 3.2 * s, 2 * s, 1.2 * s); }
  if (kind === 'bomber') { c.fillStyle = DARK; c.beginPath(); c.arc(x - 2 * s, y - 5 * s, 1 * s, 0, 7); c.arc(x - 2 * s, y + 5 * s, 1 * s, 0, 7); c.fill(); }
}
function ship(c, x, y, s, col, kind) {
  const L = { frigate: 8, destroyer: 9, submarine: 9, battleship: 11, carrier: 11 }[kind] || 9;
  c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 1;
  if (kind === 'submarine') {
    c.beginPath(); c.ellipse ? c.ellipse(x, y + 1 * s, L * s, 2.4 * s, 0, 0, 7) : c.rect(x - L * s, y, 2 * L * s, 3 * s); c.fill(); c.stroke();
    c.fillRect(x - 1.5 * s, y - 3 * s, 3.5 * s, 2.5 * s); c.strokeRect(x - 1.5 * s, y - 3 * s, 3.5 * s, 2.5 * s); return;
  }
  c.beginPath(); c.moveTo(x - L * s, y - 1 * s); c.lineTo(x + L * s + 2 * s, y - 1 * s); c.lineTo(x + L * s - 1 * s, y + 3 * s); c.lineTo(x - L * s + 1 * s, y + 3 * s); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#9aa3ad';
  if (kind === 'carrier') { c.fillRect(x - L * s, y - 2.5 * s, 2 * L * s + 1 * s, 1.5 * s); c.fillStyle = col; c.fillRect(x + 3 * s, y - 6 * s, 3 * s, 3.5 * s); c.strokeRect(x + 3 * s, y - 6 * s, 3 * s, 3.5 * s); return; }
  c.fillStyle = col; c.fillRect(x - 3 * s, y - 4.5 * s, 6 * s, 3.5 * s); c.strokeRect(x - 3 * s, y - 4.5 * s, 6 * s, 3.5 * s);
  c.strokeStyle = DARK; c.lineWidth = 1.2 * s; c.beginPath();
  if (kind === 'battleship') { c.moveTo(x + 3 * s, y - 3.5 * s); c.lineTo(x + 9 * s, y - 3.5 * s); c.moveTo(x - 3 * s, y - 3.5 * s); c.lineTo(x - 9 * s, y - 3.5 * s); }
  else { c.moveTo(x + 3 * s, y - 3 * s); c.lineTo(x + 7 * s, y - 3 * s); }
  c.stroke(); c.beginPath(); c.moveTo(x, y - 4.5 * s); c.lineTo(x, y - 8 * s); c.stroke();
}
export function drawModel(c, type, x, y, s, col) {
  switch (type) {
    case 'infantry': return soldier(c, x, y, s, col);
    case 'tank': return tank(c, x, y, s, col);
    case 'artillery': return artillery(c, x, y, s, col);
    case 'antiair': return antiair(c, x, y, s, col);
    case 'fighter': case 'attacker': case 'bomber': return plane(c, x, y, s, col, type);
    default: return ship(c, x, y, s, col, type);
  }
}
