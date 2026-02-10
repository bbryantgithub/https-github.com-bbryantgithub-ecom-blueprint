const PAGESPEED_API_KEY = process.env.PAGESPEED_API_KEY;
const PAGESPEED_BASE_URL = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

export interface LighthouseData {
  url: string;
  fetchedAt: string;
  performance: LighthouseCategory;
  accessibility: LighthouseCategory;
  seo: LighthouseCategory;
  bestPractices: LighthouseCategory;
  audits: Record<string, LighthouseAudit>;
  coreWebVitals: {
    lcp: number | null;
    fid: number | null;
    cls: number | null;
    inp: number | null;
    fcp: number | null;
    ttfb: number | null;
    si: number | null;
    tbt: number | null;
    tti: number | null;
  };
  diagnostics: {
    totalByteWeight: number | null;
    domSize: number | null;
    renderBlockingResources: number;
    thirdPartyUsage: number;
    imageOptimization: number;
    unusedCss: number;
    unusedJavascript: number;
  };
}

export interface LighthouseCategory {
  score: number | null;
  title: string;
}

export interface LighthouseAudit {
  id: string;
  title: string;
  score: number | null;
  numericValue?: number;
  displayValue?: string;
  details?: any;
}

function extractAudit(audits: any, key: string): LighthouseAudit {
  const a = audits[key] || {};
  return {
    id: key,
    title: a.title || key,
    score: a.score ?? null,
    numericValue: a.numericValue,
    displayValue: a.displayValue,
    details: a.details
  };
}

export async function runLighthouseAnalysis(url: string, strategy: 'mobile' | 'desktop' = 'mobile'): Promise<LighthouseData | null> {
  if (!PAGESPEED_API_KEY) {
    console.warn('PAGESPEED_API_KEY not configured');
    return null;
  }

  const categories = ['PERFORMANCE', 'ACCESSIBILITY', 'SEO', 'BEST_PRACTICES'];
  const params = new URLSearchParams({
    url,
    key: PAGESPEED_API_KEY,
    strategy: strategy.toUpperCase(),
  });
  categories.forEach(c => params.append('category', c));

  try {
    const response = await fetch(`${PAGESPEED_BASE_URL}?${params.toString()}`);
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`PageSpeed API error (${response.status}):`, errorText.substring(0, 500));
      return null;
    }

    const data = await response.json();
    const lhr = data.lighthouseResult;
    if (!lhr) return null;

    const audits = lhr.audits || {};
    const cats = lhr.categories || {};

    const auditKeys = [
      'largest-contentful-paint', 'first-contentful-paint', 'cumulative-layout-shift',
      'total-blocking-time', 'speed-index', 'interactive', 'server-response-time',
      'render-blocking-resources', 'uses-responsive-images', 'uses-optimized-images',
      'uses-webp-images', 'uses-text-compression', 'uses-rel-preconnect',
      'dom-size', 'total-byte-weight', 'third-party-summary',
      'unused-css-rules', 'unused-javascript', 'redirects', 'mainthread-work-breakdown',
      'bootup-time', 'font-display', 'image-alt', 'meta-description', 'document-title',
      'html-has-lang', 'meta-viewport', 'robots-txt', 'canonical', 'hreflang',
      'structured-data', 'is-crawlable', 'crawlable-anchors', 'http-status-code',
      'link-text', 'tap-targets', 'viewport', 'color-contrast', 'heading-order',
      'aria-roles', 'label', 'button-name', 'image-alt', 'aria-hidden-body',
      'bypass', 'tabindex', 'accesskeys', 'list', 'listitem',
      'errors-in-console', 'deprecations', 'doctype', 'charset', 'inspector-issues',
      'csp-xss', 'is-on-https', 'geolocation-on-start', 'notification-on-start',
      'no-vulnerable-libraries', 'password-inputs-can-be-pasted-into',
      'image-aspect-ratio', 'image-size-responsive', 'preload-lcp-image',
      'lcp-lazy-loaded', 'prioritize-lcp-image', 'efficient-animated-content',
      'duplicated-javascript', 'legacy-javascript', 'viewport',
      'maskable-icon', 'service-worker', 'splash-screen', 'themed-omnibox',
      'content-width', 'installable-manifest',
      'interaction-to-next-paint'
    ];

    const extractedAudits: Record<string, LighthouseAudit> = {};
    for (const key of auditKeys) {
      if (audits[key]) {
        extractedAudits[key] = extractAudit(audits, key);
      }
    }

    const numVal = (key: string) => audits[key]?.numericValue ?? null;
    const countItems = (key: string) => audits[key]?.details?.items?.length ?? 0;

    return {
      url,
      fetchedAt: new Date().toISOString(),
      performance: { score: cats.performance?.score ?? null, title: 'Performance' },
      accessibility: { score: cats.accessibility?.score ?? null, title: 'Accessibility' },
      seo: { score: cats.seo?.score ?? null, title: 'SEO' },
      bestPractices: { score: cats['best-practices']?.score ?? null, title: 'Best Practices' },
      audits: extractedAudits,
      coreWebVitals: {
        lcp: numVal('largest-contentful-paint'),
        fid: null,
        cls: numVal('cumulative-layout-shift'),
        inp: numVal('interaction-to-next-paint'),
        fcp: numVal('first-contentful-paint'),
        ttfb: numVal('server-response-time'),
        si: numVal('speed-index'),
        tbt: numVal('total-blocking-time'),
        tti: numVal('interactive'),
      },
      diagnostics: {
        totalByteWeight: numVal('total-byte-weight'),
        domSize: numVal('dom-size'),
        renderBlockingResources: countItems('render-blocking-resources'),
        thirdPartyUsage: countItems('third-party-summary'),
        imageOptimization: countItems('uses-optimized-images') + countItems('uses-responsive-images'),
        unusedCss: countItems('unused-css-rules'),
        unusedJavascript: countItems('unused-javascript'),
      }
    };
  } catch (err: any) {
    console.error('Lighthouse analysis failed:', err.message);
    return null;
  }
}

export interface LighthouseAutoScoreResult {
  featureId: string;
  score: number;
  maxScore: number;
  confidence: 'high' | 'medium' | 'low';
  source: 'lighthouse';
  evidence: string;
  rawData?: Record<string, any>;
  autoScored: boolean;
}

function scoreFromLighthouseCategory(score: number | null): number {
  if (score === null) return 0;
  if (score >= 0.9) return 4;
  if (score >= 0.7) return 3;
  if (score >= 0.5) return 2;
  if (score >= 0.25) return 1;
  return 0;
}

function scoreFromMetric(value: number | null, goodThreshold: number, poorThreshold: number, lowerIsBetter = true): number {
  if (value === null) return 0;
  if (lowerIsBetter) {
    if (value <= goodThreshold) return 4;
    if (value <= goodThreshold * 1.5) return 3;
    if (value <= poorThreshold) return 2;
    if (value <= poorThreshold * 1.5) return 1;
    return 0;
  } else {
    if (value >= goodThreshold) return 4;
    if (value >= goodThreshold * 0.75) return 3;
    if (value >= poorThreshold) return 2;
    if (value >= poorThreshold * 0.5) return 1;
    return 0;
  }
}

function auditPassScore(audit: LighthouseAudit | undefined): number {
  if (!audit) return 0;
  if (audit.score === null) return 0;
  if (audit.score >= 0.9) return 4;
  if (audit.score >= 0.5) return 2;
  return 0;
}

const LIGHTHOUSE_FEATURE_SCORERS: Record<string, (data: LighthouseData) => LighthouseAutoScoreResult> = {

  'CWV-001': (data) => ({
    featureId: 'CWV-001', score: scoreFromMetric(data.coreWebVitals.lcp, 2500, 4000),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.lcp ? `LCP: ${(data.coreWebVitals.lcp / 1000).toFixed(2)}s (Good: ≤2.5s)` : 'LCP data unavailable',
    rawData: { lcp: data.coreWebVitals.lcp }, autoScored: data.coreWebVitals.lcp !== null
  }),

  'CWV-002': (data) => ({
    featureId: 'CWV-002', score: scoreFromMetric(data.coreWebVitals.fcp, 1800, 3000),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.fcp ? `FCP: ${(data.coreWebVitals.fcp / 1000).toFixed(2)}s (Good: ≤1.8s)` : 'FCP data unavailable',
    rawData: { fcp: data.coreWebVitals.fcp }, autoScored: data.coreWebVitals.fcp !== null
  }),

  'CWV-003': (data) => ({
    featureId: 'CWV-003', score: scoreFromMetric(data.coreWebVitals.cls, 0.1, 0.25),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.cls !== null ? `CLS: ${data.coreWebVitals.cls.toFixed(3)} (Good: ≤0.1)` : 'CLS data unavailable',
    rawData: { cls: data.coreWebVitals.cls }, autoScored: data.coreWebVitals.cls !== null
  }),

  'CWV-004': (data) => ({
    featureId: 'CWV-004', score: scoreFromMetric(data.coreWebVitals.tbt, 200, 600),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.tbt !== null ? `TBT: ${data.coreWebVitals.tbt.toFixed(0)}ms (Good: ≤200ms, proxy for FID)` : 'TBT/FID data unavailable',
    rawData: { tbt: data.coreWebVitals.tbt }, autoScored: data.coreWebVitals.tbt !== null
  }),

  'CWV-005': (data) => ({
    featureId: 'CWV-005', score: scoreFromMetric(data.coreWebVitals.inp, 200, 500),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.inp !== null ? `INP: ${data.coreWebVitals.inp.toFixed(0)}ms (Good: ≤200ms)` : 'INP data unavailable',
    rawData: { inp: data.coreWebVitals.inp }, autoScored: data.coreWebVitals.inp !== null
  }),

  'CWV-006': (data) => ({
    featureId: 'CWV-006', score: scoreFromMetric(data.coreWebVitals.ttfb, 800, 1800),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.ttfb !== null ? `TTFB: ${data.coreWebVitals.ttfb.toFixed(0)}ms (Good: ≤800ms)` : 'TTFB data unavailable',
    rawData: { ttfb: data.coreWebVitals.ttfb }, autoScored: data.coreWebVitals.ttfb !== null
  }),

  'CWV-007': (data) => ({
    featureId: 'CWV-007', score: scoreFromMetric(data.coreWebVitals.si, 3400, 5800),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.si !== null ? `Speed Index: ${(data.coreWebVitals.si / 1000).toFixed(2)}s (Good: ≤3.4s)` : 'Speed Index unavailable',
    rawData: { si: data.coreWebVitals.si }, autoScored: data.coreWebVitals.si !== null
  }),

  'CWV-008': (data) => ({
    featureId: 'CWV-008', score: scoreFromMetric(data.coreWebVitals.tti, 3800, 7300),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.tti !== null ? `TTI: ${(data.coreWebVitals.tti / 1000).toFixed(2)}s (Good: ≤3.8s)` : 'TTI data unavailable',
    rawData: { tti: data.coreWebVitals.tti }, autoScored: data.coreWebVitals.tti !== null
  }),

  'CWV-009': (data) => {
    const totalBytes = data.diagnostics.totalByteWeight;
    return {
      featureId: 'CWV-009', score: totalBytes !== null ? scoreFromMetric(totalBytes, 1600000, 4000000) : 0,
      maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: totalBytes !== null ? `Total page weight: ${(totalBytes / 1024 / 1024).toFixed(2)}MB (Good: ≤1.6MB)` : 'Page weight unavailable',
      rawData: { totalByteWeight: totalBytes }, autoScored: totalBytes !== null
    };
  },

  'CWV-010': (data) => {
    const renderBlocking = data.diagnostics.renderBlockingResources;
    const score = renderBlocking === 0 ? 4 : renderBlocking <= 2 ? 3 : renderBlocking <= 5 ? 2 : renderBlocking <= 10 ? 1 : 0;
    return {
      featureId: 'CWV-010', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: `${renderBlocking} render-blocking resources detected`,
      rawData: { renderBlockingResources: renderBlocking }, autoScored: true
    };
  },

  'CWV-011': (data) => {
    const imgOpt = data.diagnostics.imageOptimization;
    const score = imgOpt === 0 ? 4 : imgOpt <= 2 ? 3 : imgOpt <= 5 ? 2 : imgOpt <= 10 ? 1 : 0;
    return {
      featureId: 'CWV-011', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: `${imgOpt} images could be optimized (format, size, responsiveness)`,
      rawData: { imageOptimization: imgOpt }, autoScored: true
    };
  },

  'CWV-012': (data) => {
    const thirdParty = data.diagnostics.thirdPartyUsage;
    const score = thirdParty <= 3 ? 4 : thirdParty <= 8 ? 3 : thirdParty <= 15 ? 2 : thirdParty <= 25 ? 1 : 0;
    return {
      featureId: 'CWV-012', score, maxScore: 4, confidence: 'medium', source: 'lighthouse',
      evidence: `${thirdParty} third-party scripts detected impacting performance`,
      rawData: { thirdPartyUsage: thirdParty }, autoScored: true
    };
  },

  'PRF-001': (data) => ({
    featureId: 'PRF-001', score: scoreFromLighthouseCategory(data.performance.score),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.performance.score !== null ? `Overall Performance score: ${Math.round(data.performance.score * 100)}/100` : 'Performance score unavailable',
    rawData: { performanceScore: data.performance.score }, autoScored: data.performance.score !== null
  }),

  'PRF-009': (data) => {
    const domSize = data.diagnostics.domSize;
    return {
      featureId: 'PRF-009', score: domSize !== null ? scoreFromMetric(domSize, 800, 1500) : 0,
      maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: domSize !== null ? `DOM size: ${domSize} elements (Good: ≤800)` : 'DOM size unavailable',
      rawData: { domSize }, autoScored: domSize !== null
    };
  },

  'PRF-010': (data) => {
    const unusedCss = data.diagnostics.unusedCss;
    const score = unusedCss === 0 ? 4 : unusedCss <= 2 ? 3 : unusedCss <= 5 ? 2 : unusedCss <= 10 ? 1 : 0;
    return {
      featureId: 'PRF-010', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: `${unusedCss} unused CSS resources detected`,
      rawData: { unusedCss }, autoScored: true
    };
  },

  'PRF-011': (data) => {
    const unusedJs = data.diagnostics.unusedJavascript;
    const score = unusedJs === 0 ? 4 : unusedJs <= 2 ? 3 : unusedJs <= 5 ? 2 : unusedJs <= 10 ? 1 : 0;
    return {
      featureId: 'PRF-011', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: `${unusedJs} unused JavaScript resources detected`,
      rawData: { unusedJavascript: unusedJs }, autoScored: true
    };
  },

  'PRF-012': (data) => {
    const audit = data.audits['uses-text-compression'];
    return {
      featureId: 'PRF-012', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit ? `Text compression: ${audit.score !== null && audit.score >= 0.5 ? 'enabled' : 'not fully enabled'} - ${audit.displayValue || ''}` : 'Text compression check unavailable',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'PRF-013': (data) => {
    const audit = data.audits['uses-rel-preconnect'];
    return {
      featureId: 'PRF-013', score: auditPassScore(audit), maxScore: 4, confidence: 'medium', source: 'lighthouse',
      evidence: audit ? `Preconnect hints: ${audit.displayValue || (audit.score && audit.score >= 0.5 ? 'properly configured' : 'missing')}` : 'Preconnect check unavailable',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'PRF-014': (data) => {
    const audit = data.audits['font-display'];
    return {
      featureId: 'PRF-014', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit ? `Font display: ${audit.score !== null && audit.score >= 0.5 ? 'optimized (swap/optional)' : 'blocking render'} - ${audit.displayValue || ''}` : 'Font display check unavailable',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'SEO-010': (data) => {
    const audit = data.audits['meta-description'];
    return {
      featureId: 'SEO-010', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit ? `Meta description: ${audit.score !== null && audit.score >= 0.5 ? 'present' : 'missing or inadequate'}` : 'Meta description check unavailable',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'SEO-012': (data) => {
    const audit = data.audits['canonical'];
    return {
      featureId: 'SEO-012', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit ? `Canonical URL: ${audit.score !== null && audit.score >= 0.5 ? 'properly set' : 'missing or incorrect'}` : 'Canonical check unavailable',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'SEO-027': (data) => {
    const audit = data.audits['structured-data'];
    const hasSchema = audit && audit.score !== null && audit.score > 0;
    return {
      featureId: 'SEO-027', score: hasSchema ? 3 : 0, maxScore: 4, confidence: 'medium', source: 'lighthouse',
      evidence: hasSchema ? 'Structured data detected on page' : 'No structured data detected',
      rawData: { audit }, autoScored: true
    };
  },

  'SRV-003': (data) => {
    const audit = data.audits['is-on-https'];
    return {
      featureId: 'SRV-003', score: audit && audit.score !== null && audit.score >= 0.5 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit ? `HTTPS: ${audit.score !== null && audit.score >= 0.5 ? 'enabled' : 'not fully secure'}` : 'HTTPS check unavailable',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'SRV-004': (data) => ({
    featureId: 'SRV-004', score: scoreFromMetric(data.coreWebVitals.ttfb, 200, 600),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.ttfb !== null ? `Server response time: ${data.coreWebVitals.ttfb.toFixed(0)}ms (Good: ≤200ms)` : 'Server response time unavailable',
    rawData: { ttfb: data.coreWebVitals.ttfb }, autoScored: data.coreWebVitals.ttfb !== null
  }),

  'SRV-005': (data) => {
    const audit = data.audits['redirects'];
    const numRedirects = audit?.details?.items?.length ?? 0;
    const score = numRedirects === 0 ? 4 : numRedirects <= 1 ? 3 : numRedirects <= 2 ? 2 : 0;
    return {
      featureId: 'SRV-005', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: `${numRedirects} redirect(s) detected before page load`,
      rawData: { redirects: numRedirects }, autoScored: true
    };
  },

  'SRV-013': (data) => {
    const csp = data.audits['csp-xss'];
    return {
      featureId: 'SRV-013', score: csp && csp.score !== null && csp.score >= 0.5 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: csp ? `Content Security Policy: ${csp.score !== null && csp.score >= 0.5 ? 'properly configured' : 'weak or missing'}` : 'CSP check unavailable',
      rawData: { audit: csp }, autoScored: !!csp
    };
  },

  'UX-001': (data) => ({
    featureId: 'UX-001', score: scoreFromLighthouseCategory(data.accessibility.score),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.accessibility.score !== null ? `Accessibility score: ${Math.round(data.accessibility.score * 100)}/100` : 'Accessibility score unavailable',
    rawData: { accessibilityScore: data.accessibility.score }, autoScored: data.accessibility.score !== null
  }),

  'PRF-002': (data) => ({
    featureId: 'PRF-002', score: scoreFromMetric(data.coreWebVitals.fcp, 1800, 3000),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.fcp !== null ? `First Contentful Paint: ${(data.coreWebVitals.fcp / 1000).toFixed(2)}s (Good: ≤1.8s)` : 'FCP data unavailable',
    rawData: { fcp: data.coreWebVitals.fcp }, autoScored: data.coreWebVitals.fcp !== null
  }),

  'PRF-003': (data) => ({
    featureId: 'PRF-003', score: scoreFromMetric(data.coreWebVitals.lcp, 2500, 4000),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.coreWebVitals.lcp !== null ? `Largest Contentful Paint: ${(data.coreWebVitals.lcp / 1000).toFixed(2)}s (Good: ≤2.5s)` : 'LCP data unavailable',
    rawData: { lcp: data.coreWebVitals.lcp }, autoScored: data.coreWebVitals.lcp !== null
  }),

  'PRF-005': (data) => {
    const imgOpt = data.diagnostics.imageOptimization;
    const score = imgOpt === 0 ? 4 : imgOpt <= 2 ? 3 : imgOpt <= 5 ? 2 : imgOpt <= 10 ? 1 : 0;
    return {
      featureId: 'PRF-005', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: `${imgOpt} unoptimized images detected (format, size, responsiveness). ${imgOpt === 0 ? 'All images optimized.' : 'Consider compressing and using modern formats.'}`,
      rawData: { imageOptimization: imgOpt }, autoScored: true
    };
  },

  'PRF-006': (data) => {
    const audit = data.audits['uses-responsive-images'];
    const offscreenAudit = data.audits['lcp-lazy-loaded'];
    const imgCount = audit?.details?.items?.length ?? 0;
    const score = imgCount === 0 ? 4 : imgCount <= 2 ? 3 : imgCount <= 5 ? 2 : 1;
    return {
      featureId: 'PRF-006', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: imgCount === 0
        ? 'All images properly sized and lazy loaded.'
        : `${imgCount} images could benefit from lazy loading or responsive sizing.`,
      rawData: { imgCount }, autoScored: true
    };
  },

  'PRF-007': (data) => {
    const unusedCss = data.diagnostics.unusedCss;
    const unusedJs = data.diagnostics.unusedJavascript;
    const total = unusedCss + unusedJs;
    const score = total === 0 ? 4 : total <= 2 ? 3 : total <= 5 ? 2 : total <= 10 ? 1 : 0;
    return {
      featureId: 'PRF-007', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: `${unusedCss} unused CSS and ${unusedJs} unused JS resources detected. ${total === 0 ? 'CSS/JS well minified.' : 'Minification and tree-shaking recommended.'}`,
      rawData: { unusedCss, unusedJs }, autoScored: true
    };
  },

  'PRF-008': (data) => {
    const audit = data.audits['uses-text-compression'];
    return {
      featureId: 'PRF-008', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Text compression (gzip/brotli): ${audit.score !== null && audit.score >= 0.5 ? 'enabled' : 'not fully enabled'}. ${audit.displayValue || ''}`
        : 'Text compression audit unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'SEO-001': (data) => {
    const audit = data.audits['document-title'];
    return {
      featureId: 'SEO-001', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Meta title: ${audit.score !== null && audit.score >= 0.5 ? 'present and valid' : 'missing or inadequate'}`
        : 'Meta title check unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'SEO-002': (data) => {
    const audit = data.audits['meta-description'];
    return {
      featureId: 'SEO-002', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Meta description: ${audit.score !== null && audit.score >= 0.5 ? 'present and descriptive' : 'missing or too short/long'}`
        : 'Meta description check unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'SEO-004': (data) => {
    const audit = data.audits['canonical'];
    return {
      featureId: 'SEO-004', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Canonical tag: ${audit.score !== null && audit.score >= 0.5 ? 'properly configured' : 'missing or misconfigured'}`
        : 'Canonical tag check unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'SEO-013': (data) => {
    const linkAudit = data.audits['link-text'];
    const crawlableAudit = data.audits['crawlable-anchors'];
    const linkScore = auditPassScore(linkAudit);
    const crawlScore = auditPassScore(crawlableAudit);
    const score = Math.round((linkScore + crawlScore) / 2);
    return {
      featureId: 'SEO-013', score, maxScore: 4, confidence: 'medium', source: 'lighthouse',
      evidence: `Internal linking: Link text ${linkAudit?.score !== null && linkAudit?.score >= 0.5 ? 'descriptive' : 'needs improvement'}. Crawlable anchors ${crawlableAudit?.score !== null && crawlableAudit?.score >= 0.5 ? 'valid' : 'issues found'}.`,
      rawData: { linkAudit, crawlableAudit }, autoScored: !!(linkAudit || crawlableAudit)
    };
  },

  'A11Y-001': (data) => {
    const audit = data.audits['image-alt'];
    return {
      featureId: 'A11Y-001', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Alt text on images: ${audit.score !== null && audit.score >= 0.5 ? 'all images have alt attributes' : 'some images missing alt text'}`
        : 'Image alt text audit unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'A11Y-003': (data) => {
    const audit = data.audits['color-contrast'];
    return {
      featureId: 'A11Y-003', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Color contrast: ${audit.score !== null && audit.score >= 0.5 ? 'sufficient contrast ratios' : 'insufficient contrast detected'}`
        : 'Color contrast audit unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'A11Y-005': (data) => {
    const audit = data.audits['label'];
    return {
      featureId: 'A11Y-005', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Form labels: ${audit.score !== null && audit.score >= 0.5 ? 'all form elements properly labeled' : 'some form elements missing labels'}`
        : 'Form labels audit unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'A11Y-008': (data) => {
    const audit = data.audits['heading-order'];
    return {
      featureId: 'A11Y-008', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Heading hierarchy: ${audit.score !== null && audit.score >= 0.5 ? 'headings in correct sequential order' : 'heading levels skipped or out of order'}`
        : 'Heading order audit unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'A11Y-010': (data) => {
    const audit = data.audits['html-has-lang'];
    return {
      featureId: 'A11Y-010', score: auditPassScore(audit), maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `Language attribute: ${audit.score !== null && audit.score >= 0.5 ? 'html lang attribute present' : 'html lang attribute missing'}`
        : 'Language attribute audit unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },

  'A11Y-011': (data) => {
    const ariaRoles = data.audits['aria-roles'];
    const buttonName = data.audits['button-name'];
    const ariaScore = auditPassScore(ariaRoles);
    const btnScore = auditPassScore(buttonName);
    const score = Math.round((ariaScore + btnScore) / 2);
    return {
      featureId: 'A11Y-011', score, maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: `ARIA labels: Roles ${ariaRoles?.score !== null && ariaRoles?.score >= 0.5 ? 'valid' : 'issues found'}. Button names ${buttonName?.score !== null && buttonName?.score >= 0.5 ? 'accessible' : 'missing names'}.`,
      rawData: { ariaRoles, buttonName }, autoScored: !!(ariaRoles || buttonName)
    };
  },

  'MOB-002': (data) => ({
    featureId: 'MOB-002', score: scoreFromLighthouseCategory(data.performance.score),
    maxScore: 4, confidence: 'high', source: 'lighthouse',
    evidence: data.performance.score !== null
      ? `Mobile page speed score: ${Math.round(data.performance.score * 100)}/100 (Lighthouse runs mobile by default)`
      : 'Mobile performance score unavailable',
    rawData: { performanceScore: data.performance.score }, autoScored: data.performance.score !== null
  }),

  'SEC-001': (data) => {
    const audit = data.audits['is-on-https'];
    return {
      featureId: 'SEC-001', score: audit && audit.score !== null && audit.score >= 0.5 ? 4 : 0,
      maxScore: 4, confidence: 'high', source: 'lighthouse',
      evidence: audit
        ? `SSL/HTTPS: ${audit.score !== null && audit.score >= 0.5 ? 'site fully served over HTTPS' : 'mixed content or HTTP detected'}`
        : 'HTTPS check unavailable.',
      rawData: { audit }, autoScored: !!audit
    };
  },
};

export function scoreFeaturesFromLighthouse(data: LighthouseData): LighthouseAutoScoreResult[] {
  const results: LighthouseAutoScoreResult[] = [];
  for (const [featureId, scorer] of Object.entries(LIGHTHOUSE_FEATURE_SCORERS)) {
    try {
      results.push(scorer(data));
    } catch (err: any) {
      results.push({
        featureId,
        score: 0,
        maxScore: 4,
        confidence: 'low',
        source: 'lighthouse',
        evidence: `Lighthouse scoring error: ${err.message}`,
        autoScored: false
      });
    }
  }
  return results;
}

export function getLighthouseScoreableFeatures(): string[] {
  return Object.keys(LIGHTHOUSE_FEATURE_SCORERS);
}
