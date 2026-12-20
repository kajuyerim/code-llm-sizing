'use strict';

document.documentElement.classList.add('js');

// Both canvases use the same playback rules. Offscreen time never advances a scene.
function animateCanvas(panel, paint, threshold = 0) {
  const canvas = panel.querySelector('canvas');
  const context = canvas.getContext('2d');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0;
  let playing = !preference.matches;
  let visible = !('IntersectionObserver' in window);
  let lastFrame, frame;
  let held = false;

  function render(delta = 0) {
    paint(context, canvas, time, delta, visible && !preference.matches);
  }

  function tick(now) {
    if (lastFrame === undefined) lastFrame = now;
    const delta = now - lastFrame;
    if (delta >= 1000 / 30 - 1) {
      time += delta;
      lastFrame = now;
      render(delta);
    }
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    lastFrame = undefined;
    if (!playing) render();
    else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const scale = Math.min(window.devicePixelRatio || 1, 2, 1680 / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    render();
  }

  preference.addEventListener('change', () => {
    playing = !preference.matches && !held;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
      schedule();
    }, { threshold }).observe(canvas);
  }
  resize();
  schedule();
  return {
    get time() { return time; },
    render,
    hold(ms) {
      time = ms;
      held = true;
      playing = false;
      schedule();
    },
    resume() {
      held = false;
      playing = true;
      schedule();
    }
  };
}

const loop = document.getElementById('loop');
if (loop) {
  const phases = [...loop.querySelectorAll('.phase')];
  const buttons = [...loop.querySelectorAll('[data-phase]')];
  const duration = 3800;
  const cycle = duration * phases.length;
  // The first example doubles as the no-script fallback. All three illustrate
  // TERM-001, NAME-002 and TERM-002 from docs/demo/actual/result-b20f3f9.patch.
  const lines = phases.map(phase => [...phase.querySelectorAll('text')]);
  const rules = [
    lines.map(([, detail, value]) => [detail.textContent, value.textContent]),
    [
      ['“Use kebab-case”', 'fix-login.md'],
      ['Check release notes', 'Save the rule in Git'],
      ['Tax fix release note', 'fix-tax.md']
    ],
    [
      ['“Use quarter start”', 'Q3 → July'],
      ['Check report keys', 'Save as YYYY-MM'],
      ['Report for Q2 2027', '2027-04']
    ]
  ];
  let current = -1, rule = 0;
  const animation = animateCanvas(loop, (context, canvas, time) => {
    const next = Math.floor(time / cycle) % rules.length;
    if (next !== rule) {
      rule = next;
      lines.forEach(([title, detail, value], i) => {
        [detail.textContent, value.textContent] = rules[rule][i];
        phases[i].setAttribute('aria-label', [title, detail, value].map(line => line.textContent).join('. ') + '.');
      });
    }
    const progress = (time % cycle) / cycle;
    const active = Math.floor((time % cycle) / duration);
    if (active !== current) {
      current = active;
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === active));
        phases[i].toggleAttribute('hidden', i !== active);
      });
    }
    if (context && window.drawOrbit && context.createConicGradient) {
      window.drawOrbit(context, canvas.width, progress);
    } else {
      loop.classList.add('simple');
    }
  });
  const transport = loop.querySelector('.transport');
  const resume = transport.querySelector('.resume');
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    animation.hold(rule * cycle + (i + .15) * duration);
    resume.disabled = false;
    transport.classList.add('held');
  }));
  resume.addEventListener('click', () => {
    if (document.activeElement === resume) buttons[current].focus({ preventScroll: true });
    resume.disabled = true;
    transport.classList.remove('held');
    animation.resume();
  });
}

const relay = document.getElementById('relay');
if (relay && window.drawRelay) {
  const modes = [...relay.querySelectorAll('[data-mode]')];
  const caption = relay.querySelector('#strategy-caption');
  const phone = window.matchMedia('(max-width: 700px)');
  // One full turn of the sweeper in drawRelay, then the same time for the specialists.
  const pass = 8000;
  let nextPass = pass;
  let selected = 0, from = 0, mix = 0, elapsed = 1;

  function select(i, now) {
    nextPass = now + pass;
    if (i === selected) return;
    from = mix;
    selected = i;
    elapsed = 0;
    modes.forEach((mode, j) => mode.setAttribute('aria-pressed', String(j === selected)));
    caption.textContent = modes[i].dataset.description;
  }

  const animation = animateCanvas(relay, (context, canvas, time, delta, animate) => {
    if (!context) return;
    if (time >= nextPass) select(1 - selected, time);
    elapsed = animate ? Math.min(1, elapsed + delta / 1050) : 1;
    mix = from + (selected - from) * elapsed * elapsed * (3 - 2 * elapsed);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    window.drawRelay(context, width, height, time / 1000, mix, phone.matches);
  }, .55);
  modes.forEach((button, i) => button.addEventListener('click', () => {
    select(i, animation.time);
    animation.render();
  }));
}

const player = document.querySelector('[data-player]');
if (player) {
  const steps = Array.from(player.querySelectorAll('.steps button'));
  const scenes = Array.from(player.querySelectorAll('.scene'));
  const timing = player.querySelector('#timing');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 8500;
  let active = 0, elapsed = 0, previous, frame;
  let visible = !('IntersectionObserver' in window);
  let automatic = !motion.matches;

  function tick(now) {
    if (previous !== undefined) elapsed += now - previous;
    previous = now;
    if (elapsed >= duration) {
      show(active + 1);
      return;
    }
    steps[active].style.setProperty('--progress', String(elapsed / duration));
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    previous = undefined;
    const last = active === steps.length - 1;
    timing.setAttribute('aria-label', last ? 'Restart walkthrough' :
      automatic ? 'Pause automatic steps' : 'Resume automatic steps');
    if (automatic && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function show(index) {
    active = (index + steps.length) % steps.length;
    if (active === steps.length - 1) automatic = false;
    elapsed = 0;
    steps.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === active));
      button.style.setProperty('--progress', automatic ? '0' : '1');
      scenes[i].hidden = i !== active;
    });
    schedule();
  }

  function jump(index) {
    automatic = false;
    show(index);
  }

  steps.forEach((button, index) => {
    button.addEventListener('click', () => jump(index));
    button.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        jump(index + (event.key === 'ArrowRight' ? 1 : -1));
        steps[active].focus();
      }
    });
  });
  timing.addEventListener('click', () => {
    automatic = !automatic;
    if (active === steps.length - 1) show(0);
    else schedule();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) jump(active);
  });
  document.addEventListener('visibilitychange', schedule);
  scenes.forEach(scene => scene.addEventListener('focusin', () => {
    automatic = false;
    schedule();
  }));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .25;
      schedule();
    }, { threshold: .25 }).observe(player);
  }
  show(0);

  // Parse decimal digits as cents. Floating-point multiplication can turn
  // $0.29 into 28.999999999999996. Both decimal keyboards are supported.
  const amount = player.querySelector('#usd');
  const result = player.querySelector('#stored');
  function convert() {
    const match = /^(\d{1,9})(?:[.,](\d{0,2}))?$/.exec(amount.value.trim());
    amount.setAttribute('aria-invalid', String(!match));
    result.value = match
      ? String(Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0')))
      : 'Enter 0 to 999999999.99 in USD.';
  }
  amount.readOnly = false;
  amount.addEventListener('input', convert);
  convert();
}

const copy = document.querySelector('#copy');
if (copy) {
  copy.addEventListener('click', async () => {
    const code = document.querySelector('#install');
    const status = document.querySelector('#copied');
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Copied to clipboard.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      status.textContent = 'Commands selected. Use your device’s Copy action.';
    }
  });
}

// All figures and their study notes are plain HTML. Switches show alternative cuts.
for (const group of document.querySelectorAll('[data-switch]')) {
  const buttons = Array.from(group.querySelectorAll('button[aria-controls]'));
  function select(chosen) {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === chosen));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== chosen;
    }
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button)));
  select(buttons[0]);
}

// Each dot is one session. The labels and counts also work without scripting.
for (const grid of document.querySelectorAll('.attempts')) {
  const passed = Number(grid.dataset.passed);
  for (let i = 0; i < 48; i++) {
    const dot = document.createElement('i');
    if (i < passed) {
      dot.className = 'passed';
      dot.style.animationDelay = i * 17 + 'ms';
    }
    grid.append(dot);
  }
}

// Animate figures when they first enter the viewport. Switching tabs reveals a
// new set of bars, which restarts their CSS animation without changing values.
const figures = document.querySelectorAll('.plot, .comparison, .attempts');
if (figures.length && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .12 });
  figures.forEach(figure => reveal.observe(figure));
}
