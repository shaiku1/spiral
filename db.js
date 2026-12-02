import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';

export function hashPassword(pw) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;
}

export function checkPassword(pw, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex'), b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const slugify = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';

export function openDb(path = process.env.DB_PATH || 'data/site.db') {
  if (path !== ':memory:') mkdirSync('data', { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('manual','automation')),
      summary TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', specs TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '', featured INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, excerpt TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')));
    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, company TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now')));
  `);
  seed(db);
  return db;
}

const SETTINGS = {
  hero_title: 'Manual & Automation Valves built to last.',
  hero_text: 'Ball, PTFE lined, jacketed, flush bottom and actuated valves for pharma, chemical, petrochemical and process plants across India.',
  phone: '+91 77983 21414',
  whatsapp: '917798321414',
  email: '',
  offices: [
    'Boisar Office | Shop No. A-11, Shroff Trade Center, Opp. Indian Bank, Navapura Road, Boisar 401501, Dist. Palghar, Maharashtra | +91 77983 21414',
    'Vapi Office | Shop No. 8, Empire Square, Opp. VIA Hall, GIDC Char Rasta, Vapi 396195 | +91 90994 68686',
    'Ankleshwar Office | Shop No. G-21, Jivandeep Arcade, Near Asian Paints Chowkdi, GIDC, Ankleshwar 393002 | +91 93130 36313',
    'Rajkot Plant | Plot No. D-1, Survey No. 334/P2, Samruddhi-5, Village Ribda, Tal. Gondal, Dist. Rajkot 360311 | +91 99041 77886',
  ].join('\n'),
  clients: 'Tata Projects, NPCIL, Adani, Grasim, Pidilite, DCM Shriram, Wipro Water, Aarti, Hikal, AM/NS India, Owens-Corning, GNAL, Gulbrandsen, Alivus Life Sciences, Finorchem, Champion',
  linkedin: 'https://www.linkedin.com/company/spiral-valve/',
  facebook: 'https://www.facebook.com/indiavalves',
  instagram: 'https://www.instagram.com/indiavalvesandautomation/',
  google_site_verification: '',
};

const BALL_SPECS = `Body: ASTM A216 Gr. WCB / A351 Gr. CF8 / CF8M / CF3M
Ball: SS 304 / SS 316 / SS 316L
Seat & seal: PTFE
Stem: SS 410 / SS 304 / SS 316
Gland packing: PTFE
Class: ASA 150 / ASA 300 #
Lever: MS zinc plated / stainless steel
Design & mfg.: ISO 17292 / BS 5351 / ASME B16.34
Testing: API 598 / BS 6755
Face to face: ASME B16.10
End connections: ASME B16.5 flanged; BSP / BSPT / NPT / socket weld (threaded type)
On request: Fire-safe design, extended spindle, anti-static stem, GFT / CFT seats`;

// [name, category, summary, image, featured]
const PRODUCTS = [
  ['Actuator Ball Valve', 'automation', 'Electric, pneumatic or hydraulic actuation for remote and automated control of process lines.', '/images/actuator-ball-valve-spiral-make.webp', 1],
  ['Ball Valve', 'manual', 'A quarter-turn valve with a reliable, tight shutoff. Lever or gear operated, flanged or threaded.', '/images/BALL-VALVE-LEVER-GEAR.png', 1],
  ['Teflon Lined Valve', 'manual', 'PTFE-lined wetted parts that resist chemical corrosion, for aggressive and high-purity fluids.', '/images/image_2023-10-22_190926180.png', 1],
  ['Jacketed Ball Valve', 'manual', 'A heating or cooling jacket around the body keeps viscous or sensitive media at the right temperature.', '/images/image_2023-10-22_191924743.png', 1],
  ['Flush Bottom Valve', 'manual', 'The seat sits flush with the tank bottom for complete, residue-free drainage.', '/images/image_2023-10-22_191202738.png', 1],
  ['Gate Valve', 'manual', 'Linear-motion on/off control with minimal pressure drop, suited to water and utility lines.', '/images/image_2023-10-23_210007279.png', 1],
  ...['Globe Valves', 'Non Return Valve', 'Butterfly Valve', 'Strainers', 'Tube Glass', 'Piston Valve', 'Pharma Valve', 'Other Valves'].map(n => [n, 'manual', '', '', 0]),
  ...['Actuator Butterfly Valve', 'Actuator Spherical Disc Valve', 'Electrical Motorized Valves', 'Control Valve', 'Angle Type Control Valve', 'Pneumatic Actuator Pharma Butterfly Valve'].map(n => [n, 'automation', '', '', 0]),
];

function seed(db) {
  const setSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(SETTINGS)) setSetting.run(k, v);

  if (!db.prepare('SELECT 1 FROM products LIMIT 1').get()) {
    const ins = db.prepare('INSERT INTO products (slug, name, category, summary, specs, image, featured, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    PRODUCTS.forEach(([name, cat, summary, image, featured], i) =>
      ins.run(slugify(name), name, cat, summary, name === 'Ball Valve' ? BALL_SPECS : '', image, featured, i));
  }

  if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
    const email = (process.env.ADMIN_EMAIL || 'admin@spiralvalve.com').trim().toLowerCase();
    let pw = process.env.ADMIN_PASSWORD;
    if (!pw) {
      pw = randomBytes(9).toString('base64url');
      if (process.env.NODE_ENV !== 'test') console.log(`\n  Admin account created: ${email} / ${pw}\n  Change it at /admin/password after logging in.\n`);
    }
    db.prepare('INSERT INTO users (email, hash) VALUES (?, ?)').run(email, hashPassword(pw));
  }
}
