// The diagram morphs continuously between one investigation and independent reads.
(function () {
  'use strict';
  const { PI, sin, cos } = Math;
  const tau = PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const fraction = t => t - Math.floor(t);

  function halo(c, x, y, radius, color, opacity) {
    const light = c.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color + '00');
    c.globalAlpha = opacity;
    c.fillStyle = light;
    c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }

  // Project a tilted bundle of orbits onto the page. Front strands catch more light.
  function nucleus(c, x, y, radius, turn, opacity, small) {
    if (opacity < .01) return;
    c.save();
    c.translate(x, y);
    c.rotate(.42 * sin(turn * 2) + turn);
    const rings = small ? 13 : 38;
    const samples = small ? 44 : 88;
    halo(c, 0, 0, radius * 1.9, '#ac2606', .34 * opacity);
    c.lineWidth = small ? .75 : .95;
    for (let j = 0; j < rings; j++) {
      const angle = j / rings * tau;
      const a = .84 * sin(angle + turn) + angle * .5;
      const tilt = .56 + .36 * cos(3 * angle + turn * 2);
      const depth = sin(angle * 2 - turn);
      c.strokeStyle = depth > .65 ? '#ffac54' : '#ff551a';
      c.globalAlpha = (.28 + .17 * depth) * opacity;
      c.beginPath();
      const ca = cos(a), sa = sin(a);
      for (let k = 0; k <= samples; k++) {
        const v = tau * k / samples;
        const r = radius * (1 + .085 * sin(v * 3 + turn * 2 + angle));
        const u = r * cos(v), w = tilt * r * sin(v);
        c.lineTo(ca * u - sa * w, sa * u + ca * w);
      }
      c.stroke();
    }
    for (let j = 0; j < (small ? 26 : 164); j++) {
      const theta = j * 2.39996 + turn * (1 + j % 3);
      const distance = radius * (1.06 + .36 * fraction(j * .472) + .06 * sin(j + turn * 4));
      const size = j % 7 === 0 ? 1.85 : 1.1;
      c.globalAlpha = opacity * (.44 + .4 * sin(j * 7 + turn * 3));
      c.fillStyle = j % 7 ? '#ff7c32' : '#ffdfac';
      c.fillRect(distance * cos(theta), distance * sin(theta), size, size);
    }
    halo(c, 0, 0, radius * .55, '#ff3c04', .65 * opacity);
    halo(c, 0, 0, radius * .18, '#ffb640', opacity);
    c.restore();
  }

  // Coordinates use the stream's direction as the x-axis, even on phones.
  function drawRelay(c, width, height, seconds, fresh, vertical) {
    c.save();
    c.clearRect(0, 0, width, height);
    if (vertical) c.transform(0, 1, 1, 0, 0, 0);
    const span = vertical ? width : height;
    const length = vertical ? height : width;
    const margin = length * (vertical ? .095 : .14);
    const run = length - 2 * margin;
    const turn = seconds / 8 * tau;
    const radius = Math.min(span * .214, run * .177);
    const amplitude = Math.min(span, run);
    const source = i => span * (i + .5) / 3;
    const target = i => span * (i + .5) / 4;
    const middle = span / 2;
    const strands = vertical ? 6 : 9;
    const steps = vertical ? 48 : 72;
    const pulse = (.5 + .5 * cos(turn * 4)) ** 5;
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';

    // A static constellation anchors the direction of travel behind the silk.
    c.fillStyle = '#ffbd97';
    for (let i = 1; i <= 240; i++) {
      c.globalAlpha = .14 + .11 * sin(i + turn * 2);
      c.fillRect(margin + run * fraction(i * .75488), span * fraction(i * .56984), 1.2, 1.2);
    }
    const ink = c.createLinearGradient(margin, 0, length - margin, 0);
    for (const [at, color] of [[0, '#ffb05a'], [.21, '#ff5c1b'], [.43, '#ef3f0a'],
      [.5, '#ff8b3c'], [.63, '#ff5312'], [.86, '#ff6a1b'], [1, '#ffc478']]) {
      ink.addColorStop(at, color);
    }

    for (let lane = 0; lane < 12; lane++) {
      const from = Math.floor(lane / 4), to = lane % 4;
      const start = source(from), end = target(to);
      const offset = lane * 2.4;
      const paths = [];
      // A shared midpoint for sweeper mode gives way to twelve direct paths.
      for (let k = 0; k <= steps; k++) {
        const p = k / steps;
        const half = p < .5 ? 2 * p : 2 * p - 1;
        const center = p < .5 ? mix(start, middle, ease(half)) : mix(middle, end, ease(half));
        const phase = p < .5 ? from * 2.1 : to * 1.7;
        const bend = sin(PI * half) * sin(half * tau - turn * 2 + phase);
        const read = Math.min(1, p / .87);
        const wave = sin(PI * read) * sin(p * tau - turn + offset);
        const base = mix(center + .049 * amplitude * bend,
          mix(start, end, ease(read)) + .088 * amplitude * wave, fresh);
        const envelope = mix(Math.abs(sin(PI * half)), sin(PI * read) + .16 * sin(PI * p), fresh);
        const wind = mix(phase, offset, fresh) + p * tau * 2 - 2 * turn;
        const spread = amplitude * envelope * mix(.045, .032, fresh);
        paths.push([margin + run * p, base, spread * sin(wind), spread * cos(wind)]);
      }

      for (let j = 0; j < strands; j++) {
        const twist = (j / strands - .5) * 2.7 + .6 * sin(offset);
        const u = cos(twist), v = sin(twist);
        c.globalAlpha = j === 0 ? .46 + .16 * fresh : .115 + .045 * fresh + .06 * cos(j * 3 + offset);
        c.lineWidth = j === 0 ? 1.15 : .85;
        c.strokeStyle = ink;
        c.beginPath();
        for (let k = 0; k <= steps; k++) {
          const pt = paths[k];
          c.lineTo(pt[0], pt[1] + pt[2] * u + pt[3] * v);
        }
        c.stroke();
      }

      // Streaks run along the same curves as their parent strands.
      for (let j = 0; j < 4; j++) {
        const progress = fraction(seconds * .5 + lane * .38197 + j * .25);
        const twist = .6 * sin(offset) + j * .64 - 1.35;
        const u = cos(twist), v = sin(twist);
        for (let tail = 0; tail <= (j ? 1 : 11); tail++) {
          const p = progress - tail * .004;
          if (p < 0) break;
          const k = Math.floor(p * steps), t = p * steps - k;
          const a = paths[k], b = paths[k + 1];
          const x = margin + run * p;
          const y = mix(a[1] + a[2] * u + a[3] * v, b[1] + b[2] * u + b[3] * v, t);
          if (!j && !tail) halo(c, x, y, vertical ? 10 : 14, '#ff6209', .52);
          c.fillStyle = tail ? '#ff802d' : '#ffe2a6';
          c.globalAlpha = j ? .68 : (1 - tail / 12) ** 2;
          const size = j ? 1.35 : 2.6 - tail * .14;
          c.fillRect(x - size, y - size / 2, size * 1.8, size);
        }
      }
    }

    const shared = 1 - fresh;
    nucleus(c, length / 2, middle, radius * (.95 + .09 * pulse) * shared, turn, shared, false);
    // Carry the light from the shared center to the four reading paths.
    // Tying the trails to the blend keeps interrupted switches continuous.
    const split = (4 * fresh * shared) ** 2;
    for (let i = 0; i < 4; i++) {
      const end = margin + run * .87;
      const x = mix(length / 2, end, fresh);
      const y = mix(middle, target(i), fresh);
      if (split > .01) {
        const tail = Math.max(0, fresh - .36);
        const tx = mix(length / 2, end, tail);
        const ty = mix(middle, target(i), tail);
        const light = c.createLinearGradient(tx, ty, x, y);
        light.addColorStop(0, '#ff450000');
        light.addColorStop(.75, '#ff681b');
        light.addColorStop(1, '#fff2ba');
        c.strokeStyle = light;
        c.globalAlpha = .85 * split;
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(tx, ty);
        c.quadraticCurveTo((tx + x) / 2, (ty + y) / 2 + (i - 1.5) * radius * .09, x, y);
        c.stroke();
        halo(c, x, y, radius * .34, '#ff4b06', split * .8);
        halo(c, x, y, radius * .12, '#ff9a3c', split);
        halo(c, x, y, 4, '#fff7db', split);
      }
      nucleus(c, x, y, radius * .27 * fresh, turn + i, fresh, true);
    }

    for (let i = 0; i < 7; i++) {
      const x = i < 3 ? margin : length - margin;
      const y = i < 3 ? source(i) : target(i - 3);
      halo(c, x, y, 18, '#ff5a14', .42 + .22 * sin(turn * 4 + i));
      c.globalAlpha = 1;
      c.strokeStyle = '#a95126';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, 8, 0, tau);
      c.stroke();
      c.fillStyle = '#ffe4b3';
      c.beginPath();
      c.arc(x, y, 3.2, 0, tau);
      c.fill();
    }
    c.restore();
  }

  if (typeof module !== 'undefined') module.exports = drawRelay;
  else window.drawRelay = drawRelay;
})();
