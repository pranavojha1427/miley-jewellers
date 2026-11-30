# PROJECT.md — Miley Jewellers Website

> Read this file at the start of every session. It is the single source of truth.
> Do NOT re-ask for anything written here. Do NOT invent facts not written here.

---

## 1. Business facts (verified, from client)

- **Name:** Miley Jewellers
- **Founder:** Sayantika Bhattacharjee (experienced professional associated with Jewellery Garden Pvt. Ltd.)
- **Established:** April 2024
- **Sells:** Gold and silver jewellery (certified quality, refined designs)
- **Delivery & Online Ordering:** Safe all-India delivery active alongside Durgapur showroom visits (open daily 10 am – 8 pm). Customers can browse individual pieces on `product.html?id=...` (2-up gallery, purity/weight selection, All-India pincode check, itemized breakup, sticky bottom Add to Cart bar), customise on `#order-online`, and manage items on `cart.html` (with remove item + undo, quantity controls, `+ Add A Gift Message`, full price breakdown, and All-India checkout).
- **Hero Portraits:** `assets/img/hero-gold.webp`, `assets/img/hero-bridal.webp`, and `assets/img/hero-silver.webp` in `#hero` right-hand showcase with adaptive slide backgrounds.
- **Map:** `https://maps.app.goo.gl/L5vWAVGVf3AFo4DE7`
- **Rates:** `data/rates.json` seeded with Durgapur internet rates (`30 Nov 2026`: 22K ₹12,002/g, 24K ₹12,737/g, Silver ₹172/g) + daily auto-sync via jsDelivr `currency-api` in `js/main.js`
- **Making charges:** Indicative placeholder `From 4%` + `3%` GST until client confirms exact percentages (`TODO: CLIENT`)
- **BIS / Certificates & Reviews:** BIS hallmark/licence to be provided later (`TODO: CLIENT`); 3 verified Google Reviews (`Pogo P`, `Sayan Gupta`, `moumita dey`) embedded in `#testimonials`
- **Address:** Ashray Apartment, 1/A, Karangapara Rd, Industrial Area, Durgapur, West Bengal 713201
- **Phone:** 082504 04335 (WhatsApp number = `918250404335`, confirmed active)
- **Hours:** 10 am to 8 pm, every day
- **Logo:** `assets/logo.png` (use it as given; extract brand colors from it)

### Mission (use as written, may be typeset but not reworded)
At Miley Jewellers, our mission is to make fine gold and silver jewellery genuinely affordable and accessible to every household across India. By offering the lowest making charges without ever compromising on purity or craftsmanship, we ensure our customers get maximum value for every rupee spent. Paired with safe, reliable all-India delivery, we strive to bring transparent pricing, trusted quality, and timeless designs straight from Durgapur to your doorstep.

### Vision (use as written)
To become one of India's most trusted and loved online jewellery destinations—renowned for purity, honest pricing, and the lowest making charges. We envision a future where every family across the country can celebrate life's precious moments with authentic gold and silver jewellery, delivered safely from Durgapur to their doorstep with complete transparency and care.

### About (use as written)
Welcome to Miley Jewellers—your trusted destination for exquisite gold and silver jewellery. Established in April 2024 by Sayantika Bhattacharjee, our brand brings certified quality, refined designs, and heartfelt service together. From Durgapur to every corner of the country, we offer all-India delivery so you can celebrate every special moment in style.

### Brand pillars (the three things the site must communicate)
1. **Lowest making charges**
2. **Purity and certified quality**
3. **Safe all-India delivery**

---

## 2. Unknown facts: use placeholders, NEVER invent

Mark every unconfirmed item in the UI/code with `<!-- TODO: CLIENT -->` and keep it visually neutral.

- Hallmark / BIS licence number, GIA or other certificates
- Real prices, making-charge percentage, exact offers, discount codes
- Customer reviews, star rating, review count, "customers served" numbers
- Return / exchange / buyback / monthly-scheme policy
- Social media links, Google Maps listing URL, email address
- Courier partner, shipping charge, payment methods
- Product photos and real product details

**Rules:** No fake testimonials. No fake ratings. No fake "10,000+ customers". Use clearly labelled sample content only inside `data/products.json` and mark it `"sample": true`.

---

## 3. Reference site (structure inspiration only)

Reference: https://jewellerygardenpvtltd.com/ (same Durgapur market; the founder is associated with it).

**Borrow the structure, never the content.** Do NOT copy its text, images, offers, reviews, logo, colors or code. It is a WordPress/Elementor template with leftover junk (hijab/saree/lorem ipsum); avoid all of that.

Ideas worth borrowing, rebuilt in our own style:
- Slim announcement bar at the top (offer text + trust line)
- Hero with 3 rotating slides: Gold / Diamond-style highlights / Silver
- Offer banner with live countdown (only when client gives an offer)
- Large image tiles for collections (Bridal, Gold, Silver, Daily Wear)
- Trust strip: exchange, return, custom design, scheme (only what client confirms)
- Delivery / payment / support icon row
- Testimonials slider (placeholders until client supplies real ones)
- Instagram-style photo grid
- Showroom section with map, FAQ, newsletter/enquiry

Where Miley is different: **cleaner, calmer, more premium**, with making-charge transparency as the hero message.

---

## 4. Tech stack (token-cheap, easy to hand over)

- **Plain HTML + CSS + vanilla JS.** No framework, no build step, no npm.
- **GSAP + ScrollTrigger** and **Lenis** loaded from jsDelivr CDN (pin versions: gsap@3.12.5, lenis@1.1.13)
- Fonts via Google Fonts: **Cormorant Garamond** (headings), **Inter** (body)
- Icons: inline SVG only
- Images: WebP, `loading="lazy"`, explicit width/height
- Data-driven: products from `data/products.json`, rates from `data/rates.json`

### File structure
```
/
├── index.html
├── PROJECT.md
├── css/
│   └── style.css        (design tokens at top)
├── js/
│   ├── main.js          (init, nav, smooth scroll, open/closed badge)
│   ├── animations.js    (all GSAP code lives here only)
│   └── products.js      (render cards from JSON, WhatsApp links)
├── data/
│   ├── products.json
│   └── rates.json       (owner edits daily: gold 22K/24K, silver)
└── assets/
    ├── logo.png
    └── img/
```

---

## 5. Design system

### Tokens (put in `:root`; verified against `assets/logo.png`: monochrome `#FFFFFF` on transparent)
```css
--green-900: #0F2A22;   /* deep emerald, primary dark (carries white logo) */
--green-700: #1B4332;
--ivory-50:  #FBF8F1;   /* page background */
--ivory-100: #F3ECDD;
--gold-500:  #C9A24D;   /* accents, lines, buttons */
--gold-300:  #E2C98A;
--gold-700:  #8A6A22;   /* accessible gold text on ivory */
--maroon-700:#5B1A2B;   /* sparing accent (bridal) */
--ink-900:   #1A1A1A;
--ink-500:   #5E5E5E;
--white:     #FFFFFF;   /* logo & high-contrast text on dark emerald */
--radius: 14px;
--ease-lux: cubic-bezier(.22,.61,.36,1);
```
Logo (`assets/logo.png`) is pure white (`#FFFFFF`) on transparent, so deep emerald `#0F2A22`, ivory `#FBF8F1`, and gold `#C9A24D` remain the core palette with `#FFFFFF` giving the logo crisp contrast on dark emerald surfaces.

### Typography
- H1 clamp(2.4rem, 6vw, 5rem), Cormorant Garamond, weight 500, tight leading
- Body Inter 16–17px, line-height 1.7
- Small gold uppercase eyebrow labels above section headings (letter-spacing .2em)

### Feel
Luxury is calm. Slow, soft, generous white space. Gold hairlines, never loud gradients. Large photography, little text.

---

## 6. Page sections (single page, in this order)

1. Announcement bar (placeholder offer + "All-India delivery")
2. Sticky header: logo, nav (Collections, Why Miley, Our Story, Rates, Contact), WhatsApp button; turns translucent blur on scroll
3. Hero: full-screen, slow zoom image or gradient scene, headline about lowest making charges, CTAs *Explore Collections* + *WhatsApp Us*
4. Trust marquee: Lowest Making Charges · Certified Purity · All-India Delivery · Transparent Pricing
5. Collections: Gold, Silver, Bridal, Daily Wear (large tiles, hover reveal)
6. Featured pieces: grid/carousel from `products.json`, each with "Enquire on WhatsApp"
7. Why Miley: 3 pillars with animated counters/line icons (no fake numbers)
8. Making-charge transparency block: simple "how our price is calculated" (Gold value + Making + GST) with placeholders for % values
9. Live Rates card from `rates.json`, with "Last updated" date
10. Our Story + Founder (About text), timeline marker "Est. April 2024"
11. Mission & Vision: two elegant side-by-side panels
12. Custom design process: 4 steps (Idea → Design → Making → Delivery) with scroll-drawn line
13. Delivery promise: all-India, safe, insured (only if client confirms insured)
14. Testimonials: placeholder cards clearly marked sample; easy to replace
15. Gallery grid (placeholder images)
16. FAQ accordion (only generic, non-policy questions + placeholders)
17. Visit us / Contact: address, hours with live Open/Closed badge (IST), phone, WhatsApp, Google Map embed, enquiry form (opens WhatsApp with prefilled message)
18. Footer: logo, quick links, hours, copyright

---

## 7. Animation spec (all in `animations.js`)

- Preloader: logo + thin gold line draws, then fades (max 1.2s)
- Hero: slow Ken Burns zoom, headline lines stagger up, CTA fade-in
- Scroll reveals: fade + 24px rise, 0.9s, ease-lux, stagger 0.1s
- Image reveal: clip-path curtain on collection tiles
- Gold shimmer sweep on key headings (once per view)
- Parallax on hero and story images (subtle, ≤ 12%)
- Product cards: hover lift, soft gold glow, image zoom 1.06
- Counters count up once
- Process line draws with scrollTrigger scrub
- Custom cursor ring on desktop only (hidden on touch)
- **Must respect `prefers-reduced-motion`** (disable all but fades)
- Animate only `transform` and `opacity`. Never animate layout properties.

---

## 8. Quality bar (acceptance checklist)

- [ ] Mobile-first, flawless at 360px, 768px, 1280px, 1920px
- [ ] Lighthouse Performance ≥ 90 on mobile (no heavy libraries, lazy images)
- [ ] No horizontal scroll at any width
- [ ] Contrast AA on all text; focus states visible; alt text on all images
- [ ] Semantic HTML (header, nav, main, section, footer), one H1
- [ ] Every WhatsApp link opens with a prefilled message including the product name
- [ ] SEO: title, meta description, Open Graph, `LocalBusiness` + `JewelryStore` JSON-LD with the real address, phone, hours
- [ ] Keywords naturally used: "gold jewellery Durgapur", "silver jewellery Durgapur", "lowest making charges"
- [ ] No console errors; no fake facts; placeholders flagged with TODO comments

---

## 9. Working rules for the AI agent (saves tokens)

1. Work on **one section per request**. Do not touch other sections.
2. **Edit in place.** Never rewrite a whole file for a small change.
3. Do not re-explain what you did at length. End with 3 bullets max.
4. Do not add libraries, frameworks, MCP servers or build tools.
5. Keep CSS in `style.css` and GSAP code in `animations.js` only.
6. When unsure about a business fact, leave a TODO placeholder and ask once at the end.
7. Do not run the browser/screenshot tool unless asked.

---

## 10. Build progress (update this after each phase)

- [x] Phase 1: skeleton, tokens, header, hero, preloader
- [x] Phase 2: collections, featured pieces, why Miley, pricing block, rates
- [x] Phase 3: story, mission/vision, process, delivery, testimonials, gallery, FAQ
- [x] Phase 4: contact, map, WhatsApp form, footer, SEO + JSON-LD
- [x] Phase 5: animation polish, reduced-motion, performance and accessibility pass

### Remaining `TODO: CLIENT` Checklist
- [ ] `index.html:10` — Replace `https://example.com/` in `<link rel="canonical">`, Open Graph, and JSON-LD with the live website domain and add `sameAs` social links and `email` once available.
- [ ] `index.html` — Replace the announcement bar notice with current promotional offer text when active.
- [x] `#hero` right-hand showcase — `assets/img/hero-gold.webp`, `assets/img/hero-bridal.webp`, and `assets/img/hero-silver.webp` active with slide-synced background themes.
- [x] `index.html` (`#collections`) — Replaced placeholder SVG motifs across all 4 collection cards (`Gold`, `Silver`, `Bridal`, `Daily Wear`) with split `508×571` WebP photography in `assets/img/`.
- [ ] `data/products.json` — All 16 items across Gold, Silver, Bridal, and Daily Wear now use split front-view and detail-view WebP photos in `assets/img/`; replace sample titles/weights with verified final inventory details when ready.
- [ ] `index.html`, `gold.html`, `silver.html`, `bridal.html`, `daily-wear.html` — Add verified BIS hallmark / licence details once confirmed, and confirm final making-charge % (replacing `From 4%`) and `3% GST`.
- [x] `index.html` (`#gallery` & `#our-story`) — Replaced all 8 gallery placeholder tiles with `gallery-01.webp` through `gallery-08.webp` and replaced `#our-story` placeholder with `assets/img/our-story.webp`.
- [ ] `index.html` (`#order-online`, `#delivery-promise`, `#faq`, `#order-drawer`, `.site-footer`) — Confirm insured courier partner, free-shipping threshold, UPI/card online payment gateway credentials, custom-order timelines, and add social media / email links once available.
