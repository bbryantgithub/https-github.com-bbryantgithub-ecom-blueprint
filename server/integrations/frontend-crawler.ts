export interface CrawlData {
  url: string;
  crawledAt: string;
  pages: CrawlPageData[];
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

    const internalLinks = extractInternalLinks(homeResult.html, normalizedUrl);
    const pagesToCrawl = selectKeyPages(internalLinks, normalizedUrl);

    for (const pageUrl of pagesToCrawl.slice(0, 4)) {
      try {
        const pageResult = await fetchPageHTML(pageUrl);
        if (pageResult) {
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
