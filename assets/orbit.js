// The light circles once per example. One third of the dial belongs to each step.
(function () {
  'use strict';
  const tau = 2 * Math.PI;
  const { sin, cos, PI } = Math;
  const start = -PI / 2;

  function point(angle, thread, phase) {
    const turn = angle * 1.5 - phase;
    const bend = thread * 1.65 * sin(turn+1.2) + 0.5 * sin(3 * angle + phase);
    const r = 222 + 10 * sin(angle * 3 - phase) +
      51 * thread * cos(turn) + (1 - thread * thread) * 32 * sin(2 * turn + bend);
    return [r * cos(angle), r * sin(angle)];
  }

  function drawOrbit(c, size, progress) {
    const phase = progress * tau;
    c.save();
    c.clearRect(0, 0, size, size);
    c.scale(size / 600, size / 600);
    c.translate(300, 300);
    c.lineCap = 'round';
    // Fixed scale and three brass registration marks.
    for (let i = 0; i < 180; i++) {
      const angle = start + tau * i / 180;
      const major = i % 60 === 0;
      const r = major ? 278 : i % 5 ? 288 : 285;
      c.strokeStyle = major ? '#faf4dc' : i / 180 < progress ? '#d08150' : '#373638';
      c.lineWidth = major ? 1.7 : 1;
      c.beginPath();
      c.moveTo(r * cos(angle), r * sin(angle));
      c.lineTo(292 * cos(angle), 292 * sin(angle));
      c.stroke();
    }
    c.globalCompositeOperation = 'lighter';
    const tint = c.createConicGradient(phase + 0.4, 0, 0);
    for (const [at, color] of [
      [0, '#ff480a'], [.12, '#ff872a'], [.24, '#fa420e'], [.35, '#511108'],
      [.48, '#ff6425'], [.58, '#ffb769'], [.68, '#d23309'], [.86, '#6d200c'], [1, '#ff480a']
    ]) tint.addColorStop(at, color);

    // A half twist at the seam joins opposite edges of the ribbon.
    c.strokeStyle = tint;
    const threads = size < 800 ? 56 : 78, samples = 200;
    for (let j = 0; j < threads; j++) {
      const f = j / (threads - 1);
      c.beginPath();
      for (let i = 0; i <= samples; i++) {
        const [x, y] = point(i / samples * tau, 2 * f - 1, phase);
        c.lineTo(x, y);
      }
      c.lineWidth = j % 5 === 0 ? 1.25 : 1.0;
      c.globalAlpha = 0.48 + 0.2 * cos(tau*f) + 0.16 * cos((j - (threads-1)/2) * 1.81);
      c.stroke();
    }
    c.globalAlpha = 1;
    const a = start + phase;
    for (const theta of [a, a - 0.04, a - 0.09]) {
      const x = cos(theta) * 289, y = sin(theta) * 289;
      const glow = c.createRadialGradient(x,y,0,x,y,22);
      glow.addColorStop(0, '#ff763489');
      glow.addColorStop(1, '#ff420000');
      c.fillStyle = glow;
      c.fillRect(x-22,y-22,44,44);
    }
    c.fillStyle = '#fff4c8';
    c.beginPath();
    c.arc(cos(a)*289,sin(a)*289,4.2,0,tau);
    c.fill();
    c.restore();
  }

  // Export the drawing routine for offline renders as well as the browser.
  if (typeof module !== 'undefined') module.exports = drawOrbit;
  else window.drawOrbit = drawOrbit;
})();
