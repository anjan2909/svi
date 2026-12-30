'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'dist');
const pages = ['index.html', 'privacy.html', '404.html'];
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const home = read('index.html');
const settings = home.match(/data-whatsapp="([^"]+)" data-email="([^"]+)"/);
const expectedPhone = home.match(/class="contact-big" href="([^"]+)"/)[1];
const expectedEmail = `mailto:${settings[2]}?subject=Panel%20enquiry%20for%20SVI%20Control%20Panel`;
const expectedWhatsApp = `https://wa.me/${settings[1]}?text=Hello%20SVI%2C%20I%20have%20a%20panel%20requirement.`;

for (const page of pages) {
  test(`${page}: all four persistent contact destinations match the company contact details`, () => {
    const html = read(page);
    assert.match(html, /<body class="has-contact-rail">/);
    assert.equal((html.match(/<nav class="contact-rail"/g) || []).length, 1);
    const nav = html.match(/<nav class="contact-rail" aria-label="Contact SVI">([\s\S]*?)<\/nav>/);
    assert.ok(nav, 'accessible navigation landmark');
    const links = [...nav[1].matchAll(/<a ([^>]+)>/g)].map(m => m[1]);
    const destinations = links.map(l => l.match(/href="([^"]+)"/)[1]);
    assert.deepEqual(destinations, [
      page === 'index.html' ? '#contact' : '/#contact',
      expectedEmail,
      expectedWhatsApp,
      expectedPhone
    ]);
    assert.deepEqual(links.map(l => l.match(/aria-label="([^"]+)"/)[1]), [
      'Send an enquiry', 'Email SVI', 'WhatsApp SVI', 'Call SVI'
    ]);
    assert.match(links[2], /target="_blank" rel="noopener noreferrer"/);
    assert.equal((nav[1].match(/<svg /g) || []).length, 4);
    assert.doesNotMatch(html, /data-quick|class="quick-contact/);
  });
}
test('home enquiry destination points to the existing enquiry form', () => {
  assert.match(home, /<section[^>]+id="contact"[\s\S]*?<form id="enquiry-form"/);
});
test('rail is independent of scroll scripts and uses fixed, responsive placement', () => {
  const css = read('styles.css');
  const script = read('script.js');
  const rule = css.match(/\.contact-rail\s*\{([^}]+)\}/)[1];
  assert.match(rule, /position:\s*fixed/);
  assert.match(rule, /right:\s*var\(--rail-edge\)/);
  assert.match(rule, /bottom:\s*var\(--rail-bottom\)/);
  assert.match(rule, /flex-direction:\s*column/);
  assert.match(css, /--rail-size:\s*44px/);
  assert.match(css, /\.contact-rail-link:focus-visible/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /--rail-clearance/);
  assert.doesNotMatch(script, /data-quick|contact-rail/);
});
