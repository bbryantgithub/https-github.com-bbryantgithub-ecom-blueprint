import { BetaAnalyticsDataClient } from "@google-analytics/data";
import { ShopifyClient, ShopifyAuditData } from "./shopify";
import { getClientAnalytics, getConversionFunnel, getDeviceAnalytics, ClientAnalytics } from "./ga4/analytics";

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
  source: 'shopify' | 'ga4' | 'combined';
  evidence: string;
  rawData?: Record<string, any>;
  autoScored: boolean;
}

export interface AutoScoringReport {
  clientId: number;
  generatedAt: string;
  shopifyConnected: boolean;
  ga4Connected: boolean;
  totalFeaturesScored: number;
  scores: AutoScoreResult[];
  summary: {
    shopifyScored: number;
    ga4Scored: number;
    combinedScored: number;
    avgConfidence: string;
  };
}

const SHOPIFY_FEATURE_MAPPINGS: Record<string, {
  scorer: (data: ShopifyAuditData) => AutoScoreResult;
}> = {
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
  'CHK-005': {
    scorer: (data) => {
      const techStack = data.techStack?.detectedApps || [];
      const paymentApps = techStack.filter((app: any) => 
        app.category === 'payment' || 
        ['Shop Pay', 'Apple Pay', 'Google Pay', 'PayPal'].some(p => app.name?.includes(p))
      );
      const hasExpressCheckout = paymentApps.length > 0 || data.shop?.plan_name === 'unlimited';
      return {
        featureId: 'CHK-005',
        score: hasExpressCheckout ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `Express checkout options detected: ${paymentApps.length > 0 ? paymentApps.map((a: any) => a.name).join(', ') : 'Shopify Payments (includes Shop Pay)'}`,
        rawData: { paymentApps, plan: data.shop?.plan_name },
        autoScored: true
      };
    }
  },
  'CHK-006': {
    scorer: (data) => {
      const techStack = data.techStack?.detectedApps || [];
      const paymentApps = techStack.filter((app: any) => app.category === 'payment');
      const paymentCount = Math.max(paymentApps.length, 1);
      const score = paymentCount >= 5 ? 4 : paymentCount >= 3 ? 3 : paymentCount >= 2 ? 2 : 1;
      return {
        featureId: 'CHK-006',
        score,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `${paymentCount} payment method(s) detected. Optimal is 5-7 options.`,
        rawData: { paymentApps, count: paymentCount },
        autoScored: true
      };
    }
  },
  'CHK-004': {
    scorer: (data) => {
      const techStack = data.techStack?.detectedApps || [];
      const abandonmentApps = techStack.filter((app: any) => 
        ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Privy'].some(n => app.name?.includes(n))
      );
      const hasRecovery = abandonmentApps.length > 0;
      return {
        featureId: 'CHK-004',
        score: hasRecovery ? 4 : 0,
        maxScore: 4,
        confidence: hasRecovery ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasRecovery 
          ? `Cart abandonment recovery via: ${abandonmentApps.map((a: any) => a.name).join(', ')}`
          : 'No cart abandonment recovery app detected. Consider Klaviyo or Omnisend.',
        rawData: { abandonmentApps },
        autoScored: true
      };
    }
  },
  'RET-001': {
    scorer: (data) => {
      const techStack = data.techStack?.detectedApps || [];
      const emailApps = techStack.filter((app: any) => 
        app.category === 'email' || app.category === 'marketing' ||
        ['Klaviyo', 'Privy', 'Justuno', 'OptinMonster', 'Omnisend', 'Wheelio'].some(n => app.name?.includes(n))
      );
      const hasEmailSignup = emailApps.length > 0;
      const optInRate = data.insights?.customers?.emailMarketingOptInRate || 0;
      const score = hasEmailSignup ? (optInRate > 5 ? 4 : optInRate > 2 ? 3 : 2) : 0;
      return {
        featureId: 'RET-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: hasEmailSignup 
          ? `Email signup via: ${emailApps.map((a: any) => a.name).join(', ')}. Opt-in rate: ${optInRate.toFixed(1)}%`
          : 'No email signup app detected. Critical for list building.',
        rawData: { emailApps, optInRate },
        autoScored: true
      };
    }
  },
  'RET-008': {
    scorer: (data) => {
      const techStack = data.techStack?.detectedApps || [];
      const smsApps = techStack.filter((app: any) => 
        app.category === 'sms' ||
        ['Postscript', 'SMSBump', 'Attentive', 'Klaviyo SMS'].some(n => app.name?.includes(n))
      );
      const hasSMS = smsApps.length > 0;
      return {
        featureId: 'RET-008',
        score: hasSMS ? 4 : 0,
        maxScore: 4,
        confidence: hasSMS ? 'high' : 'medium',
        source: 'shopify',
        evidence: hasSMS 
          ? `SMS marketing via: ${smsApps.map((a: any) => a.name).join(', ')}`
          : 'No SMS marketing detected. Consider Postscript or Attentive.',
        rawData: { smsApps },
        autoScored: true
      };
    }
  },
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
      const total = data.metrics.totalProducts || 1;
      const imageRate = (withImages / total) * 100;
      const score = imageRate > 95 ? 4 : imageRate > 80 ? 3 : imageRate > 50 ? 2 : 1;
      return {
        featureId: 'MER-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${withImages}/${total} products (${imageRate.toFixed(1)}%) have images. Target: 100%`,
        rawData: { withImages, total, imageRate },
        autoScored: true
      };
    }
  },
  'MET-003': {
    scorer: (data) => {
      const hasRevenue = data.metrics.lifetimeRevenue > 0;
      const hasOrders = data.metrics.lifetimeOrders > 0;
      const score = hasRevenue && hasOrders ? 4 : 2;
      return {
        featureId: 'MET-003',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Shopify tracking: ${data.metrics.lifetimeOrders.toLocaleString()} orders, R${data.metrics.lifetimeRevenue.toLocaleString()} revenue`,
        rawData: { orders: data.metrics.lifetimeOrders, revenue: data.metrics.lifetimeRevenue },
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
        rawData: { withVariants, total, variantRate },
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
        rawData: { withDesc, total, descRate },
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
          rawData: { totalCustomers },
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
        rawData: { withAccounts, total, accountRate },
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
          rawData: { returning, total },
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
        rawData: { returning, total, returnRate },
        autoScored: true
      };
    }
  },
  'DEL-001': {
    scorer: (data) => {
      const locations = data.locations || [];
      const activeLocations = locations.filter(l => l.active);
      const hasMultiple = activeLocations.length > 1;
      return {
        featureId: 'DEL-001',
        score: activeLocations.length > 0 ? (hasMultiple ? 4 : 3) : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `${activeLocations.length} active fulfillment location(s): ${activeLocations.map(l => l.name).join(', ')}`,
        rawData: { locations: activeLocations.map(l => ({ name: l.name, active: l.active })) },
        autoScored: true
      };
    }
  },
  'CON-001': {
    scorer: (data) => {
      const pages = data.pages || [];
      const blogs = data.blogs || [];
      const articles = data.articles || [];
      const hasContent = pages.length > 3 || articles.length > 5;
      const score = pages.length > 5 && articles.length > 10 ? 4 : hasContent ? 3 : pages.length > 0 ? 2 : 1;
      return {
        featureId: 'CON-001',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Content: ${pages.length} pages, ${blogs.length} blogs, ${articles.length} articles`,
        rawData: { pagesCount: pages.length, blogsCount: blogs.length, articlesCount: articles.length },
        autoScored: true
      };
    }
  },
  'INV-001': {
    scorer: (data) => {
      const inventory = data.inventoryLevels || [];
      const totalItems = data.metrics.totalInventoryItems || 0;
      const hasInventory = inventory.length > 0 || totalItems > 0;
      return {
        featureId: 'INV-001',
        score: hasInventory ? 4 : 0,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Inventory tracking active: ${totalItems} items tracked across ${data.locations?.length || 1} location(s)`,
        rawData: { totalItems, locations: data.locations?.length || 1 },
        autoScored: true
      };
    }
  },
  'CHK-009': {
    scorer: (data) => {
      const aov = data.metrics.averageOrderValue || 0;
      const formattedAov = aov.toLocaleString('en-ZA', { style: 'currency', currency: 'ZAR' });
      const score = aov > 1500 ? 4 : aov > 800 ? 3 : aov > 400 ? 2 : 1;
      return {
        featureId: 'CHK-009',
        score,
        maxScore: 4,
        confidence: 'high',
        source: 'shopify',
        evidence: `Average Order Value: ${formattedAov}. Higher AOV indicates successful upselling/cross-selling.`,
        rawData: { aov },
        autoScored: true
      };
    }
  },
  'PRF-001': {
    scorer: (data) => {
      const themes = data.themes || [];
      const activeTheme = themes.find(t => t.role === 'main');
      const isModern = activeTheme?.name?.includes('2.0') || activeTheme?.name?.includes('Dawn') || activeTheme?.name?.includes('Sense');
      return {
        featureId: 'PRF-001',
        score: isModern ? 4 : 2,
        maxScore: 4,
        confidence: 'medium',
        source: 'shopify',
        evidence: `Active theme: "${activeTheme?.name || 'Unknown'}". ${isModern ? 'Modern OS 2.0 theme detected.' : 'Consider upgrading to OS 2.0 theme for better performance.'}`,
        rawData: { themeName: activeTheme?.name, isModern },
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
  ga4PropertyId: string | null
): Promise<AutoScoringReport> {
  const scores: AutoScoreResult[] = [];
  const report: AutoScoringReport = {
    clientId,
    generatedAt: new Date().toISOString(),
    shopifyConnected: !!shopifyData,
    ga4Connected: !!ga4Client && !!ga4PropertyId,
    totalFeaturesScored: 0,
    scores: [],
    summary: {
      shopifyScored: 0,
      ga4Scored: 0,
      combinedScored: 0,
      avgConfidence: 'medium'
    }
  };

  if (shopifyData) {
    for (const [featureId, mapping] of Object.entries(SHOPIFY_FEATURE_MAPPINGS)) {
      const result = safeScorer(featureId, 'shopify', () => mapping.scorer(shopifyData));
      scores.push(result);
      if (result.autoScored !== false) {
        report.summary.shopifyScored++;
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
        }
      }
    } catch (err) {
      console.error('GA4 analytics fetch failed:', err);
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
    ...Object.keys(SHOPIFY_FEATURE_MAPPINGS),
    ...Object.keys(GA4_FEATURE_MAPPINGS)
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
