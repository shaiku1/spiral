// Run: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'Admin@Test.com';
process.env.ADMIN_PASSWORD = 'correct-horse-1';
const { openDb } = await import('./db.js');
const { createApp } = await import('./server.js');
const { html } = await import('./views.js');

let server, base, db, cookie;
const notified = [];
const go = (path, opts = {}) => fetch(base + path, { redirect: 'manual', ...opts, headers: { ...(cookie && { cookie }), ...opts.headers } });
const form = (path, data, headers) => go(path, { method: 'POST', body: new URLSearchParams(data), headers });

before(async () => {
  db = openDb(':memory:');
  server = createApp(db, { notify: e => notified.push(e) }).listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

test('parseSpecs reads variant tables', async () => {
  const { parseSpecs } = await import('./views.js');
  assert.deepEqual(parseSpecs('Body: WCB\nnot a row\nNote: a: b'), [{ title: '', image: '', rows: [['Body', 'WCB'], ['Note', 'a: b']] }]);
  assert.deepEqual(parseSpecs('## A | /x.png\nBody: SS\n## B\nSize: 25 mm\n## Empty'), [
    { title: 'A', image: '/x.png', rows: [['Body', 'SS']] },
    { title: 'B', image: '', rows: [['Size', '25 mm']] },
  ]);
});

test('blog body supports bold and internal links only', async () => {
  const { formatBody } = await import('./views.js');
  const out = String(html`${formatBody('See **our** [ball valves](/products/ball-valve).\n\n- [x](javascript:alert(1)) and [y](https://evil.example)')}`);
  assert.equal(out, '<p>See <strong>our</strong> <a href="/products/ball-valve">ball valves</a>.</p><ul><li>[x](javascript:alert(1)) and [y](https://evil.example)</li></ul>');
});

test('launch blog posts are seeded once and published', async () => {
  const posts = db.prepare('SELECT * FROM posts WHERE published = 1').all();
  assert.equal(posts.length, 5);
  const page = await (await go('/blog/ball-valve-vs-butterfly-valve')).text();
  assert.match(page, /"@type":"BlogPosting"/);
  assert.match(page, /<a href="\/products\/butterfly-valve">butterfly valve<\/a>/);
  assert.match(await (await go('/blog')).text(), /Ball Valve vs Butterfly Valve/);
});

test('every seeded product has summary, description and specs', () => {
  for (const p of db.prepare('SELECT * FROM products').all()) {
    assert.ok(p.summary && p.description && p.specs && p.image, p.slug);
  }
});

test('existing databases get catalogue backfilled without losing admin edits', async () => {
  const { OLD_SEED } = await import('./products-data.js');
  const { tmpdir } = await import('node:os');
  const { rmSync } = await import('node:fs');
  const f = `${tmpdir()}/spiral-backfill-${process.pid}.db`;
  let d = openDb(f);
  d.prepare("UPDATE products SET specs = '', summary = 'Admin wrote this' WHERE slug = 'globe-valves'").run();
  d.prepare("UPDATE products SET specs = ? WHERE slug = 'ball-valve'").run(OLD_SEED.specs[0]);
  d.prepare("DELETE FROM posts WHERE slug = 'types-of-non-return-check-valves'").run(); // admin deletes a launch post
  d.close();
  d = openDb(f);
  const globe = d.prepare("SELECT * FROM products WHERE slug = 'globe-valves'").get();
  assert.match(globe.specs, /ND-40/);
  assert.equal(globe.summary, 'Admin wrote this');
  assert.match(d.prepare("SELECT specs FROM products WHERE slug = 'ball-valve'").get().specs, /Threaded Type/);
  assert.equal(d.prepare('SELECT COUNT(*) n FROM posts').get().n, 4); // deleted post not re-seeded
  d.close();
  for (const x of ['', '-wal', '-shm']) rmSync(f + x, { force: true });
});

test('html`` escapes values', () => {
  assert.equal(String(html`<p>${'<script>"x"</script>'}</p>`), '<p>&lt;script&gt;&quot;x&quot;&lt;/script&gt;</p>');
  assert.equal(String(html`<p>${html`<b>ok</b>`}${null}${false}</p>`), '<p><b>ok</b></p>');
});

test('public pages render', async () => {
  for (const p of ['/', '/products', '/products/ball-valve', '/products/globe-valves', '/blog', '/about', '/manufacturing-process', '/contact', '/sitemap.xml', '/robots.txt']) {
    const r = await go(p);
    assert.equal(r.status, 200, p);
  }
  assert.match(await (await go('/products/ball-valve')).text(), /ISO 17292/);
  assert.equal((await go('/products/nope')).status, 404);
  const proc = await (await go('/manufacturing-process')).text();
  assert.equal(proc.match(/<ol class="steps">.*?<\/ol>/s)[0].match(/<li/g).length, 9);
  assert.match(await (await go('/about')).text(), /Vision, mission and values/);
  const vapi = await (await go('/locations/vapi')).text(); // office address comes from Settings → Offices
  assert.match(vapi, /Supplier in Vapi/);
  assert.match(vapi, /Empire Square/);
  assert.equal((await go('/locations/nowhere')).status, 404);

  // nav flyouts list every product under its category, in admin sort order
  const nav = (await (await go('/about')).text()).match(/<ul class="sub">.*?<\/ul>\s*<\/li>\s*<\/ul>/s)[0];
  const [manual, auto] = [...nav.matchAll(/<ul class="sub2">(.*?)<\/ul>/gs)].map(m => [...m[1].matchAll(/href="\/products\/([^"]+)"/g)].map(x => x[1]));
  assert.deepEqual(manual, db.prepare("SELECT slug FROM products WHERE category = 'manual' ORDER BY sort, name").all().map(r => r.slug));
  assert.deepEqual(auto, db.prepare("SELECT slug FROM products WHERE category = 'automation' ORDER BY sort, name").all().map(r => r.slug));
  assert.equal(manual[0], 'ball-valve'); assert.equal(auto[0], 'actuator-ball-valve');
});

test('enquiry validation and storage', async () => {
  assert.equal((await form('/contact', { name: 'A', phone: '', message: 'x' })).status, 400);
  assert.equal((await form('/contact', { name: 'A', phone: 'abc', message: 'x' })).status, 400);
  assert.equal((await form('/contact', { name: 'Bot', phone: '9999999999', message: 'x', website: 'spam' })).status, 303);
  const r = await form('/contact', { name: '<img src=x onerror=alert(1)>', phone: '+91 99999 99999', message: '=HYPERLINK("x")' });
  assert.equal(r.status, 303);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM enquiries').get().n, 1); // honeypot one not stored
  assert.equal(notified.length, 1);
  assert.equal(notified[0].phone, '+91 99999 99999');
});

test('old WordPress URLs 301 to new pages', async () => {
  for (const [from, to] of [['/ball-valve/', '/products/ball-valve'], ['/gate-valve', '/products/gate-valve'], ['/contact-us/', '/contact'],
    ['/about-spiral/', '/about'], ['/process/', '/manufacturing-process'], ['/pistan-valve/', '/products/piston-valve'], ['/privacy-policy/', '/privacy'],
    ['/pneumatically-actuator-pharma-butterfly-valve/', '/products/pneumatic-actuator-pharma-butterfly-valve']]) {
    const r = await go(from);
    assert.equal(r.status, 301, from);
    assert.equal(r.headers.get('location'), to, from);
    assert.equal((await go(to)).status, 200, to);
  }
  assert.equal((await go('/no-such-page/')).status, 404);
});

test('SEO tags and structured data', async () => {
  const lds = h => [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
  const prod = await (await go('/products/ball-valve')).text();
  assert.match(prod, /<title>Ball Valve Manufacturer in India \| Spiral Valve<\/title>/);
  assert.match(prod, new RegExp(`<link rel="canonical" href="${base}/products/ball-valve">`));
  assert.match(prod, new RegExp(`<meta property="og:image" content="${base}/images/`));
  assert.deepEqual(lds(prod).map(x => x['@type']), ['Organization', 'Product', 'BreadcrumbList']);
  assert.equal(lds(prod)[0].location.length, 4);

  db.prepare("INSERT INTO products (slug, name, category) VALUES ('bare-valve', 'Bare Valve', 'manual')").run();
  const empty = await (await go('/products/bare-valve')).text(); // no summary: fallback description
  assert.match(empty, /<meta name="description" content="Bare Valve manufacturer and supplier in India/);
  db.prepare("DELETE FROM products WHERE slug = 'bare-valve'").run();

  assert.match(await (await go('/contact?sent=1')).text(), new RegExp(`<link rel="canonical" href="${base}/contact">`));
  assert.match(await (await go('/nope')).text(), /<meta name="robots" content="noindex">/);

  // stored text cannot break out of the JSON-LD script tag
  db.prepare("INSERT INTO products (slug, name, category) VALUES ('evil', '</script><script>alert(1)</script>', 'manual')").run();
  const evil = await (await go('/products/evil')).text();
  assert.doesNotMatch(evil, /<script>alert/);
  assert.equal(lds(evil)[1].name, '</script><script>alert(1)</script>');
  db.prepare("DELETE FROM products WHERE slug = 'evil'").run();
});

test('admin requires login', async () => {
  assert.equal((await go('/admin')).headers.get('location'), '/admin/login');
  assert.equal((await go('/admin/enquiries.csv')).status, 302);
  assert.equal((await form('/admin/login', { email: 'admin@test.com', password: 'wrong' })).status, 401);
});

test('admin login, dashboard, CSRF, CSV', async () => {
  const r = await form('/admin/login', { email: 'admin@test.com', password: 'correct-horse-1' });
  assert.equal(r.status, 303);
  cookie = r.headers.get('set-cookie').split(';')[0];
  assert.match(cookie, /^sid=[0-9a-f]{64}$/);

  const dash = await (await go('/admin')).text();
  assert.match(dash, /&lt;img src=x/); // stored XSS rendered escaped
  assert.doesNotMatch(dash, /<img src=x/);

  assert.equal((await form('/admin/settings', { phone: '1' }, { origin: 'https://evil.example' })).status, 403);

  const csv = await (await go('/admin/enquiries.csv')).text();
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
});

test('admin creates product and blog post', async () => {
  const fd = new FormData();
  fd.set('name', 'Test Valve'); fd.set('category', 'automation'); fd.set('specs', 'Body: SS316'); fd.set('featured', '1');
  assert.equal((await go('/admin/products/new', { method: 'POST', body: fd })).status, 303);
  const page = await (await go('/products/test-valve')).text();
  assert.match(page, /Test Valve/); assert.match(page, /SS316/);

  const dup = new FormData(); dup.set('name', 'Test Valve');
  assert.equal((await go('/admin/products/new', { method: 'POST', body: dup })).status, 400); // slug clash

  const post = new FormData();
  post.set('title', 'Choosing a Ball Valve'); post.set('body', '## Intro\n\nHello\n\n- one\n- two');
  await go('/admin/posts/new', { method: 'POST', body: post });
  assert.equal((await go('/blog/choosing-a-ball-valve')).status, 404); // draft hidden
  post.set('published', '1');
  const id = db.prepare("SELECT id FROM posts WHERE slug = 'choosing-a-ball-valve'").get().id;
  await go(`/admin/posts/${id}`, { method: 'POST', body: post });
  const blog = await (await go('/blog/choosing-a-ball-valve')).text();
  assert.match(blog, /<h2>Intro<\/h2>/); assert.match(blog, /<li>two<\/li>/);
});

test('image upload saves file, rejects SVG, delete cleans up', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const fd = new FormData();
  fd.set('name', 'Upload Valve');
  fd.set('image', new Blob([readFileSync('public/images/spiral-logo-1.png')], { type: 'image/png' }), 'logo.png');
  assert.equal((await go('/admin/products/new', { method: 'POST', body: fd })).status, 303);
  const p = db.prepare("SELECT * FROM products WHERE slug = 'upload-valve'").get();
  assert.match(p.image, /^\/uploads\/[0-9a-f]{24}\.png$/);
  assert.ok(existsSync('public' + p.image));

  const svg = new FormData();
  svg.set('name', 'Svg Valve');
  svg.set('image', new Blob(['<svg onload="alert(1)"/>'], { type: 'image/svg+xml' }), 'x.svg');
  await go('/admin/products/new', { method: 'POST', body: svg });
  assert.equal(db.prepare("SELECT image FROM products WHERE slug = 'svg-valve'").get().image, '');

  await go(`/admin/products/${p.id}/delete`, { method: 'POST' });
  await new Promise(r => setTimeout(r, 50));
  assert.ok(!existsSync('public' + p.image));
});

// Follows every internal href/src from start pages; asserts each loads and every #anchor exists on its target page.
async function crawl(starts, follow) {
  const seen = new Map(), queue = [...starts], broken = [];
  const load = async path => {
    if (!seen.has(path)) { const r = await go(path); seen.set(path, { status: r.status, body: /html|css/.test(r.headers.get('content-type')) ? await r.text() : '' }); }
    return seen.get(path);
  };
  while (queue.length) {
    const page = queue.shift(), { body } = await load(page);
    for (const [, attr, ref] of body.matchAll(/\b(href|src)="([^"]+)"/g)) {
      const u = new URL(ref.replace(/&amp;/g, '&'), base + page);
      if (u.origin !== base) continue; // external (WhatsApp, social, fonts)
      const path = u.pathname + u.search, target = await load(path);
      if (target.status !== 200) broken.push(`${page} -> ${path} (${target.status})`);
      const id = decodeURIComponent(u.hash.slice(1));
      if (id && !target.body.includes(`id="${id}"`)) broken.push(`${page} -> ${path}#${id} (missing anchor)`);
      if (attr === 'href' && follow(path) && !starts.includes(path) && !queue.includes(path) && !seen.get(path)?.crawled) queue.push(path);
    }
    seen.get(page).crawled = true;
  }
  return { broken, pages: seen.size };
}

test('every public link, button and asset works', async () => {
  const saved = cookie; cookie = undefined;
  const { broken, pages } = await crawl(['/'], p => !p.startsWith('/admin') && !/\.(png|jpe?g|webp|gif|css|js|xml|txt)$/.test(p));
  cookie = saved;
  assert.deepEqual(broken, []);
  assert.ok(pages > 30, `only ${pages} URLs crawled`);
});

test('every admin link works', async () => {
  const { broken } = await crawl(['/admin'], p => p.startsWith('/admin') && !p.endsWith('.csv'));
  assert.deepEqual(broken, []);
});

test('NOINDEX hides a preview deploy from search engines', async () => {
  process.env.NOINDEX = '1';
  try {
    const r = await go('/');
    assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(await (await go('/robots.txt')).text(), 'User-agent: *\nDisallow: /\n');
  } finally { delete process.env.NOINDEX; }
  assert.equal((await go('/')).headers.get('x-robots-tag'), null);
});

test('settings reject javascript: URLs', async () => {
  await form('/admin/settings', { linkedin: 'javascript:alert(1)', whatsapp: '+91 77983-21414', hero_title: 'Hi', offices: 'X | Y | 1' });
  const s = Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map(r => [r.key, r.value]));
  assert.equal(s.linkedin, ''); assert.equal(s.whatsapp, '917798321414');
});
