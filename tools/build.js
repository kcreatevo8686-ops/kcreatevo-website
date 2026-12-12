#!/usr/bin/env node
/*
  Kcreatevo static site builder (no dependencies).
  - Reads src/pages/*.html. Each page starts with a meta comment:
      <!--meta {"title":"...","description":"...","nav":"home","out":"index.html"} -->
  - Wraps it with the shared <head>, header, footer and scripts.
  - Replaces tokens:  {{icon:name}}  {{badge}}  {{wordmark}}  {{phone}}  {{tel}}  {{email}}
                      {{wa}} (WhatsApp URL)  {{founder}}  {{year}}  {{decor:name}}
  - Writes the finished pages to the project root (served by GitHub Pages),
    plus sitemap.xml and robots.txt.
  Usage: node tools/build.js
*/
const fs = require("fs");
const path = require("path");
const cfg = require("./site.config.js");

const ROOT = path.resolve(__dirname, "..");
const PAGES = path.join(ROOT, "src", "pages");
// Cache-busting: ?v=<content hash> so browsers fetch new CSS/JS after each deploy
const ver = (rel) => require("crypto").createHash("md5").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex").slice(0, 8);
const V = { css: ver("assets/css/styles.css"), main: ver("assets/js/main.js"), config: ver("assets/js/config.js") };
const waUrl = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(cfg.whatsappMessage)}`;

/* ---------- Icons (24×24, stroke) ---------- */
const S = (inner, extra = "") =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${inner}</svg>`;
const F = (inner) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${inner}</svg>`;

const ICONS = {
  arrow: S('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
  phone: S('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>'),
  mail: S('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'),
  check: S('<path d="M20 6 9 17l-5-5"/>'),
  clock: S('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  pin: S('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'),
  info: S('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
  shield: S('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'),
  calendar: S('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  chart: S('<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'),
  file: S('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 13H8M16 17H8M16 13h-2"/>'),
  refresh: S('<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>'),
  pause: S('<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'),
  play: S('<path d="m6 3 14 9-14 9V3z"/>'),
  heart: S('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'),
  heartFill: F('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'),
  comment: S('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>'),
  send: S('<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'),
  users: S('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
  sparkles: S('<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>'),
  target: S('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'),
  lightbulb: S('<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/>'),
  handshake: S('<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>'),
  timer: S('<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>'),
  book: S('<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'),
  layers: S('<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>'),
  // Services
  social: S('<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M12 18h.01"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.7-2.5 3-2.5 3s-2.5-1.3-2.5-3Z"/>'),
  ads: S('<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>'),
  design: S('<path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.59 7.59"/><circle cx="11" cy="11" r="2"/>'),
  brand: S('<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>'),
  web: S('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><path d="m9 8-2 2 2 2M15 8l2 2-2 2"/>'),
  seo: S('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m8 12 2-2 2 2 2-3"/>'),
  video: S('<path d="m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.89a.5.5 0 0 0-.76-.43L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'),
  message: S('<path d="M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2z"/><path d="m22 6-10 7L2 6"/><circle cx="19" cy="5" r="3" fill="currentColor"/>'),
  // Process
  compass: S('<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>'),
  clipboard: S('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>'),
  wand: S('<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M15 9h.01M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/>'),
  grow: S('<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>'),
  // Audiences
  store: S('<path d="M3 9 4.5 4h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/><path d="M3 9h18"/>'),
  clinic: S('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>'),
  rocket: S('<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>'),
  // Brands (white glyphs for 3D icons + footer)
  instagram: S('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/>', ' stroke-width="2.2"'),
  facebook: F('<path d="M14.5 3H12a4 4 0 0 0-4 4v3H5.5v4H8v8h4v-8h3l.8-4H12V7.6c0-.4.3-.6.6-.6h1.9z"/>'),
  youtube: F('<path d="M8 5.5v13l11-6.5z"/>'),
  linkedin: F('<path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002M7 8.48H3V21h4zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91z"/>'),
  whatsapp: F('<path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.43 9.88-9.88 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.49-8.41"/>'),
  like: F('<path d="M7 10v12H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm2 0 3.6-7.2A2.5 2.5 0 0 1 17 4.6L16 10h4.3a2 2 0 0 1 2 2.4l-1.6 8A2 2 0 0 1 18.7 22H9z"/>'),
};

const icon = (n) => {
  if (!ICONS[n]) throw new Error(`Unknown icon: ${n}`);
  return ICONS[n];
};

/* ---------- Brand marks ---------- */
const wordmark = (extraClass = "") =>
  `<span class="wordmark ${extraClass}" aria-hidden="true">kcreatev<span class="wm-o"></span></span>`;

const badge = (size = 40, id = "b") => `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <defs><linearGradient id="${id}g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7C3AED"/><stop offset=".6" stop-color="#E8457C"/><stop offset="1" stop-color="#FF8A3D"/></linearGradient></defs>
  <circle cx="30" cy="34" r="24" fill="url(#${id}g)"/><circle cx="30" cy="34" r="16.5" fill="#fff"/>
  <text x="30" y="42.5" text-anchor="middle" font-family="Poppins, Arial, sans-serif" font-weight="700" font-size="24" fill="#0D0A26">k</text>
  <circle cx="51" cy="13" r="8" fill="#FF8A3D" stroke="#fff" stroke-width="2.5"/></svg>`;

/* ---------- Decorative scenes (aria-hidden) ---------- */
const i3d = (kind, style, glyph, cls = "") =>
  `<span class="icon3d icon3d--${kind} ${cls}" style="${style}">${glyph}</span>`;
const sphere = (color, style, cls = "") => `<span class="sphere sphere--${color} ${cls}" style="${style}"></span>`;
const ai = (style, cls = "") => `<span class="icon3d icon3d--ai ${cls}" style="${style}"><b>AI</b></span>`;
const orbit = (size, style) => `<i style="width:${size}px;height:${size}px;${style}"></i>`;

const DECOR = {
  hero: `
    <div class="orbits" aria-hidden="true">
      ${orbit(900, "right:-260px;top:-140px")}${orbit(640, "right:-130px;top:-10px")}${orbit(420, "left:-210px;bottom:-260px")}
      <span class="glow glow--violet" style="width:520px;height:520px;right:-80px;top:40px"></span>
      <span class="glow glow--magenta" style="width:360px;height:360px;left:-120px;bottom:-200px;opacity:.35"></span>
    </div>`,
  heroArt: `
    <div class="hero-art" aria-hidden="true">
      <span class="orbit-ring" style="width:540px;height:540px"></span>
      <span class="orbit-ring" style="width:380px;height:380px;border-color:rgba(232,69,124,.3)"></span>
      <div class="phone">
        <div class="phone-screen">
          <div class="phone-top">${badge(34, "ph")}<div><b>kcreatevo</b><small>Sponsored</small></div></div>
          <div class="phone-ad"><strong>Grow your<br>brand online.</strong></div>
          <div class="phone-actions">${icon("heartFill")}${icon("comment")}${icon("send")}</div>
          <p class="phone-copy">Social media, ads, design &amp; websites, built to bring you customers.</p>
          <div class="phone-btn">Get a Free Consultation</div>
        </div>
      </div>
      ${i3d("fb", "left:4%;top:24%;--r:-8deg", icon("facebook"), "d1")}
      ${i3d("like", "left:1%;top:44%;--s:58px;--r:-6deg", icon("like"), "d3 dur4")}
      ${i3d("wa", "left:10%;top:66%;--r:8deg", icon("whatsapp"), "d2 dur6")}
      ${i3d("ig", "right:2%;top:16%;--s:86px;--r:6deg", icon("instagram"), "d4")}
      ${i3d("in", "right:-2%;top:44%;--s:62px;--r:-4deg", icon("linkedin"), "d2")}
      ${i3d("yt", "right:8%;top:66%;--r:-8deg", icon("youtube"), "d1 dur6")}
      ${i3d("heart", "right:30%;bottom:4%;--s:60px;--r:-10deg", icon("heartFill"), "d3")}
      ${ai("right:-1%;bottom:4%;--s:84px", "d2 dur6")}
      ${sphere("violet", "right:14%;top:0;--s:62px")}
      ${sphere("coral", "left:22%;bottom:2%;--s:44px", "d3")}
      ${sphere("magenta", "left:28%;top:4%;--s:24px", "d1")}
    </div>`,
  page: `
    <div class="orbits" aria-hidden="true">
      ${orbit(760, "right:-240px;top:-260px")}${orbit(520, "right:-120px;top:-120px")}${orbit(380, "left:-200px;bottom:-260px")}
      <span class="glow glow--violet" style="width:460px;height:460px;right:-60px;top:-60px"></span>
      <span class="glow glow--magenta" style="width:300px;height:300px;left:-120px;bottom:-200px;opacity:.3"></span>
    </div>`,
  pageArtSocial: `
    <div class="page-hero-art" aria-hidden="true">
      ${i3d("ig", "left:12%;top:8%;--s:90px;--r:-8deg", icon("instagram"))}
      ${ai("right:14%;top:18%;--s:84px", "d2")}
      ${i3d("fb", "left:4%;bottom:10%;--s:64px;--r:8deg", icon("facebook"), "d3")}
      ${i3d("heart", "left:44%;top:44%;--s:64px;--r:-6deg", icon("heartFill"), "d1")}
      ${i3d("yt", "right:6%;bottom:6%;--s:68px;--r:-6deg", icon("youtube"), "d4")}
      ${sphere("coral", "left:46%;top:2%;--s:36px", "d2")}
      ${sphere("violet", "left:34%;bottom:0;--s:46px", "d4")}
    </div>`,
  pageArtChat: `
    <div class="page-hero-art" aria-hidden="true">
      ${i3d("chat", "left:14%;top:10%;--s:96px;--r:-6deg", icon("sparkles"))}
      ${i3d("wa", "right:12%;top:20%;--s:78px;--r:8deg", icon("whatsapp"), "d2")}
      ${i3d("like", "left:40%;bottom:6%;--s:66px;--r:-4deg", icon("like"), "d3")}
      ${sphere("coral", "right:34%;top:0;--s:40px", "d1")}
      ${sphere("magenta", "left:4%;bottom:14%;--s:30px", "d4")}
      ${ai("right:4%;bottom:4%;--s:74px", "d1")}
    </div>`,
  footer: `
    <div class="orbits" aria-hidden="true">
      ${orbit(700, "right:-300px;bottom:-420px")}${orbit(480, "left:-260px;top:-240px")}
      <span class="glow glow--violet" style="width:380px;height:380px;right:-100px;bottom:-200px;opacity:.35"></span>
    </div>`,
  cta: `
    <div class="orbits" aria-hidden="true">
      ${orbit(600, "right:-200px;top:-260px")}${orbit(380, "right:-90px;top:-130px")}
      <span class="glow glow--violet" style="width:380px;height:380px;right:-60px;top:-120px"></span>
      <span class="glow glow--magenta" style="width:260px;height:260px;left:-60px;bottom:-160px;opacity:.35"></span>
    </div>`,
  ctaArt: `
    <div class="hide-sm" style="position:relative;height:240px" aria-hidden="true">
      ${i3d("wa", "left:20%;top:10%;--s:92px;--r:-8deg", icon("whatsapp"))}
      ${i3d("ig", "right:16%;top:0;--s:72px;--r:8deg", icon("instagram"), "d2")}
      ${ai("right:24%;bottom:6%;--s:78px", "d3")}
      ${sphere("coral", "left:12%;bottom:12%;--s:40px", "d1")}
    </div>`,
};

/* ---------- Enquiry form (brief §5) ---------- */
const SERVICES = [
  ["social-media", "Social media marketing"],
  ["paid-ads", "Paid ads"],
  ["creative-design", "Creative design"],
  ["branding", "Branding"],
  ["website-design", "Website design"],
  ["seo", "SEO & Google Business Profile"],
  ["video", "Video & reels"],
  ["whatsapp-email", "WhatsApp & email marketing"],
  ["not-sure", "Not sure yet"],
];
const enquiryForm = (id, heading = "Book a free consultation", hTag = "h2") => `
<div class="form-card" id="enquiry">
  <div class="form-body">
    <${hTag}>${heading}</${hTag}>
    <p class="form-intro">Share a few details and we'll get back to you with ideas and next steps. Fields marked <span aria-hidden="true" style="color:var(--magenta)">*</span><span class="sr-only">with an asterisk</span> are required.</p>
    <form class="enquiry-form" id="${id}" novalidate>
      <div class="form-grid">
        <div class="field">
          <label for="${id}-name">Your name <span class="req" aria-hidden="true">*</span></label>
          <input id="${id}-name" name="name" type="text" autocomplete="name" maxlength="80" required aria-describedby="${id}-name-err">
          <span class="field-error" id="${id}-name-err">Please enter your name.</span>
        </div>
        <div class="field">
          <label for="${id}-business">Business name <span class="req" aria-hidden="true">*</span></label>
          <input id="${id}-business" name="business" type="text" autocomplete="organization" maxlength="120" required aria-describedby="${id}-business-err">
          <span class="field-error" id="${id}-business-err">Please enter your business name.</span>
        </div>
        <div class="field">
          <label for="${id}-phone">Phone number <span class="req" aria-hidden="true">*</span></label>
          <input id="${id}-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="22" placeholder="+91 98765 43210" required aria-describedby="${id}-phone-hint ${id}-phone-err">
          <span class="field-hint" id="${id}-phone-hint">Include country code if outside India.</span>
          <span class="field-error" id="${id}-phone-err">Please enter a valid phone number, e.g. +91 98765 43210.</span>
        </div>
        <div class="field">
          <label for="${id}-email">Email address <span class="opt">(optional)</span></label>
          <input id="${id}-email" name="email" type="email" autocomplete="email" maxlength="120" aria-describedby="${id}-email-err">
          <span class="field-error" id="${id}-email-err">Please enter a valid email address, or leave it blank.</span>
        </div>
        <div class="field field--full">
          <label for="${id}-service">Service needed <span class="req" aria-hidden="true">*</span></label>
          <select id="${id}-service" name="service" required aria-describedby="${id}-service-err">
            <option value="">Choose a service</option>
            ${SERVICES.map(([v, l]) => `<option value="${l.replace(/&/g, "&amp;")}" data-slug="${v}">${l.replace(/&/g, "&amp;")}</option>`).join("\n            ")}
          </select>
          <span class="field-error" id="${id}-service-err">Please choose a service (or “Not sure yet”).</span>
        </div>
        <div class="field field--full">
          <label for="${id}-message">Message <span class="opt">(optional)</span></label>
          <textarea id="${id}-message" name="message" maxlength="1000" rows="4" placeholder="Tell us about your business and what you'd like to achieve." aria-describedby="${id}-message-count"></textarea>
          <span class="char-count" id="${id}-message-count" aria-live="polite">0 / 1000</span>
        </div>
        <div class="hp-field" aria-hidden="true">
          <label for="${id}-website">Leave this field empty</label>
          <input id="${id}-website" name="website" type="text" tabindex="-1" autocomplete="off">
        </div>
      </div>
      <p class="privacy-note">${icon("shield").replace("<svg", '<svg style="width:16px;height:16px;display:inline;vertical-align:-3px;color:var(--violet)"')} We'll use the details you provide to respond to your enquiry. See our <a href="privacy.html">Privacy Policy</a>.</p>
      <div class="form-actions">
        <button class="btn btn--primary" type="submit"><span class="btn-label">Send My Enquiry</span><span class="btn-arrow">${icon("arrow")}</span><span class="spinner" aria-hidden="true"></span></button>
        <a class="btn btn--outline" href="${waUrl}" target="_blank" rel="noopener" data-track="whatsapp">${icon("whatsapp").replace("<svg", '<svg style="color:#1FAF55"')} WhatsApp instead</a>
      </div>
      <div class="form-status" role="alert" aria-live="assertive"></div>
    </form>
  </div>
  <div class="form-success" tabindex="-1" aria-live="polite">
    <div class="success-badge">${icon("check")}</div>
    <h3>Thank you!</h3>
    <p>Thanks for contacting Kcreatevo. We've received your enquiry and will be in touch.</p>
    <p class="ref"></p>
    <a class="btn btn--whatsapp btn--sm" href="${waUrl}" target="_blank" rel="noopener" data-track="whatsapp">${icon("whatsapp")} Chat with us on WhatsApp</a>
  </div>
</div>`;

/* ---------- Shared chrome ---------- */
const NAV = [
  ["home", "index.html", "Home"],
  ["services", "services.html", "Services"],
  ["portfolio", "portfolio.html", "Portfolio"],
  ["packages", "packages.html", "Packages"],
  ["about", "about.html", "About"],
  ["blog", "blog.html", "Blog"],
  ["contact", "contact.html", "Contact"],
];

const header = (active) => `
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header" id="top">
  <div class="container header-inner">
    <a class="logo" href="index.html" aria-label="Kcreatevo home">${wordmark()}</a>
    <nav class="nav" id="site-nav" aria-label="Main">
      ${NAV.map(([k, href, label]) => `<a href="${href}"${k === active ? ' aria-current="page"' : ""}>${label}</a>`).join("\n      ")}
      <div class="nav-mobile-cta" style="display:none">
        <a class="btn btn--primary" href="contact.html#enquiry">Book a Free Consultation</a>
        <a class="btn btn--whatsapp" href="${waUrl}" target="_blank" rel="noopener" data-track="whatsapp">${icon("whatsapp")} WhatsApp Us</a>
        <a class="btn btn--ghost" href="tel:${cfg.phoneTel}">${icon("phone")} Call ${cfg.phoneDisplay}</a>
      </div>
    </nav>
    <div class="header-cta">
      <a class="header-phone" href="tel:${cfg.phoneTel}">${icon("phone")}<span>${cfg.phoneDisplay}</span></a>
      <a class="btn btn--primary btn--sm" href="contact.html#enquiry">Book a Free Consultation</a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu"><span></span></button>
    </div>
  </div>
</header>`;

const socialLinks = () => {
  const s = cfg.social;
  const items = [
    [waUrl, "WhatsApp", "whatsapp"],
    s.instagram && [s.instagram, "Instagram", "instagram"],
    s.facebook && [s.facebook, "Facebook", "facebook"],
    s.linkedin && [s.linkedin, "LinkedIn", "linkedin"],
  ].filter(Boolean);
  return `<div class="socials">${items
    .map(([u, l, i]) => `<a href="${u}" target="_blank" rel="noopener" aria-label="Kcreatevo on ${l}"${i === "whatsapp" ? ' data-track="whatsapp"' : ""}>${icon(i)}</a>`)
    .join("")}</div>`;
};

const footer = () => `
<footer class="site-footer">
  ${DECOR.footer}
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="logo" href="index.html" aria-label="Kcreatevo home">${wordmark()}</a>
        <p>We create brands people remember and help businesses attract more enquiries.</p>
        <p class="footer-tagline">${cfg.tagline}</p>
        <div class="grad-line" style="margin:0 0 22px"></div>
        ${socialLinks()}
      </div>
      <div class="footer-col">
        <h3>Explore</h3>
        <ul>
          <li><a href="services.html">Services</a></li>
          <li><a href="portfolio.html">Portfolio</a></li>
          <li><a href="packages.html">Packages</a></li>
          <li><a href="about.html">About</a></li>
          <li><a href="blog.html">Blog</a></li>
          <li><a href="faq.html">FAQ</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3>Services</h3>
        <ul>
          <li><a href="services.html#social-media">Social media marketing</a></li>
          <li><a href="services.html#paid-ads">Paid ads</a></li>
          <li><a href="services.html#branding">Branding</a></li>
          <li><a href="services.html#website-design">Website design</a></li>
          <li><a href="services.html#seo">SEO &amp; Google Business Profile</a></li>
          <li><a href="services.html#video">Video &amp; reels</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3>Get in touch</h3>
        <ul class="footer-contact">
          <li>${icon("phone")}<a href="tel:${cfg.phoneTel}">${cfg.phoneDisplay}</a></li>
          <li>${icon("mail")}<a href="mailto:${cfg.email}">${cfg.email}</a></li>
          <li>${icon("whatsapp")}<a href="${waUrl}" target="_blank" rel="noopener" data-track="whatsapp">Chat on WhatsApp</a></li>
          ${cfg.hours ? `<li>${icon("clock")}<span>${cfg.hours}</span></li>` : ""}
          ${cfg.serviceArea ? `<li>${icon("pin")}<span>${cfg.serviceArea}</span></li>` : ""}
        </ul>
        <a class="btn btn--primary btn--sm" style="margin-top:22px" href="contact.html#enquiry">Book a Free Consultation</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>&copy; {{year}} Kcreatevo. All rights reserved.</span>
      <span><a href="privacy.html">Privacy Policy</a> &nbsp;·&nbsp; <a href="faq.html">FAQ</a> &nbsp;·&nbsp; <a href="contact.html">Contact</a></span>
    </div>
  </div>
</footer>
<a class="wa-float" href="${waUrl}" target="_blank" rel="noopener" aria-label="Chat with Kcreatevo on WhatsApp" data-track="whatsapp">${icon("whatsapp")}<span>WhatsApp Us</span></a>`;

const head = (m) => {
  const url = cfg.siteUrl ? `${cfg.siteUrl}/${m.out === "index.html" ? "" : m.out}` : "";
  return `<!DOCTYPE html>
<html lang="en-IN" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${m.title}</title>
<meta name="description" content="${m.description}">
<meta name="theme-color" content="#0D0A26">
${url ? `<link rel="canonical" href="${url}">\n<meta property="og:url" content="${url}">` : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kcreatevo">
<meta property="og:title" content="${m.title}">
<meta property="og:description" content="${m.description}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/styles.css?v=${V.css}">
<script>document.documentElement.classList.remove("no-js");</script>
${m.jsonld ? `<script type="application/ld+json">${JSON.stringify(m.jsonld)}</script>` : ""}
</head>`;
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Kcreatevo",
  description: "Digital marketing agency for social media marketing, paid ads, creative design, branding, websites and SEO.",
  slogan: cfg.tagline,
  telephone: cfg.phoneTel,
  email: cfg.email,
  founder: { "@type": "Person", name: cfg.founder },
  ...(cfg.siteUrl ? { url: cfg.siteUrl + "/" } : {}),
  sameAs: Object.values(cfg.social).filter(Boolean),
};

/* ---------- Build ---------- */
function render(src) {
  const m = src.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
  if (!m) throw new Error("Missing <!--meta {...} --> block");
  const meta = JSON.parse(m[1]);
  if (meta.jsonld === "org") meta.jsonld = orgJsonLd;
  const body = src.slice(m[0].length);
  let html = `${head(meta)}
<body${meta.bodyClass ? ` class="${meta.bodyClass}"` : ""}>
${header(meta.nav)}
<main id="main">
${body}
</main>
${footer()}
<script src="assets/js/config.js?v=${V.config}"></script>
<script src="assets/js/main.js?v=${V.main}" defer></script>
</body>
</html>
`;
  html = html
    .replace(/\{\{form:(\w+)(?::([^}]+))?\}\}/g, (_, id, h) => enquiryForm(id, h || undefined))
    .replace(/\{\{icon:([a-zA-Z]+)\}\}/g, (_, n) => icon(n))
    .replace(/\{\{decor:([a-zA-Z]+)\}\}/g, (_, n) => {
      if (!DECOR[n]) throw new Error(`Unknown decor: ${n}`);
      return DECOR[n];
    })
    .replace(/\{\{badge(?::(\d+):(\w+))?\}\}/g, (_, s, id) => badge(s ? +s : 64, id || "bd"))
    .replace(/\{\{wordmark\}\}/g, wordmark())
    .replace(/\{\{phone\}\}/g, cfg.phoneDisplay)
    .replace(/\{\{tel\}\}/g, cfg.phoneTel)
    .replace(/\{\{email\}\}/g, cfg.email)
    .replace(/\{\{wa\}\}/g, waUrl)
    .replace(/\{\{founder\}\}/g, cfg.founder)
    .replace(/\{\{hours\}\}/g, cfg.hours)
    .replace(/\{\{year\}\}/g, String(new Date().getFullYear()));
  const left = html.match(/\{\{[^}]+\}\}/);
  if (left) throw new Error(`Unreplaced token ${left[0]} in ${meta.out}`);
  return { meta, html };
}

const outputs = [];
for (const f of fs.readdirSync(PAGES).filter((f) => f.endsWith(".html")).sort()) {
  const { meta, html } = render(fs.readFileSync(path.join(PAGES, f), "utf8"));
  // Optional blocks that depend on config: <!--if:hours--> ... <!--/if:hours-->
  const final = html.replace(/<!--if:(\w+)-->([\s\S]*?)<!--\/if:\1-->/g, (_, k, inner) => (cfg[k] ? inner : ""));
  fs.writeFileSync(path.join(ROOT, meta.out), final);
  outputs.push(meta.out);
  console.log(`built ${meta.out}`);
}

if (cfg.siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = outputs
    .map((o) => `  <url><loc>${cfg.siteUrl}/${o === "index.html" ? "" : o}</loc><lastmod>${today}</lastmod></url>`)
    .join("\n");
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${cfg.siteUrl}/sitemap.xml\n`);
  console.log("built sitemap.xml, robots.txt");
} else {
  fs.writeFileSync(path.join(ROOT, "robots.txt"), "User-agent: *\nAllow: /\n");
  console.log("siteUrl not set: skipped sitemap.xml");
}
