export interface CrawlData {
  url: string;
  crawledAt: string;
  pages: CrawlPageData[];
  homeHtml?: string;
  allPagesHtml?: string;
  siteWide: {
    hasNavigation: boolean;
    hasStickyHeader: boolean;
    hasFooter: boolean;
    hasBreadcrumbs: boolean;
    hasCookieConsent: boolean;
    hasSearchBar: boolean;
    hasLiveChat: boolean;
    hasSocialLinks: boolean;
    hasNewsletter: boolean;
    hasLoginLink: boolean;
    hasCartIcon: boolean;
    hasWishlistIcon: boolean;
    hasLanguageSelector: boolean;
    hasCurrencySelector: boolean;
    hasAccessibilityWidget: boolean;
    hasMobileMenu: boolean;
    hasSkipNavigation: boolean;
    hasBackToTop: boolean;
    hasLazyLoading: boolean;
    hasResponsiveImages: boolean;
    hasWebPImages: boolean;
    hasMinifiedAssets: boolean;
    hasFavicon: boolean;
    hasOpenGraph: boolean;
    hasTwitterCard: boolean;
    hasCanonicalTag: boolean;
    hasHreflangTags: boolean;
    hasSchemaMarkup: boolean;
    hasRobotsTxt: boolean;
    hasSitemap: boolean;
    hasSsl: boolean;
    formCount: number;
    imageCount: number;
    imagesWithAlt: number;
    linkCount: number;
    externalLinks: number;
    headingStructure: { h1: number; h2: number; h3: number };
    metaTitle: string;
    metaDescription: string;
    loadedFonts: string[];
    cssFiles: number;
    jsFiles: number;
    iframeCount: number;
    videoCount: number;
  };
}

export interface CrawlPageData {
  url: string;
  pageType: 'home' | 'product' | 'collection' | 'cart' | 'search' | 'about' | 'contact' | 'other';
  statusCode: number;
  title: string;
  elements: PageElements;
}

export interface PageElements {
  hasHeroSection: boolean;
  hasTrustBadges: boolean;
  hasTestimonials: boolean;
  hasFAQ: boolean;
  hasProductGrid: boolean;
  hasFilters: boolean;
  hasSorting: boolean;
  hasPagination: boolean;
  hasQuickView: boolean;
  hasCompareButton: boolean;
  hasAddToCart: boolean;
  hasBuyNow: boolean;
  hasQuantitySelector: boolean;
  hasVariantSelector: boolean;
  hasProductImages: boolean;
  hasImageZoom: boolean;
  hasProductDescription: boolean;
  hasProductReviews: boolean;
  hasRelatedProducts: boolean;
  hasRecentlyViewed: boolean;
  hasSizeGuide: boolean;
  hasDeliveryInfo: boolean;
  hasReturnInfo: boolean;
  hasShareButtons: boolean;
  hasProgressBar: boolean;
  hasCountdownTimer: boolean;
  hasStockIndicator: boolean;
  hasPriceDisplay: boolean;
  hasComparePrice: boolean;
  hasSavingsDisplay: boolean;
  hasPromoBanner: boolean;
  hasExitPopup: boolean;
  hasNewsletterPopup: boolean;
  hasUpsellSection: boolean;
  hasCrossSellSection: boolean;
  hasBundleOffer: boolean;
}

async function fetchPageHTML(url: string): Promise<{ html: string; statusCode: number } | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: controller.signal,
      redirect: 'follow',
    });
    clearTimeout(timeout);
    const html = await response.text();
    return { html, statusCode: response.status };
  } catch (err: any) {
    console.error(`Failed to fetch ${url}:`, err.message);
    return null;
  }
}

function detectElement(html: string, patterns: (string | RegExp)[]): boolean {
  const lower = html.toLowerCase();
  for (const p of patterns) {
    if (typeof p === 'string') {
      if (lower.includes(p.toLowerCase())) return true;
    } else {
      if (p.test(html)) return true;
    }
  }
  return false;
}

function countMatches(html: string, pattern: RegExp): number {
  return (html.match(pattern) || []).length;
}

function extractMeta(html: string, name: string): string {
  const patterns = [
    new RegExp(`<meta[^>]*name=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i'),
    new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*name=["']${name}["']`, 'i'),
    new RegExp(`<meta[^>]*property=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i'),
    new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*property=["']${name}["']`, 'i'),
  ];
  for (const p of patterns) {
    const match = html.match(p);
    if (match?.[1]) return match[1];
  }
  return '';
}

function analyzePageElements(html: string): PageElements {
  return {
    hasHeroSection: detectElement(html, ['hero', 'banner-hero', 'hero-banner', 'hero-section', 'slideshow', 'main-banner']),
    hasTrustBadges: detectElement(html, ['trust-badge', 'trust-seal', 'secure-badge', 'security-badge', 'payment-icons', 'ssl-badge', 'mcafee', 'norton', 'truste']),
    hasTestimonials: detectElement(html, ['testimonial', 'customer-review', 'review-widget', 'reviews-section', 'stamped-reviews', 'yotpo', 'judge-me', 'loox']),
    hasFAQ: detectElement(html, ['faq', 'frequently-asked', 'accordion-faq', /class=["'][^"']*faq/i]),
    hasProductGrid: detectElement(html, ['product-grid', 'product-list', 'collection-products', 'product-card', /class=["'][^"']*products/i]),
    hasFilters: detectElement(html, ['facet', 'filter-group', 'product-filter', 'collection-filter', 'sidebar-filter', /class=["'][^"']*filter/i]),
    hasSorting: detectElement(html, ['sort-by', 'sortby', 'sort-select', /name=["']sort/i]),
    hasPagination: detectElement(html, ['pagination', 'page-numbers', /class=["'][^"']*pagina/i, 'load-more', 'infinite-scroll']),
    hasQuickView: detectElement(html, ['quick-view', 'quickview', 'quick-shop', 'quickshop']),
    hasCompareButton: detectElement(html, ['compare', 'add-to-compare', 'compare-product']),
    hasAddToCart: detectElement(html, ['add-to-cart', 'addtocart', 'add_to_cart', /type=["']submit["'][^>]*cart/i, 'btn-cart']),
    hasBuyNow: detectElement(html, ['buy-now', 'buynow', 'buy-it-now', 'shopify-payment-button', 'dynamic-checkout']),
    hasQuantitySelector: detectElement(html, ['quantity', 'qty', /class=["'][^"']*quantity/i, 'quantity-selector']),
    hasVariantSelector: detectElement(html, ['variant', 'option-selector', 'swatch', /class=["'][^"']*variant/i, 'product-form__input']),
    hasProductImages: detectElement(html, ['product-image', 'product-photo', 'product-media', /class=["'][^"']*product.*image/i]),
    hasImageZoom: detectElement(html, ['zoom', 'magnify', 'loupe', 'zoomable', 'drift-zoom', 'image-zoom']),
    hasProductDescription: detectElement(html, ['product-description', 'product-details', /class=["'][^"']*description/i, 'tab-description']),
    hasProductReviews: detectElement(html, ['product-reviews', 'review-form', 'write-review', 'spr-reviews', 'stamped-main-widget', 'yotpo-main']),
    hasRelatedProducts: detectElement(html, ['related-products', 'you-may-also', 'recommendations', 'also-like', 'product-recommendations']),
    hasRecentlyViewed: detectElement(html, ['recently-viewed', 'recent-products', 'recently_viewed', 'viewed-products']),
    hasSizeGuide: detectElement(html, ['size-guide', 'size-chart', 'sizing', 'fit-guide']),
    hasDeliveryInfo: detectElement(html, ['delivery-info', 'shipping-info', 'delivery-returns', 'shipping-detail', 'free-shipping']),
    hasReturnInfo: detectElement(html, ['return-policy', 'returns-info', 'return-exchange', 'refund-policy']),
    hasShareButtons: detectElement(html, ['share-button', 'social-share', 'sharing-button', 'addthis', 'sharethis', 'share-links']),
    hasProgressBar: detectElement(html, ['progress-bar', 'checkout-progress', 'step-indicator', 'breadcrumb-checkout']),
    hasCountdownTimer: detectElement(html, ['countdown', 'timer', 'hurry', 'limited-time', /class=["'][^"']*countdown/i]),
    hasStockIndicator: detectElement(html, ['stock', 'in-stock', 'out-of-stock', 'low-stock', 'inventory', 'availability']),
    hasPriceDisplay: detectElement(html, ['price', /class=["'][^"']*price/i, 'product-price', 'money']),
    hasComparePrice: detectElement(html, ['compare-price', 'was-price', 'original-price', 'compare-at', 'price--on-sale']),
    hasSavingsDisplay: detectElement(html, ['savings', 'save-amount', 'discount-amount', 'you-save', 'sale-badge', 'price-badge']),
    hasPromoBanner: detectElement(html, ['promo-banner', 'announcement-bar', 'promo-bar', 'top-banner', 'announcement', 'promo-strip']),
    hasExitPopup: detectElement(html, ['exit-popup', 'exit-intent', 'exit-overlay', 'leaving-popup', 'wheelio', 'spin-wheel']),
    hasNewsletterPopup: detectElement(html, ['newsletter-popup', 'popup-newsletter', 'subscribe-popup', 'email-popup', 'popup-modal']),
    hasUpsellSection: detectElement(html, ['upsell', 'up-sell', 'upgrade', 'frequently-bought', 'bought-together']),
    hasCrossSellSection: detectElement(html, ['cross-sell', 'crosssell', 'you-might-like', 'customers-also', 'complement']),
    hasBundleOffer: detectElement(html, ['bundle', 'bundle-deal', 'bundle-offer', 'product-bundle', 'bundle-builder']),
  };
}

function analyzeSiteWide(html: string) {
  const imgTags = countMatches(html, /<img\b/gi);
  const imgWithAlt = countMatches(html, /<img\b[^>]*alt=["'][^"']+["']/gi);

  return {
    hasNavigation: detectElement(html, ['<nav', /role=["']navigation["']/i, 'main-nav', 'site-nav', 'primary-nav']),
    hasStickyHeader: detectElement(html, ['sticky-header', 'fixed-header', /class=["'][^"']*sticky/i, /position:\s*fixed/i, /position:\s*sticky/i]),
    hasFooter: detectElement(html, ['<footer', 'site-footer', 'main-footer']),
    hasBreadcrumbs: detectElement(html, ['breadcrumb', 'breadcrumbs', /class=["'][^"']*breadcrumb/i]),
    hasCookieConsent: detectElement(html, ['cookie-consent', 'cookie-banner', 'cookie-notice', 'gdpr', 'cookie-policy', 'cookieconsent', 'cc-banner']),
    hasSearchBar: detectElement(html, [/type=["']search["']/i, 'search-form', 'search-bar', 'site-search', /name=["']q["']/i, /name=["']query["']/i]),
    hasLiveChat: detectElement(html, ['live-chat', 'chat-widget', 'intercom', 'zendesk', 'drift', 'tidio', 'tawk', 'crisp', 'gorgias', 'freshchat', 'olark']),
    hasSocialLinks: detectElement(html, ['social-link', 'social-media', 'facebook.com', 'twitter.com', 'instagram.com', 'linkedin.com', 'x.com']),
    hasNewsletter: detectElement(html, ['newsletter', 'subscribe', 'signup-form', 'email-signup', 'mailing-list']),
    hasLoginLink: detectElement(html, ['/account', '/login', 'sign-in', 'log-in', 'my-account']),
    hasCartIcon: detectElement(html, ['cart-icon', 'cart-link', '/cart', 'mini-cart', 'cart-count', 'cart-toggle']),
    hasWishlistIcon: detectElement(html, ['wishlist', 'wish-list', 'favorites', 'save-for-later']),
    hasLanguageSelector: detectElement(html, ['language-selector', 'lang-selector', 'locale-selector', 'weglot', 'langify', /hreflang/i]),
    hasCurrencySelector: detectElement(html, ['currency-selector', 'currency-picker', 'currency-converter', 'money-format']),
    hasAccessibilityWidget: detectElement(html, ['accessibility-widget', 'ada-widget', 'accessibe', 'userway', 'audioeye', 'accessibilitywidget']),
    hasMobileMenu: detectElement(html, ['mobile-menu', 'hamburger', 'mobile-nav', 'drawer-menu', 'menu-toggle', /class=["'][^"']*burger/i]),
    hasSkipNavigation: detectElement(html, ['skip-nav', 'skip-to-content', 'skip-link', 'skip-to-main']),
    hasBackToTop: detectElement(html, ['back-to-top', 'scroll-to-top', 'to-top', 'scrolltop']),
    hasLazyLoading: detectElement(html, ['loading="lazy"', 'lazyload', 'lazy-load', 'data-src', 'lazysizes']),
    hasResponsiveImages: detectElement(html, ['srcset', 'sizes=', '<picture', /srcset=["']/i]),
    hasWebPImages: detectElement(html, ['.webp', 'image/webp']),
    hasMinifiedAssets: !detectElement(html, [/\/[a-z]+\.js\b(?!.*\.min)/i]),
    hasFavicon: detectElement(html, ['favicon', /rel=["']icon["']/i, /rel=["']shortcut icon["']/i]),
    hasOpenGraph: detectElement(html, [/property=["']og:/i]),
    hasTwitterCard: detectElement(html, [/name=["']twitter:/i]),
    hasCanonicalTag: detectElement(html, [/rel=["']canonical["']/i]),
    hasHreflangTags: detectElement(html, [/hreflang/i]),
    hasSchemaMarkup: detectElement(html, ['application/ld+json', 'itemtype=', 'itemprop=', 'vocab="http://schema.org']),
    hasRobotsTxt: true,
    hasSitemap: true,
    hasSsl: true,
    formCount: countMatches(html, /<form\b/gi),
    imageCount: imgTags,
    imagesWithAlt: imgWithAlt,
    linkCount: countMatches(html, /<a\b/gi),
    externalLinks: countMatches(html, /<a\b[^>]*href=["']https?:\/\/(?!.*(?:shopify|myshopify))[^"']*["']/gi),
    headingStructure: {
      h1: countMatches(html, /<h1\b/gi),
      h2: countMatches(html, /<h2\b/gi),
      h3: countMatches(html, /<h3\b/gi),
    },
    metaTitle: extractMeta(html, 'title') || (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || ''),
    metaDescription: extractMeta(html, 'description'),
    loadedFonts: Array.from(new Set<string>(
      (html.match(/fonts\.googleapis\.com[^"']*/gi) || [] as string[])
        .concat(html.match(/font-family:\s*["']?([^;"']+)/gi) || [] as string[])
    )).slice(0, 10),
    cssFiles: countMatches(html, /<link[^>]*rel=["']stylesheet["']/gi),
    jsFiles: countMatches(html, /<script[^>]*src=/gi),
    iframeCount: countMatches(html, /<iframe\b/gi),
    videoCount: countMatches(html, /<video\b/gi) + countMatches(html, /youtube\.com|vimeo\.com|wistia\.com/gi),
  };
}

function guessPageType(url: string, html: string): CrawlPageData['pageType'] {
  const path = url.toLowerCase();
  if (path.endsWith('/') || path.match(/\.(com|co\.za|co\.uk|net|org|io)$/)) return 'home';
  if (path.includes('/product') || path.includes('/p/')) return 'product';
  if (path.includes('/collection') || path.includes('/category') || path.includes('/shop')) return 'collection';
  if (path.includes('/cart') || path.includes('/basket')) return 'cart';
  if (path.includes('/search') || path.includes('?q=')) return 'search';
  if (path.includes('/about') || path.includes('/story')) return 'about';
  if (path.includes('/contact') || path.includes('/support')) return 'contact';
  return 'other';
}

export async function crawlSite(baseUrl: string): Promise<CrawlData | null> {
  try {
    const normalizedUrl = baseUrl.startsWith('http') ? baseUrl : `https://${baseUrl}`;
    const homeResult = await fetchPageHTML(normalizedUrl);
    if (!homeResult) return null;

    const siteWide = analyzeSiteWide(homeResult.html);
    const homeElements = analyzePageElements(homeResult.html);

    const pages: CrawlPageData[] = [{
      url: normalizedUrl,
      pageType: 'home',
      statusCode: homeResult.statusCode,
      title: siteWide.metaTitle,
      elements: homeElements,
    }];

    const allHtmlParts: string[] = [homeResult.html];

    const internalLinks = extractInternalLinks(homeResult.html, normalizedUrl);
    const pagesToCrawl = selectKeyPages(internalLinks, normalizedUrl);

    for (const pageUrl of pagesToCrawl.slice(0, 4)) {
      try {
        const pageResult = await fetchPageHTML(pageUrl);
        if (pageResult) {
          allHtmlParts.push(pageResult.html);
          const pageElements = analyzePageElements(pageResult.html);
          const pageType = guessPageType(pageUrl, pageResult.html);
          const title = (pageResult.html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || '').trim();
          pages.push({
            url: pageUrl,
            pageType,
            statusCode: pageResult.statusCode,
            title,
            elements: pageElements,
          });
        }
      } catch (err: any) {
        console.warn(`Failed to crawl ${pageUrl}:`, err.message);
      }
    }

    try {
      const robotsUrl = new URL('/robots.txt', normalizedUrl).toString();
      const robotsResp = await fetch(robotsUrl, { signal: AbortSignal.timeout(5000) });
      siteWide.hasRobotsTxt = robotsResp.ok;
    } catch { siteWide.hasRobotsTxt = false; }

    try {
      const sitemapUrl = new URL('/sitemap.xml', normalizedUrl).toString();
      const sitemapResp = await fetch(sitemapUrl, { signal: AbortSignal.timeout(5000) });
      siteWide.hasSitemap = sitemapResp.ok;
    } catch { siteWide.hasSitemap = false; }

    siteWide.hasSsl = normalizedUrl.startsWith('https');

    return {
      url: normalizedUrl,
      crawledAt: new Date().toISOString(),
      pages,
      homeHtml: homeResult.html,
      allPagesHtml: allHtmlParts.join('\n'),
      siteWide,
    };
  } catch (err: any) {
    console.error('Site crawl failed:', err.message);
    return null;
  }
}

function extractInternalLinks(html: string, baseUrl: string): string[] {
  const base = new URL(baseUrl);
  const linkRegex = /href=["']([^"'#]+)["']/gi;
  const links = new Set<string>();
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    try {
      const href = match[1];
      if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) continue;
      const resolved = new URL(href, baseUrl);
      if (resolved.hostname === base.hostname) {
        links.add(resolved.origin + resolved.pathname);
      }
    } catch {}
  }
  return Array.from(links);
}

function selectKeyPages(links: string[], baseUrl: string): string[] {
  const selected: string[] = [];
  const priorities = ['/collections', '/products/', '/shop', '/cart', '/search', '/about', '/contact', '/pages/'];
  for (const priority of priorities) {
    const match = links.find(l => l.includes(priority) && l !== baseUrl);
    if (match && !selected.includes(match)) {
      selected.push(match);
    }
  }
  return selected;
}

export interface FrontendCrawlAutoScoreResult {
  featureId: string;
  score: number;
  maxScore: number;
  confidence: 'high' | 'medium' | 'low';
  source: 'frontend_crawl';
  evidence: string;
  rawData?: Record<string, any>;
  autoScored: boolean;
}

function boolScore(value: boolean, desc: string): { score: number; evidence: string } {
  return { score: value ? 4 : 0, evidence: value ? `${desc} detected` : `${desc} not detected` };
}

function anyPageHas(data: CrawlData, key: keyof PageElements): boolean {
  return data.pages.some(p => p.elements[key]);
}

function productPage(data: CrawlData): CrawlPageData | undefined {
  return data.pages.find(p => p.pageType === 'product');
}

function collectionPage(data: CrawlData): CrawlPageData | undefined {
  return data.pages.find(p => p.pageType === 'collection');
}

function getAllHtml(data: CrawlData): string {
  return data.allPagesHtml || '';
}

function getHomeHtml(data: CrawlData): string {
  return data.homeHtml || '';
}

function htmlHas(html: string, patterns: (string | RegExp)[]): boolean {
  return detectElement(html, patterns);
}

function makeScore(featureId: string, detected: boolean, label: string, confidence: 'high' | 'medium' | 'low' = 'medium'): FrontendCrawlAutoScoreResult {
  const { score, evidence } = boolScore(detected, label);
  return { featureId, score, maxScore: 4, confidence, source: 'frontend_crawl', evidence, autoScored: true };
}

const CRAWL_FEATURE_SCORERS: Record<string, (data: CrawlData) => FrontendCrawlAutoScoreResult> = {

  'UX-002': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasNavigation, 'Main navigation');
    return { featureId: 'UX-002', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-003': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasStickyHeader, 'Sticky header');
    return { featureId: 'UX-003', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-004': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasBreadcrumbs, 'Breadcrumbs');
    return { featureId: 'UX-004', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-005': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasFooter, 'Footer');
    return { featureId: 'UX-005', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-006': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasMobileMenu, 'Mobile menu/hamburger');
    return { featureId: 'UX-006', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-007': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasBackToTop, 'Back-to-top button');
    return { featureId: 'UX-007', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-008': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasSkipNavigation, 'Skip navigation link');
    return { featureId: 'UX-008', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-009': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasFavicon, 'Favicon');
    return { featureId: 'UX-009', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-010': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasCookieConsent, 'Cookie consent banner');
    return { featureId: 'UX-010', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'UX-011': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasAccessibilityWidget, 'Accessibility widget');
    return { featureId: 'UX-011', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SPR-001': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasSearchBar, 'Search bar');
    return { featureId: 'SPR-001', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SPR-002': (data) => {
    const hasFilters = anyPageHas(data, 'hasFilters');
    const { score, evidence } = boolScore(hasFilters, 'Product filters');
    return { featureId: 'SPR-002', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SPR-003': (data) => {
    const hasSorting = anyPageHas(data, 'hasSorting');
    const { score, evidence } = boolScore(hasSorting, 'Product sorting');
    return { featureId: 'SPR-003', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SPR-004': (data) => {
    const hasPagination = anyPageHas(data, 'hasPagination');
    const { score, evidence } = boolScore(hasPagination, 'Pagination/infinite scroll');
    return { featureId: 'SPR-004', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SPR-005': (data) => {
    const hasQuickView = anyPageHas(data, 'hasQuickView');
    const { score, evidence } = boolScore(hasQuickView, 'Quick view');
    return { featureId: 'SPR-005', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-001': (data) => {
    const pp = productPage(data);
    const has = pp?.elements.hasProductImages ?? anyPageHas(data, 'hasProductImages');
    const { score, evidence } = boolScore(has, 'Product images');
    return { featureId: 'MER-001', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-004': (data) => {
    const pp = productPage(data);
    const has = pp?.elements.hasImageZoom ?? false;
    const { score, evidence } = boolScore(has, 'Image zoom');
    return { featureId: 'MER-004', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-007': (data) => {
    const pp = productPage(data);
    const has = pp?.elements.hasVariantSelector ?? anyPageHas(data, 'hasVariantSelector');
    const { score, evidence } = boolScore(has, 'Variant/size selector');
    return { featureId: 'MER-007', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-008': (data) => {
    const pp = productPage(data);
    const has = pp?.elements.hasPriceDisplay ?? anyPageHas(data, 'hasPriceDisplay');
    const { score, evidence } = boolScore(has, 'Price display');
    return { featureId: 'MER-008', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-009': (data) => {
    const has = anyPageHas(data, 'hasComparePrice');
    const { score, evidence } = boolScore(has, 'Compare-at price / sale price');
    return { featureId: 'MER-009', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-010': (data) => {
    const has = anyPageHas(data, 'hasStockIndicator');
    const { score, evidence } = boolScore(has, 'Stock/availability indicator');
    return { featureId: 'MER-010', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-014': (data) => {
    const has = anyPageHas(data, 'hasSizeGuide');
    const { score, evidence } = boolScore(has, 'Size guide');
    return { featureId: 'MER-014', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-015': (data) => {
    const has = anyPageHas(data, 'hasRelatedProducts');
    const { score, evidence } = boolScore(has, 'Related products');
    return { featureId: 'MER-015', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-016': (data) => {
    const has = anyPageHas(data, 'hasRecentlyViewed');
    const { score, evidence } = boolScore(has, 'Recently viewed products');
    return { featureId: 'MER-016', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-019': (data) => {
    const has = anyPageHas(data, 'hasProductReviews');
    const { score, evidence } = boolScore(has, 'Product reviews section');
    return { featureId: 'MER-019', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'MER-020': (data) => {
    const has = anyPageHas(data, 'hasShareButtons');
    const { score, evidence } = boolScore(has, 'Social sharing buttons');
    return { featureId: 'MER-020', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CHK-001': (data) => {
    const has = anyPageHas(data, 'hasAddToCart');
    const { score, evidence } = boolScore(has, 'Add to cart button');
    return { featureId: 'CHK-001', score, maxScore: 4, confidence: 'low', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CHK-005': (data) => {
    const has = anyPageHas(data, 'hasBuyNow');
    const { score, evidence } = boolScore(has, 'Buy Now / Express checkout button');
    return { featureId: 'CHK-005', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CON-001': (data) => {
    const has = anyPageHas(data, 'hasTestimonials') || anyPageHas(data, 'hasProductReviews');
    const { score, evidence } = boolScore(has, 'Reviews/testimonials');
    return { featureId: 'CON-001', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CON-002': (data) => {
    const has = anyPageHas(data, 'hasTrustBadges');
    const { score, evidence } = boolScore(has, 'Trust badges/seals');
    return { featureId: 'CON-002', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CON-003': (data) => {
    const has = anyPageHas(data, 'hasCountdownTimer') || anyPageHas(data, 'hasStockIndicator');
    const { score, evidence } = boolScore(has, 'Urgency/scarcity indicators');
    return { featureId: 'CON-003', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CX-002': (data) => {
    const has = anyPageHas(data, 'hasFAQ');
    const { score, evidence } = boolScore(has, 'FAQ section');
    return { featureId: 'CX-002', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CX-003': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasLiveChat, 'Live chat widget');
    return { featureId: 'CX-003', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CX-005': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasNewsletter, 'Newsletter signup');
    return { featureId: 'CX-005', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CX-006': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasSocialLinks, 'Social media links');
    return { featureId: 'CX-006', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CX-007': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasLoginLink, 'Customer account/login');
    return { featureId: 'CX-007', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'CX-008': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasWishlistIcon, 'Wishlist functionality');
    return { featureId: 'CX-008', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'DEL-001': (data) => {
    const has = anyPageHas(data, 'hasDeliveryInfo');
    const { score, evidence } = boolScore(has, 'Delivery information');
    return { featureId: 'DEL-001', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'RET-001': (data) => {
    const has = anyPageHas(data, 'hasReturnInfo');
    const { score, evidence } = boolScore(has, 'Returns/refund policy');
    return { featureId: 'RET-001', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'ADV-012': (data) => {
    const has = anyPageHas(data, 'hasPromoBanner');
    const { score, evidence } = boolScore(has, 'Promotional banner/announcement bar');
    return { featureId: 'ADV-012', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'ADV-015': (data) => {
    const has = anyPageHas(data, 'hasExitPopup') || anyPageHas(data, 'hasNewsletterPopup');
    const { score, evidence } = boolScore(has, 'Exit intent / popup');
    return { featureId: 'ADV-015', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SEO-001': (data) => {
    const hasTitle = data.siteWide.metaTitle.length > 0;
    const goodLength = data.siteWide.metaTitle.length >= 30 && data.siteWide.metaTitle.length <= 60;
    const score = hasTitle ? (goodLength ? 4 : 2) : 0;
    return {
      featureId: 'SEO-001', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl',
      evidence: hasTitle ? `Title tag: "${data.siteWide.metaTitle}" (${data.siteWide.metaTitle.length} chars${goodLength ? ', optimal length' : ', suboptimal length'})` : 'No title tag found',
      autoScored: true
    };
  },

  'SEO-002': (data) => {
    const hasMeta = data.siteWide.metaDescription.length > 0;
    const goodLength = data.siteWide.metaDescription.length >= 120 && data.siteWide.metaDescription.length <= 160;
    const score = hasMeta ? (goodLength ? 4 : 2) : 0;
    return {
      featureId: 'SEO-002', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl',
      evidence: hasMeta ? `Meta description: ${data.siteWide.metaDescription.length} chars ${goodLength ? '(optimal)' : '(suboptimal length)'}` : 'No meta description found',
      autoScored: true
    };
  },

  'SEO-003': (data) => {
    const h1 = data.siteWide.headingStructure.h1;
    const score = h1 === 1 ? 4 : h1 > 1 ? 2 : 0;
    return {
      featureId: 'SEO-003', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl',
      evidence: `H1 tags on homepage: ${h1} (ideal: exactly 1)`,
      autoScored: true
    };
  },

  'SEO-004': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasCanonicalTag, 'Canonical tag');
    return { featureId: 'SEO-004', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SEO-005': (data) => {
    const totalImgs = data.siteWide.imageCount;
    const withAlt = data.siteWide.imagesWithAlt;
    const ratio = totalImgs > 0 ? withAlt / totalImgs : 0;
    const score = ratio >= 0.9 ? 4 : ratio >= 0.7 ? 3 : ratio >= 0.5 ? 2 : ratio > 0 ? 1 : 0;
    return {
      featureId: 'SEO-005', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl',
      evidence: `Image alt text: ${withAlt}/${totalImgs} images have alt attributes (${Math.round(ratio * 100)}%)`,
      autoScored: true
    };
  },

  'SEO-006': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasSchemaMarkup, 'Schema/structured data markup');
    return { featureId: 'SEO-006', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SEO-007': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasOpenGraph, 'Open Graph meta tags');
    return { featureId: 'SEO-007', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SEO-008': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasRobotsTxt, 'robots.txt');
    return { featureId: 'SEO-008', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SEO-009': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasSitemap, 'XML Sitemap');
    return { featureId: 'SEO-009', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SEO-011': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasHreflangTags, 'Hreflang tags');
    return { featureId: 'SEO-011', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'RET-015': (data) => {
    const has = anyPageHas(data, 'hasUpsellSection') || anyPageHas(data, 'hasCrossSellSection');
    const { score, evidence } = boolScore(has, 'Upsell/cross-sell section');
    return { featureId: 'RET-015', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'RET-016': (data) => {
    const has = anyPageHas(data, 'hasBundleOffer');
    const { score, evidence } = boolScore(has, 'Product bundling');
    return { featureId: 'RET-016', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'PRF-002': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasLazyLoading, 'Lazy loading');
    return { featureId: 'PRF-002', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'PRF-003': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasResponsiveImages, 'Responsive images (srcset)');
    return { featureId: 'PRF-003', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'PRF-004': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasWebPImages, 'WebP image format');
    return { featureId: 'PRF-004', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'INV-001': (data) => {
    const has = anyPageHas(data, 'hasStockIndicator');
    const { score, evidence } = boolScore(has, 'Stock/inventory indicator');
    return { featureId: 'INV-001', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SOC-001': (data) => {
    const { score, evidence } = boolScore(data.siteWide.hasSocialLinks, 'Social media presence');
    return { featureId: 'SOC-001', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl', evidence, autoScored: true };
  },

  'SOC-002': (data) => {
    const has = anyPageHas(data, 'hasShareButtons');
    const { score, evidence } = boolScore(has, 'Social sharing buttons');
    return { featureId: 'SOC-002', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl', evidence, autoScored: true };
  },

  // ========== Accessibility (WCAG 2.1 AA) ==========

  'A11Y-001': (data) => {
    const total = data.siteWide.imageCount;
    const withAlt = data.siteWide.imagesWithAlt;
    const ratio = total > 0 ? withAlt / total : 0;
    const score = ratio >= 0.9 ? 4 : ratio >= 0.7 ? 3 : ratio >= 0.5 ? 2 : ratio > 0 ? 1 : 0;
    return {
      featureId: 'A11Y-001', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl',
      evidence: `Alt text coverage: ${withAlt}/${total} images (${Math.round(ratio * 100)}%)`,
      autoScored: true
    };
  },

  'A11Y-002': (data) => {
    const allHtml = getAllHtml(data);
    const hasTabindex = htmlHas(allHtml, ['tabindex', /tabindex=["']\d+["']/i]);
    const hasSkip = htmlHas(allHtml, ['skip-to-content', 'skip-nav', 'skip-link', 'skip-to-main', 'skip-navigation']);
    const detected = hasTabindex || hasSkip;
    return makeScore('A11Y-002', detected, 'Keyboard navigation support (tabindex/skip links)', 'medium');
  },

  'A11Y-003': (data) => {
    const allHtml = getAllHtml(data);
    const hasColorDecl = htmlHas(allHtml, [/color\s*:/i, /background-color\s*:/i]);
    return makeScore('A11Y-003', hasColorDecl, 'Color/background-color CSS declarations present (basic contrast check)', 'low');
  },

  'A11Y-004': (data) => {
    const allHtml = getAllHtml(data);
    const hasFocus = htmlHas(allHtml, [':focus', 'focus-visible', /outline\s*:/i, ':focus-within']);
    return makeScore('A11Y-004', hasFocus, 'Focus indicator CSS rules', 'medium');
  },

  'A11Y-005': (data) => {
    const allHtml = getAllHtml(data);
    const hasLabels = htmlHas(allHtml, [/<label/i, /aria-labelledby/i, /aria-label/i]);
    const hasInputs = htmlHas(allHtml, [/<input/i, /<select/i, /<textarea/i]);
    const detected = hasLabels && hasInputs;
    return makeScore('A11Y-005', detected, 'Form labels associated with inputs', 'medium');
  },

  'A11Y-007': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['skip-to-content', 'skip-navigation', 'skip-nav', 'skip-to-main', 'skip-link', /class=["'][^"']*skip/i]);
    return makeScore('A11Y-007', detected, 'Skip navigation links', 'high');
  },

  'A11Y-008': (data) => {
    const h = data.siteWide.headingStructure;
    const hasH1 = h.h1 > 0;
    const properOrder = hasH1 && (h.h2 === 0 || h.h2 > 0) && (h.h3 === 0 || h.h2 > 0);
    const score = hasH1 && h.h1 === 1 && h.h2 > 0 ? 4 : hasH1 ? 2 : 0;
    return {
      featureId: 'A11Y-008', score, maxScore: 4, confidence: 'high', source: 'frontend_crawl',
      evidence: `Heading hierarchy: H1=${h.h1}, H2=${h.h2}, H3=${h.h3}${hasH1 && h.h1 === 1 ? ' (proper structure)' : ' (needs improvement)'}`,
      autoScored: true
    };
  },

  'A11Y-010': (data) => {
    const homeHtml = getHomeHtml(data);
    const hasLang = htmlHas(homeHtml, [/<html[^>]*lang=["'][a-z]/i]);
    return makeScore('A11Y-010', hasLang, 'HTML lang attribute', 'high');
  },

  'A11Y-011': (data) => {
    const allHtml = getAllHtml(data);
    const hasAria = htmlHas(allHtml, [/aria-label=["']/i, /aria-labelledby=["']/i, /role=["']/i, /aria-describedby=["']/i]);
    return makeScore('A11Y-011', hasAria, 'ARIA labels and roles', 'medium');
  },

  'A11Y-012': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/<track[^>]*kind=["']captions["']/i, /<track[^>]*kind=["']subtitles["']/i]);
    return makeScore('A11Y-012', detected, 'Video captions (track kind=captions)', 'medium');
  },

  'A11Y-013': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/<track[^>]*kind=["']descriptions["']/i]);
    return makeScore('A11Y-013', detected, 'Audio descriptions (track kind=descriptions)', 'low');
  },

  'A11Y-014': (data) => {
    const allHtml = getAllHtml(data);
    const hasRelative = htmlHas(allHtml, [/:\s*[\d.]+rem/i, /:\s*[\d.]+em[;\s}]/i, /font-size\s*:\s*[\d.]+%/i]);
    const hasFixed = htmlHas(allHtml, [/font-size\s*:\s*\d+px/i]);
    const score = hasRelative && !hasFixed ? 4 : hasRelative ? 2 : 0;
    return {
      featureId: 'A11Y-014', score, maxScore: 4, confidence: 'low', source: 'frontend_crawl',
      evidence: `Text resize: ${hasRelative ? 'relative units found' : 'no relative units'}${hasFixed ? ', fixed px sizes also present' : ''}`,
      autoScored: true
    };
  },

  'A11Y-015': (data) => {
    const pagesWithNav = data.pages.filter(p => {
      const pageHtml = data.allPagesHtml || '';
      return true;
    });
    const detected = data.siteWide.hasNavigation && data.pages.length > 1;
    return makeScore('A11Y-015', detected, 'Consistent navigation across pages', 'medium');
  },

  'A11Y-016': (data) => {
    const allHtml = getAllHtml(data);
    const hasAutoplay = htmlHas(allHtml, [/autoplay/i, /<video[^>]*autoplay/i, /<audio[^>]*autoplay/i]);
    const score = hasAutoplay ? 0 : 4;
    return {
      featureId: 'A11Y-016', score, maxScore: 4, confidence: 'medium', source: 'frontend_crawl',
      evidence: hasAutoplay ? 'Auto-play media detected (accessibility concern)' : 'No auto-play media detected',
      autoScored: true
    };
  },

  'A11Y-018': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['userway', 'accessibe', 'audioeye', 'accessibilitywidget', 'ada-widget', 'accessibility-widget']);
    return makeScore('A11Y-018', detected, 'Accessibility widget (UserWay/accessiBe/AudioEye)', 'high');
  },

  // ========== Checkout Process ==========

  'CHK-003': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['checkout-step', 'checkout-progress', 'step-indicator', 'progress-indicator', 'checkout-breadcrumb', /class=["'][^"']*step.*\d/i, 'multi-step']);
    return makeScore('CHK-003', detected, 'Checkout progress indicator', 'medium');
  },

  'CHK-008': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['order-summary', 'cart-summary', 'checkout-summary', 'order-total', 'cart-totals', 'summary-section']);
    return makeScore('CHK-008', detected, 'Order summary visible', 'medium');
  },

  'CHK-011': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['maps.googleapis.com', 'places.googleapis.com', 'google-maps', 'address-autocomplete', 'pac-container', 'google.maps.places']);
    return makeScore('CHK-011', detected, 'Google Address autocomplete', 'high');
  },

  'CHK-012': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['shipping-options', 'delivery-method', 'shipping-method', 'shipping-rate', 'delivery-options', 'shipping-selector']);
    return makeScore('CHK-012', detected, 'Shipping options displayed', 'medium');
  },

  'CHK-014': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['estimated-delivery', 'delivery-date', 'delivery-estimate', 'est-delivery', 'expected-delivery', 'arrives-by']);
    return makeScore('CHK-014', detected, 'Delivery date estimate', 'medium');
  },

  'CHK-019': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/type=["']email["']/i, /input.*email/i, 'email-input']);
    return makeScore('CHK-019', detected, 'Email field with validation', 'medium');
  },

  'CHK-020': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/type=["']tel["']/i, 'phone-input', 'telephone', /inputmode=["']tel["']/i]);
    return makeScore('CHK-020', detected, 'Phone number field (tel input)', 'medium');
  },

  'CHK-022': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['tax-total', 'tax-line', 'tax-amount', 'vat-total', 'tax-display', 'tax-calculation']);
    return makeScore('CHK-022', detected, 'Tax calculation display', 'low');
  },

  'CHK-023': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['return-policy', 'returns-policy', 'refund-policy', /href=["'][^"']*return/i]);
    return makeScore('CHK-023', detected, 'Return policy link', 'medium');
  },

  'CHK-024': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['shipping-policy', 'delivery-policy', /href=["'][^"']*shipping-policy/i, /href=["'][^"']*delivery-policy/i]);
    return makeScore('CHK-024', detected, 'Shipping policy link', 'medium');
  },

  'CHK-025': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['edit-cart', 'change-cart', 'modify-cart', 'back-to-cart', /href=["'][^"']*\/cart["']/i]);
    return makeScore('CHK-025', detected, 'Edit cart from checkout', 'low');
  },

  'CHK-028': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['error-message', 'form-error', 'field-error', 'validation-error', 'alert-danger', 'error-container', /class=["'][^"']*error/i]);
    return makeScore('CHK-028', detected, 'Error handling/message containers', 'medium');
  },

  'CHK-035': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['vat-id', 'tax-id', 'company-number', 'vat-number', 'tax-number', 'business-number', 'ein-number']);
    return makeScore('CHK-035', detected, 'VAT/Tax ID field', 'low');
  },

  'CHK-038': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['saved-address', 'address-book', 'stored-address', 'select-address', 'address-list']);
    return makeScore('CHK-038', detected, 'Saved addresses', 'low');
  },

  'CHK-042': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['tracking-promise', 'order-tracking', 'track-order', 'delivery-promise', 'tracking-info']);
    return makeScore('CHK-042', detected, 'Order tracking promise', 'low');
  },

  // ========== UX & Design (new IDs only) ==========

  'UX-012': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['sticky-header', 'fixed-header', 'sticky-cart', /position:\s*sticky/i, /position:\s*fixed/i, 'header--sticky']);
    return makeScore('UX-012', detected, 'Sticky header/cart', 'medium');
  },

  'UX-013': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['mega-menu', 'megamenu', 'mega_menu', 'mega-nav', /class=["'][^"']*mega/i]);
    return makeScore('UX-013', detected, 'Mega menu', 'medium');
  },

  'UX-014': (data) => {
    const allHtml = getAllHtml(data);
    const hasFooter = htmlHas(allHtml, ['<footer', 'site-footer']);
    const hasFooterNav = htmlHas(allHtml, ['footer-nav', 'footer-menu', 'footer-links', 'footer-column']);
    return makeScore('UX-014', hasFooter && hasFooterNav, 'Footer with navigation links', 'high');
  },

  'UX-015': (data) => {
    const detected = data.siteWide.hasBreadcrumbs || anyPageHas(data, 'hasProgressBar');
    return makeScore('UX-015', data.siteWide.hasBreadcrumbs, 'Breadcrumb navigation', 'high');
  },

  'UX-016': (data) => {
    return makeScore('UX-016', data.siteWide.hasBackToTop, 'Back to top button', 'high');
  },

  'UX-017': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['skeleton', 'placeholder-loading', 'shimmer', 'skeleton-loading', /class=["'][^"']*skeleton/i, /class=["'][^"']*shimmer/i]);
    return makeScore('UX-017', detected, 'Skeleton/placeholder loading patterns', 'medium');
  },

  'UX-018': (data) => {
    const hasPagination = anyPageHas(data, 'hasPagination');
    const allHtml = getAllHtml(data);
    const hasInfinite = htmlHas(allHtml, ['infinite-scroll', 'infinite-loading', 'load-more']);
    return makeScore('UX-018', hasPagination || hasInfinite, 'Pagination or infinite scroll', 'high');
  },

  'UX-020': (data) => {
    const detected = anyPageHas(data, 'hasPromoBanner');
    const allHtml = getAllHtml(data);
    const hasBar = htmlHas(allHtml, ['announcement-bar', 'top-bar', 'announcement-banner', 'promo-bar', 'notification-bar']);
    return makeScore('UX-020', detected || hasBar, 'Announcement bar', 'high');
  },

  // ========== Mobile Optimization ==========

  'MOB-003': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/min-height:\s*4[4-8]px/i, /min-width:\s*4[4-8]px/i, /padding:\s*1[2-6]px/i, 'tap-target', 'touch-target']);
    return makeScore('MOB-003', detected, 'Touch-friendly element sizes', 'low');
  },

  'MOB-004': (data) => {
    return makeScore('MOB-004', data.siteWide.hasMobileMenu, 'Mobile navigation (hamburger/menu)', 'high');
  },

  'MOB-005': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['mobile-search', 'responsive-search', 'search-toggle', 'search-icon']) || data.siteWide.hasSearchBar;
    return makeScore('MOB-005', detected, 'Mobile search functionality', 'medium');
  },

  'MOB-007': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['mobile-checkout', 'mobile-optimized', /inputmode=["']/i, /autocomplete=["']/i]);
    return makeScore('MOB-007', detected, 'Mobile-optimized checkout', 'low');
  },

  'MOB-008': (data) => {
    const allHtml = getAllHtml(data);
    const hasInputMode = htmlHas(allHtml, [/inputmode=["']/i]);
    const hasAutocomplete = htmlHas(allHtml, [/autocomplete=["'](name|email|tel|address|cc-)/i]);
    return makeScore('MOB-008', hasInputMode || hasAutocomplete, 'Mobile form usability (inputmode/autocomplete)', 'medium');
  },

  'MOB-010': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['popup-close', 'modal-close', 'close-button', 'dismiss-popup', /class=["'][^"']*close/i]);
    return makeScore('MOB-010', detected, 'Mobile-friendly popup dismiss', 'low');
  },

  'MOB-011': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['smart-banner', 'app-banner', /name=["']apple-itunes-app["']/i, /name=["']google-play-app["']/i, 'smartbanner']);
    return makeScore('MOB-011', detected, 'App install banner/smart banner', 'medium');
  },

  'MOB-012': (data) => {
    const allHtml = getAllHtml(data);
    const hasManifest = htmlHas(allHtml, [/rel=["']manifest["']/i, 'manifest.json', 'manifest.webmanifest']);
    const hasSW = htmlHas(allHtml, ['serviceWorker', 'service-worker', 'sw.js']);
    return makeScore('MOB-012', hasManifest || hasSW, 'PWA features (manifest/service worker)', 'medium');
  },

  'MOB-014': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/rel=["']amphtml["']/i, 'amp-html', '⚡', /class=["']amp-/i]);
    return makeScore('MOB-014', detected, 'AMP pages', 'high');
  },

  'MOB-015': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/min-width\s*:/i, /@media\s*\(/i, /max-width\s*:\s*\d+px/i]);
    return makeScore('MOB-015', detected, 'Mobile-first responsive design (media queries)', 'low');
  },

  // ========== CRO (Conversion Rate Optimization) ==========

  'CRO-001': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['optimizely', 'vwo', 'google-optimize', 'googleoptimize', 'abtesting', 'ab-test', 'split-test', 'kameleoon', 'convert.com']);
    return makeScore('CRO-001', detected, 'A/B testing platform', 'high');
  },

  'CRO-002': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['hotjar', 'clarity.ms', 'luckyorange', 'lucky-orange', 'mouseflow', 'fullstory', 'logrocket', 'smartlook']);
    return makeScore('CRO-002', detected, 'Heatmap/analytics tool', 'high');
  },

  'CRO-003': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['hotjar', 'clarity.ms', 'luckyorange', 'mouseflow', 'fullstory', 'logrocket', 'smartlook', 'session-recording']);
    return makeScore('CRO-003', detected, 'Session recording tool', 'high');
  },

  'CRO-006': (data) => {
    const has = anyPageHas(data, 'hasExitPopup');
    const allHtml = getAllHtml(data);
    const detected = has || htmlHas(allHtml, ['exit-intent', 'exit-popup', 'exit-overlay', 'wheelio', 'privy', 'justuno', 'optinmonster', 'sumo']);
    return makeScore('CRO-006', detected, 'Exit intent popups', 'medium');
  },

  'CRO-007': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['countdown', 'timer', 'limited-stock', 'low-stock', 'hurry', 'selling-fast', 'only-left', 'scarcity']);
    return makeScore('CRO-007', detected, 'Urgency/scarcity elements', 'medium');
  },

  'CRO-008': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['sales-notification', 'social-proof', 'fomo', 'proof-notification', 'recent-purchase', 'sales-pop', 'nudgify']);
    return makeScore('CRO-008', detected, 'Social proof notifications', 'medium');
  },

  'CRO-009': (data) => {
    const detected = anyPageHas(data, 'hasPromoBanner');
    const allHtml = getAllHtml(data);
    const hasBar = htmlHas(allHtml, ['announcement-bar', 'announcement-banner', 'top-bar', 'promo-strip', 'notification-bar']);
    return makeScore('CRO-009', detected || hasBar, 'Announcement bar', 'high');
  },

  'CRO-010': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['sticky-cart', 'sticky-add', 'sticky-atc', 'fixed-add-to-cart', 'sticky-buy', 'floating-add-to-cart']);
    return makeScore('CRO-010', detected, 'Sticky add-to-cart', 'medium');
  },

  'CRO-011': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['cart-drawer', 'slide-cart', 'ajax-cart', 'cart-slider', 'mini-cart-drawer', 'drawer-cart', 'side-cart']);
    return makeScore('CRO-011', detected, 'Cart drawer/slide-out', 'medium');
  },

  'CRO-012': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['free-shipping-bar', 'shipping-progress', 'free-shipping-threshold', 'shipping-meter', 'free-shipping-goal']);
    return makeScore('CRO-012', detected, 'Free shipping progress bar', 'medium');
  },

  'CRO-013': (data) => {
    const detected = anyPageHas(data, 'hasTrustBadges');
    return makeScore('CRO-013', detected, 'Trust badges placement', 'medium');
  },

  'CRO-015': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['cta-button', 'btn-primary', 'button-primary', 'main-cta', /class=["'][^"']*cta/i, 'add-to-cart', 'buy-now']);
    return makeScore('CRO-015', detected, 'Prominent CTA buttons', 'medium');
  },

  // ========== Customer Experience (new IDs only) ==========

  'CX-010': (data) => {
    const has = anyPageHas(data, 'hasCompareButton');
    const allHtml = getAllHtml(data);
    const detected = has || htmlHas(allHtml, ['product-compare', 'compare-products', 'comparison-table', 'compare-list']);
    return makeScore('CX-010', detected, 'Product comparison', 'medium');
  },

  'CX-011': (data) => {
    const has = anyPageHas(data, 'hasRecentlyViewed');
    return makeScore('CX-011', has, 'Recently viewed products', 'medium');
  },

  'CX-012': (data) => {
    const has = anyPageHas(data, 'hasQuickView');
    const allHtml = getAllHtml(data);
    const detected = has || htmlHas(allHtml, ['quick-view', 'quick-add', 'quick-shop', 'quickview', 'quickadd']);
    return makeScore('CX-012', detected, 'Quick view/quick add', 'medium');
  },

  'CX-013': (data) => {
    const pp = productPage(data);
    const has = pp?.elements.hasImageZoom ?? false;
    const allHtml = getAllHtml(data);
    const detected = has || htmlHas(allHtml, ['zoom', 'magnify', 'panzoom', 'image-zoom', 'drift-zoom', 'zoomable']);
    return makeScore('CX-013', detected, 'Product image zoom', 'medium');
  },

  'CX-014': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['product-video', /<video[^>]*product/i, 'video-player']) || data.siteWide.videoCount > 0;
    return makeScore('CX-014', detected, 'Product video', 'medium');
  },

  'CX-017': (data) => {
    return makeScore('CX-017', data.siteWide.hasBreadcrumbs, 'Breadcrumb navigation', 'high');
  },

  'CX-018': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['sticky-add', 'floating-cart', 'sticky-cart', 'fixed-add-to-cart', 'sticky-atc']);
    return makeScore('CX-018', detected, 'Sticky add to cart', 'medium');
  },

  'CX-020': (data) => {
    const allHtml = getAllHtml(data);
    const detected = data.siteWide.hasLoginLink || htmlHas(allHtml, ['/account', '/register', 'create-account', 'sign-up', 'my-account']);
    return makeScore('CX-020', detected, 'Customer account/login/register', 'high');
  },

  'CX-023': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/aria-label/i, /aria-labelledby/i, /role=["']/i, /aria-live/i, /aria-expanded/i]);
    return makeScore('CX-023', detected, 'Accessibility ARIA attributes', 'medium');
  },

  // ========== Merchandising (new IDs only) ==========

  'MER-024': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['per-page', 'show-count', 'items-per-page', 'page-size', 'products-per-page', 'results-per-page']);
    return makeScore('MER-024', detected, 'Products per page options', 'medium');
  },

  'MER-025': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['grid-view', 'list-view', 'view-toggle', 'grid-list', 'view-mode', 'display-toggle']);
    return makeScore('MER-025', detected, 'Grid/list view toggle', 'medium');
  },

  'MER-029': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['360-view', '360-spin', 'product-spin', 'spin-viewer', 'rotate-product', 'magic360', 'sirv']);
    return makeScore('MER-029', detected, '360° product view', 'medium');
  },

  'MER-030': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['augmented-reality', 'ar-viewer', 'try-on', 'virtual-try', 'ar-button', 'model-viewer', '3d-viewer']);
    return makeScore('MER-030', detected, 'AR/Virtual try-on', 'medium');
  },

  // ========== Delivery & Returns (new IDs only) ==========

  'DEL-002': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['free-shipping', 'shipping-threshold', 'free-delivery', 'free-shipping-bar', 'shipping-offer', /free\s+shipping/i]);
    return makeScore('DEL-002', detected, 'Free shipping threshold visible', 'medium');
  },

  'DEL-004': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['delivery-date', 'estimated-delivery', 'delivery-estimate', 'est-delivery', 'arrives-by', 'expected-delivery']);
    return makeScore('DEL-004', detected, 'Delivery date estimates', 'medium');
  },

  'DEL-013': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['express-shipping', 'standard-shipping', 'overnight', 'next-day', 'delivery-speed', 'shipping-speed', 'express-delivery']);
    return makeScore('DEL-013', detected, 'Delivery speed options', 'low');
  },

  'DEL-024': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['gift-wrap', 'gift-wrapping', 'gift-box', 'gift-option', 'gift-message']);
    return makeScore('DEL-024', detected, 'Gift wrapping service', 'medium');
  },

  'DEL-027': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['shipping-rates', 'shipping-calculator', 'shipping-cost', 'delivery-cost', 'calculate-shipping', 'shipping-estimator']);
    return makeScore('DEL-027', detected, 'Shipping rate transparency', 'medium');
  },

  // ========== Customer Support ==========

  'SUP-001': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['intercom', 'zendesk', 'drift', 'tidio', 'tawk', 'crisp', 'gorgias', 'freshchat', 'olark', 'live-chat', 'livechat', 'chat-widget']);
    return makeScore('SUP-001', detected, 'Live chat widget', 'high');
  },

  'SUP-002': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/href=["']mailto:/i]);
    return makeScore('SUP-002', detected, 'Support email (mailto link)', 'high');
  },

  'SUP-003': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/href=["']tel:/i]);
    return makeScore('SUP-003', detected, 'Phone support (tel link)', 'high');
  },

  'SUP-005': (data) => {
    const allHtml = getAllHtml(data);
    const hasContactPage = data.pages.some(p => p.pageType === 'contact');
    const hasContactForm = htmlHas(allHtml, ['contact-form', 'contact-us', /action=["'][^"']*contact/i, 'enquiry-form', 'inquiry-form']);
    return makeScore('SUP-005', hasContactPage || hasContactForm, 'Contact form', 'medium');
  },

  'SUP-006': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['support-hours', 'business-hours', 'opening-hours', 'office-hours', 'working-hours', 'hours-of-operation']);
    return makeScore('SUP-006', detected, 'Support/business hours displayed', 'medium');
  },

  // ========== Legal & Compliance ==========

  'LEG-001': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['privacy-policy', 'privacy_policy', /href=["'][^"']*privacy/i, 'data-protection']);
    return makeScore('LEG-001', detected, 'Privacy policy link', 'high');
  },

  'LEG-002': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['terms-of-service', 'terms-and-conditions', 'terms_of_service', /href=["'][^"']*terms/i, 'terms-conditions']);
    return makeScore('LEG-002', detected, 'Terms of service link', 'high');
  },

  'LEG-003': (data) => {
    return makeScore('LEG-003', data.siteWide.hasCookieConsent, 'Cookie consent banner', 'high');
  },

  'LEG-008': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['age-verification', 'age-gate', 'age-check', 'verify-age', 'age-restrict', 'over-18', 'over-21']);
    return makeScore('LEG-008', detected, 'Age verification', 'medium');
  },

  'LEG-010': (data) => {
    const detected = data.url.startsWith('https');
    return makeScore('LEG-010', detected, 'SSL/HTTPS certificate', 'high');
  },

  // ========== SEO (new IDs only) ==========

  'SEO-022': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/application\/ld\+json[^>]*>[^<]*FAQPage/i, /"@type"\s*:\s*"FAQPage"/i]);
    return makeScore('SEO-022', detected, 'FAQ Schema (FAQPage)', 'high');
  },

  'SEO-023': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/AggregateRating/i, /"@type"\s*:\s*"AggregateRating"/i, 'aggregaterating']);
    return makeScore('SEO-023', detected, 'Review Aggregate Schema (AggregateRating)', 'high');
  },

  'SEO-025': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/LocalBusiness/i, /"@type"\s*:\s*"LocalBusiness"/i, 'localbusiness']);
    return makeScore('SEO-025', detected, 'Local Business Schema', 'high');
  },

  // ========== Website Search ==========

  'SRC-005': (data) => {
    const hasSearch = data.siteWide.hasSearchBar;
    const hasSearchPage = data.pages.some(p => p.pageType === 'search');
    return makeScore('SRC-005', hasSearch || hasSearchPage, 'Search form and results', 'medium');
  },

  'SRC-007': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['search-filter', 'search-facet', 'faceted-search', 'refine-search', 'filter-results']);
    return makeScore('SRC-007', detected, 'Search filters/faceted navigation', 'medium');
  },

  // ========== Website Performance (new IDs only) ==========

  'PRF-005': (data) => {
    const hasSrcset = data.siteWide.hasResponsiveImages;
    const hasWebP = data.siteWide.hasWebPImages;
    const detected = hasSrcset || hasWebP;
    return makeScore('PRF-005', detected, 'Image optimization (srcset/WebP)', 'high');
  },

  'PRF-006': (data) => {
    return makeScore('PRF-006', data.siteWide.hasLazyLoading, 'Lazy loading images', 'high');
  },

  'PRF-007': (data) => {
    return makeScore('PRF-007', data.siteWide.hasMinifiedAssets, 'Minified CSS/JS assets', 'low');
  },

  // ========== Internationalization ==========

  'I18-002': (data) => {
    const detected = data.siteWide.hasLanguageSelector;
    const allHtml = getAllHtml(data);
    const hasLangSwitch = htmlHas(allHtml, ['language-switcher', 'lang-switcher', 'locale-picker', 'language-dropdown', 'weglot', 'langify']);
    return makeScore('I18-002', detected || hasLangSwitch, 'Multi-language support', 'medium');
  },

  'I18-006': (data) => {
    return makeScore('I18-006', data.siteWide.hasHreflangTags, 'Hreflang tags', 'high');
  },

  'I18-009': (data) => {
    const allHtml = getAllHtml(data);
    const detected = data.siteWide.hasHreflangTags || htmlHas(allHtml, [/hreflang=["']/i, /alternate.*hreflang/i]);
    return makeScore('I18-009', detected, 'International SEO (hreflang)', 'high');
  },

  // ========== Social & Community (new IDs only) ==========

  'SOC-005': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [
      'facebook.com', 'twitter.com', 'x.com', 'instagram.com', 'linkedin.com',
      'youtube.com', 'tiktok.com', 'pinterest.com'
    ]);
    return makeScore('SOC-005', detected, 'Social media links', 'high');
  },

  'SOC-007': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/property=["']og:pin/i, /name=["']pinterest/i, 'pinterest-rich-pin', /data-pin/i, 'pinit.js']);
    return makeScore('SOC-007', detected, 'Pinterest Rich Pins meta', 'medium');
  },

  // ========== Trust & Credibility ==========

  'TRU-005': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['payment-icons', 'payment-methods', 'secure-payment', 'payment-badges', 'accepted-payments', 'credit-card-icons', 'visa', 'mastercard', 'paypal']);
    return makeScore('TRU-005', detected, 'Secure payment icons', 'medium');
  },

  'TRU-008': (data) => {
    return makeScore('TRU-008', data.siteWide.hasSocialLinks, 'Social media presence links', 'high');
  },

  // ========== Product Information ==========

  'PI-010': (data) => {
    const allHtml = getAllHtml(data);
    const detected = data.siteWide.videoCount > 0 || htmlHas(allHtml, ['product-video', 'video-gallery', /<video/i]);
    return makeScore('PI-010', detected, 'Product videos', 'medium');
  },

  'PI-013': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, ['product-faq', 'faq-section', 'product-questions', 'product-qa', 'ask-question']);
    return makeScore('PI-013', detected, 'Product FAQ section', 'medium');
  },

  'PI-015': (data) => {
    const allHtml = getAllHtml(data);
    const detected = htmlHas(allHtml, [/"@type"\s*:\s*"Product"/i, /application\/ld\+json[^>]*>[^<]*Product/i]);
    return makeScore('PI-015', detected, 'Product Schema markup (LD+JSON)', 'high');
  },
};

export function scoreFeaturesFromCrawl(data: CrawlData): FrontendCrawlAutoScoreResult[] {
  const results: FrontendCrawlAutoScoreResult[] = [];
  for (const [featureId, scorer] of Object.entries(CRAWL_FEATURE_SCORERS)) {
    try {
      results.push(scorer(data));
    } catch (err: any) {
      results.push({
        featureId,
        score: 0,
        maxScore: 4,
        confidence: 'low',
        source: 'frontend_crawl',
        evidence: `Crawl scoring error: ${err.message}`,
        autoScored: false
      });
    }
  }
  return results;
}

export function getCrawlScoreableFeatures(): string[] {
  return Object.keys(CRAWL_FEATURE_SCORERS);
}
