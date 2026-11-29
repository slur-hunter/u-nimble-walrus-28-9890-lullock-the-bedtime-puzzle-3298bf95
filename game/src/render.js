// Everything the player sees, painted on one canvas: the bedroom window at night,
// the wooden moon dial with its three slow rings, the little owl and the moth, and
// the panels that show the evening: the checklist, the moon's mood, the lamp and
// the hush, the moon's path, the fireflies, and the controls. The panels are drawn
// after the dimming veil, so they stay readable as the room darkens.
import { BREATH, FIELD, FIREFLY_COUNT, MOODS, PALETTE, PHASES, RINGS, SOCKETS, STAR_COUNT } from './config.js';
import { CHECKLIST, MOTH_STATES, OWL_LINES, OWL_STATES } from './world.js';
import { clamp } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;

const DIAL = { x: 640, y: 380 };
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function panel(ctx, x, y, w, h, title) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(46,42,61,0.25)';
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, x + 14, y + 22);
}

function bar(ctx, x, y, w, label, value, fill) {
  rr(ctx, x, y, w, 12, 6);
  ctx.fillStyle = 'rgba(46,42,61,0.18)';
  ctx.fill();
  if (value > 0.01) {
    rr(ctx, x, y, Math.max(12, w * value), 12, 6);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(label, x + w, y + 30);
}

function starPath(ctx, x, y, r, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function skyStarPositions() {
  const spots = [];
  for (let i = 0; i < 46; i += 1) {
    const a = Math.sin(i * 127.1) * 43758.5453;
    const b = Math.sin(i * 311.7) * 12543.1234;
    spots.push({
      x: 320 + (a - Math.floor(a)) * 640,
      y: 86 + (b - Math.floor(b)) * 300,
      r: 1 + ((a - Math.floor(a)) * 2),
      tw: (i % 5) + 1,
    });
  }
  return spots;
}
const SKY_STARS = skyStarPositions();

function drawSky(ctx, s, time) {
  const g = ctx.createLinearGradient(0, 70, 0, 620);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  rr(ctx, 300, 70, 680, 550, 26);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  rr(ctx, 300, 70, 680, 550, 26);
  ctx.clip();
  for (const spot of SKY_STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * 0.5 + spot.tw * 1.7);
    ctx.globalAlpha = twinkle * (1 - s.dim * 0.35);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The moon travels down its arc as the stars settle, toward lights-out.
  const progress = s.settled / STAR_COUNT;
  const moonX = 430 + progress * 420;
  const moonY = 108 + progress * 168;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 74);
  moonGlow.addColorStop(0, 'rgba(246,234,208,0.55)');
  moonGlow.addColorStop(1, 'rgba(246,234,208,0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,196,160,0.8)';
  ctx.beginPath();
  ctx.arc(moonX - 10, moonY - 6, 6, 0, Math.PI * 2);
  ctx.arc(moonX + 9, moonY + 10, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Window frame and sill.
  ctx.lineWidth = 10;
  ctx.strokeStyle = PALETTE.woodDark;
  rr(ctx, 300, 70, 680, 550, 26);
  ctx.stroke();
  ctx.fillStyle = PALETTE.wood;
  rr(ctx, 288, 616, 704, 16, 8);
  ctx.fill();
}

function drawLamp(ctx, s, time) {
  const x = 330;
  const y = 545;
  const light = 1 - s.dim * 0.78;
  const flicker = 0.96 + 0.04 * Math.sin(time * 0.8);
  const glowR = 150 * light * flicker;
  if (glowR > 4) {
    const glow = ctx.createRadialGradient(x, y - 42, 6, x, y - 42, glowR);
    glow.addColorStop(0, `rgba(255,184,92,${0.5 * light})`);
    glow.addColorStop(1, 'rgba(255,184,92,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 42, glowR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x - 4, y - 26, 8, 30);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 22);
  ctx.lineTo(x + 34, y - 22);
  ctx.lineTo(x + 22, y - 62);
  ctx.lineTo(x - 22, y - 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255,214,140,${0.25 + 0.75 * light})`;
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 28);
  ctx.lineTo(x + 26, y - 28);
  ctx.lineTo(x + 17, y - 56);
  ctx.lineTo(x - 17, y - 56);
  ctx.closePath();
  ctx.fill();
}

function drawOwl(ctx, s, time, showBubble) {
  const x = 1092;
  const y = 548;
  const mood = s.settled >= 8 ? 3 : s.settled >= 5 ? 2 : s.settled >= 2 ? 1 : 0;
  const sleepy = mood / 3;
  // Branch.
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(1022, y + 34);
  ctx.quadraticCurveTo(1092, y + 22, 1162, y + 34);
  ctx.stroke();
  // Body: a small round owl, eyes closing as the mood deepens.
  ctx.fillStyle = '#7d7468';
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#efe7d6';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 22, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d7468';
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 34);
  ctx.lineTo(x - 18, y - 52);
  ctx.lineTo(x - 10, y - 36);
  ctx.closePath();
  ctx.moveTo(x + 26, y - 34);
  ctx.lineTo(x + 18, y - 52);
  ctx.lineTo(x + 10, y - 36);
  ctx.closePath();
  ctx.fill();
  const eyeOpen = 1 - sleepy * 0.85;
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + side * 13, y - 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e2a3d';
    ctx.beginPath();
    ctx.arc(x + side * 13, y - 8 + (1 - eyeOpen) * 3, 4.5 * eyeOpen + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2e2a3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + side * 13 - 8, y - 8 - 9 * (1 - eyeOpen));
    ctx.lineTo(x + side * 13 + 8, y - 8 - 9 * (1 - eyeOpen));
    ctx.stroke();
  }
  ctx.fillStyle = '#e8a34c';
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 2);
  ctx.lineTo(x + 5, y + 2);
  ctx.lineTo(x, y + 10);
  ctx.closePath();
  ctx.fill();
  // Thought bubble with the owl's slow line; only while playing, so it never
  // hides behind the title card and never slips under the side panels.
  if (!showBubble) return;
  const line = OWL_LINES[mood];
  ctx.font = `italic 600 15px ${FONT}`;
  const w = ctx.measureText(line).width + 28;
  const bx = x - w - 84;
  const by = y - 128;
  rr(ctx, bx, by, w, 34, 17);
  ctx.fillStyle = 'rgba(244,234,214,0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,42,61,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.fillText(line, bx + 14, by + 22);
  ctx.fillStyle = 'rgba(244,234,214,0.96)';
  ctx.beginPath();
  ctx.arc(bx + w - 18, by + 40, 6, 0, Math.PI * 2);
  ctx.arc(bx + w - 6, by + 52, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoth(ctx, s, time) {
  const mothX = 392 + Math.sin(time * 0.22) * 26;
  const mothY = 268 + Math.sin(time * 0.4) * 18;
  const resting = s.settled >= 5;
  const flap = resting ? 0.15 : Math.sin(time * 6) * 0.5;
  ctx.save();
  ctx.translate(mothX, mothY);
  ctx.fillStyle = '#e8ddc4';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap * 0.4));
    ctx.beginPath();
    ctx.ellipse(side * 9, 0, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#8a7a5c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDial(ctx, world, time) {
  const s = world.state;
  const cx = DIAL.x;
  const cy = DIAL.y;
  // Wooden dial body.
  const wood = ctx.createRadialGradient(cx, cy, 20, cx, cy, 228);
  wood.addColorStop(0, '#9a744c');
  wood.addColorStop(1, '#6b4e31');
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.arc(cx, cy, 228, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(cx, cy, 228, 0, Math.PI * 2);
  ctx.stroke();
  // Rings, each a band the player turns.
  for (let r = 0; r < RINGS.length; r += 1) {
    const radius = RINGS[r].radius + 56;
    const selected = s.selected === r;
    rr(ctx, cx - radius - 20, cy - radius - 20, (radius + 20) * 2, (radius + 20) * 2, (radius + 20));
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 20, 0, Math.PI * 2);
    ctx.arc(cx, cy, radius - 20, 0, Math.PI * 2, true);
    ctx.clip();
    ctx.fillStyle = r === 0 ? '#a97e52' : r === 1 ? '#96704a' : '#85633f';
    ctx.fillRect(cx - radius - 22, cy - radius - 22, (radius + 22) * 2, (radius + 22) * 2);
    // Engraved tick marks that turn with the ring.
    ctx.strokeStyle = 'rgba(46,42,61,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const a = ((s.rings[r].turn + i * 15) * Math.PI) / 180;
      const inner = radius - 16;
      const outer = radius + 16;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }
    ctx.restore();
    if (selected) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 21, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Sockets: soft crescents where each star belongs.
  for (let r = 0; r < RINGS.length; r += 1) {
    const radius = RINGS[r].radius + 56;
    for (const socket of SOCKETS[r]) {
      const a = (socket * Math.PI) / 180;
      const x = cx + Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius;
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = PALETTE.socket;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 15, 0.4, Math.PI * 2 - 0.4);
      ctx.stroke();
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(time * 0.7 + socket);
      ctx.fillStyle = PALETTE.socket;
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Stars, turning with their rings.
  for (let r = 0; r < RINGS.length; r += 1) {
    const radius = RINGS[r].radius + 56;
    for (let i = 0; i < s.rings[r].stars.length; i += 1) {
      const star = s.rings[r].stars[i];
      const a = ((star.base + s.rings[r].turn) * Math.PI) / 180;
      const x = cx + Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius;
      if (star.settled) {
        const glow = ctx.createRadialGradient(x, y, 2, x, y, 26);
        glow.addColorStop(0, 'rgba(255,215,106,0.7)');
        glow.addColorStop(1, 'rgba(255,215,106,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.starSettled;
        starPath(ctx, x, y, 15);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,233,168,0.92)';
        starPath(ctx, x, y, 13);
        ctx.fill();
        ctx.strokeStyle = 'rgba(46,42,61,0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }
  // Centre hub: the sleeping moon's face, eyes closing as stars settle.
  const sleepy = s.settled / STAR_COUNT;
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,42,61,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#2e2a3d';
  ctx.lineWidth = 2.5;
  for (const side of [-1, 1]) {
    const ex = cx + side * 15;
    const ey = cy - 8;
    if (sleepy > 0.6) {
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2e2a3d';
      ctx.beginPath();
      ctx.arc(ex, ey, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(cx, cy + 8, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Ring label, so the player always knows which ring is turning; hidden while
  // the breathing cue holds the centre of the dial.
  if (!s.breath.started) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`ring ${s.selected + 1} of 3 turning`, cx, cy + 66);
  }
}

function drawFireflies(ctx, s, time) {
  for (const fly of s.fireflies) {
    if (fly.tucked) continue;
    const glow = ctx.createRadialGradient(fly.x, fly.y, 1, fly.x, fly.y, 12);
    const pulse = 0.5 + 0.4 * Math.sin(time * 1.3 + fly.drift * 3);
    glow.addColorStop(0, `rgba(255,230,150,${0.8 * pulse})`);
    glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fly.x, fly.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffedb0';
    ctx.beginPath();
    ctx.arc(fly.x, fly.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTopBar(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(244,234,214,0.96)';
  rr(ctx, 16, 12, 1248, 48, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('LULLOCK', 30, 44);
  const titleWidth = ctx.measureText('LULLOCK').width;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('the bedtime puzzle that dims you to sleep', 30 + titleWidth + 12, 44);
  // Phase breadcrumb: five slow phases, the current one lit.
  const phases = PHASES;
  const current = world.phase();
  let x = 560;
  ctx.font = `700 13px ${FONT}`;
  for (let i = 0; i < phases.length; i += 1) {
    const w = ctx.measureText(phases[i]).width + 22;
    const lit = i === current;
    const done = i < current;
    rr(ctx, x, 22, w, 28, 14);
    ctx.fillStyle = lit ? '#3a3357' : done ? '#c9b98f' : 'rgba(46,42,61,0.12)';
    ctx.fill();
    ctx.fillStyle = lit ? '#f4ead6' : PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.fillText(phases[i], x + w / 2, 41);
    if (i < phases.length - 1) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText('›', x + w + 7, 41);
      ctx.font = `700 13px ${FONT}`;
    }
    x += w + 16;
  }
  // Stars settled, as a row of eight small stars, not a score.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('stars tucked in', 1248, 30);
  let sx = 1112;
  for (let i = 0; i < STAR_COUNT; i += 1) {
    ctx.fillStyle = i < s.settled ? PALETTE.starSettled : 'rgba(46,42,61,0.25)';
    starPath(ctx, sx + i * 17, 46, i < s.settled ? 7 : 6);
    ctx.fill();
  }
}

function drawLeftPanels(ctx, world) {
  const s = world.state;
  // Evening checklist.
  panel(ctx, 16, 76, 242, 148, 'EVENING · DO IT SLOWLY');
  let y = 112;
  for (const item of CHECKLIST) {
    const done = item.done(s);
    ctx.beginPath();
    ctx.arc(34, y - 4, 9, 0, Math.PI * 2);
    ctx.fillStyle = done ? PALETTE.good : 'rgba(46,42,61,0.15)';
    ctx.fill();
    if (done) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(30, y - 4);
      ctx.lineTo(33, y - 1);
      ctx.lineTo(39, y - 8);
      ctx.stroke();
    }
    ctx.fillStyle = done ? PALETTE.muted : PALETTE.ink;
    ctx.font = `${done ? '600' : '700'} 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(item.label, 50, y);
    if (item.label === 'Tuck in the stars') {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 13px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`${s.settled} / ${STAR_COUNT}`, 244, y);
    }
    y += 28;
  }
  // The moon's mood: the sleeper state machine, current state lit.
  panel(ctx, 16, 236, 242, 158, "MOON'S MOOD · THE SLEEPER");
  const mood = world.mood();
  y = 272;
  for (let i = 0; i < MOODS.length; i += 1) {
    const lit = i === mood;
    rr(ctx, 28, y - 15, 218, 26, 13);
    ctx.fillStyle = lit ? '#3a3357' : 'rgba(46,42,61,0.08)';
    ctx.fill();
    ctx.fillStyle = lit ? '#f4ead6' : PALETTE.ink;
    ctx.font = `${lit ? '800' : '600'} 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} · ${MOODS[i]}`, 40, y + 3);
    if (lit) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('now', 234, y + 3);
    }
    y += 32;
  }
  // The two companions by the window.
  panel(ctx, 16, 406, 242, 132, 'BY THE WINDOW · TWO FRIENDS');
  const rows = [
    { name: 'Pip the owl', state: OWL_STATES[mood], note: 'watches the stars' },
    { name: 'Mira the moth', state: MOTH_STATES[mood], note: 'drifts by the lamp' },
  ];
  y = 442;
  for (const row of rows) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `800 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(row.name, 30, y);
    ctx.fillStyle = '#3a3357';
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(row.state.toUpperCase(), 244, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(row.note, 30, y + 18);
    y += 46;
  }
}

function drawRightPanels(ctx, world) {
  const s = world.state;
  panel(ctx, 1022, 76, 242, 84, 'ROOM LIGHT · THE LAMP');
  bar(ctx, 1036, 112, 214, s.dim >= 0.85 ? 'nearly out' : s.dim >= 0.5 ? 'low and warm' : 'warm and bright', 1 - s.dim * 0.78, '#e8a34c');
  panel(ctx, 1022, 172, 242, 84, 'HUSH · THE ROOM');
  bar(ctx, 1036, 208, 214, s.quiet >= 0.85 ? 'almost silent' : s.quiet >= 0.5 ? 'soft as wool' : 'a quiet hum', s.quiet, '#7fae9e');
  // The moon's path: a gentle arc, not a countdown.
  panel(ctx, 1022, 268, 242, 132, "MOON'S PATH · TO LIGHTS-OUT");
  ctx.strokeStyle = 'rgba(46,42,61,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(1143, 378, 44, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  const progress = s.settled / STAR_COUNT;
  const ma = Math.PI * 1.1 + progress * Math.PI * 0.8;
  const mx = 1143 + Math.cos(ma) * 44;
  const my = 378 + Math.sin(ma) * 44;
  ctx.fillStyle = PALETTE.moon;
  ctx.strokeStyle = '#b09a5e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mx, my, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(progress >= 1 ? 'lights-out · time to breathe' : progress >= 0.75 ? 'the moon is nearly down' : 'the moon is on its way down', 1143, 394);
  // Fireflies tucked in.
  panel(ctx, 1022, 412, 242, 96, 'FIREFLIES · CLICK TO TUCK IN');
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${s.firefliesTucked} of ${FIREFLY_COUNT} tucked in`, 1036, 458);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('each one hushes the room a little more', 1036, 480);
}

function drawBanner(ctx, s) {
  const { text, age, life } = s.banner;
  if (age > life) return;
  const fade = age > life - 1 ? (life - age) : 1;
  ctx.save();
  ctx.globalAlpha = clamp(fade, 0, 1);
  ctx.font = `700 17px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  const x = (FIELD.width - w) / 2;
  rr(ctx, x, 68, w, 36, 18);
  ctx.fillStyle = PALETTE.banner;
  ctx.fill();
  ctx.fillStyle = '#f4ead6';
  ctx.textAlign = 'center';
  ctx.fillText(text, FIELD.width / 2, 91);
  ctx.restore();
}

function drawControls(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(28,24,44,0.92)';
  rr(ctx, 16, 648, 1248, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#f4ead6';
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'left';
  const items = [
    ['← →', 'turn the ring'],
    ['CLICK', 'choose a ring · tuck a firefly'],
    ['1 2 3', 'pick a ring'],
    ['H hold', 'hush the room'],
  ];
  let x = 34;
  for (const [key, label] of items) {
    rr(ctx, x, 664, ctx.measureText(key).width + 16, 24, 6);
    ctx.fillStyle = 'rgba(244,234,214,0.16)';
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(key, x + 8, 681);
    x += ctx.measureText(key).width + 24;
    ctx.fillStyle = '#cfc8de';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(label, x, 681);
    x += ctx.measureText(label).width + 30;
  }
  // Readiness chips on the right.
  const chips = [
    { label: 'TURN · READY', on: !s.breath.started },
    { label: s.hushHeld ? 'HUSHING…' : 'HUSH · READY', on: true },
    { label: s.breath.started ? 'BREATHE · NOW' : 'BREATHE · LATER', on: s.breath.started },
  ];
  let cx = 1248;
  ctx.font = `800 12px ${FONT}`;
  for (let i = chips.length - 1; i >= 0; i -= 1) {
    const chip = chips[i];
    const w = ctx.measureText(chip.label).width + 20;
    cx -= w;
    rr(ctx, cx, 664, w, 24, 12);
    ctx.fillStyle = chip.on ? '#7fae7a' : 'rgba(244,234,214,0.18)';
    ctx.fill();
    ctx.fillStyle = chip.on ? '#16240f' : '#cfc8de';
    ctx.textAlign = 'center';
    ctx.fillText(chip.label, cx + w / 2, 681);
    cx -= 10;
  }
}

function drawBreath(ctx, world, time) {
  const s = world.state;
  if (!s.breath.started || s.goodnight) return;
  const cycle = BREATH.inSeconds + BREATH.outSeconds;
  const into = s.breath.t % cycle;
  const inhale = into < BREATH.inSeconds;
  const p = inhale ? into / BREATH.inSeconds : 1 - (into - BREATH.inSeconds) / BREATH.outSeconds;
  const eased = p * p * (3 - 2 * p);
  const radius = 46 + eased * 52;
  ctx.save();
  ctx.globalAlpha = 0.92;
  const glow = ctx.createRadialGradient(DIAL.x, DIAL.y, 10, DIAL.x, DIAL.y, radius + 30);
  glow.addColorStop(0, 'rgba(191,227,255,0.35)');
  glow.addColorStop(1, 'rgba(191,227,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(DIAL.x, DIAL.y, radius + 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dfeeff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f4ead6';
  ctx.font = `800 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(inhale ? 'Breathe in…' : '…and out', DIAL.x, DIAL.y - 8);
  ctx.font = `600 14px ${FONT}`;
  ctx.fillStyle = '#cfc8de';
  ctx.fillText(`slow breath ${Math.min(s.breath.breaths + 1, BREATH.breaths)} of ${BREATH.breaths}`, DIAL.x, DIAL.y + 16);
  // Breath dots: one fills per finished breath.
  for (let i = 0; i < BREATH.breaths; i += 1) {
    ctx.fillStyle = i < s.breath.breaths ? '#ffd76a' : 'rgba(244,234,214,0.35)';
    ctx.beginPath();
    ctx.arc(DIAL.x - 20 + i * 20, DIAL.y + 44, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(13,10,30,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 340, 190, 600, 300, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, 340, 190, 600, 300, 20);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Lullock', 640, 282);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText('the bedtime puzzle that dims you to sleep', 640, 316);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('One slow puzzle. Turn the rings, tuck the stars in,', 640, 362);
  ctx.fillText('and let the room dim around you.', 640, 386);
  ctx.fillStyle = '#3a3357';
  ctx.font = `800 17px ${FONT}`;
  ctx.fillText('Press Space or click to begin · no rush, no score', 640, 442);
}

function drawGoodnight(ctx) {
  ctx.fillStyle = 'rgba(13,10,30,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 360, 210, 560, 260, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, 360, 210, 560, 260, 20);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 52px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Goodnight.', 640, 300);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText('The stars are tucked in, the lamp is low,', 640, 340);
  ctx.fillText('the room is quiet. Sleep well.', 640, 366);
  ctx.fillStyle = '#3a3357';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillText('Press Space to begin again, slowly', 640, 424);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(13,10,30,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 470, 290, 340, 120, 16);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Paused', 640, 340);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('the room waits for you', 640, 372);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    canvas.style.width = `${FIELD.width * scale}px`;
    canvas.style.height = `${FIELD.height * scale}px`;
  }
  window.addEventListener('resize', resize);
  resize();
  return {
    draw(world, screen) {
      const s = world.state;
      const time = s.time;
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      // Room wall.
      const wall = ctx.createLinearGradient(0, 0, 0, FIELD.height);
      wall.addColorStop(0, PALETTE.wallTop);
      wall.addColorStop(1, PALETTE.wallBottom);
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawSky(ctx, s, time);
      drawFireflies(ctx, s, time);
      drawLamp(ctx, s, time);
      drawDial(ctx, world, time);
      drawMoth(ctx, s, time);
      drawOwl(ctx, s, time, screen === SCREEN_PLAY);
      // The dimming veil settles over the room, never over the panels.
      if (s.dim > 0.01) {
        ctx.fillStyle = PALETTE.dimVeil;
        ctx.globalAlpha = s.dim * 0.42;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.globalAlpha = 1;
      }
      drawTopBar(ctx, world);
      drawLeftPanels(ctx, world);
      drawRightPanels(ctx, world);
      drawBanner(ctx, s);
      drawControls(ctx, world);
      drawBreath(ctx, world, time);
      if (screen === SCREEN_TITLE) drawTitle(ctx, s);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
      if (s.goodnight && screen !== SCREEN_TITLE) drawGoodnight(ctx);
    },
  };
}
