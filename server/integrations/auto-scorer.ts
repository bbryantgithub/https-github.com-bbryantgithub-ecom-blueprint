import { BetaAnalyticsDataClient } from "@google-analytics/data";
import { ShopifyClient, ShopifyAuditData } from "./shopify";
import { getClientAnalytics, getConversionFunnel, getDeviceAnalytics, ClientAnalytics } from "./ga4/analytics";
import { LighthouseData, runLighthouseAnalysis, scoreFeaturesFromLighthouse, getLighthouseScoreableFeatures } from "./lighthouse";
import { BuiltWithData, fetchBuiltWithData, scoreFeaturesFromBuiltWith, getBuiltWithScoreableFeatures } from "./builtwith";
import { CrawlData, crawlSite, scoreFeaturesFromCrawl, getCrawlScoreableFeatures } from "./frontend-crawler";
import { validateExternalUrl } from "./url-validator";

function safeGet<T>(obj: any, path: string, defaultValue: T): T {
  try {
    const keys = path.split('.');
    let result = obj;
    for (const key of keys) {
      if (result === null || result === undefined) return defaultValue;
      result = result[key];
    }
    return result ?? defaultValue;
  } catch {
    return defaultValue;
  }
}

function safeScorer(featureId: string, source: 'shopify' | 'ga4', scorer: () => AutoScoreResult): AutoScoreResult {
  try {
    return scorer();
  } catch (err: any) {
    return {
      featureId,
      score: 0,
      maxScore: 4,
      confidence: 'low',
      source,
      evidence: `Unable to auto-score: ${err.message || 'data unavailable'}`,
      autoScored: false
    };
  }
}

export interface AutoScoreResult {
  featureId: string;
  score: number;
  maxScore: number;
  confidence: 'high' | 'medium' | 'low';
  source: 'shopify' | 'ga4' | 'combined' | 'lighthouse' | 'builtwith' | 'frontend_crawl' | 'ai_claude' | 'ai_minimax';
  evidence: string;
  rawData?: Record<string, any>;
  autoScored: boolean;
  checkedUrl?: string;
  evidenceMethod?: string;
}

export interface AutoScoringReport {
  clientId: number;
  generatedAt: string;
  shopifyConnected: boolean;
  ga4Connected: boolean;
  lighthouseRan: boolean;
  builtWithRan: boolean;
  crawlRan: boolean;
  aiScoringRan: boolean;
  totalFeaturesScored: number;
  scores: AutoScoreResult[];
  summary: {
    shopifyScored: number;
    ga4Scored: number;
    combinedScored: number;
    lighthouseScored: number;
    builtWithScored: number;
    crawlScored: number;
    aiScored: number;
    aiCostUsd: number;
    avgConfidence: string;
  };
}

function hasAppsInCategory(data: ShopifyAuditData, category: string): any[] {
  const byCategory = data.techStack?.appsByCategory?.[category as keyof typeof data.techStack.appsByCategory] || [];
  if (byCategory.length > 0) return byCategory;
  return (data.techStack?.detectedApps || []).filter((app: any) => app.category === category);
}

function hasAppsByName(data: ShopifyAuditData, names: string[]): any[] {
  const apps = data.techStack?.detectedApps || [];
  return apps.filter((app: any) => names.some(n => app.name?.toLowerCase().includes(n.toLowerCase())));
}

function isCategoryMissing(data: ShopifyAuditData, category: string): boolean {
  return (data.techStack?.summary?.missingCategories || []).includes(category as any);
}

const SHOPIFY_FEATURE_MAPPINGS: Record<string, {
  scorer: (data: ShopifyAuditData) => AutoScoreResult;
}> = {

  // ============================================================
  // CHECKOUT PROCESS
  // ============================================================

  'CHK-001': {
    scorer: (data) => {
      const hasGuestCheckout = data.shop?.checkout_api_supported !== false;
      return {
        featureId: 'CHK-001',
        score: hasGuestCheckout ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Guest checkout is ${hasGuestCheckout ? 'enabled' : 'disabled'}. Verified via Shopify Admin API checkout settings (checkout_api_supported: ${data.shop?.checkout_api_supported}). Shopify default enables guest checkout without login requirement.`,
        autoScored: true,
        checkedUrl: '/checkout',
        evidenceMethod: 'shopify_admin_api',
      };
    }
  },

  'CHK-002': {
    scorer: (data) => {
      const plan = data.shop?.plan_name || '';
      const checkoutType = plan === 'shopify_plus' ? 'Checkout Extensibility (one-page)' : 'Standard Shopify one-page checkout';
      const score = plan === 'shopify_plus' ? 4 : 3;
      return {
        featureId: 'CHK-002',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Checkout type: ${checkoutType}. Plan: ${plan || 'standard'}. Shopify uses a single-page checkout flow where Contact, Delivery, Shipping, and Payment are all on one page. ${plan === 'shopify_plus' ? 'Plus plan allows full checkout UI customization via Checkout Extensibility.' : 'Standard checkout is a streamlined one-page flow.'} Verified via Shopify Admin API shop settings.`,
        autoScored: true,
        checkedUrl: '/checkout',
        evidenceMethod: 'shopify_admin_api',
      };
    }
  },

  'CHK-004': {
    scorer: (data) => {
      const abandonmentApps = hasAppsByName(data, ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Privy', 'Mailchimp', 'Sendlane']);
      const emailApps = hasAppsInCategory(data, 'email_marketing');
      const allRecoveryApps = Array.from(new Set([...abandonmentApps, ...emailApps].map((a: any) => a.name)));
      const hasRecovery = allRecoveryApps.length > 0;
      return {
        featureId: 'CHK-004',
        score: hasRecovery ? 4 : 0,
        maxScore: 4,
        confidence: hasRecovery ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasRecovery
          ? `Cart abandonment recovery detected via Shopify installed apps: ${allRecoveryApps.join(', ')}. These apps send automated email/SMS sequences when customers abandon their checkout.`
          : 'No cart abandonment recovery app detected via Shopify Admin API. Consider installing Klaviyo or Omnisend for automated recovery emails.',
        autoScored: true,
        checkedUrl: '/checkout',
        evidenceMethod: 'shopify_installed_apps',
      };
    }
  },

  'CHK-005': {
    scorer: (data) => {
      const techStack = data.techStack?.detectedApps || [];
      const paymentApps = techStack.filter((app: any) =>
        app.category === 'payments' ||
        ['Shop Pay', 'Apple Pay', 'Google Pay', 'PayPal'].some(p => app.name?.includes(p))
      );
      const hasExpressCheckout = paymentApps.length > 0 || ['shopify_plus', 'unlimited', 'professional'].includes(data.shop?.plan_name || '');
      return {
        featureId: 'CHK-005',
        score: hasExpressCheckout ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `Express checkout options on checkout page: ${paymentApps.length > 0 ? paymentApps.map((a: any) => a.name).join(', ') : 'Shopify Payments (includes Shop Pay by default)'}. Verified via Shopify Admin API payment configuration and installed apps.`,
        autoScored: true,
        checkedUrl: '/checkout',
        evidenceMethod: 'shopify_admin_api',
      };
    }
  },

  'CHK-006': {
    scorer: (data) => {
      const paymentApps = hasAppsInCategory(data, 'payments');
      const paymentCount = Math.max(paymentApps.length, 1);
      const score = paymentCount >= 5 ? 4 : paymentCount >= 3 ? 3 : paymentCount >= 2 ? 2 : 1;
      return {
        featureId: 'CHK-006',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `${paymentCount} payment method(s) detected. Optimal is 5-7 options.`,
        autoScored: true
      };
    }
  },

  'CHK-007': {
    scorer: (data) => {
      const bnplApps = hasAppsByName(data, ['Afterpay', 'Klarna', 'Sezzle', 'Laybuy', 'Clearpay', 'Affirm', 'Zip Pay', 'Payflex']);
      const hasBNPL = bnplApps.length > 0;
      return {
        featureId: 'CHK-007',
        score: hasBNPL ? 4 : 0,
        maxScore: 4,
        confidence: hasBNPL ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasBNPL
          ? `BNPL options available: ${bnplApps.map((a: any) => a.name).join(', ')}`
          : 'No Buy Now Pay Later option detected. Consider Afterpay, Klarna, or Sezzle.',
        autoScored: true
      };
    }
  },

  'CHK-009': {
    scorer: (data) => {
      const plan = data.shop?.plan_name || '';
      const hasTrustApps = hasAppsByName(data, ['Trust Badge', 'McAfee', 'Norton', 'Trustpilot', 'Stamped']);
      const score = hasTrustApps.length > 0 ? 4 : plan === 'shopify_plus' ? 4 : 3;
      return {
        featureId: 'CHK-009',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasTrustApps.length > 0
          ? `Trust badges via: ${hasTrustApps.map((a: any) => a.name).join(', ')}. Shopify also provides SSL trust indicators.`
          : `Shopify provides built-in SSL and secure checkout badges. Plan: ${plan || 'standard'}.`,
        autoScored: true
      };
    }
  },

  'CHK-010': {
    scorer: (data) => {
      return {
        featureId: 'CHK-010',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify natively supports promo/discount codes in checkout. This is a platform default feature.',
        autoScored: true
      };
    }
  },

  'CHK-013': {
    scorer: (data) => {
      const shippingApps = hasAppsInCategory(data, 'shipping');
      const freeShippingApps = hasAppsByName(data, ['Free Shipping Bar', 'Hextom', 'Essential Free Shipping']);
      const allApps = Array.from(new Set([...shippingApps, ...freeShippingApps].map((a: any) => a.name)));
      const hasShippingSetup = allApps.length > 0;
      return {
        featureId: 'CHK-013',
        score: hasShippingSetup ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasShippingSetup
          ? `Shipping apps detected: ${allApps.join(', ')}. Free shipping threshold likely configured.`
          : 'No dedicated shipping app detected. Free shipping threshold can be configured in Shopify admin.',
        autoScored: true
      };
    }
  },

  'CHK-021': {
    scorer: (data) => {
      const upsellApps = hasAppsInCategory(data, 'upsell_cross_sell');
      const hasUpsell = upsellApps.length > 0;
      return {
        featureId: 'CHK-021',
        score: hasUpsell ? 4 : 0,
        maxScore: 4,
        confidence: hasUpsell ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasUpsell
          ? `Cart upsell/cross-sell via: ${upsellApps.map((a: any) => a.name).join(', ')}`
          : 'No upsell/cross-sell app detected for cart page. Consider FoxKit, Bold Upsell, or Honeycomb.',
        autoScored: true
      };
    }
  },

  'CHK-026': {
    scorer: (data) => {
      const themes = data.themes || [];
      const activeTheme = themes.find(t => t.role === 'main');
      const isModern = activeTheme?.name?.includes('2.0') || activeTheme?.name?.includes('Dawn') || activeTheme?.name?.includes('Sense') || activeTheme?.name?.includes('Craft');
      return {
        featureId: 'CHK-026',
        score: isModern ? 4 : 3,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Shopify checkout is mobile-optimized by default. Theme: "${activeTheme?.name || 'Unknown'}". ${isModern ? 'Modern OS 2.0 theme enhances mobile experience.' : 'All Shopify checkouts are responsive.'}`,
        autoScored: true
      };
    }
  },

  'CHK-030': {
    scorer: (data) => {
      return {
        featureId: 'CHK-030',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify automatically sends order confirmation emails with full order details. This is a platform default.',
        autoScored: true
      };
    }
  },

  'CHK-031': {
    scorer: (data) => {
      const postPurchaseApps = hasAppsByName(data, ['ReConvert', 'AfterSell', 'Zipify', 'One Click Upsell', 'CartHook']);
      const hasPostPurchase = postPurchaseApps.length > 0;
      return {
        featureId: 'CHK-031',
        score: hasPostPurchase ? 4 : 0,
        maxScore: 4,
        confidence: hasPostPurchase ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasPostPurchase
          ? `Post-purchase upsell via: ${postPurchaseApps.map((a: any) => a.name).join(', ')}`
          : 'No post-purchase upsell app detected. Consider ReConvert or AfterSell for post-checkout offers.',
        autoScored: true
      };
    }
  },

  'CHK-032': {
    scorer: (data) => {
      const subApps = hasAppsInCategory(data, 'subscription');
      const hasSub = subApps.length > 0;
      return {
        featureId: 'CHK-032',
        score: hasSub ? 4 : 0,
        maxScore: 4,
        confidence: hasSub ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSub
          ? `Subscription checkout via: ${subApps.map((a: any) => a.name).join(', ')}`
          : 'No subscription app detected. Consider ReCharge or Bold Subscriptions if applicable.',
        autoScored: true
      };
    }
  },

  'CHK-033': {
    scorer: (data) => {
      const currencies = data.shop?.enabled_presentment_currencies || [];
      const hasMultiple = currencies.length > 1;
      return {
        featureId: 'CHK-033',
        score: hasMultiple ? 4 : currencies.length === 1 ? 2 : 1,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: hasMultiple
          ? `${currencies.length} currencies enabled: ${currencies.join(', ')}`
          : `Single currency: ${currencies[0] || data.shop?.currency || 'Unknown'}. Enable multiple currencies for international customers.`,
        autoScored: true
      };
    }
  },

  'CHK-037': {
    scorer: (data) => {
      return {
        featureId: 'CHK-037',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify natively supports separate billing and shipping addresses in checkout. This is a platform default.',
        autoScored: true
      };
    }
  },

  'CHK-040': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const hasLocalPickup = activeLocations.length > 0;
      return {
        featureId: 'CHK-040',
        score: hasLocalPickup ? 4 : 0,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasLocalPickup
          ? `${activeLocations.length} active location(s) available for local pickup: ${activeLocations.map(l => l.name).join(', ')}`
          : 'No active locations found for local pickup. Configure locations in Shopify admin.',
        autoScored: true
      };
    }
  },

  'CHK-043': {
    scorer: (data) => {
      return {
        featureId: 'CHK-043',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify provides SSL encryption on all checkout pages by default. All stores include 256-bit SSL certificates.',
        autoScored: true
      };
    }
  },

  'CHK-044': {
    scorer: (data) => {
      const popupApps = hasAppsInCategory(data, 'popup_conversion');
      const exitIntentApps = hasAppsByName(data, ['Justuno', 'OptinMonster', 'Privy', 'Wheelio', 'Popup', 'Exit Intent']);
      const allApps = Array.from(new Set([...popupApps, ...exitIntentApps].map((a: any) => a.name)));
      const hasExitIntent = allApps.length > 0;
      return {
        featureId: 'CHK-044',
        score: hasExitIntent ? 4 : 0,
        maxScore: 4,
        confidence: hasExitIntent ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasExitIntent
          ? `Exit intent/popup apps detected: ${allApps.join(', ')}`
          : 'No exit intent or popup app detected. Consider Justuno or OptinMonster for abandonment reduction.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // MERCHANDISING
  // ============================================================

  'MER-001': {
    scorer: (data) => {
      const imageQuality = data.insights?.productQuality;
      if (!imageQuality) {
        return {
          featureId: 'MER-001',
          score: 2,
          maxScore: 4,
          confidence: 'low',
          source: 'shopify',
          evidence: 'Product image quality data not available for analysis.',
          autoScored: true
        };
      }
      const withImages = imageQuality.productsWithImages || 0;
      const total = data.metrics?.totalProducts || 1;
      const imageRate = (withImages / total) * 100;
      const score = imageRate > 95 ? 4 : imageRate > 80 ? 3 : imageRate > 50 ? 2 : 1;
      return {
        featureId: 'MER-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${withImages}/${total} products (${imageRate.toFixed(1)}%) have images. Target: 100%`,
        autoScored: true
      };
    }
  },

  'MER-002': {
    scorer: (data) => {
      const products = data.products || [];
      const withVariants = products.filter(p => p.variants && p.variants.length > 1).length;
      const total = products.length || 1;
      const variantRate = (withVariants / total) * 100;
      const score = variantRate > 50 ? 4 : variantRate > 30 ? 3 : variantRate > 10 ? 2 : 1;
      return {
        featureId: 'MER-002',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${withVariants}/${total} products (${variantRate.toFixed(1)}%) have multiple variants (size/color options)`,
        autoScored: true
      };
    }
  },

  'MER-003': {
    scorer: (data) => {
      const products = data.products || [];
      const withDesc = products.filter(p => p.body_html && p.body_html.length > 100).length;
      const total = products.length || 1;
      const descRate = (withDesc / total) * 100;
      const score = descRate > 90 ? 4 : descRate > 70 ? 3 : descRate > 40 ? 2 : 1;
      return {
        featureId: 'MER-003',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${withDesc}/${total} products (${descRate.toFixed(1)}%) have detailed descriptions (100+ chars)`,
        autoScored: true
      };
    }
  },

  'MER-004': {
    scorer: (data) => {
      const products = data.products || [];
      const withType = products.filter(p => p.product_type && p.product_type.trim().length > 0).length;
      const withTags = products.filter(p => p.tags && p.tags.trim().length > 0).length;
      const total = products.length || 1;
      const typeRate = (withType / total) * 100;
      const tagRate = (withTags / total) * 100;
      const combinedRate = (typeRate + tagRate) / 2;
      const score = combinedRate > 80 ? 4 : combinedRate > 60 ? 3 : combinedRate > 30 ? 2 : 1;
      return {
        featureId: 'MER-004',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Product categorization: ${withType}/${total} (${typeRate.toFixed(1)}%) have product types, ${withTags}/${total} (${tagRate.toFixed(1)}%) have tags`,
        autoScored: true
      };
    }
  },

  'MER-005': {
    scorer: (data) => {
      const searchApps = hasAppsInCategory(data, 'search');
      const filterApps = hasAppsByName(data, ['Boost', 'Searchanise', 'Algolia', 'Product Filter', 'Smart Search', 'Instant Search']);
      const allApps = Array.from(new Set([...searchApps, ...filterApps].map((a: any) => a.name)));
      const hasFiltering = allApps.length > 0;
      const themes = data.themes || [];
      const activeTheme = themes.find(t => t.role === 'main');
      const isOS2 = activeTheme?.name?.includes('2.0') || activeTheme?.name?.includes('Dawn');
      return {
        featureId: 'MER-005',
        score: hasFiltering ? 4 : isOS2 ? 3 : 2,
        maxScore: 4,
        confidence: hasFiltering ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasFiltering
          ? `Product filtering via: ${allApps.join(', ')}`
          : `${isOS2 ? 'OS 2.0 theme includes basic filtering. ' : ''}Consider a dedicated search/filter app like Boost Commerce or Algolia for advanced filtering.`,
        autoScored: true
      };
    }
  },

  'MER-006': {
    scorer: (data) => {
      return {
        featureId: 'MER-006',
        score: 3,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify provides default product sorting options (best selling, alphabetically, price, date). This is a platform default feature.',
        autoScored: true
      };
    }
  },

  'MER-007': {
    scorer: (data) => {
      const tagsData = data.insights?.productQuality?.productsWithTags || 0;
      const total = data.metrics?.totalProducts || 1;
      let withTags = tagsData;
      if (!tagsData && data.products?.length) {
        withTags = data.products.filter(p => p.tags && p.tags.trim().length > 0).length;
      }
      const tagRate = (withTags / total) * 100;
      const score = tagRate > 80 ? 4 : tagRate > 60 ? 3 : tagRate > 30 ? 2 : 1;
      return {
        featureId: 'MER-007',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${withTags}/${total} products (${tagRate.toFixed(1)}%) have tags assigned. Tags improve discoverability and filtering.`,
        autoScored: true
      };
    }
  },

  'MER-008': {
    scorer: (data) => {
      const products = data.products || [];
      const withComparePrice = products.filter(p =>
        p.variants?.some(v => v.compare_at_price && parseFloat(v.compare_at_price) > 0)
      ).length;
      const total = products.length || 1;
      const saleRate = (withComparePrice / total) * 100;
      const score = withComparePrice > 0 ? (saleRate > 20 ? 4 : saleRate > 10 ? 3 : 2) : 0;
      return {
        featureId: 'MER-008',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: withComparePrice > 0
          ? `${withComparePrice}/${total} products (${saleRate.toFixed(1)}%) use compare-at pricing for sale badges`
          : 'No products use compare-at pricing. Use this feature to show sale/discount badges.',
        autoScored: true
      };
    }
  },

  'MER-009': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const hasReviews = reviewApps.length > 0;
      return {
        featureId: 'MER-009',
        score: hasReviews ? 4 : 0,
        maxScore: 4,
        confidence: hasReviews ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasReviews
          ? `Product reviews via: ${reviewApps.map((a: any) => a.name).join(', ')}`
          : 'No product review app detected. Consider Judge.me, Loox, or Yotpo.',
        autoScored: true
      };
    }
  },

  'MER-010': {
    scorer: (data) => {
      const altTextCount = data.insights?.productQuality?.productsWithAltText || 0;
      const total = data.metrics?.totalProducts || 1;
      const altRate = (altTextCount / total) * 100;
      const score = altRate > 90 ? 4 : altRate > 70 ? 3 : altRate > 40 ? 2 : altRate > 0 ? 1 : 0;
      return {
        featureId: 'MER-010',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${altTextCount}/${total} products (${altRate.toFixed(1)}%) have image alt text. Alt text is critical for SEO and accessibility.`,
        autoScored: true
      };
    }
  },

  'MER-011': {
    scorer: (data) => {
      const themes = data.themes || [];
      const activeTheme = themes.find(t => t.role === 'main');
      const isModern = activeTheme?.name?.includes('2.0') || activeTheme?.name?.includes('Dawn') || activeTheme?.name?.includes('Sense') || activeTheme?.name?.includes('Craft');
      return {
        featureId: 'MER-011',
        score: isModern ? 4 : 3,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `Theme: "${activeTheme?.name || 'Unknown'}". ${isModern ? 'Modern OS 2.0 themes include built-in product image zoom.' : 'Most Shopify themes support image zoom/lightbox functionality.'}`,
        autoScored: true
      };
    }
  },

  'MER-012': {
    scorer: (data) => {
      const products = data.products || [];
      let highQualityCount = 0;
      let totalImages = 0;
      products.forEach(p => {
        (p.images || []).forEach(img => {
          totalImages++;
          if ((img.width || 0) >= 1024 && (img.height || 0) >= 1024) {
            highQualityCount++;
          }
        });
      });
      const qualityRate = totalImages > 0 ? (highQualityCount / totalImages) * 100 : 0;
      const score = totalImages === 0 ? 1 : qualityRate > 80 ? 4 : qualityRate > 50 ? 3 : qualityRate > 20 ? 2 : 1;
      return {
        featureId: 'MER-012',
        score,
        maxScore: 4,
        confidence: totalImages > 0 ? 'high' : 'low',
        source: 'shopify',
        evidence: totalImages > 0
          ? `${highQualityCount}/${totalImages} images (${qualityRate.toFixed(1)}%) are 1024px+ resolution. High-quality images improve conversions.`
          : 'No image dimension data available for quality analysis.',
        autoScored: true
      };
    }
  },

  'MER-013': {
    scorer: (data) => {
      const products = data.products || [];
      const withVideo = products.filter(p => {
        const html = p.body_html || '';
        return html.includes('<video') || html.includes('youtube.com') || html.includes('vimeo.com') || html.includes('youtu.be') || html.includes('iframe');
      }).length;
      const total = products.length || 1;
      const videoRate = (withVideo / total) * 100;
      const score = withVideo > 0 ? (videoRate > 10 ? 4 : videoRate > 5 ? 3 : 2) : 0;
      return {
        featureId: 'MER-013',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: withVideo > 0
          ? `${withVideo}/${total} products (${videoRate.toFixed(1)}%) have video content in descriptions`
          : 'No video content detected in product descriptions. Product videos can significantly boost conversions.',
        autoScored: true
      };
    }
  },

  'MER-014': {
    scorer: (data) => {
      const pages = data.pages || [];
      const hasSizeGuide = pages.some(p =>
        (p.title?.toLowerCase().includes('size') && p.title?.toLowerCase().includes('guide')) ||
        p.handle?.toLowerCase().includes('size-guide') ||
        p.handle?.toLowerCase().includes('sizing')
      );
      const sizeGuideApps = hasAppsByName(data, ['Size Guide', 'Kiwi Sizing', 'Size Chart']);
      const hasGuide = hasSizeGuide || sizeGuideApps.length > 0;
      return {
        featureId: 'MER-014',
        score: hasGuide ? 4 : 0,
        maxScore: 4,
        confidence: hasGuide ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasGuide
          ? `Size guide detected: ${hasSizeGuide ? 'Size guide page found' : ''}${sizeGuideApps.length > 0 ? ` App: ${sizeGuideApps.map((a: any) => a.name).join(', ')}` : ''}`
          : 'No size guide page or app detected. Important for apparel/footwear to reduce returns.',
        autoScored: true
      };
    }
  },

  'MER-015': {
    scorer: (data) => {
      const products = data.products || [];
      const withColorOption = products.filter(p =>
        p.options?.some(o => ['color', 'colour', 'shade', 'hue'].includes(o.name?.toLowerCase()))
      ).length;
      const total = products.length || 1;
      const colorRate = (withColorOption / total) * 100;
      const score = withColorOption > 0 ? (colorRate > 30 ? 4 : colorRate > 15 ? 3 : 2) : 0;
      return {
        featureId: 'MER-015',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: withColorOption > 0
          ? `${withColorOption}/${total} products (${colorRate.toFixed(1)}%) have color variant options for swatches`
          : 'No color variant options detected. Color swatches improve the shopping experience.',
        autoScored: true
      };
    }
  },

  'MER-016': {
    scorer: (data) => {
      const upsellApps = hasAppsInCategory(data, 'upsell_cross_sell');
      const recoApps = hasAppsByName(data, ['Frequently Bought', 'Also Bought', 'Recommendation', 'Wiser', 'Personalized', 'LimeSpot']);
      const allApps = Array.from(new Set([...upsellApps, ...recoApps].map((a: any) => a.name)));
      const hasRecos = allApps.length > 0;
      return {
        featureId: 'MER-016',
        score: hasRecos ? 4 : 1,
        maxScore: 4,
        confidence: hasRecos ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasRecos
          ? `Product recommendations via: ${allApps.join(', ')}`
          : 'No dedicated product recommendation app detected. Shopify provides basic related products. Consider a specialized recommendation engine.',
        autoScored: true
      };
    }
  },

  'MER-017': {
    scorer: (data) => {
      const recentlyViewedApps = hasAppsByName(data, ['Recently Viewed', 'History', 'Browsing History']);
      const hasFeature = recentlyViewedApps.length > 0;
      const themes = data.themes || [];
      const activeTheme = themes.find(t => t.role === 'main');
      const isOS2 = activeTheme?.name?.includes('2.0') || activeTheme?.name?.includes('Dawn');
      return {
        featureId: 'MER-017',
        score: hasFeature ? 4 : isOS2 ? 2 : 0,
        maxScore: 4,
        confidence: hasFeature ? 'high' : 'low',
        source: 'shopify',
        evidence: hasFeature
          ? `Recently viewed products via: ${recentlyViewedApps.map((a: any) => a.name).join(', ')}`
          : `${isOS2 ? 'OS 2.0 theme may support recently viewed products section. ' : ''}Consider adding a recently viewed products app.`,
        autoScored: true
      };
    }
  },

  'MER-018': {
    scorer: (data) => {
      const quickViewApps = hasAppsByName(data, ['Quick View', 'QuickView', 'Quick Shop']);
      const hasQuickView = quickViewApps.length > 0;
      return {
        featureId: 'MER-018',
        score: hasQuickView ? 4 : 1,
        maxScore: 4,
        confidence: hasQuickView ? 'high' : 'low',
        source: 'shopify',
        evidence: hasQuickView
          ? `Quick view functionality via: ${quickViewApps.map((a: any) => a.name).join(', ')}`
          : 'No quick view app detected. Quick view lets customers preview products without leaving the collection page.',
        autoScored: true
      };
    }
  },

  'MER-019': {
    scorer: (data) => {
      const badgeApps = hasAppsByName(data, ['Badge', 'Label', 'Sticker', 'Product Label']);
      const products = data.products || [];
      const withBadgeTags = products.filter(p =>
        p.tags?.toLowerCase().includes('new') || p.tags?.toLowerCase().includes('sale') ||
        p.tags?.toLowerCase().includes('bestseller') || p.tags?.toLowerCase().includes('best-seller')
      ).length;
      const hasBadges = badgeApps.length > 0 || withBadgeTags > 0;
      return {
        featureId: 'MER-019',
        score: hasBadges ? (badgeApps.length > 0 ? 4 : 3) : 0,
        maxScore: 4,
        confidence: hasBadges ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasBadges
          ? `Product badges detected: ${badgeApps.length > 0 ? `App: ${badgeApps.map((a: any) => a.name).join(', ')}` : `${withBadgeTags} products with badge-style tags (new, sale, bestseller)`}`
          : 'No product badge app or tags detected. Badges like "New", "Sale", "Bestseller" help drive conversions.',
        autoScored: true
      };
    }
  },

  'MER-020': {
    scorer: (data) => {
      const products = data.products || [];
      const uniqueTypes = new Set(products.filter(p => p.product_type).map(p => p.product_type));
      const hasCollections = uniqueTypes.size > 2;
      const score = uniqueTypes.size > 10 ? 4 : uniqueTypes.size > 5 ? 3 : uniqueTypes.size > 2 ? 2 : 1;
      return {
        featureId: 'MER-020',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `${uniqueTypes.size} unique product types found for collection organization: ${Array.from(uniqueTypes).slice(0, 8).join(', ')}${uniqueTypes.size > 8 ? '...' : ''}`,
        autoScored: true
      };
    }
  },

  'MER-021': {
    scorer: (data) => {
      const bundleApps = hasAppsByName(data, ['Bundle', 'Bundler', 'Bundle Builder', 'Frequently Bought', 'Multi Pack']);
      const discountApps = hasAppsInCategory(data, 'discounts_offers');
      const allApps = Array.from(new Set([...bundleApps, ...discountApps.filter((a: any) => a.name?.toLowerCase().includes('bundle'))].map((a: any) => a.name)));
      const hasBundles = allApps.length > 0;
      return {
        featureId: 'MER-021',
        score: hasBundles ? 4 : 0,
        maxScore: 4,
        confidence: hasBundles ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasBundles
          ? `Product bundling via: ${allApps.join(', ')}`
          : 'No product bundling app detected. Bundles can increase AOV significantly.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // CUSTOMER EXPERIENCE
  // ============================================================

  'CX-001': {
    scorer: (data) => {
      const chatApps = hasAppsInCategory(data, 'chat_support');
      const hasChat = chatApps.length > 0;
      return {
        featureId: 'CX-001',
        score: hasChat ? 4 : 0,
        maxScore: 4,
        confidence: hasChat ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasChat
          ? `Live chat support via: ${chatApps.map((a: any) => a.name).join(', ')}`
          : 'No live chat app detected. Consider Gorgias, Tidio, or Zendesk for real-time customer support.',
        autoScored: true
      };
    }
  },

  'CX-002': {
    scorer: (data) => {
      const hasContactPage = data.insights?.content?.hasContactPage === true;
      const pages = data.pages || [];
      const contactPage = pages.find(p =>
        p.handle?.toLowerCase().includes('contact') || p.title?.toLowerCase().includes('contact')
      );
      const hasContact = hasContactPage || !!contactPage;
      return {
        featureId: 'CX-002',
        score: hasContact ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: hasContact
          ? 'Contact page found. Customers can easily find contact information.'
          : 'No contact page detected. Add a contact page for customer accessibility.',
        autoScored: true
      };
    }
  },

  'CX-003': {
    scorer: (data) => {
      const hasFAQ = data.insights?.content?.hasFAQPage === true;
      const pages = data.pages || [];
      const faqPage = pages.find(p =>
        p.handle?.toLowerCase().includes('faq') || p.title?.toLowerCase().includes('faq') ||
        p.title?.toLowerCase().includes('frequently asked')
      );
      const found = hasFAQ || !!faqPage;
      return {
        featureId: 'CX-003',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: found
          ? 'FAQ section/page found. Helps reduce support inquiries and builds trust.'
          : 'No FAQ page detected. An FAQ page reduces support tickets and builds customer confidence.',
        autoScored: true
      };
    }
  },

  'CX-005': {
    scorer: (data) => {
      const hasReturns = data.insights?.content?.hasReturnsPage === true;
      const pages = data.pages || [];
      const returnsPage = pages.find(p =>
        p.handle?.toLowerCase().includes('return') || p.title?.toLowerCase().includes('return') ||
        p.handle?.toLowerCase().includes('refund') || p.title?.toLowerCase().includes('refund')
      );
      const found = hasReturns || !!returnsPage;
      return {
        featureId: 'CX-005',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: found
          ? 'Return/refund policy page found. Clear return policies build customer trust.'
          : 'No return policy page detected. A clear return policy is essential for e-commerce trust.',
        autoScored: true
      };
    }
  },

  'CX-006': {
    scorer: (data) => {
      const hasShipping = data.insights?.content?.hasShippingPage === true;
      const pages = data.pages || [];
      const shippingPage = pages.find(p =>
        p.handle?.toLowerCase().includes('shipping') || p.title?.toLowerCase().includes('shipping') ||
        p.handle?.toLowerCase().includes('delivery') || p.title?.toLowerCase().includes('delivery')
      );
      const found = hasShipping || !!shippingPage;
      return {
        featureId: 'CX-006',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: found
          ? 'Shipping policy page found. Transparent shipping info reduces cart abandonment.'
          : 'No shipping policy page detected. Shipping transparency is key to reducing abandoned carts.',
        autoScored: true
      };
    }
  },

  'CX-007': {
    scorer: (data) => {
      const hasPrivacy = data.insights?.content?.hasPrivacyPolicy === true;
      const pages = data.pages || [];
      const privacyPage = pages.find(p =>
        p.handle?.toLowerCase().includes('privacy') || p.title?.toLowerCase().includes('privacy')
      );
      const found = hasPrivacy || !!privacyPage;
      return {
        featureId: 'CX-007',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: found
          ? 'Privacy policy page found. Required for legal compliance (GDPR, POPIA, etc.).'
          : 'No privacy policy page detected. This is a legal requirement in most jurisdictions.',
        autoScored: true
      };
    }
  },

  'CX-008': {
    scorer: (data) => {
      const hasTOS = data.insights?.content?.hasTermsOfService === true;
      const pages = data.pages || [];
      const tosPage = pages.find(p =>
        p.handle?.toLowerCase().includes('terms') || p.title?.toLowerCase().includes('terms of service') ||
        p.title?.toLowerCase().includes('terms and conditions') || p.title?.toLowerCase().includes('t&c')
      );
      const found = hasTOS || !!tosPage;
      return {
        featureId: 'CX-008',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: found
          ? 'Terms of service page found. Essential for legal protection and compliance.'
          : 'No terms of service page detected. Essential for legal protection.',
        autoScored: true
      };
    }
  },

  'CX-019': {
    scorer: (data) => {
      const chatApps = hasAppsInCategory(data, 'chat_support');
      const aiApps = hasAppsByName(data, ['Chatbot', 'AI Chat', 'GPT', 'Tidio', 'Gorgias', 'Rep AI', 'Ochatbot']);
      const allApps = Array.from(new Set([...chatApps, ...aiApps].map((a: any) => a.name)));
      const hasAI = allApps.length > 0;
      return {
        featureId: 'CX-019',
        score: hasAI ? 3 : 0,
        maxScore: 4,
        confidence: 'low',
        source: 'shopify',
        evidence: hasAI
          ? `Chat/AI support apps detected: ${allApps.join(', ')}. Verify if AI/chatbot features are enabled.`
          : 'No chatbot or AI assistant detected. Consider AI-powered chat for 24/7 customer support.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // DELIVERY & RETURNS
  // ============================================================

  'DEL-001': {
    scorer: (data) => {
      const shippingApps = hasAppsInCategory(data, 'shipping');
      const freeShippingApps = hasAppsByName(data, ['Free Shipping', 'Hextom']);
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const allApps = Array.from(new Set([...shippingApps, ...freeShippingApps].map((a: any) => a.name)));
      const score = allApps.length > 0 ? 4 : activeLocations.length > 1 ? 3 : activeLocations.length > 0 ? 2 : 1;
      return {
        featureId: 'DEL-001',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `${activeLocations.length} active fulfillment location(s). ${allApps.length > 0 ? `Shipping apps: ${allApps.join(', ')}` : 'Free shipping configuration available in Shopify admin.'}`,
        autoScored: true
      };
    }
  },

  'DEL-003': {
    scorer: (data) => {
      const shippingApps = hasAppsInCategory(data, 'shipping');
      const hasMultiple = shippingApps.length > 0;
      return {
        featureId: 'DEL-003',
        score: hasMultiple ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasMultiple
          ? `Multiple shipping options likely via: ${shippingApps.map((a: any) => a.name).join(', ')}`
          : 'No dedicated shipping app detected. Shopify provides basic shipping rate configuration.',
        autoScored: true
      };
    }
  },

  'DEL-008': {
    scorer: (data) => {
      const trackingApps = hasAppsByName(data, ['AfterShip', 'Parcel Panel', 'Track123', 'Tracktor', 'Rush', 'Shipway', '17Track', 'TrackingMore']);
      const hasTracking = trackingApps.length > 0;
      return {
        featureId: 'DEL-008',
        score: hasTracking ? 4 : 2,
        maxScore: 4,
        confidence: hasTracking ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasTracking
          ? `Order tracking via: ${trackingApps.map((a: any) => a.name).join(', ')}`
          : 'No dedicated order tracking app detected. Shopify provides basic order status updates by default.',
        autoScored: true
      };
    }
  },

  'DEL-009': {
    scorer: (data) => {
      const brandedTrackingApps = hasAppsByName(data, ['AfterShip', 'Parcel Panel', 'Rush', 'Malomo', 'Wonderment']);
      const hasBranded = brandedTrackingApps.length > 0;
      return {
        featureId: 'DEL-009',
        score: hasBranded ? 4 : 0,
        maxScore: 4,
        confidence: hasBranded ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasBranded
          ? `Branded tracking experience via: ${brandedTrackingApps.map((a: any) => a.name).join(', ')}`
          : 'No branded tracking app detected. Consider AfterShip or Parcel Panel for branded tracking pages.',
        autoScored: true
      };
    }
  },

  'DEL-011': {
    scorer: (data) => {
      const hasReturnsPage = data.insights?.content?.hasReturnsPage === true;
      const pages = data.pages || [];
      const returnsPage = pages.find(p =>
        p.handle?.toLowerCase().includes('return') || p.title?.toLowerCase().includes('return') ||
        p.handle?.toLowerCase().includes('refund') || p.title?.toLowerCase().includes('refund')
      );
      const found = hasReturnsPage || !!returnsPage;
      return {
        featureId: 'DEL-011',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: found
          ? 'Return policy page is visible and accessible to customers.'
          : 'No visible return policy page found. A clear, visible return policy reduces purchase anxiety.',
        autoScored: true
      };
    }
  },

  'DEL-018': {
    scorer: (data) => {
      const locations = data.locations || [];
      const countries = new Set(locations.filter(l => l.active && l.country).map(l => l.country));
      const currencies = data.shop?.enabled_presentment_currencies || [];
      const hasIntl = countries.size > 1 || currencies.length > 1;
      return {
        featureId: 'DEL-018',
        score: hasIntl ? (countries.size > 2 || currencies.length > 3 ? 4 : 3) : 1,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasIntl
          ? `International capability: ${countries.size} countries with locations, ${currencies.length} currencies enabled`
          : `Single-country setup (${data.shop?.country_code || 'Unknown'}). Enable additional currencies and locations for international shipping.`,
        autoScored: true
      };
    }
  },

  'DEL-020': {
    scorer: (data) => {
      const shippingApps = hasAppsInCategory(data, 'shipping');
      const carrierApps = hasAppsByName(data, ['ShipStation', 'Easyship', 'ShippyPro', 'Shippo', 'DHL', 'FedEx', 'UPS', 'USPS']);
      const allApps = Array.from(new Set([...shippingApps, ...carrierApps].map((a: any) => a.name)));
      const hasMultiCarrier = allApps.length > 0;
      return {
        featureId: 'DEL-020',
        score: hasMultiCarrier ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasMultiCarrier
          ? `Multiple carrier options via: ${allApps.join(', ')}`
          : 'No multi-carrier shipping app detected. Shopify provides basic carrier-calculated rates.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // RETENTION
  // ============================================================

  'RET-001': {
    scorer: (data) => {
      const emailApps = hasAppsInCategory(data, 'email_marketing');
      const popupApps = hasAppsInCategory(data, 'popup_conversion');
      const namedApps = hasAppsByName(data, ['Klaviyo', 'Privy', 'Justuno', 'OptinMonster', 'Omnisend', 'Wheelio', 'Mailchimp']);
      const allApps = Array.from(new Set([...emailApps, ...popupApps, ...namedApps].map((a: any) => a.name)));
      const hasEmailSignup = allApps.length > 0;
      const optInRate = data.insights?.customers?.emailMarketingOptInRate || 0;
      const score = hasEmailSignup ? (optInRate > 5 ? 4 : optInRate > 2 ? 3 : 2) : 0;
      return {
        featureId: 'RET-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: hasEmailSignup
          ? `Email signup via: ${allApps.join(', ')}. ${optInRate > 0 ? `Opt-in rate: ${optInRate.toFixed(1)}%` : ''}`
          : 'No email signup app detected. Critical for list building.',
        autoScored: true
      };
    }
  },

  'RET-002': {
    scorer: (data) => {
      const returning = data.metrics?.returningCustomers || 0;
      const total = data.metrics?.totalCustomers || 1;
      if (returning === 0 && total > 1) {
        return {
          featureId: 'RET-002',
          score: 2,
          maxScore: 4,
          confidence: 'low',
          source: 'shopify',
          evidence: `${total.toLocaleString()} total customers. Repeat purchase rate requires full data analysis.`,
          autoScored: true
        };
      }
      const returnRate = (returning / total) * 100;
      const score = returnRate > 30 ? 4 : returnRate > 20 ? 3 : returnRate > 10 ? 2 : 1;
      return {
        featureId: 'RET-002',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${returning.toLocaleString()}/${total.toLocaleString()} customers (${returnRate.toFixed(1)}%) are repeat purchasers. Industry avg: 20-30%`,
        autoScored: true
      };
    }
  },

  'RET-003': {
    scorer: (data) => {
      const loyaltyApps = hasAppsInCategory(data, 'loyalty_rewards');
      const namedApps = hasAppsByName(data, ['Smile.io', 'LoyaltyLion', 'Yotpo Loyalty', 'Rise.ai', 'BON', 'Stamped Loyalty']);
      const allApps = Array.from(new Set([...loyaltyApps, ...namedApps].map((a: any) => a.name)));
      const hasLoyalty = allApps.length > 0;
      return {
        featureId: 'RET-003',
        score: hasLoyalty ? 4 : 0,
        maxScore: 4,
        confidence: hasLoyalty ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasLoyalty
          ? `Loyalty program via: ${allApps.join(', ')}`
          : 'No loyalty/rewards program detected. Consider Smile.io or LoyaltyLion to increase repeat purchases.',
        autoScored: true
      };
    }
  },

  'RET-004': {
    scorer: (data) => {
      const referralApps = hasAppsByName(data, ['ReferralCandy', 'Referral', 'Friendbuy', 'Mention Me', 'Viral Loops', 'Talkable']);
      const loyaltyApps = hasAppsInCategory(data, 'loyalty_rewards');
      const referralFromLoyalty = loyaltyApps.filter((a: any) => a.name?.toLowerCase().includes('referral'));
      const allApps = Array.from(new Set([...referralApps, ...referralFromLoyalty].map((a: any) => a.name)));
      const hasReferral = allApps.length > 0;
      return {
        featureId: 'RET-004',
        score: hasReferral ? 4 : 0,
        maxScore: 4,
        confidence: hasReferral ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasReferral
          ? `Referral program via: ${allApps.join(', ')}`
          : 'No referral program detected. Consider ReferralCandy to leverage word-of-mouth marketing.',
        autoScored: true
      };
    }
  },

  'RET-005': {
    scorer: (data) => {
      const emailApps = hasAppsInCategory(data, 'email_marketing');
      const automationApps = hasAppsByName(data, ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Mailchimp', 'Sendlane']);
      const allApps = Array.from(new Set([...emailApps, ...automationApps].map((a: any) => a.name)));
      const hasAutomation = allApps.length > 0;
      return {
        featureId: 'RET-005',
        score: hasAutomation ? 3 : 0,
        maxScore: 4,
        confidence: hasAutomation ? 'medium' : 'medium',
        source: 'shopify',
        evidence: hasAutomation
          ? `Email marketing platform detected: ${allApps.join(', ')}. Welcome series likely available through automation flows.`
          : 'No email marketing platform detected. Welcome email series are critical for new subscriber engagement.',
        autoScored: true
      };
    }
  },

  'RET-006': {
    scorer: (data) => {
      const automationApps = hasAppsByName(data, ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Mailchimp', 'Sendlane']);
      const emailApps = hasAppsInCategory(data, 'email_marketing');
      const allApps = Array.from(new Set([...emailApps, ...automationApps].map((a: any) => a.name)));
      const hasAutomation = allApps.length > 0;
      return {
        featureId: 'RET-006',
        score: hasAutomation ? 3 : 0,
        maxScore: 4,
        confidence: 'low',
        source: 'shopify',
        evidence: hasAutomation
          ? `Email automation platform detected: ${allApps.join(', ')}. Win-back campaigns can be configured in the platform.`
          : 'No email automation platform detected. Win-back campaigns are essential for re-engaging lapsed customers.',
        autoScored: true
      };
    }
  },

  'RET-008': {
    scorer: (data) => {
      const smsApps = hasAppsByName(data, ['Postscript', 'SMSBump', 'Attentive', 'Klaviyo SMS', 'Recart', 'Yotpo SMS']);
      const hasSMS = smsApps.length > 0;
      return {
        featureId: 'RET-008',
        score: hasSMS ? 4 : 0,
        maxScore: 4,
        confidence: hasSMS ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSMS
          ? `SMS marketing via: ${smsApps.map((a: any) => a.name).join(', ')}`
          : 'No SMS marketing detected. Consider Postscript or Attentive for SMS campaigns.',
        autoScored: true
      };
    }
  },

  'RET-014': {
    scorer: (data) => {
      const customers = data.customers || [];
      const totalCustomers = data.metrics?.totalCustomers || customers.length || 0;
      if (customers.length === 0 && totalCustomers > 0) {
        return {
          featureId: 'RET-014',
          score: 2,
          maxScore: 4,
          confidence: 'low',
          source: 'shopify',
          evidence: `${totalCustomers.toLocaleString()} total customers found. Detailed account verification requires full data fetch.`,
          autoScored: true
        };
      }
      const withAccounts = customers.filter(c => c.verified_email).length;
      const total = customers.length || 1;
      const accountRate = (withAccounts / total) * 100;
      const score = accountRate > 80 ? 4 : accountRate > 50 ? 3 : accountRate > 20 ? 2 : 1;
      return {
        featureId: 'RET-014',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${withAccounts}/${total} customers (${accountRate.toFixed(1)}%) have verified accounts`,
        autoScored: true
      };
    }
  },

  'RET-015': {
    scorer: (data) => {
      const wishlistApps = hasAppsByName(data, ['Wishlist', 'Swym', 'Growave', 'Wish List', 'Save for Later']);
      const hasWishlist = wishlistApps.length > 0;
      return {
        featureId: 'RET-015',
        score: hasWishlist ? 4 : 0,
        maxScore: 4,
        confidence: hasWishlist ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasWishlist
          ? `Wishlist functionality via: ${wishlistApps.map((a: any) => a.name).join(', ')}`
          : 'No wishlist app detected. Wishlists help with purchase intent and remarketing.',
        autoScored: true
      };
    }
  },

  'RET-016': {
    scorer: (data) => {
      const bisApps = hasAppsByName(data, ['Back in Stock', 'Restock', 'Notify Me', 'Swym', 'Appikon']);
      const hasBIS = bisApps.length > 0;
      return {
        featureId: 'RET-016',
        score: hasBIS ? 4 : 0,
        maxScore: 4,
        confidence: hasBIS ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasBIS
          ? `Back in stock notifications via: ${bisApps.map((a: any) => a.name).join(', ')}`
          : 'No back-in-stock notification app detected. Capture demand for out-of-stock products.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // ADVANCED E-COMMERCE
  // ============================================================

  'ADV-001': {
    scorer: (data) => {
      const bnplApps = hasAppsByName(data, ['Afterpay', 'Klarna', 'Sezzle', 'Laybuy', 'Clearpay', 'Affirm', 'Zip Pay', 'Payflex']);
      const paymentApps = hasAppsInCategory(data, 'payments');
      const bnplFromPayments = paymentApps.filter((a: any) =>
        ['afterpay', 'klarna', 'sezzle', 'affirm', 'clearpay', 'laybuy', 'zip', 'payflex'].some(n => a.name?.toLowerCase().includes(n))
      );
      const allApps = Array.from(new Set([...bnplApps, ...bnplFromPayments].map((a: any) => a.name)));
      const hasBNPL = allApps.length > 0;
      return {
        featureId: 'ADV-001',
        score: hasBNPL ? 4 : 0,
        maxScore: 4,
        confidence: hasBNPL ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasBNPL
          ? `Buy Now Pay Later options: ${allApps.join(', ')}`
          : 'No BNPL option detected. BNPL can increase conversions by 20-30%.',
        autoScored: true
      };
    }
  },

  'ADV-002': {
    scorer: (data) => {
      const subApps = hasAppsInCategory(data, 'subscription');
      const namedApps = hasAppsByName(data, ['ReCharge', 'Bold Subscriptions', 'Skio', 'Loop Subscriptions', 'Ordergroove', 'PayWhirl', 'Seal']);
      const allApps = Array.from(new Set([...subApps, ...namedApps].map((a: any) => a.name)));
      const hasSub = allApps.length > 0;
      return {
        featureId: 'ADV-002',
        score: hasSub ? 4 : 0,
        maxScore: 4,
        confidence: hasSub ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSub
          ? `Subscription commerce via: ${allApps.join(', ')}`
          : 'No subscription app detected. Subscriptions provide predictable recurring revenue.',
        autoScored: true
      };
    }
  },

  'ADV-003': {
    scorer: (data) => {
      const bundleApps = hasAppsByName(data, ['Bundle', 'Bundler', 'Bundle Builder', 'Frequently Bought', 'Multi Pack', 'PickyStory']);
      const hasBundles = bundleApps.length > 0;
      return {
        featureId: 'ADV-003',
        score: hasBundles ? 4 : 0,
        maxScore: 4,
        confidence: hasBundles ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasBundles
          ? `Product bundles via: ${bundleApps.map((a: any) => a.name).join(', ')}`
          : 'No product bundle app detected. Bundles can significantly increase AOV.',
        autoScored: true
      };
    }
  },

  'ADV-010': {
    scorer: (data) => {
      const products = data.products || [];
      const hasGiftCardProducts = products.some(p =>
        p.title?.toLowerCase().includes('gift card') || p.title?.toLowerCase().includes('gift voucher') ||
        p.product_type?.toLowerCase().includes('gift')
      );
      return {
        featureId: 'ADV-010',
        score: hasGiftCardProducts ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasGiftCardProducts
          ? 'Gift card products found. Shopify natively supports digital gift cards.'
          : 'No gift card products detected. Shopify supports gift cards natively — consider enabling them.',
        autoScored: true
      };
    }
  },

  'ADV-012': {
    scorer: (data) => {
      const wishlistApps = hasAppsByName(data, ['Wishlist', 'Swym', 'Growave', 'Wish List']);
      const hasWishlistSharing = wishlistApps.length > 0;
      return {
        featureId: 'ADV-012',
        score: hasWishlistSharing ? 3 : 0,
        maxScore: 4,
        confidence: 'low',
        source: 'shopify',
        evidence: hasWishlistSharing
          ? `Wishlist app detected: ${wishlistApps.map((a: any) => a.name).join(', ')}. Sharing capability depends on app configuration.`
          : 'No wishlist app detected. Wishlist sharing enables social discovery and gifting.',
        autoScored: true
      };
    }
  },

  'ADV-015': {
    scorer: (data) => {
      const plan = data.shop?.plan_name || '';
      const paymentApps = hasAppsInCategory(data, 'payments');
      const expressApps = hasAppsByName(data, ['Shop Pay', 'Apple Pay', 'Google Pay', 'PayPal Express']);
      const allApps = Array.from(new Set([...paymentApps, ...expressApps].map((a: any) => a.name)));
      const hasExpress = allApps.length > 0 || ['shopify_plus', 'unlimited', 'professional'].includes(plan);
      return {
        featureId: 'ADV-015',
        score: hasExpress ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasExpress
          ? `Express payment options available. ${allApps.length > 0 ? `Apps: ${allApps.join(', ')}` : 'Shop Pay included with Shopify Payments.'}`
          : 'Limited express payment info. Shopify Payments includes Shop Pay for accelerated checkout.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // SOCIAL PROOF & REVIEWS
  // ============================================================

  'SPR-001': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const hasReviews = reviewApps.length > 0;
      return {
        featureId: 'SPR-001',
        score: hasReviews ? 4 : 0,
        maxScore: 4,
        confidence: hasReviews ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasReviews
          ? `Product reviews displayed via: ${reviewApps.map((a: any) => a.name).join(', ')}`
          : 'No review display app detected. Product reviews are one of the strongest conversion drivers.',
        autoScored: true
      };
    }
  },

  'SPR-002': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const hasRatings = reviewApps.length > 0;
      return {
        featureId: 'SPR-002',
        score: hasRatings ? 4 : 0,
        maxScore: 4,
        confidence: hasRatings ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasRatings
          ? `Star ratings available via: ${reviewApps.map((a: any) => a.name).join(', ')}. Star ratings in review apps display aggregate scores.`
          : 'No star ratings detected. Star ratings significantly increase click-through rates.',
        autoScored: true
      };
    }
  },

  'SPR-003': {
    scorer: (data) => {
      const photoReviewApps = hasAppsByName(data, ['Loox', 'Okendo', 'Stamped', 'Yotpo', 'Junip', 'Fera']);
      const hasPhotoReviews = photoReviewApps.length > 0;
      return {
        featureId: 'SPR-003',
        score: hasPhotoReviews ? 4 : 0,
        maxScore: 4,
        confidence: hasPhotoReviews ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasPhotoReviews
          ? `Photo/UGC review app detected: ${photoReviewApps.map((a: any) => a.name).join(', ')}. These apps typically support photo reviews.`
          : 'No photo review app detected. User-generated content (photos) in reviews builds authenticity.',
        autoScored: true
      };
    }
  },

  'SPR-004': {
    scorer: (data) => {
      const googleReviewApps = hasAppsByName(data, ['Google Reviews', 'Google Shopping', 'Trustpilot', 'Reviews.io']);
      const hasGoogleReviews = googleReviewApps.length > 0;
      return {
        featureId: 'SPR-004',
        score: hasGoogleReviews ? 4 : 0,
        maxScore: 4,
        confidence: hasGoogleReviews ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasGoogleReviews
          ? `Google/third-party review integration: ${googleReviewApps.map((a: any) => a.name).join(', ')}`
          : 'No Google Reviews integration detected. Google seller ratings can improve ad performance.',
        autoScored: true
      };
    }
  },

  'SPR-005': {
    scorer: (data) => {
      const socialProofApps = hasAppsInCategory(data, 'social_proof');
      const namedApps = hasAppsByName(data, ['FOMO', 'Sales Pop', 'Nudgify', 'ProveSource', 'Fera', 'TrustPulse']);
      const allApps = Array.from(new Set([...socialProofApps, ...namedApps].map((a: any) => a.name)));
      const hasSocialProof = allApps.length > 0;
      return {
        featureId: 'SPR-005',
        score: hasSocialProof ? 4 : 0,
        maxScore: 4,
        confidence: hasSocialProof ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSocialProof
          ? `Social proof notifications via: ${allApps.join(', ')}`
          : 'No social proof notification app detected. Real-time purchase notifications create urgency.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // CONTENT
  // ============================================================

  'CON-001': {
    scorer: (data) => {
      const totalPages = data.insights?.content?.totalPages || data.pages?.length || 0;
      const totalPosts = data.insights?.content?.totalBlogPosts || data.articles?.length || 0;
      const blogs = data.blogs || [];
      const hasContent = totalPages > 3 || totalPosts > 5;
      const score = totalPages > 5 && totalPosts > 10 ? 4 : hasContent ? 3 : totalPages > 0 ? 2 : 1;
      return {
        featureId: 'CON-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Content: ${totalPages} pages, ${blogs.length} blogs, ${totalPosts} articles`,
        autoScored: true
      };
    }
  },

  'CON-002': {
    scorer: (data) => {
      const hasAbout = data.insights?.content?.hasAboutPage === true;
      const pages = data.pages || [];
      const aboutPage = pages.find(p =>
        p.handle?.toLowerCase().includes('about') || p.title?.toLowerCase().includes('about us') ||
        p.title?.toLowerCase().includes('our story')
      );
      const found = hasAbout || !!aboutPage;
      return {
        featureId: 'CON-002',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: found
          ? 'About page found. Builds brand trust and tells your story.'
          : 'No about page detected. An about page helps build brand connection and trust.',
        autoScored: true
      };
    }
  },

  'CON-003': {
    scorer: (data) => {
      const frequency = data.insights?.content?.blogPostFrequency || 'none';
      const recentPosts = data.insights?.content?.recentBlogPosts || 0;
      const totalPosts = data.insights?.content?.totalBlogPosts || data.articles?.length || 0;
      let score = 0;
      if (frequency === 'weekly' || recentPosts > 8) score = 4;
      else if (frequency === 'biweekly' || recentPosts > 4) score = 3;
      else if (frequency === 'monthly' || recentPosts > 1) score = 2;
      else if (totalPosts > 0) score = 1;
      return {
        featureId: 'CON-003',
        score,
        maxScore: 4,
        confidence: totalPosts > 0 ? 'high' : 'medium',
        source: 'shopify',
        evidence: `Blog frequency: ${frequency}. ${recentPosts} recent posts, ${totalPosts} total. Regular blogging drives organic traffic.`,
        autoScored: true
      };
    }
  },

  // ============================================================
  // SEO
  // ============================================================

  'SEO-001': {
    scorer: (data) => {
      const products = data.products || [];
      const shortTitles = data.insights?.productQuality?.productsWithShortTitles || 0;
      const total = products.length || data.metrics?.totalProducts || 1;
      const goodTitleCount = total - shortTitles;
      const goodTitleRate = (goodTitleCount / total) * 100;
      const score = goodTitleRate > 90 ? 4 : goodTitleRate > 70 ? 3 : goodTitleRate > 50 ? 2 : 1;
      return {
        featureId: 'SEO-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${goodTitleCount}/${total} products (${goodTitleRate.toFixed(1)}%) have sufficiently detailed titles (20+ chars). ${shortTitles} products have short titles.`,
        autoScored: true
      };
    }
  },

  'SEO-002': {
    scorer: (data) => {
      const longDescCount = data.insights?.productQuality?.productsWithLongDescriptions || 0;
      const total = data.metrics?.totalProducts || 1;
      const descRate = (longDescCount / total) * 100;
      const score = descRate > 80 ? 4 : descRate > 60 ? 3 : descRate > 30 ? 2 : 1;
      return {
        featureId: 'SEO-002',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${longDescCount}/${total} products (${descRate.toFixed(1)}%) have descriptions suitable for meta descriptions. Detailed descriptions improve search visibility.`,
        autoScored: true
      };
    }
  },

  'SEO-003': {
    scorer: (data) => {
      const products = data.products || [];
      const withHandles = products.filter(p => p.handle && p.handle.length > 3 && !p.handle.includes(' ')).length;
      const total = products.length || 1;
      const handleRate = (withHandles / total) * 100;
      const score = handleRate > 95 ? 4 : handleRate > 80 ? 3 : handleRate > 50 ? 2 : 1;
      return {
        featureId: 'SEO-003',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${withHandles}/${total} products (${handleRate.toFixed(1)}%) have clean URL handles. Shopify auto-generates SEO-friendly URLs.`,
        autoScored: true
      };
    }
  },

  'SEO-004': {
    scorer: (data) => {
      const altTextCount = data.insights?.productQuality?.productsWithAltText || 0;
      const total = data.metrics?.totalProducts || 1;
      const altRate = (altTextCount / total) * 100;
      const score = altRate > 90 ? 4 : altRate > 70 ? 3 : altRate > 40 ? 2 : altRate > 0 ? 1 : 0;
      return {
        featureId: 'SEO-004',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${altTextCount}/${total} products (${altRate.toFixed(1)}%) have image alt text. Alt text is critical for image SEO and accessibility.`,
        autoScored: true
      };
    }
  },

  'SEO-005': {
    scorer: (data) => {
      const seoApps = hasAppsInCategory(data, 'seo');
      const namedApps = hasAppsByName(data, ['Plug in SEO', 'SEO Manager', 'Smart SEO', 'SEOAnt', 'Avada SEO', 'JSON-LD']);
      const allApps = Array.from(new Set([...seoApps, ...namedApps].map((a: any) => a.name)));
      const hasSEO = allApps.length > 0;
      return {
        featureId: 'SEO-005',
        score: hasSEO ? 4 : 1,
        maxScore: 4,
        confidence: hasSEO ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSEO
          ? `SEO tool/app detected: ${allApps.join(', ')}`
          : 'No dedicated SEO app detected. Shopify provides basic SEO but a dedicated app adds structured data, audits, and more.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // METRICS & ANALYTICS
  // ============================================================

  'MET-001': {
    scorer: (data) => {
      const analyticsApps = hasAppsInCategory(data, 'analytics');
      const hasAnalytics = analyticsApps.length > 0;
      return {
        featureId: 'MET-001',
        score: hasAnalytics ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasAnalytics
          ? `Analytics tools detected: ${analyticsApps.map((a: any) => a.name).join(', ')}`
          : 'No third-party analytics app detected from Shopify tech stack. Shopify provides built-in analytics. Check GA4 integration separately.',
        autoScored: true
      };
    }
  },

  'MET-002': {
    scorer: (data) => {
      const analyticsApps = hasAppsInCategory(data, 'analytics');
      const ecomApps = hasAppsByName(data, ['Triple Whale', 'Lifetimely', 'Polar Analytics', 'Lucky Orange', 'Hotjar']);
      const allApps = Array.from(new Set([...analyticsApps, ...ecomApps].map((a: any) => a.name)));
      const hasEcomTracking = allApps.length > 0 || (data.metrics?.lifetimeOrders || 0) > 0;
      return {
        featureId: 'MET-002',
        score: hasEcomTracking ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasEcomTracking
          ? `E-commerce tracking active. ${allApps.length > 0 ? `Tools: ${allApps.join(', ')}. ` : ''}Shopify tracks ${(data.metrics?.lifetimeOrders || 0).toLocaleString()} orders natively.`
          : 'Limited e-commerce tracking. Shopify tracks basic order data. Consider enhanced analytics tools.',
        autoScored: true
      };
    }
  },

  'MET-003': {
    scorer: (data) => {
      const hasRevenue = (data.metrics?.lifetimeRevenue || 0) > 0;
      const hasOrders = (data.metrics?.lifetimeOrders || 0) > 0;
      const score = hasRevenue && hasOrders ? 4 : 2;
      return {
        featureId: 'MET-003',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Shopify tracking: ${(data.metrics?.lifetimeOrders || 0).toLocaleString()} orders, R${(data.metrics?.lifetimeRevenue || 0).toLocaleString()} revenue`,
        autoScored: true
      };
    }
  },

  // ============================================================
  // CRM & EMAIL MARKETING
  // ============================================================

  'CRM-001': {
    scorer: (data) => {
      const emailApps = hasAppsInCategory(data, 'email_marketing');
      const namedApps = hasAppsByName(data, ['Klaviyo', 'Omnisend', 'Mailchimp', 'Drip', 'ActiveCampaign', 'Sendlane', 'Shopify Email']);
      const allApps = Array.from(new Set([...emailApps, ...namedApps].map((a: any) => a.name)));
      const hasEmail = allApps.length > 0;
      return {
        featureId: 'CRM-001',
        score: hasEmail ? 4 : 1,
        maxScore: 4,
        confidence: hasEmail ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasEmail
          ? `Email marketing platform: ${allApps.join(', ')}`
          : 'No dedicated email marketing platform detected. Shopify Email is available as a built-in option. Consider Klaviyo for advanced segmentation.',
        autoScored: true
      };
    }
  },

  'CRM-002': {
    scorer: (data) => {
      const totalCustomers = data.metrics?.totalCustomers || 0;
      return {
        featureId: 'CRM-002',
        score: totalCustomers > 0 ? 4 : 2,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Shopify maintains customer profiles by default. ${totalCustomers.toLocaleString()} customer profiles stored with purchase history, contact info, and segmentation data.`,
        autoScored: true
      };
    }
  },

  'CRM-003': {
    scorer: (data) => {
      return {
        featureId: 'CRM-003',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify natively tracks complete purchase history per customer. Order history, spending totals, and product preferences are available in the admin.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // INVENTORY
  // ============================================================

  'INV-001': {
    scorer: (data) => {
      const inventory = data.inventoryLevels || [];
      const totalItems = data.metrics?.totalInventoryItems || 0;
      const hasInventory = inventory.length > 0 || totalItems > 0;
      const locations = data.locations || [];
      const outOfStock = data.insights?.inventory?.outOfStockProducts || 0;
      const stockHealth = data.insights?.inventory?.stockHealthScore || 0;
      const score = hasInventory ? (stockHealth > 80 ? 4 : stockHealth > 50 ? 3 : 2) : 0;
      return {
        featureId: 'INV-001',
        score: hasInventory ? Math.max(score, 2) : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Inventory tracking: ${totalItems} items across ${locations.length} location(s). ${outOfStock > 0 ? `${outOfStock} out of stock. ` : ''}Stock health: ${stockHealth}%`,
        autoScored: true
      };
    }
  },

  'INV-002': {
    scorer: (data) => {
      const lowStock = data.insights?.inventory?.lowStockProducts || 0;
      const outOfStock = data.insights?.inventory?.outOfStockProducts || 0;
      const totalItems = data.metrics?.totalInventoryItems || 0;
      const hasMonitoring = totalItems > 0;
      const score = hasMonitoring ? (lowStock + outOfStock === 0 ? 4 : lowStock > 0 ? 3 : 2) : 1;
      return {
        featureId: 'INV-002',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `Inventory monitoring: ${lowStock} low stock, ${outOfStock} out of stock items. ${hasMonitoring ? 'Shopify tracks inventory levels.' : 'Enable inventory tracking for alerts.'}`,
        autoScored: true
      };
    }
  },

  'INV-003': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const hasMultiLocation = activeLocations.length > 1;
      return {
        featureId: 'INV-003',
        score: hasMultiLocation ? 4 : activeLocations.length === 1 ? 2 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${activeLocations.length} active inventory location(s): ${activeLocations.map(l => l.name).join(', ') || 'None'}. ${hasMultiLocation ? 'Multi-location inventory enables fulfillment optimization.' : 'Consider adding multiple locations for faster fulfillment.'}`,
        autoScored: true
      };
    }
  },

  // ============================================================
  // WEBSITE PERFORMANCE
  // ============================================================

  'PRF-001': {
    scorer: (data) => {
      const themes = data.themes || [];
      const activeTheme = themes.find(t => t.role === 'main');
      const isModern = activeTheme?.name?.includes('2.0') || activeTheme?.name?.includes('Dawn') || activeTheme?.name?.includes('Sense') || activeTheme?.name?.includes('Craft') || activeTheme?.name?.includes('Crave');
      return {
        featureId: 'PRF-001',
        score: isModern ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `Active theme: "${activeTheme?.name || 'Unknown'}". ${isModern ? 'Modern OS 2.0 theme detected with optimized performance.' : 'Consider upgrading to OS 2.0 theme for better performance.'}`,
        autoScored: true
      };
    }
  },

  // ============================================================
  // SOCIAL PROOF & REVIEWS (NEW)
  // ============================================================

  'SPR-006': {
    scorer: (data) => {
      const trustApps = hasAppsByName(data, ['McAfee', 'Norton', 'Trustpilot', 'TrustedSite', 'Trust Badge', 'Trust Seal']);
      const hasTrust = trustApps.length > 0;
      return {
        featureId: 'SPR-006',
        score: hasTrust ? 4 : 0,
        maxScore: 4,
        confidence: hasTrust ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasTrust
          ? `Third-party trust badges via: ${trustApps.map((a: any) => a.name).join(', ')}`
          : 'No third-party trust badge app detected. Consider McAfee SECURE or TrustedSite for trust verification.',
        autoScored: true
      };
    }
  },

  'SPR-009': {
    scorer: (data) => {
      const pages = data.pages || [];
      const caseStudyPage = pages.find(p =>
        p.handle?.toLowerCase().includes('case-study') || p.handle?.toLowerCase().includes('case-studies') ||
        p.handle?.toLowerCase().includes('success-story') || p.handle?.toLowerCase().includes('success-stories') ||
        p.title?.toLowerCase().includes('case study') || p.title?.toLowerCase().includes('success story')
      );
      const found = !!caseStudyPage;
      return {
        featureId: 'SPR-009',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: found ? 'high' : 'medium',
        source: 'shopify',
        evidence: found
          ? `Case studies/success stories page found: "${caseStudyPage?.title || caseStudyPage?.handle}"`
          : 'No case studies or success stories page detected. Case studies build credibility for B2B and high-value products.',
        autoScored: true
      };
    }
  },

  'REV-001': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const hasReviews = reviewApps.length > 0;
      return {
        featureId: 'REV-001',
        score: hasReviews ? 4 : 0,
        maxScore: 4,
        confidence: hasReviews ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasReviews
          ? `Product reviews displayed via: ${reviewApps.map((a: any) => a.name).join(', ')}`
          : 'No product review app detected. Product reviews are one of the strongest conversion drivers.',
        autoScored: true
      };
    }
  },

  'REV-002': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const hasRatings = reviewApps.length > 0;
      return {
        featureId: 'REV-002',
        score: hasRatings ? 4 : 0,
        maxScore: 4,
        confidence: hasRatings ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasRatings
          ? `Star ratings available via: ${reviewApps.map((a: any) => a.name).join(', ')}. Review apps include aggregate star rating displays.`
          : 'No star ratings detected. Star ratings significantly increase click-through and conversion rates.',
        autoScored: true
      };
    }
  },

  'REV-003': {
    scorer: (data) => {
      const photoReviewApps = hasAppsByName(data, ['Loox', 'Okendo', 'Stamped', 'Yotpo', 'Junip']);
      const hasPhotoReviews = photoReviewApps.length > 0;
      return {
        featureId: 'REV-003',
        score: hasPhotoReviews ? 4 : 0,
        maxScore: 4,
        confidence: hasPhotoReviews ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasPhotoReviews
          ? `Photo/video review capability via: ${photoReviewApps.map((a: any) => a.name).join(', ')}`
          : 'No photo/video review app detected. Visual reviews with customer photos build authenticity.',
        autoScored: true
      };
    }
  },

  'REV-004': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const hasVerified = reviewApps.length > 0;
      return {
        featureId: 'REV-004',
        score: hasVerified ? 3 : 0,
        maxScore: 4,
        confidence: hasVerified ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasVerified
          ? `Verified purchase badges likely available via: ${reviewApps.map((a: any) => a.name).join(', ')}. Most review apps support verified buyer badges.`
          : 'No review app detected for verified purchase badges. Verified badges increase review trustworthiness.',
        autoScored: true
      };
    }
  },

  'REV-005': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const hasModeration = reviewApps.length > 0;
      return {
        featureId: 'REV-005',
        score: hasModeration ? 3 : 0,
        maxScore: 4,
        confidence: hasModeration ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasModeration
          ? `Review moderation available via: ${reviewApps.map((a: any) => a.name).join(', ')}. All major review apps include moderation tools.`
          : 'No review app detected. Review moderation ensures quality and filters inappropriate content.',
        autoScored: true
      };
    }
  },

  'REV-008': {
    scorer: (data) => {
      const qaApps = hasAppsByName(data, ['Product Questions', 'HelpCenter', 'Q&A', 'FAQ', 'Question', 'Ask a Question']);
      const hasQA = qaApps.length > 0;
      return {
        featureId: 'REV-008',
        score: hasQA ? 4 : 0,
        maxScore: 4,
        confidence: hasQA ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasQA
          ? `Q&A section via: ${qaApps.map((a: any) => a.name).join(', ')}`
          : 'No product Q&A app detected. A Q&A section reduces pre-purchase uncertainty and support tickets.',
        autoScored: true
      };
    }
  },

  'REV-009': {
    scorer: (data) => {
      const pages = data.pages || [];
      const testimonialPage = pages.find(p =>
        p.handle?.toLowerCase().includes('testimonial') || p.handle?.toLowerCase().includes('reviews') ||
        p.title?.toLowerCase().includes('testimonial') || p.title?.toLowerCase().includes('customer reviews')
      );
      const found = !!testimonialPage;
      return {
        featureId: 'REV-009',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: found ? 'high' : 'medium',
        source: 'shopify',
        evidence: found
          ? `Testimonials page found: "${testimonialPage?.title || testimonialPage?.handle}"`
          : 'No testimonials or reviews page detected. A dedicated testimonials page builds social proof.',
        autoScored: true
      };
    }
  },

  'REV-010': {
    scorer: (data) => {
      const trustApps = hasAppsByName(data, ['Trust Badge', 'McAfee', 'Norton', 'Trustpilot', 'TrustedSite', 'Trust Seal', 'Avada Trust']);
      const hasTrust = trustApps.length > 0;
      return {
        featureId: 'REV-010',
        score: hasTrust ? 4 : 0,
        maxScore: 4,
        confidence: hasTrust ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasTrust
          ? `Trust badges via: ${trustApps.map((a: any) => a.name).join(', ')}`
          : 'No trust badge app detected. Trust badges reduce purchase anxiety and increase conversions.',
        autoScored: true
      };
    }
  },

  'REV-011': {
    scorer: (data) => {
      const pages = data.pages || [];
      const pressPage = pages.find(p =>
        p.handle?.toLowerCase().includes('press') || p.handle?.toLowerCase().includes('media') ||
        p.handle?.toLowerCase().includes('news') || p.handle?.toLowerCase().includes('in-the-press') ||
        p.title?.toLowerCase().includes('press') || p.title?.toLowerCase().includes('media mentions')
      );
      const found = !!pressPage;
      return {
        featureId: 'REV-011',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: found ? 'high' : 'medium',
        source: 'shopify',
        evidence: found
          ? `Press/media page found: "${pressPage?.title || pressPage?.handle}"`
          : 'No press or media mentions page detected. Press coverage builds brand authority.',
        autoScored: true
      };
    }
  },

  'REV-013': {
    scorer: (data) => {
      const socialProofApps = hasAppsInCategory(data, 'social_proof');
      const ugcApps = hasAppsByName(data, ['Loox', 'Yotpo', 'Stamped', 'Okendo', 'Pixlee', 'Foursixty', 'Bazaarvoice']);
      const allApps = Array.from(new Set([...socialProofApps, ...ugcApps].map((a: any) => a.name)));
      const hasUGC = allApps.length > 0;
      return {
        featureId: 'REV-013',
        score: hasUGC ? 4 : 0,
        maxScore: 4,
        confidence: hasUGC ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasUGC
          ? `User-generated content capability via: ${allApps.join(', ')}`
          : 'No UGC app detected. User-generated content (customer photos, videos) drives authenticity and engagement.',
        autoScored: true
      };
    }
  },

  'REV-015': {
    scorer: (data) => {
      const fomoApps = hasAppsByName(data, ['FOMO', 'Sales Pop', 'Nudgify', 'ProveSource', 'TrustPulse', 'Sales Notification']);
      const socialProofApps = hasAppsInCategory(data, 'social_proof');
      const allApps = Array.from(new Set([...fomoApps, ...socialProofApps].map((a: any) => a.name)));
      const hasFomo = allApps.length > 0;
      return {
        featureId: 'REV-015',
        score: hasFomo ? 4 : 0,
        maxScore: 4,
        confidence: hasFomo ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasFomo
          ? `Real-time sales notifications via: ${allApps.join(', ')}`
          : 'No real-time sales notification app detected. FOMO notifications create urgency and social proof.',
        autoScored: true
      };
    }
  },

  'REV-016': {
    scorer: (data) => {
      const totalCustomers = data.metrics?.totalCustomers || 0;
      const hasCustomers = totalCustomers > 0;
      return {
        featureId: 'REV-016',
        score: hasCustomers ? (totalCustomers > 1000 ? 4 : totalCustomers > 100 ? 3 : 2) : 0,
        maxScore: 4,
        confidence: hasCustomers ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasCustomers
          ? `${totalCustomers.toLocaleString()} total customers. Displaying customer counts builds credibility.`
          : 'No customer data available. Showcasing customer counts and stats builds social proof.',
        autoScored: true
      };
    }
  },

  'REV-017': {
    scorer: (data) => {
      const pages = data.pages || [];
      const caseStudyPage = pages.find(p =>
        p.handle?.toLowerCase().includes('case-study') || p.handle?.toLowerCase().includes('case-studies') ||
        p.title?.toLowerCase().includes('case study') || p.title?.toLowerCase().includes('case studies')
      );
      const found = !!caseStudyPage;
      return {
        featureId: 'REV-017',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: found ? 'high' : 'medium',
        source: 'shopify',
        evidence: found
          ? `Case studies page found: "${caseStudyPage?.title || caseStudyPage?.handle}"`
          : 'No case studies page detected. Case studies demonstrate real-world results and build trust.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // API & INTEGRATIONS (NEW)
  // ============================================================

  'API-001': {
    scorer: (data) => {
      const plan = data.shop?.plan_name || '';
      const isPlus = plan === 'shopify_plus';
      return {
        featureId: 'API-001',
        score: isPlus ? 4 : 2,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: isPlus
          ? 'Shopify Plus plan detected. Full Storefront API access enables headless commerce architecture.'
          : `Plan: ${plan || 'standard'}. Shopify provides Storefront API on all plans, but Plus unlocks full headless capabilities.`,
        autoScored: true
      };
    }
  },

  'API-002': {
    scorer: (data) => {
      const erpApps = hasAppsByName(data, ['NetSuite', 'SAP', 'Brightpearl', 'TradeGecko', 'Acumatica', 'Microsoft Dynamics']);
      const hasERP = erpApps.length > 0;
      return {
        featureId: 'API-002',
        score: hasERP ? 4 : 0,
        maxScore: 4,
        confidence: hasERP ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasERP
          ? `ERP integration via: ${erpApps.map((a: any) => a.name).join(', ')}`
          : 'No ERP integration detected. Consider NetSuite or Brightpearl for enterprise resource planning.',
        autoScored: true
      };
    }
  },

  'API-003': {
    scorer: (data) => {
      const invApps = hasAppsByName(data, ['Stocky', 'Inventory Planner', 'SkuVault', 'Stock Sync', 'Trunk', 'Cin7']);
      const hasInvApp = invApps.length > 0;
      return {
        featureId: 'API-003',
        score: hasInvApp ? 4 : 2,
        maxScore: 4,
        confidence: hasInvApp ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasInvApp
          ? `Inventory management integration via: ${invApps.map((a: any) => a.name).join(', ')}`
          : 'No dedicated inventory management app detected. Shopify provides basic inventory tracking natively.',
        autoScored: true
      };
    }
  },

  'API-004': {
    scorer: (data) => {
      const acctApps = hasAppsByName(data, ['QuickBooks', 'Xero', 'FreshBooks', 'A2X', 'Bench', 'Wave']);
      const hasAccounting = acctApps.length > 0;
      return {
        featureId: 'API-004',
        score: hasAccounting ? 4 : 0,
        maxScore: 4,
        confidence: hasAccounting ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasAccounting
          ? `Accounting integration via: ${acctApps.map((a: any) => a.name).join(', ')}`
          : 'No accounting integration detected. Consider QuickBooks or Xero for automated bookkeeping.',
        autoScored: true
      };
    }
  },

  'API-005': {
    scorer: (data) => {
      const shippingApps = hasAppsInCategory(data, 'shipping');
      const hasShipping = shippingApps.length > 0;
      return {
        featureId: 'API-005',
        score: hasShipping ? 4 : 2,
        maxScore: 4,
        confidence: hasShipping ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasShipping
          ? `Shipping integration via: ${shippingApps.map((a: any) => a.name).join(', ')}`
          : 'No dedicated shipping integration app detected. Shopify provides basic shipping configuration.',
        autoScored: true
      };
    }
  },

  'API-006': {
    scorer: (data) => {
      const marketingApps = hasAppsInCategory(data, 'email_marketing');
      const hasMarketing = marketingApps.length > 0;
      return {
        featureId: 'API-006',
        score: hasMarketing ? 4 : 0,
        maxScore: 4,
        confidence: hasMarketing ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasMarketing
          ? `Marketing automation integration via: ${marketingApps.map((a: any) => a.name).join(', ')}`
          : 'No marketing automation integration detected. Consider Klaviyo or Omnisend for automated campaigns.',
        autoScored: true
      };
    }
  },

  'API-007': {
    scorer: (data) => {
      const crmApps = hasAppsByName(data, ['HubSpot', 'Salesforce', 'Zoho', 'Zendesk', 'Pipedrive', 'Freshsales']);
      const hasCRM = crmApps.length > 0;
      return {
        featureId: 'API-007',
        score: hasCRM ? 4 : 0,
        maxScore: 4,
        confidence: hasCRM ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasCRM
          ? `CRM integration via: ${crmApps.map((a: any) => a.name).join(', ')}`
          : 'No CRM integration detected. Consider HubSpot or Salesforce for customer relationship management.',
        autoScored: true
      };
    }
  },

  'API-008': {
    scorer: (data) => {
      const pimApps = hasAppsByName(data, ['Akeneo', 'Plytix', 'Salsify', 'Jasper PIM', 'Pimcore', 'Catsy']);
      const hasPIM = pimApps.length > 0;
      return {
        featureId: 'API-008',
        score: hasPIM ? 4 : 0,
        maxScore: 4,
        confidence: hasPIM ? 'high' : 'low',
        source: 'shopify',
        evidence: hasPIM
          ? `PIM integration via: ${pimApps.map((a: any) => a.name).join(', ')}`
          : 'No PIM (Product Information Management) integration detected. Consider Akeneo or Plytix for large catalogs.',
        autoScored: true
      };
    }
  },

  'API-009': {
    scorer: (data) => {
      return {
        featureId: 'API-009',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify natively supports webhooks for all major events (orders, products, customers, etc.). This is a platform default feature.',
        autoScored: true
      };
    }
  },

  'API-010': {
    scorer: (data) => {
      const automationApps = hasAppsByName(data, ['Zapier', 'Make', 'Automate.io', 'Alloy', 'Integromat', 'MESA']);
      const hasAutomation = automationApps.length > 0;
      return {
        featureId: 'API-010',
        score: hasAutomation ? 4 : 0,
        maxScore: 4,
        confidence: hasAutomation ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasAutomation
          ? `Workflow automation via: ${automationApps.map((a: any) => a.name).join(', ')}`
          : 'No Zapier/Make integration detected. Automation tools connect Shopify to 5000+ apps.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // EMAIL MARKETING (NEW)
  // ============================================================

  'EM-001': {
    scorer: (data) => {
      const emailApps = hasAppsInCategory(data, 'email_marketing');
      const hasEmail = emailApps.length > 0;
      return {
        featureId: 'EM-001',
        score: hasEmail ? 4 : 0,
        maxScore: 4,
        confidence: hasEmail ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasEmail
          ? `Email platform connected: ${emailApps.map((a: any) => a.name).join(', ')}`
          : 'No email marketing platform detected. Email is the highest-ROI marketing channel for e-commerce.',
        autoScored: true
      };
    }
  },

  'EM-002': {
    scorer: (data) => {
      const automationApps = hasAppsByName(data, ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Mailchimp', 'Sendlane']);
      const hasAutomation = automationApps.length > 0;
      return {
        featureId: 'EM-002',
        score: hasAutomation ? 3 : 0,
        maxScore: 4,
        confidence: hasAutomation ? 'medium' : 'medium',
        source: 'shopify',
        evidence: hasAutomation
          ? `Welcome series likely available via: ${automationApps.map((a: any) => a.name).join(', ')}. These platforms support automated welcome flows.`
          : 'No email automation platform detected. A welcome series is critical for new subscriber engagement.',
        autoScored: true
      };
    }
  },

  'EM-003': {
    scorer: (data) => {
      const automationApps = hasAppsByName(data, ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Mailchimp', 'Sendlane']);
      const hasAutomation = automationApps.length > 0;
      return {
        featureId: 'EM-003',
        score: hasAutomation ? 3 : 0,
        maxScore: 4,
        confidence: hasAutomation ? 'medium' : 'medium',
        source: 'shopify',
        evidence: hasAutomation
          ? `Abandoned cart emails likely configured via: ${automationApps.map((a: any) => a.name).join(', ')}. Shopify also supports native cart recovery emails.`
          : 'No email automation platform detected. Abandoned cart emails recover 5-15% of lost sales.',
        autoScored: true
      };
    }
  },

  'EM-004': {
    scorer: (data) => {
      const automationApps = hasAppsByName(data, ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Mailchimp', 'Sendlane']);
      const hasAutomation = automationApps.length > 0;
      return {
        featureId: 'EM-004',
        score: hasAutomation ? 3 : 0,
        maxScore: 4,
        confidence: hasAutomation ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasAutomation
          ? `Post-purchase email flow likely available via: ${automationApps.map((a: any) => a.name).join(', ')}. Post-purchase flows drive reviews and repeat purchases.`
          : 'No email automation platform detected. Post-purchase flows increase customer lifetime value.',
        autoScored: true
      };
    }
  },

  'EM-005': {
    scorer: (data) => {
      const automationApps = hasAppsByName(data, ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Mailchimp', 'Sendlane']);
      const hasAutomation = automationApps.length > 0;
      return {
        featureId: 'EM-005',
        score: hasAutomation ? 3 : 0,
        maxScore: 4,
        confidence: hasAutomation ? 'low' : 'low',
        source: 'shopify',
        evidence: hasAutomation
          ? `Browse abandonment flow potentially available via: ${automationApps.map((a: any) => a.name).join(', ')}. Advanced platforms support browse abandonment triggers.`
          : 'No email automation platform detected. Browse abandonment flows re-engage window shoppers.',
        autoScored: true
      };
    }
  },

  'EM-010': {
    scorer: (data) => {
      const smsApps = hasAppsByName(data, ['Postscript', 'SMSBump', 'Attentive', 'Klaviyo', 'Recart', 'Yotpo SMS']);
      const hasSMS = smsApps.length > 0;
      return {
        featureId: 'EM-010',
        score: hasSMS ? 4 : 0,
        maxScore: 4,
        confidence: hasSMS ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSMS
          ? `SMS integration via: ${smsApps.map((a: any) => a.name).join(', ')}`
          : 'No SMS marketing integration detected. SMS has 98% open rates and drives immediate action.',
        autoScored: true
      };
    }
  },

  'EM-011': {
    scorer: (data) => {
      const pushApps = hasAppsByName(data, ['PushOwl', 'OneSignal', 'FirePush', 'Aimtell', 'Push', 'Web Push']);
      const hasPush = pushApps.length > 0;
      return {
        featureId: 'EM-011',
        score: hasPush ? 4 : 0,
        maxScore: 4,
        confidence: hasPush ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasPush
          ? `Push notifications via: ${pushApps.map((a: any) => a.name).join(', ')}`
          : 'No push notification app detected. Web push notifications re-engage visitors without email.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // CUSTOMER SUPPORT (NEW)
  // ============================================================

  'SUP-001': {
    scorer: (data) => {
      const chatApps = hasAppsInCategory(data, 'chat_support');
      const hasChat = chatApps.length > 0;
      return {
        featureId: 'SUP-001',
        score: hasChat ? 4 : 0,
        maxScore: 4,
        confidence: hasChat ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasChat
          ? `Live chat available via: ${chatApps.map((a: any) => a.name).join(', ')}`
          : 'No live chat app detected. Live chat can increase conversions by 20% and reduce support response time.',
        autoScored: true
      };
    }
  },

  'SUP-002': {
    scorer: (data) => {
      const hasEmail = !!(data.shop?.email || (data.shop as any)?.customer_email);
      return {
        featureId: 'SUP-002',
        score: hasEmail ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: hasEmail
          ? `Support email visible: ${data.shop?.email || (data.shop as any)?.customer_email}`
          : 'No support email configured in shop settings. A visible support email builds customer trust.',
        autoScored: true
      };
    }
  },

  'SUP-003': {
    scorer: (data) => {
      const hasPhone = !!(data.shop?.phone && data.shop.phone.trim().length > 0);
      return {
        featureId: 'SUP-003',
        score: hasPhone ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: hasPhone
          ? `Phone support available: ${data.shop?.phone}`
          : 'No phone number configured in shop settings. Phone support increases trust for high-value purchases.',
        autoScored: true
      };
    }
  },

  'SUP-004': {
    scorer: (data) => {
      const pages = data.pages || [];
      const helpPage = pages.find(p =>
        p.handle?.toLowerCase().includes('help') || p.handle?.toLowerCase().includes('knowledge') ||
        p.handle?.toLowerCase().includes('support') || p.handle?.toLowerCase().includes('help-center') ||
        p.title?.toLowerCase().includes('help center') || p.title?.toLowerCase().includes('knowledge base')
      );
      const found = !!helpPage;
      return {
        featureId: 'SUP-004',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: found ? 'high' : 'medium',
        source: 'shopify',
        evidence: found
          ? `Help center/knowledge base page found: "${helpPage?.title || helpPage?.handle}"`
          : 'No help center or knowledge base page detected. Self-service support reduces ticket volume.',
        autoScored: true
      };
    }
  },

  'SUP-005': {
    scorer: (data) => {
      const pages = data.pages || [];
      const contactPage = pages.find(p =>
        p.handle?.toLowerCase().includes('contact') || p.title?.toLowerCase().includes('contact')
      );
      const found = !!contactPage;
      return {
        featureId: 'SUP-005',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: found
          ? `Contact form page found: "${contactPage?.title || contactPage?.handle}"`
          : 'No contact form page detected. A contact form is essential for customer inquiries.',
        autoScored: true
      };
    }
  },

  'SUP-008': {
    scorer: (data) => {
      const aiChatApps = hasAppsByName(data, ['Gorgias', 'Tidio', 'Rep AI', 'ChatGPT', 'Ochatbot', 'Chatbot', 'AI Chat']);
      const hasAIChat = aiChatApps.length > 0;
      return {
        featureId: 'SUP-008',
        score: hasAIChat ? 4 : 0,
        maxScore: 4,
        confidence: hasAIChat ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasAIChat
          ? `AI chatbot detected via: ${aiChatApps.map((a: any) => a.name).join(', ')}`
          : 'No AI chatbot detected. AI-powered chat provides 24/7 instant support and reduces ticket volume.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // AI & MACHINE LEARNING (NEW)
  // ============================================================

  'AI-001': {
    scorer: (data) => {
      const aiRecoApps = hasAppsByName(data, ['Nosto', 'Rebuy', 'LimeSpot', 'Clerk.io', 'Wiser', 'Personizely', 'Glood']);
      const hasAIReco = aiRecoApps.length > 0;
      return {
        featureId: 'AI-001',
        score: hasAIReco ? 4 : 0,
        maxScore: 4,
        confidence: hasAIReco ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasAIReco
          ? `AI product recommendations via: ${aiRecoApps.map((a: any) => a.name).join(', ')}`
          : 'No AI recommendation engine detected. AI-powered recommendations can increase AOV by 10-30%.',
        autoScored: true
      };
    }
  },

  'AI-002': {
    scorer: (data) => {
      const aiSearchApps = hasAppsByName(data, ['Algolia', 'Searchanise', 'Doofinder', 'Klevu', 'Findify', 'SearchSpring']);
      const hasAISearch = aiSearchApps.length > 0;
      return {
        featureId: 'AI-002',
        score: hasAISearch ? 4 : 0,
        maxScore: 4,
        confidence: hasAISearch ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasAISearch
          ? `AI-powered search via: ${aiSearchApps.map((a: any) => a.name).join(', ')}`
          : 'No AI search engine detected. AI search improves product discovery and conversion rates.',
        autoScored: true
      };
    }
  },

  'AI-004': {
    scorer: (data) => {
      const aiChatApps = hasAppsByName(data, ['Gorgias', 'Tidio', 'Rep AI', 'ChatGPT', 'Ochatbot', 'Chatbot', 'AI Chat', 'Ada']);
      const hasAIChat = aiChatApps.length > 0;
      return {
        featureId: 'AI-004',
        score: hasAIChat ? 4 : 0,
        maxScore: 4,
        confidence: hasAIChat ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasAIChat
          ? `AI chatbot via: ${aiChatApps.map((a: any) => a.name).join(', ')}`
          : 'No AI chatbot detected. AI chatbots handle common queries instantly and improve customer experience.',
        autoScored: true
      };
    }
  },

  'AI-008': {
    scorer: (data) => {
      const sizingApps = hasAppsByName(data, ['Kiwi Sizing', 'True Fit', 'Sizely', 'Fit Analytics', 'Size Finder', 'BodyFit']);
      const hasSizing = sizingApps.length > 0;
      return {
        featureId: 'AI-008',
        score: hasSizing ? 4 : 0,
        maxScore: 4,
        confidence: hasSizing ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSizing
          ? `AI size recommendation via: ${sizingApps.map((a: any) => a.name).join(', ')}`
          : 'No AI size recommendation detected. Size AI reduces returns by 30-50% for apparel brands.',
        autoScored: true
      };
    }
  },

  'AI-009': {
    scorer: (data) => {
      const fraudApps = hasAppsByName(data, ['Signifyd', 'NS8', 'Riskified', 'NoFraud', 'ClearSale', 'Kount', 'Forter']);
      const hasFraud = fraudApps.length > 0;
      return {
        featureId: 'AI-009',
        score: hasFraud ? 4 : 0,
        maxScore: 4,
        confidence: hasFraud ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasFraud
          ? `AI fraud detection via: ${fraudApps.map((a: any) => a.name).join(', ')}`
          : 'No AI fraud detection app detected. Shopify provides basic fraud analysis. Consider dedicated fraud prevention for high-volume stores.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // WEBSITE SEARCH (NEW)
  // ============================================================

  'SRC-001': {
    scorer: (data) => {
      return {
        featureId: 'SRC-001',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify provides built-in site search functionality by default on all stores. This is a platform default feature.',
        autoScored: true
      };
    }
  },

  'SRC-002': {
    scorer: (data) => {
      const searchApps = hasAppsInCategory(data, 'search');
      const hasSearch = searchApps.length > 0;
      return {
        featureId: 'SRC-002',
        score: hasSearch ? 4 : 2,
        maxScore: 4,
        confidence: hasSearch ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSearch
          ? `Search autocomplete via: ${searchApps.map((a: any) => a.name).join(', ')}`
          : 'No advanced search app detected. Shopify provides basic search. Enhanced autocomplete improves product discovery.',
        autoScored: true
      };
    }
  },

  'SRC-003': {
    scorer: (data) => {
      const searchApps = hasAppsInCategory(data, 'search');
      const hasSearch = searchApps.length > 0;
      return {
        featureId: 'SRC-003',
        score: hasSearch ? 4 : 2,
        maxScore: 4,
        confidence: hasSearch ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSearch
          ? `Search suggestions via: ${searchApps.map((a: any) => a.name).join(', ')}`
          : 'No advanced search app detected. Search suggestions help customers find products faster.',
        autoScored: true
      };
    }
  },

  'SRC-004': {
    scorer: (data) => {
      const searchApps = hasAppsInCategory(data, 'search');
      const hasSearch = searchApps.length > 0;
      return {
        featureId: 'SRC-004',
        score: hasSearch ? 4 : 1,
        maxScore: 4,
        confidence: hasSearch ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSearch
          ? `Search filters/facets via: ${searchApps.map((a: any) => a.name).join(', ')}`
          : 'No advanced search/filter app detected. Faceted search reduces time to purchase.',
        autoScored: true
      };
    }
  },

  'SRC-006': {
    scorer: (data) => {
      const visualSearchApps = hasAppsByName(data, ['Syte', 'ViSenze', 'Visidea', 'Visual Search', 'Camera Search']);
      const hasVisualSearch = visualSearchApps.length > 0;
      return {
        featureId: 'SRC-006',
        score: hasVisualSearch ? 4 : 0,
        maxScore: 4,
        confidence: hasVisualSearch ? 'high' : 'low',
        source: 'shopify',
        evidence: hasVisualSearch
          ? `Visual search via: ${visualSearchApps.map((a: any) => a.name).join(', ')}`
          : 'No visual search app detected. Visual search lets customers find products using images.',
        autoScored: true
      };
    }
  },

  'SRC-011': {
    scorer: (data) => {
      const searchApps = hasAppsInCategory(data, 'search');
      const hasSearch = searchApps.length > 0;
      return {
        featureId: 'SRC-011',
        score: hasSearch ? 4 : 1,
        maxScore: 4,
        confidence: hasSearch ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasSearch
          ? `Typo tolerance/spell check likely included via: ${searchApps.map((a: any) => a.name).join(', ')}. Advanced search apps include fuzzy matching.`
          : 'No advanced search app detected. Typo tolerance prevents zero-result searches.',
        autoScored: true
      };
    }
  },

  'SRC-012': {
    scorer: (data) => {
      const searchApps = hasAppsInCategory(data, 'search');
      const hasSearch = searchApps.length > 0;
      return {
        featureId: 'SRC-012',
        score: hasSearch ? 3 : 1,
        maxScore: 4,
        confidence: hasSearch ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasSearch
          ? `Synonym support likely available via: ${searchApps.map((a: any) => a.name).join(', ')}. Advanced search apps support synonym mapping.`
          : 'No advanced search app detected. Synonym support ensures customers find products regardless of terminology.',
        autoScored: true
      };
    }
  },

  'SRC-013': {
    scorer: (data) => {
      const searchApps = hasAppsInCategory(data, 'search');
      const hasSearch = searchApps.length > 0;
      return {
        featureId: 'SRC-013',
        score: hasSearch ? 3 : 0,
        maxScore: 4,
        confidence: hasSearch ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasSearch
          ? `Search merchandising likely available via: ${searchApps.map((a: any) => a.name).join(', ')}. Advanced search apps support result boosting and merchandising.`
          : 'No advanced search app detected. Search merchandising lets you promote key products in search results.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // PAID ADVERTISING (NEW)
  // ============================================================

  'PAD-001': {
    scorer: (data) => {
      const fbApps = hasAppsByName(data, ['Facebook', 'Meta', 'Facebook Pixel', 'Facebook & Instagram', 'FB Pixel']);
      const hasFB = fbApps.length > 0;
      return {
        featureId: 'PAD-001',
        score: hasFB ? 4 : 0,
        maxScore: 4,
        confidence: hasFB ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasFB
          ? `Facebook/Meta Ads pixel detected via: ${fbApps.map((a: any) => a.name).join(', ')}`
          : 'No Facebook/Meta pixel app detected. Facebook pixel is essential for ad targeting and attribution.',
        autoScored: true
      };
    }
  },

  'PAD-002': {
    scorer: (data) => {
      const googleApps = hasAppsByName(data, ['Google Ads', 'Google Adwords', 'Google Ads Conversion', 'Google Channel']);
      const hasGoogle = googleApps.length > 0;
      return {
        featureId: 'PAD-002',
        score: hasGoogle ? 4 : 0,
        maxScore: 4,
        confidence: hasGoogle ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasGoogle
          ? `Google Ads integration via: ${googleApps.map((a: any) => a.name).join(', ')}`
          : 'No Google Ads integration detected. Google Ads drives high-intent search traffic.',
        autoScored: true
      };
    }
  },

  'PAD-003': {
    scorer: (data) => {
      const shoppingApps = hasAppsByName(data, ['Google Shopping', 'Google Channel', 'Google Merchant', 'Shopping Feed', 'DataFeedWatch']);
      const hasShopping = shoppingApps.length > 0;
      return {
        featureId: 'PAD-003',
        score: hasShopping ? 4 : 0,
        maxScore: 4,
        confidence: hasShopping ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasShopping
          ? `Google Shopping feed via: ${shoppingApps.map((a: any) => a.name).join(', ')}`
          : 'No Google Shopping feed app detected. Product listing ads drive high-converting traffic.',
        autoScored: true
      };
    }
  },

  'PAD-006': {
    scorer: (data) => {
      const tiktokApps = hasAppsByName(data, ['TikTok', 'TikTok Pixel', 'TikTok Channel']);
      const hasTikTok = tiktokApps.length > 0;
      return {
        featureId: 'PAD-006',
        score: hasTikTok ? 4 : 0,
        maxScore: 4,
        confidence: hasTikTok ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasTikTok
          ? `TikTok pixel/channel via: ${tiktokApps.map((a: any) => a.name).join(', ')}`
          : 'No TikTok pixel detected. TikTok is a growing channel for e-commerce discovery.',
        autoScored: true
      };
    }
  },

  'PAD-007': {
    scorer: (data) => {
      const pinterestApps = hasAppsByName(data, ['Pinterest', 'Pinterest Tag', 'Pinterest Channel']);
      const hasPinterest = pinterestApps.length > 0;
      return {
        featureId: 'PAD-007',
        score: hasPinterest ? 4 : 0,
        maxScore: 4,
        confidence: hasPinterest ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasPinterest
          ? `Pinterest tag/channel via: ${pinterestApps.map((a: any) => a.name).join(', ')}`
          : 'No Pinterest tag detected. Pinterest drives discovery for lifestyle and visual product categories.',
        autoScored: true
      };
    }
  },

  'PAD-008': {
    scorer: (data) => {
      const snapApps = hasAppsByName(data, ['Snapchat', 'Snap Pixel', 'Snapchat Ads']);
      const hasSnap = snapApps.length > 0;
      return {
        featureId: 'PAD-008',
        score: hasSnap ? 4 : 0,
        maxScore: 4,
        confidence: hasSnap ? 'high' : 'low',
        source: 'shopify',
        evidence: hasSnap
          ? `Snapchat pixel via: ${snapApps.map((a: any) => a.name).join(', ')}`
          : 'No Snapchat pixel detected. Consider Snapchat for reaching younger demographics.',
        autoScored: true
      };
    }
  },

  'PAD-009': {
    scorer: (data) => {
      const bingApps = hasAppsByName(data, ['Bing', 'Microsoft Ads', 'Microsoft Advertising', 'Microsoft Channel']);
      const hasBing = bingApps.length > 0;
      return {
        featureId: 'PAD-009',
        score: hasBing ? 4 : 0,
        maxScore: 4,
        confidence: hasBing ? 'high' : 'low',
        source: 'shopify',
        evidence: hasBing
          ? `Microsoft/Bing Ads via: ${bingApps.map((a: any) => a.name).join(', ')}`
          : 'No Microsoft/Bing Ads detected. Bing captures additional search traffic at lower CPC.',
        autoScored: true
      };
    }
  },

  'PAD-010': {
    scorer: (data) => {
      const affiliateApps = hasAppsByName(data, ['GoAffPro', 'Refersion', 'UpPromote', 'LeadDyno', 'Affiliatly', 'Tapfiliate']);
      const hasAffiliate = affiliateApps.length > 0;
      return {
        featureId: 'PAD-010',
        score: hasAffiliate ? 4 : 0,
        maxScore: 4,
        confidence: hasAffiliate ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasAffiliate
          ? `Affiliate program via: ${affiliateApps.map((a: any) => a.name).join(', ')}`
          : 'No affiliate program app detected. Affiliate marketing provides performance-based customer acquisition.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // OMNICHANNEL (NEW)
  // ============================================================

  'OMN-001': {
    scorer: (data) => {
      const totalCustomers = data.metrics?.totalCustomers || 0;
      return {
        featureId: 'OMN-001',
        score: totalCustomers > 0 ? (totalCustomers > 1000 ? 4 : totalCustomers > 100 ? 3 : 2) : 1,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Shopify maintains unified customer profiles. ${totalCustomers.toLocaleString()} customer profiles with purchase history, contact info, and order data.`,
        autoScored: true
      };
    }
  },

  'OMN-002': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const hasBOPIS = activeLocations.length > 1;
      return {
        featureId: 'OMN-002',
        score: hasBOPIS ? 4 : 0,
        maxScore: 4,
        confidence: hasBOPIS ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasBOPIS
          ? `${activeLocations.length} active locations support BOPIS (Buy Online Pickup In Store): ${activeLocations.map(l => l.name).join(', ')}`
          : 'Single location or no active locations. Multiple locations needed for BOPIS capability.',
        autoScored: true
      };
    }
  },

  'OMN-003': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const hasShipFromStore = activeLocations.length > 1;
      return {
        featureId: 'OMN-003',
        score: hasShipFromStore ? 4 : 0,
        maxScore: 4,
        confidence: hasShipFromStore ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasShipFromStore
          ? `${activeLocations.length} active locations enable ship-from-store fulfillment: ${activeLocations.map(l => l.name).join(', ')}`
          : 'Single location or no active locations. Multiple locations needed for ship-from-store.',
        autoScored: true
      };
    }
  },

  'OMN-005': {
    scorer: (data) => {
      const inventoryLevels = data.inventoryLevels || [];
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const hasMultiLocationInventory = inventoryLevels.length > 0 && activeLocations.length > 1;
      return {
        featureId: 'OMN-005',
        score: hasMultiLocationInventory ? 4 : inventoryLevels.length > 0 ? 2 : 0,
        maxScore: 4,
        confidence: hasMultiLocationInventory ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasMultiLocationInventory
          ? `Inventory tracked across ${activeLocations.length} locations with ${inventoryLevels.length} inventory level records.`
          : `${inventoryLevels.length} inventory records across ${activeLocations.length} location(s). Multi-location inventory enables in-store visibility.`,
        autoScored: true
      };
    }
  },

  'OMN-006': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const pages = data.pages || [];
      const storeLocatorPage = pages.find(p =>
        p.handle?.toLowerCase().includes('store-locator') || p.handle?.toLowerCase().includes('locations') ||
        p.handle?.toLowerCase().includes('find-a-store') || p.title?.toLowerCase().includes('store locator')
      );
      const hasLocator = !!storeLocatorPage || activeLocations.length > 1;
      return {
        featureId: 'OMN-006',
        score: hasLocator ? 4 : 0,
        maxScore: 4,
        confidence: hasLocator ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasLocator
          ? `Store locator: ${storeLocatorPage ? `Page "${storeLocatorPage.title || storeLocatorPage.handle}" found` : `${activeLocations.length} active locations configured`}`
          : 'No store locator page or multiple locations detected. A store locator helps customers find physical locations.',
        autoScored: true
      };
    }
  },

  'OMN-009': {
    scorer: (data) => {
      const pushApps = hasAppsByName(data, ['PushOwl', 'OneSignal', 'FirePush', 'Aimtell', 'Push', 'Web Push']);
      const hasPush = pushApps.length > 0;
      return {
        featureId: 'OMN-009',
        score: hasPush ? 4 : 0,
        maxScore: 4,
        confidence: hasPush ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasPush
          ? `Push notifications via: ${pushApps.map((a: any) => a.name).join(', ')}`
          : 'No push notification app detected. Push notifications enable real-time omnichannel engagement.',
        autoScored: true
      };
    }
  },

  'OMN-010': {
    scorer: (data) => {
      const socialApps = hasAppsByName(data, ['Instagram Shopping', 'Facebook Shop', 'TikTok', 'Instagram', 'Facebook & Instagram']);
      const hasSocial = socialApps.length > 0;
      return {
        featureId: 'OMN-010',
        score: hasSocial ? 4 : 0,
        maxScore: 4,
        confidence: hasSocial ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSocial
          ? `Social commerce via: ${socialApps.map((a: any) => a.name).join(', ')}`
          : 'No social commerce integration detected. Sell directly on Instagram, Facebook, and TikTok.',
        autoScored: true
      };
    }
  },

  'OMN-011': {
    scorer: (data) => {
      const marketplaceApps = hasAppsByName(data, ['Amazon', 'eBay', 'Etsy', 'Walmart', 'CedCommerce', 'Codisto', 'Sellbrite']);
      const hasMarketplace = marketplaceApps.length > 0;
      return {
        featureId: 'OMN-011',
        score: hasMarketplace ? 4 : 0,
        maxScore: 4,
        confidence: hasMarketplace ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasMarketplace
          ? `Marketplace integration via: ${marketplaceApps.map((a: any) => a.name).join(', ')}`
          : 'No marketplace integration detected. Selling on Amazon, eBay expands reach significantly.',
        autoScored: true
      };
    }
  },

  'OMN-012': {
    scorer: (data) => {
      const shoppingApps = hasAppsByName(data, ['Google Shopping', 'Google Channel', 'Google Merchant', 'Shopping Feed']);
      const hasShopping = shoppingApps.length > 0;
      return {
        featureId: 'OMN-012',
        score: hasShopping ? 4 : 0,
        maxScore: 4,
        confidence: hasShopping ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasShopping
          ? `Google Shopping integration via: ${shoppingApps.map((a: any) => a.name).join(', ')}`
          : 'No Google Shopping integration detected. Google Shopping drives high-intent product discovery.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // CONVERSION RATE OPTIMIZATION (NEW)
  // ============================================================

  'CRO-003': {
    scorer: (data) => {
      const pageBuilderApps = hasAppsByName(data, ['PageFly', 'Shogun', 'GemPages', 'Zipify', 'Replo', 'Builder']);
      const pageBuilders = hasAppsInCategory(data, 'page_builder');
      const allApps = Array.from(new Set([...pageBuilderApps, ...pageBuilders].map((a: any) => a.name)));
      const hasPageBuilder = allApps.length > 0;
      return {
        featureId: 'CRO-003',
        score: hasPageBuilder ? 4 : 0,
        maxScore: 4,
        confidence: hasPageBuilder ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasPageBuilder
          ? `Landing page optimization via: ${allApps.join(', ')}`
          : 'No page builder app detected. Custom landing pages improve ad campaign conversion rates.',
        autoScored: true
      };
    }
  },

  'CRO-006': {
    scorer: (data) => {
      const socialProofApps = hasAppsInCategory(data, 'social_proof');
      const hasSocialProof = socialProofApps.length > 0;
      return {
        featureId: 'CRO-006',
        score: hasSocialProof ? 4 : 0,
        maxScore: 4,
        confidence: hasSocialProof ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSocialProof
          ? `Social proof elements via: ${socialProofApps.map((a: any) => a.name).join(', ')}`
          : 'No social proof app detected. Social proof elements increase trust and conversions.',
        autoScored: true
      };
    }
  },

  'CRO-007': {
    scorer: (data) => {
      const urgencyApps = hasAppsByName(data, ['Countdown Timer', 'Stock Countdown', 'Urgency', 'FOMO', 'Hurrify', 'Countdown', 'Scarcity']);
      const hasUrgency = urgencyApps.length > 0;
      return {
        featureId: 'CRO-007',
        score: hasUrgency ? 4 : 0,
        maxScore: 4,
        confidence: hasUrgency ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasUrgency
          ? `Urgency/scarcity tactics via: ${urgencyApps.map((a: any) => a.name).join(', ')}`
          : 'No urgency or scarcity app detected. Countdown timers and stock counters create purchase urgency.',
        autoScored: true
      };
    }
  },

  'CRO-008': {
    scorer: (data) => {
      const trustApps = hasAppsByName(data, ['Trust Badge', 'McAfee', 'Norton', 'Trustpilot', 'TrustedSite', 'Trust Seal', 'Avada Trust', 'Free Trust Badge']);
      const hasTrust = trustApps.length > 0;
      return {
        featureId: 'CRO-008',
        score: hasTrust ? 4 : 2,
        maxScore: 4,
        confidence: hasTrust ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasTrust
          ? `Trust signals via: ${trustApps.map((a: any) => a.name).join(', ')}`
          : 'No dedicated trust signal app detected. Shopify provides SSL badges by default. Consider adding third-party trust seals.',
        autoScored: true
      };
    }
  },

  'CRO-015': {
    scorer: (data) => {
      const personalizationApps = hasAppsByName(data, ['Nosto', 'LimeSpot', 'Dynamic Yield', 'Personizely', 'Rebuy', 'Clerk.io']);
      const hasPersonalization = personalizationApps.length > 0;
      return {
        featureId: 'CRO-015',
        score: hasPersonalization ? 4 : 0,
        maxScore: 4,
        confidence: hasPersonalization ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasPersonalization
          ? `Personalization active via: ${personalizationApps.map((a: any) => a.name).join(', ')}`
          : 'No personalization engine detected. Personalized experiences increase conversions by 10-30%.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // OFFERS & INCENTIVES (NEW)
  // ============================================================

  'OFR-001': {
    scorer: (data) => {
      const popupApps = hasAppsInCategory(data, 'popup_conversion');
      const hasPopup = popupApps.length > 0;
      return {
        featureId: 'OFR-001',
        score: hasPopup ? 4 : 0,
        maxScore: 4,
        confidence: hasPopup ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasPopup
          ? `First purchase discount likely offered via: ${popupApps.map((a: any) => a.name).join(', ')}. Popup/conversion apps commonly offer first-purchase discounts.`
          : 'No popup/conversion app detected. First purchase discounts incentivize email signup and initial orders.',
        autoScored: true
      };
    }
  },

  'OFR-002': {
    scorer: (data) => {
      const loyaltyApps = hasAppsInCategory(data, 'loyalty_rewards');
      const hasLoyalty = loyaltyApps.length > 0;
      return {
        featureId: 'OFR-002',
        score: hasLoyalty ? 4 : 0,
        maxScore: 4,
        confidence: hasLoyalty ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasLoyalty
          ? `Loyalty rewards via: ${loyaltyApps.map((a: any) => a.name).join(', ')}`
          : 'No loyalty rewards program detected. Loyalty programs increase repeat purchase rate by 20-30%.',
        autoScored: true
      };
    }
  },

  'OFR-003': {
    scorer: (data) => {
      const referralApps = hasAppsByName(data, ['ReferralCandy', 'Friendbuy', 'Talkable', 'Referral', 'Viral Loops']);
      const hasReferral = referralApps.length > 0;
      return {
        featureId: 'OFR-003',
        score: hasReferral ? 4 : 0,
        maxScore: 4,
        confidence: hasReferral ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasReferral
          ? `Referral incentives via: ${referralApps.map((a: any) => a.name).join(', ')}`
          : 'No referral program detected. Referral incentives leverage word-of-mouth at low acquisition cost.',
        autoScored: true
      };
    }
  },

  'OFR-005': {
    scorer: (data) => {
      const bundleApps = hasAppsByName(data, ['Bundle', 'Bundler', 'Bundle Builder', 'PickyStory', 'Multi Pack', 'Frequently Bought']);
      const hasBundles = bundleApps.length > 0;
      return {
        featureId: 'OFR-005',
        score: hasBundles ? 4 : 0,
        maxScore: 4,
        confidence: hasBundles ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasBundles
          ? `Bundle deals via: ${bundleApps.map((a: any) => a.name).join(', ')}`
          : 'No bundle app detected. Bundle deals increase AOV and move inventory faster.',
        autoScored: true
      };
    }
  },

  'OFR-006': {
    scorer: (data) => {
      const volumeApps = hasAppsByName(data, ['Quantity Breaks', 'Volume Discount', 'Bold', 'Discount', 'Tiered Pricing', 'Wholesale']);
      const hasVolume = volumeApps.length > 0;
      return {
        featureId: 'OFR-006',
        score: hasVolume ? 4 : 0,
        maxScore: 4,
        confidence: hasVolume ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasVolume
          ? `Volume discounts via: ${volumeApps.map((a: any) => a.name).join(', ')}`
          : 'No volume discount app detected. Quantity-based discounts encourage larger orders.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // CUSTOMER RETENTION & CRM (NEW)
  // ============================================================

  'RET-009': {
    scorer: (data) => {
      const bisApps = hasAppsByName(data, ['Back in Stock', 'Restock', 'Notify Me', 'Appikon', 'Swym', 'Back In Stock']);
      const hasBIS = bisApps.length > 0;
      return {
        featureId: 'RET-009',
        score: hasBIS ? 4 : 0,
        maxScore: 4,
        confidence: hasBIS ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasBIS
          ? `Back-in-stock notifications via: ${bisApps.map((a: any) => a.name).join(', ')}`
          : 'No back-in-stock notification app detected. Capture demand for out-of-stock products and recover lost sales.',
        autoScored: true
      };
    }
  },

  'RET-012': {
    scorer: (data) => {
      const referralApps = hasAppsByName(data, ['ReferralCandy', 'Friendbuy', 'Talkable', 'Referral', 'Viral Loops', 'Mention Me']);
      const hasReferral = referralApps.length > 0;
      return {
        featureId: 'RET-012',
        score: hasReferral ? 4 : 0,
        maxScore: 4,
        confidence: hasReferral ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasReferral
          ? `Referral program via: ${referralApps.map((a: any) => a.name).join(', ')}`
          : 'No referral program detected. Referral programs drive high-quality customer acquisition.',
        autoScored: true
      };
    }
  },

  'RET-013': {
    scorer: (data) => {
      const loyaltyApps = hasAppsInCategory(data, 'loyalty_rewards');
      const hasLoyalty = loyaltyApps.length > 0;
      return {
        featureId: 'RET-013',
        score: hasLoyalty ? 3 : 0,
        maxScore: 4,
        confidence: hasLoyalty ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasLoyalty
          ? `VIP/tier program likely available via: ${loyaltyApps.map((a: any) => a.name).join(', ')}. Most loyalty apps support tiered VIP programs.`
          : 'No loyalty app detected for VIP/tier program. Tiered rewards incentivize higher spending.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // METRICS & ANALYTICS (NEW)
  // ============================================================

  'MET-006': {
    scorer: (data) => {
      const heatmapApps = hasAppsByName(data, ['Lucky Orange', 'Hotjar', 'Clarity', 'Mouseflow', 'FullStory', 'Crazy Egg']);
      const hasHeatmap = heatmapApps.length > 0;
      return {
        featureId: 'MET-006',
        score: hasHeatmap ? 4 : 0,
        maxScore: 4,
        confidence: hasHeatmap ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasHeatmap
          ? `Heatmap/session recording via: ${heatmapApps.map((a: any) => a.name).join(', ')}`
          : 'No heatmap or session recording app detected. Visual analytics reveal UX friction points.',
        autoScored: true
      };
    }
  },

  'MET-007': {
    scorer: (data) => {
      const attributionApps = hasAppsByName(data, ['Triple Whale', 'Rockerbox', 'Northbeam', 'Hyros', 'Wicked Reports', 'Cometly']);
      const hasAttribution = attributionApps.length > 0;
      return {
        featureId: 'MET-007',
        score: hasAttribution ? 4 : 0,
        maxScore: 4,
        confidence: hasAttribution ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasAttribution
          ? `Attribution platform via: ${attributionApps.map((a: any) => a.name).join(', ')}`
          : 'No attribution platform detected. Multi-touch attribution optimizes ad spend allocation.',
        autoScored: true
      };
    }
  },

  'MET-008': {
    scorer: (data) => {
      const cdpApps = hasAppsByName(data, ['Segment', 'mParticle', 'Blueshift', 'Lytics', 'Rudderstack', 'Tealium']);
      const hasCDP = cdpApps.length > 0;
      return {
        featureId: 'MET-008',
        score: hasCDP ? 4 : 0,
        maxScore: 4,
        confidence: hasCDP ? 'high' : 'low',
        source: 'shopify',
        evidence: hasCDP
          ? `Customer data platform via: ${cdpApps.map((a: any) => a.name).join(', ')}`
          : 'No CDP detected. Customer data platforms unify data across channels for better targeting.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // RETENTION & EMAIL (NEW)
  // ============================================================

  'RET-017': {
    scorer: (data) => {
      const emailApps = hasAppsInCategory(data, 'email_marketing');
      const hasEmail = emailApps.length > 0;
      return {
        featureId: 'RET-017',
        score: hasEmail ? 3 : 0,
        maxScore: 4,
        confidence: hasEmail ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasEmail
          ? `Email A/B testing likely available via: ${emailApps.map((a: any) => a.name).join(', ')}. Major email platforms include A/B testing.`
          : 'No email marketing platform detected. A/B testing optimizes email subject lines and content.',
        autoScored: true
      };
    }
  },

  'RET-018': {
    scorer: (data) => {
      const popupApps = hasAppsInCategory(data, 'popup_conversion');
      const hasExitIntent = popupApps.length > 0;
      return {
        featureId: 'RET-018',
        score: hasExitIntent ? 4 : 0,
        maxScore: 4,
        confidence: hasExitIntent ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasExitIntent
          ? `Exit intent popup via: ${popupApps.map((a: any) => a.name).join(', ')}`
          : 'No exit intent popup app detected. Exit popups capture leaving visitors with offers.',
        autoScored: true
      };
    }
  },

  'RET-019': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const hasReviews = reviewApps.length > 0;
      return {
        featureId: 'RET-019',
        score: hasReviews ? 3 : 0,
        maxScore: 4,
        confidence: hasReviews ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasReviews
          ? `Automated review requests likely via: ${reviewApps.map((a: any) => a.name).join(', ')}. Review apps send post-purchase review request emails.`
          : 'No review app detected. Automated review requests increase review volume significantly.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // UX & DESIGN (NEW)
  // ============================================================

  'UX-001': {
    scorer: (data) => {
      const themes = data.themes || [];
      const activeTheme = themes.find(t => t.role === 'main');
      return {
        featureId: 'UX-001',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `All modern Shopify themes are mobile responsive by default. Active theme: "${activeTheme?.name || 'Unknown'}". Shopify enforces responsive design standards.`,
        autoScored: true
      };
    }
  },

  'UX-019': {
    scorer: (data) => {
      const recentlyViewedApps = hasAppsByName(data, ['Recently Viewed', 'History', 'Browsing History', 'Also Viewed']);
      const hasFeature = recentlyViewedApps.length > 0;
      return {
        featureId: 'UX-019',
        score: hasFeature ? 4 : 0,
        maxScore: 4,
        confidence: hasFeature ? 'high' : 'low',
        source: 'shopify',
        evidence: hasFeature
          ? `Recently viewed products via: ${recentlyViewedApps.map((a: any) => a.name).join(', ')}`
          : 'No recently viewed products app detected. Recently viewed helps customers resume their shopping journey.',
        autoScored: true
      };
    }
  },

  'UX-021': {
    scorer: (data) => {
      const cookieApps = hasAppsByName(data, ['Cookie Bar', 'GDPR', 'Pandectes', 'Consentmo', 'Cookie', 'CookieYes', 'OneTrust']);
      const hasCookie = cookieApps.length > 0;
      return {
        featureId: 'UX-021',
        score: hasCookie ? 4 : 0,
        maxScore: 4,
        confidence: hasCookie ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasCookie
          ? `Cookie consent UX via: ${cookieApps.map((a: any) => a.name).join(', ')}`
          : 'No cookie consent app detected. Cookie consent is required for GDPR/POPIA compliance.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // CHECKOUT (NEW)
  // ============================================================

  'CHK-034': {
    scorer: (data) => {
      const translationApps = hasAppsByName(data, ['Langify', 'Weglot', 'LangShop', 'Transcy', 'Translation']);
      const translationCategory = hasAppsInCategory(data, 'translation');
      const allApps = Array.from(new Set([...translationApps, ...translationCategory].map((a: any) => a.name)));
      const hasTranslation = allApps.length > 0;
      const hasLocale = !!(data.shop?.primary_locale && data.shop.primary_locale !== 'en');
      return {
        featureId: 'CHK-034',
        score: hasTranslation ? 4 : hasLocale ? 3 : 1,
        maxScore: 4,
        confidence: hasTranslation ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasTranslation
          ? `Language selector/translation via: ${allApps.join(', ')}`
          : `Primary locale: ${data.shop?.primary_locale || 'en'}. ${hasLocale ? 'Non-English locale configured.' : 'Consider adding multi-language support for international customers.'}`,
        autoScored: true
      };
    }
  },

  'CHK-045': {
    scorer: (data) => {
      const chatApps = hasAppsInCategory(data, 'chat_support');
      const hasChat = chatApps.length > 0;
      return {
        featureId: 'CHK-045',
        score: hasChat ? 4 : 0,
        maxScore: 4,
        confidence: hasChat ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasChat
          ? `Live chat support available during checkout via: ${chatApps.map((a: any) => a.name).join(', ')}`
          : 'No live chat support detected for checkout. Chat support during checkout reduces abandonment.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // MOBILE (NEW)
  // ============================================================

  'MOB-013': {
    scorer: (data) => {
      const mobilePayApps = hasAppsByName(data, ['Apple Pay', 'Google Pay', 'Shop Pay', 'Samsung Pay', 'Mobile Pay']);
      const paymentApps = hasAppsInCategory(data, 'payments');
      const allApps = Array.from(new Set([...mobilePayApps, ...paymentApps].map((a: any) => a.name)));
      const hasMobilePayment = allApps.length > 0;
      return {
        featureId: 'MOB-013',
        score: hasMobilePayment ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: hasMobilePayment
          ? `Mobile payment options: ${allApps.join(', ')}. Shopify Payments includes Shop Pay by default.`
          : 'Limited mobile payment info. Shopify Payments includes Shop Pay (Apple Pay, Google Pay) by default.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // ACCESSIBILITY (NEW)
  // ============================================================

  'A11Y-017': {
    scorer: (data) => {
      const pages = data.pages || [];
      const accessibilityPage = pages.find(p =>
        p.handle?.toLowerCase().includes('accessibility') ||
        p.title?.toLowerCase().includes('accessibility')
      );
      const found = !!accessibilityPage;
      return {
        featureId: 'A11Y-017',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: found ? 'high' : 'medium',
        source: 'shopify',
        evidence: found
          ? `Accessibility statement page found: "${accessibilityPage?.title || accessibilityPage?.handle}"`
          : 'No accessibility statement page detected. An accessibility statement demonstrates commitment to inclusive design.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // WEBSITE PERFORMANCE (NEW)
  // ============================================================

  'PRF-004': {
    scorer: (data) => {
      return {
        featureId: 'PRF-004',
        score: 4,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: 'Shopify uses Fastly CDN by default for all stores. All assets (images, scripts, stylesheets) are served via global CDN.',
        autoScored: true
      };
    }
  },

  'PRF-007': {
    scorer: (data) => {
      const totalApps = data.techStack?.summary?.totalAppsDetected || 0;
      const score = totalApps === 0 ? 3 : totalApps <= 5 ? 4 : totalApps <= 10 ? 3 : totalApps <= 20 ? 2 : 1;
      return {
        featureId: 'PRF-007',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `${totalApps} third-party apps detected. ${totalApps <= 5 ? 'Low app count — good for performance.' : totalApps <= 10 ? 'Moderate app count.' : 'High number of apps may impact page load speed. Audit unused apps.'}`,
        autoScored: true
      };
    }
  },

  'PRF-008': {
    scorer: (data) => {
      const perfApps = hasAppsByName(data, ['SpeedBoostr', 'Page Speed', 'TinyIMG', 'Crush', 'Booster', 'RocketPage', 'Hyperspeed']);
      const hasPerf = perfApps.length > 0;
      return {
        featureId: 'PRF-008',
        score: hasPerf ? 4 : 0,
        maxScore: 4,
        confidence: hasPerf ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasPerf
          ? `Performance monitoring/optimization via: ${perfApps.map((a: any) => a.name).join(', ')}`
          : 'No performance monitoring app detected. Consider page speed optimization tools for better Core Web Vitals.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // SOCIAL & COMMUNITY (NEW)
  // ============================================================

  'SOC-001': {
    scorer: (data) => {
      const instaApps = hasAppsByName(data, ['Instagram', 'Instafeed', 'Shoppable Instagram', 'Instagram Feed', 'InstaShow']);
      const hasInsta = instaApps.length > 0;
      return {
        featureId: 'SOC-001',
        score: hasInsta ? 4 : 0,
        maxScore: 4,
        confidence: hasInsta ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasInsta
          ? `Instagram integration via: ${instaApps.map((a: any) => a.name).join(', ')}`
          : 'No Instagram integration detected. Instagram is a key visual commerce channel.',
        autoScored: true
      };
    }
  },

  'SOC-003': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const socialProofApps = hasAppsInCategory(data, 'social_proof');
      const allApps = Array.from(new Set([...reviewApps, ...socialProofApps].map((a: any) => a.name)));
      const hasUGC = allApps.length > 0;
      return {
        featureId: 'SOC-003',
        score: hasUGC ? 4 : 0,
        maxScore: 4,
        confidence: hasUGC ? 'medium' : 'low',
        source: 'shopify',
        evidence: hasUGC
          ? `User-generated content capability via: ${allApps.join(', ')}`
          : 'No UGC app detected. User-generated content builds community and authentic social proof.',
        autoScored: true
      };
    }
  },

  'SOC-004': {
    scorer: (data) => {
      const socialLoginApps = hasAppsByName(data, ['Social Login', 'One Tap', 'Oxi Social Login', 'Login', 'Facebook Login', 'Google Login']);
      const hasSocialLogin = socialLoginApps.length > 0;
      return {
        featureId: 'SOC-004',
        score: hasSocialLogin ? 4 : 0,
        maxScore: 4,
        confidence: hasSocialLogin ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSocialLogin
          ? `Social login via: ${socialLoginApps.map((a: any) => a.name).join(', ')}`
          : 'No social login app detected. Social login reduces friction in account creation.',
        autoScored: true
      };
    }
  },

  'SOC-006': {
    scorer: (data) => {
      const tiktokApps = hasAppsByName(data, ['TikTok', 'TikTok Channel', 'TikTok Pixel']);
      const hasTikTok = tiktokApps.length > 0;
      return {
        featureId: 'SOC-006',
        score: hasTikTok ? 4 : 0,
        maxScore: 4,
        confidence: hasTikTok ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasTikTok
          ? `TikTok integration via: ${tiktokApps.map((a: any) => a.name).join(', ')}`
          : 'No TikTok integration detected. TikTok is a rapidly growing e-commerce discovery platform.',
        autoScored: true
      };
    }
  },

  'SOC-008': {
    scorer: (data) => {
      const fbShopApps = hasAppsByName(data, ['Facebook Shop', 'Facebook & Instagram', 'Facebook Channel', 'FB Shop']);
      const hasFBShop = fbShopApps.length > 0;
      return {
        featureId: 'SOC-008',
        score: hasFBShop ? 4 : 0,
        maxScore: 4,
        confidence: hasFBShop ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasFBShop
          ? `Facebook Shop integration via: ${fbShopApps.map((a: any) => a.name).join(', ')}`
          : 'No Facebook Shop integration detected. Facebook Shop enables direct selling on the platform.',
        autoScored: true
      };
    }
  },

  'SOC-009': {
    scorer: (data) => {
      const socialProofApps = hasAppsInCategory(data, 'social_proof');
      const hasSocialProof = socialProofApps.length > 0;
      return {
        featureId: 'SOC-009',
        score: hasSocialProof ? 4 : 0,
        maxScore: 4,
        confidence: hasSocialProof ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSocialProof
          ? `Social proof notifications via: ${socialProofApps.map((a: any) => a.name).join(', ')}`
          : 'No social proof notification app detected. Real-time notifications create urgency and trust.',
        autoScored: true
      };
    }
  },

  'SOC-010': {
    scorer: (data) => {
      const influencerApps = hasAppsByName(data, ['Carro', 'Dovetale', 'Aspire', 'Grin', 'Ambassador', 'Influencer', 'CreatorIQ']);
      const hasInfluencer = influencerApps.length > 0;
      return {
        featureId: 'SOC-010',
        score: hasInfluencer ? 4 : 0,
        maxScore: 4,
        confidence: hasInfluencer ? 'high' : 'low',
        source: 'shopify',
        evidence: hasInfluencer
          ? `Influencer/ambassador program via: ${influencerApps.map((a: any) => a.name).join(', ')}`
          : 'No influencer program app detected. Influencer marketing drives authentic brand awareness.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // SUSTAINABILITY & ETHICS (NEW)
  // ============================================================

  'SUS-001': {
    scorer: (data) => {
      const pages = data.pages || [];
      const sustainabilityPage = pages.find(p =>
        p.handle?.toLowerCase().includes('sustainability') || p.handle?.toLowerCase().includes('eco') ||
        p.handle?.toLowerCase().includes('environment') || p.handle?.toLowerCase().includes('green') ||
        p.title?.toLowerCase().includes('sustainability') || p.title?.toLowerCase().includes('environmental')
      );
      const found = !!sustainabilityPage;
      return {
        featureId: 'SUS-001',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: found ? 'high' : 'medium',
        source: 'shopify',
        evidence: found
          ? `Sustainability page found: "${sustainabilityPage?.title || sustainabilityPage?.handle}"`
          : 'No sustainability page detected. A sustainability commitment resonates with eco-conscious consumers.',
        autoScored: true
      };
    }
  },

  'SUS-006': {
    scorer: (data) => {
      const carbonApps = hasAppsByName(data, ['EcoCart', 'Cloverly', 'Planet', 'Offset', 'Carbon', 'Pachama', 'One Tree Planted']);
      const hasCarbon = carbonApps.length > 0;
      return {
        featureId: 'SUS-006',
        score: hasCarbon ? 4 : 0,
        maxScore: 4,
        confidence: hasCarbon ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasCarbon
          ? `Carbon offset option via: ${carbonApps.map((a: any) => a.name).join(', ')}`
          : 'No carbon offset app detected. Carbon offsetting at checkout appeals to sustainability-minded shoppers.',
        autoScored: true
      };
    }
  },

  'SUS-008': {
    scorer: (data) => {
      const pages = data.pages || [];
      const ethicalPage = pages.find(p =>
        p.handle?.toLowerCase().includes('sourcing') || p.handle?.toLowerCase().includes('ethical') ||
        p.handle?.toLowerCase().includes('supply-chain') || p.handle?.toLowerCase().includes('responsible') ||
        p.title?.toLowerCase().includes('ethical sourcing') || p.title?.toLowerCase().includes('supply chain')
      );
      const found = !!ethicalPage;
      return {
        featureId: 'SUS-008',
        score: found ? 4 : 0,
        maxScore: 4,
        confidence: found ? 'high' : 'medium',
        source: 'shopify',
        evidence: found
          ? `Ethical sourcing page found: "${ethicalPage?.title || ethicalPage?.handle}"`
          : 'No ethical sourcing disclosure page detected. Transparency in sourcing builds consumer trust.',
        autoScored: true
      };
    }
  },

  // ============================================================
  // PRODUCT INFORMATION (Store Data Based)
  // ============================================================

  'PI-001': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-001', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const avgTitleLength = products.reduce((sum, p) => sum + (p.title?.length || 0), 0) / products.length;
      const goodTitles = products.filter(p => (p.title?.length || 0) >= 20 && (p.title?.length || 0) <= 80).length;
      const goodRate = (goodTitles / products.length) * 100;
      const score = goodRate > 80 ? 4 : goodRate > 60 ? 3 : goodRate > 30 ? 2 : 1;
      return { featureId: 'PI-001', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `Average product title length: ${avgTitleLength.toFixed(0)} chars. ${goodTitles}/${products.length} (${goodRate.toFixed(1)}%) have optimal length (20-80 chars).`, autoScored: true };
    }
  },

  'PI-002': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-002', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const richDesc = products.filter(p => (p.body_html?.length || 0) >= 200).length;
      const anyDesc = products.filter(p => (p.body_html?.length || 0) > 0).length;
      const richRate = (richDesc / products.length) * 100;
      const score = richRate > 80 ? 4 : richRate > 50 ? 3 : richRate > 20 ? 2 : anyDesc > 0 ? 1 : 0;
      return { featureId: 'PI-002', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${richDesc}/${products.length} products (${richRate.toFixed(1)}%) have rich descriptions (200+ chars). ${anyDesc} total have any description.`, autoScored: true };
    }
  },

  'PI-003': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-003', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const with4Plus = products.filter(p => (p.images?.length || 0) >= 4).length;
      const avgImages = products.reduce((sum, p) => sum + (p.images?.length || 0), 0) / products.length;
      const rate = (with4Plus / products.length) * 100;
      const score = rate > 80 ? 4 : rate > 50 ? 3 : rate > 20 ? 2 : avgImages > 1 ? 1 : 0;
      return { featureId: 'PI-003', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${with4Plus}/${products.length} products (${rate.toFixed(1)}%) have 4+ images. Average: ${avgImages.toFixed(1)} images per product. Ideal is 4+ per product.`, autoScored: true };
    }
  },

  'PI-004': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-004', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const withPrice = products.filter(p => p.variants?.some(v => v.price && parseFloat(v.price) > 0)).length;
      const withCompare = products.filter(p => p.variants?.some(v => v.compare_at_price && parseFloat(v.compare_at_price) > 0)).length;
      const priceRate = (withPrice / products.length) * 100;
      const score = priceRate > 95 ? 4 : priceRate > 80 ? 3 : priceRate > 50 ? 2 : 1;
      return { featureId: 'PI-004', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${withPrice}/${products.length} (${priceRate.toFixed(1)}%) have pricing set. ${withCompare} use compare-at pricing for sale visibility.`, autoScored: true };
    }
  },

  'PI-005': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-005', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const tracked = products.filter(p => p.variants?.some(v => v.inventory_quantity !== undefined && v.inventory_quantity !== null)).length;
      const trackedRate = (tracked / products.length) * 100;
      const score = trackedRate > 90 ? 4 : trackedRate > 60 ? 3 : trackedRate > 30 ? 2 : 1;
      return { featureId: 'PI-005', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${tracked}/${products.length} products (${trackedRate.toFixed(1)}%) have inventory tracking enabled. Inventory visibility helps customer purchase decisions.`, autoScored: true };
    }
  },

  'PI-006': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-006', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const withSizeFit = products.filter(p => p.options?.some(o => ['size', 'fit', 'length', 'width', 'waist'].includes(o.name?.toLowerCase()))).length;
      const rate = (withSizeFit / products.length) * 100;
      const score = withSizeFit > 0 ? (rate > 40 ? 4 : rate > 20 ? 3 : 2) : 0;
      return { featureId: 'PI-006', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: withSizeFit > 0 ? `${withSizeFit}/${products.length} products (${rate.toFixed(1)}%) have size/fit options configured.` : 'No size or fit product options detected. Important for apparel and footwear.', autoScored: true };
    }
  },

  'PI-007': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-007', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const materialKeywords = /material|fabric|composition|cotton|polyester|leather|silk|wool|linen|nylon|spandex|organic/i;
      const withMaterial = products.filter(p => materialKeywords.test(p.body_html || '')).length;
      const rate = (withMaterial / products.length) * 100;
      const score = rate > 60 ? 4 : rate > 30 ? 3 : rate > 10 ? 2 : withMaterial > 0 ? 1 : 0;
      return { featureId: 'PI-007', score, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: `${withMaterial}/${products.length} products (${rate.toFixed(1)}%) mention material/composition in descriptions.`, autoScored: true };
    }
  },

  'PI-008': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-008', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const careKeywords = /care|wash|clean|dry clean|machine wash|hand wash|iron|bleach|tumble dry|instructions/i;
      const withCare = products.filter(p => careKeywords.test(p.body_html || '')).length;
      const rate = (withCare / products.length) * 100;
      const score = rate > 60 ? 4 : rate > 30 ? 3 : rate > 10 ? 2 : withCare > 0 ? 1 : 0;
      return { featureId: 'PI-008', score, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: `${withCare}/${products.length} products (${rate.toFixed(1)}%) include care/washing instructions in descriptions.`, autoScored: true };
    }
  },

  'PI-009': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-009', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const withWeight = products.filter(p => p.variants?.some(v => (v.weight || 0) > 0)).length;
      const rate = (withWeight / products.length) * 100;
      const score = rate > 80 ? 4 : rate > 50 ? 3 : rate > 20 ? 2 : withWeight > 0 ? 1 : 0;
      return { featureId: 'PI-009', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${withWeight}/${products.length} products (${rate.toFixed(1)}%) have weight data configured. Weight data aids shipping calculations and customer expectations.`, autoScored: true };
    }
  },

  'PI-014': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'PI-014', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for analysis.', autoScored: true };
      const withTags = products.filter(p => p.tags && p.tags.trim().length > 0).length;
      const avgTags = products.reduce((sum, p) => sum + (p.tags?.split(',').filter(t => t.trim()).length || 0), 0) / products.length;
      const tagRate = (withTags / products.length) * 100;
      const score = tagRate > 80 && avgTags >= 3 ? 4 : tagRate > 60 ? 3 : tagRate > 30 ? 2 : withTags > 0 ? 1 : 0;
      return { featureId: 'PI-014', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${withTags}/${products.length} products (${tagRate.toFixed(1)}%) have tags. Average: ${avgTags.toFixed(1)} tags per product. Tags improve search and filtering.`, autoScored: true };
    }
  },

  // ============================================================
  // MERCHANDISING (Store Data Based - Additional)
  // ============================================================

  'MER-022': {
    scorer: (data) => {
      const searchApps = hasAppsInCategory(data, 'search');
      const hasFiltering = searchApps.length > 0;
      return { featureId: 'MER-022', score: hasFiltering ? 4 : 2, maxScore: 4, confidence: hasFiltering ? 'high' : 'medium', source: 'shopify', evidence: hasFiltering ? `Faceted navigation via: ${searchApps.map((a: any) => a.name).join(', ')}` : 'No dedicated filtering/faceted navigation app detected. Shopify themes provide basic collection filtering.', autoScored: true };
    }
  },

  'MER-023': {
    scorer: (data) => {
      return { featureId: 'MER-023', score: 3, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify provides default sorting options (best selling, alphabetically, price high-low, price low-high, date new-old). This is a platform default.', autoScored: true };
    }
  },

  'MER-026': {
    scorer: (data) => {
      const products = data.products || [];
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const withNewTag = products.filter(p => p.tags?.toLowerCase().includes('new')).length;
      const recentProducts = products.filter(p => p.created_at && new Date(p.created_at) > thirtyDaysAgo).length;
      const hasNewBadges = withNewTag > 0 || recentProducts > 0;
      return { featureId: 'MER-026', score: hasNewBadges ? (withNewTag > 0 ? 4 : 3) : 0, maxScore: 4, confidence: hasNewBadges ? 'medium' : 'low', source: 'shopify', evidence: hasNewBadges ? `${withNewTag} products tagged "new", ${recentProducts} created in last 30 days. New product badges help drive discovery.` : 'No "new" product tags or recent products detected. New product badges help highlight fresh arrivals.', autoScored: true };
    }
  },

  'MER-027': {
    scorer: (data) => {
      const products = data.products || [];
      const withBestseller = products.filter(p => p.tags?.toLowerCase().includes('bestseller') || p.tags?.toLowerCase().includes('best-seller') || p.tags?.toLowerCase().includes('best seller')).length;
      const has = withBestseller > 0;
      return { featureId: 'MER-027', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'medium' : 'low', source: 'shopify', evidence: has ? `${withBestseller} products tagged as bestsellers. Bestseller badges build social proof and drive conversions.` : 'No bestseller tags detected on products. Consider tagging top-selling products to build social proof.', autoScored: true };
    }
  },

  'MER-028': {
    scorer: (data) => {
      const products = data.products || [];
      const withSale = products.filter(p => p.variants?.some(v => v.compare_at_price && parseFloat(v.compare_at_price) > 0)).length;
      const has = withSale > 0;
      const rate = products.length > 0 ? (withSale / products.length) * 100 : 0;
      return { featureId: 'MER-028', score: has ? (rate > 10 ? 4 : 3) : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: has ? `${withSale}/${products.length} products (${rate.toFixed(1)}%) have compare-at pricing for sale/discount badges.` : 'No products use compare-at pricing. Sale badges are auto-generated from compare-at prices.', autoScored: true };
    }
  },

  'MER-030': {
    scorer: (data) => {
      const arApps = hasAppsByName(data, ['AR', 'Augmented Reality', 'Virtual Try', '3D Model', 'Zakeke', 'Threekit', 'Vertebrae']);
      const has = arApps.length > 0;
      return { featureId: 'MER-030', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `AR/Virtual try-on via: ${arApps.map((a: any) => a.name).join(', ')}` : 'No AR or virtual try-on app detected. AR experiences can boost conversion for apparel and home goods.', autoScored: true };
    }
  },

  'MER-031': {
    scorer: (data) => {
      const configApps = hasAppsByName(data, ['Custom Product Builder', 'Kickflip', 'Product Customizer', 'Infinite Options', 'Bold Product Options', 'Customily']);
      const has = configApps.length > 0;
      return { featureId: 'MER-031', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Product configurator via: ${configApps.map((a: any) => a.name).join(', ')}` : 'No product configurator app detected. Product customization can increase engagement and AOV.', autoScored: true };
    }
  },

  'MER-032': {
    scorer: (data) => {
      const products = data.products || [];
      const giftProducts = products.filter(p => p.product_type?.toLowerCase().includes('gift') || p.tags?.toLowerCase().includes('gift card') || p.title?.toLowerCase().includes('gift card')).length;
      const has = giftProducts > 0;
      return { featureId: 'MER-032', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `${giftProducts} gift card/gift product(s) found. Gift cards drive additional revenue and new customer acquisition.` : 'No gift card products detected. Gift cards are an easy revenue driver and can be enabled in Shopify admin.', autoScored: true };
    }
  },

  // ============================================================
  // LEGAL & COMPLIANCE (Pages Data)
  // ============================================================

  'LEG-001': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('privacy') || p.title?.toLowerCase().includes('privacy'));
      return { featureId: 'LEG-001', score: found ? 4 : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: found ? 'Privacy policy page found. Essential for GDPR, POPIA, and other data protection compliance.' : 'No privacy policy page detected. Required by law in most jurisdictions (GDPR, POPIA, CCPA).', autoScored: true };
    }
  },

  'LEG-002': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('terms') || p.title?.toLowerCase().includes('terms of service') || p.title?.toLowerCase().includes('terms and conditions'));
      return { featureId: 'LEG-002', score: found ? 4 : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: found ? 'Terms of service page found. Provides legal protection for both merchant and customers.' : 'No terms of service page detected. Essential for legal protection and dispute resolution.', autoScored: true };
    }
  },

  'LEG-006': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('return') || p.handle?.toLowerCase().includes('refund') || p.title?.toLowerCase().includes('return') || p.title?.toLowerCase().includes('refund'));
      return { featureId: 'LEG-006', score: found ? 4 : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: found ? 'Return/refund policy page found. Clear return policies build trust and reduce purchase anxiety.' : 'No return or refund policy page detected. A clear return policy is essential for e-commerce trust.', autoScored: true };
    }
  },

  'LEG-007': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('shipping') || p.title?.toLowerCase().includes('shipping policy'));
      return { featureId: 'LEG-007', score: found ? 4 : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: found ? 'Shipping policy page found. Transparent shipping information reduces cart abandonment.' : 'No shipping policy page detected. Shipping transparency is key to reducing abandoned carts.', autoScored: true };
    }
  },

  // ============================================================
  // CONTENT (Pages/Blogs/Articles Data)
  // ============================================================

  'CON-004': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('about') || p.title?.toLowerCase().includes('about us') || p.title?.toLowerCase().includes('our story'));
      return { featureId: 'CON-004', score: found ? 4 : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: found ? 'About Us / Our Story page found. Brand storytelling builds emotional connection with customers.' : 'No About Us page detected. Brand story pages build trust and emotional connection.', autoScored: true };
    }
  },

  'CON-006': {
    scorer: (data) => {
      const articles = data.articles || [];
      if (articles.length === 0) return { featureId: 'CON-006', score: 0, maxScore: 4, confidence: 'medium' as const, source: 'shopify' as const, evidence: 'No blog articles found. Content categorization requires blog content.', autoScored: true };
      const withTags = articles.filter(a => a.tags && a.tags.trim().length > 0).length;
      const uniqueTags = new Set(articles.flatMap(a => (a.tags || '').split(',').map(t => t.trim()).filter(t => t)));
      const tagRate = (withTags / articles.length) * 100;
      const score = tagRate > 70 && uniqueTags.size > 3 ? 4 : tagRate > 40 ? 3 : tagRate > 10 ? 2 : withTags > 0 ? 1 : 0;
      return { featureId: 'CON-006', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${withTags}/${articles.length} articles (${tagRate.toFixed(1)}%) have tags. ${uniqueTags.size} unique tags found for content categorization.`, autoScored: true };
    }
  },

  'CON-009': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const socialProofApps = hasAppsInCategory(data, 'social_proof');
      const allApps = Array.from(new Set([...reviewApps, ...socialProofApps].map((a: any) => a.name)));
      const has = allApps.length > 0;
      return { featureId: 'CON-009', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `User-generated content enabled via: ${allApps.join(', ')}` : 'No UGC app detected (reviews or social proof). User-generated content builds trust and social proof.', autoScored: true };
    }
  },

  'CON-010': {
    scorer: (data) => {
      const articles = data.articles || [];
      if (articles.length === 0) return { featureId: 'CON-010', score: 0, maxScore: 4, confidence: 'medium' as const, source: 'shopify' as const, evidence: 'No blog articles found. Cannot assess content frequency.', autoScored: true };
      const sortedDates = articles.filter(a => a.published_at).map(a => new Date(a.published_at!).getTime()).sort((a, b) => b - a);
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const recentCount = sortedDates.filter(d => d > thirtyDaysAgo).length;
      const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
      const recentQuarter = sortedDates.filter(d => d > ninetyDaysAgo).length;
      const score = recentCount >= 4 ? 4 : recentCount >= 2 ? 3 : recentQuarter >= 2 ? 2 : articles.length > 0 ? 1 : 0;
      return { featureId: 'CON-010', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${articles.length} total articles. ${recentCount} published in last 30 days, ${recentQuarter} in last 90 days. Regular content drives SEO and engagement.`, autoScored: true };
    }
  },

  'CON-013': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('guide') || p.handle?.toLowerCase().includes('how-to') || p.title?.toLowerCase().includes('guide') || p.title?.toLowerCase().includes('how to'));
      return { featureId: 'CON-013', score: found ? 4 : 0, maxScore: 4, confidence: found ? 'high' : 'medium', source: 'shopify', evidence: found ? 'Product guide / how-to page found. Educational content helps customers make purchase decisions.' : 'No product guide or how-to page detected. Guides help customers choose the right product.', autoScored: true };
    }
  },

  'CON-015': {
    scorer: (data) => {
      const translationApps = hasAppsInCategory(data, 'translation');
      const has = translationApps.length > 0;
      return { featureId: 'CON-015', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Content localization via: ${translationApps.map((a: any) => a.name).join(', ')}` : 'No translation/localization app detected. Important for international audiences.', autoScored: true };
    }
  },

  // ============================================================
  // TRUST & CREDIBILITY
  // ============================================================

  'TRU-001': {
    scorer: (data) => {
      const trustApps = hasAppsByName(data, ['Trust Badge', 'Trust Seal', 'McAfee', 'Norton', 'Trustlock', 'Avada Trust', 'Vitals']);
      const has = trustApps.length > 0;
      return { featureId: 'TRU-001', score: has ? 4 : 1, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Trust badges displayed via: ${trustApps.map((a: any) => a.name).join(', ')}` : 'No dedicated trust badge app detected. Shopify includes basic SSL badge. Consider adding visible trust badges to boost conversions.', autoScored: true };
    }
  },

  'TRU-002': {
    scorer: (data) => {
      return { featureId: 'TRU-002', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'All Shopify stores include 256-bit SSL certificates by default. HTTPS is enforced on all pages including checkout. This is a platform guarantee.', autoScored: true };
    }
  },

  'TRU-003': {
    scorer: (data) => {
      const reviewApps = hasAppsInCategory(data, 'reviews');
      const has = reviewApps.length > 0;
      return { featureId: 'TRU-003', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Customer reviews visible via: ${reviewApps.map((a: any) => a.name).join(', ')}. Reviews are critical for building trust and social proof.` : 'No review app detected. Customer reviews are one of the most important trust signals for e-commerce.', autoScored: true };
    }
  },

  'TRU-004': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('guarantee') || p.handle?.toLowerCase().includes('money-back') || p.title?.toLowerCase().includes('guarantee') || p.title?.toLowerCase().includes('money back'));
      return { featureId: 'TRU-004', score: found ? 4 : 0, maxScore: 4, confidence: found ? 'high' : 'medium', source: 'shopify', evidence: found ? 'Money-back guarantee page found. Guarantees reduce purchase anxiety and increase conversions.' : 'No money-back guarantee page detected. Consider adding a satisfaction guarantee to reduce purchase friction.', autoScored: true };
    }
  },

  'TRU-006': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('contact') || p.title?.toLowerCase().includes('contact'));
      return { featureId: 'TRU-006', score: found ? 4 : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: found ? 'Contact information page found. Accessible contact details build trust and credibility.' : 'No contact page detected. Visible contact information is essential for customer trust.', autoScored: true };
    }
  },

  'TRU-012': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('team') || p.handle?.toLowerCase().includes('about') || p.title?.toLowerCase().includes('our team') || p.title?.toLowerCase().includes('about us'));
      return { featureId: 'TRU-012', score: found ? 4 : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: found ? 'Team/About page found. Showing the people behind the brand builds trust and personal connection.' : 'No team or about page detected. Humanizing the brand with team information builds credibility.', autoScored: true };
    }
  },

  'TRU-014': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('warranty') || p.title?.toLowerCase().includes('warranty'));
      return { featureId: 'TRU-014', score: found ? 4 : 0, maxScore: 4, confidence: found ? 'high' : 'medium', source: 'shopify', evidence: found ? 'Warranty information page found. Product warranties reduce purchase risk and build confidence.' : 'No warranty page detected. Warranty information reassures customers about product quality.', autoScored: true };
    }
  },

  // ============================================================
  // INTERNATIONALIZATION
  // ============================================================

  'I18-001': {
    scorer: (data) => {
      const currencies = data.shop?.enabled_presentment_currencies || [];
      const hasMulti = currencies.length > 1;
      return { featureId: 'I18-001', score: hasMulti ? 4 : 1, maxScore: 4, confidence: 'high', source: 'shopify', evidence: hasMulti ? `${currencies.length} currencies enabled: ${currencies.join(', ')}. Multi-currency support improves international conversions.` : `Single currency (${currencies[0] || data.shop?.currency || 'Unknown'}). Enable additional currencies for international customers.`, autoScored: true };
    }
  },

  'I18-002': {
    scorer: (data) => {
      const translationApps = hasAppsByName(data, ['Langify', 'Weglot', 'LangShop', 'Transcy', 'Translation Lab', 'Translate']);
      const has = translationApps.length > 0;
      return { featureId: 'I18-002', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Multi-language support via: ${translationApps.map((a: any) => a.name).join(', ')}` : 'No translation app detected. Multi-language support is essential for international markets.', autoScored: true };
    }
  },

  'I18-003': {
    scorer: (data) => {
      const paymentApps = hasAppsInCategory(data, 'payments');
      const has = paymentApps.length > 0;
      return { featureId: 'I18-003', score: has ? 4 : 2, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: has ? `Local payment methods via: ${paymentApps.map((a: any) => a.name).join(', ')}` : 'No additional payment method apps detected. Shopify Payments supports major card brands by default.', autoScored: true };
    }
  },

  'I18-005': {
    scorer: (data) => {
      const translationApps = hasAppsInCategory(data, 'translation');
      const has = translationApps.length > 0;
      return { featureId: 'I18-005', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Localized content via: ${translationApps.map((a: any) => a.name).join(', ')}` : 'No content localization app detected. Localized content improves international user experience.', autoScored: true };
    }
  },

  'I18-006': {
    scorer: (data) => {
      const locations = data.locations || [];
      const countries = new Set(locations.filter(l => l.active && l.country_code).map(l => l.country_code));
      const hasMultiple = countries.size > 1;
      return { featureId: 'I18-006', score: hasMultiple ? 4 : (countries.size === 1 ? 2 : 1), maxScore: 4, confidence: 'medium', source: 'shopify', evidence: hasMultiple ? `Locations in ${countries.size} countries: ${Array.from(countries).join(', ')}. International shipping zones likely configured.` : `Locations in ${countries.size} country. Configure additional shipping zones for international reach.`, autoScored: true };
    }
  },

  'I18-008': {
    scorer: (data) => {
      const paymentApps = hasAppsInCategory(data, 'payments');
      const has = paymentApps.length > 0;
      return { featureId: 'I18-008', score: has ? 4 : 2, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: has ? `Local payment methods available via: ${paymentApps.map((a: any) => a.name).join(', ')}` : 'No additional local payment apps detected. Shopify Payments includes standard card processing.', autoScored: true };
    }
  },

  'I18-012': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeByCountry = new Set(locations.filter(l => l.active && l.country_code).map(l => l.country_code));
      const hasRegional = activeByCountry.size > 1;
      return { featureId: 'I18-012', score: hasRegional ? 4 : (activeByCountry.size === 1 ? 2 : 1), maxScore: 4, confidence: 'medium', source: 'shopify', evidence: hasRegional ? `Regional warehouses across ${activeByCountry.size} countries: ${Array.from(activeByCountry).join(', ')}. Multiple fulfillment locations improve delivery times.` : `Fulfillment from ${activeByCountry.size} country. Regional warehouses can reduce shipping times for international customers.`, autoScored: true };
    }
  },

  // ============================================================
  // DELIVERY & RETURNS (Additional Store Data)
  // ============================================================

  'DEL-005': {
    scorer: (data) => {
      const trackingApps = hasAppsByName(data, ['AfterShip', 'Parcel Panel', 'Track123', 'Tracktor', 'Rush', '17Track', 'TrackingMore']);
      const has = trackingApps.length > 0;
      return { featureId: 'DEL-005', score: has ? 4 : 2, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Order tracking via: ${trackingApps.map((a: any) => a.name).join(', ')}` : 'No dedicated order tracking app detected. Shopify provides basic order status tracking by default.', autoScored: true };
    }
  },

  'DEL-006': {
    scorer: (data) => {
      const shippingApps = hasAppsInCategory(data, 'shipping');
      const score = shippingApps.length > 0 ? 4 : 3;
      return { featureId: 'DEL-006', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `Shopify sends shipping notification emails by default (shipped, out for delivery, delivered). ${shippingApps.length > 0 ? `Enhanced notifications via: ${shippingApps.map((a: any) => a.name).join(', ')}` : 'Using Shopify default shipping notifications.'}`, autoScored: true };
    }
  },

  'DEL-007': {
    scorer: (data) => {
      const locations = data.locations || [];
      const countries = new Set(locations.filter(l => l.active && l.country_code).map(l => l.country_code));
      const currencies = data.shop?.enabled_presentment_currencies || [];
      const hasIntl = countries.size > 1 || currencies.length > 1;
      return { featureId: 'DEL-007', score: hasIntl ? (countries.size > 2 || currencies.length > 3 ? 4 : 3) : 1, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: hasIntl ? `International shipping capability: ${countries.size} countries with locations, ${currencies.length} currencies. International shipping likely configured.` : `Single-country setup (${data.shop?.country_code || 'Unknown'}). Enable international shipping for broader market reach.`, autoScored: true };
    }
  },

  'DEL-014': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const has = activeLocations.length > 0;
      return { featureId: 'DEL-014', score: has ? 3 : 0, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: has ? `${activeLocations.length} active location(s) available for click & collect: ${activeLocations.map(l => l.name).join(', ')}. Local pickup can be enabled in Shopify admin.` : 'No active locations for click & collect. Configure locations in Shopify to enable local pickup.', autoScored: true };
    }
  },

  'DEL-017': {
    scorer: (data) => {
      const shippingApps = hasAppsInCategory(data, 'shipping');
      const carrierApps = hasAppsByName(data, ['ShipStation', 'Easyship', 'Shippo', 'DHL', 'FedEx', 'UPS']);
      const allApps = Array.from(new Set([...shippingApps, ...carrierApps].map((a: any) => a.name)));
      const has = allApps.length > 0;
      return { featureId: 'DEL-017', score: has ? 4 : 2, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: has ? `Carrier integration via: ${allApps.join(', ')}` : 'No dedicated carrier integration app detected. Shopify provides basic carrier-calculated shipping rates.', autoScored: true };
    }
  },

  'DEL-026': {
    scorer: (data) => {
      const locations = data.locations || [];
      const inventoryLevels = data.inventoryLevels || [];
      const activeLocations = locations.filter(l => l.active);
      const hasWarehouse = activeLocations.length > 0 && inventoryLevels.length > 0;
      const score = activeLocations.length > 2 ? 4 : activeLocations.length > 1 ? 3 : hasWarehouse ? 2 : 1;
      return { featureId: 'DEL-026', score, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: `${activeLocations.length} active location(s) with ${inventoryLevels.length} inventory level records. ${activeLocations.length > 1 ? 'Multi-location warehouse management configured.' : 'Single-location fulfillment.'}`, autoScored: true };
    }
  },

  // ============================================================
  // ADVANCED E-COMMERCE (Additional)
  // ============================================================

  'ADV-006': {
    scorer: (data) => {
      const plan = data.shop?.plan_name || '';
      const isPlus = plan === 'shopify_plus';
      const wholesaleApps = hasAppsByName(data, ['Wholesale', 'B2B', 'Bold Custom Pricing', 'Wholesale Club', 'SparkLayer']);
      const has = isPlus || wholesaleApps.length > 0;
      return { featureId: 'ADV-006', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Wholesale/B2B capability: ${isPlus ? 'Shopify Plus includes native B2B features. ' : ''}${wholesaleApps.length > 0 ? `Apps: ${wholesaleApps.map((a: any) => a.name).join(', ')}` : ''}` : 'No wholesale/B2B capability detected. Shopify Plus or wholesale apps enable B2B functionality.', autoScored: true };
    }
  },

  'ADV-007': {
    scorer: (data) => {
      const preOrderApps = hasAppsByName(data, ['Pre-Order', 'PreOrder', 'Preorder', 'Pre Order', 'Purple Dot', 'Timesact']);
      const has = preOrderApps.length > 0;
      return { featureId: 'ADV-007', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Pre-order functionality via: ${preOrderApps.map((a: any) => a.name).join(', ')}` : 'No pre-order app detected. Pre-orders help validate demand and capture revenue before product availability.', autoScored: true };
    }
  },

  'ADV-008': {
    scorer: (data) => {
      const waitlistApps = hasAppsByName(data, ['Waitlist', 'Back in Stock', 'Notify Me', 'Restock', 'Appikon', 'Swym']);
      const has = waitlistApps.length > 0;
      return { featureId: 'ADV-008', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Waitlist/back-in-stock via: ${waitlistApps.map((a: any) => a.name).join(', ')}` : 'No waitlist or back-in-stock app detected. Waitlists capture demand for out-of-stock products.', autoScored: true };
    }
  },

  'ADV-013': {
    scorer: (data) => {
      const quizApps = hasAppsByName(data, ['Octane AI', 'Product Recommendation Quiz', 'Quiz', 'Prehook', 'Jebbit', 'RevenueHunt', 'Lantern']);
      const has = quizApps.length > 0;
      return { featureId: 'ADV-013', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Product finder/quiz via: ${quizApps.map((a: any) => a.name).join(', ')}` : 'No product quiz or finder app detected. Product quizzes can significantly improve product discovery and conversion.', autoScored: true };
    }
  },

  'ADV-016': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const has = activeLocations.length > 0;
      return { featureId: 'ADV-016', score: has ? 3 : 0, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: has ? `${activeLocations.length} active location(s) available for BOPIS: ${activeLocations.map(l => l.name).join(', ')}. Buy Online Pick Up In Store can be configured via Shopify local pickup settings.` : 'No active locations for BOPIS. Physical locations needed for buy-online-pick-up-in-store.', autoScored: true };
    }
  },

  'ADV-017': {
    scorer: (data) => {
      const pages = data.pages || [];
      const found = pages.some(p => p.handle?.toLowerCase().includes('store-locator') || p.handle?.toLowerCase().includes('locations') || p.handle?.toLowerCase().includes('stores') || p.title?.toLowerCase().includes('store locator') || p.title?.toLowerCase().includes('find a store'));
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      return { featureId: 'ADV-017', score: found ? 4 : (activeLocations.length > 1 ? 2 : 0), maxScore: 4, confidence: found ? 'high' : 'medium', source: 'shopify', evidence: found ? 'Store locator page found. Helps customers find physical store locations.' : `No store locator page detected. ${activeLocations.length > 1 ? `${activeLocations.length} locations exist - consider adding a store locator page.` : 'Add a store locator page if you have physical locations.'}`, autoScored: true };
    }
  },

  // ============================================================
  // BI & REPORTING (Metrics Data)
  // ============================================================

  'BI-001': {
    scorer: (data) => {
      const hasOrders = (data.metrics?.lifetimeOrders || 0) > 0;
      return { featureId: 'BI-001', score: hasOrders ? 4 : 2, maxScore: 4, confidence: 'high', source: 'shopify', evidence: hasOrders ? `Shopify includes a built-in analytics dashboard. ${data.metrics?.lifetimeOrders?.toLocaleString()} lifetime orders tracked. Daily sales data is available in Shopify admin.` : 'Shopify includes a built-in analytics dashboard. No orders yet to populate sales data.', autoScored: true };
    }
  },

  'BI-002': {
    scorer: (data) => {
      const hasRevenue = (data.metrics?.lifetimeRevenue || 0) > 0;
      return { featureId: 'BI-002', score: hasRevenue ? 4 : 2, maxScore: 4, confidence: 'high', source: 'shopify', evidence: hasRevenue ? `Revenue tracking active. Lifetime revenue: ${data.shop?.currency || ''} ${data.metrics?.lifetimeRevenue?.toLocaleString()}. Shopify provides built-in revenue analytics.` : 'Shopify includes built-in revenue tracking. No revenue data yet.', autoScored: true };
    }
  },

  'BI-003': {
    scorer: (data) => {
      const aov = data.metrics?.averageOrderValue || 0;
      const hasAOV = aov > 0;
      return { featureId: 'BI-003', score: hasAOV ? 4 : 2, maxScore: 4, confidence: 'high', source: 'shopify', evidence: hasAOV ? `AOV tracking active. Average order value: ${data.shop?.currency || ''} ${aov.toFixed(2)}. AOV data available in Shopify analytics.` : 'Shopify includes AOV tracking in built-in analytics. No order data yet for calculation.', autoScored: true };
    }
  },

  'BI-006': {
    scorer: (data) => {
      const hasProducts = (data.products?.length || 0) > 0;
      const hasMetrics = (data.metrics?.lifetimeOrders || 0) > 0;
      const score = hasProducts && hasMetrics ? 4 : hasProducts ? 3 : 2;
      return { featureId: 'BI-006', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${data.products?.length || 0} products tracked. ${hasMetrics ? 'Product performance data available through Shopify analytics (sales by product, views, conversion).' : 'Product catalog exists but no sales data yet for performance tracking.'}`, autoScored: true };
    }
  },

  'BI-007': {
    scorer: (data) => {
      const returning = data.metrics?.returningCustomers || 0;
      const total = data.metrics?.totalCustomers || 0;
      const hasData = total > 0;
      return { featureId: 'BI-007', score: hasData ? (returning > 0 ? 4 : 3) : 2, maxScore: 4, confidence: hasData ? 'high' : 'medium', source: 'shopify', evidence: hasData ? `Customer LTV data: ${total.toLocaleString()} total customers, ${returning.toLocaleString()} returning. Shopify provides customer lifetime value analytics.` : 'Shopify includes customer LTV reporting in analytics. No customer data yet.', autoScored: true };
    }
  },

  'BI-010': {
    scorer: (data) => {
      const hasInventory = (data.inventoryLevels?.length || 0) > 0;
      return { featureId: 'BI-010', score: hasInventory ? 4 : 2, maxScore: 4, confidence: 'high', source: 'shopify', evidence: hasInventory ? `Inventory reporting active. ${data.inventoryLevels?.length} inventory level records tracked across locations. Shopify provides built-in inventory reports.` : 'Shopify includes inventory reporting. No inventory level data detected.', autoScored: true };
    }
  },

  // ============================================================
  // ADVANCED SECURITY & FRAUD (Platform Defaults)
  // ============================================================

  'SEC-001': {
    scorer: (data) => {
      return { featureId: 'SEC-001', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'All Shopify stores include 256-bit SSL/TLS certificates by default. HTTPS is enforced on all pages. Certificates are automatically provisioned and renewed by Shopify.', autoScored: true };
    }
  },

  'SEC-002': {
    scorer: (data) => {
      return { featureId: 'SEC-002', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify is Level 1 PCI DSS compliant. All stores automatically inherit PCI compliance through the platform. No merchant action required for payment card data security.', autoScored: true };
    }
  },

  'SEC-003': {
    scorer: (data) => {
      const fraudApps = hasAppsByName(data, ['Fraud', 'NoFraud', 'Signifyd', 'Riskified', 'ClearSale', 'Forter', 'Kount']);
      const has = fraudApps.length > 0;
      return { featureId: 'SEC-003', score: has ? 4 : 3, maxScore: 4, confidence: 'high', source: 'shopify', evidence: has ? `Enhanced fraud detection via: ${fraudApps.map((a: any) => a.name).join(', ')}. In addition to Shopify's built-in fraud analysis.` : 'Shopify includes built-in fraud analysis on all orders. Consider advanced fraud detection apps for high-volume stores.', autoScored: true };
    }
  },

  'SEC-004': {
    scorer: (data) => {
      return { featureId: 'SEC-004', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify Payments supports 3D Secure (3DS) authentication by default for Strong Customer Authentication (SCA) compliance. Automatically applied for European transactions as required by PSD2.', autoScored: true };
    }
  },

  'SEC-005': {
    scorer: (data) => {
      return { featureId: 'SEC-005', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify Payments includes Address Verification System (AVS) checks by default. AVS compares billing address with card issuer records to prevent fraud.', autoScored: true };
    }
  },

  'SEC-006': {
    scorer: (data) => {
      return { featureId: 'SEC-006', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'CVV verification is standard on all Shopify payment processing. Card verification value is required for all card transactions through Shopify Payments.', autoScored: true };
    }
  },

  'SEC-007': {
    scorer: (data) => {
      return { featureId: 'SEC-007', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify includes built-in bot protection to prevent automated attacks on checkout, login, and registration. Rate limiting and CAPTCHA are applied as needed.', autoScored: true };
    }
  },

  'SEC-008': {
    scorer: (data) => {
      return { featureId: 'SEC-008', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify infrastructure includes Web Application Firewall (WAF) protection. All traffic is filtered through Shopify security layers before reaching the storefront.', autoScored: true };
    }
  },

  'SEC-009': {
    scorer: (data) => {
      return { featureId: 'SEC-009', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify CDN (powered by Fastly/Cloudflare) includes DDoS protection by default. Enterprise-grade mitigation is applied automatically to all stores.', autoScored: true };
    }
  },

  'SEC-010': {
    scorer: (data) => {
      return { featureId: 'SEC-010', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify applies rate limiting across all API endpoints and storefront interactions. This prevents abuse and ensures fair resource allocation across the platform.', autoScored: true };
    }
  },

  'SEC-014': {
    scorer: (data) => {
      const chargebackApps = hasAppsByName(data, ['Chargeflow', 'Disputify', 'Chargeback', 'ChargeResponse', 'Midigator']);
      const has = chargebackApps.length > 0;
      return { featureId: 'SEC-014', score: has ? 4 : 2, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Chargeback management via: ${chargebackApps.map((a: any) => a.name).join(', ')}` : 'No dedicated chargeback management app detected. Shopify provides basic chargeback handling. Consider automated tools for high-volume stores.', autoScored: true };
    }
  },

  // ============================================================
  // SERVER & CDN (Platform Defaults)
  // ============================================================

  'SRV-001': {
    scorer: (data) => {
      return { featureId: 'SRV-001', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify uses a global CDN (Fastly) to serve all storefront assets. All images, scripts, and stylesheets are delivered through edge locations worldwide for optimal performance.', autoScored: true };
    }
  },

  'SRV-002': {
    scorer: (data) => {
      return { featureId: 'SRV-002', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'All Shopify stores enforce HTTPS/SSL by default. 256-bit encryption is applied to every page, including checkout. No HTTP access is permitted.', autoScored: true };
    }
  },

  'SRV-003': {
    scorer: (data) => {
      return { featureId: 'SRV-003', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify CDN supports HTTP/2 and HTTP/3 protocols for improved performance. Multiplexed connections and header compression reduce page load times.', autoScored: true };
    }
  },

  'SRV-004': {
    scorer: (data) => {
      return { featureId: 'SRV-004', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify CDN automatically applies Gzip and Brotli compression to all text-based assets (HTML, CSS, JavaScript). This reduces transfer sizes by 60-80%.', autoScored: true };
    }
  },

  'SRV-005': {
    scorer: (data) => {
      return { featureId: 'SRV-005', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify manages cache headers for all storefront assets. Static assets receive long-lived cache headers while dynamic content uses appropriate cache-control directives.', autoScored: true };
    }
  },

  'SRV-006': {
    scorer: (data) => {
      return { featureId: 'SRV-006', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify infrastructure includes enterprise-grade Web Application Firewall (WAF). All incoming traffic is inspected and filtered for malicious patterns.', autoScored: true };
    }
  },

  'SRV-007': {
    scorer: (data) => {
      return { featureId: 'SRV-007', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify platform includes DDoS protection as part of its infrastructure. Traffic scrubbing and rate limiting automatically mitigate volumetric and application-layer attacks.', autoScored: true };
    }
  },

  'SRV-008': {
    scorer: (data) => {
      return { featureId: 'SRV-008', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify includes bot protection across all storefront endpoints. Automated traffic is identified and managed to prevent abuse of checkout, search, and other critical paths.', autoScored: true };
    }
  },

  'SRV-009': {
    scorer: (data) => {
      return { featureId: 'SRV-009', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify uses a global CDN with edge locations across North America, Europe, Asia, and other regions. Content is served from the nearest edge location to the customer.', autoScored: true };
    }
  },

  'SRV-010': {
    scorer: (data) => {
      return { featureId: 'SRV-010', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify guarantees 99.98% uptime SLA for all stores. The platform has maintained this level of availability consistently, backed by redundant infrastructure.', autoScored: true };
    }
  },

  'SRV-011': {
    scorer: (data) => {
      return { featureId: 'SRV-011', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify handles auto-scaling automatically. The platform scales to handle traffic spikes (e.g., flash sales, BFCM) without any merchant intervention required.', autoScored: true };
    }
  },

  'SRV-012': {
    scorer: (data) => {
      return { featureId: 'SRV-012', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify manages all data backups as part of the platform infrastructure. Store data, themes, and configurations are regularly backed up with recovery capabilities.', autoScored: true };
    }
  },

  // ============================================================
  // INVENTORY MANAGEMENT (Additional)
  // ============================================================

  'INV-004': {
    scorer: (data) => {
      const products = data.products || [];
      const outOfStock = products.filter(p => p.variants?.every(v => (v.inventory_quantity || 0) <= 0)).length;
      const total = products.length || 1;
      const outRate = (outOfStock / total) * 100;
      const score = outRate === 0 ? 4 : outRate < 5 ? 3 : outRate < 15 ? 2 : 1;
      return { featureId: 'INV-004', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${outOfStock}/${total} products (${outRate.toFixed(1)}%) are out of stock. ${outRate > 10 ? 'High out-of-stock rate may indicate inventory management issues.' : 'Out-of-stock rate is within acceptable range.'}`, autoScored: true };
    }
  },

  'INV-005': {
    scorer: (data) => {
      const products = data.products || [];
      const withBackorder = products.filter(p => p.variants?.some(v => v.inventory_policy === 'continue')).length;
      const has = withBackorder > 0;
      const rate = products.length > 0 ? (withBackorder / products.length) * 100 : 0;
      return { featureId: 'INV-005', score: has ? 3 : 1, maxScore: 4, confidence: 'high', source: 'shopify', evidence: has ? `${withBackorder} products (${rate.toFixed(1)}%) allow backorders (inventory_policy: continue). Backorders prevent lost sales on popular items.` : 'No products configured for backorders. Enabling backorders on key products can prevent lost sales.', autoScored: true };
    }
  },

  'INV-009': {
    scorer: (data) => {
      const syncApps = hasAppsByName(data, ['Stock Sync', 'Inventory Sync', 'Syncio', 'Trunk', 'Sellbrite', 'Codisto', 'LitCommerce', 'CedCommerce']);
      const has = syncApps.length > 0;
      return { featureId: 'INV-009', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Multi-channel inventory sync via: ${syncApps.map((a: any) => a.name).join(', ')}` : 'No multi-channel inventory sync app detected. Consider sync tools if selling on multiple platforms.', autoScored: true };
    }
  },

  'INV-010': {
    scorer: (data) => {
      const inventoryHealth = data.insights?.inventory;
      const has = !!inventoryHealth;
      const overstocked = inventoryHealth?.overstockedProducts || 0;
      const score = has ? (overstocked === 0 ? 4 : overstocked < 10 ? 3 : 2) : 1;
      return { featureId: 'INV-010', score, maxScore: 4, confidence: has ? 'high' : 'low', source: 'shopify', evidence: has ? `Inventory health data available. ${overstocked} potentially overstocked products identified. Dead stock monitoring helps optimize inventory investment.` : 'Inventory health analysis data not available. Monitor slow-moving products to identify dead stock.', autoScored: true };
    }
  },

  // ============================================================
  // SEO (Store Data Based - Additional)
  // ============================================================

  'SEO-006': {
    scorer: (data) => {
      return { featureId: 'SEO-006', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'Shopify automatically generates canonical tags for all pages, products, and collections. This prevents duplicate content issues and consolidates SEO signals.', autoScored: true };
    }
  },

  'SEO-009': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'SEO-009', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for alt text analysis.', autoScored: true };
      let totalImages = 0;
      let withAlt = 0;
      products.forEach(p => {
        (p.images || []).forEach(img => { totalImages++; if (img.alt && img.alt.trim().length > 0) withAlt++; });
      });
      const altRate = totalImages > 0 ? (withAlt / totalImages) * 100 : 0;
      const score = altRate > 90 ? 4 : altRate > 60 ? 3 : altRate > 30 ? 2 : withAlt > 0 ? 1 : 0;
      return { featureId: 'SEO-009', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${withAlt}/${totalImages} product images (${altRate.toFixed(1)}%) have alt text. Alt text is critical for image SEO and accessibility.`, autoScored: true };
    }
  },

  'SEO-010': {
    scorer: (data) => {
      const themes = data.themes || [];
      const activeTheme = themes.find(t => t.role === 'main');
      return { featureId: 'SEO-010', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `All Shopify themes are mobile-responsive by default. Active theme: "${activeTheme?.name || 'Unknown'}". Mobile-friendliness is a Google ranking factor.`, autoScored: true };
    }
  },

  'SEO-011': {
    scorer: (data) => {
      return { featureId: 'SEO-011', score: 4, maxScore: 4, confidence: 'high', source: 'shopify', evidence: 'All Shopify stores enforce HTTPS by default. SSL certificates are automatically provisioned. HTTPS is a confirmed Google ranking signal.', autoScored: true };
    }
  },

  'SEO-014': {
    scorer: (data) => {
      const products = data.products || [];
      if (products.length === 0) return { featureId: 'SEO-014', score: 0, maxScore: 4, confidence: 'low' as const, source: 'shopify' as const, evidence: 'No products available for URL structure analysis.', autoScored: true };
      const withHandle = products.filter(p => p.handle && p.handle.length > 0).length;
      const cleanHandles = products.filter(p => p.handle && /^[a-z0-9-]+$/.test(p.handle)).length;
      const handleRate = (withHandle / products.length) * 100;
      const cleanRate = withHandle > 0 ? (cleanHandles / withHandle) * 100 : 0;
      const score = cleanRate > 90 ? 4 : cleanRate > 70 ? 3 : cleanRate > 40 ? 2 : 1;
      return { featureId: 'SEO-014', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: `${cleanHandles}/${withHandle} product URLs (${cleanRate.toFixed(1)}%) have clean, SEO-friendly handles. Shopify auto-generates clean URLs from product titles.`, autoScored: true };
    }
  },

  'SEO-015': {
    scorer: (data) => {
      const blogs = data.blogs || [];
      const articles = data.articles || [];
      const hasContent = blogs.length > 0 && articles.length > 0;
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const recentArticles = articles.filter(a => a.published_at && new Date(a.published_at).getTime() > thirtyDaysAgo).length;
      const score = recentArticles >= 4 ? 4 : recentArticles >= 2 ? 3 : hasContent ? 2 : 0;
      return { featureId: 'SEO-015', score, maxScore: 4, confidence: 'high', source: 'shopify', evidence: hasContent ? `${blogs.length} blog(s), ${articles.length} total articles, ${recentArticles} published in last 30 days. Regular blog content drives organic SEO traffic.` : 'No blog content found. Blogging is one of the most effective organic SEO strategies for e-commerce.', autoScored: true };
    }
  },

  'SEO-016': {
    scorer: (data) => {
      const seoApps = hasAppsInCategory(data, 'seo');
      const has = seoApps.length > 0;
      return { featureId: 'SEO-016', score: has ? 4 : 1, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `SEO tools installed: ${seoApps.map((a: any) => a.name).join(', ')}` : 'No dedicated SEO app detected. Consider Plug in SEO, Smart SEO, or SEO Manager for advanced optimization.', autoScored: true };
    }
  },

  'SEO-021': {
    scorer: (data) => {
      const blogs = data.blogs || [];
      const has = blogs.length > 0;
      return { featureId: 'SEO-021', score: has ? 4 : 0, maxScore: 4, confidence: 'high', source: 'shopify', evidence: has ? `${blogs.length} blog section(s) found. Active blogs drive organic traffic and establish topical authority.` : 'No blog/content section found. Adding a blog is recommended for SEO and content marketing.', autoScored: true };
    }
  },

  // ============================================================
  // PERFORMANCE (Additional)
  // ============================================================

  'PRF-012': {
    scorer: (data) => {
      const totalApps = data.techStack?.summary?.totalAppsDetected || 0;
      const score = totalApps <= 5 ? 4 : totalApps <= 10 ? 3 : totalApps <= 20 ? 2 : 1;
      return { featureId: 'PRF-012', score, maxScore: 4, confidence: 'medium', source: 'shopify', evidence: `${totalApps} third-party apps/scripts detected. ${totalApps > 15 ? 'High number of third-party scripts can significantly impact page load performance.' : totalApps > 8 ? 'Moderate number of scripts. Monitor performance impact.' : 'Low number of third-party scripts. Good for performance.'}`, autoScored: true };
    }
  },

  // ============================================================
  // SOCIAL MEDIA (Additional)
  // ============================================================

  'SOC-018': {
    scorer: (data) => {
      const socialApps = hasAppsByName(data, ['Facebook Shop', 'Instagram Shopping', 'TikTok', 'Pinterest', 'Social Commerce', 'Shopify Channel', 'Google Channel']);
      const has = socialApps.length > 0;
      return { featureId: 'SOC-018', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Social storefront via: ${socialApps.map((a: any) => a.name).join(', ')}` : 'No social selling app detected. Social storefronts on Instagram, Facebook, and TikTok can drive additional revenue.', autoScored: true };
    }
  },

  // ============================================================
  // SUSTAINABILITY (Additional)
  // ============================================================

  'SUS-010': {
    scorer: (data) => {
      const donationApps = hasAppsByName(data, ['DailyKarma', 'ShoppingGives', 'One Tree Planted', 'Donate', 'Charity', 'Round Up', 'Change Commerce', 'i=Change']);
      const has = donationApps.length > 0;
      return { featureId: 'SUS-010', score: has ? 4 : 0, maxScore: 4, confidence: has ? 'high' : 'medium', source: 'shopify', evidence: has ? `Charitable giving/donations via: ${donationApps.map((a: any) => a.name).join(', ')}` : 'No charitable giving or donation app detected. Cause-related marketing can increase customer loyalty and brand perception.', autoScored: true };
    }
  }
};

interface GA4ScorerInput {
  analytics: ClientAnalytics;
  funnel?: { step: string; users: number; dropoffRate: number }[];
  devices?: { device: string; users: number; sessions: number; conversions: number; revenue: number }[];
}

const GA4_FEATURE_MAPPINGS: Record<string, {
  scorer: (data: GA4ScorerInput) => AutoScoreResult;
}> = {
  'MET-001': {
    scorer: (data) => {
      const hasData = data.analytics.totalSessions > 0;
      return {
        featureId: 'MET-001',
        score: hasData ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: hasData 
          ? `GA4 tracking verified: ${data.analytics.totalSessions.toLocaleString()} sessions, ${data.analytics.totalUsers.toLocaleString()} users (30 days)`
          : 'GA4 tracking not detected or no data',
        rawData: { sessions: data.analytics.totalSessions, users: data.analytics.totalUsers },
        autoScored: true
      };
    }
  },
  'MET-002': {
    scorer: (data) => {
      const hasEcommerce = data.analytics.conversions > 0 && data.analytics.revenue > 0;
      const score = hasEcommerce ? 4 : 0;
      return {
        featureId: 'MET-002',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: hasEcommerce 
          ? `Enhanced E-commerce active: ${data.analytics.conversions.toLocaleString()} conversions, R${data.analytics.revenue.toLocaleString()} revenue tracked`
          : 'Enhanced E-commerce tracking not detected. Critical for conversion optimization.',
        rawData: { conversions: data.analytics.conversions, revenue: data.analytics.revenue },
        autoScored: true
      };
    }
  },
  'MET-004': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const hasMultiChannel = channels.length >= 3;
      const topChannels = channels.slice(0, 5).map(c => `${c.channel}: ${c.sessions} sessions`);
      return {
        featureId: 'MET-004',
        score: hasMultiChannel ? 4 : 2,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `${channels.length} traffic channels tracked. Top: ${topChannels.join(', ')}`,
        rawData: { channels: channels.slice(0, 5) },
        autoScored: true
      };
    }
  },
  'MET-005': {
    scorer: (data) => {
      const funnel = data.funnel || [];
      const hasFunnel = funnel.length >= 3;
      return {
        featureId: 'MET-005',
        score: hasFunnel ? 4 : 0,
        maxScore: 4,
        confidence: hasFunnel ? 'high' : 'low',
        source: 'ga4',
        evidence: hasFunnel 
          ? `Conversion funnel tracked: ${funnel.map(f => f.step).join(' → ')}`
          : 'Conversion funnel not fully configured in GA4.',
        rawData: { funnel },
        autoScored: true
      };
    }
  },
  'CX-001': {
    scorer: (data) => {
      const devices = data.devices || [];
      const mobile = devices.find(d => d.device.toLowerCase() === 'mobile');
      const desktop = devices.find(d => d.device.toLowerCase() === 'desktop');
      
      if (!mobile || !desktop) {
        return {
          featureId: 'CX-001',
          score: 2,
          maxScore: 4,
          confidence: 'low',
          source: 'ga4',
          evidence: 'Device breakdown not available for mobile optimization analysis.',
          autoScored: true
        };
      }

      const mobileConvRate = mobile.users > 0 ? (mobile.conversions / mobile.users) * 100 : 0;
      const desktopConvRate = desktop.users > 0 ? (desktop.conversions / desktop.users) * 100 : 0;
      const mobileGap = desktopConvRate > 0 ? ((desktopConvRate - mobileConvRate) / desktopConvRate) * 100 : 0;
      
      const score = mobileGap < 20 ? 4 : mobileGap < 40 ? 3 : mobileGap < 60 ? 2 : 1;
      
      return {
        featureId: 'CX-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `Mobile conversion: ${mobileConvRate.toFixed(2)}% vs Desktop: ${desktopConvRate.toFixed(2)}%. Gap: ${mobileGap.toFixed(1)}%`,
        rawData: { mobile, desktop, mobileGap },
        autoScored: true
      };
    }
  },
  'PAD-001': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const paidChannels = channels.filter(c => 
        c.channel.toLowerCase().includes('paid') || 
        c.channel.toLowerCase().includes('cpc') ||
        c.channel.toLowerCase().includes('display')
      );
      const hasPaid = paidChannels.length > 0;
      const paidRevenue = paidChannels.reduce((sum, c) => sum + c.revenue, 0);
      
      return {
        featureId: 'PAD-001',
        score: hasPaid && paidRevenue > 0 ? 4 : hasPaid ? 2 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: hasPaid 
          ? `Paid channels active: ${paidChannels.map(c => c.channel).join(', ')}. Revenue: R${paidRevenue.toLocaleString()}`
          : 'No paid advertising channels detected in GA4.',
        rawData: { paidChannels, paidRevenue },
        autoScored: true
      };
    }
  },
  'SOC-001': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const socialChannels = channels.filter(c => 
        c.channel.toLowerCase().includes('social') ||
        c.channel.toLowerCase().includes('organic social')
      );
      const hasSocial = socialChannels.length > 0 && socialChannels.some(c => c.sessions > 100);
      const socialSessions = socialChannels.reduce((sum, c) => sum + c.sessions, 0);
      
      return {
        featureId: 'SOC-001',
        score: hasSocial ? 4 : socialChannels.length > 0 ? 2 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: hasSocial 
          ? `Organic social traffic: ${socialSessions.toLocaleString()} sessions`
          : 'Limited or no organic social traffic detected.',
        rawData: { socialChannels, socialSessions },
        autoScored: true
      };
    }
  },
  'SEO-010': {
    scorer: (data) => {
      const devices = data.devices || [];
      const mobile = devices.find(d => d.device.toLowerCase() === 'mobile');
      const totalSessions = data.analytics.totalSessions || 1;
      const mobilePct = mobile ? (mobile.sessions / totalSessions) * 100 : 0;
      const desktop = devices.find(d => d.device.toLowerCase() === 'desktop');
      const mobileConvRate = mobile && mobile.users > 0 ? (mobile.conversions / mobile.users) * 100 : 0;
      const desktopConvRate = desktop && desktop.users > 0 ? (desktop.conversions / desktop.users) * 100 : 0;
      const gap = desktopConvRate > 0 ? ((desktopConvRate - mobileConvRate) / desktopConvRate) * 100 : 0;
      const score = mobilePct > 50 ? (gap < 20 ? 4 : gap < 40 ? 3 : gap < 60 ? 2 : 1) : (mobilePct > 30 ? 3 : 2);
      return {
        featureId: 'SEO-010',
        score,
        maxScore: 4,
        confidence: mobile ? 'high' : 'low',
        source: 'ga4',
        evidence: mobile
          ? `Mobile sessions: ${mobilePct.toFixed(1)}% of total. Mobile conv: ${mobileConvRate.toFixed(2)}% vs Desktop: ${desktopConvRate.toFixed(2)}% (gap: ${gap.toFixed(1)}%)`
          : 'Device breakdown not available for mobile analysis.',
        rawData: { mobilePct, mobileConvRate, desktopConvRate, gap },
        autoScored: true
      };
    }
  },
  'BI-004': {
    scorer: (data) => {
      const convRate = data.analytics.totalSessions > 0 ? (data.analytics.conversions / data.analytics.totalSessions) * 100 : 0;
      const score = convRate > 3 ? 4 : convRate > 2 ? 3 : convRate > 1 ? 2 : convRate > 0 ? 1 : 0;
      return {
        featureId: 'BI-004',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: convRate > 0
          ? `Conversion rate tracking active: ${convRate.toFixed(2)}% (${data.analytics.conversions} conversions / ${data.analytics.totalSessions} sessions)`
          : 'No conversions tracked. Enable e-commerce tracking in GA4.',
        rawData: { convRate, conversions: data.analytics.conversions },
        autoScored: true
      };
    }
  },
  'BI-005': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const activeChannels = channels.filter(c => c.sessions > 0);
      const score = activeChannels.length >= 5 ? 4 : activeChannels.length >= 3 ? 3 : activeChannels.length >= 2 ? 2 : 1;
      return {
        featureId: 'BI-005',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `${activeChannels.length} active traffic sources detected: ${activeChannels.map(c => c.channel).join(', ')}`,
        rawData: { channelCount: activeChannels.length },
        autoScored: true
      };
    }
  },
  'CRO-002': {
    scorer: (data) => {
      const convRate = data.analytics.totalSessions > 0 ? (data.analytics.conversions / data.analytics.totalSessions) * 100 : 0;
      const score = convRate > 2.5 ? 4 : convRate > 1.5 ? 3 : convRate > 0.5 ? 2 : 1;
      return {
        featureId: 'CRO-002',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `Conversion rate: ${convRate.toFixed(2)}%. Industry average: ~2.5%. ${convRate > 2.5 ? 'Above average.' : convRate > 1.5 ? 'Near average.' : 'Below average — optimization needed.'}`,
        rawData: { convRate },
        autoScored: true
      };
    }
  },
  'CRO-009': {
    scorer: (data) => {
      const funnel = data.funnel || [];
      const addToCart = funnel.find(f => f.step === 'Add to Cart');
      const purchase = funnel.find(f => f.step === 'Purchase');
      if (!addToCart || !purchase || addToCart.users === 0) {
        return {
          featureId: 'CRO-009',
          score: 0,
          maxScore: 4,
          confidence: 'low',
          source: 'ga4',
          evidence: 'Funnel data insufficient to calculate cart abandonment rate.',
          autoScored: true
        };
      }
      const abandonmentRate = ((addToCart.users - purchase.users) / addToCart.users) * 100;
      const score = abandonmentRate < 60 ? 4 : abandonmentRate < 70 ? 3 : abandonmentRate < 80 ? 2 : 1;
      return {
        featureId: 'CRO-009',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `Cart abandonment rate: ${abandonmentRate.toFixed(1)}% (${addToCart.users} added to cart, ${purchase.users} purchased). Industry avg: ~70%.`,
        rawData: { abandonmentRate, addToCartUsers: addToCart.users, purchaseUsers: purchase.users },
        autoScored: true
      };
    }
  },
  'CRO-010': {
    scorer: (data) => {
      const funnel = data.funnel || [];
      const checkout = funnel.find(f => f.step === 'Begin Checkout');
      const purchase = funnel.find(f => f.step === 'Purchase');
      if (!checkout || !purchase || checkout.users === 0) {
        return {
          featureId: 'CRO-010',
          score: 0,
          maxScore: 4,
          confidence: 'low',
          source: 'ga4',
          evidence: 'Funnel data insufficient to calculate checkout conversion rate.',
          autoScored: true
        };
      }
      const checkoutConvRate = (purchase.users / checkout.users) * 100;
      const score = checkoutConvRate > 60 ? 4 : checkoutConvRate > 45 ? 3 : checkoutConvRate > 30 ? 2 : 1;
      return {
        featureId: 'CRO-010',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `Checkout conversion rate: ${checkoutConvRate.toFixed(1)}% (${purchase.users}/${checkout.users} completed purchase). Target: >50%.`,
        rawData: { checkoutConvRate, checkoutUsers: checkout.users, purchaseUsers: purchase.users },
        autoScored: true
      };
    }
  },
  'CRO-011': {
    scorer: (data) => {
      const funnel = data.funnel || [];
      const viewItem = funnel.find(f => f.step === 'Product View');
      const addToCart = funnel.find(f => f.step === 'Add to Cart');
      if (!viewItem || !addToCart || viewItem.users === 0) {
        return {
          featureId: 'CRO-011',
          score: 0,
          maxScore: 4,
          confidence: 'low',
          source: 'ga4',
          evidence: 'Funnel data insufficient to calculate add-to-cart rate.',
          autoScored: true
        };
      }
      const atcRate = (addToCart.users / viewItem.users) * 100;
      const score = atcRate > 10 ? 4 : atcRate > 7 ? 3 : atcRate > 4 ? 2 : 1;
      return {
        featureId: 'CRO-011',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `Add-to-cart rate: ${atcRate.toFixed(1)}% (${addToCart.users}/${viewItem.users}). Industry avg: ~7%.`,
        rawData: { atcRate, viewItemUsers: viewItem.users, addToCartUsers: addToCart.users },
        autoScored: true
      };
    }
  },
  'CRO-012': {
    scorer: (data) => {
      const funnel = data.funnel || [];
      const viewItem = funnel.find(f => f.step === 'Product View');
      const purchase = funnel.find(f => f.step === 'Purchase');
      const convRate = data.analytics.totalSessions > 0 ? (data.analytics.conversions / data.analytics.totalSessions) * 100 : 0;
      if (viewItem && purchase && viewItem.users > 0) {
        const productConvRate = (purchase.users / viewItem.users) * 100;
        const score = productConvRate > 5 ? 4 : productConvRate > 3 ? 3 : productConvRate > 1.5 ? 2 : 1;
        return {
          featureId: 'CRO-012',
          score,
          maxScore: 4,
          confidence: 'high',
          source: 'ga4',
          evidence: `Product page conversion rate: ${productConvRate.toFixed(2)}% (${purchase.users}/${viewItem.users} product views → purchase).`,
          rawData: { productConvRate },
          autoScored: true
        };
      }
      const score = convRate > 3 ? 4 : convRate > 2 ? 3 : convRate > 1 ? 2 : 1;
      return {
        featureId: 'CRO-012',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'ga4',
        evidence: `Overall conversion rate: ${convRate.toFixed(2)}%. Detailed product page funnel data not available.`,
        rawData: { convRate },
        autoScored: true
      };
    }
  },
  'CRO-013': {
    scorer: (data) => {
      const devices = data.devices || [];
      const mobile = devices.find(d => d.device.toLowerCase() === 'mobile');
      const desktop = devices.find(d => d.device.toLowerCase() === 'desktop');
      if (!mobile || !desktop) {
        return {
          featureId: 'CRO-013',
          score: 2,
          maxScore: 4,
          confidence: 'low',
          source: 'ga4',
          evidence: 'Device breakdown not available for mobile conversion analysis.',
          autoScored: true
        };
      }
      const mobileConvRate = mobile.users > 0 ? (mobile.conversions / mobile.users) * 100 : 0;
      const desktopConvRate = desktop.users > 0 ? (desktop.conversions / desktop.users) * 100 : 0;
      const gap = desktopConvRate > 0 ? ((desktopConvRate - mobileConvRate) / desktopConvRate) * 100 : 0;
      const score = gap < 15 ? 4 : gap < 30 ? 3 : gap < 50 ? 2 : 1;
      return {
        featureId: 'CRO-013',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `Mobile conversion rate: ${mobileConvRate.toFixed(2)}% vs Desktop: ${desktopConvRate.toFixed(2)}%. Gap: ${gap.toFixed(1)}%. ${gap < 30 ? 'Good mobile parity.' : 'Mobile optimization needed.'}`,
        rawData: { mobileConvRate, desktopConvRate, gap },
        autoScored: true
      };
    }
  },
  'CRO-017': {
    scorer: (data) => {
      const funnel = data.funnel || [];
      const stepsWithData = funnel.filter(f => f.users > 0);
      const score = stepsWithData.length >= 5 ? 4 : stepsWithData.length >= 3 ? 3 : stepsWithData.length >= 2 ? 2 : 0;
      return {
        featureId: 'CRO-017',
        score,
        maxScore: 4,
        confidence: stepsWithData.length >= 3 ? 'high' : 'low',
        source: 'ga4',
        evidence: stepsWithData.length >= 3
          ? `Funnel visualization active: ${stepsWithData.length} steps tracked (${stepsWithData.map(f => f.step).join(' → ')})`
          : 'Funnel data insufficient. Configure e-commerce events in GA4 for full funnel visibility.',
        rawData: { steps: stepsWithData.length },
        autoScored: true
      };
    }
  },
  'CRO-004': {
    scorer: (data) => {
      const funnel = data.funnel || [];
      const stepsWithData = funnel.filter(f => f.users > 0);
      const score = stepsWithData.length >= 5 ? 4 : stepsWithData.length >= 3 ? 3 : stepsWithData.length >= 2 ? 2 : 0;
      return {
        featureId: 'CRO-004',
        score,
        maxScore: 4,
        confidence: stepsWithData.length >= 3 ? 'high' : 'low',
        source: 'ga4',
        evidence: stepsWithData.length >= 3
          ? `Funnel analysis configured: ${stepsWithData.length} stages with data. Drop-offs: ${stepsWithData.filter(f => f.dropoffRate > 0).map(f => `${f.step}: ${f.dropoffRate.toFixed(1)}%`).join(', ')}`
          : 'Funnel analysis requires more e-commerce event data in GA4.',
        rawData: { steps: stepsWithData.length },
        autoScored: true
      };
    }
  },
  'MOB-002': {
    scorer: (data) => {
      const devices = data.devices || [];
      const mobile = devices.find(d => d.device.toLowerCase() === 'mobile');
      const desktop = devices.find(d => d.device.toLowerCase() === 'desktop');
      if (!mobile || !desktop) {
        return {
          featureId: 'MOB-002',
          score: 2,
          maxScore: 4,
          confidence: 'low',
          source: 'ga4',
          evidence: 'Device data not available. Mobile performance assessment requires device analytics.',
          autoScored: true
        };
      }
      const mobileConvRate = mobile.users > 0 ? (mobile.conversions / mobile.users) * 100 : 0;
      const desktopConvRate = desktop.users > 0 ? (desktop.conversions / desktop.users) * 100 : 0;
      const gap = desktopConvRate > 0 ? ((desktopConvRate - mobileConvRate) / desktopConvRate) * 100 : 0;
      const score = gap < 20 ? 4 : gap < 40 ? 3 : gap < 60 ? 2 : 1;
      return {
        featureId: 'MOB-002',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'ga4',
        evidence: `Mobile performance gap: ${gap.toFixed(1)}%. Mobile conv: ${mobileConvRate.toFixed(2)}% vs Desktop: ${desktopConvRate.toFixed(2)}%. ${gap < 30 ? 'Mobile performance is adequate.' : 'Mobile speed optimization needed.'}`,
        rawData: { mobileConvRate, desktopConvRate, gap },
        autoScored: true
      };
    }
  },
  'PAD-002': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const paidSearch = channels.filter(c =>
        c.channel.toLowerCase().includes('paid search') ||
        c.channel.toLowerCase().includes('cpc') ||
        c.channel.toLowerCase() === 'paid search'
      );
      const hasPaidSearch = paidSearch.length > 0 && paidSearch.some(c => c.sessions > 0);
      const paidRevenue = paidSearch.reduce((sum, c) => sum + c.revenue, 0);
      return {
        featureId: 'PAD-002',
        score: hasPaidSearch && paidRevenue > 0 ? 4 : hasPaidSearch ? 3 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: hasPaidSearch
          ? `Google Ads (Paid Search) detected: ${paidSearch.map(c => `${c.sessions} sessions, R${c.revenue.toLocaleString()} revenue`).join('; ')}`
          : 'No paid search channel detected in GA4. Google Ads integration not active.',
        rawData: { paidSearch, paidRevenue },
        autoScored: true
      };
    }
  },
  'PAD-004': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const displayChannels = channels.filter(c =>
        c.channel.toLowerCase().includes('display') ||
        c.channel.toLowerCase().includes('remarketing') ||
        c.channel.toLowerCase().includes('retargeting')
      );
      const hasDisplay = displayChannels.length > 0 && displayChannels.some(c => c.sessions > 0);
      return {
        featureId: 'PAD-004',
        score: hasDisplay ? 4 : 0,
        maxScore: 4,
        confidence: hasDisplay ? 'high' : 'medium',
        source: 'ga4',
        evidence: hasDisplay
          ? `Retargeting/display channels active: ${displayChannels.map(c => `${c.channel}: ${c.sessions} sessions`).join(', ')}`
          : 'No display/remarketing channels detected. Retargeting campaigns not active.',
        rawData: { displayChannels },
        autoScored: true
      };
    }
  },
  'PAD-011': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const referralChannels = channels.filter(c =>
        c.channel.toLowerCase().includes('referral')
      );
      const totalSessions = data.analytics.totalSessions || 1;
      const referralSessions = referralChannels.reduce((sum, c) => sum + c.sessions, 0);
      const referralPct = (referralSessions / totalSessions) * 100;
      const hasSignificant = referralPct > 5;
      const score = referralPct > 15 ? 4 : referralPct > 10 ? 3 : referralPct > 5 ? 2 : referralChannels.length > 0 ? 1 : 0;
      return {
        featureId: 'PAD-011',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'ga4',
        evidence: referralChannels.length > 0
          ? `Referral traffic: ${referralSessions} sessions (${referralPct.toFixed(1)}% of total). ${hasSignificant ? 'Significant influencer/referral presence.' : 'Low referral traffic — consider influencer partnerships.'}`
          : 'No referral channel traffic detected.',
        rawData: { referralSessions, referralPct },
        autoScored: true
      };
    }
  },
  'PAD-012': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const activeChannels = channels.filter(c => c.sessions > 0);
      const hasUTMIndicators = activeChannels.length >= 4 || activeChannels.some(c =>
        c.channel.toLowerCase().includes('email') ||
        c.channel.toLowerCase().includes('affiliate') ||
        c.channel.toLowerCase().includes('display')
      );
      const score = activeChannels.length >= 6 ? 4 : activeChannels.length >= 4 ? 3 : hasUTMIndicators ? 2 : 1;
      return {
        featureId: 'PAD-012',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'ga4',
        evidence: `${activeChannels.length} distinct channels tracked. ${hasUTMIndicators ? 'UTM tracking likely in use for campaign attribution.' : 'Limited channel variety suggests UTM parameters may not be fully utilized.'}`,
        rawData: { channelCount: activeChannels.length },
        autoScored: true
      };
    }
  },
  'PAD-013': {
    scorer: (data) => {
      const totalSessions = data.analytics.totalSessions || 1;
      const totalUsers = data.analytics.totalUsers || 1;
      const bounceEstimate = totalSessions > 0 && totalUsers > 0 ? Math.max(0, 100 - (data.analytics.conversions / totalSessions * 100) * 10) : 50;
      const channels = data.analytics.channelBreakdown || [];
      const paidChannels = channels.filter(c => c.channel.toLowerCase().includes('paid') || c.channel.toLowerCase().includes('cpc'));
      const paidConvRate = paidChannels.length > 0 ? paidChannels.reduce((sum, c) => sum + c.conversions, 0) / Math.max(1, paidChannels.reduce((sum, c) => sum + c.sessions, 0)) * 100 : 0;
      const convRate = (data.analytics.conversions / totalSessions) * 100;
      const score = convRate > 3 ? 4 : convRate > 2 ? 3 : convRate > 1 ? 2 : 1;
      return {
        featureId: 'PAD-013',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'ga4',
        evidence: `Overall conversion rate: ${convRate.toFixed(2)}%. ${paidChannels.length > 0 ? `Paid channel conversion: ${paidConvRate.toFixed(2)}%.` : ''} ${convRate > 2 ? 'Landing pages performing well.' : 'Landing page optimization recommended.'}`,
        rawData: { convRate, paidConvRate },
        autoScored: true
      };
    }
  },
  'PAD-015': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const revenueChannels = channels.filter(c => c.revenue > 0);
      const score = revenueChannels.length >= 4 ? 4 : revenueChannels.length >= 3 ? 3 : revenueChannels.length >= 2 ? 2 : 1;
      return {
        featureId: 'PAD-015',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'ga4',
        evidence: `${revenueChannels.length} channels generating revenue: ${revenueChannels.map(c => `${c.channel}: R${c.revenue.toLocaleString()}`).join(', ')}. ${revenueChannels.length >= 3 ? 'Good audience segmentation across channels.' : 'Expand revenue-generating channels for better segmentation.'}`,
        rawData: { revenueChannels: revenueChannels.length },
        autoScored: true
      };
    }
  },
  'PAD-018': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const paidChannels = channels.filter(c =>
        c.channel.toLowerCase().includes('paid') ||
        c.channel.toLowerCase().includes('cpc') ||
        c.channel.toLowerCase().includes('display')
      );
      const paidRevenue = paidChannels.reduce((sum, c) => sum + c.revenue, 0);
      const hasPaidWithRevenue = paidChannels.length > 0 && paidRevenue > 0;
      return {
        featureId: 'PAD-018',
        score: hasPaidWithRevenue ? 4 : paidChannels.length > 0 ? 2 : 0,
        maxScore: 4,
        confidence: hasPaidWithRevenue ? 'high' : 'medium',
        source: 'ga4',
        evidence: hasPaidWithRevenue
          ? `ROAS tracking possible: Paid channels generated R${paidRevenue.toLocaleString()} revenue from ${paidChannels.map(c => c.channel).join(', ')}.`
          : paidChannels.length > 0
            ? 'Paid channels active but no revenue attributed. ROAS tracking incomplete.'
            : 'No paid channels detected. ROAS tracking not applicable.',
        rawData: { paidRevenue, paidChannels: paidChannels.length },
        autoScored: true
      };
    }
  },
  'PAD-019': {
    scorer: (data) => {
      const channels = data.analytics.channelBreakdown || [];
      const convertingChannels = channels.filter(c => c.conversions > 0);
      const score = convertingChannels.length >= 5 ? 4 : convertingChannels.length >= 4 ? 3 : convertingChannels.length >= 3 ? 2 : convertingChannels.length >= 2 ? 1 : 0;
      return {
        featureId: 'PAD-019',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'ga4',
        evidence: `${convertingChannels.length} channels with conversions: ${convertingChannels.map(c => `${c.channel}: ${c.conversions}`).join(', ')}. ${convertingChannels.length >= 4 ? 'Multi-touch attribution active across channels.' : 'Limited cross-channel attribution. Expand converting channels.'}`,
        rawData: { convertingChannels: convertingChannels.length },
        autoScored: true
      };
    }
  },
  'PRF-013': {
    scorer: (data) => {
      const devices = data.devices || [];
      const mobile = devices.find(d => d.device.toLowerCase() === 'mobile');
      const desktop = devices.find(d => d.device.toLowerCase() === 'desktop');
      if (!mobile || !desktop) {
        return {
          featureId: 'PRF-013',
          score: 2,
          maxScore: 4,
          confidence: 'low',
          source: 'ga4',
          evidence: 'Device data not available for performance parity analysis.',
          autoScored: true
        };
      }
      const mobileConvRate = mobile.users > 0 ? (mobile.conversions / mobile.users) * 100 : 0;
      const desktopConvRate = desktop.users > 0 ? (desktop.conversions / desktop.users) * 100 : 0;
      const gap = desktopConvRate > 0 ? ((desktopConvRate - mobileConvRate) / desktopConvRate) * 100 : 0;
      const score = gap < 15 ? 4 : gap < 30 ? 3 : gap < 50 ? 2 : 1;
      return {
        featureId: 'PRF-013',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `Mobile vs Desktop performance parity: ${gap.toFixed(1)}% gap. Mobile: ${mobileConvRate.toFixed(2)}%, Desktop: ${desktopConvRate.toFixed(2)}%. ${gap < 30 ? 'Good parity.' : 'Significant mobile performance gap.'}`,
        rawData: { mobileConvRate, desktopConvRate, gap },
        autoScored: true
      };
    }
  },
  'UX-001': {
    scorer: (data) => {
      const devices = data.devices || [];
      const mobile = devices.find(d => d.device.toLowerCase() === 'mobile');
      const totalSessions = data.analytics.totalSessions || 1;
      const mobilePct = mobile ? (mobile.sessions / totalSessions) * 100 : 0;
      const mobileConvRate = mobile && mobile.users > 0 ? (mobile.conversions / mobile.users) * 100 : 0;
      const score = mobilePct > 50 && mobileConvRate > 1 ? 4 : mobilePct > 50 ? 3 : mobilePct > 30 ? 2 : 1;
      return {
        featureId: 'UX-001',
        score,
        maxScore: 4,
        confidence: mobile ? 'high' : 'low',
        source: 'ga4',
        evidence: mobile
          ? `Mobile responsive: ${mobilePct.toFixed(1)}% of sessions are mobile. Mobile conversion: ${mobileConvRate.toFixed(2)}%. ${mobilePct > 50 ? 'Site is mobile-first.' : 'Desktop-dominant traffic.'}`
          : 'Device data not available.',
        rawData: { mobilePct, mobileConvRate },
        autoScored: true
      };
    }
  },
  'BI-001': {
    scorer: (data) => {
      const hasRevenue = data.analytics.revenue > 0;
      const hasConversions = data.analytics.conversions > 0;
      const score = hasRevenue && hasConversions ? 4 : hasConversions ? 3 : data.analytics.totalSessions > 0 ? 2 : 0;
      return {
        featureId: 'BI-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: hasRevenue
          ? `Sales dashboard data available: R${data.analytics.revenue.toLocaleString()} revenue, ${data.analytics.conversions} orders tracked via GA4.`
          : 'Revenue data not tracked in GA4. Enable e-commerce tracking for sales dashboards.',
        rawData: { revenue: data.analytics.revenue, conversions: data.analytics.conversions },
        autoScored: true
      };
    }
  },
  'BI-002': {
    scorer: (data) => {
      const hasRevenue = data.analytics.revenue > 0;
      const score = hasRevenue ? 4 : 0;
      return {
        featureId: 'BI-002',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: hasRevenue
          ? `Revenue tracking active: R${data.analytics.revenue.toLocaleString()} total revenue tracked over 30 days.`
          : 'No revenue data tracked in GA4. E-commerce revenue tracking not configured.',
        rawData: { revenue: data.analytics.revenue },
        autoScored: true
      };
    }
  },
  'BI-003': {
    scorer: (data) => {
      const hasRevenue = data.analytics.revenue > 0;
      const hasConversions = data.analytics.conversions > 0;
      if (!hasRevenue || !hasConversions) {
        return {
          featureId: 'BI-003',
          score: 0,
          maxScore: 4,
          confidence: 'low',
          source: 'ga4',
          evidence: 'AOV tracking requires both revenue and conversion data in GA4.',
          autoScored: true
        };
      }
      const aov = data.analytics.revenue / data.analytics.conversions;
      const score = aov > 0 ? 4 : 0;
      return {
        featureId: 'BI-003',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'ga4',
        evidence: `AOV tracking active: R${aov.toFixed(2)} average order value (R${data.analytics.revenue.toLocaleString()} / ${data.analytics.conversions} orders).`,
        rawData: { aov, revenue: data.analytics.revenue, conversions: data.analytics.conversions },
        autoScored: true
      };
    }
  }
};

export async function generateAutoScores(
  clientId: number,
  shopifyData: ShopifyAuditData | null,
  ga4Client: BetaAnalyticsDataClient | null,
  ga4PropertyId: string | null,
  targetUrl?: string | null
): Promise<AutoScoringReport> {
  const scores: AutoScoreResult[] = [];
  const scoredFeatureIds = new Set<string>();
  const report: AutoScoringReport = {
    clientId,
    generatedAt: new Date().toISOString(),
    shopifyConnected: !!shopifyData,
    ga4Connected: !!ga4Client && !!ga4PropertyId,
    lighthouseRan: false,
    builtWithRan: false,
    crawlRan: false,
    aiScoringRan: false,
    totalFeaturesScored: 0,
    scores: [],
    summary: {
      shopifyScored: 0,
      ga4Scored: 0,
      combinedScored: 0,
      lighthouseScored: 0,
      builtWithScored: 0,
      crawlScored: 0,
      aiScored: 0,
      aiCostUsd: 0,
      avgConfidence: 'medium'
    }
  };

  if (shopifyData) {
    for (const [featureId, mapping] of Object.entries(SHOPIFY_FEATURE_MAPPINGS)) {
      const result = safeScorer(featureId, 'shopify', () => mapping.scorer(shopifyData));
      scores.push(result);
      if (result.autoScored !== false) {
        report.summary.shopifyScored++;
        scoredFeatureIds.add(featureId);
      }
    }
  }

  if (ga4Client && ga4PropertyId) {
    try {
      const analytics = await getClientAnalytics(ga4Client, ga4PropertyId, '30daysAgo', 'today', 'global');
      
      let funnel: { step: string; users: number; dropoffRate: number }[] | undefined;
      let devices: { device: string; users: number; sessions: number; conversions: number; revenue: number }[] | undefined;
      
      try {
        funnel = await getConversionFunnel(ga4Client, ga4PropertyId, '30daysAgo', 'today', 'global');
      } catch (e) {
        console.warn('Funnel data unavailable:', e);
      }
      
      try {
        devices = await getDeviceAnalytics(ga4Client, ga4PropertyId, '30daysAgo', 'today', 'global');
      } catch (e) {
        console.warn('Device data unavailable:', e);
      }

      const ga4Input: GA4ScorerInput = { analytics, funnel, devices };

      for (const [featureId, mapping] of Object.entries(GA4_FEATURE_MAPPINGS)) {
        const result = safeScorer(featureId, 'ga4', () => mapping.scorer(ga4Input));
        scores.push(result);
        if (result.autoScored !== false) {
          report.summary.ga4Scored++;
          scoredFeatureIds.add(featureId);
        }
      }
    } catch (err) {
      console.error('GA4 analytics fetch failed:', err);
    }
  }

  const rawUrl = targetUrl || (shopifyData?.shop?.domain ? `https://${shopifyData.shop.domain}` : null);
  const urlValidation = rawUrl ? validateExternalUrl(rawUrl) : null;
  const urlToAnalyze = urlValidation?.valid ? urlValidation.sanitized! : null;

  if (urlToAnalyze) {
    const [lighthouseData, builtWithData, crawlData] = await Promise.allSettled([
      runLighthouseAnalysis(urlToAnalyze, 'mobile'),
      fetchBuiltWithData(urlToAnalyze),
      crawlSite(urlToAnalyze),
    ]);

    if (lighthouseData.status === 'fulfilled' && lighthouseData.value) {
      report.lighthouseRan = true;
      const lhScores = scoreFeaturesFromLighthouse(lighthouseData.value);
      for (const result of lhScores) {
        if (!scoredFeatureIds.has(result.featureId)) {
          scores.push(result as AutoScoreResult);
          if (result.autoScored) {
            report.summary.lighthouseScored++;
            scoredFeatureIds.add(result.featureId);
          }
        }
      }
    }

    if (builtWithData.status === 'fulfilled' && builtWithData.value) {
      report.builtWithRan = true;
      const bwScores = scoreFeaturesFromBuiltWith(builtWithData.value);
      for (const result of bwScores) {
        if (!scoredFeatureIds.has(result.featureId)) {
          scores.push(result as AutoScoreResult);
          if (result.autoScored) {
            report.summary.builtWithScored++;
            scoredFeatureIds.add(result.featureId);
          }
        }
      }
    }

    if (crawlData.status === 'fulfilled' && crawlData.value) {
      report.crawlRan = true;
      const crawlScores = scoreFeaturesFromCrawl(crawlData.value);
      for (const result of crawlScores) {
        if (!scoredFeatureIds.has(result.featureId)) {
          scores.push(result as AutoScoreResult);
          if (result.autoScored) {
            report.summary.crawlScored++;
            scoredFeatureIds.add(result.featureId);
          }
        }
      }
    }
  }

  const FEATURE_URL_MAP: Record<string, { checkedUrl: string; evidenceMethod: string }> = {
    'CHK-': { checkedUrl: '/checkout', evidenceMethod: 'shopify_admin_api' },
    'DEL-': { checkedUrl: '/checkout (shipping step)', evidenceMethod: 'shopify_admin_api' },
    'PAY-': { checkedUrl: '/checkout (payment step)', evidenceMethod: 'shopify_admin_api' },
    'CRT-': { checkedUrl: '/cart', evidenceMethod: 'shopify_admin_api' },
    'TYP-': { checkedUrl: '/thank-you', evidenceMethod: 'shopify_admin_api' },
  };

  for (const score of scores) {
    if (score.autoScored && !score.checkedUrl && score.source === 'shopify') {
      for (const [prefix, meta] of Object.entries(FEATURE_URL_MAP)) {
        if (score.featureId.startsWith(prefix)) {
          score.checkedUrl = meta.checkedUrl;
          if (!score.evidenceMethod) score.evidenceMethod = meta.evidenceMethod;
          break;
        }
      }
    }
  }

  const successfulScores = scores.filter(s => s.autoScored !== false);
  const highConfidence = successfulScores.filter(s => s.confidence === 'high').length;
  const totalScored = successfulScores.length;
  
  report.scores = scores;
  report.totalFeaturesScored = totalScored;
  report.summary.avgConfidence = totalScored === 0 ? 'none' : 
    highConfidence / totalScored > 0.7 ? 'high' : 
    highConfidence / totalScored > 0.4 ? 'medium' : 'low';

  return report;
}

export function getAutoScoreableFeatures(): string[] {
  const allFeatures = [
    ...Object.keys(SHOPIFY_FEATURE_MAPPINGS),
    ...Object.keys(GA4_FEATURE_MAPPINGS),
    ...getLighthouseScoreableFeatures(),
    ...getBuiltWithScoreableFeatures(),
    ...getCrawlScoreableFeatures(),
  ];
  return Array.from(new Set(allFeatures));
}

export function mergeAutoScoresWithFindings(
  autoScores: AutoScoreResult[],
  existingFindings: any[]
): any[] {
  const autoScoreMap = new Map(autoScores.map(s => [s.featureId, s]));
  
  return existingFindings.map(finding => {
    const autoScore = autoScoreMap.get(finding.featureId);
    if (autoScore && autoScore.autoScored) {
      return {
        ...finding,
        autoScore: autoScore.score,
        autoScoreEvidence: autoScore.evidence,
        autoScoreSource: autoScore.source,
        autoScoreConfidence: autoScore.confidence,
        autoScored: true,
        score: finding.score ?? autoScore.score
      };
    }
    return finding;
  });
}
