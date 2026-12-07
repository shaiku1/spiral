import express from 'express';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { randomBytes } from 'node:crypto';
import { unlink, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { openDb, checkPassword, hashPassword, slugify } from './db.js';
import * as V from './views.js';

const SESSION_DAYS = 7;
const PROD = process.env.NODE_ENV === 'production';

// Emails each new enquiry when SMTP_URL (e.g. smtps://user:pass@smtp.gmail.com:465) and NOTIFY_EMAIL are set.
function smtpNotifier() {
  const { SMTP_URL, NOTIFY_EMAIL, MAIL_FROM } = process.env;
  if (!SMTP_URL || !NOTIFY_EMAIL) return null;
  const mail = nodemailer.createTransport(SMTP_URL);
  return e => mail.sendMail({
    from: MAIL_FROM || NOTIFY_EMAIL, to: NOTIFY_EMAIL, ...(e.email && { replyTo: e.email }),
    subject: `New enquiry: ${e.name}${e.company ? ` (${e.company})` : ''}`,
    text: `Name: ${e.name}\nCompany: ${e.company}\nPhone: ${e.phone}\nEmail: ${e.email}\n\n${e.message}`,
  });
}

export function createApp(db, { notify = smtpNotifier() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind nginx / a PaaS proxy: req.ip and req.secure come from X-Forwarded-*

  // SITE_URL pins canonical/sitemap URLs in production; the Host header is client-controlled.
  const siteUrl = req => (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const settings = () => Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map(r => [r.key, r.value]));
  const page = (res, opts, status = 200) => {
    const base = siteUrl(res.req);
    const navProducts = db.prepare('SELECT name, slug, category FROM products ORDER BY sort, name').all();
    res.status(status).send(String(V.layout({ s: settings(), base, canonical: base + res.req.path, navProducts, ...opts })));
  };
  const admin = (req, res, title, body, status = 200) =>
    res.status(status).send(String(V.adminLayout({ title, body, path: req.path, msg: req.query.ok, user: req.user })));

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; form-action 'self'",
    });
    if (process.env.NOINDEX) res.set('X-Robots-Tag', 'noindex, nofollow'); // preview deploys must not compete with the real site in Google
    next();
  });
  app.use(express.static('public', { maxAge: PROD ? '7d' : 0 }));
  app.use(express.urlencoded({ extended: false, limit: '200kb' }));

  // CSRF: session cookie is SameSite=Lax, plus reject cross-origin POSTs outright.
  app.use((req, res, next) => {
    if (req.method !== 'POST' || !req.headers.origin) return next();
    try { if (new URL(req.headers.origin).host === req.headers.host) return next(); } catch {}
    res.status(403).send('Cross-origin request blocked');
  });

  // session
  app.use((req, res, next) => {
    const sid = /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    req.sid = sid;
    req.user = sid && db.prepare('SELECT u.id, u.email, u.hash FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?').get(sid, Date.now());
    next();
  });
  const setCookie = (res, v, maxAge) => res.set('Set-Cookie', `sid=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${PROD ? '; Secure' : ''}`);

  // shortcut: in-memory rate limits reset on restart and don't share across processes; move to the DB if you run several instances
  const hits = new Map();
  const limited = (key, max, windowMs) => {
    const now = Date.now(), h = hits.get(key);
    if (!h || h.until < now) { hits.set(key, { n: 1, until: now + windowMs }); return false; }
    return ++h.n > max;
  };

  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => { mkdirSync('public/uploads', { recursive: true }); cb(null, 'public/uploads'); },
      filename: (req, file, cb) => cb(null, randomBytes(12).toString('hex') + EXT[file.mimetype]),
    }),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => cb(null, file.mimetype in EXT), // no SVG: it can carry scripts
  }).single('image');
  const withUpload = (req, res, next) => upload(req, res, err => { req.uploadError = err && (err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 5 MB.' : 'Upload failed.'); next(); });
  const removeFile = p => p?.startsWith('/uploads/') && unlink('public' + p, () => {});
  const nextImage = (req, cur) => {
    if (req.file) { removeFile(cur); return '/uploads/' + req.file.filename; }
    if (req.body.remove_image) { removeFile(cur); return ''; }
    return cur || '';
  };

  /* ---------- public ---------- */

  const products = cat => db.prepare('SELECT * FROM products WHERE category = ? ORDER BY sort, name').all(cat);
  const publishedPosts = (limit = -1) => db.prepare('SELECT * FROM posts WHERE published = 1 ORDER BY created_at DESC LIMIT ?').all(limit);

  app.get('/', (req, res) => {
    const ball = db.prepare("SELECT specs FROM products WHERE slug = 'ball-valve'").get();
    page(res, {
      path: '/', body: V.home({
        s: settings(), manual: products('manual'), automation: products('automation'),
        featured: db.prepare('SELECT * FROM products WHERE featured = 1 ORDER BY sort, name').all(),
        ballSpecs: ball ? V.parseSpecs(ball.specs)[0]?.rows || [] : [], posts: publishedPosts(3),
      }),
    });
  });

  app.get('/products', (req, res) => page(res, { title: 'Products', path: '/products', body: V.productsPage({ manual: products('manual'), automation: products('automation') }) }));

  app.get('/products/:slug', (req, res, next) => {
    const p = db.prepare('SELECT * FROM products WHERE slug = ?').get(req.params.slug);
    if (!p) return next();
    const related = db.prepare("SELECT * FROM products WHERE category = ? AND id != ? AND image != '' ORDER BY featured DESC, sort LIMIT 3").all(p.category, p.id);
    const base = siteUrl(req);
    page(res, {
      title: `${p.name} Manufacturer in India`, description: V.productDesc(p), path: '/products', image: p.image || undefined, type: 'product',
      jsonld: [V.productLd(p, base), V.crumbsLd(base, [['Home', '/'], ['Products', '/products'], [p.name, '/products/' + p.slug]])],
      body: V.productPage({ p, specs: V.parseSpecs(p.specs), related, s: settings() }),
    });
  });

  app.get('/blog', (req, res) => page(res, { title: 'Blog', path: '/blog', body: V.blogPage({ posts: publishedPosts() }) }));
  app.get('/blog/:slug', (req, res, next) => {
    const p = db.prepare('SELECT * FROM posts WHERE slug = ? AND published = 1').get(req.params.slug);
    if (!p) return next();
    page(res, { title: p.title, description: p.excerpt || undefined, path: '/blog', image: p.image || undefined, type: 'article', jsonld: [V.postLd(p, siteUrl(req))], body: V.postPage({ p }) });
  });

  app.get('/privacy', (req, res) => page(res, { title: 'Privacy Policy', path: '/privacy', body: V.privacyPage({ s: settings() }) }));

  app.get('/about', (req, res) => page(res, { title: 'About Us', path: '/about', description: 'India Valves Automation Pvt Ltd makes Spiral manual and automated industrial valves at its Rajkot plant: investment casting, machining, assembly and pressure testing under one roof.', body: V.aboutPage({ s: settings(), manual: products('manual'), automation: products('automation') }) }));
  app.get('/locations/:slug', (req, res, next) => {
    const l = V.LOCATIONS.find(x => x.slug === req.params.slug);
    if (!l) return next();
    const base = siteUrl(req);
    page(res, {
      title: `Industrial Valve Manufacturer & Supplier in ${l.city}`, path: '/locations/' + l.slug,
      description: `Spiral ball, PTFE lined, jacketed and automated valves in ${l.city} (${l.areas.slice(0, 3).join(', ')}). ${l.role} of India Valves Automation Pvt Ltd. Call or send your requirement.`,
      jsonld: [V.crumbsLd(base, [['Home', '/'], ['Contact', '/contact'], [l.city, '/locations/' + l.slug]])],
      body: V.locationPage({ l, s: settings(), manual: products('manual'), automation: products('automation') }),
    });
  });
  app.get('/manufacturing-process', (req, res) => page(res, { title: 'Manufacturing Process: Lost-Wax Investment Casting', path: '/manufacturing-process', description: 'How Spiral valves are made: the 9-step lost-wax investment casting process, then machining, assembly, pressure testing and dispatch.', body: V.processPage() }));

  const contact = (res, form, status) => page(res, { title: 'Contact Us', path: '/contact', body: V.contactPage({ s: settings(), form }) }, status);
  app.get('/contact', (req, res) => contact(res, V.enquiryForm({ sent: req.query.sent, product: req.query.product })));

  app.post('/contact', (req, res) => {
    const b = req.body, v = {};
    for (const [k, max] of [['name', 100], ['company', 150], ['email', 150], ['phone', 30], ['message', 3000]]) v[k] = String(b[k] || '').trim().slice(0, max);
    if (b.website) return res.redirect(303, '/contact?sent=1'); // honeypot: pretend success to bots
    let error;
    if (!v.name || !v.phone || !v.message) error = 'Please fill in your name, phone and requirement.';
    else if (!/^[\d\s+()-]{7,30}$/.test(v.phone)) error = 'Please enter a valid phone number.';
    else if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) error = 'Please enter a valid email address.';
    else if (limited('enq:' + req.ip, 5, 10 * 60_000)) error = 'Too many requests. Please try again in a few minutes or call us.';
    if (error) return contact(res, V.enquiryForm({ values: v, error }), 400);
    db.prepare('INSERT INTO enquiries (name, company, email, phone, message) VALUES (?, ?, ?, ?, ?)').run(v.name, v.company, v.email, v.phone, v.message);
    // saved first, so a mail failure never loses the lead
    if (notify) Promise.resolve().then(() => notify(v)).catch(err => console.error('Enquiry email failed:', err.message));
    res.redirect(303, '/contact?sent=1');
  });

  app.get('/robots.txt', (req, res) => res.type('text').send(process.env.NOINDEX ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /admin\nSitemap: ${siteUrl(req)}/sitemap.xml\n`));
  app.get('/sitemap.xml', (req, res) => {
    const base = siteUrl(req);
    const urls = ['/', '/products', '/blog', '/about', '/manufacturing-process', '/contact', '/privacy', ...V.LOCATIONS.map(l => '/locations/' + l.slug),
      ...db.prepare('SELECT slug FROM products').all().map(p => '/products/' + p.slug),
      ...publishedPosts().map(p => '/blog/' + p.slug)];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${V.esc(base + u)}</loc></url>`).join('')}</urlset>`);
  });

  // 301s from the old WordPress URLs (/ball-valve/, /contact-us/ …) so existing Google rankings carry over.
  const LEGACY = {
    'about-spiral': '/about', 'contact-us': '/contact', 'process': '/manufacturing-process', 'privacy-policy': '/privacy',
    'pistan-valve': '/products/piston-valve',
    'pneumatically-actuator-pharma-butterfly-valve': '/products/pneumatic-actuator-pharma-butterfly-valve',
  };
  app.get(/^\/([a-z0-9-]+)\/?$/, (req, res, next) => {
    const slug = req.params[0];
    const to = LEGACY[slug] || (db.prepare('SELECT 1 FROM products WHERE slug = ?').get(slug) && '/products/' + slug);
    to ? res.redirect(301, to) : next();
  });

  /* ---------- admin ---------- */

  app.get('/admin/login', (req, res) => req.user ? res.redirect('/admin') : admin(req, res, 'Login', V.loginPage({})));

  app.post('/admin/login', (req, res) => {
    const key = 'login:' + req.ip;
    if (hits.get(key)?.n >= 5 && hits.get(key).until > Date.now())
      return admin(req, res, 'Login', V.loginPage({ error: 'Too many attempts. Try again in 15 minutes.' }), 429);
    const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(req.body.email || '').trim().toLowerCase());
    if (!u || !checkPassword(String(req.body.password || ''), u.hash)) {
      limited(key, 5, 15 * 60_000);
      return admin(req, res, 'Login', V.loginPage({ error: 'Wrong email or password.' }), 401);
    }
    hits.delete(key);
    const token = randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
    db.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)').run(token, u.id, Date.now() + SESSION_DAYS * 864e5);
    setCookie(res, token, SESSION_DAYS * 86400);
    res.redirect(303, '/admin');
  });

  app.use('/admin', (req, res, next) => req.user ? next() : res.redirect('/admin/login'));

  app.post('/admin/logout', (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sid);
    setCookie(res, '', 0);
    res.redirect(303, '/admin/login');
  });

  app.get('/admin', (req, res) => {
    const n = sql => db.prepare(sql).get().n;
    admin(req, res, 'Dashboard', V.dashboard({
      counts: { newEnq: n("SELECT COUNT(*) n FROM enquiries WHERE status = 'new'"), enq: n('SELECT COUNT(*) n FROM enquiries'), products: n('SELECT COUNT(*) n FROM products'), posts: n('SELECT COUNT(*) n FROM posts') },
      recent: db.prepare('SELECT * FROM enquiries ORDER BY id DESC LIMIT 5').all(),
    }));
  });

  // enquiries
  app.get('/admin/enquiries', (req, res) => {
    const status = req.query.status || '';
    const rows = status ? db.prepare('SELECT * FROM enquiries WHERE status = ? ORDER BY id DESC').all(status) : db.prepare('SELECT * FROM enquiries ORDER BY id DESC').all();
    admin(req, res, 'Enquiries', V.enquiriesPage({ rows, status }));
  });
  app.post('/admin/enquiries/:id/status', (req, res) => {
    if (['new', 'contacted', 'quoted', 'won', 'lost'].includes(req.body.status)) db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
    res.redirect(303, req.get('referer') || '/admin/enquiries');
  });
  app.post('/admin/enquiries/:id/delete', (req, res) => {
    db.prepare('DELETE FROM enquiries WHERE id = ?').run(req.params.id);
    res.redirect(303, '/admin/enquiries?ok=Enquiry deleted');
  });
  app.get('/admin/enquiries.csv', (req, res) => {
    const cols = ['id', 'created_at', 'name', 'company', 'email', 'phone', 'message', 'status'];
    // quote every cell; prefix formula-like values so Excel won't execute them
    const cell = v => `"${String(v ?? '').replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;
    const rows = db.prepare('SELECT * FROM enquiries ORDER BY id DESC').all();
    res.attachment('enquiries.csv').type('text/csv').send('﻿' + [cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\r\n'));
  });

  // generic CRUD for products and posts
  const crud = ({ table, base, label, list, form, fields, validate }) => {
    app.get(base, (req, res) => admin(req, res, label, list({ rows: db.prepare(`SELECT * FROM ${table} ORDER BY ${table === 'posts' ? 'created_at DESC' : 'sort, name'}`).all() })));
    app.get(`${base}/new`, (req, res) => admin(req, res, 'New', form({})));
    app.get(`${base}/:id`, (req, res, next) => {
      const p = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
      p ? admin(req, res, 'Edit', form({ p })) : next();
    });
    const save = (req, res) => {
      const cur = req.params.id ? db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id) : {};
      if (!cur) return res.status(404).send('Not found');
      const v = fields(req.body);
      const fail = error => { if (req.file) removeFile('/uploads/' + req.file.filename); admin(req, res, 'Edit', form({ p: { ...cur, ...v }, error }), 400); };
      const error = req.uploadError || validate(v);
      if (error) return fail(error);
      v.image = nextImage(req, cur.image);
      const keys = Object.keys(v);
      try {
        if (cur.id) db.prepare(`UPDATE ${table} SET ${keys.map(k => `${k} = ?`).join(', ')} WHERE id = ?`).run(...keys.map(k => v[k]), cur.id);
        else db.prepare(`INSERT INTO ${table} (${keys}) VALUES (${keys.map(() => '?')})`).run(...keys.map(k => v[k]));
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) return fail('That URL slug is already used. Choose another.');
        throw e;
      }
      res.redirect(303, `${base}?ok=Saved`);
    };
    app.post(`${base}/new`, withUpload, save);
    app.post(`${base}/:id`, withUpload, save);
    app.post(`${base}/:id/delete`, (req, res) => {
      const p = db.prepare(`SELECT image FROM ${table} WHERE id = ?`).get(req.params.id);
      if (p) { db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id); removeFile(p.image); }
      res.redirect(303, `${base}?ok=Deleted`);
    });
  };

  const str = (v, max) => String(v ?? '').trim().slice(0, max);
  crud({
    table: 'products', base: '/admin/products', label: 'Products', list: V.productsAdmin, form: V.productForm,
    fields: b => ({
      name: str(b.name, 120), slug: slugify(str(b.slug, 120) || str(b.name, 120)),
      category: b.category === 'automation' ? 'automation' : 'manual',
      summary: str(b.summary, 300), description: str(b.description, 20000), specs: str(b.specs, 20000),
      featured: b.featured ? 1 : 0, sort: Number.parseInt(b.sort, 10) || 0,
    }),
    validate: v => !v.name && 'Name is required.',
  });
  crud({
    table: 'posts', base: '/admin/posts', label: 'Blog', list: V.postsAdmin, form: V.postForm,
    fields: b => ({
      title: str(b.title, 200), slug: slugify(str(b.slug, 200) || str(b.title, 200)),
      excerpt: str(b.excerpt, 300), body: str(b.body, 100000), published: b.published ? 1 : 0,
    }),
    validate: v => !v.title && 'Title is required.',
  });

  // settings
  app.get('/admin/settings', (req, res) => admin(req, res, 'Settings', V.settingsPage({ s: settings() })));
  app.post('/admin/settings', (req, res) => {
    const set = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    for (const [k] of V.SETTING_FIELDS) {
      let val = str(req.body[k], 5000);
      if (['linkedin', 'facebook', 'instagram'].includes(k) && val && !/^https?:\/\//i.test(val)) val = ''; // block javascript: URLs
      if (k === 'whatsapp') val = val.replace(/\D/g, '');
      set.run(k, val);
    }
    res.redirect(303, '/admin/settings?ok=Settings saved');
  });

  // password
  app.get('/admin/password', (req, res) => admin(req, res, 'Password', V.passwordPage({ email: req.user.email })));
  app.post('/admin/password', (req, res) => {
    const { current = '', next = '' } = req.body;
    const error = !checkPassword(String(current), req.user.hash) ? 'Current password is wrong.' : String(next).length < 10 ? 'New password must be at least 10 characters.' : '';
    if (error) return admin(req, res, 'Password', V.passwordPage({ email: req.user.email, error }), 400);
    db.prepare('UPDATE users SET hash = ? WHERE id = ?').run(hashPassword(String(next)), req.user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').run(req.user.id, req.sid); // log out other devices
    res.redirect(303, '/admin/password?ok=Password updated');
  });

  /* ---------- errors ---------- */
  app.use((req, res) => req.path.startsWith('/admin') ? admin(req, res, 'Not found', V.html`<h1>Not found</h1>`, 404) : page(res, { title: 'Not found', noindex: true, body: V.notFound() }, 404));
  app.use((err, req, res, next) => { console.error(err); res.status(500).send('Something went wrong. Please try again.'); });

  return app;
}

const EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = process.env.PORT || 3000;
  createApp(openDb()).listen(port, () => console.log(`Spiral Valve running on http://localhost:${port}  (admin: /admin)`));
}
