# Kcreatevo website

**Think Creative. Grow Digital.** This is the marketing website for Kcreatevo Digital Marketing Agency.

It's a fast static site (HTML, CSS and vanilla JS, no framework). It works on laptop, tablet and mobile and is hosted on GitHub Pages.
Enquiries from the form are saved to a private Google Sheet through Google Apps Script, and an email alert goes to the Kcreatevo inbox.

## Pages
| Page | File |
|---|---|
| Home | `index.html` |
| Services | `services.html` |
| Portfolio / Case studies | `portfolio.html` |
| Packages | `packages.html` |
| About | `about.html` |
| Blog | `blog.html` |
| Contact | `contact.html` |
| FAQ | `faq.html` |
| Privacy Policy | `privacy.html` |

## Project structure
```
src/pages/           ← edit page content here
tools/build.js       ← builds the root *.html pages (shared header, footer, icons, form)
tools/site.config.js ← phone, email, WhatsApp, social links, hours, site URL
assets/css/styles.css
assets/js/config.js  ← paste the Apps Script Web App URL here
assets/js/main.js    ← menu, animations, form validation and submission
assets/img/favicon.svg
google-apps-script/  ← Code.gs and SETUP.md for the Google Sheets integration
```

## Editing
1. Change content in `src/pages/*.html` or details in `tools/site.config.js`.
2. Preview locally (needs Node.js 16 or later):
   ```
   node tools/build.js
   node tools/serve.js
   ```
   Then open http://localhost:5173
3. Commit and push. The GitHub Actions workflow (`.github/workflows/pages.yml`) rebuilds the pages and deploys them to GitHub Pages.

> The root `*.html` files are generated and git-ignored. Edit `src/pages/` instead.

Live site: https://kcreatevo8686-ops.github.io/kcreatevo-website/

## Google Sheets enquiry form
See [`google-apps-script/SETUP.md`](google-apps-script/SETUP.md).

## Brand
Navy `#0D0A26` · Violet `#7C3AED` · Magenta `#E8457C` · Coral `#FF8A3D` · Mist `#FAF8FF` · Poppins (headings) · Inter (body).

## Before launch (from the brief)
- [ ] Confirm public social URLs, working hours and service area in `tools/site.config.js`
- [ ] Replace the demo portfolio projects with approved client work
- [ ] Add a real founder photo on the About page
- [ ] Confirm package scope and pricing
- [ ] Verify Google Search Console and submit `sitemap.xml` (set `siteUrl` first)
