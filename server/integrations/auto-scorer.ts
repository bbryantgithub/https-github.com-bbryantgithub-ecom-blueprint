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
  source: 'shopify' | 'ga4' | 'combined' | 'lighthouse' | 'builtwith' | 'frontend_crawl';
  evidence: string;
  rawData?: Record<string, any>;
  autoScored: boolean;
}

export interface AutoScoringReport {
  clientId: number;
  generatedAt: string;
  shopifyConnected: boolean;
  ga4Connected: boolean;
  lighthouseRan: boolean;
  builtWithRan: boolean;
  crawlRan: boolean;
  totalFeaturesScored: number;
  scores: AutoScoreResult[];
  summary: {
    shopifyScored: number;
    ga4Scored: number;
    combinedScored: number;
    lighthouseScored: number;
    builtWithScored: number;
    crawlScored: number;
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
        evidence: `Guest checkout is ${hasGuestCheckout ? 'enabled' : 'disabled'} (Shopify default enables guest checkout)`,
        autoScored: true
      };
    }
  },

  'CHK-002': {
    scorer: (data) => {
      const plan = data.shop?.plan_name || '';
      const score = plan === 'shopify_plus' ? 4 : 3;
      return {
        featureId: 'CHK-002',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Shopify provides a streamlined one-page checkout by default. Plan: ${plan || 'standard'}. ${plan === 'shopify_plus' ? 'Plus plan enables full checkout customization.' : 'Standard checkout is optimized out of the box.'}`,
        autoScored: true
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
          ? `Cart abandonment recovery via: ${allRecoveryApps.join(', ')}`
          : 'No cart abandonment recovery app detected. Consider Klaviyo or Omnisend.',
        autoScored: true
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
        evidence: `Express checkout options detected: ${paymentApps.length > 0 ? paymentApps.map((a: any) => a.name).join(', ') : 'Shopify Payments (includes Shop Pay by default)'}`,
        autoScored: true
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
    totalFeaturesScored: 0,
    scores: [],
    summary: {
      shopifyScored: 0,
      ga4Scored: 0,
      combinedScored: 0,
      lighthouseScored: 0,
      builtWithScored: 0,
      crawlScored: 0,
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
  return [
    ...new Set([
      ...Object.keys(SHOPIFY_FEATURE_MAPPINGS),
      ...Object.keys(GA4_FEATURE_MAPPINGS),
      ...getLighthouseScoreableFeatures(),
      ...getBuiltWithScoreableFeatures(),
      ...getCrawlScoreableFeatures(),
    ])
  ];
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
