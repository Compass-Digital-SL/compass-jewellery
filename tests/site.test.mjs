import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'style.css'), 'utf8');
const js = readFileSync(join(root, 'script.js'), 'utf8');
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").trim();

test('one h1', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test('title and description lengths', () => {
  const title = text(html.match(/<title>([\s\S]*?)<\/title>/)[1]);
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length}`);
  const desc = html.match(/<meta name="description" content="([^"]*)"/)[1].replace(/&#x27;/g, "'");
  assert.ok(desc.length >= 120 && desc.length <= 160, `description is ${desc.length}`);
});

test('canonical matches og:url', () => {
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  const og = html.match(/<meta property="og:url" content="([^"]+)"/)[1];
  assert.equal(canonical, og);
});

test('every img has alt, width and height', () => {
  const imgs = html.match(/<img\b[^>]*>/g) || [];
  assert.ok(imgs.length > 10);
  for (const img of imgs) {
    assert.match(img, /\balt="[^"]*"/, img);
    assert.match(img, /\bwidth="\d+"/, img);
    assert.match(img, /\bheight="\d+"/, img);
  }
});

test('local asset paths exist', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)].map((m) => m[1])
    .filter((u) => !/^(https?:|mailto:|tel:|data:)/.test(u));
  const cssRefs = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]);
  const jsRefs = [...js.matchAll(/import\('(\.\/[^']+)'\)/g)].map((m) => m[1]);
  for (const ref of [...refs, ...cssRefs, ...jsRefs]) {
    const path = ref.split('?')[0].replace(/^\.\//, '');
    assert.ok(existsSync(join(root, path)), `missing ${ref}`);
  }
});

test('no placeholders or invented contacts', () => {
  const all = html + js;
  assert.doesNotMatch(all, /TODO|lorem ipsum|\[X\]/i);
  const phones = [...all.matchAll(/\+?94[\s\d]{9,12}/g)].map((m) => m[0].replace(/\D/g, ''));
  for (const p of phones) assert.equal(p, '94763651998', `unexpected number ${p}`);
  const emails = [...all.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0])
    .filter((e) => !/example\.com$/.test(e) && !/greensock/.test(e));
  for (const e of emails) assert.equal(e, 'info@compassdigital.space', `unexpected email ${e}`);
  assert.match(js, /whatsapp: '94763651998'/);
  assert.match(js, /email: 'info@compassdigital\.space'/);
});

test('JSON-LD parses', () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length >= 1);
  for (const b of blocks) assert.doesNotThrow(() => JSON.parse(b[1]));
});

test('3D starts after every const it uses', () => {
  const startAt = js.lastIndexOf('startStory();');
  assert.ok(startAt > 0, 'startStory() call missing');
  const lastConst = Math.max(...[...js.matchAll(/^const /gm)].map((m) => m.index));
  assert.ok(startAt > lastConst, 'startStory() runs before a top-level const');
  assert.equal(js.slice(startAt).trim(), 'startStory();', 'startStory() should be the last line');
});

test('nav stops point at real ids', () => {
  const hrefs = [...html.matchAll(/<a href="#([\w-]+)" data-k|<li><a href="#([\w-]+)">/g)].map((m) => m[1] || m[2]);
  assert.ok(hrefs.length >= 8);
  for (const id of hrefs) assert.match(html, new RegExp(`id="${id}"`), id);
});

test('no hype in visible copy', () => {
  const body = text(html.split('<body>')[1]);
  assert.doesNotMatch(body, /!(?!\w)/);
  assert.doesNotMatch(body, /world-class|best in|unrivalled|luxury redefined/i);
});
