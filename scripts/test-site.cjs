'use strict';

// Optional browser tests. Install Playwright and Chromium, then run
// node --test scripts/test-site.cjs. SITE_SCREENSHOTS selects a local preview directory.
const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdir, readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const prefix = '/code-llm-sizing/';
const screenshots = process.env.SITE_SCREENSHOTS;
const files = new Map([
  ['index.html', 'text/html'], ['how-it-works.html', 'text/html'], ['experiments.html', 'text/html'],
  ['assets/site.css', 'text/css'], ['assets/site.js', 'text/javascript'],
  ['assets/orbit.js', 'text/javascript'], ['assets/relay.js', 'text/javascript'], ['assets/stack.svg', 'image/svg+xml'],
  ['assets/mark.svg', 'image/svg+xml'], ['assets/tests.svg', 'image/svg+xml'],
]);
let browser, base;

// Serve just the public files. An absolute asset URL should fail under a Pages subpath.
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const file = url.pathname.startsWith(prefix) && (url.pathname.slice(prefix.length) || 'index.html');
  if (!files.has(file)) return response.writeHead(404).end();
  try {
    const body = await readFile(path.join(__dirname, '..', 'site', file));
    response.writeHead(200, { 'Content-Type': files.get(file) + '; charset=utf-8' }).end(body);
  } catch {
    response.writeHead(500).end();
  }
});

before(async () => {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}${prefix}`;
  browser = await chromium.launch({ channel: process.env.SITE_BROWSER });
});

after(async () => {
  server.close();
  await browser?.close();
});

async function checkLayout(page, width) {
  const issues = await page.evaluate(expected => {
    const problems = [];
    if (innerWidth !== expected || document.documentElement.scrollWidth > expected + 1)
      problems.push('viewport or document width');
    const controls = 'button, input, summary, nav a, a.btn';
    for (const element of document.querySelectorAll(controls + ', .phase, .screen, .plot, .relay-map span, canvas, h1, h2, table, img')) {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height || getComputedStyle(element).visibility === 'hidden') continue;
      const name = element.id || element.className || element.textContent.trim().slice(0, 40);
      if (rect.left < -1 || rect.right > expected + 1 || element.scrollWidth > element.clientWidth + 1)
        problems.push('overflow in ' + name);
      if (element.matches(controls) && (rect.width < 44 || rect.height < 44))
        problems.push('small control ' + name);
      if (element.matches('img') && !element.naturalWidth) problems.push('missing ' + element.src);
    }
    return problems;
  }, width);
  assert.deepEqual(issues, [], page.url() + ' at ' + width + 'px: ' + issues.join(', '));
}

const viewports = [
  [320, 640, true], [390, 844, true], [844, 390, true], [768, 1024, true],
  [1024, 768, false], [1440, 900, false],
];

for (const [width, height, mobile] of viewports) {
  test(`QR landing page, walkthrough and research at ${width} × ${height}`, async t => {
    const page = await browser.newPage({
      viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce',
    });
    t.after(() => page.close());
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
    await page.route('**/*', route => {
      if (route.request().url().startsWith(base)) return route.continue();
      errors.push('Unexpected request ' + route.request().url());
      return route.abort();
    });
    const activate = locator => mobile ? locator.tap() : locator.click();
    async function capture(name) {
      if (screenshots) await page.screenshot({ path: path.join(screenshots, `${name}-${width}.png`) });
    }
    const navLink = file => page.locator(`header nav a[href="${file}"]`);
    async function checkNavigation() {
      for (const file of ['how-it-works.html', 'experiments.html']) {
        assert.equal(await navLink(file).count(), 1, 'Missing or duplicate navigation link to ' + file);
      }
    }

    await page.goto(base);
    await checkNavigation();
    await checkLayout(page, width);
    const motion = page.locator('#motion');
    const phases = page.locator('[data-phase]');
    const scene = page.locator('.phase:visible');
    assert.ok(await page.locator('#loop canvas').isVisible());
    assert.equal(await phases.count(), 3);
    assert.ok(await motion.isHidden());
    assert.ok(await motion.isDisabled());
    assert.equal(await scene.count(), 1);
    assert.equal(await phases.first().getAttribute('aria-pressed'), 'true');
    await capture('home');
    // Reduced motion starts still. Only the example has a resume button.
    for (const [i, amount] of [[0, '$15.00'], [1, null], [2, '$27.40']]) {
      await activate(phases.nth(i));
      assert.ok(await motion.isVisible());
      assert.equal(await motion.getAttribute('aria-label'), 'Resume example animation');
      assert.equal(await phases.nth(i).getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('[data-phase][aria-pressed=true]').count(), 1);
      assert.equal(await scene.count(), 1);
      assert.ok(await page.locator('.phase').nth(i).isVisible());
      if (amount) assert.ok((await scene.textContent()).includes(amount), 'Missing ' + amount);
      await checkLayout(page, width);
    }

    const relay = page.locator('#relay');
    assert.equal(await relay.locator('.resume').count(), 0);
    await relay.scrollIntoViewIfNeeded();
    await activate(relay.locator('[data-mode=fresh]'));
    assert.equal(await relay.locator('[data-mode=fresh]').getAttribute('aria-pressed'), 'true');
    assert.match(await relay.locator('#strategy-caption').textContent(), /independently/);
    await checkLayout(page, width);
    await capture('fresh');
    assert.ok(await motion.isVisible(), 'The first animation should still be held');
    await activate(relay.locator('[data-mode=sweeper]'));
    assert.equal(await relay.locator('[aria-pressed=true]').count(), 1);
    assert.match(await relay.locator('#strategy-caption').textContent(), /inherits/);
    await checkLayout(page, width);
    await capture('sweeper');

    const result = page.locator('.pass-rates');
    await result.scrollIntoViewIfNeeded();
    assert.deepEqual(await result.locator('strong').allTextContents(), ['33%', '65%']);
    for (const [i, passed] of [16, 31].entries()) {
      const grid = result.locator('.attempts').nth(i);
      assert.equal(await grid.locator('i').count(), 48);
      assert.equal(await grid.locator('.passed').count(), passed);
    }
    await capture('pass-rates');
    const studyLinks = await page.locator('a[href^="experiments.html#"]').evaluateAll(links => links.map(a => a.hash));
    assert.ok(studyLinks.includes('#outcomes'));
    await activate(page.locator('a[href="experiments.html#outcomes"]').first());
    await page.waitForURL(base + 'experiments.html#outcomes');
    assert.ok(await page.locator('#outcomes').isVisible());
    await page.goto(base);
    await activate(page.locator('a.btn[href="how-it-works.html"]'));
    await page.waitForURL(base + 'how-it-works.html');
    await checkNavigation();
    await checkLayout(page, width);
    await capture('walkthrough');
    studyLinks.push(...await page.locator('a[href^="experiments.html#"]').evaluateAll(links => links.map(a => a.hash)));
    const steps = page.locator('.steps button');
    assert.equal(await steps.count(), 5);
    assert.equal(await page.locator('.player-controls, #play').count(), 0);
    assert.ok(await page.locator('#timing').isHidden());
    assert.equal(await page.locator('.comparison .units').count(), 2);
    assert.deepEqual(await page.locator('.score strong').allTextContents(), ['17 / 21', '10 / 21']);
    await steps.first().press('ArrowRight');
    assert.equal(await steps.nth(1).getAttribute('aria-pressed'), 'true');
    await steps.nth(1).press('ArrowLeft');
    assert.equal(await steps.first().getAttribute('aria-pressed'), 'true');
    for (let i = 0; i < 5; i++) {
      await activate(steps.nth(i));
      assert.equal(await steps.nth(i).getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.scene:visible').count(), 1);
      assert.ok(await page.locator('.scene').nth(i).isVisible());
      await checkLayout(page, width);
    }
    const usd = page.locator('#usd');
    const stored = page.locator('#stored');
    assert.equal(await stored.textContent(), '1500');
    for (const value of ['', '-1', '12.345', '1,23.45', '1e4', '1000000000']) {
      await usd.fill(value);
      assert.equal(await usd.getAttribute('aria-invalid'), 'true', value);
      await checkLayout(page, width);
    }
    for (const [amount, integer] of [['27.40', '2740'], ['0.29', '29'], ['27,40', '2740'], ['0.01', '1'], ['0', '0'], ['999999999.99', '99999999999']]) {
      await usd.fill(amount);
      assert.notEqual(await usd.getAttribute('aria-invalid'), 'true', amount);
      assert.equal(await stored.textContent(), integer, amount);
    }
    await steps.last().press('ArrowRight');
    assert.equal(await steps.first().getAttribute('aria-pressed'), 'true');
    await steps.first().press('ArrowLeft');
    assert.equal(await steps.last().getAttribute('aria-pressed'), 'true');

    await activate(page.locator('#copy'));
    await page.locator('#copied').filter({hasText: /Copied|selected/}).waitFor({state: 'visible'});
    assert.match(await page.locator('#copied').textContent(), /Copied|selected/);
    await page.locator('#strategies').scrollIntoViewIfNeeded();
    await capture('strategies');
    await activate(page.locator('.method summary'));
    await checkLayout(page, width);
    await activate(navLink('experiments.html'));
    await page.waitForURL(base + 'experiments.html');
    await checkNavigation();
    await checkLayout(page, width);
    await capture('research');
    const fragments = await page.locator('a[href^="#"]').evaluateAll(links => links.map(a => a.hash));
    for (const hash of new Set([...studyLinks, ...fragments])) {
      assert.equal(await page.locator(hash).count(), 1, 'Missing or duplicate anchor ' + hash);
    }
    assert.deepEqual(await page.locator('#hidden .bar b').allTextContents(), ['33%', '65%', '81%', '62%', '92%']);
    const at80 = page.locator('#n80 .bar');
    for (const [name, percent] of [['File-order digest', '73%'], ['Claude auto-memory', '100%']]) {
      const row = at80.filter({ hasText: name });
      assert.equal(await row.locator('b').textContent(), percent);
      assert.equal(await row.locator('.rail div').evaluate(bar => bar.style.width), percent);
    }
    const switches = await page.locator('[data-switch]').all();
    assert.equal(switches.length, 3);
    for (const group of switches) {
      const buttons = await group.locator('button').all();
      assert.ok(buttons.length > 1);
      for (const button of buttons) {
        await activate(button);
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        assert.equal(await group.locator('[aria-pressed=true]').count(), 1);
        const target = await button.getAttribute('aria-controls');
        assert.ok(await page.locator('#' + target).isVisible());
        await checkLayout(page, width);
      }
    }
    await activate(page.locator('.toc a[href="#catalog"]'));
    await activate(page.locator('#catalog summary').first());
    assert.ok(await page.locator('#catalog details[open] p').first().isVisible());
    await checkLayout(page, width);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('.chart:visible').count(), 9);
    assert.equal(await page.locator('#outcomes .chart h3:visible').count(), 3);
    await page.emulateMedia({ media: 'screen' });
    await activate(navLink('how-it-works.html'));
    await page.waitForURL(base + 'how-it-works.html');
    assert.deepEqual(errors, []);
  });
}

test('Each decision lasts a full loop and manual exploration keeps the current rule', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  t.after(() => page.close());
  await page.goto(base);
  const resume = page.locator('#motion');
  const phase = page.locator('.phase:visible');
  assert.ok(await resume.isHidden());
  await page.locator('[data-phase="1"][aria-pressed="true"]').waitFor({ timeout: 9000 });
  for (const [reuse, next] of [['2740', 'fix-login.md'], ['fix-tax.md', 'Q3'], ['2027-04', '1500']]) {
    await page.locator('[data-phase="2"]').click();
    await resume.waitFor();
    assert.ok((await phase.textContent()).includes(reuse));
    await resume.click();
    await resume.waitFor({ state: 'hidden' });
    assert.ok(await resume.isDisabled());
    await phase.filter({ hasText: next }).waitFor({ timeout: 7000 });
    assert.equal(await page.locator('[data-phase="0"]').getAttribute('aria-pressed'), 'true');
  }
});

test('Selecting a strategy keeps the flow moving and renews its turn', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  t.after(() => page.close());
  await page.goto(base);
  const relay = page.locator('#relay');
  const sweeper = relay.locator('[data-mode=sweeper]');
  const fresh = relay.locator('[data-mode=fresh][aria-pressed=true]');
  const canvas = relay.locator('canvas');
  await canvas.scrollIntoViewIfNeeded();
  assert.equal(await sweeper.getAttribute('aria-pressed'), 'true');
  await fresh.waitFor({ timeout: 12000 });
  assert.match(await relay.locator('#strategy-caption').textContent(), /independently/);
  await sweeper.click();
  assert.match(await relay.locator('#strategy-caption').textContent(), /inherits/);
  await sweeper.press('Enter');
  assert.equal(await relay.locator('.resume, .held').count(), 0);
  // Check for motion after the transition itself has finished.
  await page.waitForTimeout(1500);
  const image = await canvas.evaluate(c => c.toDataURL());
  await page.waitForFunction(before => document.querySelector('#relay canvas').toDataURL() !== before,
    image, { timeout: 2000 });
  await fresh.waitFor({ timeout: 9000 });
});

test('The walkthrough and chart values remain readable without scripting', async t => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 360, height: 780 } });
  t.after(() => page.close());
  await page.goto(base + 'how-it-works.html');
  assert.equal(await page.locator('.scene:visible').count(), 5);
  assert.ok(await page.locator('.timeline').isHidden());
  await page.goto(base + 'experiments.html');
  assert.equal(await page.locator('.chart:visible').count(), 9);
  assert.equal(await page.locator('.switch:visible').count(), 0);
});

test('The walkthrough advances automatically and manual navigation holds a step', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  t.after(() => page.close());
  await page.goto(base + 'how-it-works.html');
  const steps = page.locator('.steps button');
  await page.locator('.steps button:nth-child(2)[aria-pressed=true]').waitFor({ timeout: 12000 });
  await steps.nth(3).click();
  assert.equal(await page.locator('#timing').getAttribute('aria-label'), 'Resume automatic steps');
  assert.equal(await steps.nth(3).getAttribute('aria-pressed'), 'true');
  await page.locator('#timing').click();
  assert.equal(await page.locator('#timing').getAttribute('aria-label'), 'Pause automatic steps');
  await steps.last().click();
  assert.equal(await page.locator('#timing').getAttribute('aria-label'), 'Restart walkthrough');
});
