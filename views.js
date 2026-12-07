import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Content hash on asset URLs so browsers drop their cached copy after every deploy.
const ASSET_V = createHash('sha1').update(readFileSync(new URL('./public/style.css', import.meta.url))).update(readFileSync(new URL('./public/site.js', import.meta.url))).digest('hex').slice(0, 8);

// Tagged template that escapes every interpolated value unless it is already html``.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => ESC[c]);
const render = v => v == null || v === false ? '' : Array.isArray(v) ? v.map(render).join('') : v instanceof Raw ? v.s : esc(v);
export const html = (str, ...vals) => new Raw(str.reduce((out, s, i) => out + render(vals[i - 1]) + s));

const tel = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
// Specs text -> [{ title, image, rows: [[label, value]] }]. "## Title | /image" starts a new table.
export function parseSpecs(t) {
  const groups = [];
  let g;
  for (const line of String(t).split('\n').map(l => l.trim())) {
    if (line.startsWith('## ')) {
      const [title, image = ''] = line.slice(3).split('|').map(x => x.trim());
      groups.push(g = { title, image, rows: [] });
      continue;
    }
    const m = /^([^:]+):(.+)$/.exec(line);
    if (!m || !m[2].trim()) continue;
    if (!g) groups.push(g = { title: '', image: '', rows: [] });
    g.rows.push([m[1].trim(), m[2].trim()]);
  }
  return groups.filter(x => x.rows.length);
}
export const parseOffices = t => t.split('\n').map(l => l.split('|').map(x => x.trim())).filter(o => o[0]);
const paras = t => t.split(/\n\s*\n/).filter(p => p.trim()).map(p => html`<p>${p.trim()}</p>`);

// Inline: **bold** and [text](/internal-path). Only site-relative links, so no javascript: or off-site URLs.
const inline = s => {
  const out = [];
  let last = 0;
  for (const m of s.matchAll(/\[([^\]]+)\]\((\/[^)\s]*)\)|\*\*([^*]+)\*\*/g)) {
    out.push(s.slice(last, m.index), m[1] ? html`<a href="${m[2]}">${m[1]}</a>` : html`<strong>${m[3]}</strong>`);
    last = m.index + m[0].length;
  }
  out.push(s.slice(last));
  return out;
};

// Blog body: blank-line separated blocks; "## " heading, "- " list items, otherwise paragraph.
export const formatBody = t => t.split(/\n\s*\n/).filter(b => b.trim()).map(b => {
  b = b.trim();
  if (b.startsWith('## ')) return html`<h2>${b.slice(3)}</h2>`;
  if (b.startsWith('- ')) return html`<ul>${b.split('\n').map(l => html`<li>${inline(l.replace(/^-\s*/, ''))}</li>`)}</ul>`;
  return html`<p>${inline(b)}</p>`;
});

const img = (src, alt, cls = 'img') => src
  ? html`<div class="${cls}"><img loading="lazy" src="${src}" alt="${alt}"></div>`
  : html`<div class="${cls} ph" aria-hidden="true">&#9881;</div>`;

/* ---------- public ---------- */

const raw = s => new Raw(s);
// JSON-LD: escape "<" so stored text can never close the script tag.
const ld = obj => html`<script type="application/ld+json">${raw(JSON.stringify(obj).replace(/</g, '\\u003c'))}</script>`;
const abs = (base, p) => p && (/^https?:/.test(p) ? p : base + p);

export const orgLd = (s, base) => ({
  '@context': 'https://schema.org', '@type': 'Organization', '@id': base + '/#org',
  name: 'India Valves Automation Pvt Ltd', alternateName: 'Spiral Valve', url: base + '/', logo: base + '/images/spiral-logo-1.png',
  ...(s.phone && { telephone: s.phone }), ...(s.email && { email: s.email }),
  sameAs: [s.linkedin, s.facebook, s.instagram].filter(Boolean),
  location: parseOffices(s.offices).map(([name, address, telephone]) => ({ '@type': 'Place', name, address, ...(telephone && { telephone }) })),
});

export const productLd = (p, base) => ({
  '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: productDesc(p), category: p.category === 'manual' ? 'Manual Valves' : 'Valve Automation',
  url: `${base}/products/${p.slug}`, ...(p.image && { image: abs(base, p.image) }),
  brand: { '@type': 'Brand', name: 'Spiral' }, manufacturer: { '@id': base + '/#org' },
});

export const crumbsLd = (base, items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: base + path })),
});

export const postLd = (p, base) => ({
  '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.excerpt,
  datePublished: p.created_at.replace(' ', 'T') + 'Z', url: `${base}/blog/${p.slug}`, ...(p.image && { image: abs(base, p.image) }),
  author: { '@id': base + '/#org' }, publisher: { '@id': base + '/#org' },
});

export const productDesc = p => p.summary
  || `${p.name} manufacturer and supplier in India. Spiral ${p.category === 'manual' ? 'manual' : 'automated'} industrial valves by India Valves Automation Pvt Ltd for pharma, chemical and process industries. Request a quote.`;

export function layout({ title, description, s, body, path = '/', base, canonical, image, type = 'website', jsonld = [], noindex, navProducts = [] }) {
  const nav = [['/products', 'Products'], ['/blog', 'Blog'], ['/about', 'About'], ['/manufacturing-process', 'Process'], ['/contact', 'Contact']];
  const fullTitle = title ? `${title} | Spiral Valve` : 'Spiral Valve | Manual & Automation Valve Manufacturer in India';
  const desc = description || s.hero_text;
  return html`<!doctype html>
<html lang="en-IN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${fullTitle}</title>
<meta name="description" content="${desc}">
${noindex ? html`<meta name="robots" content="noindex">` : html`<link rel="canonical" href="${canonical}">`}
<meta property="og:site_name" content="Spiral Valve">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${fullTitle}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${abs(base, image || '/images/actuator-ball-valve-1536x687.webp')}">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
${s.google_site_verification && html`<meta name="google-site-verification" content="${s.google_site_verification}">`}
${ld(orgLd(s, base))}
${jsonld.map(ld)}
<link rel="icon" href="/images/spiral-logo-1.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css?v=${ASSET_V}">
</head><body>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar"><div class="wrap">
  <span class="tb-loc">Plant: <a href="/locations/rajkot">Rajkot</a> &middot; Offices: ${LOCATIONS.filter(l => l.slug !== 'rajkot').map((l, i) => html`${i ? ' · ' : ''}<a href="/locations/${l.slug}">${l.city}</a>`)}</span>
  <span class="tb-contact">
    ${s.phone && html`<a href="${tel(s.phone)}">&#9742; ${s.phone}</a>`}
    ${s.email && html`<a href="mailto:${s.email}">&#9993; ${s.email}</a>`}
    ${s.whatsapp && html`<a href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener">WhatsApp</a>`}
  </span>
</div></div>
<header><nav class="wrap nav" aria-label="Main">
  <a href="/"><img src="/images/spiral-logo-1.png" alt="Spiral Valve home" width="140" height="44"></a>
  <button class="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="menu">&#9776;</button>
  <ul id="menu">${nav.map(([h, l]) => html`<li${h === '/products' ? html` class="has-sub"` : ''}><a href="${h}"${path.startsWith(h) ? html` aria-current="page"` : ''}>${l}</a>${h === '/products' ? html`
    <ul class="sub">${[['manual', 'Manual Valves'], ['automation', 'Valve Automation']].map(([cat, label]) => html`
      <li class="has-sub2"><a href="/products#${cat}">${label}</a>
        <ul class="sub2">${navProducts.filter(p => p.category === cat).map(p => html`<li><a href="/products/${p.slug}">${p.name}</a></li>`)}</ul>
      </li>`)}
    </ul>` : ''}</li>`)}</ul>
  <a class="btn btn-primary" href="/contact">Get a Quote</a>
</nav></header>
<main id="main">${body}</main>
<footer>
  <div class="wrap f-grid">
    <div>
      <img src="/images/spiral-logo-1.png" alt="Spiral Valve" width="140" height="44" class="f-logo">
      <p>Manual and automated industrial valves by India Valves Automation Pvt Ltd. Manufactured in Rajkot, supplied across India.</p>
    </div>
    <div><h3>Products</h3><a href="/products#manual">Manual Valves</a><a href="/products#automation">Valve Automation</a><a href="/products/ball-valve">Ball Valve</a><a href="/products/actuator-ball-valve">Actuator Ball Valve</a></div>
    <div><h3>Locations</h3>${LOCATIONS.map(l => html`<a href="/locations/${l.slug}">Valves in ${l.city}</a>`)}</div>
    <div><h3>Company</h3><a href="/about">About Us</a><a href="/manufacturing-process">Manufacturing Process</a><a href="/blog">Blog</a><a href="/contact">Contact</a><a href="/privacy">Privacy Policy</a></div>
    <div><h3>Contact</h3>
      ${s.phone && html`<a href="${tel(s.phone)}">${s.phone}</a>`}
      ${s.email && html`<a href="mailto:${s.email}">${s.email}</a>`}
      ${s.whatsapp && html`<a href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener">WhatsApp</a>`}
      <a href="/contact" class="f-cta">Request a Quote &rarr;</a>
    </div>
  </div>
  <div class="wrap f">
    <p>&copy; ${new Date().getFullYear()} India Valves Automation Pvt Ltd. All rights reserved.</p>
    <div class="social">
      ${s.linkedin && html`<a href="${s.linkedin}" target="_blank" rel="noopener">LinkedIn</a>`}
      ${s.facebook && html`<a href="${s.facebook}" target="_blank" rel="noopener">Facebook</a>`}
      ${s.instagram && html`<a href="${s.instagram}" target="_blank" rel="noopener">Instagram</a>`}
    </div>
  </div>
</footer>
${s.whatsapp && html`<a class="wa" href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3Z"/></svg></a>`}
<script src="/site.js?v=${ASSET_V}" defer></script>
</body></html>`;
}

const productCard = p => html`<article class="card reveal">
  ${img(p.image, p.name)}
  <span class="tag">${p.category === 'manual' ? 'Manual' : 'Automated'}</span>
  <h3><a href="/products/${p.slug}">${p.name}</a></h3>
  <p>${p.summary || 'Contact us for sizes, materials and pricing.'}</p>
  <span class="more" aria-hidden="true">View details &rarr;</span>
</article>`;

const INDUSTRIES = ['Petrochemical & Fertilizer', 'Pharmaceutical', 'Textile & Process', 'Oil Exploration', 'Food, Beverage & Dairy', 'Chemical', 'Engineering'];

const industries = () => html`<section id="industries"><div class="wrap">
  <p class="eyebrow reveal">Industries</p>
  <h2 class="reveal">Trusted where failure isn't an option.</h2>
  <ul class="ind">${INDUSTRIES.map((n, i) => html`<li class="reveal" data-n="${String(i + 1).padStart(2, '0')}">${n}</li>`)}</ul>
</div></section>`;

const clients = () => html`<div class="clients"><p>Supplying leading names across Indian industry</p>
  <p class="sr-only">${CLIENT_LOGOS.map(([, n]) => n).join(', ')}</p>
  <div class="marquee" aria-hidden="true">${[...CLIENT_LOGOS, ...CLIENT_LOGOS].map(([f, n]) => html`<img src="/images/clients/${f}" alt="" title="${n}">`)}</div></div>`;

const quality = () => html`<section id="about"><div class="wrap">
  <p class="eyebrow reveal">About Spiral</p>
  <h2 class="reveal">Quality at every stage.</h2>
  <p class="lead reveal">India Valves Automation Pvt Ltd builds Spiral valves to meet and exceed international quality standards, from raw material to final test.</p>
  <div class="q-grid">
    <div class="q reveal"><div class="ico" aria-hidden="true">&#9881;</div><h3>Premium materials</h3><p>Raw materials sourced only from reliable, proven suppliers.</p></div>
    <div class="q reveal"><div class="ico" aria-hidden="true">&#128269;</div><h3>Rigid QC</h3><p>Stringent testing and inspection at every production stage.</p></div>
    <div class="q reveal"><div class="ico" aria-hidden="true">&#127981;</div><h3>Own plant</h3><p>Manufacturing in Rajkot, with sales offices in Boisar, Vapi and Ankleshwar.</p></div>
    <div class="q reveal"><div class="ico" aria-hidden="true">&#129309;</div><h3>After-sales support</h3><p>Customers highlight our quality, delivery and service in their Google reviews.</p></div>
  </div>
</div></section>`;

export function enquiryForm({ values = {}, error, sent, product }) {
  const v = { message: product ? `Enquiry for: ${product}\nSize / class / material / qty: ` : '', ...values };
  if (sent) return html`<div class="form-done" role="status"><h3>Thank you!</h3><p>Your requirement has been received. Our team will contact you shortly.</p></div>`;
  return html`<form method="post" action="/contact" class="quote">
    ${error && html`<p class="form-err" role="alert">${error}</p>`}
    <div class="row">
      <label>Full name *<input name="name" required maxlength="100" autocomplete="name" value="${v.name || ''}"></label>
      <label>Company<input name="company" maxlength="150" autocomplete="organization" value="${v.company || ''}"></label>
    </div>
    <div class="row">
      <label>Email<input name="email" type="email" maxlength="150" autocomplete="email" value="${v.email || ''}"></label>
      <label>Phone *<input name="phone" type="tel" required maxlength="30" autocomplete="tel" value="${v.phone || ''}"></label>
    </div>
    <label>Requirement *<textarea name="message" required maxlength="3000" placeholder="Valve type, size, class, material, quantity…">${v.message}</textarea></label>
    <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
    <button class="btn btn-primary" type="submit">Send Requirement &rarr;</button>
    <p class="form-note">We use your details only to respond to your enquiry. See our <a href="/privacy">privacy policy</a>.</p>
  </form>`;
}

const offices = s => html`<div class="offices">${parseOffices(s.offices).map(([name, addr, phone]) => html`
  <div class="office"><h3>${name}</h3>${addr && html`<p>${addr}</p>`}${phone && html`<a href="${tel(phone)}">${phone}</a>`}</div>`)}
  ${s.email && html`<div class="office"><h3>Email</h3><a href="mailto:${s.email}">${s.email}</a></div>`}
</div>`;

const contactSection = (s, form, head = true) => html`<section class="contact" id="contact"><div class="wrap">
  ${head && html`<p class="eyebrow">Contact</p>
  <h2>Tell us what you need.</h2>
  <p class="lead">Describe your buying requirement and our team will get back with a quote.</p>`}
  <div class="c-grid">${form}${offices(s)}</div>
</div></section>`;

export function home({ s, featured, manual, automation, ballSpecs, posts }) {
  return html`
  <section class="hero"><div class="wrap hero-grid">
    <div>
      <p class="eyebrow">India Valves Automation Pvt Ltd</p>
      <h1>${s.hero_title}</h1>
      <p>${s.hero_text}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/contact">Request a Quote &rarr;</a>
        <a class="btn btn-ghost" href="/products">Explore Products</a>
      </div>
      <div class="trust">
        <div><b>${manual.length + automation.length}</b>Valve types</div>
        <div><b>${parseOffices(s.offices).length}</b>Offices &amp; plant</div>
        <div><b>16</b>Google reviews</div>
      </div>
    </div>
    <figure class="hero-img frame"><img src="/images/actuator-ball-valve-1536x687.webp" alt="Spiral actuated ball valve" width="1536" height="687">
      <figcaption>Fig. 01 — Pneumatic actuated ball valve</figcaption></figure>
  </div></section>
  ${standards()}

  <section id="products"><div class="wrap">
    <p class="eyebrow reveal">Our Products</p>
    <h2 class="reveal">One supplier for every line.</h2>
    <p class="lead reveal">From hand-operated shutoff to fully automated control, we cover the full valve range for your plant.</p>
    <div class="tabs" role="tablist">
      <button role="tab" aria-selected="true" aria-controls="p-manual" id="t-manual">Manual Valves</button>
      <button role="tab" aria-selected="false" aria-controls="p-auto" id="t-auto">Valve Automation</button>
    </div>
    <ul class="chips" id="p-manual" role="tabpanel" aria-labelledby="t-manual">${manual.map(p => html`<li><a href="/products/${p.slug}">${p.name}</a></li>`)}</ul>
    <ul class="chips" id="p-auto" role="tabpanel" aria-labelledby="t-auto" hidden>${automation.map(p => html`<li><a href="/products/${p.slug}">${p.name}</a></li>`)}</ul>
    <div class="cards">${featured.map(productCard)}</div>
  </div></section>

  ${ballSpecs.length ? html`<section class="specs"><div class="wrap">
    <p class="eyebrow">Engineered to standard</p>
    <h2>Ball valve at a glance.</h2>
    <p class="lead">Every valve is designed, made and tested to recognised international standards.</p>
    <div class="spec-grid">
      <figure class="frame spec-fig"><img loading="lazy" src="/images/ball-valve-qtbwb0vc2rxs4zqz3forth4hspezg8vu1pguny4glk.webp" alt="Spiral ball valve"><figcaption>Fig. 02 — Flanged ball valve</figcaption></figure>
      <div><table>${ballSpecs.slice(0, 8).map(([k, v]) => html`<tr><th scope="row">${k}</th><td>${v}</td></tr>`)}</table>
      <p><a class="btn btn-ghost" href="/products/ball-valve">Full specifications &rarr;</a></p></div>
    </div>
  </div></section>` : ''}

  ${industries()}
  ${clients()}
  ${quality()}

  ${posts.length ? html`<section class="paper"><div class="wrap">
    <p class="eyebrow reveal">From the blog</p><h2 class="reveal">Valve insights.</h2>
    <div class="cards">${posts.map(postCard)}</div>
  </div></section>` : ''}

  ${contactSection(s, enquiryForm({}))}`;
}

export const pageHead = (eyebrow, title, lead) => html`<section class="page-head"><div class="wrap">
  <p class="eyebrow">${eyebrow}</p><h1>${title}</h1>${lead && html`<p class="lead">${lead}</p>`}</div></section>`;

// Local landing pages, one per real office/plant. `office` matches the start of the office name in Settings → Offices.
export const LOCATIONS = [
  { slug: 'rajkot', city: 'Rajkot', office: 'Rajkot', role: 'Manufacturing plant',
    intro: 'Our manufacturing plant at Village Ribda, Gondal (Dist. Rajkot) is where Spiral valves are cast, machined, assembled and tested. Customers across Saurashtra buy direct from the factory, with short lead times and easy plant visits for inspection.',
    areas: ['Rajkot', 'Gondal', 'Shapar-Veraval', 'Morbi', 'Jamnagar', 'Bhavnagar'],
    industries: ['Engineering & foundries', 'Ceramics', 'Refinery & petrochemical', 'Chemical', 'Food & dairy'] },
  { slug: 'vapi', city: 'Vapi', office: 'Vapi', role: 'Sales & service office',
    intro: 'Our Vapi office, near VIA Hall at GIDC Char Rasta, serves chemical, dye-intermediate, pharma and paper plants in Vapi GIDC and the surrounding industrial belt with fast quotes, stock support and site visits.',
    areas: ['Vapi GIDC', 'Sarigam', 'Umbergaon', 'Valsad', 'Daman', 'Silvassa'],
    industries: ['Chemical & dyes', 'Pharmaceutical', 'Paper', 'Plastics', 'Textile & process'] },
  { slug: 'ankleshwar', city: 'Ankleshwar', office: 'Ankleshwar', role: 'Sales & service office',
    intro: 'Our Ankleshwar office, near Asian Paints Chowkdi in GIDC, supports chemical, agrochemical and pharma plants in Ankleshwar, Panoli, Jhagadia and Dahej with PTFE lined, jacketed and automated valves.',
    areas: ['Ankleshwar GIDC', 'Panoli', 'Jhagadia', 'Dahej', 'Bharuch', 'Vadodara'],
    industries: ['Chemical', 'Agrochemical', 'Pharmaceutical', 'Petrochemical', 'Paints & coatings'] },
  { slug: 'boisar', city: 'Boisar', office: 'Boisar', role: 'Sales & service office',
    intro: 'Our Boisar office, on Navapura Road, serves pharma, chemical and steel units in Tarapur MIDC and the Palghar district, with valves for corrosive and hygienic service and quick local support.',
    areas: ['Tarapur MIDC', 'Boisar', 'Palghar', 'Vasai-Virar', 'Dahanu', 'Thane'],
    industries: ['Pharmaceutical', 'Chemical', 'Steel', 'Textile', 'Engineering'] },
];

export const locationPage = ({ l, s, manual, automation }) => {
  const [name, addr, phone] = parseOffices(s.offices).find(o => o[0].toLowerCase().startsWith(l.office.toLowerCase())) || [];
  return html`
  <section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/contact">Locations</a> / ${l.city}</p>
    <h1>Industrial Valve Manufacturer &amp; Supplier in ${l.city}</h1>
    <p class="lead">${l.intro}</p>
    <div class="hero-actions">
      ${phone && html`<a class="btn btn-primary" href="${tel(phone)}">Call ${l.city}: ${phone}</a>`}
      <a class="btn btn-line" href="#enquire">Send Requirement</a>
    </div>
  </div></section>

  <section><div class="wrap split">
    <div>
      <p class="eyebrow">Serving ${l.city}</p>
      <h2>Ball, lined, jacketed and automated valves, supplied locally.</h2>
      <p class="lead">From our ${l.role.toLowerCase()} we supply and support plants in:</p>
      <ul class="chips">${l.areas.map(a => html`<li><span>${a}</span></li>`)}</ul>
      <p class="lead" style="margin-top:28px">Industries we serve here:</p>
      <ul class="chips">${l.industries.map(a => html`<li><span>${a}</span></li>`)}</ul>
    </div>
    ${name ? html`<div class="office loc-card"><p class="tag">${l.role}</p><h3>${name}</h3>${addr && html`<p>${addr}</p>`}${phone && html`<a href="${tel(phone)}">${phone}</a>`}
      ${s.whatsapp && html`<a href="https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`Enquiry from ${l.city}`)}" target="_blank" rel="noopener">WhatsApp us</a>`}</div>` : ''}
  </div></section>

  <section class="paper"><div class="wrap">
    <p class="eyebrow">Products</p>
    <h2>Valves available in ${l.city}.</h2>
    <div class="group-title"><h3>Manual Valves</h3></div>
    <ul class="chips">${manual.map(p => html`<li><a href="/products/${p.slug}">${p.name}</a></li>`)}</ul>
    <div class="group-title" style="margin-top:32px"><h3>Valve Automation</h3></div>
    <ul class="chips">${automation.map(p => html`<li><a href="/products/${p.slug}">${p.name}</a></li>`)}</ul>
  </div></section>

  <section class="contact" id="enquire"><div class="wrap">
    <h2>Send your requirement to our ${l.city} team.</h2>
    <div class="c-grid">${enquiryForm({ values: { message: `Location: ${l.city}\nValve type / size / class / material / qty: ` } })}${offices(s)}</div>
  </div></section>`;
};

export const productsPage = ({ manual, automation }) => html`
  ${pageHead('Our Products', 'Valves for every process line.', 'Manual valves for reliable shutoff and isolation, and automated valves for remote and precise control.')}
  <section><div class="wrap">
    <ul class="chips jump"><li><a href="#manual">Manual Valves (${manual.length})</a></li><li><a href="#automation">Valve Automation (${automation.length})</a></li></ul>
    <div class="group-title" id="manual"><h2>Manual Valves</h2><span class="tag">${manual.length} products</span></div>
    <div class="cards">${manual.map(productCard)}</div>
    <div class="group-title" id="automation" style="margin-top:88px"><h2>Valve Automation</h2><span class="tag">${automation.length} products</span></div>
    <div class="cards">${automation.map(productCard)}</div>
  </div></section>`;

export const productPage = ({ p, specs, related, s }) => html`
  <section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/products">Products</a> / <a href="/products#${p.category}">${p.category === 'manual' ? 'Manual Valves' : 'Valve Automation'}</a></p>
    <div class="prod">
      <figure class="frame">${img(p.image, p.name, 'prod-img')}<figcaption>Fig. — ${p.name}</figcaption></figure>
      <div>
        <h1>${p.name}</h1>
        <p class="lead">${p.summary || 'Available in a range of sizes, pressure classes and materials. Contact us with your requirement for specifications and pricing.'}</p>
        <div class="hero-actions"><a class="btn btn-primary" href="#enquire">Request a Quote &rarr;</a>
        ${s.whatsapp && html`<a class="btn btn-line" href="https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`Enquiry for: ${p.name}`)}" target="_blank" rel="noopener">WhatsApp us</a>`}</div>
      </div>
    </div>
  </div></section>
  ${p.description ? html`<section class="intro"><div class="wrap prose">
    <p class="eyebrow">Overview</p>
    ${paras(p.description)}
  </div></section>` : ''}
  ${specs.length ? html`<section class="spec-sec"><div class="wrap">
    <p class="eyebrow">Technical data</p>
    <h2>Technical specifications</h2>
    ${specs.filter(g => g.title).length > 1 ? html`<ul class="chips spec-nav">${specs.map((g, i) => g.title && html`<li><a href="#v${i + 1}">${g.title}</a></li>`)}</ul>` : ''}
    ${specs.map((g, i) => html`<div class="variant${g.image ? ' has-img' : ''}" id="v${i + 1}">
      ${g.image && html`<figure class="frame variant-img">${img(g.image, g.title || p.name)}<figcaption>Fig. ${i + 1} — ${g.title || p.name}</figcaption></figure>`}
      <div>${g.title && html`<h3>${g.title}</h3>`}
        <table class="spec-table">${g.rows.map(([k, v]) => html`<tr><th scope="row">${k}</th><td>${v}</td></tr>`)}</table>
      </div>
    </div>`)}
  </div></section>` : ''}
  ${related.length ? html`<section class="paper"><div class="wrap"><h2>Related products</h2><div class="cards">${related.map(productCard)}</div></div></section>` : ''}
  <section class="contact" id="enquire"><div class="wrap">
    <h2>Enquire about ${p.name}</h2>
    <div class="c-grid">${enquiryForm({ product: p.name })}${offices(s)}</div>
  </div></section>`;

const fmtDate = d => new Date(d.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const postCard = p => html`<article class="card reveal">
  ${p.image && img(p.image, p.title)}
  <p class="meta">${fmtDate(p.created_at)}</p>
  <h3><a href="/blog/${p.slug}">${p.title}</a></h3>
  <p>${p.excerpt}</p>
  <span class="more" aria-hidden="true">Read more &rarr;</span>
</article>`;

export const blogPage = ({ posts }) => html`
  ${pageHead('Blog', 'Valve insights.', 'Guides, selection tips and news from the Spiral team.')}
  <section><div class="wrap">${posts.length ? html`<div class="cards">${posts.map(postCard)}</div>` : html`<p class="lead">No posts yet. Check back soon.</p>`}</div></section>`;

export const postPage = ({ p }) => html`
  <section class="page-head"><div class="wrap narrow">
    <p class="crumbs"><a href="/blog">Blog</a> / ${fmtDate(p.created_at)}</p><h1>${p.title}</h1>
    ${p.excerpt && html`<p class="lead">${p.excerpt}</p>`}
  </div></section>
  <section><div class="wrap narrow prose">
    ${p.image && html`<img class="post-img" src="${p.image}" alt="">`}
    ${formatBody(p.body)}
    <p><a class="btn btn-primary" href="/contact">Talk to our team &rarr;</a></p>
  </div></section>`;

const steps = (list, cls = '') => html`<ol class="steps${cls}">${list.map(([t, d]) => html`<li class="reveal"><h3>${t}</h3><p>${d}</p></li>`)}</ol>`;
const cards = list => html`<div class="q-grid">${list.map(([ico, t, d]) => html`<div class="q reveal"><div class="ico" aria-hidden="true">${raw(ico)}</div><h3>${t}</h3><p>${d}</p></div>`)}</div>`;
const standards = () => html`<div class="std" aria-label="Standards"><div class="wrap">
  <span>Built &amp; tested to</span>${['ISO 17292', 'BS 5351', 'ASME B16.34', 'API 598', 'BS 6755', 'ASME B16.5', 'ASME B16.10'].map(x => html`<b>${x}</b>`)}
</div></div>`;

// Logos from the old site, in public/images/clients/.
const CLIENT_LOGOS = [
  ['tata-projects.webp', 'Tata Projects'], ['npcil.webp', 'NPCIL'], ['adani.png', 'Adani'], ['grasim.png', 'Grasim (Aditya Birla)'],
  ['jsw-steel.webp', 'JSW Steel'], ['jsw-cement.webp', 'JSW Cement'], ['am-ns-india.png', 'AM/NS India'], ['upl.webp', 'UPL'],
  ['pidilite.png', 'Pidilite'], ['asian-paints.webp', 'Asian Paints'], ['lupin.webp', 'Lupin'], ['alkem.webp', 'Alkem Laboratories'],
  ['wockhardt.webp', 'Wockhardt'], ['macleods.webp', 'Macleods'], ['dcm-shriram.webp', 'DCM Shriram'], ['wipro-water.webp', 'Wipro Water'],
  ['owens-corning.png', 'Owens Corning'], ['polycab.webp', 'Polycab'], ['kei.webp', 'KEI Wires & Cables'], ['rr-kabel.webp', 'RR Kabel'],
  ['bhushan.webp', 'Bhushan Power & Steel'], ['aarti.webp', 'Aarti Pharmalabs'], ['aarti-drugs.webp', 'Aarti Drugs'], ['hikal.webp', 'Hikal'],
  ['nocil.webp', 'NOCIL'], ['camlin.webp', 'Camlin Fine Sciences'], ['alivus.png', 'Alivus Life Sciences'], ['gnal.webp', 'GNAL'],
  ['gulbrandsen.webp', 'Gulbrandsen'], ['finorchem.webp', 'Finorchem'], ['champion.webp', 'Champion'], ['medleylab.webp', 'Medley'],
  ['prince.webp', 'Prince Pipes'], ['klj.webp', 'KLJ Group'], ['atehuber.png', 'ATE Huber'], ['harentextile.png', 'Haren Textiles'],
];

export const aboutPage = ({ s, manual, automation }) => {
  return html`
  <section class="page-head"><div class="wrap">
    <p class="eyebrow">About Us</p>
    <h1>Engineering flow control you can rely on.</h1>
    <p class="lead">India Valves Automation Pvt Ltd designs, casts, machines and tests Spiral manual and automated valves at our own plant in Rajkot, and supports customers from offices across Maharashtra and Gujarat.</p>
    <div class="facts">
      <div><b>${manual.length + automation.length}</b>Valve types</div>
      <div><b>${parseOffices(s.offices).length}</b>Offices &amp; plant</div>
      <div><b>${CLIENT_LOGOS.length}+</b>Industrial clients</div>
      <div><b>5&#9733;</b>16 Google reviews</div>
    </div>
  </div></section>

  <section><div class="wrap split">
    <div>
      <p class="eyebrow reveal">Who we are</p>
      <h2 class="reveal">Quality is the backbone of our business.</h2>
      <div class="prose reveal">
        <p>Spiral is the valve brand of India Valves Automation Pvt Ltd. We make the valves process plants depend on every day: ball, PTFE lined, jacketed, flush bottom, gate, globe and check valves, together with pneumatic and electric actuated valves for automated lines.</p>
        <p>Every valve starts with premium raw material from proven suppliers. It is cast in-house by the lost-wax investment casting process, machined, assembled and tested under rigid quality control at every stage, so it meets or exceeds the specification our customer asked for.</p>
        <p>We stand for quality, reliability and a long-term commitment to our customers, and we strive for perfection in our products, our processes, our service and our relationships.</p>
      </div>
      <p class="reveal"><a class="btn btn-line" href="/manufacturing-process">See our manufacturing process &rarr;</a></p>
    </div>
    <figure class="frame reveal"><img loading="lazy" src="/images/actuator-ball-valve-spiral-make.webp" alt="Spiral pneumatic actuated ball valves in four sizes" width="750" height="500"><figcaption>Fig. 01 — Spiral actuated ball valves</figcaption></figure>
  </div></section>

  <section class="paper"><div class="wrap">
    <p class="eyebrow reveal">What drives us</p>
    <h2 class="reveal">Vision, mission and values.</h2>
    ${cards([
      ['&#127919;', 'Vision', 'To be the valve partner Indian process industries trust first, for both manual and automated flow control.'],
      ['&#128640;', 'Mission', 'To deliver valves that meet international standards, on time, at a fair price, backed by responsive after-sales support.'],
      ['&#9878;', 'Values', 'Quality without shortcuts, honest commitments, and long-term relationships with customers and suppliers.'],
    ])}
  </div></section>

  <section><div class="wrap">
    <p class="eyebrow reveal">Capabilities</p>
    <h2 class="reveal">From molten metal to a tested valve.</h2>
    <p class="lead reveal">Our Rajkot plant keeps the critical steps under one roof, so we control quality and lead time from the first casting to final dispatch.</p>
    ${cards([
      ['&#128293;', 'Investment casting', 'Lost-wax investment casting for accurate, near-net-shape bodies with fine detail and a smooth finish.'],
      ['&#9881;', 'Machining & finishing', 'Fettling, machining, and heat and surface treatment where the application needs it.'],
      ['&#128295;', 'Assembly & automation', 'Manual valves, plus pneumatic, electric and control valve packages assembled and set up in-house.'],
      ['&#128167;', 'Pressure testing', 'Shell and seat leak testing before every valve leaves the plant.'],
    ])}
    <div class="duo">
      <a class="duo-card reveal" href="/products#manual"><span class="tag">${manual.length} products</span><h3>Manual Valves</h3><p>${manual.slice(0, 6).map(p => p.name).join(', ')} and more.</p><span class="more">Explore &rarr;</span></a>
      <a class="duo-card reveal" href="/products#automation"><span class="tag">${automation.length} products</span><h3>Valve Automation</h3><p>${automation.slice(0, 5).map(p => p.name).join(', ')} and more.</p><span class="more">Explore &rarr;</span></a>
    </div>
  </div></section>

  <section class="specs"><div class="wrap">
    <p class="eyebrow">Quality assurance</p>
    <h2>Checked at every stage.</h2>
    <p class="lead">Inspection is built into production, not added at the end.</p>
    ${steps([
      ['Material inspection', 'Raw material is bought only from approved suppliers and checked against its test certificate on arrival.'],
      ['In-process control', 'Wax patterns, shells and castings are inspected at each stage of the casting process.'],
      ['Dimensional checks', 'Machined parts are measured against drawings and the face-to-face and flange standards.'],
      ['Pressure testing', 'Shell and seat tests to API 598, so every valve is leak-tested before dispatch.'],
      ['Final inspection', 'Operation, marking, painting and documents are checked before packing and dispatch.'],
    ], ' five')}
  </div></section>
  ${standards()}

  ${industries()}

  ${clients()}

  <section><div class="wrap">
    <p class="eyebrow reveal">Where to find us</p>
    <h2 class="reveal">Close to India's industrial belts.</h2>
    <p class="lead reveal">Manufacturing in Rajkot, with sales and service offices in Boisar, Vapi and Ankleshwar.</p>
    ${offices(s)}
  </div></section>
  <section class="paper"><div class="wrap cta"><h2>Have a valve requirement?</h2><a class="btn btn-primary" href="/contact">Get a Quote &rarr;</a></div></section>`;
};

const CASTING = [
  ['Die / mould making', 'From an accurate drawing of the part, we make a metal die whose cavity matches the finished casting, with allowance for shrinkage.'],
  ['Wax pattern making', 'Molten wax is injected into the die to produce an exact wax replica of the valve body or part.'],
  ['Wax pattern tree', 'Patterns are checked with a vernier caliper, then joined to a central runner with sticky wax to form a "pattern tree".'],
  ['Shell building', 'The tree is dipped in refractory ceramic slurry and coated with zircon sand, then dried. The cycle repeats until a thick, strong ceramic shell is built up.'],
  ['Dewaxing', 'The dried shell goes into an autoclave, where the wax melts out at about 175 °C, leaving a hollow cavity in the exact shape of the part.'],
  ['Shell firing', 'The empty shell is fired in a furnace to burn off any wax residue and to increase its strength and permeability.'],
  ['Casting', 'The hot shell is placed on a sand bed and molten metal is poured into it, filling every detail of the cavity.'],
  ['Ceramic removal', 'After cooling, a knock-out machine breaks away the ceramic shell to reveal the metal castings.'],
  ['Finishing', 'Castings are cut from the runner and sent for fettling and finishing, with heat treatment and surface treatment where required.'],
];
const AFTER = [
  ['Machining', 'Bodies, balls, discs and stems are machined to the drawing and the relevant end-connection standard.'],
  ['Assembly', 'Seats, seals, packing and operators (lever, gear or actuator) are fitted and set.'],
  ['Testing', 'Every valve is shell and seat tested, then function-checked before painting and marking.'],
  ['Dispatch', 'Valves are packed with their documents and shipped to plants across India.'],
];

export const processPage = () => html`
  ${pageHead('Manufacturing Process', 'How a Spiral valve is made.', 'Our valve bodies are produced by lost-wax investment casting, the process chosen for accurate, near-net-shape parts with excellent surface finish.')}
  <section><div class="wrap split">
    <div>
      <p class="eyebrow reveal">Investment casting</p>
      <h2 class="reveal">Why lost-wax casting?</h2>
      <div class="prose reveal">
        <p>Lost-wax (investment) casting is one of the oldest metal-forming methods and still one of the most precise. A wax replica of the part is coated in ceramic, the wax is melted out, and metal is poured into the cavity it leaves behind.</p>
        <p>For valves this means bodies and parts with accurate dimensions, thin walls where needed, smooth flow passages and very little machining, in stainless steel, carbon steel and other alloys.</p>
      </div>
    </div>
    <figure class="frame reveal"><img loading="lazy" src="/images/ball-valve-qtbwb0vc2rxs4zqz3forth4hspezg8vu1pguny4glk.webp" alt="Investment cast Spiral ball valve"><figcaption>Fig. 01 — Investment cast ball valve</figcaption></figure>
  </div></section>

  <section class="paper"><div class="wrap">
    <p class="eyebrow reveal">How it works</p>
    <h2 class="reveal">Nine steps from die to casting.</h2>
    ${steps(CASTING)}
  </div></section>

  <section class="specs"><div class="wrap">
    <p class="eyebrow">After casting</p>
    <h2>From casting to finished valve.</h2>
    ${steps(AFTER, ' cont')}
  </div></section>

  <section><div class="wrap">
    <p class="eyebrow reveal">Advantages</p>
    <h2 class="reveal">What investment casting gives you.</h2>
    ${cards([
      ['&#127919;', 'Precision', 'Reproduces even minute details of the pattern, with tight dimensional tolerances.'],
      ['&#129513;', 'Complex shapes', 'Makes internal passages and shapes other casting methods cannot easily produce.'],
      ['&#9881;', 'Near-net shape', 'Less machining and material waste, so quality valves at a competitive price.'],
      ['&#128297;', 'Any alloy', 'Works with stainless steels, carbon steels and special alloys to suit your process media.'],
    ])}
  </div></section>
  <section class="paper"><div class="wrap cta"><h2>Need valves built to your specification?</h2><a class="btn btn-primary" href="/contact">Get a Quote &rarr;</a></div></section>`;

export const contactPage = ({ s, form }) => html`
  ${pageHead('Contact Us', 'Describe your buying requirement.', 'Send us your valve requirement or call your nearest office.')}
  ${contactSection(s, form, false)}`;

export const privacyPage = ({ s }) => html`
  ${pageHead('Legal', 'Privacy Policy', 'How India Valves Automation Pvt Ltd handles the information you share with us on this website.')}
  <section><div class="wrap prose">
    <h2>What we collect</h2>
    <p>When you send an enquiry we collect the details you enter: your name, company, email address, phone number and message. We do not collect any other personal information, and the public website sets no tracking or advertising cookies.</p>
    <h2>How we use it</h2>
    <p>We use your details only to respond to your enquiry, prepare quotations and follow up on your order. We do not sell, rent or share your information with third parties for marketing.</p>
    <h2>Storage and retention</h2>
    <p>Enquiries are stored on our secured server and are accessible only to authorised staff. We keep them for as long as needed to serve you and meet our legal and accounting obligations.</p>
    <h2>Third-party services</h2>
    <p>This website loads fonts from Google Fonts, which may receive your IP address. Links to WhatsApp, LinkedIn, Facebook and Instagram are governed by those services' own privacy policies.</p>
    <h2>Your choices</h2>
    <p>You can ask us to correct or delete the information you have sent us at any time. Contact us${s.email ? html` at <a href="mailto:${s.email}">${s.email}</a>` : ''}${s.phone ? html` or call <a href="${tel(s.phone)}">${s.phone}</a>` : ''}.</p>
  </div></section>`;

export const notFound = () => html`${pageHead('404', 'Page not found.', 'The page you are looking for does not exist or has moved.')}
  <section><div class="wrap"><a class="btn btn-primary" href="/">Back to home</a> <a class="btn btn-line" href="/products">Browse products</a></div></section>`;

/* ---------- admin ---------- */

export function adminLayout({ title, body, path, msg, user }) {
  const nav = [['/admin', 'Dashboard'], ['/admin/enquiries', 'Enquiries'], ['/admin/products', 'Products'], ['/admin/posts', 'Blog'], ['/admin/settings', 'Settings'], ['/admin/password', 'Password']];
  return html`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${title} | Spiral Admin</title><link rel="stylesheet" href="/style.css?v=${ASSET_V}"></head>
<body class="admin">
${user ? html`<aside class="side">
  <a href="/" class="brand" target="_blank">Spiral Valve &#8599;</a>
  <nav>${nav.map(([h, l]) => html`<a href="${h}"${(h === '/admin' ? path === h : path.startsWith(h)) ? html` aria-current="page"` : ''}>${l}</a>`)}</nav>
  <form method="post" action="/admin/logout"><button class="link">Log out</button></form>
</aside>` : ''}
<main class="adm${user ? '' : ' center'}">
  ${msg && html`<p class="flash" role="status">${msg}</p>`}
  ${body}
</main>
<script src="/site.js?v=${ASSET_V}" defer></script></body></html>`;
}

export const loginPage = ({ error }) => html`<form method="post" class="box login">
  <img src="/images/spiral-logo-1.png" alt="Spiral Valve" width="140">
  <h1>Admin login</h1>
  ${error && html`<p class="form-err" role="alert">${error}</p>`}
  <label>Email<input name="email" type="email" required autocomplete="username" autofocus></label>
  <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
  <button class="btn btn-primary">Log in</button>
</form>`;

const STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'];
const badge = st => html`<span class="badge b-${st}">${st}</span>`;

export const dashboard = ({ counts, recent }) => html`<h1>Dashboard</h1>
  <div class="stats">
    <a href="/admin/enquiries?status=new" class="stat"><b>${counts.newEnq}</b>New enquiries</a>
    <a href="/admin/enquiries" class="stat"><b>${counts.enq}</b>Total enquiries</a>
    <a href="/admin/products" class="stat"><b>${counts.products}</b>Products</a>
    <a href="/admin/posts" class="stat"><b>${counts.posts}</b>Blog posts</a>
  </div>
  <h2>Latest enquiries</h2>${enquiryTable(recent)}`;

const enquiryTable = rows => rows.length ? html`<div class="tbl"><table><thead><tr><th>Date</th><th>Name</th><th>Contact</th><th>Message</th><th>Status</th><th></th></tr></thead><tbody>
  ${rows.map(e => html`<tr>
    <td class="nowrap">${fmtDate(e.created_at)}</td>
    <td><b>${e.name}</b>${e.company && html`<br><small>${e.company}</small>`}</td>
    <td class="nowrap"><a href="${tel(e.phone)}">${e.phone}</a>${e.email && html`<br><a href="mailto:${e.email}">${e.email}</a>`}</td>
    <td class="msg">${e.message}</td>
    <td><form method="post" action="/admin/enquiries/${e.id}/status" class="inline">
      <select name="status" aria-label="Status" data-autosubmit>${STATUSES.map(st => html`<option${st === e.status ? html` selected` : ''}>${st}</option>`)}</select>
      <noscript><button>Save</button></noscript></form></td>
    <td><form method="post" action="/admin/enquiries/${e.id}/delete" data-confirm="Delete this enquiry?"><button class="link danger">Delete</button></form></td>
  </tr>`)}</tbody></table></div>` : html`<p class="muted">No enquiries yet.</p>`;

export const enquiriesPage = ({ rows, status }) => html`<div class="bar"><h1>Enquiries</h1><a class="btn btn-line" href="/admin/enquiries.csv">Export CSV</a></div>
  <p class="filters"><a href="/admin/enquiries"${!status ? html` aria-current="page"` : ''}>All</a>${STATUSES.map(st => html` <a href="?status=${st}"${st === status ? html` aria-current="page"` : ''}>${badge(st)}</a>`)}</p>
  ${enquiryTable(rows)}`;

export const productsAdmin = ({ rows }) => html`<div class="bar"><h1>Products</h1><a class="btn btn-primary" href="/admin/products/new">+ New product</a></div>
  <div class="tbl"><table><thead><tr><th></th><th>Name</th><th>Category</th><th>Featured</th><th>Order</th><th></th></tr></thead><tbody>
  ${rows.map(p => html`<tr>
    <td>${p.image ? html`<img class="thumb" src="${p.image}" alt="">` : ''}</td>
    <td><a href="/admin/products/${p.id}"><b>${p.name}</b></a><br><small>/products/${p.slug}</small></td>
    <td>${p.category}</td><td>${p.featured ? 'Yes' : ''}</td><td>${p.sort}</td>
    <td class="nowrap"><a href="/products/${p.slug}" target="_blank">View</a>
      <form method="post" action="/admin/products/${p.id}/delete" data-confirm="Delete ${p.name}?" class="inline"><button class="link danger">Delete</button></form></td>
  </tr>`)}</tbody></table></div>`;

const imageField = cur => html`<label>Image<input type="file" name="image" accept="image/png,image/jpeg,image/webp,image/gif"></label>
  ${cur && html`<div class="cur"><img class="thumb" src="${cur}" alt=""><label class="check"><input type="checkbox" name="remove_image" value="1"> Remove image</label></div>`}`;

export const productForm = ({ p = {}, error }) => html`<div class="bar"><h1>${p.id ? `Edit: ${p.name}` : 'New product'}</h1><a href="/admin/products">&larr; Back</a></div>
  <form method="post" enctype="multipart/form-data" class="box form">
    ${error && html`<p class="form-err" role="alert">${error}</p>`}
    <div class="row">
      <label>Name *<input name="name" required maxlength="120" value="${p.name || ''}"></label>
      <label>URL slug<input name="slug" maxlength="120" value="${p.slug || ''}" placeholder="auto from name"></label>
    </div>
    <div class="row">
      <label>Category<select name="category">${[['manual', 'Manual Valve'], ['automation', 'Valve Automation']].map(([v, l]) => html`<option value="${v}"${p.category === v ? html` selected` : ''}>${l}</option>`)}</select></label>
      <label>Display order<input name="sort" type="number" value="${p.sort ?? 0}"></label>
    </div>
    <label>Short summary <small>(shown on cards)</small><textarea name="summary" rows="2" maxlength="300">${p.summary || ''}</textarea></label>
    <label>Description <small>(blank line = new paragraph)</small><textarea name="description" rows="6">${p.description || ''}</textarea></label>
    <label>Specifications <small>(one per line, "Label: value". Start a variant table with "## Variant name" or "## Variant name | /images/products/photo.png")</small><textarea name="specs" rows="14" placeholder="## Gate Valve 150 / 300 #&#10;Body: ASTM A216 WCB&#10;Class: 150 #">${p.specs || ''}</textarea></label>
    ${imageField(p.image)}
    <label class="check"><input type="checkbox" name="featured" value="1"${p.featured ? html` checked` : ''}> Feature on home page</label>
    <button class="btn btn-primary">Save product</button>
  </form>`;

export const postsAdmin = ({ rows }) => html`<div class="bar"><h1>Blog posts</h1><a class="btn btn-primary" href="/admin/posts/new">+ New post</a></div>
  ${rows.length ? html`<div class="tbl"><table><thead><tr><th>Title</th><th>Status</th><th>Date</th><th></th></tr></thead><tbody>
  ${rows.map(p => html`<tr>
    <td><a href="/admin/posts/${p.id}"><b>${p.title}</b></a></td>
    <td>${p.published ? html`<span class="badge b-won">published</span>` : html`<span class="badge">draft</span>`}</td>
    <td class="nowrap">${fmtDate(p.created_at)}</td>
    <td class="nowrap">${p.published ? html`<a href="/blog/${p.slug}" target="_blank">View</a>` : ''}
      <form method="post" action="/admin/posts/${p.id}/delete" data-confirm="Delete this post?" class="inline"><button class="link danger">Delete</button></form></td>
  </tr>`)}</tbody></table></div>` : html`<p class="muted">No posts yet.</p>`}`;

export const postForm = ({ p = {}, error }) => html`<div class="bar"><h1>${p.id ? 'Edit post' : 'New post'}</h1><a href="/admin/posts">&larr; Back</a></div>
  <form method="post" enctype="multipart/form-data" class="box form">
    ${error && html`<p class="form-err" role="alert">${error}</p>`}
    <div class="row">
      <label>Title *<input name="title" required maxlength="200" value="${p.title || ''}"></label>
      <label>URL slug<input name="slug" maxlength="200" value="${p.slug || ''}" placeholder="auto from title"></label>
    </div>
    <label>Excerpt <small>(shown on cards and in search results)</small><textarea name="excerpt" rows="2" maxlength="300">${p.excerpt || ''}</textarea></label>
    <label>Body <small>(blank line = new paragraph · "## " = heading · "- " = bullet · **bold** · [link text](/products/ball-valve))</small><textarea name="body" rows="16">${p.body || ''}</textarea></label>
    ${imageField(p.image)}
    <label class="check"><input type="checkbox" name="published" value="1"${p.published ? html` checked` : ''}> Published</label>
    <button class="btn btn-primary">Save post</button>
  </form>`;

export const SETTING_FIELDS = [
  ['hero_title', 'Home headline'], ['hero_text', 'Home sub-headline', 3],
  ['phone', 'Main phone'], ['whatsapp', 'WhatsApp number (digits with country code, e.g. 917798321414)'], ['email', 'Public email'],
  ['offices', 'Offices (one per line: Name | Address | Phone)', 6],
  ['linkedin', 'LinkedIn URL'], ['facebook', 'Facebook URL'], ['instagram', 'Instagram URL'],
  ['google_site_verification', 'Google Search Console verification code (the content="…" value only)'],
];

export const settingsPage = ({ s }) => html`<h1>Site settings</h1>
  <form method="post" class="box form">
    ${SETTING_FIELDS.map(([k, label, rows]) => html`<label>${label}${rows
      ? html`<textarea name="${k}" rows="${rows}">${s[k] || ''}</textarea>`
      : html`<input name="${k}" value="${s[k] || ''}">`}</label>`)}
    <button class="btn btn-primary">Save settings</button>
  </form>`;

export const passwordPage = ({ error, email }) => html`<h1>Change password</h1>
  <form method="post" class="box form narrow-form">
    ${error && html`<p class="form-err" role="alert">${error}</p>`}
    <p class="muted">Logged in as ${email}</p>
    <label>Current password<input name="current" type="password" required autocomplete="current-password"></label>
    <label>New password <small>(min 10 characters)</small><input name="next" type="password" required minlength="10" autocomplete="new-password"></label>
    <button class="btn btn-primary">Update password</button>
  </form>`;
