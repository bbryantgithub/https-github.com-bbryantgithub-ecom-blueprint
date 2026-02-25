export interface SectorExpertise {
  prefix: string;
  name: string;
  pageContext: string;
  bestDataSources: string[];
  industryBenchmarks: string;
  scoringPhilosophy: string;
  expertKnowledge: string;
  commonMistakes: string;
  topTools: string;
}

export const SECTOR_EXPERTISE: Record<string, SectorExpertise> = {

  'CHK': {
    prefix: 'CHK',
    name: 'Checkout Process',
    pageContext: '/checkout — Shopify uses a single-page or multi-step checkout (contact → shipping → payment → review). Shopify Plus stores can customize checkout.liquid. Standard stores use Shopify-managed checkout with limited customization via Checkout Extensibility API.',
    bestDataSources: ['shopify_admin_api (payment gateways, shipping zones, checkout settings)', 'installed apps (BNPL, upsell, trust)', 'theme inspection (cart drawer, dynamic checkout buttons)'],
    industryBenchmarks: 'Average checkout abandonment: 69.8% (Baymard 2024). Best-in-class: <55%. Guest checkout lifts conversion 5-15%. Express checkout (Shop Pay) converts 1.72x faster. BNPL increases AOV by 20-30%. Ideal checkout has ≤3 steps, auto-filled fields, progress indicator, trust badges, and multiple payment options (5-7 methods).',
    scoringPhilosophy: 'Score based on FRICTION REDUCTION. Every unnecessary field, missing payment option, or absent trust signal is a conversion leak. Shopify provides strong defaults (SSL, responsive, address validation) — score 3 minimum for platform defaults. Score 4 requires active optimization (express pay, BNPL, checkout upsells, A/B testing).',
    expertKnowledge: 'Shopify checkout is hosted on checkout.shopify.com subdomain — it cannot be crawled or screenshotted by external tools. Evidence MUST come from Shopify Admin API (payment gateways, shipping zones, checkout settings) and installed apps. Shop Pay is the highest-converting accelerated checkout at 1.72x. Dynamic checkout buttons (Buy It Now) bypass cart. Checkout Extensibility (CE) replaces checkout.liquid on Shopify Plus. Key checkout KPIs: completion rate, time-to-purchase, payment method distribution, field error rate.',
    commonMistakes: 'Scoring 0 because checkout page cannot be crawled — Shopify checkout always exists. Ignoring platform defaults (SSL, responsive design, order confirmation emails are always present). Not checking for express checkout buttons on product pages. Confusing cart page (/cart) with checkout (/checkout).',
    topTools: 'Shop Pay, Apple Pay, Google Pay, PayPal Express, Klarna, Afterpay/Clearpay, Affirm, Sezzle, ReConvert, CartHook, Zipify OCU, Bold Cashier, Shopify Flow (checkout automation)'
  },

  'MET': {
    prefix: 'MET',
    name: 'Metrics & Analytics',
    pageContext: 'Sitewide — analytics tracking fires on every page. Check homepage, product pages, and checkout for pixel/tag implementation. GTM container, GA4 config, Meta Pixel, and conversion tracking should be present in page source.',
    bestDataSources: ['ga4_api (real-time data, event configuration, conversion setup)', 'builtwith (analytics stack detection)', 'frontend_crawler (script tags, GTM, pixels)', 'shopify_admin_api (Shopify analytics apps)'],
    industryBenchmarks: 'Best practice: GA4 + GTM + server-side tagging. 73% of top e-commerce stores use enhanced e-commerce tracking. Average store tracks 5-8 conversion events. Best-in-class tracks 15+ events including micro-conversions (scroll depth, video plays, wishlist adds). Attribution window: 30-day for display, 7-day for search.',
    scoringPhilosophy: 'Score based on DATA COMPLETENESS and ACTIONABILITY. Having GA4 installed is just the start (score 2). Enhanced e-commerce with full funnel tracking = score 3. Advanced setup with custom events, audiences, predictive metrics, and attribution modeling = score 4. Zero analytics = score 0 (critical failure).',
    expertKnowledge: 'GA4 uses event-based model vs UA session-based. Key e-commerce events: view_item, add_to_cart, begin_checkout, add_payment_info, purchase. Enhanced e-commerce requires dataLayer pushes with product arrays. Server-side GTM reduces client-side load and improves data quality. Consent Mode v2 is required for EU traffic since March 2024. Shopify native analytics provides basic reporting but lacks funnel customization. Meta CAPI (Conversions API) supplements browser pixel for iOS 14+ accuracy.',
    commonMistakes: 'Assuming GA4 is configured just because the property exists — check for enhanced e-commerce events. Missing consent mode = GDPR violation + data gaps. Not checking for duplicate tracking (inflated pageviews). Ignoring cross-domain tracking for multi-store setups.',
    topTools: 'GA4, GTM (server-side + web), Hotjar/Lucky Orange, Meta Pixel + CAPI, TikTok Pixel, Pinterest Tag, Elevar (server-side tracking), Littledata, Segments Analytics, Triple Whale'
  },

  'RET': {
    prefix: 'RET',
    name: 'Customer Retention & CRM',
    pageContext: 'Sitewide + post-purchase — loyalty programs on product/account pages, rewards widgets, email capture popups, referral program links, VIP tier indicators. Post-purchase: order confirmation, follow-up emails, win-back campaigns.',
    bestDataSources: ['shopify_admin_api (customer data, order history, tags, segments)', 'installed apps (loyalty, referral, subscription)', 'ga4 (returning visitor rate, cohort analysis)', 'frontend_crawler (loyalty widgets, popup forms)'],
    industryBenchmarks: 'Repeat purchase rate benchmark: 27% (top quartile: 40%+). Customer retention 5% increase = 25-95% profit increase. Loyalty program members spend 12-18% more. Email marketing ROI: $36-42 per $1 spent. Average referral program conversion: 3-5%. Win-back campaign recovery: 5-12% of churned customers.',
    scoringPhilosophy: 'Score based on LIFECYCLE COMPLETENESS. A store with no retention strategy = score 0-1. Basic email collection = score 2. Loyalty program + email flows + referral = score 3. Full lifecycle automation with segmentation, predictive churn, VIP tiers, and personalized win-back = score 4.',
    expertKnowledge: 'Shopify customer segments (2023+) enable native RFM analysis. Key flows: welcome series (5-7 emails), post-purchase (day 1, 3, 7, 14), browse abandonment, win-back (30/60/90 day), VIP milestone. Points-based loyalty outperforms discount-based 2:1. Referral programs need double-sided rewards. Subscription models (ReCharge, Bold) create predictable revenue. CLV calculation should inform ad spend caps.',
    commonMistakes: 'Treating retention as just "having a loyalty app installed" without checking program structure. Ignoring post-purchase email flows. Not differentiating between transactional and marketing emails. Missing subscription opportunity for consumable products.',
    topTools: 'Klaviyo, Smile.io, LoyaltyLion, Yotpo Loyalty, ReferralCandy, Recharge, Bold Subscriptions, Gorgias (CX+retention), Postscript (SMS), Attentive (SMS)'
  },

  'SOC': {
    prefix: 'SOC',
    name: 'Organic Social Media',
    pageContext: 'Homepage footer (social links), product pages (share buttons), embedded feeds, UGC galleries. Check for social meta tags (Open Graph, Twitter Cards) in page head. Social proof widgets with Instagram/TikTok feeds.',
    bestDataSources: ['frontend_crawler (social links, share buttons, OG tags, embedded feeds)', 'builtwith (social integrations)', 'shopify_admin_api (social channel apps)', 'ga4 (organic social traffic volume)'],
    industryBenchmarks: 'Social commerce projected $1.2T by 2025. Instagram shopping drives 130M product taps/month. TikTok Shop conversion: 2-5% (higher than feed ads). UGC increases conversion by 29%. Social proof widgets lift AOV by 10-15%. Shoppable posts convert 30% higher than link-in-bio.',
    scoringPhilosophy: 'Score based on SOCIAL COMMERCE INTEGRATION depth. Just having social links = score 1. Active social channels with shoppable content = score 2-3. Full social commerce with UGC, shoppable feeds, influencer integration, and social proof = score 4. Social should DRIVE revenue, not just exist.',
    expertKnowledge: 'Shopify has native channels for Facebook/Instagram Shop, TikTok, Pinterest, and YouTube Shopping. Social meta tags (og:image, og:price:amount, product:availability) enable rich previews. Social proof hierarchy: UGC > influencer content > brand content. TikTok Shop integration requires separate setup from TikTok Pixel. Pinterest rich pins pull from product structured data. Social share buttons on product pages see 2-5% engagement.',
    commonMistakes: 'Scoring based on social follower count (not relevant to site audit). Missing OG meta tags means ugly social shares. Having social links in footer but no shoppable integration. Ignoring TikTok as a sales channel for younger demographics.',
    topTools: 'Shopify Facebook/Instagram Channel, TikTok Shop, Pinterest Shopping, Foursixty (Instagram feeds), Stamped.io (UGC), Loox (photo reviews), Taggbox, Later (social scheduling), Outfy (social auto-posting)'
  },

  'PAD': {
    prefix: 'PAD',
    name: 'Paid Media',
    pageContext: 'Sitewide — tracking pixels and conversion tags fire globally. Check for Meta Pixel, Google Ads tag, TikTok Pixel, Pinterest tag in page source. Landing pages for campaigns. UTM parameter handling. Remarketing audiences via cookies/localStorage.',
    bestDataSources: ['ga4 (paid traffic volume, ROAS, channel performance, UTM data)', 'builtwith (ad platform pixels detected)', 'frontend_crawler (tracking scripts, pixel IDs)', 'shopify_admin_api (marketing apps, attribution)'],
    industryBenchmarks: 'Average e-commerce ROAS: 4:1 (good), 6:1+ (excellent). Meta CPM: $7-12 e-commerce average. Google Shopping ROAS: 5-8x. CPC benchmark: $0.50-2.00 (varies by vertical). Retargeting ROAS: 10-15x. Cart abandonment retargeting recovers 10-15% of lost carts. Video ads have 20% lower CPA than static.',
    scoringPhilosophy: 'Score based on MULTI-CHANNEL PAID PRESENCE and TRACKING SOPHISTICATION. No ad pixels = score 0. Single channel with basic tracking = score 1-2. Multi-channel with conversion tracking and audiences = score 3. Full-stack with CAPI, attribution modeling, dynamic product ads, and retargeting funnels = score 4.',
    expertKnowledge: 'Post iOS 14.5: server-side tracking (Meta CAPI, Google Enhanced Conversions) is essential for accurate attribution. Dynamic product ads (DPA) require product catalog sync. Google Performance Max combines Shopping, Search, Display, YouTube. Retargeting segments: cart abandoners (highest ROAS), product viewers (medium), past purchasers (cross-sell). UTM parameters should follow consistent taxonomy. First-party data audiences (email lists, customer segments) outperform interest targeting.',
    commonMistakes: 'Only checking if pixels exist without verifying conversion event tracking. Missing server-side tracking (CAPI) means 30-40% data loss. Not checking for retargeting pixel segments. Ignoring attribution window settings.',
    topTools: 'Meta Ads (Facebook/Instagram), Google Ads (Shopping, PMax, Search), TikTok Ads, Pinterest Ads, Elevar (server-side tracking), Triple Whale (attribution), Northbeam, Lifetimely (LTV-based bidding), Shopify Audiences'
  },

  'SEO': {
    prefix: 'SEO',
    name: 'Technical & On-Page SEO',
    pageContext: 'All pages — check homepage, product pages, collection pages, blog. Inspect <head> for title tags, meta descriptions, canonical URLs, hreflang, structured data (JSON-LD). Check robots.txt, sitemap.xml, page speed, mobile-friendliness.',
    bestDataSources: ['lighthouse (performance, SEO audit score)', 'frontend_crawler (meta tags, headings, structured data, canonical, robots)', 'builtwith (SEO tools detected)', 'shopify_admin_api (blog posts, pages, redirects, metafields)'],
    industryBenchmarks: 'Organic search drives 43% of e-commerce traffic. Page 1 Google captures 91.5% of traffic. Product schema markup increases CTR by 30%. Core Web Vitals passing: LCP <2.5s, FID <100ms, CLS <0.1. Ideal title tag: 50-60 chars. Meta description: 150-160 chars. Image alt text coverage should be >95%.',
    scoringPhilosophy: 'Score based on TECHNICAL FOUNDATION + CONTENT OPTIMIZATION. No meta tags or structured data = score 0-1. Basic Shopify SEO defaults (auto-generated titles, canonical) = score 2. Optimized titles, schema markup, internal linking = score 3. Full technical SEO with hreflang, advanced schema, content silos, and page speed optimization = score 4.',
    expertKnowledge: 'Shopify generates auto canonical URLs and basic sitemap.xml. Liquid handles title/meta via theme settings. JSON-LD Product schema should include: name, image, price, availability, review/rating, brand, SKU, GTIN. Collection pages need CollectionPage or ItemList schema. Blog posts need Article schema. Shopify URL structure: /products/, /collections/, /pages/, /blogs/ — cannot be changed. 301 redirects managed via URL Redirects in admin. Duplicate content issues: /collections/all, tag pages, paginated pages need proper canonicalization.',
    commonMistakes: 'Assuming Shopify handles all SEO automatically — it provides basics but requires optimization. Not checking for duplicate title tags across products. Missing product schema properties (review, price, availability). Ignoring collection page SEO (often neglected). Not checking robots.txt for blocked resources.',
    topTools: 'Yoast SEO (coming to Shopify), SEO Manager, Smart SEO, JSON-LD for SEO, Plug In SEO, Ahrefs, Screaming Frog, Google Search Console, Schema App'
  },

  'MER': {
    prefix: 'MER',
    name: 'Merchandising',
    pageContext: '/products/* and /collections/* — product detail pages, collection listing pages, search results. Check product images, variants, descriptions, pricing, badges, filters, sorting, recommendations, and cross-sells.',
    bestDataSources: ['shopify_admin_api (products, variants, images, collections, tags, metafields)', 'frontend_crawler (product page layout, filters, sorting, recommendations)', 'builtwith (merchandising apps)'],
    industryBenchmarks: 'Product pages with 5+ images convert 30% higher. Video on product pages increases add-to-cart by 37%. Detailed descriptions (300+ words) reduce returns by 20%. Product filtering reduces bounce by 26%. "Best Sellers" sections drive 35% of revenue in top stores. Compare-at pricing increases urgency and conversion by 15-25%. Personalized recommendations drive 10-30% of revenue.',
    scoringPhilosophy: 'Score based on PRODUCT DISCOVERY and PRESENTATION quality. Bare minimum product data = score 1. Adequate images + descriptions + variants = score 2. Rich merchandising with filters, badges, reviews, cross-sells = score 3. AI-powered recommendations, advanced filtering, 3D/AR, shoppable lookbooks = score 4.',
    expertKnowledge: 'Shopify product data: title, description (HTML), images (up to 250), variants (up to 100, 3 options), tags, type, vendor, metafields. Collection types: manual (curated) vs automated (rule-based). Metafields enable custom product attributes (material, care instructions, dimensions). Shopify Search & Discovery app provides native filtering and recommendations. Product reviews from Judge.me/Yotpo/Stamped appear as social proof. Smart collections auto-sort by best-selling, price, date. Compare-at price enables sale badges natively.',
    commonMistakes: 'Only checking product count without assessing data quality. Ignoring metafield utilization (most stores underuse them). Not checking image optimization (WebP, lazy loading, alt text). Treating all products equally — flagship products deserve richer content.',
    topTools: 'Shopify Search & Discovery, Boost Product Filter & Search, Smart Product Filter, Rebuy (AI recommendations), LimeSpot, Also Bought, Loox/Judge.me/Yotpo (photo reviews), Variant Image King'
  },

  'CX': {
    prefix: 'CX',
    name: 'Customer Experience',
    pageContext: 'Sitewide — navigation, search, account pages, order tracking, FAQ, contact forms. Mobile experience across all pages. Personalization elements, recently viewed, saved items, account dashboard.',
    bestDataSources: ['frontend_crawler (navigation structure, search, account features, FAQ)', 'shopify_admin_api (customer accounts, pages, navigation menus)', 'ga4 (session duration, bounce rate, pages/session, device split)', 'lighthouse (performance affecting CX)'],
    industryBenchmarks: '88% of customers less likely to return after bad experience. 1-second delay in load time = 7% conversion drop. Navigation clarity drives 50% of purchase decisions. Mobile should be 60-70% of traffic with <10% conversion gap to desktop. Customer account creation increases repeat purchase by 30%. Order tracking reduces WISMO tickets by 40%.',
    scoringPhilosophy: 'Score based on END-TO-END EXPERIENCE quality. Confusing navigation, slow pages, no search = score 0-1. Functional but basic experience = score 2. Smooth, intuitive experience with personalization touches = score 3. Exceptional experience with AI-powered personalization, proactive communication, and seamless cross-device = score 4.',
    expertKnowledge: 'Shopify customer accounts: classic (login/register) vs new customer accounts (passwordless, Shop login). Order tracking: native via order status page + apps like Parcel Panel or AfterShip. Navigation best practice: mega menu for 50+ products, max 7 top-level items, breadcrumbs on all pages. Search: Shopify predictive search API, or apps like Searchanise/Algolia. Personalization: recently viewed (client-side), recommended products (Shopify or third-party AI). Store speed: Shopify CDN handles static assets, but app bloat is the #1 speed killer.',
    commonMistakes: 'Only checking desktop experience when 60-70% of traffic is mobile. Ignoring page load speed as a CX factor. Not checking the actual customer account experience (login flow, order history). Evaluating CX from homepage only — product and checkout pages matter more.',
    topTools: 'Gorgias (CX platform), Reamaze, AfterShip/Parcel Panel (tracking), Nosto (personalization), Searchanise/Algolia (search), PageFly/Shogun (page builder for CX), Dawn/Prestige themes (UX-optimized)'
  },

  'SRV': {
    prefix: 'SRV',
    name: 'Server & CDN',
    pageContext: 'Sitewide infrastructure — response headers, SSL certificate, CDN configuration, caching policies, HTTP/2 or HTTP/3, GZIP/Brotli compression, security headers (HSTS, CSP, X-Frame-Options).',
    bestDataSources: ['lighthouse (server response time, TTFB, protocol, compression)', 'frontend_crawler (HTTP headers, SSL, security headers, response codes)', 'builtwith (CDN provider, hosting infrastructure)'],
    industryBenchmarks: 'TTFB target: <200ms (Shopify averages 150-300ms). CDN cache hit rate target: >95%. SSL grade: A+ on SSL Labs. HTTP/2 is minimum standard, HTTP/3 (QUIC) for best performance. Brotli compression saves 15-25% over GZIP. Security headers: HSTS with max-age >31536000, CSP configured, X-Content-Type-Options: nosniff.',
    scoringPhilosophy: 'Score based on INFRASTRUCTURE QUALITY. Shopify provides excellent defaults (CDN, SSL, HTTP/2) — baseline score is 3 for all Shopify stores. Score 4 requires additional optimization (custom CDN for assets, advanced caching, security headers, edge computing). Score below 3 only if something is actively broken.',
    expertKnowledge: 'Shopify uses Cloudflare CDN globally with automatic SSL. All stores get HTTP/2 and Brotli compression by default. Custom domains use Shopify-managed SSL. TTFB is primarily determined by app/liquid complexity, not server infrastructure. Shopify Plus stores can use Shopify Scripts for server-side logic. Third-party CDN (Cloudflare Enterprise, Fastly) only needed for extremely high-traffic stores or custom domains with specific requirements. Server-side rendering handled by Shopify — merchants cannot modify server config.',
    commonMistakes: 'Scoring Shopify stores low on server/CDN when these are platform-managed with excellent defaults. Checking for server configs that merchants cannot control. Not recognizing that "slow server" on Shopify usually means excessive Liquid complexity or too many apps.',
    topTools: 'Shopify CDN (built-in), Cloudflare (additional layer), SSL Labs test, SecurityHeaders.com, WebPageTest (server timing), Pingdom'
  },

  'DEL': {
    prefix: 'DEL',
    name: 'Delivery & Returns',
    pageContext: '/checkout (shipping step) + /policies/shipping-policy + /policies/refund-policy — shipping rates, delivery options, estimated delivery dates, return policy clarity, free shipping thresholds. Also check product pages for shipping info and footer policy links.',
    bestDataSources: ['shopify_admin_api (shipping zones, rates, carriers, fulfillment services)', 'frontend_crawler (shipping policy page, return policy, delivery info on product pages)', 'installed apps (shipping calculators, returns management, order tracking)'],
    industryBenchmarks: 'Free shipping threshold drives 58% of consumers to add more items. 66% expect free shipping on all orders. Delivery date transparency increases conversion by 25%. Easy returns policy increases purchase confidence by 67%. Return rate average: 20-30% (fashion higher at 40%+). Same-day/next-day delivery expectation growing 30% YoY.',
    scoringPhilosophy: 'Score based on TRANSPARENCY + OPTIONS + EASE. No shipping info visible = score 0-1. Basic flat rate with policy page = score 2. Multiple options with estimated dates, free shipping threshold, and clear returns = score 3. Real-time carrier rates, delivery date promises, self-service returns portal, and international shipping = score 4.',
    expertKnowledge: 'Shopify Shipping: carrier-calculated rates (USPS, UPS, DHL, Canada Post, Sendle) available on Advanced/Plus. Standard stores use manual shipping rates. Shopify Fulfillment Network for US merchants. Delivery date apps: EasyShip, ShipStation integration. Returns: Shopify native returns (2023+), Loop Returns, Returnly, AfterShip Returns. Free shipping bars/progress indicators increase AOV by 15-25%. Local delivery and pickup available natively. Shipping zones enable region-specific rates.',
    commonMistakes: 'Trying to check checkout shipping step which requires an active session — use Shopify Admin API shipping zones instead. Not checking if shipping policy page exists and is comprehensive. Ignoring return policy quality (vague policies hurt conversion). Not checking for shipping calculator on product pages.',
    topTools: 'Shopify Shipping, ShipStation, EasyShip, AfterShip, Loop Returns, Returnly, Hextom Free Shipping Bar, Delivery Dates by Buddy, Shippo, DHL Express'
  },

  'PRF': {
    prefix: 'PRF',
    name: 'Website Performance',
    pageContext: 'All pages — but primarily homepage, product pages, and collection pages. Lighthouse measures performance on mobile and desktop. Key metrics: LCP, FID/INP, CLS, TTFB, Speed Index, Total Blocking Time.',
    bestDataSources: ['lighthouse (comprehensive performance audit)', 'frontend_crawler (resource count, image optimization, script analysis)', 'ga4 (real user performance data via Web Vitals)', 'builtwith (performance tools detected)'],
    industryBenchmarks: 'Shopify average Speed Index: 4.5s (target: <3.4s). LCP target: <2.5s. INP target: <200ms. CLS target: <0.1. Each 100ms improvement in load time = 1-2% conversion increase. Top 20% of Shopify stores load in <3s. Image optimization can reduce page weight by 50-70%. Third-party scripts average: 15-25 per Shopify store.',
    scoringPhilosophy: 'Score based on MEASURED PERFORMANCE DATA from Lighthouse/PageSpeed Insights. Green scores (90-100) = score 4. Yellow (50-89) = score 2-3. Red (0-49) = score 0-1. Always use mobile scores as primary (higher bar than desktop). Performance is not subjective — it is measured.',
    expertKnowledge: 'Shopify performance killers: 1) Too many apps (each adds JS/CSS), 2) Unoptimized images (use Shopify image_url filter with width param), 3) Render-blocking third-party scripts, 4) Excessive Liquid loops, 5) Large DOM size from page builders. Shopify auto-serves WebP images. Theme performance varies: Dawn (fastest) vs Prestige/Impulse (feature-rich but heavier). Lazy loading should be on all below-fold images. Critical CSS should be inlined. App scripts should be deferred.',
    commonMistakes: 'Using desktop Lighthouse scores instead of mobile (mobile is what Google ranks on). Not accounting for app impact on performance. Treating Lighthouse lab scores as real user experience (use field data when available). Ignoring JavaScript execution time.',
    topTools: 'Google PageSpeed Insights, Lighthouse, WebPageTest, GTmetrix, SpeedBoostr, Plug in Speed, TinyIMG (image optimization), Asset Minifier, NitroPack'
  },

  'SRC': {
    prefix: 'SRC',
    name: 'Website Search',
    pageContext: '/search + search overlay/modal — search bar visibility, autocomplete/predictive search, search results page quality, filters on results, typo tolerance, no-results handling.',
    bestDataSources: ['frontend_crawler (search bar presence, autocomplete, search results page)', 'shopify_admin_api (search settings, predictive search API)', 'builtwith (search apps like Algolia, Searchanise)'],
    industryBenchmarks: 'Site search users convert 1.8x higher than non-searchers. 30% of visitors use site search. Predictive/autocomplete search increases engagement 24%. Zero-result pages should be <5% of searches. Search should return results in <300ms. Visual search growing 35% YoY in fashion/home.',
    scoringPhilosophy: 'Score based on SEARCH SOPHISTICATION. No search or hidden search bar = score 0-1. Basic Shopify search = score 2. Predictive search with suggestions = score 3. AI-powered search with NLP, visual search, personalized results, and merchandised search = score 4.',
    expertKnowledge: 'Shopify Predictive Search API provides native autocomplete (products, collections, pages, articles). Shopify Search & Discovery app adds synonym management and boost/bury rules. Third-party search (Algolia, Searchanise, Doofinder) adds NLP, typo tolerance, faceted filtering, and analytics. Search merchandising: pin products, boost categories, create redirects. Search analytics reveal customer intent — what people search for but do not find = product gap.',
    commonMistakes: 'Ignoring mobile search experience (often hidden behind icon). Not testing actual search queries for relevance. Missing search analytics (what are customers searching for?). Not checking zero-results page experience.',
    topTools: 'Shopify Search & Discovery, Algolia, Searchanise, Doofinder, Klevu, InstantSearch+, Boost Commerce'
  },

  'CRM': {
    prefix: 'CRM',
    name: 'CRM & Email Marketing',
    pageContext: 'Sitewide — email capture forms, popups, newsletter signup, footer subscription, exit-intent popups. Check for embedded signup forms, flyout popups, and consent checkboxes. Also post-purchase email flows.',
    bestDataSources: ['shopify_admin_api (customer segments, email marketing apps, Shopify Email)', 'builtwith (email platform detection — Klaviyo, Mailchimp, Omnisend)', 'frontend_crawler (signup forms, popups, consent)', 'ga4 (email channel traffic and conversion)'],
    industryBenchmarks: 'Email capture rate target: 3-5% of visitors. Email open rate e-commerce average: 15-25%. Click rate: 2-5%. Revenue per email: $0.08-0.15. Segmented emails drive 760% more revenue. Flow/automation revenue should be 30-50% of total email revenue. SMS opt-in growing 25% YoY with 98% open rate.',
    scoringPhilosophy: 'Score based on EMAIL MARKETING MATURITY. No email capture = score 0. Basic newsletter signup = score 1-2. Professional email platform with flows and segmentation = score 3. Advanced CRM with predictive segments, SMS, behavioral triggers, and lifecycle automation = score 4.',
    expertKnowledge: 'Klaviyo dominates Shopify email (60%+ market share) with deep Shopify integration. Key flows: Welcome (5-7 emails over 14 days), Abandoned Cart (3 emails over 72 hours), Browse Abandonment, Post-Purchase, Win-Back, Back-in-Stock, Price Drop. Segmentation by RFM (Recency, Frequency, Monetary). SMS as complementary channel for time-sensitive messages (flash sales, shipping updates). Shopify Email is free up to 10K emails/month but limited in automation.',
    commonMistakes: 'Checking only if email platform is installed without verifying active flows. Missing SMS as a channel (98% open rate vs 20% email). Not checking popup timing and targeting (immediate popups hurt UX). Confusing transactional emails (Shopify) with marketing emails (ESP).',
    topTools: 'Klaviyo, Omnisend, Mailchimp, Postscript (SMS), Attentive (SMS), Drip, Privy (popups + email), Justuno (popups), Shopify Email, Seguno'
  },

  'REV': {
    prefix: 'REV',
    name: 'Social Proof & Reviews',
    pageContext: '/products/* — review widgets, star ratings, photo/video reviews, Q&A sections. Also check homepage for testimonials, collection pages for rating badges, and cart/checkout for trust signals.',
    bestDataSources: ['shopify_admin_api (review apps installed, product metafields for ratings)', 'frontend_crawler (review widgets, star ratings, testimonial sections)', 'builtwith (review platform detection)'],
    industryBenchmarks: '93% of consumers say reviews impact purchasing. Products with reviews convert 270% more than those without. Photo/video reviews are 6x more influential. Ideal review volume: 10-30 per product. Average star rating: 4.2-4.5 (lower seems authentic, higher seems fake). Q&A sections reduce return rate by 15%.',
    scoringPhilosophy: 'Score based on SOCIAL PROOF DEPTH and AUTHENTICITY. No reviews = score 0. Basic star ratings only = score 1-2. Rich reviews with photos, verified buyers, and Q&A = score 3. UGC integration, video reviews, review requests flows, and syndication = score 4.',
    expertKnowledge: 'Top Shopify review apps: Judge.me (best value), Yotpo (enterprise), Stamped.io, Loox (photo-focused), Okendo (surveys + reviews). Review request timing: 7-14 days post-delivery for physical goods. Photo review incentives (discount for photo) increase UGC by 5x. Google Product ratings require structured data (aggregateRating schema). Review syndication: share reviews across products/stores. Negative reviews (1-2 star) actually increase trust when responded to by merchant.',
    commonMistakes: 'Scoring only on whether a review app is installed without checking actual review volume. Ignoring review recency (reviews >6 months old lose impact). Not checking if reviews appear in Google Shopping (requires Product schema with aggregateRating). Missing review request automation.',
    topTools: 'Judge.me, Yotpo, Stamped.io, Loox, Okendo, Junip, Fera.ai, Trustpilot, Reviews.io'
  },

  'INV': {
    prefix: 'INV',
    name: 'Inventory Management',
    pageContext: 'Admin/backend focused — check Shopify Admin for inventory tracking, multi-location setup, low stock alerts, back-in-stock notifications on product pages. Product pages should show stock status.',
    bestDataSources: ['shopify_admin_api (inventory levels, locations, tracking policy, products with 0 stock)', 'installed apps (inventory management, back-in-stock)', 'frontend_crawler (stock indicators on product pages)'],
    industryBenchmarks: 'Stockout cost: 4.1% of annual revenue. Overstock cost: 3.2% of revenue. Optimal stock accuracy: 99%+. Back-in-stock notifications convert 10-15% of signups. Multi-location inventory reduces shipping costs by 15-25%. Demand forecasting accuracy target: 85%+.',
    scoringPhilosophy: 'Score based on INVENTORY INTELLIGENCE. No tracking = score 0. Basic Shopify tracking enabled = score 2. Multi-location with alerts and back-in-stock = score 3. Advanced with demand forecasting, automated reordering, and real-time sync = score 4.',
    expertKnowledge: 'Shopify tracks inventory per location (up to 1000 locations on Plus). Inventory policies: "Track quantity" (shows sold out) vs "Continue selling when out of stock". Shopify Flow can automate low stock alerts. Back-in-stock apps (Back In Stock by Swym, Klaviyo) capture demand signal for out-of-stock items. Stocky (by Shopify) handles purchase orders and demand forecasting for POS users. Multi-location fulfillment optimization reduces shipping costs. Inventory turnover ratio should be tracked as a KPI.',
    commonMistakes: 'Assuming inventory is well-managed just because tracking is enabled. Not checking for oversold products (continue selling when out of stock without intention). Ignoring back-in-stock functionality for popular items. Not evaluating inventory across locations.',
    topTools: 'Shopify native inventory, Stocky (Shopify POS), Back In Stock (Swym), Inventory Planner, Skubana/Extensiv, ShipHero, Cin7, TradeGecko/QuickBooks Commerce'
  },

  'UX': {
    prefix: 'UX',
    name: 'UX & Design',
    pageContext: 'All pages — visual hierarchy, typography, color contrast, whitespace, responsive design, interactive elements, micro-interactions, loading states, error states, empty states. Mobile-first evaluation.',
    bestDataSources: ['frontend_crawler (layout analysis, contrast ratios, responsive breakpoints, interactive elements)', 'lighthouse (accessibility affecting UX, performance)', 'ga4 (bounce rate, session duration, pages/session as UX proxies)', 'shopify_admin_api (theme info, customizer settings)'],
    industryBenchmarks: '94% of first impressions are design-related. Visual appeal judged within 50ms. Mobile-first design: 60-75% of e-commerce traffic is mobile. Touch target minimum: 44x44px. Body text minimum: 16px on mobile. Color contrast minimum: 4.5:1 (WCAG AA). Above-the-fold should convey value proposition within 3 seconds.',
    scoringPhilosophy: 'Score based on DESIGN PRINCIPLES and USABILITY. Poor aesthetics, broken layout, unreadable text = score 0-1. Functional but generic template look = score 2. Professional, cohesive design with clear hierarchy = score 3. Custom, brand-aligned design with micro-interactions, animations, and exceptional mobile experience = score 4.',
    expertKnowledge: 'Shopify themes: Dawn (free, minimal, fast), Prestige/Impact (premium, feature-rich), custom themes (highest quality ceiling). OS 2.0 themes enable full section-based customization. Key UX elements: mega menu navigation (for large catalogs), sticky header, breadcrumbs, clear CTAs (high contrast, action verbs), product image zoom, variant selection UX, loading skeleton screens. Mobile-specific: bottom navigation, thumb-zone optimization, swipe gestures, reduced content density. Shopify 2.0 theme architecture enables better UX through sections everywhere.',
    commonMistakes: 'Evaluating UX from screenshots alone without considering interaction patterns. Ignoring mobile UX when most traffic is mobile. Confusing "pretty" with "usable" — conversion-focused UX prioritizes clarity over aesthetics. Not checking error states and edge cases (empty cart, no search results, out of stock).',
    topTools: 'Shopify Theme Editor, PageFly, Shogun, GemPages, Figma (design), Hotjar/Lucky Orange (heatmaps), UserTesting, Maze'
  },

  'SUP': {
    prefix: 'SUP',
    name: 'Customer Support',
    pageContext: 'Sitewide — live chat widget, help center/FAQ, contact page, contact form, phone number, email address. Check footer for support links, floating chat bubble, and support hours visibility.',
    bestDataSources: ['frontend_crawler (chat widgets, contact info, FAQ pages, support links)', 'shopify_admin_api (support apps installed)', 'builtwith (live chat and helpdesk detection)'],
    industryBenchmarks: 'Live chat increases conversion by 20%. Average first response time target: <1 hour (chat), <4 hours (email). 73% prefer live chat over email/phone. Self-service (FAQ/help center) resolves 40% of inquiries. Chatbot handles 60-80% of routine questions. Customer satisfaction target: CSAT >85%, NPS >50.',
    scoringPhilosophy: 'Score based on SUPPORT ACCESSIBILITY and CHANNELS. No visible support contact = score 0 (critical). Email only = score 1-2. Live chat + FAQ + email = score 3. Omnichannel support with chat, FAQ, help center, chatbot, social, and proactive support = score 4.',
    expertKnowledge: 'Gorgias dominates Shopify support (deep integration with order data). Tidio and Zendesk Chat are popular alternatives. Key support channels: live chat (highest satisfaction), email/ticket, phone, social media (Facebook Messenger, Instagram DM), WhatsApp. Self-service: FAQ page, help center (Zendesk Guide, HelpCenter app), chatbot (Tidio, Chatfuel). Proactive support: order tracking notifications, shipping delay alerts, review request after positive interaction. Support hours should be clearly visible. Chat widget should not obstruct mobile navigation.',
    commonMistakes: 'Only checking for chat widget presence without evaluating availability (offline chat is worse than no chat). Ignoring FAQ quality (10 generic questions ≠ comprehensive help center). Not checking mobile chat widget UX (often covers important content). Missing social media as a support channel.',
    topTools: 'Gorgias, Zendesk, Tidio, Freshdesk, Reamaze, Intercom, Crisp, tawk.to, HelpCenter, Richpanel'
  },

  'OFR': {
    prefix: 'OFR',
    name: 'Offers & Incentives',
    pageContext: 'Sitewide — announcement bars, popups, banners, product badges, cart incentives, checkout discount field. Check for welcome offers, exit-intent popups, free shipping bars, bundle deals, loyalty points display.',
    bestDataSources: ['frontend_crawler (banners, popups, badges, announcement bar)', 'shopify_admin_api (discount codes, automatic discounts, price rules)', 'installed apps (popup, bundle, discount apps)'],
    industryBenchmarks: 'Welcome discount captures 5-10% of new visitors. Free shipping threshold increases AOV by 15-25%. Bundle discounts increase AOV by 20-35%. Flash sales drive 2-5x normal traffic. Exit-intent popups recover 3-5% of abandoning visitors. Tiered discounts (spend more, save more) increase AOV by 15-30%.',
    scoringPhilosophy: 'Score based on INCENTIVE STRATEGY sophistication. No offers visible = score 0-1. Basic discount code = score 2. Strategic offers with free shipping bar, bundles, and welcome discount = score 3. Dynamic offers with personalization, tiered incentives, gamification, and A/B tested promotions = score 4.',
    expertKnowledge: 'Shopify discounts: automatic (applied at checkout), manual codes, buy-X-get-Y, free shipping. Shopify Scripts (Plus) enable advanced discounts (line item scripts, shipping scripts). Announcement bar is most visible offer placement. Popup timing matters: 5-10 seconds delay or scroll trigger outperforms immediate. Free shipping progress bar in cart drives AOV. Bundle apps: Shopify Bundles (native), PickyStory, Bold Bundles. Volume discount apps incentivize bulk buying. Gamification (spin wheels, scratch cards) has high engagement but can cheapen brand perception.',
    commonMistakes: 'Over-discounting erodes margins — check if offers are strategic vs desperate. Popup overload (multiple popups on same page = terrible UX). Not checking mobile popup compliance (Google penalizes intrusive interstitials). Ignoring offer segmentation (new vs returning customers should see different offers).',
    topTools: 'Privy, Justuno, OptiMonk, Wheelio, Bold Discounts, Shopify Bundles, PickyStory, Hextom Free Shipping Bar, Ultimate Special Offers, Discount Ninja'
  },

  'BI': {
    prefix: 'BI',
    name: 'BI & Reporting',
    pageContext: 'Backend/admin focused — not visible on storefront. Evaluate through GA4 data availability, Shopify analytics capabilities, and third-party BI tools integration.',
    bestDataSources: ['ga4 (data availability, custom reports, audiences, conversions)', 'shopify_admin_api (analytics apps, Shopify reports, plan level)', 'builtwith (BI and analytics tools)'],
    industryBenchmarks: 'Data-driven retailers outperform peers by 23% in customer acquisition. Real-time dashboards reduce decision time by 60%. Customer segmentation increases marketing ROI by 20-30%. Predictive analytics adoption in e-commerce: 35% (growing rapidly). Key e-commerce KPIs: Revenue, AOV, Conversion Rate, CAC, CLV, ROAS, Repeat Purchase Rate.',
    scoringPhilosophy: 'Score based on DATA-DRIVEN DECISION MAKING capability. No analytics beyond Shopify basic = score 1. GA4 with basic reporting = score 2. Advanced GA4 + Shopify reports + custom dashboards = score 3. Full BI stack with predictive analytics, cohort analysis, and automated reporting = score 4.',
    expertKnowledge: 'Shopify analytics: Basic (all plans), Professional Reports (Shopify plan+), Custom Reports (Advanced+). GA4 provides free funnel visualization, cohort analysis, and predictive audiences. Third-party BI: Triple Whale (DTC-focused), Lifetimely (CLV), Polar Analytics, Google Looker Studio (free dashboards). Key metrics to track: Revenue by channel, AOV trend, Conversion rate by device, Customer acquisition cost by channel, Cohort retention, Product performance (revenue per product, return rate), Inventory turnover.',
    commonMistakes: 'Equating "has GA4" with "has business intelligence". Not checking if Shopify plan includes adequate reporting. Ignoring the gap between data collection and data usage (many stores collect data but never analyze it). Not checking for automated reporting/alerts.',
    topTools: 'Triple Whale, Lifetimely, Polar Analytics, Google Looker Studio, Shopify Reports, BeProfit, OrderMetrics, Glew.io, Daasity'
  },

  'LEG': {
    prefix: 'LEG',
    name: 'Legal & Compliance',
    pageContext: '/policies/* — privacy policy, terms of service, refund policy, shipping policy, cookie consent banner. Check footer for policy links, cookie banner behavior, GDPR/CCPA compliance elements.',
    bestDataSources: ['frontend_crawler (policy pages, cookie banners, consent mechanisms, footer links)', 'shopify_admin_api (store policies, legal pages)', 'lighthouse (cookie/privacy audit elements)'],
    industryBenchmarks: 'GDPR fines can reach 4% of global revenue. CCPA violations: $2,500-7,500 per record. 80% of consumers more likely to buy from privacy-compliant stores. Cookie consent rates average 70-80% with good UX. ADA lawsuits in e-commerce increased 300% in 3 years. Privacy policy should be updated at least annually.',
    scoringPhilosophy: 'Score based on LEGAL COMPLETENESS and COMPLIANCE. Missing policies = score 0 (critical risk). Basic Shopify-generated policies = score 2. Customized policies + cookie consent + accessibility statement = score 3. Full compliance with GDPR, CCPA, ADA, PCI DSS, cookie granular consent, and regular audits = score 4.',
    expertKnowledge: 'Shopify generates template policies (privacy, refund, terms, shipping) but they need customization. GDPR requires: lawful basis for processing, right to erasure, data portability, DPO appointment (if applicable), cookie consent with granular control. CCPA requires: "Do Not Sell My Info" link, privacy notice, opt-out mechanism. Cookie consent: must be opt-in in EU (not pre-checked), must allow granular selection (necessary, analytics, marketing). PCI DSS: Shopify handles PCI compliance for checkout. Accessibility: WCAG 2.1 AA is the standard — check with A11Y features.',
    commonMistakes: 'Assuming Shopify template policies are legally sufficient (they are starting points). Not checking cookie consent mechanism functionality (banner present but non-functional). Ignoring California (CCPA), EU (GDPR), and accessibility laws simultaneously. Not verifying that privacy policy matches actual data practices.',
    topTools: 'Consentmo (GDPR/CCPA), Pandectes (cookie consent), Termly, Iubenda, CookieBot, GDPR/CCPA cookie consent app, Shopify Privacy Policy Generator, AccessiBe/UserWay (accessibility compliance)'
  },

  'CWV': {
    prefix: 'CWV',
    name: 'Core Web Vitals',
    pageContext: 'All pages — measured by Lighthouse/PageSpeed Insights. LCP (Largest Contentful Paint), FID/INP (First Input Delay / Interaction to Next Paint), CLS (Cumulative Layout Shift). These are Google ranking factors.',
    bestDataSources: ['lighthouse (primary — direct CWV measurements)', 'frontend_crawler (resource analysis affecting CWV)', 'ga4 (field CWV data via web-vitals library)'],
    industryBenchmarks: 'Google thresholds — Good: LCP <2.5s, FID <100ms, INP <200ms, CLS <0.1. Needs Improvement: LCP 2.5-4s, FID 100-300ms, CLS 0.1-0.25. Poor: above those. Shopify stores passing all CWV: ~55% (desktop), ~35% (mobile). Top stores: LCP <1.5s, CLS <0.05.',
    scoringPhilosophy: 'Score based on GOOGLE THRESHOLDS directly from Lighthouse data. All green/good = score 4. Mostly good with 1 needs-improvement = score 3. Mixed or needs-improvement = score 2. Red/poor scores = score 0-1. These are objective measurements, not subjective opinions.',
    expertKnowledge: 'LCP optimization: preload hero image, use fetchpriority="high", avoid lazy loading above-fold, optimize server response. FID/INP optimization: minimize main-thread work, break up long tasks, defer non-critical JS. CLS optimization: set explicit width/height on images/video, avoid dynamic content injection above fold, use CSS contain. Shopify-specific: theme choice dramatically impacts CWV (Dawn is optimized, older themes are not). App scripts are the biggest CWV offender. Image format (WebP with fallback) and sizing (responsive images with srcset) are critical.',
    commonMistakes: 'Using lab data (Lighthouse) when field data (CrUX) is available — field data is what Google uses for ranking. Not testing mobile (where CWV typically fails). Blaming Shopify platform when the issue is theme/app related. Not identifying the specific LCP element or CLS-causing element.',
    topTools: 'Google PageSpeed Insights (includes CrUX field data), Lighthouse, Chrome UX Report, Web Vitals Chrome Extension, Search Console (CWV report), web-vitals JS library'
  },

  'ADV': {
    prefix: 'ADV',
    name: 'Advanced E-commerce',
    pageContext: 'Various pages — product pages (customization, pre-orders), collections (advanced filtering), account pages (B2B), cart (subscription). Check for advanced features like AR, product customizer, B2B portal, marketplace.',
    bestDataSources: ['shopify_admin_api (Shopify Plus features, B2B, markets, custom apps)', 'installed apps (advanced functionality)', 'frontend_crawler (advanced features on storefront)', 'builtwith (advanced technology detection)'],
    industryBenchmarks: 'AR increases conversion by 40%. Product customization increases AOV by 30-50%. B2B e-commerce growing 17% YoY. Headless commerce adoption: 25% of enterprise. Pre-orders capture 20-30% of launch revenue. Marketplace model growing 25% annually.',
    scoringPhilosophy: 'Score based on ADVANCED CAPABILITY adoption. Standard Shopify store with no advanced features = score 1-2. Some advanced features (pre-orders, product customizer) = score 3. Full advanced stack with AR, B2B, headless, marketplace, or custom functionality = score 4. Not all stores need all features — evaluate relevance.',
    expertKnowledge: 'Shopify Plus exclusive features: Shopify Scripts (discounts), Launchpad (flash sales), B2B wholesale channel, Shopify Functions, checkout.liquid customization, expansion stores (10 stores). Shopify Markets enables multi-country selling with localized pricing and duties. Hydrogen/Oxygen enable headless commerce. AR: Shopify native AR viewer with 3D models (GLB/USDZ). Pre-orders: apps like Pre-Order Manager, Purple Dot. Product customizer: Bold Product Options, Infinite Options.',
    commonMistakes: 'Penalizing small stores for not having enterprise features. Not checking Shopify plan level (many advanced features are Plus-only). Confusing feature presence with feature quality (AR with bad 3D models = worse than no AR). Evaluating advanced features without considering business relevance.',
    topTools: 'Shopify Plus, Shopify Markets, Hydrogen/Oxygen, Bold Product Options, Pre-Order Manager, Shopify AR, Shopify B2B, Wholesale Club, Jetti (marketplace), Pipefy'
  },

  'AI': {
    prefix: 'AI',
    name: 'AI & Machine Learning',
    pageContext: 'Various pages — product recommendations, search suggestions, chatbots, personalized content, dynamic pricing, predictive analytics. Check for AI-powered features across the storefront.',
    bestDataSources: ['shopify_admin_api (AI apps installed, Shopify Magic features)', 'builtwith (AI/ML technology detection)', 'frontend_crawler (AI-powered widgets, chatbots, recommendation engines)'],
    industryBenchmarks: 'AI product recommendations drive 10-30% of revenue. AI search increases conversion by 15-25%. AI chatbots handle 60-80% of support queries. Dynamic pricing increases margins by 5-10%. AI-generated product descriptions save 80% of content creation time. Personalization increases revenue by 10-15%.',
    scoringPhilosophy: 'Score based on AI INTEGRATION MATURITY. No AI features = score 0-1. Basic AI recommendations (Shopify native) = score 2. Multiple AI touchpoints (search, recommendations, chatbot) = score 3. Advanced AI with personalization, predictive analytics, dynamic pricing, and automated content = score 4.',
    expertKnowledge: 'Shopify Magic: AI product descriptions, email subject lines, FAQ answers (included in all plans). Shopify Sidekick: AI assistant for merchants. Native AI recommendations via Shopify Search & Discovery. Third-party AI: Nosto (personalization platform), Rebuy (smart recommendations), Algolia (AI search), Tidio (AI chatbot), Jasper/Copy.ai (AI content). Dynamic pricing: Prisync, Intelligence Node. Visual AI: ViSenze (visual search), Google Lens integration. AI email: Klaviyo predictive analytics, send time optimization.',
    commonMistakes: 'Equating "has product recommendations" with "uses AI" — basic related products are not AI. Not differentiating between rule-based and ML-based recommendations. Ignoring Shopify native AI features (Magic, Sidekick). Overvaluing chatbots that are just decision trees, not actual AI.',
    topTools: 'Shopify Magic/Sidekick, Nosto, Rebuy, LimeSpot, Algolia, Klevu, Tidio AI, Copy.ai, Jasper, Dynamic Yield, Octane AI'
  },

  'SUS': {
    prefix: 'SUS',
    name: 'Sustainability & Ethics',
    pageContext: 'Various pages — sustainability page, product pages (eco badges, materials), footer (certifications), About page. Check for carbon offset, eco-friendly packaging mentions, ethical sourcing statements.',
    bestDataSources: ['frontend_crawler (sustainability pages, eco badges, certifications, carbon offset)', 'shopify_admin_api (sustainability apps, product metafields)', 'builtwith (sustainability tools)'],
    industryBenchmarks: '73% of consumers willing to pay more for sustainable products. ESG reporting becoming mandatory for large companies. Carbon neutral shipping: offered by 15% of DTC brands (growing). Eco-friendly packaging reduces shipping costs by 10-15%. B Corp certification increases brand trust by 25%. Sustainability communication increases conversion by 5-10%.',
    scoringPhilosophy: 'Score based on SUSTAINABILITY COMMITMENT visibility. No sustainability messaging = score 0-1. Basic mentions of eco-consciousness = score 2. Clear sustainability page with certifications and practices = score 3. Comprehensive sustainability program with carbon offset, ethical sourcing, transparent supply chain, and measurable goals = score 4.',
    expertKnowledge: 'Shopify Planet: carbon-neutral shipping (all plans). EcoCart/Cloverly: carbon offset at checkout. Noissue: eco-friendly branded packaging. B Corp certification process. Key sustainability signals: recycled/sustainable materials, carbon neutral, ethical labor, circular economy (buy-back, repair), transparent supply chain. Product level: eco certifications (GOTS, Fair Trade, FSC), materials disclosure, care/longevity instructions. Greenwashing risk: vague claims without evidence damage trust.',
    commonMistakes: 'Giving high scores for vague sustainability language without specific actions. Not differentiating between greenwashing and genuine sustainability efforts. Ignoring Shopify Planet (free carbon-neutral shipping). Penalizing stores in industries where sustainability is harder (electronics vs fashion).',
    topTools: 'Shopify Planet, EcoCart, Cloverly, Noissue, Good On You (fashion ratings), repack, Loop (circular economy), Tree-Nation'
  },

  'VOC': {
    prefix: 'VOC',
    name: 'Voice Commerce',
    pageContext: 'Technical/structural — check for structured data (speakable schema), voice search optimization, Alexa/Google Home integrations. Voice commerce is primarily about content structure and discovery.',
    bestDataSources: ['frontend_crawler (structured data, schema markup, content structure)', 'shopify_admin_api (apps and integrations)', 'builtwith (voice technology detection)'],
    industryBenchmarks: 'Voice commerce: $40B market by 2024. 27% of global population uses voice search on mobile. Voice search queries are 3-5x longer than text. Featured snippet capture is critical for voice (position 0). 70% of voice search results come from SERP features.',
    scoringPhilosophy: 'Score generously — voice commerce is emerging. No voice optimization = score 1 (not 0, since content may still be voice-accessible). FAQ-style content + good structured data = score 2-3. Active voice commerce integration with Alexa skills or Google Actions = score 4. Most stores realistically score 1-2 here.',
    expertKnowledge: 'Voice search optimization overlaps heavily with SEO: conversational long-tail keywords, FAQ pages with natural language Q&A, speakable schema markup, fast page load (voice assistants prefer fast sites). Shopify structured data helps voice discovery. Featured snippets are the primary voice search result. Voice commerce apps for Shopify are limited — focus on voice SEARCH optimization rather than voice PURCHASING. Smart speaker shopping primarily works for Amazon (Alexa) repeat orders.',
    commonMistakes: 'Scoring 0 when the store has good SEO (which inherently supports voice search). Overweighting voice commerce for small stores (low priority for most). Not recognizing that FAQ pages and conversational content are voice optimization. Expecting dedicated voice commerce apps when SEO optimization serves the same purpose.',
    topTools: 'Schema markup (JSON-LD), FAQ pages, Google Search Console (search performance), Alexa Skills Kit (advanced), Google Actions (advanced)'
  },

  'I18': {
    prefix: 'I18',
    name: 'Internationalization (i18n)',
    pageContext: 'Sitewide — language selector, currency switcher, country/region selector, hreflang tags, localized content, geolocation-based redirects. Check header/footer for locale switcher.',
    bestDataSources: ['shopify_admin_api (Shopify Markets, enabled languages, currencies, domains)', 'frontend_crawler (language selector, hreflang, currency display)', 'builtwith (translation and localization tools)'],
    industryBenchmarks: 'Localized stores see 1.5-3x conversion in target markets. 75% of consumers prefer buying in their native language. Multi-currency support increases international conversion by 30%. Proper hreflang prevents 40% of international SEO issues. Cross-border e-commerce growing 25% YoY.',
    scoringPhilosophy: 'Score based on INTERNATIONAL READINESS. Single language, single currency = score 1-2 (acceptable for domestic-only businesses). Multiple currencies via Shopify Markets = score 3. Full i18n with translations, localized pricing, duties calculation, hreflang, and market-specific content = score 4. Context matters — a local bakery does not need i18n.',
    expertKnowledge: 'Shopify Markets (2022+): centralized international selling with market-specific pricing, domains (subdomains or ccTLDs), and duties/taxes. Shopify Translate & Adapt: native translation management. Third-party translation: Weglot, Langify, LangShop. Multi-currency via Shopify Payments (auto-convert) or manual market pricing. Hreflang tags are critical for international SEO — must be correct to avoid duplicate content penalties. Geolocation recommendations vs forced redirects (redirects hurt UX). Duties & import taxes: Shopify handles at checkout with Markets.',
    commonMistakes: 'Penalizing domestic-only stores for lacking i18n. Not checking actual translation quality (auto-translate can be terrible). Missing hreflang implementation or having incorrect hreflang. Confusing currency conversion (display) with market pricing (strategic). Not checking if duties/taxes are calculated at checkout for international orders.',
    topTools: 'Shopify Markets, Shopify Translate & Adapt, Weglot, Langify, LangShop, Geolocation app (Shopify), Global-E, Flow (for market-specific automation)'
  },

  'API': {
    prefix: 'API',
    name: 'API & Integrations',
    pageContext: 'Backend/technical — not visible on storefront. Evaluate through connected apps, third-party integrations, API usage, webhooks, and automation workflows.',
    bestDataSources: ['shopify_admin_api (installed apps, webhooks, API access scopes)', 'builtwith (third-party integration detection)', 'frontend_crawler (embedded third-party widgets, scripts)'],
    industryBenchmarks: 'Average Shopify store uses 6-12 apps. Top stores integrate 15-25 services. API-first architecture reduces development time by 40%. Webhook-based architecture reduces polling overhead by 90%. iPaaS (integration platform) adoption growing 25% YoY.',
    scoringPhilosophy: 'Score based on INTEGRATION ECOSYSTEM maturity. Few or no integrations = score 1. Essential integrations (email, analytics, reviews) = score 2. Comprehensive integration stack with proper API usage = score 3. Advanced with custom apps, API automation, webhooks, and data sync = score 4.',
    expertKnowledge: 'Shopify API: REST (Admin, Storefront) and GraphQL. Rate limits: 2 requests/second (REST), 1000 cost points/second (GraphQL). Webhooks for real-time event-driven architecture. Key integrations by category: ERP (NetSuite, SAP), 3PL (ShipBob, Fulfillrite), Accounting (Xero, QuickBooks), PIM (Akeneo, Salsify), CDP (Segment, mParticle). Shopify Flow enables no-code automation between apps. Custom apps for unique business logic. Private apps for internal tools. Shopify Functions replace Scripts for checkout customization.',
    commonMistakes: 'Counting apps as "good" without evaluating quality (many apps = potential conflicts and performance issues). Not checking for abandoned/unused apps still installed. Ignoring app performance impact. Not evaluating data flow between systems (integrations should sync, not silo data).',
    topTools: 'Shopify Flow (automation), Zapier, Make (Integromat), Alloy, Mechanic (advanced automation), Shopify CLI (custom apps), Celigo, Pipe17'
  },

  'CRO': {
    prefix: 'CRO',
    name: 'Conversion Rate Optimization',
    pageContext: 'All pages — but primarily product pages, collection pages, cart, and checkout. CRO is about the entire funnel. Check CTAs, form design, social proof placement, urgency elements, A/B testing tools.',
    bestDataSources: ['ga4 (conversion rates by page, funnel analysis, cohort data)', 'frontend_crawler (CTA analysis, form optimization, urgency elements)', 'shopify_admin_api (conversion-focused apps)', 'lighthouse (performance affecting conversion)'],
    industryBenchmarks: 'Average e-commerce conversion rate: 2.5-3%. Top quartile: 5%+. Top decile: 8%+. Mobile conversion: 1.5-2% (desktop 3-4%). Add-to-cart rate: 8-12%. Cart-to-checkout rate: 30-50%. Checkout completion: 45-55%. Each 1% conversion increase = significant revenue lift. A/B testing programs yield 3-5% average uplift per successful test.',
    scoringPhilosophy: 'Score based on CONVERSION OPTIMIZATION EFFORT. No CRO activity = score 0-1. Basic optimizations (clear CTAs, decent page speed) = score 2. Active CRO with A/B testing, funnel analysis, and systematic improvement = score 3. Advanced CRO with personalization, multivariate testing, predictive modeling, and continuous experimentation = score 4.',
    expertKnowledge: 'Conversion funnel stages: Landing → Browse → Product View → Add to Cart → Cart → Checkout → Purchase. Each stage has specific optimization levers. Product page CRO: hero image quality, price visibility, CTA contrast, review count, urgency (low stock, timer), trust badges. Collection page CRO: filter/sort functionality, product card information density, pagination vs infinite scroll. Cart CRO: order summary clarity, free shipping progress, cross-sells, checkout CTA prominence. Key CRO tools on Shopify: Google Optimize (sunset → VWO, Optimizely, Convert.com), heatmaps (Hotjar, Lucky Orange), session recording.',
    commonMistakes: 'Claiming "CRO" based on a single change vs systematic testing program. Using global conversion rate without segment analysis (mobile vs desktop, new vs returning). Not tracking micro-conversions (add to cart, email signup, account creation). Ignoring statistical significance in A/B tests.',
    topTools: 'VWO, Optimizely, Convert.com, Hotjar, Lucky Orange, Google Optimize (legacy), Shopify Analytics, Triple Whale, Nosto (personalization-driven CRO)'
  },

  'OMN': {
    prefix: 'OMN',
    name: 'Omnichannel Experience',
    pageContext: 'Various — store locator, buy-online-pickup-in-store (BOPIS), unified cart across channels, social commerce, POS integration. Check for physical store mentions, channel consistency.',
    bestDataSources: ['shopify_admin_api (POS setup, sales channels, locations, fulfillment)', 'frontend_crawler (store locator, BOPIS options, channel links)', 'builtwith (omnichannel tools)'],
    industryBenchmarks: 'Omnichannel customers spend 4x more than single-channel. BOPIS adoption: 67% of shoppers used in 2023. Unified inventory across channels reduces stockouts by 30%. Omnichannel retention rate: 89% vs 33% single-channel. Social commerce: $1.2T market by 2025.',
    scoringPhilosophy: 'Score based on CHANNEL INTEGRATION depth. Online-only with no channel strategy = score 1-2. Online + social channels = score 2-3. Online + social + in-store (BOPIS, POS) = score 3-4. Fully unified experience with shared cart, inventory, and customer profiles across all channels = score 4. Context matters — pure online DTC brands may not need physical presence.',
    expertKnowledge: 'Shopify POS: unified inventory, customer profiles, and orders across online and physical stores. Sales channels: Online Store, POS, Facebook/Instagram Shop, Google Shopping, TikTok, Amazon, Walmart, eBay. BOPIS/BORIS (buy online return in store) via Shopify POS or apps. Store locator apps: Storemapper, Store Locator. Endless aisle: in-store access to full online catalog. Clienteling: in-store staff can access customer history via POS.',
    commonMistakes: 'Penalizing online-only DTC brands for not having physical stores. Not checking actual channel integration (having a Facebook page ≠ having Facebook Shop). Ignoring inventory synchronization across channels. Treating omnichannel as just "being on multiple platforms" rather than unified experience.',
    topTools: 'Shopify POS, Shopify Channels (Facebook, Instagram, Google, TikTok), Amazon/Walmart marketplace apps, Storemapper, Stocky, Endear (clienteling)'
  },

  'SEC': {
    prefix: 'SEC',
    name: 'Advanced Security & Fraud',
    pageContext: 'Sitewide infrastructure + checkout — SSL configuration, security headers, fraud detection, 2FA, bot protection. Check response headers, checkout security indicators, and admin security features.',
    bestDataSources: ['lighthouse (security audit, HTTPS, mixed content)', 'frontend_crawler (security headers, SSL grade, mixed content warnings)', 'shopify_admin_api (fraud analysis apps, Shopify Protect)', 'builtwith (security tools detected)'],
    industryBenchmarks: 'E-commerce fraud: $48B globally in 2023. Chargeback rate target: <0.65% (Visa threshold: 0.9%). Account takeover attacks up 131% YoY. Bot traffic: 30-40% of e-commerce traffic. 3D Secure reduces fraud by 60-70%. Address verification (AVS) catches 50% of fraud attempts.',
    scoringPhilosophy: 'Score based on SECURITY POSTURE. Shopify provides strong baseline security (PCI DSS Level 1, SSL, Shopify Protect) — minimum score is 2-3. Missing security headers or mixed content = deduct. Active fraud prevention apps = score 3-4. Advanced with custom fraud rules, bot protection, and comprehensive monitoring = score 4.',
    expertKnowledge: 'Shopify security: PCI DSS Level 1 compliant, TLS 1.2+ encryption, Shopify Protect (free chargeback protection for Shop Pay), built-in fraud analysis (risk score). Security headers: HSTS (auto on Shopify), X-Content-Type-Options, X-Frame-Options, CSP (varies by theme/apps). Bot protection: Shopify has basic bot detection. Advanced: Kasada, DataDome, reCAPTCHA. Fraud prevention: Signifyd, NoFraud, Kount. 3D Secure 2.0 via Shopify Payments. Admin security: staff accounts with granular permissions, 2FA, IP allowlisting (Plus).',
    commonMistakes: 'Scoring Shopify stores low on security when the platform handles the hard parts (PCI, SSL, data encryption). Not recognizing that checkout security is entirely Shopify-managed. Confusing store-level security with platform-level security. Ignoring bot traffic as a security concern.',
    topTools: 'Shopify Protect, Signifyd, NoFraud, Kount, reCAPTCHA, Kasada (bot), DataDome (bot), Rewind (backup), ShopSecure, FraudBlock'
  },

  'A11Y': {
    prefix: 'A11Y',
    name: 'Accessibility (WCAG 2.1 AA)',
    pageContext: 'All pages — check color contrast, keyboard navigation, screen reader compatibility, alt text, ARIA labels, focus indicators, form labels, heading hierarchy, skip navigation links.',
    bestDataSources: ['lighthouse (accessibility score and specific violations)', 'frontend_crawler (alt text, ARIA, headings, contrast, form labels)', 'shopify_admin_api (theme accessibility features, image alt text coverage)'],
    industryBenchmarks: 'WCAG 2.1 AA is the legal standard. 15% of global population has a disability. ADA e-commerce lawsuits: 4,000+ in 2023. Accessible stores see 15-20% broader reach. Color contrast minimum: 4.5:1 (text), 3:1 (large text). Keyboard navigability is essential. 71% of disabled users leave websites with barriers.',
    scoringPhilosophy: 'Score based on WCAG 2.1 AA COMPLIANCE. Multiple critical violations = score 0-1. Some violations but functional for assistive tech = score 2. Good compliance with minor issues = score 3. Full WCAG 2.1 AA compliance with accessibility statement = score 4. Lighthouse accessibility score is the primary indicator.',
    expertKnowledge: 'Key WCAG criteria for e-commerce: 1.1.1 (alt text for product images), 1.3.1 (info and relationships — proper headings, labels), 1.4.3 (contrast ratio 4.5:1), 2.1.1 (keyboard accessible), 2.4.7 (focus visible), 3.3.2 (labels for inputs), 4.1.2 (name, role, value for interactive elements). Shopify themes vary: Dawn has good accessibility, older themes often fail. Common issues: missing alt text on decorative images (use alt=""), color-only error indication, inaccessible dropdowns/modals, skip navigation missing, focus trapping in modals. Overlay solutions (AccessiBe, UserWay) are controversial — manual fixes preferred.',
    commonMistakes: 'Relying solely on automated tools (they catch 30-40% of issues). Using accessibility overlays as a complete solution. Not testing with actual keyboard navigation. Ignoring focus order and tab navigation. Not checking product image alt text quality (descriptive, not just "product image").',
    topTools: 'Lighthouse Accessibility, axe DevTools, WAVE, AccessiBe (overlay — controversial), UserWay, accessWidget, EqualWeb, Pa11y, NVDA/VoiceOver (screen readers)'
  },

  'CQ': {
    prefix: 'CQ',
    name: 'Code Quality & Technical Debt',
    pageContext: 'Frontend source code — check page source, JavaScript bundles, CSS organization, Liquid template structure, inline styles, code comments, deprecated APIs.',
    bestDataSources: ['lighthouse (best practices score, deprecated APIs, console errors)', 'frontend_crawler (HTML validation, inline styles, script analysis)', 'shopify_admin_api (theme info, asset analysis)'],
    industryBenchmarks: 'Lighthouse Best Practices score target: >90. Console errors: 0 critical errors. Inline styles: <5% of total styling. JavaScript bundle size: <200KB gzipped for theme. Third-party script count: <15 for good performance. CSS unused: <60% (common issue with large themes).',
    scoringPhilosophy: 'Score based on CODE HEALTH indicators. Multiple errors, deprecated APIs, poor structure = score 0-1. Functional but messy = score 2. Clean, well-organized, minimal errors = score 3. Exemplary code quality with optimized bundles, no errors, and modern practices = score 4.',
    expertKnowledge: 'Shopify Liquid best practices: minimize nested loops, use assign over capture, leverage section rendering API, use responsive image tag (image_url | image_tag). JavaScript: defer non-critical scripts, use ES modules, minimize global scope pollution. Theme architecture: sections > blocks > snippets hierarchy. Asset optimization: CSS/JS minification (built into Shopify for theme assets), image lazy loading, critical CSS inlining. Dawn theme is the reference implementation. Custom themes should follow Shopify theme architecture guidelines. Deprecation warnings: jQuery dependency (still common but being phased out).',
    commonMistakes: 'Evaluating code quality without access to theme source (can only evaluate frontend output). Penalizing for jQuery usage when Shopify itself loads it. Not accounting for app-injected code in quality assessment. Confusing theme code quality with app code quality.',
    topTools: 'Lighthouse Best Practices, Chrome DevTools, Shopify Theme Inspector, Theme Check (Shopify Liquid linter), HTMLHint, ESLint, Shopify CLI'
  },

  'CON': {
    prefix: 'CON',
    name: 'Content & Copywriting',
    pageContext: 'All pages — homepage copy, product descriptions, collection descriptions, blog, about page, FAQ. Check for content quality, brand voice, SEO optimization, readability, and compelling value propositions.',
    bestDataSources: ['frontend_crawler (content analysis, word count, heading structure, readability)', 'shopify_admin_api (blog posts, pages, product descriptions)', 'lighthouse (SEO content checks)'],
    industryBenchmarks: 'Product descriptions 300+ words reduce returns by 20%. Blog content drives 55% more traffic. Landing page copy conversion: clear headline + value prop + CTA. Homepage should communicate value proposition in <5 seconds. FAQ pages reduce support tickets by 30%. Content marketing ROI: 3x more leads than paid advertising.',
    scoringPhilosophy: 'Score based on CONTENT STRATEGY completeness. No meaningful content, placeholder text = score 0-1. Basic product descriptions and pages = score 2. Quality content with SEO optimization, blog, and storytelling = score 3. Comprehensive content strategy with blog, guides, UGC, video, and SEO-optimized copy throughout = score 4.',
    expertKnowledge: 'E-commerce content hierarchy: 1) Product descriptions (most impactful on conversion), 2) Collection pages (SEO + discovery), 3) Homepage (brand story + navigation), 4) Blog (organic traffic + authority), 5) FAQ/Help (support deflection). Product copy formula: benefit-driven headline, feature bullets, emotional story, technical specs, social proof, CTA. SEO content: unique descriptions (not manufacturer copy), long-tail keywords in headings, internal linking between related products/collections. Shopify blogging: native but basic — consider integrating with CMS for content-heavy brands.',
    commonMistakes: 'Evaluating content quantity without quality (1000 products with identical descriptions = poor). Not checking for duplicate/manufacturer descriptions (SEO penalty risk). Ignoring mobile content presentation (truncation, readability). Missing brand voice consistency across pages.',
    topTools: 'Shopify Blog, Yoast SEO, Hemingway Editor, Grammarly, Jasper AI, Copy.ai, Shopify Magic (AI descriptions), Entail (content strategy)'
  },

  'MOB': {
    prefix: 'MOB',
    name: 'Mobile Experience',
    pageContext: 'All pages on mobile viewport (375px-428px width) — responsive design, touch targets, mobile navigation, mobile-specific features, app-like experience. Test on mobile emulation.',
    bestDataSources: ['lighthouse (mobile performance, mobile-specific audits)', 'ga4 (mobile traffic %, mobile conversion rate, mobile bounce rate)', 'frontend_crawler (responsive meta tags, viewport, touch targets, mobile nav)'],
    industryBenchmarks: 'Mobile traffic: 60-75% of e-commerce. Mobile conversion rate: 1.5-2.5% (desktop: 3-4%). Mobile page speed target: <3 seconds. Touch target minimum: 44x44px (Apple) / 48x48px (Google). Mobile-first indexing is Google default. Mobile cart abandonment: 85% (vs 70% desktop).',
    scoringPhilosophy: 'Score based on MOBILE-FIRST QUALITY. Non-responsive or broken mobile layout = score 0-1. Responsive but desktop-adapted = score 2. Mobile-optimized with touch-friendly navigation = score 3. Mobile-first with app-like experience, optimized flows, and mobile-specific features = score 4.',
    expertKnowledge: 'Shopify themes are responsive by default (mobile-friendly). Mobile-specific optimizations: sticky add-to-cart button, bottom navigation bar, swipe-friendly product gallery, collapsible product details (accordions), simplified mobile checkout, thumb-zone design (important actions in bottom 40% of screen). Mobile checkout: Shop Pay is the fastest mobile checkout option. Progressive Web App (PWA): service workers for offline, push notifications, home screen installable. Mobile search: prominent search icon, full-screen search overlay. Mobile content: shorter headlines, scannable bullet points, tap-to-expand details.',
    commonMistakes: 'Only testing mobile on desktop browser emulation (real device testing is different). Ignoring the mobile conversion gap (if mobile converts 50% less than desktop, there are mobile UX issues). Not checking mobile page speed separately (usually much worse than desktop). Treating responsive design as sufficient mobile optimization.',
    topTools: 'Lighthouse (mobile mode), Chrome Mobile Emulator, BrowserStack, Shopify Mobile App, Tapcart (mobile app), Plobal Apps, PageFly (mobile editing)'
  },

  'PI': {
    prefix: 'PI',
    name: 'Product Images & Media',
    pageContext: '/products/* — product image gallery, image zoom, video content, 3D models, image quality, loading performance, alt text. Also check collection pages for thumbnail quality.',
    bestDataSources: ['shopify_admin_api (product images count, alt text, image dimensions)', 'frontend_crawler (image optimization, lazy loading, responsive images, alt text)', 'lighthouse (image performance audit)'],
    industryBenchmarks: 'Products with 5+ images convert 30% higher. Image zoom increases confidence by 25%. Video on product pages increases add-to-cart by 37%. 3D/AR increases conversion by 40%. WebP format reduces image size by 25-34% vs JPEG. Image load time should be <1 second. Alt text coverage should be >95%.',
    scoringPhilosophy: 'Score based on IMAGE STRATEGY and QUALITY. Few/low-quality images = score 0-1. Adequate images (3-4 per product) = score 2. Rich imagery with zoom, multiple angles, and lifestyle shots = score 3. Exceptional with video, 3D/AR, user-generated photos, and optimized performance = score 4.',
    expertKnowledge: 'Shopify image handling: up to 250 images per product, automatic WebP conversion, CDN delivery, responsive image URLs via image_url filter (width, height, crop parameters). Image best practices: white background hero, lifestyle/context shots, scale reference, detail/zoom shots, video. Shopify AR: supports GLB/USDZ 3D model files natively. Image optimization: Shopify auto-serves WebP and handles responsive sizing, but source image quality matters. Lazy loading: should be on all below-fold images. Alt text: every product image needs descriptive alt text for SEO and accessibility. Product video: native Shopify video hosting or YouTube/Vimeo embeds.',
    commonMistakes: 'Counting images without assessing quality (5 bad images ≠ good). Not checking image dimensions (too small = no zoom, too large = slow loading). Ignoring alt text (SEO + accessibility). Not checking mobile image experience (gallery swipe, pinch-to-zoom). Treating video as optional for high-consideration purchases.',
    topTools: 'Shopify native image hosting, TinyIMG, Crush.pics, Product Videos, Angle 3D (3D configurator), Shopify AR, Loox (photo reviews = UGC images)'
  },

  'SPR': {
    prefix: 'SPR',
    name: 'Speed & Performance',
    pageContext: 'All pages — overlaps with PRF and CWV but focused on perceived speed and user-facing performance metrics. Check for loading indicators, skeleton screens, progressive loading, optimistic UI.',
    bestDataSources: ['lighthouse (performance score, speed metrics)', 'frontend_crawler (resource analysis, optimization opportunities)', 'ga4 (page load time metrics)', 'builtwith (performance tools)'],
    industryBenchmarks: 'Same as PRF/CWV benchmarks. Speed Index target: <3.4s. Time to Interactive: <5s on 3G. First Contentful Paint: <1.8s. Total page weight target: <3MB. HTTP requests target: <60.',
    scoringPhilosophy: 'Score based on PERCEIVED and MEASURED SPEED. Use Lighthouse/CWV data as primary evidence. See PRF scoring — these sectors overlap significantly.',
    expertKnowledge: 'See PRF and CWV expertise. Additional focus on perceived performance: skeleton screens during loading, optimistic UI updates, instant navigation (SPA-like), predictive prefetching, above-fold content priority.',
    commonMistakes: 'Same as PRF. Additionally, not differentiating between perceived and actual speed (a skeleton screen makes 3s feel like 1s).',
    topTools: 'Same as PRF and CWV tools.'
  },

  'TRU': {
    prefix: 'TRU',
    name: 'Trust & Credibility',
    pageContext: 'Sitewide — trust badges, security indicators, about page, contact information, physical address, social proof, media mentions, certifications, guarantee badges. Check header, footer, product pages, and checkout.',
    bestDataSources: ['frontend_crawler (trust badges, contact info, about page, certifications, guarantees)', 'shopify_admin_api (store info, contact details, policies)', 'builtwith (trust/security tools)'],
    industryBenchmarks: '17% of cart abandonment is due to trust concerns. Trust badges increase conversion by 42%. Money-back guarantee increases conversion by 10-15%. Visible contact information increases trust by 44%. About page is the 2nd most visited page after homepage. Real customer photos increase trust 3x over stock photos.',
    scoringPhilosophy: 'Score based on TRUST SIGNAL DENSITY and AUTHENTICITY. No trust signals = score 0-1. Basic (SSL badge, policy links) = score 2. Strong trust (reviews, guarantees, clear contact, about story) = score 3. Exceptional (media mentions, certifications, transparent team, video testimonials, verified badges) = score 4.',
    expertKnowledge: 'Trust hierarchy (most to least impactful): 1) Real customer reviews with photos, 2) Money-back guarantee, 3) Clear contact information (phone, email, address), 4) Secure payment badges (Shopify Secure, payment logos), 5) Industry certifications, 6) Media mentions/press, 7) Team/founder story, 8) Social media presence. Shopify provides SSL badge and payment security by default. Trust badge apps: Avada Trust Badges, TrustPulse. Social proof: recent purchase notifications, visitor count, low stock alerts. About page should include: founder story, mission, team photos (real, not stock), location, values.',
    commonMistakes: 'Equating trust badges (stickers) with actual trust (real reviews, real contact info). Ignoring the about page as a trust factor. Not checking if contact information is real and accessible. Counting social proof popups without verifying authenticity.',
    topTools: 'Avada Trust Badges, TrustPulse, Fera.ai (social proof), Judge.me/Yotpo (reviews as trust), McAfee SECURE, Norton Shopping Guarantee, Trustpilot'
  },
};

export function getSectorExpertise(sectorPrefix: string): SectorExpertise | undefined {
  return SECTOR_EXPERTISE[sectorPrefix];
}

export function getSectorExpertiseByName(sectorName: string): SectorExpertise | undefined {
  for (const expertise of Object.values(SECTOR_EXPERTISE)) {
    if (expertise.name === sectorName) return expertise;
  }
  const normalized = sectorName.toLowerCase();
  for (const expertise of Object.values(SECTOR_EXPERTISE)) {
    if (expertise.name.toLowerCase().includes(normalized) || normalized.includes(expertise.name.toLowerCase())) {
      return expertise;
    }
  }
  return undefined;
}

export function buildSectorExpertisePrompt(sectorName: string): string {
  const expertise = getSectorExpertiseByName(sectorName);
  if (!expertise) return '';

  return `
## SECTOR EXPERTISE: ${expertise.name} (${expertise.prefix}-*)

PAGE CONTEXT: ${expertise.pageContext}

BEST DATA SOURCES (in priority order):
${expertise.bestDataSources.map((s, i) => `${i + 1}. ${s}`).join('\n')}

INDUSTRY BENCHMARKS:
${expertise.industryBenchmarks}

SCORING PHILOSOPHY:
${expertise.scoringPhilosophy}

EXPERT KNOWLEDGE:
${expertise.expertKnowledge}

COMMON SCORING MISTAKES TO AVOID:
${expertise.commonMistakes}

TOP TOOLS & APPS TO REFERENCE:
${expertise.topTools}
`;
}

export function buildMultiSectorExpertisePrompt(sectorNames: string[]): string {
  const uniqueSectors = [...new Set(sectorNames)];
  const expertisePrompts = uniqueSectors
    .map(name => buildSectorExpertisePrompt(name))
    .filter(p => p.length > 0);

  if (expertisePrompts.length === 0) return '';

  return `
=== PHD-LEVEL SECTOR EXPERTISE ===
Use the following deep domain knowledge when scoring features. This represents best-in-class understanding of each sector in e-commerce.

${expertisePrompts.join('\n---\n')}
=== END SECTOR EXPERTISE ===`;
}

export function getPageContextForFeature(featureId: string): { checkedUrl: string; evidenceMethod: string } {
  const prefix = featureId.split('-')[0];
  const urlMap: Record<string, { checkedUrl: string; evidenceMethod: string }> = {
    'CHK': { checkedUrl: '/checkout', evidenceMethod: 'shopify_admin_api' },
    'DEL': { checkedUrl: '/checkout (shipping) + /policies/shipping-policy', evidenceMethod: 'shopify_admin_api' },
    'CRT': { checkedUrl: '/cart', evidenceMethod: 'frontend_crawler' },
    'TYP': { checkedUrl: '/thank-you (order confirmation)', evidenceMethod: 'shopify_admin_api' },
    'MER': { checkedUrl: '/products/* + /collections/*', evidenceMethod: 'shopify_admin_api' },
    'PRD': { checkedUrl: '/products/*', evidenceMethod: 'shopify_admin_api' },
    'COL': { checkedUrl: '/collections/*', evidenceMethod: 'frontend_crawler' },
    'SEO': { checkedUrl: 'all pages (meta tags, structured data)', evidenceMethod: 'lighthouse' },
    'CWV': { checkedUrl: 'all pages (mobile priority)', evidenceMethod: 'lighthouse' },
    'PRF': { checkedUrl: 'homepage + product pages', evidenceMethod: 'lighthouse' },
    'SPR': { checkedUrl: 'homepage + product pages', evidenceMethod: 'lighthouse' },
    'A11Y': { checkedUrl: 'all pages', evidenceMethod: 'lighthouse' },
    'UX': { checkedUrl: 'all pages (mobile-first)', evidenceMethod: 'frontend_crawler' },
    'CX': { checkedUrl: 'all pages (full journey)', evidenceMethod: 'frontend_crawler' },
    'MOB': { checkedUrl: 'all pages (mobile viewport)', evidenceMethod: 'lighthouse' },
    'SRV': { checkedUrl: 'infrastructure (headers, SSL, CDN)', evidenceMethod: 'lighthouse' },
    'SEC': { checkedUrl: 'infrastructure (headers, security)', evidenceMethod: 'lighthouse' },
    'MET': { checkedUrl: 'all pages (tracking scripts)', evidenceMethod: 'ga4_api' },
    'BI': { checkedUrl: 'backend analytics', evidenceMethod: 'ga4_api' },
    'CRO': { checkedUrl: 'all pages (conversion funnel)', evidenceMethod: 'ga4_api' },
    'PAD': { checkedUrl: 'all pages (ad pixels)', evidenceMethod: 'ga4_api' },
    'RET': { checkedUrl: '/account + sitewide (loyalty)', evidenceMethod: 'shopify_admin_api' },
    'CRM': { checkedUrl: 'sitewide (email capture, popups)', evidenceMethod: 'builtwith' },
    'REV': { checkedUrl: '/products/* (review widgets)', evidenceMethod: 'frontend_crawler' },
    'SOC': { checkedUrl: 'homepage + footer (social links)', evidenceMethod: 'frontend_crawler' },
    'SUP': { checkedUrl: 'sitewide (chat widget, contact page)', evidenceMethod: 'frontend_crawler' },
    'OFR': { checkedUrl: 'sitewide (banners, popups, badges)', evidenceMethod: 'frontend_crawler' },
    'INV': { checkedUrl: 'backend + product pages (stock status)', evidenceMethod: 'shopify_admin_api' },
    'SRC': { checkedUrl: '/search + search overlay', evidenceMethod: 'frontend_crawler' },
    'LEG': { checkedUrl: '/policies/* + footer (cookie banner)', evidenceMethod: 'frontend_crawler' },
    'CON': { checkedUrl: 'all pages (copy quality)', evidenceMethod: 'frontend_crawler' },
    'PI': { checkedUrl: '/products/* (image gallery)', evidenceMethod: 'shopify_admin_api' },
    'TRU': { checkedUrl: 'sitewide (trust signals)', evidenceMethod: 'frontend_crawler' },
    'ADV': { checkedUrl: 'various (advanced features)', evidenceMethod: 'shopify_admin_api' },
    'AI': { checkedUrl: 'various (AI features)', evidenceMethod: 'builtwith' },
    'SUS': { checkedUrl: 'sustainability page + product pages', evidenceMethod: 'frontend_crawler' },
    'VOC': { checkedUrl: 'structured data + content', evidenceMethod: 'frontend_crawler' },
    'I18': { checkedUrl: 'all pages (language/currency)', evidenceMethod: 'shopify_admin_api' },
    'API': { checkedUrl: 'backend (integrations)', evidenceMethod: 'shopify_admin_api' },
    'OMN': { checkedUrl: 'various (channels)', evidenceMethod: 'shopify_admin_api' },
    'CQ': { checkedUrl: 'page source (code quality)', evidenceMethod: 'lighthouse' },
    'EM': { checkedUrl: 'sitewide (email capture)', evidenceMethod: 'builtwith' },
    'PAY': { checkedUrl: '/checkout (payment step)', evidenceMethod: 'shopify_admin_api' },
  };
  return urlMap[prefix] || { checkedUrl: 'sitewide', evidenceMethod: 'ai_analysis' };
}
