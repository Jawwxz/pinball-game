// Senja Pinball — canvas rendering: the dusk table, its rails and toys, the
// balls and flippers, the scoreboard panel, and the title / game-over screens.

import { CANVAS_H, CANVAS_W, COLORS, LANE, TABLE } from './config.js';

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, '#17102e');
  g.addColorStop(0.6, '#241645');
  g.addColorStop(1, '#3a1c4d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawTable(ctx, G) {
  // Felt.
  const felt = ctx.createRadialGradient(370, 300, 80, 370, 400, 520);
  felt.addColorStop(0, COLORS.feltGlow);
  felt.addColorStop(1, COLORS.felt);
  ctx.fillStyle = felt;
  ctx.beginPath();
  ctx.arc(370, 330, 330, Math.PI, 0);
  ctx.lineTo(700, 780);
  ctx.lineTo(40, 780);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();

  // A low dusk sun and a few stars over the upper table.
  const sun = ctx.createRadialGradient(370, 150, 8, 370, 150, 130);
  sun.addColorStop(0, 'rgba(255,123,61,0.85)');
  sun.addColorStop(0.45, 'rgba(255,123,61,0.28)');
  sun.addColorStop(1, 'rgba(255,123,61,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(370, 150, 130, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(370, 150, 34, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(245,240,255,0.8)';
  for (const [sx, sy, sr] of [[150, 90, 2], [560, 70, 2.2], [620, 150, 1.6], [110, 180, 1.8], [480, 60, 1.5], [250, 60, 1.4]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.fill();
  }

  // Table title painted on the felt.
  ctx.fillStyle = 'rgba(245,240,255,0.16)';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SENJA', 370, 620);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('P I N B A L L', 370, 648);
  ctx.restore();

  // Ramp: raised deck, two rails and support posts.
  const ramp = G.table.ramp;
  ctx.save();
  ctx.strokeStyle = '#241a4a';
  ctx.lineWidth = 34;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ramp.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = '#8f7fd0';
  ctx.lineWidth = 2;
  for (const off of [-15, 15]) {
    ctx.beginPath();
    ramp.points.forEach((p, i) => {
      const q = ramp.pointAt((i / (ramp.points.length - 1)) * ramp.total);
      const nx = -q.ty * off;
      const ny = q.tx * off;
      if (i === 0) ctx.moveTo(q.x + nx, q.y + ny);
      else ctx.lineTo(q.x + nx, q.y + ny);
    });
    ctx.stroke();
  }
  ctx.fillStyle = '#5c4a9e';
  for (const s of [0.25, 0.55, 0.85]) {
    const p = ramp.pointAt(ramp.total * s);
    ctx.fillRect(p.x - 2, p.y - 2, 4, 26);
  }
  ctx.restore();
}

function drawRails(ctx, G) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const seg of G.table.walls) {
    ctx.strokeStyle = COLORS.railDark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(seg.ax, seg.ay);
    ctx.lineTo(seg.bx, seg.by);
    ctx.stroke();
    ctx.strokeStyle = COLORS.rail;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(seg.ax, seg.ay);
    ctx.lineTo(seg.bx, seg.by);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBumpers(ctx, G) {
  for (const b of G.table.bumpers) {
    const glow = b.flash;
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 10 * glow, 0, TAU);
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.25 + 0.55 * glow;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fillStyle = '#241a4a';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = b.color;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.45, 0, TAU);
    ctx.fillStyle = glow > 0.4 ? '#ffffff' : b.color;
    ctx.fill();
    ctx.restore();
  }
}

function drawRollovers(ctx, G) {
  for (const r of G.table.rollovers) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, TAU);
    ctx.fillStyle = r.lit ? COLORS.gold : '#2a1d5e';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = r.lit ? '#fff2c4' : COLORS.panelLine;
    ctx.stroke();
    ctx.fillStyle = r.lit ? '#241a4a' : COLORS.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.letter, r.x, r.y + 0.5);
    ctx.restore();
  }
  for (const lane of G.table.inlanes) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, lane.r, 0, TAU);
    ctx.fillStyle = lane.lit ? COLORS.gold : '#2a1d5e';
    ctx.globalAlpha = lane.lit ? 1 : 0.7;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.strokeStyle = lane.lit ? '#fff2c4' : COLORS.panelLine;
    ctx.stroke();
    ctx.restore();
  }
}

function drawTargets(ctx, G) {
  for (const t of G.table.targets) {
    ctx.save();
    const y = t.down ? t.y + 14 : t.y;
    ctx.fillStyle = t.down ? '#3d2f6b' : '#ff5d8f';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    roundRect(ctx, t.x, y, t.w, t.h, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawSpinner(ctx, G) {
  const s = G.table.spinner;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-2, -s.len / 2, 4, s.len);
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, TAU);
  ctx.fillStyle = '#ff9f1c';
  ctx.fill();
  ctx.restore();
}

function drawSlings(ctx, G) {
  for (const s of G.table.slings) {
    ctx.save();
    ctx.beginPath();
    s.body.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = s.flash > 0.3 ? '#ffb84d' : '#3a2a6b';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.gold;
    ctx.stroke();
    ctx.restore();
  }
}

function drawFlipper(ctx, f) {
  const tip = f.tip();
  ctx.save();
  ctx.strokeStyle = COLORS.flipper;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(f.px, f.py);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(f.px, f.py);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(f.px, f.py, 9, 0, TAU);
  ctx.fillStyle = '#c9c2d6';
  ctx.fill();
  ctx.restore();
}

function drawBalls(ctx, G) {
  for (const b of G.balls) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(b.x + 3, b.y + 5, b.r, b.r * 0.6, 0, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();
    const g = ctx.createRadialGradient(b.x - 3, b.y - 4, 1, b.x, b.y, b.r + 1);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, COLORS.ball);
    g.addColorStop(1, '#8a84a8');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
}

function drawPlunger(ctx, G) {
  const charge = G.plungerCharge;
  const cx = (LANE.x0 + LANE.x1) / 2;
  ctx.save();
  // Spring: coils compress as the charge grows.
  ctx.strokeStyle = '#c9c2d6';
  ctx.lineWidth = 3;
  const baseY = LANE.floorY - 4;
  const topY = baseY - 46 + charge * 26;
  ctx.beginPath();
  for (let y = baseY; y >= topY; y -= 6) {
    ctx.moveTo(cx - 8, y);
    ctx.lineTo(cx + 8, y - 3);
  }
  ctx.stroke();
  ctx.fillStyle = '#ff9f1c';
  ctx.fillRect(cx - 12, topY - 8, 24, 10);
  if (charge > 0.02) {
    const h = charge * 120;
    const g = ctx.createLinearGradient(0, LANE.floorY - h, 0, LANE.floorY);
    g.addColorStop(0, '#ff5d8f');
    g.addColorStop(1, '#ffd166');
    ctx.fillStyle = g;
    ctx.fillRect(LANE.x1 + 6, LANE.floorY - h, 8, h);
  }
  ctx.restore();
}

function drawPanel(ctx, G) {
  const x = 740;
  ctx.save();
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, 20, 500, 760, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelLine;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SCORE', x + 28, 66);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(G.scoring.score.toLocaleString('en-US'), x + 28, 122);

  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('HIGH SCORE', x + 28, 158);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(G.highScore.toLocaleString('en-US'), x + 28, 188);

  // Balls left.
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('BALLS', x + 28, 232);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + 40 + i * 30, 258, 10, 0, TAU);
    ctx.fillStyle = i < G.ballsLeft ? '#e8e6f0' : '#3d2f6b';
    ctx.fill();
  }

  // Multiplier and ramp combo.
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('MULTIPLIER', x + 28, 306);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(`x${G.scoring.multiplier}`, x + 28, 338);
  if (G.scoring.rampCombo > 1) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`RAMP COMBO x${G.scoring.rampCombo}`, x + 150, 338);
  }

  // SENJA letters.
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SENJA — LIGHT ALL THREE FOR MULTIBALL', x + 28, 384);
  const letters = ['S', 'E', 'N'];
  letters.forEach((L, i) => {
    const lit = G.table.rollovers[i].lit;
    ctx.beginPath();
    ctx.arc(x + 44 + i * 44, 414, 16, 0, TAU);
    ctx.fillStyle = lit ? COLORS.gold : '#2a1d5e';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = lit ? '#fff2c4' : COLORS.panelLine;
    ctx.stroke();
    ctx.fillStyle = lit ? '#241a4a' : COLORS.dim;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(L, x + 44 + i * 44, 419);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Targets down: ${G.scoring.targetsDown} / 3`, x + 200, 419);

  // Skill shot indicator.
  if (G.scoring.skillArmed) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('SKILL SHOT LIVE — hit a lit rollover!', x + 28, 458);
  }

  // How to play.
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', x + 28, 500);
  ctx.fillStyle = '#c9c2d6';
  ctx.font = '15px/1.7 system-ui, sans-serif';
  const lines = [
    'Z / ← left flipper · / / → right flipper',
    'Hold Space to charge the plunger, release to launch',
    'Bumpers 100 · slings 50 · targets 250 · ramp 500',
    'All 3 targets: multiplier +1 (max x5)',
    'Light S-E-N for multiball · ramp twice for a combo',
    'Drain all 3 balls and the game is over',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 28, 528 + i * 26));

  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Senja Pinball — an original dusk table. No network, no files loaded.', x + 28, 748);
  ctx.restore();
}

function drawMessages(ctx, G) {
  ctx.save();
  ctx.textAlign = 'center';
  G.scoring.messages.forEach((m, i) => {
    const a = 1 - m.t / m.ttl;
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(m.text, 370, 480 + i * 36);
  });
  ctx.restore();
}

function drawOverlay(ctx, G) {
  ctx.save();
  ctx.textAlign = 'center';
  if (G.phase === 'attract') {
    ctx.fillStyle = 'rgba(13,9,25,0.72)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('SENJA', 640, 300);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('P I N B A L L', 640, 356);
    ctx.fillStyle = '#c9c2d6';
    ctx.font = '21px system-ui, sans-serif';
    ctx.fillText('Flippers, bumpers, ramps and a drain — chase the score as dusk falls.', 640, 410);
    const blink = 0.55 + 0.45 * Math.sin(G.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to start', 640, 480);
    ctx.globalAlpha = 1;
  } else if (G.phase === 'ready') {
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Hold SPACE to charge the plunger — release to launch', 370, 90);
  } else if (G.phase === 'gameover') {
    ctx.fillStyle = 'rgba(13,9,25,0.78)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('GAME OVER', 640, 300);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(`Score ${G.scoring.score.toLocaleString('en-US')}`, 640, 368);
    ctx.fillStyle = '#c9c2d6';
    ctx.font = '21px system-ui, sans-serif';
    ctx.fillText(`High score ${G.highScore.toLocaleString('en-US')} — press R to play again`, 640, 416);
  } else if (G.phase === 'paused') {
    ctx.fillStyle = 'rgba(13,9,25,0.6)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', 640, 400);
  }
  ctx.restore();
}

export function draw(ctx, G) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackground(ctx);
  drawTable(ctx, G);
  drawRails(ctx, G);
  drawBumpers(ctx, G);
  drawRollovers(ctx, G);
  drawTargets(ctx, G);
  drawSpinner(ctx, G);
  drawSlings(ctx, G);
  drawFlipper(ctx, G.leftFlipper);
  drawFlipper(ctx, G.rightFlipper);
  drawBalls(ctx, G);
  drawPlunger(ctx, G);
  drawPanel(ctx, G);
  drawMessages(ctx, G);
  drawOverlay(ctx, G);
}
