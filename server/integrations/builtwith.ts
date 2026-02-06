const BUILTWITH_API_KEY = process.env.BUILTWITH_API_KEY;
const BUILTWITH_BASE_URL = 'https://api.builtwith.com/v21/api.json';

export interface BuiltWithData {
  url: string;
  fetchedAt: string;
  technologies: BuiltWithTech[];
  categories: Record<string, BuiltWithTech[]>;
  summary: {
    totalTechs: number;
    hasAnalytics: boolean;
    hasCDN: boolean;
    hasPaymentProcessor: boolean;
    hasEmailMarketing: boolean;
    hasLiveChat: boolean;
    hasCRM: boolean;
    hasTagManager: boolean;
    hasHeatmap: boolean;
    hasABTesting: boolean;
    hasSocialProof: boolean;
    hasReviewPlatform: boolean;
    hasSearchPlatform: boolean;
    hasPushNotifications: boolean;
    hasPersonalization: boolean;
    hasAffiliateMarketing: boolean;
    hasRetargeting: boolean;
    hasSMSMarketing: boolean;
    hasLoyaltyProgram: boolean;
  };
}

export interface BuiltWithTech {
  name: string;
  tag: string;
  description?: string;
  link?: string;
  categories: string[];
  firstDetected?: string;
  lastDetected?: string;
}

const CATEGORY_MAP: Record<string, string[]> = {
  analytics: ['analytics', 'analytics-and-tracking', 'web-analytics', 'site-analytics'],
  cdn: ['cdn', 'content-delivery-network'],
  payment: ['payment', 'payment-processor', 'payment-gateway', 'payments'],
  email: ['email', 'email-marketing', 'email-service', 'marketing-automation', 'email-hosting'],
  chat: ['live-chat', 'chat', 'customer-service', 'helpdesk', 'chatbot'],
  crm: ['crm', 'customer-relationship-management'],
  tagManager: ['tag-management', 'tag-manager'],
  heatmap: ['heatmaps', 'heatmap', 'session-recording', 'session-replay', 'user-recording'],
  abTesting: ['a-b-testing', 'ab-testing', 'testing', 'optimization', 'conversion-optimization'],
  socialProof: ['social-proof', 'social-widget', 'social'],
  reviews: ['reviews', 'rating', 'review-platform', 'customer-reviews'],
  search: ['site-search', 'search', 'search-engine'],
  pushNotifications: ['push-notifications', 'web-push', 'push'],
  personalization: ['personalization', 'recommendation', 'product-recommendation'],
  affiliate: ['affiliate', 'affiliate-marketing', 'affiliate-network'],
  retargeting: ['retargeting', 'remarketing', 'advertising'],
  sms: ['sms', 'sms-marketing', 'messaging'],
  loyalty: ['loyalty', 'rewards', 'loyalty-program'],
};

const KNOWN_TECH_CATEGORIES: Record<string, string> = {
  'google analytics': 'analytics',
  'google tag manager': 'tagManager',
  'hotjar': 'heatmap',
  'crazy egg': 'heatmap',
  'microsoft clarity': 'heatmap',
  'lucky orange': 'heatmap',
  'fullstory': 'heatmap',
  'mouseflow': 'heatmap',
  'optimizely': 'abTesting',
  'vwo': 'abTesting',
  'google optimize': 'abTesting',
  'ab tasty': 'abTesting',
  'convert': 'abTesting',
  'cloudflare': 'cdn',
  'akamai': 'cdn',
  'fastly': 'cdn',
  'amazon cloudfront': 'cdn',
  'stackpath': 'cdn',
  'mailchimp': 'email',
  'klaviyo': 'email',
  'sendgrid': 'email',
  'mailgun': 'email',
  'constant contact': 'email',
  'omnisend': 'email',
  'drip': 'email',
  'activecampaign': 'email',
  'hubspot': 'crm',
  'salesforce': 'crm',
  'zoho': 'crm',
  'intercom': 'chat',
  'zendesk': 'chat',
  'drift': 'chat',
  'tidio': 'chat',
  'livechat': 'chat',
  'crisp': 'chat',
  'freshdesk': 'chat',
  'gorgias': 'chat',
  'tawk.to': 'chat',
  'stripe': 'payment',
  'paypal': 'payment',
  'square': 'payment',
  'afterpay': 'payment',
  'klarna': 'payment',
  'trustpilot': 'reviews',
  'yotpo': 'reviews',
  'judge.me': 'reviews',
  'stamped': 'reviews',
  'loox': 'reviews',
  'okendo': 'reviews',
  'bazaarvoice': 'reviews',
  'fomo': 'socialProof',
  'nudgify': 'socialProof',
  'proof': 'socialProof',
  'algolia': 'search',
  'searchspring': 'search',
  'searchanise': 'search',
  'klevu': 'search',
  'onesignal': 'pushNotifications',
  'pushowl': 'pushNotifications',
  'web push': 'pushNotifications',
  'nosto': 'personalization',
  'dynamic yield': 'personalization',
  'barilliance': 'personalization',
  'rebuy': 'personalization',
  'refersion': 'affiliate',
  'impact': 'affiliate',
  'shareasale': 'affiliate',
  'facebook pixel': 'retargeting',
  'google ads': 'retargeting',
  'criteo': 'retargeting',
  'adroll': 'retargeting',
  'attentive': 'sms',
  'postscript': 'sms',
  'sms bump': 'sms',
  'recart': 'sms',
  'smile.io': 'loyalty',
  'yotpo loyalty': 'loyalty',
  'loyaltylion': 'loyalty',
  'swell rewards': 'loyalty',
};

function categorizeByName(name: string): string | null {
  const lower = name.toLowerCase();
  for (const [tech, category] of Object.entries(KNOWN_TECH_CATEGORIES)) {
    if (lower.includes(tech)) return category;
  }
  return null;
}

function hasInCategory(data: BuiltWithData, category: string): boolean {
  const matchKeys = CATEGORY_MAP[category] || [category];
  for (const tech of data.technologies) {
    for (const cat of tech.categories) {
      if (matchKeys.some(k => cat.toLowerCase().includes(k))) return true;
    }
    const namedCategory = categorizeByName(tech.name);
    if (namedCategory === category) return true;
  }
  return false;
}

function getTechsInCategory(data: BuiltWithData, category: string): BuiltWithTech[] {
  const matchKeys = CATEGORY_MAP[category] || [category];
  return data.technologies.filter(tech => {
    for (const cat of tech.categories) {
      if (matchKeys.some(k => cat.toLowerCase().includes(k))) return true;
    }
    return categorizeByName(tech.name) === category;
  });
}

export async function fetchBuiltWithData(domain: string): Promise<BuiltWithData | null> {
  if (!BUILTWITH_API_KEY) {
    console.warn('BUILTWITH_API_KEY not configured');
    return null;
  }

  const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

  try {
    const url = `${BUILTWITH_BASE_URL}?KEY=${BUILTWITH_API_KEY}&LOOKUP=${encodeURIComponent(cleanDomain)}`;
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`BuiltWith API error (${response.status})`);
      return null;
    }

    const raw = await response.json();
    const results = raw.Results?.[0];
    if (!results) return null;

    const technologies: BuiltWithTech[] = [];
    const paths = results.Result?.Paths || [];

    for (const path of paths) {
      for (const tech of (path.Technologies || [])) {
        const cats = (tech.Categories || []).map((c: any) => c || '');
        technologies.push({
          name: tech.Name || tech.Tag || 'Unknown',
          tag: tech.Tag || '',
          description: tech.Description || '',
          link: tech.Link || '',
          categories: cats,
          firstDetected: tech.FirstDetected ? new Date(tech.FirstDetected * 1000).toISOString() : undefined,
          lastDetected: tech.LastDetected ? new Date(tech.LastDetected * 1000).toISOString() : undefined,
        });
      }
    }

    const uniqueTechs = Array.from(new Map(technologies.map(t => [t.name.toLowerCase(), t])).values());
    const categorized: Record<string, BuiltWithTech[]> = {};
    for (const tech of uniqueTechs) {
      for (const cat of tech.categories) {
        if (!categorized[cat]) categorized[cat] = [];
        categorized[cat].push(tech);
      }
    }

    const data: BuiltWithData = {
      url: cleanDomain,
      fetchedAt: new Date().toISOString(),
      technologies: uniqueTechs,
      categories: categorized,
      summary: {
        totalTechs: uniqueTechs.length,
        hasAnalytics: false,
        hasCDN: false,
        hasPaymentProcessor: false,
        hasEmailMarketing: false,
        hasLiveChat: false,
        hasCRM: false,
        hasTagManager: false,
        hasHeatmap: false,
        hasABTesting: false,
        hasSocialProof: false,
        hasReviewPlatform: false,
        hasSearchPlatform: false,
        hasPushNotifications: false,
        hasPersonalization: false,
        hasAffiliateMarketing: false,
        hasRetargeting: false,
        hasSMSMarketing: false,
        hasLoyaltyProgram: false,
      }
    };

    data.summary.hasAnalytics = hasInCategory(data, 'analytics');
    data.summary.hasCDN = hasInCategory(data, 'cdn');
    data.summary.hasPaymentProcessor = hasInCategory(data, 'payment');
    data.summary.hasEmailMarketing = hasInCategory(data, 'email');
    data.summary.hasLiveChat = hasInCategory(data, 'chat');
    data.summary.hasCRM = hasInCategory(data, 'crm');
    data.summary.hasTagManager = hasInCategory(data, 'tagManager');
    data.summary.hasHeatmap = hasInCategory(data, 'heatmap');
    data.summary.hasABTesting = hasInCategory(data, 'abTesting');
    data.summary.hasSocialProof = hasInCategory(data, 'socialProof');
    data.summary.hasReviewPlatform = hasInCategory(data, 'reviews');
    data.summary.hasSearchPlatform = hasInCategory(data, 'search');
    data.summary.hasPushNotifications = hasInCategory(data, 'pushNotifications');
    data.summary.hasPersonalization = hasInCategory(data, 'personalization');
    data.summary.hasAffiliateMarketing = hasInCategory(data, 'affiliate');
    data.summary.hasRetargeting = hasInCategory(data, 'retargeting');
    data.summary.hasSMSMarketing = hasInCategory(data, 'sms');
    data.summary.hasLoyaltyProgram = hasInCategory(data, 'loyalty');

    return data;
  } catch (err: any) {
    console.error('BuiltWith fetch failed:', err.message);
    return null;
  }
}

export interface BuiltWithAutoScoreResult {
  featureId: string;
  score: number;
  maxScore: number;
  confidence: 'high' | 'medium' | 'low';
  source: 'builtwith';
  evidence: string;
  rawData?: Record<string, any>;
  autoScored: boolean;
}

const BUILTWITH_FEATURE_SCORERS: Record<string, (data: BuiltWithData) => BuiltWithAutoScoreResult> = {

  'MET-001': (data) => {
    const techs = getTechsInCategory(data, 'analytics');
    const hasGA = techs.some(t => t.name.toLowerCase().includes('google analytics'));
    return {
      featureId: 'MET-001', score: techs.length > 0 ? (hasGA ? 4 : 3) : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: techs.length > 0 ? `Analytics detected: ${techs.map(t => t.name).join(', ')}` : 'No analytics platform detected',
      rawData: { tools: techs.map(t => t.name) }, autoScored: true
    };
  },

  'MET-002': (data) => {
    const hasGTM = data.technologies.some(t => t.name.toLowerCase().includes('google tag manager'));
    return {
      featureId: 'MET-002', score: hasGTM ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: hasGTM ? 'Google Tag Manager detected' : 'No tag manager detected',
      rawData: { hasGTM }, autoScored: true
    };
  },

  'MET-003': (data) => {
    const techs = getTechsInCategory(data, 'heatmap');
    return {
      featureId: 'MET-003', score: techs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: techs.length > 0 ? `Heatmap/session recording: ${techs.map(t => t.name).join(', ')}` : 'No heatmap/session recording tool detected',
      rawData: { tools: techs.map(t => t.name) }, autoScored: true
    };
  },

  'MET-004': (data) => {
    const techs = getTechsInCategory(data, 'abTesting');
    return {
      featureId: 'MET-004', score: techs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: techs.length > 0 ? `A/B testing tool: ${techs.map(t => t.name).join(', ')}` : 'No A/B testing tool detected',
      rawData: { tools: techs.map(t => t.name) }, autoScored: true
    };
  },

  'CRM-001': (data) => {
    const techs = getTechsInCategory(data, 'crm');
    return {
      featureId: 'CRM-001', score: techs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: techs.length > 0 ? `CRM detected: ${techs.map(t => t.name).join(', ')}` : 'No CRM platform detected',
      rawData: { tools: techs.map(t => t.name) }, autoScored: true
    };
  },

  'CRM-002': (data) => {
    const emailTechs = getTechsInCategory(data, 'email');
    return {
      featureId: 'CRM-002', score: emailTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: emailTechs.length > 0 ? `Email marketing: ${emailTechs.map(t => t.name).join(', ')}` : 'No email marketing platform detected',
      rawData: { tools: emailTechs.map(t => t.name) }, autoScored: true
    };
  },

  'CRM-003': (data) => {
    const smsTechs = getTechsInCategory(data, 'sms');
    return {
      featureId: 'CRM-003', score: smsTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: smsTechs.length > 0 ? `SMS marketing: ${smsTechs.map(t => t.name).join(', ')}` : 'No SMS marketing platform detected',
      rawData: { tools: smsTechs.map(t => t.name) }, autoScored: true
    };
  },

  'CX-001': (data) => {
    const chatTechs = getTechsInCategory(data, 'chat');
    return {
      featureId: 'CX-001', score: chatTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: chatTechs.length > 0 ? `Live chat/support: ${chatTechs.map(t => t.name).join(', ')}` : 'No live chat platform detected',
      rawData: { tools: chatTechs.map(t => t.name) }, autoScored: true
    };
  },

  'ADV-001': (data) => {
    const retargetingTechs = getTechsInCategory(data, 'retargeting');
    const hasPixel = data.technologies.some(t => t.name.toLowerCase().includes('facebook pixel') || t.name.toLowerCase().includes('meta pixel'));
    return {
      featureId: 'ADV-001', score: retargetingTechs.length > 0 || hasPixel ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: retargetingTechs.length > 0 ? `Ad/retargeting platforms: ${retargetingTechs.map(t => t.name).join(', ')}` : 'No retargeting/ad pixel detected',
      rawData: { tools: retargetingTechs.map(t => t.name), hasPixel }, autoScored: true
    };
  },

  'ADV-002': (data) => {
    const hasGoogleAds = data.technologies.some(t => t.name.toLowerCase().includes('google ads') || t.name.toLowerCase().includes('google adwords') || t.name.toLowerCase().includes('google conversion'));
    return {
      featureId: 'ADV-002', score: hasGoogleAds ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: hasGoogleAds ? 'Google Ads tracking detected' : 'No Google Ads tracking detected',
      rawData: { hasGoogleAds }, autoScored: true
    };
  },

  'ADV-010': (data) => {
    const affiliateTechs = getTechsInCategory(data, 'affiliate');
    return {
      featureId: 'ADV-010', score: affiliateTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: affiliateTechs.length > 0 ? `Affiliate marketing: ${affiliateTechs.map(t => t.name).join(', ')}` : 'No affiliate marketing platform detected',
      rawData: { tools: affiliateTechs.map(t => t.name) }, autoScored: true
    };
  },

  'CON-001': (data) => {
    const reviewTechs = getTechsInCategory(data, 'reviews');
    return {
      featureId: 'CON-001', score: reviewTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: reviewTechs.length > 0 ? `Review platform: ${reviewTechs.map(t => t.name).join(', ')}` : 'No review/ratings platform detected',
      rawData: { tools: reviewTechs.map(t => t.name) }, autoScored: true
    };
  },

  'CON-003': (data) => {
    const socialProofTechs = getTechsInCategory(data, 'socialProof');
    return {
      featureId: 'CON-003', score: socialProofTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'medium', source: 'builtwith',
      evidence: socialProofTechs.length > 0 ? `Social proof tools: ${socialProofTechs.map(t => t.name).join(', ')}` : 'No social proof tools detected',
      rawData: { tools: socialProofTechs.map(t => t.name) }, autoScored: true
    };
  },

  'SPR-001': (data) => {
    const searchTechs = getTechsInCategory(data, 'search');
    return {
      featureId: 'SPR-001', score: searchTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: searchTechs.length > 0 ? `Site search platform: ${searchTechs.map(t => t.name).join(', ')}` : 'No dedicated search platform detected',
      rawData: { tools: searchTechs.map(t => t.name) }, autoScored: true
    };
  },

  'PAD-005': (data) => {
    const pushTechs = getTechsInCategory(data, 'pushNotifications');
    return {
      featureId: 'PAD-005', score: pushTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: pushTechs.length > 0 ? `Push notifications: ${pushTechs.map(t => t.name).join(', ')}` : 'No push notification service detected',
      rawData: { tools: pushTechs.map(t => t.name) }, autoScored: true
    };
  },

  'CX-019': (data) => {
    const personalTechs = getTechsInCategory(data, 'personalization');
    return {
      featureId: 'CX-019', score: personalTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: personalTechs.length > 0 ? `Personalization: ${personalTechs.map(t => t.name).join(', ')}` : 'No personalization platform detected',
      rawData: { tools: personalTechs.map(t => t.name) }, autoScored: true
    };
  },

  'RET-014': (data) => {
    const loyaltyTechs = getTechsInCategory(data, 'loyalty');
    return {
      featureId: 'RET-014', score: loyaltyTechs.length > 0 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'builtwith',
      evidence: loyaltyTechs.length > 0 ? `Loyalty program: ${loyaltyTechs.map(t => t.name).join(', ')}` : 'No loyalty/rewards program detected',
      rawData: { tools: loyaltyTechs.map(t => t.name) }, autoScored: true
    };
  },

  'SRV-001': (data) => ({
    featureId: 'SRV-001', score: data.summary.hasCDN ? 4 : 0,
    maxScore: 4, confidence: 'high', source: 'builtwith',
    evidence: data.summary.hasCDN ? `CDN detected: ${getTechsInCategory(data, 'cdn').map(t => t.name).join(', ')}` : 'No CDN detected',
    rawData: { cdnTechs: getTechsInCategory(data, 'cdn').map(t => t.name) }, autoScored: true
  }),
};

export function scoreFeaturesFromBuiltWith(data: BuiltWithData): BuiltWithAutoScoreResult[] {
  const results: BuiltWithAutoScoreResult[] = [];
  for (const [featureId, scorer] of Object.entries(BUILTWITH_FEATURE_SCORERS)) {
    try {
      results.push(scorer(data));
    } catch (err: any) {
      results.push({
        featureId,
        score: 0,
        maxScore: 4,
        confidence: 'low',
        source: 'builtwith',
        evidence: `BuiltWith scoring error: ${err.message}`,
        autoScored: false
      });
    }
  }
  return results;
}

export function getBuiltWithScoreableFeatures(): string[] {
  return Object.keys(BUILTWITH_FEATURE_SCORERS);
}
