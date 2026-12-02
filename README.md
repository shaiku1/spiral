# Spiral Valve website

Node.js + SQLite site with an admin panel for products, blog posts, quote enquiries and site settings.

## Run locally

Requires Node.js 22.13+ (24 LTS recommended).

```
npm install
ADMIN_PASSWORD=choose-a-strong-one npm start     # PowerShell: $env:ADMIN_PASSWORD="..."; npm start
```

Open http://localhost:3000. The admin panel is at http://localhost:3000/admin.

On first start the database (`data/site.db`) is created and seeded with all products and contact details.
The admin account is `ADMIN_EMAIL` (default `admin@spiralvalve.com`) with `ADMIN_PASSWORD`. If no
password is set, a random one is printed to the console once. Change it at `/admin/password`.

## Test

```
npm test
```

## Deploy (VPS or Node host)

- Set `NODE_ENV=production` (enables secure cookies and caching) and `PORT` if needed.
- Set `SITE_URL=https://spiralvalve.com` so canonical links, sitemap and social previews use the real domain.
- Optional enquiry emails: `SMTP_URL` (e.g. `smtps://user:app-password@smtp.gmail.com:465`), `NOTIFY_EMAIL` (who receives them), `MAIL_FROM` (sender, defaults to `NOTIFY_EMAIL`). Enquiries are always saved in the admin panel even if email fails.
- Serve over HTTPS behind nginx/Caddy or the host's proxy. Admin login cookies are HTTPS-only in production.
- Keep `data/` (database) and `public/uploads/` (uploaded images) on persistent disk and back them up.
  On hosts with ephemeral disks (e.g. Render free tier), attach a persistent volume for these two folders.
- Run with a process manager such as `pm2 start server.js --name spiral` or a systemd unit.

## SEO launch checklist

1. Deploy on the same domain (spiralvalve.com). Old WordPress URLs such as `/ball-valve/`, `/contact-us/`, `/about-spiral/` redirect (301) to the new pages automatically, so existing Google rankings carry over.
2. In [Google Search Console](https://search.google.com/search-console) add the site, paste the verification code into Admin > Settings, then submit `https://spiralvalve.com/sitemap.xml`.
3. Fill in a summary, description, specs and photo for every product in Admin > Products. Products without them have thin pages that rank poorly.
4. Publish blog posts that answer what buyers search for (e.g. "ball valve vs butterfly valve", "PTFE lined valve for acid service").
5. Create or claim the Google Business Profile for each office and plant, using the same name, address and phone as Admin > Settings.

## Admin

| Section | What it does |
|---|---|
| Enquiries | Every quote form submission. Set status (new / contacted / quoted / won / lost), delete, export CSV. |
| Products | Add/edit/delete products, photo, specs ("Label: value" per line), featured on home page. |
| Blog | Write posts. Blank line = paragraph, `## ` = heading, `- ` = bullet. Drafts stay hidden. |
| Settings | Home headline, phone, WhatsApp, email, offices, client list, social links. |
