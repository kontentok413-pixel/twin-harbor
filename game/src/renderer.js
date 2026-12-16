import { PANEL_HEIGHT, PANEL_WIDTH } from './scenes.js';

/**
 * Renders a complete scene panel (left = original, right = compare with 7 differences)
 * plus overlay markers (found rings, hint pulse, wrong clicks, reticle).
 */
export function renderPanel(ctx, scene, state, isRightPanel) {
  ctx.save();
  ctx.clearRect(0, 0, PANEL_WIDTH, PANEL_HEIGHT);

  if (scene.id === 'harbor') {
    drawHarborScene(ctx, isRightPanel);
  } else if (scene.id === 'market') {
    drawMarketScene(ctx, isRightPanel);
  } else {
    drawObservatoryScene(ctx, isRightPanel);
  }

  drawMarkers(ctx, scene, state);
  ctx.restore();
}

export function renderLoupe(ctx, sourceCanvas, pointer, logicalW, logicalH) {
  if (!pointer.active) return;
  const radius = 44;
  const zoom = 1.85;
  const cx = Math.max(radius + 8, Math.min(logicalW - radius - 8, pointer.x));
  const cy = Math.max(radius + 8, Math.min(logicalH - radius - 8, pointer.y));

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  const sx = ((pointer.x - radius / zoom) / logicalW) * sourceCanvas.width;
  const sy = ((pointer.y - radius / zoom) / logicalH) * sourceCanvas.height;
  const sw = ((radius * 2) / zoom / logicalW) * sourceCanvas.width;
  const sh = ((radius * 2) / zoom / logicalH) * sourceCanvas.height;

  ctx.fillStyle = '#09111e';
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(244, 185, 66, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy);
  ctx.lineTo(cx + 8, cy);
  ctx.moveTo(cx, cy - 8);
  ctx.lineTo(cx, cy + 8);
  ctx.stroke();
  ctx.restore();
}

function drawMarkers(ctx, scene, state) {
  const pulse = state.shotMode ? 0.65 : 0.5 + 0.5 * Math.sin(state.elapsedMs * 0.006);

  // Found difference rings (drawn identically on both panels)
  for (let i = 0; i < scene.differences.length; i += 1) {
    const diff = scene.differences[i];
    if (!state.foundIds.includes(diff.id)) continue;

    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.32)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, diff.r + 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, diff.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, diff.r - 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Celebration bursts on recent finds
  for (const burst of state.findBursts) {
    const progress = 1 - burst.ttl / 0.75;
    ctx.save();
    ctx.strokeStyle = `rgba(253, 230, 138, ${1 - progress})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, 18 + progress * 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Active hint halo
  if (state.activeHintId) {
    const target = scene.differences.find((d) => d.id === state.activeHintId);
    if (target) {
      ctx.save();
      ctx.strokeStyle = `rgba(244, 185, 66, ${0.45 + 0.45 * pulse})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r + 10 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 185, 66, 0.12)';
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Wrong click X marks
  for (const miss of state.wrongMarks) {
    const alpha = Math.min(1, miss.ttl / 0.65);
    ctx.save();
    ctx.strokeStyle = `rgba(248, 113, 113, ${alpha})`;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(miss.x - 10, miss.y - 10);
    ctx.lineTo(miss.x + 10, miss.y + 10);
    ctx.moveTo(miss.x + 10, miss.y - 10);
    ctx.lineTo(miss.x - 10, miss.y + 10);
    ctx.stroke();
    ctx.restore();
  }

  // Keyboard navigation reticle
  if (state.reticle.visible && state.mode === 'playing') {
    const { x, y } = state.reticle;
    ctx.save();
    ctx.strokeStyle = '#f4b942';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 22, y);
    ctx.lineTo(x - 10, y);
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x + 22, y);
    ctx.moveTo(x, y - 22);
    ctx.lineTo(x, y - 10);
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x, y + 22);
    ctx.stroke();
    ctx.restore();
  }
}

/* ============================================================================
 * SCENE 1: HARBOR AT DAWN
 * ========================================================================== */
function drawHarborScene(ctx, isRight) {
  // Dawn sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 225);
  sky.addColorStop(0, '#1e3557');
  sky.addColorStop(0.45, '#4b6b8f');
  sky.addColorStop(0.8, '#e38c64');
  sky.addColorStop(1, '#ffd480');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_WIDTH, 225);

  // Rising sun & warm halo
  const sunGlow = ctx.createRadialGradient(255, 200, 8, 255, 200, 120);
  sunGlow.addColorStop(0, 'rgba(255, 245, 195, 0.95)');
  sunGlow.addColorStop(0.3, 'rgba(255, 205, 110, 0.45)');
  sunGlow.addColorStop(1, 'rgba(255, 160, 90, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(110, 65, 290, 165);

  ctx.fillStyle = '#fff5cc';
  ctx.beginPath();
  ctx.arc(255, 202, 26, 0, Math.PI * 2);
  ctx.fill();

  // Layered dawn clouds
  drawCloud(ctx, 130, 56, 1.0, 'rgba(255, 228, 204, 0.55)');
  drawCloud(ctx, 415, 48, 1.15, 'rgba(255, 220, 195, 0.45)');
  drawCloud(ctx, 520, 74, 0.75, 'rgba(255, 232, 210, 0.4)');

  // Fixed gulls + Diff #2 (sky-gull at 208, 70 on Right only)
  drawGull(ctx, 152, 82, 0.9);
  drawGull(ctx, 250, 56, 0.8);
  drawGull(ctx, 446, 68, 0.75);
  if (isRight) {
    drawGull(ctx, 208, 70, 1.05);
  }

  // Distant mountain headland
  ctx.fillStyle = '#384c6b';
  ctx.beginPath();
  ctx.moveTo(0, 225);
  ctx.lineTo(0, 180);
  ctx.quadraticCurveTo(85, 150, 175, 182);
  ctx.quadraticCurveTo(245, 198, 320, 184);
  ctx.quadraticCurveTo(395, 165, 470, 195);
  ctx.lineTo(600, 198);
  ctx.lineTo(600, 225);
  ctx.closePath();
  ctx.fill();

  // Harbor water
  const water = ctx.createLinearGradient(0, 225, 0, PANEL_HEIGHT);
  water.addColorStop(0, '#36658c');
  water.addColorStop(0.4, '#1e4b70');
  water.addColorStop(1, '#102c46');
  ctx.fillStyle = water;
  ctx.fillRect(0, 225, PANEL_WIDTH, PANEL_HEIGHT - 225);

  // Sun reflection shimmer path on water
  for (let i = 0; i < 11; i += 1) {
    const ry = 232 + i * 12;
    const rw = 46 - i * 2.2;
    ctx.fillStyle = `rgba(255, 225, 145, ${0.42 - i * 0.03})`;
    ctx.beginPath();
    ctx.roundRect(255 - rw / 2 + (i % 2 === 0 ? -3 : 4), ry, rw, 4, 2);
    ctx.fill();
  }

  // Lighthouse rocky island
  ctx.fillStyle = '#2b3648';
  ctx.beginPath();
  ctx.moveTo(286, 226);
  ctx.quadraticCurveTo(306, 186, 330, 186);
  ctx.quadraticCurveTo(364, 186, 378, 226);
  ctx.closePath();
  ctx.fill();

  // Lighthouse tower + Diff #3 (lighthouse-stripe at 330, 112)
  ctx.fillStyle = '#f5eedc';
  ctx.beginPath();
  ctx.moveTo(316, 188);
  ctx.lineTo(321, 76);
  ctx.lineTo(339, 76);
  ctx.lineTo(344, 188);
  ctx.closePath();
  ctx.fill();

  // Shading on lighthouse
  ctx.fillStyle = 'rgba(25, 38, 58, 0.18)';
  ctx.beginPath();
  ctx.moveTo(331, 76);
  ctx.lineTo(339, 76);
  ctx.lineTo(344, 188);
  ctx.lineTo(331, 188);
  ctx.closePath();
  ctx.fill();

  // Red lighthouse stripes (top, middle, bottom)
  ctx.fillStyle = '#c84238';
  ctx.fillRect(320, 86, 20, 12);
  if (!isRight) {
    ctx.fillRect(319, 108, 22, 12); // Diff #3: middle stripe missing on Right
  }
  ctx.fillRect(318, 134, 24, 13);

  // Lighthouse lantern room & warm beam
  ctx.fillStyle = '#1f2b3d';
  ctx.fillRect(317, 72, 26, 5);
  ctx.fillStyle = '#ffd466';
  ctx.fillRect(322, 59, 16, 13);
  ctx.fillStyle = '#c84238';
  ctx.beginPath();
  ctx.moveTo(319, 59);
  ctx.lineTo(330, 46);
  ctx.lineTo(341, 59);
  ctx.closePath();
  ctx.fill();

  // Faint lighthouse light beam
  const beam = ctx.createLinearGradient(338, 64, 490, 96);
  beam.addColorStop(0, 'rgba(255, 232, 138, 0.32)');
  beam.addColorStop(1, 'rgba(255, 232, 138, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(338, 62);
  ctx.lineTo(490, 42);
  ctx.lineTo(490, 118);
  ctx.lineTo(338, 69);
  ctx.closePath();
  ctx.fill();

  // Red Tugboat on midground water + Diff #5 (tugboat-porthole at 368, 238)
  ctx.save();
  ctx.fillStyle = '#b93832';
  ctx.beginPath();
  ctx.moveTo(324, 244);
  ctx.lineTo(410, 244);
  ctx.lineTo(400, 261);
  ctx.lineTo(332, 261);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2ead7';
  ctx.fillRect(342, 226, 52, 18);
  ctx.fillStyle = '#24354c';
  ctx.fillRect(340, 223, 56, 4);
  // Funnel
  ctx.fillStyle = '#24354c';
  ctx.fillRect(350, 210, 11, 13);
  ctx.fillStyle = '#f4b942';
  ctx.fillRect(350, 214, 11, 3);
  // 3 portholes on Left, 2 on Right
  const portholeXs = isRight ? [353, 383] : [353, 368, 383];
  for (const px of portholeXs) {
    ctx.fillStyle = '#f4b942';
    ctx.beginPath();
    ctx.arc(px, 236, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d344f';
    ctx.beginPath();
    ctx.arc(px, 236, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Docked Sailboat on right + Diff #4 (signal-pennant at 492, 94)
  ctx.save();
  // Mast & rigging
  ctx.strokeStyle = '#3d281a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(492, 244);
  ctx.lineTo(492, 84);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(235, 224, 200, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(492, 88);
  ctx.lineTo(436, 242);
  ctx.moveTo(492, 88);
  ctx.lineTo(548, 242);
  ctx.stroke();
  // Main sail
  ctx.fillStyle = '#fbf4e4';
  ctx.beginPath();
  ctx.moveTo(490, 102);
  ctx.lineTo(444, 228);
  ctx.lineTo(490, 228);
  ctx.closePath();
  ctx.fill();
  // Jib sail
  ctx.fillStyle = '#f0dec0';
  ctx.beginPath();
  ctx.moveTo(495, 114);
  ctx.lineTo(540, 228);
  ctx.lineTo(495, 228);
  ctx.closePath();
  ctx.fill();
  // Hull
  ctx.fillStyle = '#1d4b6e';
  ctx.beginPath();
  ctx.moveTo(430, 240);
  ctx.lineTo(554, 240);
  ctx.lineTo(540, 266);
  ctx.lineTo(444, 266);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4b942';
  ctx.fillRect(435, 244, 114, 4);

  // Top mast pennant (Diff #4: coral red vs teal cyan)
  ctx.fillStyle = isRight ? '#14b8a6' : '#ef4444';
  ctx.beginPath();
  ctx.moveTo(492, 86);
  ctx.lineTo(524, 94);
  ctx.lineTo(492, 102);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Left Boathouse + Diff #1 (wharf-clock at 96, 146)
  ctx.save();
  // Building body
  ctx.fillStyle = '#334d6e';
  ctx.fillRect(24, 162, 134, 108);
  // Horizontal siding lines
  ctx.strokeStyle = 'rgba(15, 28, 46, 0.35)';
  ctx.lineWidth = 1;
  for (let sy = 172; sy < 268; sy += 10) {
    ctx.beginPath();
    ctx.moveTo(24, sy);
    ctx.lineTo(158, sy);
    ctx.stroke();
  }
  // Roof gable
  ctx.fillStyle = '#8b3e35';
  ctx.beginPath();
  ctx.moveTo(14, 164);
  ctx.lineTo(91, 112);
  ctx.lineTo(168, 164);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#692a23';
  ctx.fillRect(14, 160, 154, 6);

  // Warm glowing window & arched door
  ctx.fillStyle = '#ffd573';
  ctx.fillRect(42, 188, 28, 32);
  ctx.strokeStyle = '#1e2c42';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 188, 28, 32);
  ctx.beginPath();
  ctx.moveTo(56, 188);
  ctx.lineTo(56, 220);
  ctx.moveTo(42, 204);
  ctx.lineTo(70, 204);
  ctx.stroke();

  ctx.fillStyle = '#1b283b';
  ctx.beginPath();
  ctx.roundRect(96, 192, 38, 78, [18, 18, 0, 0]);
  ctx.fill();

  // Wharf clock at (96, 146) (Diff #1: hands 06:15 vs 10:05)
  ctx.fillStyle = '#f4b942';
  ctx.beginPath();
  ctx.arc(96, 146, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath();
  ctx.arc(96, 146, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c2636';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isRight) {
    // 10:05 hands
    ctx.moveTo(96, 146);
    ctx.lineTo(89, 140);
    ctx.moveTo(96, 146);
    ctx.lineTo(103, 137);
  } else {
    // 06:15 hands
    ctx.moveTo(96, 146);
    ctx.lineTo(96, 155);
    ctx.moveTo(96, 146);
    ctx.lineTo(106, 146);
  }
  ctx.stroke();
  ctx.fillStyle = '#1c2636';
  ctx.beginPath();
  ctx.arc(96, 146, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Wooden Foreground Pier
  ctx.save();
  // Pilings
  for (const px of [38, 108, 188, 258]) {
    ctx.fillStyle = '#3b2618';
    ctx.fillRect(px - 8, 278, 16, 112);
    ctx.fillStyle = '#573a27';
    ctx.fillRect(px - 8, 278, 6, 112);
  }
  // Deck planks
  ctx.fillStyle = '#6c4932';
  ctx.beginPath();
  ctx.moveTo(0, 268);
  ctx.lineTo(278, 268);
  ctx.lineTo(310, 390);
  ctx.lineTo(0, 390);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#472e1e';
  ctx.lineWidth = 2;
  for (let py = 282; py < 390; py += 16) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(280 + (py - 268) * 0.25, py);
    ctx.stroke();
  }

  // Mooring bollard & coiled rope
  ctx.fillStyle = '#253142';
  ctx.fillRect(244, 246, 18, 24);
  ctx.fillRect(240, 242, 26, 6);
  ctx.strokeStyle = '#d8b989';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(226, 336, 18, 9, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cargo crates + Diff #6 (crate-anchor at 168, 300)
  ctx.fillStyle = '#9c6c46';
  ctx.fillRect(142, 276, 52, 48);
  ctx.strokeStyle = '#573720';
  ctx.lineWidth = 2;
  ctx.strokeRect(142, 276, 52, 48);
  ctx.beginPath();
  ctx.moveTo(142, 286);
  ctx.lineTo(194, 286);
  ctx.moveTo(142, 314);
  ctx.lineTo(194, 314);
  ctx.stroke();

  // Painted navy anchor emblem on crate (Left only)
  if (!isRight) {
    ctx.strokeStyle = '#1b3554';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(168, 290);
    ctx.lineTo(168, 309);
    ctx.moveTo(161, 296);
    ctx.lineTo(175, 296);
    ctx.arc(168, 302, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Side crate
  ctx.fillStyle = '#855836';
  ctx.fillRect(102, 294, 38, 34);
  ctx.strokeStyle = '#4e2f19';
  ctx.strokeRect(102, 294, 38, 34);
  ctx.restore();

  // Channel Buoy in lower right + Diff #7 (buoy-lantern at 522, 320)
  ctx.save();
  // Water ripples around buoy
  ctx.strokeStyle = 'rgba(180, 225, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(522, 348, 28, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Buoy body
  ctx.fillStyle = '#c84238';
  ctx.beginPath();
  ctx.ellipse(522, 340, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f6efe0';
  ctx.fillRect(512, 320, 20, 18);
  ctx.fillStyle = '#c84238';
  ctx.fillRect(512, 326, 20, 6);
  // Top beacon (Diff #7: golden lantern vs flat green cap)
  if (!isRight) {
    ctx.fillStyle = '#ffd159';
    ctx.beginPath();
    ctx.arc(522, 312, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#10b981';
    ctx.fillRect(513, 313, 18, 7);
  }
  ctx.restore();

  // Subtle water ripples
  ctx.strokeStyle = 'rgba(165, 215, 255, 0.22)';
  ctx.lineWidth = 1.4;
  for (const [rx, ry, rw] of [
    [325, 290, 42],
    [418, 280, 34],
    [388, 346, 52],
    [455, 368, 38],
  ]) {
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.stroke();
  }
}

/* ============================================================================
 * SCENE 2: LANTERN NIGHT MARKET
 * ========================================================================== */
function drawMarketScene(ctx, isRight) {
  // Deep indigo twilight sky
  const sky = ctx.createLinearGradient(0, 0, 0, 185);
  sky.addColorStop(0, '#0a1226');
  sky.addColorStop(0.65, '#192a4f');
  sky.addColorStop(1, '#2b3e68');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_WIDTH, 185);

  // Stars
  for (const [sx, sy, sr] of [
    [45, 34, 1.5],
    [175, 28, 1.3],
    [255, 45, 1.8],
    [352, 26, 1.4],
    [438, 42, 1.6],
    [548, 32, 1.5],
  ]) {
    ctx.fillStyle = 'rgba(255, 248, 215, 0.8)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crescent Moon
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(88, 60, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111e39';
  ctx.beginPath();
  ctx.arc(95, 55, 16, 0, Math.PI * 2);
  ctx.fill();

  // Diff #1: Bright golden star beside moon (Left only)
  if (!isRight) {
    drawFivePointStar(ctx, 118, 66, 7.5, '#fbbf24');
  }

  // Background distant tiled roofs
  ctx.fillStyle = '#18243c';
  ctx.fillRect(0, 130, PANEL_WIDTH, 175);

  // Left Noodle Stall Building
  ctx.fillStyle = '#2c2233';
  ctx.fillRect(36, 146, 204, 164);
  // Roof
  ctx.fillStyle = '#47364f';
  ctx.beginPath();
  ctx.moveTo(22, 148);
  ctx.lineTo(138, 102);
  ctx.lineTo(254, 148);
  ctx.closePath();
  ctx.fill();

  // Warm interior glow of noodle stall
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(54, 224, 168, 66);
  ctx.fillStyle = 'rgba(255, 240, 195, 0.85)';
  ctx.fillRect(62, 232, 152, 42);
  // Steaming noodle bowls & hanging sign
  ctx.fillStyle = '#78350f';
  ctx.fillRect(92, 170, 92, 22);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NOODLES', 138, 185);
  // Counter & steaming pot
  ctx.fillStyle = '#5c341d';
  ctx.fillRect(50, 272, 176, 38);
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(114, 254, 34, 18);

  // Noodle stall striped awning + Diff #4 (awning-stripe at 148, 214)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(42, 198);
  ctx.lineTo(234, 198);
  ctx.lineTo(246, 230);
  ctx.lineTo(30, 230);
  ctx.closePath();
  ctx.fillStyle = '#fef3c7';
  ctx.fill();
  ctx.clip();

  const stripeIndices = isRight ? [0, 1, 2, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6];
  ctx.fillStyle = '#c84238';
  for (const idx of stripeIndices) {
    ctx.fillRect(42 + idx * 29, 198, 15, 34);
  }
  ctx.restore();

  // Right Market Spice & Pottery Building + Diff #3 (roof-weathervane at 472, 122)
  ctx.fillStyle = '#253147';
  ctx.fillRect(374, 156, 194, 154);
  ctx.fillStyle = '#3c4d6b';
  ctx.beginPath();
  ctx.moveTo(358, 158);
  ctx.lineTo(472, 126);
  ctx.lineTo(584, 158);
  ctx.closePath();
  ctx.fill();

  // Diff #3: Brass fish weathervane on gable peak (Left only)
  if (!isRight) {
    ctx.strokeStyle = '#fbbf24';
    ctx.fillStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(472, 126);
    ctx.lineTo(472, 114);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(470, 116, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(479, 116);
    ctx.lineTo(486, 111);
    ctx.lineTo(486, 121);
    ctx.closePath();
    ctx.fill();
  }

  // Warm spice shop interior
  ctx.fillStyle = '#d97706';
  ctx.fillRect(394, 214, 154, 82);
  ctx.fillStyle = '#4a2b17';
  ctx.fillRect(402, 222, 138, 68);
  // Shelves
  ctx.fillStyle = '#8a5632';
  ctx.fillRect(406, 244, 130, 5);
  ctx.fillRect(406, 272, 130, 5);

  // Spice jars on shelves + Diff #6 (spice-jar at 446, 266)
  const topJars = [
    [420, '#ef4444'],
    [448, '#fbbf24'],
    [478, '#10b981'],
    [510, '#f97316'],
  ];
  for (const [jx, col] of topJars) {
    ctx.fillStyle = col;
    ctx.fillRect(jx - 7, 229, 14, 15);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(jx - 5, 226, 10, 3);
  }
  const midJars = isRight
    ? [
        [420, '#fbbf24'],
        [478, '#ef4444'],
        [510, '#10b981'],
      ]
    : [
        [420, '#fbbf24'],
        [446, '#3b82f6'], // Diff #6: Cobalt spice jar on Left
        [478, '#ef4444'],
        [510, '#10b981'],
      ];
  for (const [jx, col] of midJars) {
    ctx.fillStyle = col;
    ctx.fillRect(jx - 8, 256, 16, 16);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(jx - 5, 253, 10, 3);
  }

  // Center Plaza Wooden Signpost + Diff #5 (pier-sign-number at 318, 198)
  ctx.fillStyle = '#472f1e';
  ctx.fillRect(314, 174, 8, 134);
  ctx.fillStyle = '#a46f44';
  ctx.beginPath();
  ctx.roundRect(274, 182, 88, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#5c381f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff5db';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isRight ? 'PIER 7' : 'PIER 4', 318, 202);

  // Festoon string of glowing paper lanterns + Diff #2 (jade-lantern at 286, 96)
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(88, 76);
  ctx.quadraticCurveTo(260, 114, 434, 76);
  ctx.stroke();

  const lanterns = [
    [130, 88, '#ef4444'],
    [182, 95, '#f59e0b'],
    [234, 98, '#ef4444'],
    [286, 96, isRight ? '#10b981' : '#ef4444'], // Diff #2: crimson vs jade green
    [338, 93, '#f59e0b'],
    [390, 86, '#ef4444'],
  ];
  for (const [lx, ly, col] of lanterns) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
    glow.addColorStop(0, col);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(lx - 5, ly - 14, 10, 3);
    ctx.fillRect(lx - 5, ly + 11, 10, 3);
  }

  // Cobblestone Market Street
  const street = ctx.createLinearGradient(0, 306, 0, PANEL_HEIGHT);
  street.addColorStop(0, '#212b3d');
  street.addColorStop(1, '#121824');
  ctx.fillStyle = street;
  ctx.fillRect(0, 306, PANEL_WIDTH, PANEL_HEIGHT - 306);

  // Subtle cobblestones
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let row = 0; row < 4; row += 1) {
    const cy = 318 + row * 18;
    for (let col = 0; col < 12; col += 1) {
      const cx = col * 52 + (row % 2) * 24;
      ctx.beginPath();
      ctx.roundRect(cx, cy, 44, 12, 4);
      ctx.stroke();
    }
  }

  // Foreground crate with sleeping orange cat + Diff #7 (copper-kettle at 214, 328)
  ctx.fillStyle = '#8b5a36';
  ctx.fillRect(140, 322, 52, 40);
  ctx.strokeStyle = '#533219';
  ctx.lineWidth = 2;
  ctx.strokeRect(140, 322, 52, 40);

  // Sleeping cat on crate
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.ellipse(166, 316, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(178, 314, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Diff #7: Copper kettle beside crate (Left only)
  if (!isRight) {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(214, 332, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(214, 322, 7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(210, 321, 8, 3);
  }

  // Potted bamboo on right foreground
  ctx.fillStyle = '#6b3e26';
  ctx.fillRect(528, 326, 28, 34);
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(536, 326);
  ctx.lineTo(532, 266);
  ctx.moveTo(546, 326);
  ctx.lineTo(552, 274);
  ctx.stroke();
}

/* ============================================================================
 * SCENE 3: OBSERVATORY TERRACE
 * ========================================================================== */
function drawObservatoryScene(ctx, isRight) {
  // Golden-hour sunset sky
  const sky = ctx.createLinearGradient(0, 0, 0, 235);
  sky.addColorStop(0, '#202652');
  sky.addColorStop(0.5, '#6b477d');
  sky.addColorStop(0.85, '#e07a5f');
  sky.addColorStop(1, '#f4b942');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_WIDTH, 235);

  // Sunset bay on right horizon
  const bay = ctx.createLinearGradient(340, 105, 600, 235);
  bay.addColorStop(0, '#4d6f96');
  bay.addColorStop(1, '#264366');
  ctx.fillStyle = bay;
  ctx.fillRect(340, 105, 260, 130);

  // Distant islands
  ctx.fillStyle = '#2d3756';
  ctx.beginPath();
  ctx.moveTo(330, 118);
  ctx.quadraticCurveTo(410, 88, 495, 112);
  ctx.quadraticCurveTo(545, 96, 600, 114);
  ctx.lineTo(600, 126);
  ctx.lineTo(330, 126);
  ctx.closePath();
  ctx.fill();

  // Distant Bay Sailboat + Diff #3 (distant-sail at 498, 102)
  ctx.save();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.moveTo(484, 114);
  ctx.lineTo(512, 114);
  ctx.lineTo(506, 120);
  ctx.lineTo(490, 120);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(498, 86);
  ctx.lineTo(498, 112);
  ctx.lineTo(486, 112);
  ctx.closePath();
  ctx.fill();
  if (!isRight) {
    // Second jib sail on Left only
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(500, 91);
    ctx.lineTo(511, 112);
    ctx.lineTo(500, 112);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Cypress trees behind left terrace
  for (const [tx, th] of [
    [46, 130],
    [76, 115],
    [296, 122],
  ]) {
    ctx.fillStyle = '#1d4a3a';
    ctx.beginPath();
    ctx.ellipse(tx, 235 - th / 2, 14, th / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Observatory Dome & Drum + Diff #1 (dome-window) + Diff #2 (telescope-collar)
  ctx.save();
  // Stone base building
  ctx.fillStyle = '#d6c8b2';
  ctx.fillRect(92, 145, 130, 95);
  // Drum cylinder
  ctx.fillStyle = '#c4b399';
  ctx.fillRect(102, 100, 110, 46);
  // Dome hemisphere
  ctx.fillStyle = '#2d6a62';
  ctx.beginPath();
  ctx.arc(157, 102, 55, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  // Dome ribs
  ctx.strokeStyle = '#e5c158';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(157, 102, 55, Math.PI, 0);
  ctx.stroke();

  // Telescope barrel sticking out to upper right
  ctx.save();
  ctx.translate(205, 86);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#d4a238';
  ctx.fillRect(0, -8, 110, 16);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(106, -10, 8, 20);
  // Diff #2: Finder scope & brass collar on Right only
  if (isRight) {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(72, -14, 34, 6);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(86, -10, 8, 20);
  }
  ctx.restore();

  // Diff #1: Round drum porthole window at (156, 120) — lit gold vs dark shuttered
  ctx.fillStyle = '#5c4b3b';
  ctx.beginPath();
  ctx.arc(156, 120, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isRight ? '#1e293b' : '#fde047';
  ctx.beginPath();
  ctx.arc(156, 120, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stone Terrace Floor (checkered tiles)
  ctx.fillStyle = '#a89984';
  ctx.fillRect(0, 236, PANEL_WIDTH, PANEL_HEIGHT - 236);
  for (let row = 0; row < 6; row += 1) {
    const ty = 268 + row * 22;
    for (let col = 0; col < 15; col += 1) {
      if ((row + col) % 2 === 0) {
        ctx.fillStyle = 'rgba(72, 60, 48, 0.22)';
        ctx.fillRect(col * 44, ty, 44, 22);
      }
    }
  }

  // Stone Balustrade Wall
  ctx.fillStyle = '#d7cbb8';
  ctx.fillRect(0, 260, 560, 12);
  ctx.fillStyle = '#bfb099';
  for (let bx = 26; bx < 540; bx += 28) {
    ctx.fillRect(bx, 238, 10, 24);
  }
  ctx.fillStyle = '#e6dccb';
  ctx.fillRect(0, 232, 560, 8);
  // Parapet pier posts
  ctx.fillStyle = '#cfc2ad';
  ctx.fillRect(90, 226, 28, 46);
  ctx.fillRect(508, 226, 28, 46);

  // Diff #4: Stone Urn on left parapet pier at (104, 246) (Left only)
  if (!isRight) {
    ctx.fillStyle = '#e7decb';
    ctx.beginPath();
    ctx.moveTo(95, 226);
    ctx.lineTo(113, 226);
    ctx.lineTo(116, 210);
    ctx.lineTo(92, 210);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(104, 206, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center Sundial Pedestal + Diff #5 (sundial-numeral at 282, 248)
  ctx.save();
  ctx.fillStyle = '#cfc2ad';
  ctx.fillRect(268, 242, 28, 66);
  ctx.fillStyle = '#e5dccb';
  ctx.fillRect(258, 234, 48, 10);
  ctx.fillRect(260, 304, 44, 10);
  // Bronze dial & gnomon
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.ellipse(282, 232, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.moveTo(282, 232);
  ctx.lineTo(294, 214);
  ctx.lineTo(286, 232);
  ctx.closePath();
  ctx.fill();
  // Carved Roman numeral plaque
  ctx.fillStyle = '#334155';
  ctx.fillRect(269, 252, 26, 16);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isRight ? 'IX' : 'XII', 282, 264);
  ctx.restore();

  // Potted Citrus Tree + Diff #6 (citrus-oranges at 422, 268)
  ctx.save();
  // Terracotta pot
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(404, 294);
  ctx.lineTo(440, 294);
  ctx.lineTo(434, 326);
  ctx.lineTo(410, 326);
  ctx.closePath();
  ctx.fill();
  // Trunk
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(422, 294);
  ctx.lineTo(422, 264);
  ctx.stroke();
  // Canopy
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.arc(422, 250, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(412, 242, 18, 0, Math.PI * 2);
  ctx.fill();

  const oranges = isRight
    ? [
        [406, 242],
        [436, 240],
        [422, 232],
      ]
    : [
        [406, 242],
        [436, 240],
        [422, 232],
        [414, 266], // Diff #6: 2 lower oranges missing on Right
        [430, 264],
      ];
  for (const [ox, oy] of oranges) {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(ox, oy, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Terrace Floor Brass Compass Inlay + Diff #7 (compass-inlay at 356, 338)
  ctx.save();
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(356, 338, 34, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4b942';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (!isRight) {
    // Crimson & gold 4-point compass star (Left only)
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(356, 322);
    ctx.lineTo(362, 338);
    ctx.lineTo(356, 354);
    ctx.lineTo(350, 338);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(328, 338);
    ctx.lineTo(356, 333);
    ctx.lineTo(384, 338);
    ctx.lineTo(356, 343);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* Shared vector primitives */
function drawCloud(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.arc(18, -4, 20, 0, Math.PI * 2);
  ctx.arc(38, 0, 15, 0, Math.PI * 2);
  ctx.arc(18, 6, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGull(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#fff9ed';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.quadraticCurveTo(-5, -6, 0, 0);
  ctx.quadraticCurveTo(5, -6, 11, 2);
  ctx.stroke();
  ctx.restore();
}

function drawFivePointStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.44;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
