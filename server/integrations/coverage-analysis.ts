export interface FeatureCoverageItem {
  featureId: string;
  featureName: string;
  sectorName: string;
  shopify: {
    canAutoScore: boolean;
    currentlyScored: boolean;
    dataSource: string;
    reason: string;
    confidence: 'high' | 'medium' | 'low' | 'n/a';
  };
  ga4: {
    canAutoScore: boolean;
    currentlyScored: boolean;
    dataSource: string;
    reason: string;
    confidence: 'high' | 'medium' | 'low' | 'n/a';
  };
  alternativeMethod: string;
}

export interface CoverageAnalysis {
  totalFeatures: number;
  shopify: {
    canAutoScore: number;
    currentlyScored: number;
    couldAdd: number;
  };
  ga4: {
    canAutoScore: number;
    currentlyScored: number;
    couldAdd: number;
  };
  lighthouse: {
    totalFeatures: number;
    implemented: boolean;
  };
  builtWith: {
    totalFeatures: number;
    implemented: boolean;
  };
  frontendCrawler: {
    totalFeatures: number;
    implemented: boolean;
  };
  codeScanner: number;
  pageSpeedApi: number;
  frontendCrawl: number;
  manualOnly: number;
  features: FeatureCoverageItem[];
}

const CURRENTLY_SCORED_SHOPIFY = new Set([
  'CHK-001', 'CHK-002', 'CHK-004', 'CHK-005', 'CHK-006', 'CHK-007', 'CHK-009', 'CHK-010',
  'CHK-013', 'CHK-021', 'CHK-026', 'CHK-030', 'CHK-031', 'CHK-032', 'CHK-033', 'CHK-037',
  'CHK-040', 'CHK-043', 'CHK-044',
  'MER-001', 'MER-002', 'MER-003', 'MER-004', 'MER-005', 'MER-006', 'MER-007', 'MER-008',
  'MER-009', 'MER-010', 'MER-011', 'MER-012', 'MER-013', 'MER-014', 'MER-015', 'MER-016',
  'MER-017', 'MER-018', 'MER-019', 'MER-020', 'MER-021',
  'CX-001', 'CX-002', 'CX-003', 'CX-005', 'CX-006', 'CX-007', 'CX-008', 'CX-019',
  'DEL-001', 'DEL-003', 'DEL-008', 'DEL-009', 'DEL-011', 'DEL-018', 'DEL-020',
  'RET-001', 'RET-002', 'RET-003', 'RET-004', 'RET-005', 'RET-006', 'RET-008',
  'RET-014', 'RET-015', 'RET-016',
  'ADV-001', 'ADV-002', 'ADV-003', 'ADV-010', 'ADV-012', 'ADV-015',
  'SPR-001', 'SPR-002', 'SPR-003', 'SPR-004', 'SPR-005',
  'CON-001', 'CON-002', 'CON-003',
  'SEO-001', 'SEO-002', 'SEO-003', 'SEO-004', 'SEO-005',
  'MET-001', 'MET-002', 'MET-003',
  'CRM-001', 'CRM-002', 'CRM-003',
  'INV-001', 'INV-002', 'INV-003',
  'PRF-001',
]);

const CURRENTLY_SCORED_GA4 = new Set([
  'MET-001', 'MET-002', 'MET-004', 'MET-005', 'CX-001', 'PAD-001', 'SOC-001',
]);

function buildAllFeatures(): FeatureCoverageItem[] {
  const features: FeatureCoverageItem[] = [

    // ============================================================
    // CHECKOUT PROCESS (CHK-001 to CHK-045) - 45 features
    // ============================================================
    {
      featureId: 'CHK-001', featureName: 'Guest Checkout', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'shop.checkout_api_supported', reason: 'Shopify default enables guest checkout. Can check via shop settings API.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine checkout configuration settings.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-002', featureName: 'One-Page/One-Step Checkout', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'shop.plan_name', reason: 'Shopify provides streamlined checkout by default. Plus plan enables full customization. Can infer from plan level.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine checkout page layout.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-003', featureName: 'Progress Indicator', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Progress indicator is a frontend UI element. Shopify Admin API does not expose checkout UI component details.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect UI elements on checkout pages.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-004', featureName: 'Cart Abandonment Recovery', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.email_marketing', reason: 'Detectable via email marketing apps (Klaviyo, Omnisend, etc.) that provide abandonment recovery flows.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine if abandonment recovery emails are configured.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-005', featureName: 'Express Checkout Options', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.payments', reason: 'Detectable via payment apps (Shop Pay, Apple Pay, Google Pay, PayPal). Shopify Payments includes Shop Pay by default.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect payment method availability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-006', featureName: 'Multiple Payment Options', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.payments', reason: 'Can count payment-related apps detected in the tech stack to estimate number of payment methods.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not track available payment methods.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-007', featureName: 'BNPL (Buy Now Pay Later)', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps', reason: 'Detectable by searching for BNPL apps: Afterpay, Klarna, Sezzle, Affirm, Payflex, etc.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine BNPL availability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-008', featureName: 'Order Summary Visible', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Order summary visibility is a frontend checkout UI element. Admin API does not expose checkout layout details.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect checkout UI elements.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-009', featureName: 'Trust Badges at Checkout', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps, shop.plan_name', reason: 'Detectable via trust badge apps and Shopify built-in SSL trust indicators. Plus plan enables more customization.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect trust badge UI elements.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-010', featureName: 'Promo/Discount Code Field', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'platform_default', reason: 'Shopify natively supports promo/discount codes in checkout. This is a platform default feature.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine checkout form fields.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-011', featureName: 'Google Address Autocomplete', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Address autocomplete is a frontend JavaScript integration. Admin API cannot detect this.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect form autocomplete features.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-012', featureName: 'Shipping Options Displayed', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Shipping options display at checkout depends on configured shipping zones/rates. While rates can be queried, actual display at checkout is frontend behavior.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect checkout shipping option display.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-013', featureName: 'Free Shipping Threshold', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.shipping', reason: 'Detectable via shipping apps (Free Shipping Bar, Hextom). Can also infer from shipping rates configuration.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine shipping threshold configuration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-014', featureName: 'Delivery Date Estimate', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Delivery date estimates are displayed at checkout via theme or app customization. Admin API does not expose this directly.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect delivery date display.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-015', featureName: 'Save Cart for Later', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Save cart functionality is a frontend feature typically implemented via apps. Cannot be detected from Admin API alone.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect save cart functionality.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-016', featureName: 'Gift Wrapping Option', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Gift wrapping is a checkout customization via app or theme. Not exposed in Admin API settings.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect gift wrapping options.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-017', featureName: 'Gift Message Option', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Gift message is a checkout customization. Not directly detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect gift message fields.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-018', featureName: 'Order Notes Field', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Order notes field is a theme/checkout customization. Admin API does not expose checkout form field configuration.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect order notes form fields.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-019', featureName: 'Email Field with Validation', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Email validation is a frontend behavior. Shopify checkout includes email by default but validation UX is not API-exposed.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect form field validation behavior.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-020', featureName: 'Phone Number Field', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Phone field presence at checkout is a checkout setting but not reliably exposed via Admin API REST endpoints.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect checkout form fields.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-021', featureName: 'Upsell/Cross-sell in Cart', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.upsell_cross_sell', reason: 'Detectable via upsell/cross-sell apps like FoxKit, Bold Upsell, Honeycomb, Candy Rack.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect cart upsell UI elements.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-022', featureName: 'Tax Calculation Display', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Tax display at checkout is a frontend rendering detail. Admin API exposes tax settings but not how they appear in checkout UI.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect tax display at checkout.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-023', featureName: 'Return Policy Link', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Return policy link in checkout is a frontend UI element. While pages[] API can detect if a returns page exists, its presence in checkout footer is not verifiable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect policy links in checkout.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-024', featureName: 'Shipping Policy Link', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Shipping policy link in checkout is a frontend element. Pages API can detect a shipping policy page but not its linkage in checkout.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect policy links in checkout.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-025', featureName: 'Edit Cart from Checkout', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Cart editing within checkout is a frontend UX feature not exposed by Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect cart editing functionality.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-026', featureName: 'Mobile-Optimized Checkout', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'themes[].name, themes[].role', reason: 'Shopify checkout is mobile-optimized by default. Modern OS 2.0 themes enhance the experience. Theme info from API indicates era.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 tracks device breakdown but cannot assess checkout mobile optimization quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-027', featureName: 'Auto-Save Form Progress', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Auto-save is a frontend JavaScript behavior. Not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect form auto-save behavior.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-028', featureName: 'Error Handling & Messages', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Error handling is a frontend UX behavior. Admin API cannot inspect checkout error states.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect error handling UX quality.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-029', featureName: 'Payment Failure Recovery', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Payment failure recovery is a checkout UX flow. Not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect payment failure recovery flows.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-030', featureName: 'Order Confirmation Page', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'platform_default', reason: 'Shopify automatically provides order confirmation pages and emails. This is a platform default.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 can track thank-you page visits but cannot assess confirmation page quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-031', featureName: 'Post-Purchase Upsell', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps', reason: 'Detectable via post-purchase upsell apps: ReConvert, AfterSell, Zipify OCU, CartHook.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect post-purchase upsell app presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-032', featureName: 'Subscription/Recurring Option', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.subscription', reason: 'Detectable via subscription apps: ReCharge, Bold Subscriptions, Skio, Loop Subscriptions.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect subscription checkout options.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-033', featureName: 'Currency Selector', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'shop.enabled_presentment_currencies', reason: 'Directly available from shop API. Multiple currencies = selector available.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine currency selector availability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-034', featureName: 'Language Selector', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.translation, shop.primary_locale', reason: 'Can detect translation apps (Weglot, Langify, Transcy) and primary locale settings. Multiple locales suggest language selector.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect language selector presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-035', featureName: 'VAT/Tax ID Field (B2B)', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'VAT/Tax ID fields are checkout customizations for B2B. Not reliably detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect checkout form fields.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-036', featureName: 'PO Number Field (B2B)', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'PO number field is a B2B checkout customization. Not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect B2B checkout fields.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-037', featureName: 'Different Billing/Shipping Address', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'platform_default', reason: 'Shopify natively supports separate billing and shipping addresses. Platform default feature.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect address form configuration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-038', featureName: 'Saved Addresses (Returning)', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Saved addresses for logged-in customers are a Shopify feature but whether they are active depends on customer account settings not fully exposed.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect saved address functionality.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-039', featureName: 'Saved Payment Methods (Returning)', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Saved payment methods depend on Shop Pay and customer login. Not fully detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect saved payment method availability.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-040', featureName: 'Local Pickup Option', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'locations[]', reason: 'Active locations available for local pickup can be detected via locations API. Active locations indicate pickup availability.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect pickup options.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-041', featureName: 'Scheduled Delivery', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Scheduled delivery is typically an app-based feature. While shipping apps can be detected, specific scheduling capability is not distinguishable.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect delivery scheduling features.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-042', featureName: 'Order Tracking Promise', sectorName: 'Checkout Process',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Order tracking promise is a frontend messaging element displayed at checkout. Not in Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect checkout messaging.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CHK-043', featureName: 'Secure Checkout Indicators', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'platform_default', reason: 'Shopify provides SSL encryption on all checkout pages by default. All stores include 256-bit SSL certificates.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security indicators.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-044', featureName: 'Abandonment Exit Intent', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.popup_conversion', reason: 'Detectable via popup/conversion apps: Justuno, OptinMonster, Privy, Wheelio.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect exit intent popups.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CHK-045', featureName: 'Live Chat Support', sectorName: 'Checkout Process',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.chat_support', reason: 'Detectable via chat support apps: Gorgias, Tidio, Zendesk, Intercom, Tawk.to.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect live chat widgets.', confidence: 'n/a' },
      alternativeMethod: '',
    },

    // ============================================================
    // METRICS & ANALYTICS (MET-001 to MET-010) - 10 features
    // ============================================================
    {
      featureId: 'MET-001', featureName: 'Google Analytics 4 (GA4)', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.analytics', reason: 'Can detect GA4/GTM via script tag analysis in tech stack detection.', confidence: 'high' },
      ga4: { canAutoScore: true, currentlyScored: true, dataSource: 'sessions_by_channel', reason: 'If GA4 data is returned, GA4 is installed and active. Self-verifying.', confidence: 'high' },
      alternativeMethod: '',
    },
    {
      featureId: 'MET-002', featureName: 'Enhanced E-commerce Tracking', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.analytics', reason: 'Can detect enhanced e-commerce via analytics apps and Shopify built-in GA integration.', confidence: 'medium' },
      ga4: { canAutoScore: true, currentlyScored: true, dataSource: 'ecommerce_revenue, conversion_rate', reason: 'If e-commerce metrics (revenue, transactions) are available in GA4, enhanced e-commerce is configured.', confidence: 'high' },
      alternativeMethod: '',
    },
    {
      featureId: 'MET-003', featureName: 'Facebook/Meta Pixel', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps', reason: 'Meta Pixel detectable via script tag analysis in tech stack.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect Meta Pixel installation.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MET-004', featureName: 'Conversions API (Server-Side)', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Server-side tracking (CAPI) is not detectable via Admin API. It runs server-to-server and leaves no client-side footprint.', confidence: 'n/a' },
      ga4: { canAutoScore: true, currentlyScored: true, dataSource: 'conversion_rate', reason: 'Can infer server-side tracking quality by analyzing conversion data completeness and attribution accuracy.', confidence: 'low' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'MET-005', featureName: 'Google Ads Conversion Tracking', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Google Ads conversion tag is a frontend script. While some analytics apps include it, specific Google Ads tracking is not reliably detectable.', confidence: 'n/a' },
      ga4: { canAutoScore: true, currentlyScored: true, dataSource: 'sessions_by_channel', reason: 'If Google Ads (google/cpc) traffic appears in GA4 with conversion data, tracking is likely configured.', confidence: 'medium' },
      alternativeMethod: '',
    },
    {
      featureId: 'MET-006', featureName: 'Heatmap/Session Recording', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.analytics', reason: 'Detectable via analytics apps: Hotjar, Lucky Orange, Microsoft Clarity. These are identified in script tag analysis.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party heatmap tools.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MET-007', featureName: 'Attribution Platform', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Detectable via attribution apps: Triple Whale, Lifetimely, Polar Analytics, Northbeam.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party attribution platforms.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MET-008', featureName: 'Customer Data Platform (CDP)', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect CDP tools via script tag analysis: Segment, mParticle, Tealium.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect CDP platform installation.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MET-009', featureName: 'Real-Time Dashboard', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Real-time dashboards are internal analytics tools. Cannot be detected via storefront or Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 has real-time reporting but cannot verify if the merchant uses it.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'MET-010', featureName: 'Custom Event Tracking', sectorName: 'Metrics & Analytics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Custom events are implemented in frontend JavaScript. Admin API cannot detect custom event implementations.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 could show custom events but requires specific query per event name, not feasible for auto-scoring.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },

    // ============================================================
    // MERCHANDISING (MER-001 to MER-021) - 21 features
    // ============================================================
    {
      featureId: 'MER-001', featureName: 'Product Image Quality', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].images, insights.productQuality', reason: 'Can analyze product images for presence, count, and dimensions from product API data.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product image quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-002', featureName: 'Product Variants', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].variants', reason: 'Directly available from product API. Can count products with multiple variants (size/color options).', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine product variant configuration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-003', featureName: 'Product Descriptions', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].body_html', reason: 'Can analyze product description length and presence from product API body_html field.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product description quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-004', featureName: 'Product Categorization', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].product_type, products[].tags', reason: 'Can check product_type and tags fields to assess categorization completeness.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product categorization.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-005', featureName: 'Product Pricing Display', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].variants[].price, products[].variants[].compare_at_price', reason: 'Can verify pricing is set and detect compare-at pricing for sale displays.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess pricing display quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-006', featureName: 'Product SKU Management', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].variants[].sku', reason: 'Can verify SKU assignment across variants from product API data.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess SKU management.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-007', featureName: 'Multiple Product Images', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].images', reason: 'Can count images per product to verify multiple angles/views are provided.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot count product images.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-008', featureName: 'Image Alt Text', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].images[].alt', reason: 'Can check alt text presence on product images from API data.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess image alt text.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-009', featureName: 'Product Tags', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].tags', reason: 'Can analyze tag usage across products for organizational quality.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product tagging.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-010', featureName: 'Product Vendor Attribution', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].vendor', reason: 'Can check vendor field usage across products from API data.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess vendor attribution.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-011', featureName: 'Product Status Management', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].status', reason: 'Can verify product publish status (active/draft/archived) across catalog.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product status management.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-012', featureName: 'Compare at Price (Sale Pricing)', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].variants[].compare_at_price', reason: 'Can detect compare_at_price usage across product variants to assess sale pricing strategy.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect sale pricing configuration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-013', featureName: 'Inventory Tracking Enabled', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].variants[].inventory_management', reason: 'Can check if inventory_management is set to "shopify" across variants.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess inventory tracking configuration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-014', featureName: 'Product Options (Size/Color)', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].options[].name, products[].options[].values', reason: 'Can analyze product option names and values to assess variant configuration quality.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product option configuration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-015', featureName: 'Product Weight for Shipping', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].variants[].weight', reason: 'Can check weight field population across variants for shipping accuracy.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product weight data.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-016', featureName: 'Product Barcode/GTIN', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].variants[].barcode', reason: 'Can check barcode/GTIN field population across variants for Google Shopping and inventory management.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess barcode data.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-017', featureName: 'Product Title Optimization', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].title', reason: 'Can analyze title length, keyword usage, and formatting across products.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product title quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-018', featureName: 'Product Type Consistency', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].product_type', reason: 'Can analyze product_type field for consistency and completeness across catalog.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product type data quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-019', featureName: 'Product Template Usage', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].template_suffix', reason: 'Can check template_suffix usage across products to see if custom templates are utilized.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess product templates.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-020', featureName: 'Product Handle/URL Optimization', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].handle', reason: 'Can analyze product handles for SEO-friendliness and keyword usage.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess URL handle quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-021', featureName: 'Collection Organization', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].product_type, products[].tags', reason: 'Can infer collection organization from product types, tags, and catalog structure.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess collection organization.', confidence: 'n/a' },
      alternativeMethod: '',
    },

    // ============================================================
    // CUSTOMER EXPERIENCE (CX-001 to CX-023) - 23 features
    // ============================================================
    {
      featureId: 'CX-001', featureName: 'FAQ Page', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle, insights.contentPages', reason: 'Can detect FAQ page via pages API handle matching (faq, frequently-asked-questions).', confidence: 'high' },
      ga4: { canAutoScore: true, currentlyScored: true, dataSource: 'top_pages', reason: 'Can check if FAQ pages appear in GA4 top pages, indicating they exist and receive traffic.', confidence: 'medium' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-002', featureName: 'Contact Page', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle, insights.contentPages', reason: 'Can detect contact page via pages API handle matching (contact, contact-us).', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 can see traffic to contact pages but cannot verify their existence independently.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-003', featureName: 'About Us Page', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle, insights.contentPages', reason: 'Can detect about page via pages API handle matching (about, about-us, our-story).', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify about page existence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-004', featureName: 'Store Locator', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'pages[].handle, locations[]', reason: 'Can check for store locator page and active retail locations via locations API.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect store locator functionality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-005', featureName: 'Live Chat Widget', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.chat_support', reason: 'Detectable via chat support apps: Gorgias, Tidio, Zendesk, Intercom, Tawk.to.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect live chat widget presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-006', featureName: 'Shipping Information Page', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle, insights.contentPages', reason: 'Can detect shipping info page via pages API handle matching (shipping, shipping-policy, delivery).', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify shipping page existence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-007', featureName: 'Returns Information Page', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle, insights.contentPages', reason: 'Can detect returns page via pages API handle matching (returns, return-policy, refund-policy).', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify returns page existence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-008', featureName: 'Size Guide', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle', reason: 'Can detect size guide page via pages API handle matching (size-guide, sizing, fit-guide).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect size guide presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-009', featureName: 'Wishlist', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect wishlist apps via tech stack (Wishlist Plus, Growave, Swym).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect wishlist functionality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-010', featureName: 'Product Comparison', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Product comparison is a frontend feature. While apps can be detected, specific comparison functionality varies too much.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect product comparison features.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-011', featureName: 'Recently Viewed Products', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Recently viewed is typically a theme or app feature rendered on frontend. Not reliably detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect recently viewed product widgets.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-012', featureName: 'Quick View/Quick Add', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Quick view is a frontend UI feature implemented in theme. Not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect quick view functionality.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-013', featureName: 'Zoom on Product Images', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Image zoom is a frontend JavaScript feature. Cannot be detected via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect image zoom functionality.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-014', featureName: 'Product Video', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Product videos may be embedded in body_html but detection is unreliable. Video hosting varies widely.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect product video presence.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-015', featureName: '360° Product View', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: '360° views are specialized frontend widgets. Not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect 360° product views.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-016', featureName: 'Product Recommendations', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect recommendation apps (Nosto, Rebuy, LimeSpot). Shopify also has native recommendations.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect recommendation widget presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-017', featureName: 'Breadcrumb Navigation', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Breadcrumbs are a frontend UI element implemented in theme. Not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect breadcrumb navigation.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-018', featureName: 'Sticky Add to Cart', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sticky add-to-cart is a frontend UI element. Not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect sticky UI elements.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-019', featureName: 'Blog/Content Marketing', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'blogs[], articles[], insights.blogFrequency', reason: 'Can detect blog presence and article frequency via blogs and articles API endpoints.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 can show blog page traffic but cannot assess content marketing strategy.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-020', featureName: 'Customer Account Page', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Customer accounts are a Shopify setting but the quality of account pages depends on theme customization. Basic presence can be inferred but quality cannot.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess customer account page quality.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CX-021', featureName: 'Order Tracking Page', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect order tracking apps (AfterShip, Tracktor, 17Track) via tech stack.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect order tracking page quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-022', featureName: 'Newsletter Signup', sectorName: 'Customer Experience',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.email_marketing, techStack.appsByCategory.popup_conversion', reason: 'Can detect email marketing and popup apps that typically power newsletter signups.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect newsletter signup forms.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'CX-023', featureName: 'Accessibility Features', sectorName: 'Customer Experience',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility features require frontend HTML/CSS inspection. Admin API cannot assess WCAG compliance.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },

    // ============================================================
    // DELIVERY & RETURNS (DEL-001 to DEL-028) - 28 features
    // ============================================================
    {
      featureId: 'DEL-001', featureName: 'Free Shipping Option', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.shipping', reason: 'Can detect shipping apps and free shipping bar apps that indicate free shipping availability.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine shipping options.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-002', featureName: 'Free Shipping Threshold Visible', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Threshold visibility is a frontend display element. While apps can be detected, the display itself requires frontend inspection.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect shipping threshold display.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'DEL-003', featureName: 'Multiple Shipping Options', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.shipping', reason: 'Can detect shipping apps (ShipStation, AfterShip, EasyShip) that enable multiple shipping options.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect shipping option availability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-004', featureName: 'Delivery Date Estimates', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Delivery date estimates displayed to customers are a frontend feature. Admin API cannot verify what is shown to users.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect delivery date displays.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'DEL-005', featureName: 'Order Tracking', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect order tracking apps (AfterShip, Tracktor, ParcelPanel, 17Track).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect order tracking features.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-006', featureName: 'Shipping Notifications', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default, techStack.appsByCategory.shipping', reason: 'Shopify sends shipping notification emails by default. Can also detect enhanced notification apps.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect notification configuration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-007', featureName: 'International Shipping', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'locations[], shop.country_code', reason: 'Can detect multiple country locations and shipping zones configuration from locations API.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 can show international traffic but cannot verify shipping availability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-008', featureName: 'Shipping Calculator', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.shipping', reason: 'Can detect shipping calculator apps or infer from shipping app presence.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect shipping calculator widgets.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-009', featureName: 'Return Policy Page', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle, insights.contentPages', reason: 'Can detect return/refund policy page via pages API handle matching.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify return policy page existence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-010', featureName: 'Easy Returns Process', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Returns process quality requires manual evaluation of the return flow. Admin API cannot assess UX quality.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess returns process quality.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'DEL-011', featureName: 'Shipping Policy Page', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle, insights.contentPages', reason: 'Can detect shipping policy page via pages API handle matching.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify shipping policy page.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-012', featureName: 'Packaging Quality', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Packaging quality is a physical product attribute. Cannot be assessed via any API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess physical packaging.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'DEL-013', featureName: 'Delivery Speed Options', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Actual delivery speed options depend on shipping zone configuration. While shipping apps can be detected, specific speed tiers are not API-exposed.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine delivery speed options.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'DEL-014', featureName: 'Click & Collect', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'locations[]', reason: 'Can detect active retail locations that support click & collect via locations API.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect click & collect availability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-015', featureName: 'Same Day Delivery', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Same-day delivery availability depends on third-party logistics. Not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect delivery speed availability.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'DEL-016', featureName: 'Scheduled Delivery', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Scheduled delivery is a specialized checkout feature. Not reliably detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect scheduled delivery features.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'DEL-017', featureName: 'Carrier Integration', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.shipping', reason: 'Can detect carrier integration apps (ShipStation, ShipBob, EasyShip, Ordoro).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect carrier integrations.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-018', featureName: 'Returns Portal', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps', reason: 'Can detect returns portal apps (Loop Returns, Returnly, Happy Returns, AfterShip Returns).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect returns portal.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-019', featureName: 'Prepaid Return Labels', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Prepaid return label configuration is an operational detail not exposed via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect return label configuration.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'DEL-020', featureName: 'Exchange Policy', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'pages[].handle, pages[].body_html', reason: 'Can detect exchange/return policy pages and analyze content for exchange mentions.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess exchange policy content.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-021', featureName: 'Shipping Insurance', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Shipping insurance is an add-on feature not reliably detectable from Admin API data.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect shipping insurance options.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'DEL-022', featureName: 'Delivery Confirmation', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Delivery confirmation is a carrier-level feature. Not detectable via Shopify Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect delivery confirmation settings.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'DEL-023', featureName: 'Carbon Neutral Shipping', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Carbon neutral shipping is an environmental initiative not detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect carbon neutral shipping.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'DEL-024', featureName: 'Gift Wrapping Service', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Gift wrapping is a checkout/cart add-on. Not reliably detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect gift wrapping options.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'DEL-025', featureName: 'Delivery Instructions Field', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Delivery instruction fields are checkout customizations not exposed in Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect checkout form fields.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'DEL-026', featureName: 'Warehouse Management', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'locations[], inventoryLevels[]', reason: 'Can assess multi-location inventory setup and management via locations and inventory levels API.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess warehouse management.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'DEL-027', featureName: 'Shipping Rate Transparency', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Shipping rate display at point of sale is a frontend element. Admin API does not expose rate visibility settings.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess rate transparency.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'DEL-028', featureName: 'Fulfillment Speed', sectorName: 'Delivery & Returns',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Fulfillment speed is an operational metric that requires order/fulfillment data analysis over time. Not suitable for single-point auto-scoring.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot measure fulfillment speed.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // RETENTION (RET-001 to RET-016) - 16 features
    // ============================================================
    {
      featureId: 'RET-001', featureName: 'Email Signup Popup/Offer', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.popup_conversion, techStack.appsByCategory.email_marketing', reason: 'Detectable via popup/conversion apps and email marketing apps that drive signup popups.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect popup signup forms.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-002', featureName: 'First Purchase Discount', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.discounts_offers, techStack.appsByCategory.popup_conversion', reason: 'Can detect discount/offer apps and popups that typically offer first-purchase incentives.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect first purchase discount offers.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-003', featureName: 'Loyalty/Rewards Program', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.loyalty_rewards', reason: 'Directly detectable via loyalty/rewards apps: Smile.io, LoyaltyLion, Yotpo Loyalty.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect loyalty program presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-004', featureName: 'Welcome Email Series', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.email_marketing', reason: 'Can detect email marketing apps (Klaviyo, Omnisend) that typically include welcome series automation.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect email automation flows.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-005', featureName: 'Browse Abandonment Emails', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.email_marketing', reason: 'Browse abandonment is a feature of advanced email platforms (Klaviyo, Omnisend). Detectable via app presence.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect browse abandonment email configuration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-006', featureName: 'Post-Purchase Email Flow', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.email_marketing', reason: 'Post-purchase flows are standard in email marketing platforms. Detectable via email app presence.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect post-purchase email flows.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-007', featureName: 'Win-Back Campaign', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Win-back campaigns are email automation flows. While email apps can be detected, specific flow configuration cannot be verified.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect email automation campaigns.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'RET-008', featureName: 'SMS Marketing', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps', reason: 'Can detect SMS marketing apps (Klaviyo SMS, Postscript, Attentive, SMSBump).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect SMS marketing tools.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-009', featureName: 'Back-in-Stock Notifications', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect back-in-stock notification apps (Back In Stock, Restock Alerts).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect notification features.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-010', featureName: 'Price Drop Alerts', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Price drop alerts are specific email/app features. Not reliably detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect price alert features.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'RET-011', featureName: 'Birthday/Anniversary Emails', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Birthday emails are email automation flows. Specific flow existence cannot be verified via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect email automation flows.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'RET-012', featureName: 'Referral Program', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect referral apps (ReferralCandy, Smile.io referrals, Yotpo referrals).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect referral program presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-013', featureName: 'VIP/Tier Program', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.loyalty_rewards', reason: 'VIP tiers are features of loyalty apps (Smile.io, LoyaltyLion). Detectable via app presence.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect VIP tier programs.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-014', featureName: 'Account Dashboard', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'platform_default', reason: 'Shopify provides customer account pages by default. Enhanced dashboards detectable via page builder apps.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess account dashboard quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-015', featureName: 'Replenishment Reminders', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.subscription, techStack.appsByCategory.email_marketing', reason: 'Can detect subscription apps and email platforms that support replenishment flows.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect replenishment reminder flows.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'RET-016', featureName: 'Database Segmentation', sectorName: 'Customer Retention & CRM',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.email_marketing, metrics.customerData', reason: 'Can detect email platforms with segmentation (Klaviyo, Omnisend) and assess customer data richness.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess customer database segmentation.', confidence: 'n/a' },
      alternativeMethod: '',
    },

    // ============================================================
    // SEO (SEO-001 to SEO-020) - 20 features
    // ============================================================
    {
      featureId: 'SEO-001', featureName: 'Robots.txt Present', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'platform_default', reason: 'Shopify automatically generates robots.txt for all stores. Platform default feature.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect robots.txt presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-002', featureName: 'XML Sitemap', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'platform_default', reason: 'Shopify automatically generates XML sitemaps at /sitemap.xml. Platform default feature.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect sitemap presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-003', featureName: 'Title Tags Present', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].title, pages[].title', reason: 'Can verify title presence on products and pages via API data. Shopify generates title tags from these.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess title tag implementation.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-004', featureName: 'Meta Descriptions', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].body_html, pages[].body_html', reason: 'Can check if products/pages have sufficient content for meta description generation. Shopify auto-generates from content.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess meta descriptions.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-005', featureName: 'H1 Tag Present', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].title, pages[].title', reason: 'Shopify themes typically render product/page titles as H1. Can infer from title presence.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess heading tag structure.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-006', featureName: 'Canonical Tags', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify automatically adds canonical tags to pages. Platform default feature.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect canonical tag implementation.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-007', featureName: 'Schema.org Product Markup', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Schema markup is in frontend HTML. While some themes include it by default, Admin API cannot verify the rendered output.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect schema markup.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-008', featureName: 'Schema.org Organization', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Organization schema is in frontend HTML. Admin API cannot verify rendered structured data.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect schema markup.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-009', featureName: 'Image Alt Tags', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'products[].images[].alt', reason: 'Can check alt text on product images from API. However, theme/content images require frontend inspection.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess image alt tags.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-010', featureName: 'Mobile-Friendly/Responsive', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'themes[].name', reason: 'All modern Shopify themes are responsive. Can infer from theme version/name.', confidence: 'medium' },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'device_breakdown', reason: 'Can check mobile bounce rate vs desktop to indirectly assess mobile experience quality.', confidence: 'low' },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'SEO-011', featureName: 'HTTPS/SSL', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify provides SSL/HTTPS by default on all stores. Platform default feature.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify SSL certificate.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-012', featureName: 'Page Speed Score', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Page speed requires actual page load testing. Admin API cannot measure frontend performance.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 has some speed metrics but PageSpeed API is more appropriate for scoring.', confidence: 'n/a' },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'SEO-013', featureName: 'Internal Linking Structure', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Internal linking requires frontend HTML crawling to analyze link structure. Admin API cannot provide this.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess internal linking structure.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-014', featureName: 'URL Structure Clean', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'products[].handle, pages[].handle', reason: 'Can check product and page handles for clean URL structure. Shopify uses handles for URL generation.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess URL structure quality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-015', featureName: 'Blog Content for SEO', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'blogs[], articles[], insights.blogFrequency', reason: 'Can detect blog presence, article count, and publishing frequency from blogs/articles API.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 shows blog traffic but cannot assess content SEO strategy.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-016', featureName: 'SEO App/Tool Installed', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.seo', reason: 'Directly detectable via SEO apps: Plug in SEO, SEO Manager, Smart SEO.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect SEO tool installations.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-017', featureName: '404 Page Custom', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: '404 page customization is a theme-level setting. Admin API cannot inspect the rendered 404 page.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess 404 page quality.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-018', featureName: 'Redirect Management', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'While Shopify has a redirects API, assessing redirect management quality requires analysis of redirect patterns that is too complex for auto-scoring.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess redirect management.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEO-019', featureName: 'Duplicate Content Prevention', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Duplicate content detection requires frontend crawling and comparison. Admin API cannot assess this.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect duplicate content issues.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-020', featureName: 'Google Search Console Connected', sectorName: 'Technical & On-Page SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Google Search Console connection is an external tool setup not detectable via Shopify Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify Search Console connection.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // ADVANCED E-COMMERCE (ADV-001 to ADV-018) - 18 features
    // ============================================================
    {
      featureId: 'ADV-001', featureName: 'BNPL Integration', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps', reason: 'Detectable via BNPL app detection: Klarna, Afterpay, Sezzle, Affirm, Payflex.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect BNPL integration.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-002', featureName: 'Subscription Commerce', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.subscription', reason: 'Directly detectable via subscription apps: ReCharge, Bold Subscriptions, Skio, Loop.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect subscription commerce setup.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-003', featureName: 'Product Bundles', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps', reason: 'Detectable via bundle apps (Bundle Builder, Bold Bundles, Bundler). Can also check product tags for bundle indicators.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect product bundle features.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-004', featureName: 'Mix & Match Builder', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Mix & match is a specialized frontend feature. While some apps can be detected, specific mix & match capability is hard to distinguish.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect mix & match features.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'ADV-005', featureName: 'Tiered Pricing', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Tiered/volume pricing requires analysis of price rules which are not fully exposed via standard Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect pricing tier configurations.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'ADV-006', featureName: 'Wholesale/B2B Portal', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.plan_name, techStack.detectedApps', reason: 'Shopify Plus has B2B features. Can also detect wholesale apps (Wholesale Club, B2B Handshake).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect B2B portal functionality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-007', featureName: 'Pre-Orders', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect pre-order apps (Pre-Order Manager, Timesact, Pre-Order Now).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect pre-order capability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-008', featureName: 'Waitlist Functionality', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect waitlist/back-in-stock apps (Back In Stock, Restock Alerts, Waitlist Watcher).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect waitlist features.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-009', featureName: 'Product Customization/Personalization', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Product customization varies widely (engraving, custom text, uploads). Not reliably detectable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect product customization features.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'ADV-010', featureName: 'Gift Cards', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'products[].product_type, products[].tags', reason: 'Can detect gift card products via product_type or tags containing "gift card". Shopify has native gift card support.', confidence: 'high' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect gift card product availability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-011', featureName: 'Gift Registry', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Gift registries are specialized app features. Not reliably detectable via standard Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect gift registry features.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'ADV-012', featureName: 'Wishlist Sharing', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.detectedApps', reason: 'Can detect wishlist apps (Wishlist Plus, Growave, Swym) that include sharing functionality.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect wishlist sharing features.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-013', featureName: 'Product Finder/Quiz', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect quiz/product finder apps (Product Recommendation Quiz, Octane AI, Typeform).', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect product quiz features.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-014', featureName: 'Instant Checkout (1-Click)', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: '1-click checkout depends on Shop Pay and customer login state. Not fully verifiable via Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect 1-click checkout features.', confidence: 'n/a' },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'ADV-015', featureName: 'Express Payments (Shop Pay/Apple Pay)', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: true, dataSource: 'techStack.appsByCategory.payments', reason: 'Detectable via payment apps and Shopify Payments configuration. Shop Pay included with Shopify Payments.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect express payment availability.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-016', featureName: 'Buy Online Pick Up In Store (BOPIS)', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'locations[]', reason: 'Can detect active retail locations that may support BOPIS via locations API.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect BOPIS functionality.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-017', featureName: 'Store Locator', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'pages[].handle, locations[]', reason: 'Can detect store locator pages and active locations via pages and locations API.', confidence: 'medium' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect store locator presence.', confidence: 'n/a' },
      alternativeMethod: '',
    },
    {
      featureId: 'ADV-018', featureName: 'Marketplace/Multi-Vendor', sectorName: 'Advanced E-commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Multi-vendor marketplace functionality is a major platform feature not detectable via standard Admin API.', confidence: 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect marketplace features.', confidence: 'n/a' },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // AI & MACHINE LEARNING (AI-001 to AI-018) - 18 features
    // ============================================================
    ...(['AI Product Recommendations', 'AI-Powered Search', 'Personalized Content', 'AI Chatbot', 'Predictive Analytics',
      'Dynamic Pricing', 'Visual Search', 'Size Recommendation AI', 'Fraud Detection AI', 'Email Send Time Optimization',
      'AI-Generated Product Descriptions', 'Sentiment Analysis (Reviews)', 'Churn Prediction', 'Customer Segmentation AI',
      'Automated Merchandising', 'Voice Commerce Ready', 'AR/Virtual Try-On', 'AI Image Tagging'
    ] as const).map((name, i) => {
      const id = `AI-${String(i + 1).padStart(3, '0')}`;
      const canDetectViaApps = [0, 1, 3, 7, 8].includes(i);
      const appDataSource = i === 0 ? 'techStack.detectedApps (Nosto, Rebuy, LimeSpot, Clerk.io)' :
        i === 1 ? 'techStack.appsByCategory.search (Algolia, Searchanise)' :
        i === 3 ? 'techStack.appsByCategory.chat_support (Gorgias, Tidio with AI)' :
        i === 7 ? 'techStack.detectedApps (Kiwi Size Chart, True Fit)' :
        i === 8 ? 'techStack.detectedApps (Signifyd, NS8, Riskified)' : '';
      return {
        featureId: id, featureName: name, sectorName: 'AI & Machine Learning',
        shopify: {
          canAutoScore: canDetectViaApps,
          currentlyScored: false,
          dataSource: canDetectViaApps ? appDataSource : '',
          reason: canDetectViaApps ? `Can detect ${name.toLowerCase()} via tech stack app detection.` : `${name} is an advanced feature not reliably detectable via Shopify Admin API app signatures.`,
          confidence: canDetectViaApps ? 'medium' as const : 'n/a' as const,
        },
        ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: `GA4 cannot detect ${name.toLowerCase()} implementation.`, confidence: 'n/a' as const },
        alternativeMethod: canDetectViaApps ? '' : 'Manual review',
      };
    }),

    // ============================================================
    // API & INTEGRATIONS (API-001 to API-010) - 10 features
    // ============================================================
    ...([
      { name: 'Headless Commerce Ready', canShopify: false, ds: '', reason: 'Headless commerce requires frontend architecture inspection. Admin API cannot determine storefront rendering approach.' },
      { name: 'ERP Integration', canShopify: true, ds: 'techStack.detectedApps', reason: 'Can detect ERP apps (Brightpearl, NetSuite, SAP, Microsoft Dynamics) via installed app detection.' },
      { name: 'Inventory Management Integration', canShopify: true, ds: 'techStack.detectedApps', reason: 'Can detect inventory management apps (Stocky, Inventory Planner, TradeGecko).' },
      { name: 'Accounting Integration', canShopify: true, ds: 'techStack.detectedApps', reason: 'Can detect accounting integrations (QuickBooks, Xero, FreshBooks) via app detection.' },
      { name: 'Shipping Integration', canShopify: true, ds: 'techStack.appsByCategory.shipping', reason: 'Directly detectable via shipping app category in tech stack.' },
      { name: 'Marketing Automation Integration', canShopify: true, ds: 'techStack.appsByCategory.email_marketing', reason: 'Detectable via marketing automation apps (Klaviyo, Omnisend, HubSpot).' },
      { name: 'CRM Integration', canShopify: true, ds: 'techStack.detectedApps', reason: 'Can detect CRM integrations (HubSpot, Salesforce) via tech stack detection.' },
      { name: 'PIM Integration', canShopify: true, ds: 'techStack.detectedApps', reason: 'Can detect PIM apps (Sales Layer, Akeneo, Plytix, Katana, Jasper PIM) via installed app detection.' },
      { name: 'Webhook Support', canShopify: true, ds: 'techStack.detectedApps', reason: 'Can detect webhook/automation apps (Flow, Mechanic, Alloy) and custom apps that use webhooks.' },
      { name: 'Zapier/Make Integration', canShopify: true, ds: 'techStack.detectedApps', reason: 'Can detect Zapier, Make (Integromat), or other automation platform apps via installed app detection.' },
    ] as const).map((f, i) => ({
      featureId: `API-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'API & Integrations',
      shopify: { canAutoScore: f.canShopify, currentlyScored: false, dataSource: f.ds, reason: f.reason, confidence: (f.canShopify ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a' },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: `GA4 cannot detect ${f.name.toLowerCase()}.`, confidence: 'n/a' as const },
      alternativeMethod: f.canShopify ? '' : 'Manual review',
    })),

    // ============================================================
    // BI & REPORTING (BI-001 to BI-013) - 13 features
    // ============================================================
    ...([
      { name: 'Daily Sales Dashboard', canShopify: true, ds: 'metrics.orderCount, metrics.totalRevenue', reason: 'Can verify Shopify analytics data availability for dashboard metrics.' },
      { name: 'Revenue Tracking', canShopify: true, ds: 'metrics.totalRevenue', reason: 'Revenue data directly available from Shopify order analytics.' },
      { name: 'AOV Tracking', canShopify: true, ds: 'metrics.averageOrderValue', reason: 'AOV calculable from order data via Shopify API.' },
      { name: 'Conversion Rate Tracking', canShopify: false, ds: '', reason: 'Conversion rate requires session data not available from Shopify Admin API.' },
      { name: 'Traffic Source Analysis', canShopify: false, ds: '', reason: 'Traffic source data is not available from Shopify Admin API. Requires GA4.' },
      { name: 'Product Performance', canShopify: true, ds: 'products[], metrics', reason: 'Can analyze product sales performance from order line items and product data.' },
      { name: 'Customer LTV Reporting', canShopify: true, ds: 'metrics.customerData, metrics.returningCustomers', reason: 'Can calculate basic LTV from customer order history and repeat purchase data.' },
      { name: 'Cohort Analysis', canShopify: false, ds: '', reason: 'Cohort analysis requires complex time-series data analysis beyond simple API queries.' },
      { name: 'Margin Reporting', canShopify: false, ds: '', reason: 'Margin data requires cost information that may not be in Shopify product data.' },
      { name: 'Inventory Reporting', canShopify: true, ds: 'inventoryLevels[], insights.inventoryHealth', reason: 'Inventory reporting data available from inventory levels and location APIs.' },
      { name: 'Google Looker Studio', canShopify: false, ds: '', reason: 'Looker Studio is an external tool. Its connection to Shopify is not detectable via Admin API.' },
      { name: 'Custom Reporting', canShopify: false, ds: '', reason: 'Custom reporting tools vary widely and are not detectable via Admin API.' },
      { name: 'Automated Reports', canShopify: false, ds: '', reason: 'Automated report configuration is an internal setting not exposed via Admin API.' },
    ] as const).map((f, i) => ({
      featureId: `BI-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'BI & Reporting',
      shopify: { canAutoScore: f.canShopify, currentlyScored: false, dataSource: f.ds, reason: f.reason, confidence: (f.canShopify ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a' },
      ga4: {
        canAutoScore: ['Conversion Rate Tracking', 'Traffic Source Analysis'].includes(f.name),
        currentlyScored: false,
        dataSource: f.name === 'Conversion Rate Tracking' ? 'conversion_rate' : f.name === 'Traffic Source Analysis' ? 'sessions_by_channel' : '',
        reason: ['Conversion Rate Tracking', 'Traffic Source Analysis'].includes(f.name) ? `GA4 provides ${f.name.toLowerCase()} data directly.` : `GA4 cannot provide ${f.name.toLowerCase()} data.`,
        confidence: (['Conversion Rate Tracking', 'Traffic Source Analysis'].includes(f.name) ? 'high' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      alternativeMethod: !f.canShopify && !['Conversion Rate Tracking', 'Traffic Source Analysis'].includes(f.name) ? 'Manual review' : '',
    })),

    // ============================================================
    // SOCIAL PROOF & REVIEWS (SPR-001 to SPR-012) - 12 features
    // ============================================================
    ...([
      { name: 'Product Reviews Display', scored: true, ds: 'techStack.appsByCategory.reviews', reason: 'Directly detectable via review apps: Judge.me, Loox, Yotpo, Stamped.io, Okendo.' },
      { name: 'Star Ratings Visible', scored: true, ds: 'techStack.appsByCategory.reviews', reason: 'Star ratings are provided by review apps. Detectable via app presence.' },
      { name: 'Photo/Video Reviews', scored: true, ds: 'techStack.appsByCategory.reviews', reason: 'Photo/video reviews are features of apps like Loox, Yotpo, Okendo.' },
      { name: 'Review Count Displayed', scored: true, ds: 'techStack.appsByCategory.reviews', reason: 'Review counts are standard features of all review apps.' },
      { name: 'Review Incentives', scored: true, ds: 'techStack.appsByCategory.reviews', reason: 'Review incentive features are part of review app platforms.' },
      { name: 'Third-Party Trust Badges', scored: false, ds: 'techStack.detectedApps', reason: 'Can detect trust badge and review aggregator apps.' },
      { name: 'Social Media Follower Counts', scored: false, ds: '', reason: 'Social follower counts are frontend display elements requiring page inspection.' },
      { name: 'Testimonials Section', scored: false, ds: '', reason: 'Testimonials are frontend content elements not detectable via Admin API.' },
      { name: 'Case Studies/Success Stories', scored: false, ds: 'pages[].handle', reason: 'Can detect case study pages via handle matching but content quality requires review.' },
      { name: 'Press Mentions/As Seen In', scored: false, ds: '', reason: 'Press mention displays are frontend elements not detectable via Admin API.' },
      { name: 'Review Response Management', scored: false, ds: '', reason: 'Review response quality requires manual inspection of actual review responses.' },
      { name: 'Aggregate Review Score', scored: false, ds: '', reason: 'Aggregate scores depend on review platform data not accessible via Shopify Admin API.' },
    ] as const).map((f, i) => ({
      featureId: `SPR-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Social Proof & Reviews',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: f.scored,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? (f.scored ? 'high' : 'medium') : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect social proof or review features.', confidence: 'n/a' as const },
      alternativeMethod: !f.ds ? (f.name.includes('Social') || f.name.includes('Press') || f.name.includes('Testimonial') ? 'Frontend crawl' : 'Manual review') : '',
    })),

    // ============================================================
    // CONTENT (CON-001 to CON-015) - 15 features
    // ============================================================
    ...([
      { name: 'Homepage Content Quality', scored: true, ds: 'pages[], themes[]', reason: 'Can infer homepage presence from theme and page data. Content quality assessment is limited.' },
      { name: 'Blog Active', scored: true, ds: 'blogs[], articles[], insights.blogFrequency', reason: 'Blog presence and activity directly detectable via blogs and articles API.' },
      { name: 'Content Freshness', scored: true, ds: 'articles[].published_at, pages[].updated_at', reason: 'Can check publication and update dates of content pages and blog articles.' },
      { name: 'About Us Story', scored: false, ds: 'pages[].handle', reason: 'Can detect about page existence but story quality requires manual review.' },
      { name: 'Brand Voice Consistency', scored: false, ds: '', reason: 'Brand voice is a subjective quality measure. Cannot be auto-scored.' },
      { name: 'Content Categories/Tags', scored: false, ds: 'articles[].tags, blogs[].tags', reason: 'Can detect article tag usage but overall content taxonomy needs manual review.' },
      { name: 'Visual Content Strategy', scored: false, ds: '', reason: 'Visual content strategy requires frontend and design assessment beyond API data.' },
      { name: 'Video Content', scored: false, ds: '', reason: 'Video content is embedded in page HTML. Admin API body_html could be searched but is unreliable.' },
      { name: 'User-Generated Content', scored: false, ds: 'techStack.appsByCategory.reviews', reason: 'UGC apps detectable via tech stack but actual UGC display requires frontend inspection.' },
      { name: 'Content Calendar/Frequency', scored: false, ds: 'articles[].published_at', reason: 'Can analyze publishing frequency from article dates but cannot verify content calendar existence.' },
      { name: 'Seasonal Content', scored: false, ds: '', reason: 'Seasonal content strategy requires manual review of content themes.' },
      { name: 'Educational Content', scored: false, ds: '', reason: 'Educational content quality requires manual assessment.' },
      { name: 'Product Guides', scored: false, ds: 'pages[].handle', reason: 'Can detect guide pages via handle matching but quality needs manual review.' },
      { name: 'Lookbook/Lifestyle Content', scored: false, ds: '', reason: 'Lookbook content is a visual frontend feature not detectable via Admin API.' },
      { name: 'Content Localization', scored: false, ds: 'techStack.appsByCategory.translation', reason: 'Can detect translation apps but content localization quality requires manual review.' },
    ] as const).map((f, i) => ({
      featureId: `CON-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Content',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: f.scored,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? (f.scored ? 'high' : 'medium') : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess content quality or strategy.', confidence: 'n/a' as const },
      alternativeMethod: !f.ds ? 'Manual review' : '',
    })),

    // ============================================================
    // CRM & EMAIL MARKETING (CRM-001 to CRM-008) - 8 features
    // ============================================================
    ...([
      { name: 'Email Marketing Platform', scored: true, ds: 'techStack.appsByCategory.email_marketing', reason: 'Directly detectable via email marketing apps: Klaviyo, Omnisend, Mailchimp.' },
      { name: 'Email Automation Flows', scored: true, ds: 'techStack.appsByCategory.email_marketing', reason: 'Email automation is a core feature of detected email platforms.' },
      { name: 'Customer Segmentation', scored: true, ds: 'techStack.appsByCategory.email_marketing, metrics.customerData', reason: 'Segmentation capability detectable via email platform presence and customer data richness.' },
      { name: 'Email Personalization', scored: false, ds: '', reason: 'Email personalization quality requires inspection of actual email templates. Not API-detectable.' },
      { name: 'Email Deliverability', scored: false, ds: '', reason: 'Deliverability metrics require email platform data, not available via Shopify Admin API.' },
      { name: 'Email List Growth', scored: false, ds: '', reason: 'List growth metrics require email platform analytics, not Shopify Admin API data.' },
      { name: 'Email Revenue Attribution', scored: false, ds: '', reason: 'Email revenue attribution requires email platform reporting. Not available via Admin API.' },
      { name: 'Email Compliance (CAN-SPAM)', scored: false, ds: '', reason: 'Email compliance requires review of email templates and unsubscribe process. Not API-detectable.' },
    ] as const).map((f, i) => ({
      featureId: `CRM-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'CRM & Email Marketing',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: f.scored,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess email marketing capabilities.', confidence: 'n/a' as const },
      alternativeMethod: !f.ds ? 'Manual review' : '',
    })),

    // ============================================================
    // CONVERSION RATE OPTIMIZATION (CRO-001 to CRO-020) - 20 features
    // ============================================================
    ...([
      { name: 'A/B Testing Active', ds: '', ga4ds: '', reason: 'A/B testing tools are internal and not detectable via Admin API.' },
      { name: 'Conversion Rate Above Industry Avg', ds: '', ga4ds: 'conversion_rate', reason: 'Conversion rate requires session data not in Shopify Admin API.' },
      { name: 'Landing Page Optimization', ds: 'techStack.appsByCategory.page_builder', ga4ds: 'top_pages, bounce_rate', reason: 'Can detect page builder apps used for landing pages.' },
      { name: 'Form Optimization', ds: '', ga4ds: '', reason: 'Form optimization is a frontend UX detail not detectable via Admin API.' },
      { name: 'CTA Button Optimization', ds: '', ga4ds: '', reason: 'CTA buttons are frontend elements requiring visual inspection.' },
      { name: 'Social Proof Elements', ds: 'techStack.appsByCategory.social_proof', ga4ds: '', reason: 'Detectable via social proof apps: FOMO, Sales Pop, Nudgify.' },
      { name: 'Urgency/Scarcity Tactics', ds: 'techStack.detectedApps', ga4ds: '', reason: 'Can detect urgency apps (countdown timers, stock alerts).' },
      { name: 'Trust Signals', ds: 'techStack.detectedApps', ga4ds: '', reason: 'Can detect trust badge and seal apps.' },
      { name: 'Cart Abandonment Rate', ds: '', ga4ds: 'conversion_funnel', reason: 'Requires checkout funnel data not available from Admin API.' },
      { name: 'Checkout Conversion Rate', ds: '', ga4ds: 'conversion_funnel', reason: 'Requires checkout funnel data not available from Admin API.' },
      { name: 'Add to Cart Rate', ds: '', ga4ds: 'conversion_funnel', reason: 'Requires frontend event tracking data.' },
      { name: 'Product Page Conversion', ds: '', ga4ds: 'top_pages, conversion_rate', reason: 'Product page conversion requires page-level conversion data.' },
      { name: 'Mobile Conversion Rate', ds: '', ga4ds: 'device_breakdown, conversion_rate', reason: 'Mobile conversion requires device-segmented conversion data.' },
      { name: 'Page Load Speed Impact', ds: '', ga4ds: '', reason: 'Speed impact analysis requires both speed data and conversion correlation.' },
      { name: 'Personalization Active', ds: 'techStack.detectedApps', ga4ds: '', reason: 'Can detect personalization apps (Nosto, Dynamic Yield, Rebuy).' },
      { name: 'Customer Journey Mapping', ds: '', ga4ds: '', reason: 'Journey mapping is a strategic exercise not detectable via API.' },
      { name: 'Funnel Visualization', ds: '', ga4ds: 'conversion_funnel', reason: 'Funnel visualization requires analytics platform. GA4 provides funnel data.' },
      { name: 'Checkout Optimization', ds: '', ga4ds: '', reason: 'Checkout optimization quality requires UX assessment beyond API data.' },
      { name: 'Error Recovery UX', ds: '', ga4ds: '', reason: 'Error recovery UX requires frontend testing. Not API-detectable.' },
      { name: 'CRO Roadmap/Process', ds: '', ga4ds: '', reason: 'CRO process is an organizational practice. Not detectable via any API.' },
    ] as const).map((f, i) => {
      const id = `CRO-${String(i + 1).padStart(3, '0')}`;
      const hasGa4 = !!f.ga4ds;
      return {
        featureId: id, featureName: f.name, sectorName: 'Conversion Rate Optimization',
        shopify: {
          canAutoScore: !!f.ds,
          currentlyScored: false,
          dataSource: f.ds,
          reason: f.reason,
          confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
        },
        ga4: {
          canAutoScore: hasGa4,
          currentlyScored: false,
          dataSource: f.ga4ds,
          reason: hasGa4 ? `GA4 provides ${f.ga4ds} data for ${f.name.toLowerCase()} analysis.` : `GA4 cannot assess ${f.name.toLowerCase()}.`,
          confidence: (hasGa4 ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
        },
        alternativeMethod: !f.ds && !hasGa4 ? 'Manual review' : '',
      };
    }),

    // ============================================================
    // CORE WEB VITALS (CWV-001 to CWV-012) - 12 features
    // ============================================================
    ...([
      'LCP (Largest Contentful Paint)', 'FID (First Input Delay)', 'CLS (Cumulative Layout Shift)',
      'TTFB (Time to First Byte)', 'FCP (First Contentful Paint)', 'TBT (Total Blocking Time)',
      'Speed Index', 'Image Optimization', 'JavaScript Optimization', 'CSS Optimization',
      'Font Loading Optimization', 'Third-Party Script Impact',
    ] as const).map((name, i) => ({
      featureId: `CWV-${String(i + 1).padStart(3, '0')}`, featureName: name, sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: `${name} requires actual page load testing. Shopify Admin API cannot measure frontend performance metrics.`, confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 has limited web vitals data but PageSpeed API is the standard measurement tool.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    })),

    // ============================================================
    // EMAIL MARKETING (EM-001 to EM-016) - 16 features
    // ============================================================
    ...([
      { name: 'Email Platform Connected', ds: 'techStack.appsByCategory.email_marketing' },
      { name: 'Welcome Series Active', ds: 'techStack.appsByCategory.email_marketing' },
      { name: 'Abandoned Cart Emails', ds: 'techStack.appsByCategory.email_marketing' },
      { name: 'Post-Purchase Flow', ds: 'techStack.appsByCategory.email_marketing' },
      { name: 'Browse Abandonment Flow', ds: 'techStack.appsByCategory.email_marketing' },
      { name: 'Win-Back Flow', ds: '' },
      { name: 'Newsletter Regular Sending', ds: '' },
      { name: 'Segmented Campaigns', ds: '' },
      { name: 'Email Personalization', ds: '' },
      { name: 'SMS Integration', ds: 'techStack.detectedApps' },
      { name: 'Push Notifications', ds: 'techStack.detectedApps' },
      { name: 'Email Templates Branded', ds: '' },
      { name: 'Unsubscribe Process', ds: '' },
      { name: 'Email Analytics/Reporting', ds: '' },
      { name: 'List Hygiene/Cleaning', ds: '' },
      { name: 'Double Opt-In', ds: '' },
    ] as const).map((f, i) => ({
      featureId: `EM-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Email Marketing',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.ds ? `Can detect via tech stack app analysis for ${f.name.toLowerCase()}.` : `${f.name} requires email platform access to verify. Not detectable via Shopify Admin API.`,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess email marketing configuration.', confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : 'Manual review',
    })),

    // ============================================================
    // INTERNATIONALIZATION (I18-001 to I18-009) - 9 features
    // ============================================================
    ...([
      { name: 'Multi-Currency Support', ds: 'shop.enabled_presentment_currencies', reason: 'Directly available from shop API. Multiple currencies indicate multi-currency support.' },
      { name: 'Multi-Language Support', ds: 'techStack.appsByCategory.translation, shop.primary_locale', reason: 'Can detect translation apps and primary locale settings.' },
      { name: 'Currency Auto-Detection', ds: '', reason: 'Currency auto-detection is a frontend behavior based on geolocation. Not detectable via Admin API.' },
      { name: 'Language Auto-Detection', ds: '', reason: 'Language auto-detection is a frontend behavior. Not detectable via Admin API.' },
      { name: 'Localized Content', ds: 'techStack.appsByCategory.translation', reason: 'Can detect translation apps that provide content localization.' },
      { name: 'International Shipping Zones', ds: 'locations[]', reason: 'Can detect international locations from locations API.' },
      { name: 'Tax/VAT Handling', ds: '', reason: 'Tax configuration details are in Shopify admin settings not fully exposed via REST API.' },
      { name: 'Local Payment Methods', ds: 'techStack.appsByCategory.payments', reason: 'Can detect regional payment method apps.' },
      { name: 'International SEO (hreflang)', ds: '', reason: 'hreflang tags are frontend HTML elements. Admin API cannot verify their implementation.' },
    ] as const).map((f, i) => ({
      featureId: `I18-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Internationalization (i18n)',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: `GA4 cannot assess ${f.name.toLowerCase()}.`, confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : (f.name.includes('hreflang') ? 'Frontend crawl' : 'Manual review'),
    })),

    // ============================================================
    // INVENTORY (INV-001 to INV-010) - 10 features
    // ============================================================
    ...([
      { name: 'Inventory Tracking Active', scored: true, ds: 'products[].variants[].inventory_management', reason: 'Can check if inventory management is set to "shopify" across variants.' },
      { name: 'Multi-Location Inventory', scored: true, ds: 'locations[], inventoryLevels[]', reason: 'Can detect multiple active locations and inventory levels across them.' },
      { name: 'Low Stock Alerts', scored: true, ds: 'insights.inventoryHealth', reason: 'Can analyze inventory health data to assess stock monitoring.' },
      { name: 'Out of Stock Management', scored: false, ds: 'products[].variants[].inventory_quantity', reason: 'Can detect products at zero inventory and check inventory_policy for handling.' },
      { name: 'Inventory Forecasting', scored: false, ds: '', reason: 'Inventory forecasting requires specialized tools not detectable via Admin API.' },
      { name: 'Safety Stock Levels', scored: false, ds: '', reason: 'Safety stock configuration is an operational setting not exposed via Admin API.' },
      { name: 'Inventory Turnover Tracking', scored: false, ds: '', reason: 'Turnover tracking requires historical order + inventory data correlation.' },
      { name: 'Supplier Management', scored: false, ds: '', reason: 'Supplier management is a backend operational feature not detectable via Admin API.' },
      { name: 'Inventory Sync (Multi-Channel)', scored: false, ds: 'techStack.detectedApps', reason: 'Can detect multi-channel sync apps (Sellbrite, ChannelAdvisor).' },
      { name: 'Dead Stock Identification', scored: false, ds: 'insights.inventoryHealth', reason: 'Can analyze inventory health for slow-moving/dead stock indicators.' },
    ] as const).map((f, i) => ({
      featureId: `INV-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Inventory Management',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: f.scored,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? (f.scored ? 'high' : 'medium') : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess inventory management.', confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : 'Manual review',
    })),

    // ============================================================
    // LEGAL (LEG-001 to LEG-010) - 10 features
    // ============================================================
    ...([
      { name: 'Privacy Policy Page', ds: 'pages[].handle, insights.contentPages', reason: 'Can detect privacy policy page via handle matching.' },
      { name: 'Terms of Service Page', ds: 'pages[].handle, insights.contentPages', reason: 'Can detect terms of service page via handle matching.' },
      { name: 'Cookie Consent Banner', ds: '', reason: 'Cookie consent banners are frontend elements. Admin API cannot detect them.' },
      { name: 'GDPR Compliance', ds: '', reason: 'GDPR compliance involves multiple legal/technical requirements. Cannot be fully assessed via Admin API.' },
      { name: 'CCPA Compliance', ds: '', reason: 'CCPA compliance requires review of data handling practices beyond API scope.' },
      { name: 'Return/Refund Policy', ds: 'pages[].handle, insights.contentPages', reason: 'Can detect refund policy page via handle matching.' },
      { name: 'Shipping Policy', ds: 'pages[].handle, insights.contentPages', reason: 'Can detect shipping policy page via handle matching.' },
      { name: 'Age Verification', ds: '', reason: 'Age verification is a frontend gate. Not detectable via Admin API.' },
      { name: 'Disclaimer/Legal Notices', ds: '', reason: 'Legal notices are content elements requiring manual review.' },
      { name: 'Data Processing Agreement', ds: '', reason: 'DPA is a legal document. Not detectable via Admin API.' },
    ] as const).map((f, i) => ({
      featureId: `LEG-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Legal & Compliance',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? 'high' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess legal compliance.', confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : (f.name.includes('Cookie') || f.name.includes('Age') ? 'Frontend crawl' : 'Manual review'),
    })),

    // ============================================================
    // MOBILE OPTIMIZATION (MOB-001 to MOB-015) - 15 features
    // ============================================================
    ...([
      'Responsive Design', 'Mobile Page Speed', 'Touch-Friendly Elements', 'Mobile Navigation',
      'Mobile Search', 'Mobile Product Images', 'Mobile Checkout Optimized', 'Mobile Form Usability',
      'Thumb Zone Optimization', 'Mobile Pop-Up Compliance', 'App Install Banner', 'PWA Features',
      'Mobile Payment (Apple/Google Pay)', 'AMP Pages', 'Mobile-First Design',
    ] as const).map((name, i) => {
      const id = `MOB-${String(i + 1).padStart(3, '0')}`;
      const isMobilePayment = i === 12;
      return {
        featureId: id, featureName: name, sectorName: 'Mobile Optimization',
        shopify: {
          canAutoScore: isMobilePayment,
          currentlyScored: false,
          dataSource: isMobilePayment ? 'techStack.appsByCategory.payments' : '',
          reason: isMobilePayment ? 'Can detect mobile payment apps (Apple Pay, Google Pay) via tech stack.' : `${name} requires frontend mobile rendering inspection. Shopify Admin API cannot assess mobile-specific UX.`,
          confidence: (isMobilePayment ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
        },
        ga4: {
          canAutoScore: i === 1,
          currentlyScored: false,
          dataSource: i === 1 ? 'device_breakdown' : '',
          reason: i === 1 ? 'GA4 can compare mobile vs desktop metrics to infer mobile speed issues.' : `GA4 cannot directly assess ${name.toLowerCase()}.`,
          confidence: (i === 1 ? 'low' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
        },
        alternativeMethod: isMobilePayment ? '' : (i <= 1 ? 'PageSpeed API' : 'Frontend crawl'),
      };
    }),

    // ============================================================
    // PAID ADVERTISING (PAD-001 to PAD-010) - 10 features
    // ============================================================
    ...([
      { name: 'Facebook/Meta Ads Pixel', ds: 'techStack.detectedApps', ga4ds: 'sessions_by_channel', ga4Scored: true, reason: 'Detectable via Meta Pixel script in tech stack.' },
      { name: 'Google Ads Integration', ds: 'techStack.detectedApps', ga4ds: 'sessions_by_channel', ga4Scored: false, reason: 'Detectable via Google Ads conversion tag in tech stack.' },
      { name: 'Google Shopping Feed', ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Can detect Google Shopping/Merchant Center apps.' },
      { name: 'Retargeting Campaigns Active', ds: '', ga4ds: 'sessions_by_channel', ga4Scored: false, reason: 'Retargeting campaign status requires ad platform access. Not in Shopify Admin API.' },
      { name: 'Dynamic Product Ads (DPA)', ds: '', ga4ds: '', ga4Scored: false, reason: 'DPA configuration requires ad platform access. Not detectable via Shopify Admin API.' },
      { name: 'TikTok Pixel', ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Detectable via TikTok Pixel script in tech stack.' },
      { name: 'Pinterest Tag', ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Detectable via Pinterest Tag script in tech stack.' },
      { name: 'Snapchat Pixel', ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Detectable via Snapchat Pixel script in tech stack.' },
      { name: 'Microsoft/Bing Ads', ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Detectable via Bing UET tag in tech stack.' },
      { name: 'Affiliate Program', ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Can detect affiliate apps (Refersion, PartnerStack, ShareASale).' },
    ] as const).map((f, i) => ({
      featureId: `PAD-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Paid Advertising',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: {
        canAutoScore: !!f.ga4ds,
        currentlyScored: f.ga4Scored,
        dataSource: f.ga4ds,
        reason: f.ga4ds ? `GA4 can detect ${f.name.toLowerCase()} traffic via ${f.ga4ds}.` : `GA4 cannot detect ${f.name.toLowerCase()}.`,
        confidence: (f.ga4ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      alternativeMethod: !f.ds && !f.ga4ds ? 'Manual review' : '',
    })),

    // ============================================================
    // PRODUCT INFORMATION (PI-001 to PI-015) - 15 features
    // ============================================================
    ...([
      { name: 'Product Title Quality', ds: 'products[].title' },
      { name: 'Product Description Quality', ds: 'products[].body_html' },
      { name: 'Product Image Quality', ds: 'products[].images' },
      { name: 'Product Pricing Clarity', ds: 'products[].variants[].price, products[].variants[].compare_at_price' },
      { name: 'Product Availability Display', ds: 'products[].variants[].inventory_quantity' },
      { name: 'Size/Fit Information', ds: 'products[].options' },
      { name: 'Material/Composition Info', ds: 'products[].body_html' },
      { name: 'Care Instructions', ds: 'products[].body_html' },
      { name: 'Product Dimensions/Weight', ds: 'products[].variants[].weight' },
      { name: 'Product Videos', ds: '' },
      { name: '360° Views', ds: '' },
      { name: 'Product Comparison Feature', ds: '' },
      { name: 'Product FAQ', ds: '' },
      { name: 'Product Tags/Keywords', ds: 'products[].tags' },
      { name: 'Product Schema Markup', ds: '' },
    ] as const).map((f, i) => ({
      featureId: `PI-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Product Information',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.ds ? `Can analyze ${f.name.toLowerCase()} from product API data fields.` : `${f.name} requires frontend inspection. Not available via Shopify Admin API.`,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: `GA4 cannot assess ${f.name.toLowerCase()}.`, confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : 'Frontend crawl',
    })),

    // ============================================================
    // PERFORMANCE (PRF-001 to PRF-008) - 8 features
    // ============================================================
    ...([
      { name: 'Page Load Time <3s', scored: true, ds: '', reason: 'Page load time requires actual performance testing. Not available via Admin API.', alt: 'PageSpeed API' },
      { name: 'Image Optimization', scored: false, ds: '', reason: 'Image optimization (WebP, lazy loading) is a frontend rendering concern. Admin API provides image URLs but not optimization details.', alt: 'PageSpeed API' },
      { name: 'Code Minification', scored: false, ds: '', reason: 'Code minification is a frontend build concern. Not detectable via Admin API.', alt: 'PageSpeed API' },
      { name: 'CDN Enabled', scored: false, ds: 'platform_default', reason: 'Shopify uses a global CDN by default for all stores. Platform default feature.', alt: '' },
      { name: 'Browser Caching', scored: false, ds: '', reason: 'Browser caching is a server/CDN configuration. Shopify handles this by default.', alt: 'PageSpeed API' },
      { name: 'Lazy Loading', scored: false, ds: '', reason: 'Lazy loading is a frontend implementation detail. Not detectable via Admin API.', alt: 'Frontend crawl' },
      { name: 'Third-Party Script Audit', scored: false, ds: 'techStack.detectedApps', reason: 'Can count detected apps/scripts as proxy for third-party script load.', alt: '' },
      { name: 'Performance Monitoring', scored: false, ds: 'techStack.detectedApps', reason: 'Can detect performance monitoring tools (SpeedBoostr, Shopify Performance Dashboard).', alt: '' },
    ] as const).map((f, i) => ({
      featureId: `PRF-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Website Performance',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: f.scored,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 has limited performance data. PageSpeed API is the standard tool.', confidence: 'n/a' as const },
      alternativeMethod: f.alt,
    })),

    // ============================================================
    // SOCIAL & COMMUNITY (SOC-001 to SOC-010) - 10 features
    // ============================================================
    ...([
      { name: 'Instagram Integration', scored: false, ds: 'techStack.detectedApps', ga4ds: 'sessions_by_channel', ga4Scored: true, reason: 'Can detect Instagram feed/shop apps.' },
      { name: 'Social Share Buttons', scored: false, ds: '', ga4ds: '', ga4Scored: false, reason: 'Social share buttons are frontend elements. Not detectable via Admin API.' },
      { name: 'User-Generated Content (UGC)', scored: false, ds: 'techStack.appsByCategory.reviews', ga4ds: '', ga4Scored: false, reason: 'UGC apps detectable via reviews and social proof tech stack categories.' },
      { name: 'Social Login', scored: false, ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Can detect social login apps (Social Login by JECOS, Oxi Social Login).' },
      { name: 'Social Media Links', scored: false, ds: '', ga4ds: '', ga4Scored: false, reason: 'Social media links are frontend elements in header/footer. Not detectable via Admin API.' },
      { name: 'TikTok Integration', scored: false, ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Can detect TikTok shopping/pixel apps.' },
      { name: 'Pinterest Rich Pins', scored: false, ds: '', ga4ds: '', ga4Scored: false, reason: 'Rich Pins require Pinterest metadata in HTML. Not detectable via Admin API.' },
      { name: 'Facebook Shop Integration', scored: false, ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Can detect Facebook/Meta Commerce Manager app.' },
      { name: 'Social Proof Notifications', scored: false, ds: 'techStack.appsByCategory.social_proof', ga4ds: '', ga4Scored: false, reason: 'Detectable via social proof apps: FOMO, Sales Pop, ProveSource.' },
      { name: 'Influencer/Ambassador Program', scored: false, ds: 'techStack.detectedApps', ga4ds: '', ga4Scored: false, reason: 'Can detect influencer/ambassador apps (Refersion, Carro, Aspire).' },
    ] as const).map((f, i) => ({
      featureId: `SOC-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Social & Community',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: f.scored,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: {
        canAutoScore: !!f.ga4ds,
        currentlyScored: f.ga4Scored,
        dataSource: f.ga4ds,
        reason: f.ga4ds ? `GA4 can detect social traffic via ${f.ga4ds}.` : `GA4 cannot detect ${f.name.toLowerCase()}.`,
        confidence: (f.ga4ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      alternativeMethod: !f.ds && !f.ga4ds ? 'Frontend crawl' : '',
    })),

    // ============================================================
    // WEBSITE SEARCH (SRC-001 to SRC-016) - 16 features
    // ============================================================
    ...([
      { name: 'Site Search Available', ds: 'platform_default', reason: 'Shopify includes built-in site search. Platform default.' },
      { name: 'Search Autocomplete', ds: 'techStack.appsByCategory.search', reason: 'Can detect advanced search apps (Searchanise, Algolia, Boost Commerce) that provide autocomplete.' },
      { name: 'Search Suggestions', ds: 'techStack.appsByCategory.search', reason: 'Search suggestion features provided by search apps.' },
      { name: 'Search Filters/Facets', ds: 'techStack.appsByCategory.search', reason: 'Filter/facet functionality provided by search apps.' },
      { name: 'Search Results Relevance', ds: '', reason: 'Search relevance quality requires actual search testing. Not assessable via Admin API.' },
      { name: 'Visual Search', ds: 'techStack.detectedApps', reason: 'Can detect visual search apps.' },
      { name: 'Search Analytics', ds: '', reason: 'Search analytics are internal reports not accessible via Admin API.' },
      { name: 'No Results Page Optimization', ds: '', reason: 'No results page is a frontend UX element. Not detectable via Admin API.' },
      { name: 'Search Speed', ds: '', reason: 'Search speed requires live testing. Not measurable via Admin API.' },
      { name: 'Product Search by SKU', ds: '', reason: 'SKU search is a search configuration detail. Not verifiable via Admin API.' },
      { name: 'Spell Check/Typo Tolerance', ds: 'techStack.appsByCategory.search', reason: 'Advanced search apps include typo tolerance features.' },
      { name: 'Synonym Support', ds: 'techStack.appsByCategory.search', reason: 'Advanced search apps include synonym management.' },
      { name: 'Search Merchandising', ds: 'techStack.appsByCategory.search', reason: 'Search merchandising (pinning, boosting) is a feature of advanced search apps.' },
      { name: 'Mobile Search Experience', ds: '', reason: 'Mobile search UX requires frontend mobile testing. Not assessable via Admin API.' },
      { name: 'Voice Search Ready', ds: '', reason: 'Voice search readiness requires frontend capability testing. Not detectable via Admin API.' },
      { name: 'Search Personalization', ds: 'techStack.appsByCategory.search', reason: 'Personalized search is a feature of advanced search apps like Algolia and Searchanise.' },
    ] as const).map((f, i) => ({
      featureId: `SRC-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Website Search',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess site search functionality.', confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : (f.name.includes('Speed') || f.name.includes('Relevance') ? 'Frontend crawl' : 'Manual review'),
    })),

    // ============================================================
    // SECURITY (SEC-001 to SEC-015) - 15 features
    // ============================================================
    ...([
      { name: 'SSL/TLS Certificate', ds: 'platform_default', reason: 'Shopify provides SSL/TLS by default on all stores.' },
      { name: 'PCI DSS Compliance', ds: 'platform_default', reason: 'Shopify is PCI DSS Level 1 certified by default for all stores.' },
      { name: 'Fraud Detection System', ds: 'techStack.detectedApps', reason: 'Can detect fraud detection apps (Signifyd, NS8, Riskified, Shopify native fraud analysis).' },
      { name: '3D Secure / SCA', ds: '', reason: '3D Secure configuration is a payment processor setting. Not fully detectable via Admin API.' },
      { name: 'Address Verification (AVS)', ds: '', reason: 'AVS is a payment gateway feature. Configuration not exposed via Admin API.' },
      { name: 'CVV Verification', ds: 'platform_default', reason: 'CVV verification is standard with Shopify Payments and all major payment gateways.' },
      { name: 'Bot Protection', ds: 'platform_default', reason: 'Shopify provides built-in bot protection and rate limiting.' },
      { name: 'WAF (Web Application Firewall)', ds: 'platform_default', reason: 'Shopify infrastructure includes WAF protection by default.' },
      { name: 'DDoS Protection', ds: 'platform_default', reason: 'Shopify infrastructure includes DDoS protection via their CDN.' },
      { name: 'Rate Limiting', ds: 'platform_default', reason: 'Shopify implements rate limiting by default on all API and frontend requests.' },
      { name: 'Account Security (2FA)', ds: '', reason: '2FA for customer accounts is not a standard Shopify feature and requires app detection.' },
      { name: 'Secure Headers', ds: '', reason: 'HTTP security headers require frontend response analysis. Not available via Admin API.' },
      { name: 'Vulnerability Scanning', ds: '', reason: 'Vulnerability scanning is a DevOps practice not detectable via Admin API.' },
      { name: 'Chargeback Management', ds: 'techStack.detectedApps', reason: 'Can detect chargeback management apps (Chargeflow, Midigator).' },
      { name: 'Data Breach Response Plan', ds: '', reason: 'Breach response plans are organizational documents. Not detectable via any API.' },
    ] as const).map((f, i) => ({
      featureId: `SEC-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Advanced Security & Fraud',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.reason,
        confidence: (f.ds === 'platform_default' ? 'high' : f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security features.', confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : (f.name.includes('Headers') ? 'Frontend crawl' : 'Manual review'),
    })),

    // ============================================================
    // ACCESSIBILITY (A11Y-001 to A11Y-018) - 18 features
    // ============================================================
    ...([
      'Alt Text on Images', 'Keyboard Navigation', 'Color Contrast Ratio', 'Focus Indicators',
      'Form Labels', 'Error Identification', 'Skip Links', 'Heading Hierarchy',
      'Link Purpose Clear', 'Language Attribute', 'ARIA Labels', 'Video Captions',
      'Audio Descriptions', 'Text Resize Support', 'Consistent Navigation', 'No Auto-Play Media',
      'Accessibility Statement', 'Accessibility Widget',
    ] as const).map((name, i) => {
      const id = `A11Y-${String(i + 1).padStart(3, '0')}`;
      const isStatement = i === 16;
      const isWidget = i === 17;
      return {
        featureId: id, featureName: name, sectorName: 'Accessibility (WCAG 2.1 AA)',
        shopify: {
          canAutoScore: isStatement,
          currentlyScored: false,
          dataSource: isStatement ? 'pages[].handle' : '',
          reason: isStatement ? 'Can detect accessibility statement page via pages API handle matching.' :
            isWidget ? 'Accessibility widgets are frontend JavaScript elements. Some apps can be detected but most are theme-embedded.' :
            `${name} requires frontend HTML/CSS/ARIA inspection. Shopify Admin API does not provide DOM access.`,
          confidence: (isStatement ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
        },
        ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
        alternativeMethod: isStatement ? '' : 'Frontend crawl',
      };
    }),

    // ============================================================
    // SUSTAINABILITY (SUS-001 to SUS-008) - 8 features
    // ============================================================
    ...([
      { name: 'Sustainability Page/Commitment', ds: 'pages[].handle' },
      { name: 'Carbon Neutral Shipping', ds: '' },
      { name: 'Eco-Friendly Packaging', ds: '' },
      { name: 'Product Sustainability Info', ds: '' },
      { name: 'B-Corp Certification', ds: '' },
      { name: 'Carbon Offset Option', ds: 'techStack.detectedApps' },
      { name: 'Recycling Program', ds: '' },
      { name: 'Ethical Sourcing Disclosure', ds: 'pages[].handle' },
    ] as const).map((f, i) => ({
      featureId: `SUS-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Sustainability & Ethics',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.ds ? (f.ds.includes('pages') ? `Can detect ${f.name.toLowerCase()} page via pages API handle matching.` : `Can detect ${f.name.toLowerCase()} apps via tech stack.`) : `${f.name} is an operational/physical practice. Cannot be verified via Shopify Admin API.`,
        confidence: (f.ds ? 'medium' : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: `GA4 cannot assess ${f.name.toLowerCase()}.`, confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : 'Manual review',
    })),

    // ============================================================
    // TRUST & CREDIBILITY (TRU-001 to TRU-015) - 15 features
    // ============================================================
    ...([
      { name: 'Trust Badges Displayed', ds: 'techStack.detectedApps' },
      { name: 'SSL Certificate Visible', ds: 'platform_default' },
      { name: 'Customer Reviews Visible', ds: 'techStack.appsByCategory.reviews' },
      { name: 'Money-Back Guarantee', ds: 'pages[].handle, pages[].body_html' },
      { name: 'Secure Payment Icons', ds: '' },
      { name: 'Contact Information Visible', ds: 'pages[].handle' },
      { name: 'Physical Address Displayed', ds: '' },
      { name: 'Social Media Presence', ds: '' },
      { name: 'Press/Media Mentions', ds: '' },
      { name: 'Industry Certifications', ds: '' },
      { name: 'Customer Testimonials', ds: '' },
      { name: 'Team/About Page', ds: 'pages[].handle' },
      { name: 'Years in Business', ds: '' },
      { name: 'Warranty Information', ds: 'pages[].handle' },
      { name: 'Professional Design Quality', ds: '' },
    ] as const).map((f, i) => ({
      featureId: `TRU-${String(i + 1).padStart(3, '0')}`, featureName: f.name, sectorName: 'Trust & Credibility',
      shopify: {
        canAutoScore: !!f.ds,
        currentlyScored: false,
        dataSource: f.ds,
        reason: f.ds
          ? (f.ds === 'platform_default' ? 'Shopify provides this by default.'
            : f.ds.includes('reviews') ? `Can detect ${f.name.toLowerCase()} via review app tech stack.`
            : f.ds.includes('pages') ? `Can detect ${f.name.toLowerCase()} via pages API handle/content matching.`
            : `Can detect via tech stack analysis.`)
          : `${f.name} requires visual/manual inspection. Not detectable via Shopify Admin API.`,
        confidence: (f.ds ? (f.ds === 'platform_default' ? 'high' : 'medium') : 'n/a') as 'high' | 'medium' | 'low' | 'n/a',
      },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: `GA4 cannot assess ${f.name.toLowerCase()}.`, confidence: 'n/a' as const },
      alternativeMethod: f.ds ? '' : (f.name.includes('Design') || f.name.includes('Icons') || f.name.includes('Social') ? 'Frontend crawl' : 'Manual review'),
    })),

    // ============================================================
    // I18N EXTENDED (I18-010 to I18-015) - 6 features
    // ============================================================
    {
      featureId: 'I18-010', featureName: 'DDP (Delivered Duty Paid)', sectorName: 'Internationalization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'DDP is an operational policy decision. Shopify Admin API does not expose duty/tax payment configuration.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine DDP configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'I18-011', featureName: 'Local Customer Support', sectorName: 'Internationalization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Local customer support is an operational decision. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine local support availability.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'I18-012', featureName: 'Regional Warehouses/Fulfillment', sectorName: 'Internationalization',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'locations[]', reason: 'Can detect multi-country fulfillment locations via locations API with country data.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine warehouse locations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'I18-013', featureName: 'Local Returns Address', sectorName: 'Internationalization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Local returns address is an operational policy. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine returns address configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'I18-014', featureName: 'Cultural Adaptation', sectorName: 'Internationalization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Cultural adaptation is a visual/content decision. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess cultural adaptation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'I18-015', featureName: 'Market-Specific Domains', sectorName: 'Internationalization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Market-specific domains are DNS configuration. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine domain configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // LEG EXTENDED (LEG-011) - 1 feature
    // ============================================================
    {
      featureId: 'LEG-011', featureName: 'POPIA Compliance (SA)', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'POPIA compliance requires legal assessment. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess legal compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // MERCHANDISING EXTENDED (MER-022 to MER-032) - 11 features
    // ============================================================
    {
      featureId: 'MER-022', featureName: 'Filtering/Faceted Navigation', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.search', reason: 'Detectable via search/filtering apps in tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect filtering UI elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'MER-023', featureName: 'Sorting Options', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify includes sorting options by default on collection pages.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect sorting UI elements.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-024', featureName: 'Products Per Page Options', sectorName: 'Merchandising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Products per page is a theme UI setting. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect pagination UI elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'MER-025', featureName: 'Grid/List View Toggle', sectorName: 'Merchandising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Grid/list toggle is a theme UI feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect view toggle UI elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'MER-026', featureName: 'New Product Badges', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'products[].tags, products[].created_at', reason: 'Can detect new product badges via product tags and creation dates.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect product badge UI elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'MER-027', featureName: 'Bestseller Badges', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'products[].tags', reason: 'Can detect bestseller badges via product tags analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect product badge UI elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'MER-028', featureName: 'Sale/Discount Badges', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'products[].variants[].compare_at_price', reason: 'Can detect sale badges via compare_at_price being set on product variants.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect sale badge UI elements.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'MER-029', featureName: '360° Product View', sectorName: 'Merchandising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: '360° product view is a frontend feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect 360° view features.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'MER-030', featureName: 'AR/Virtual Try-On', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect AR/virtual try-on via tech stack app detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect AR features.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'MER-031', featureName: 'Product Configurator', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect product configurator apps via tech stack detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect configurator features.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'MER-032', featureName: 'Gift Cards Available', sectorName: 'Merchandising',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'products[].product_type', reason: 'Can detect gift cards via product data with gift_card product type.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine gift card availability.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },

    // ============================================================
    // OFFERS & INCENTIVES (OFR-001 to OFR-008) - 8 features
    // ============================================================
    {
      featureId: 'OFR-001', featureName: 'First Purchase Discount', sectorName: 'Offers & Incentives',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.popup_conversion', reason: 'Detectable via popup/discount apps in tech stack that offer first purchase discounts.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect discount popup configurations.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'OFR-002', featureName: 'Loyalty Rewards', sectorName: 'Offers & Incentives',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.loyalty_rewards', reason: 'Detectable via loyalty/rewards apps in tech stack analysis.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect loyalty program configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'OFR-003', featureName: 'Referral Incentives', sectorName: 'Offers & Incentives',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.loyalty_rewards', reason: 'Detectable via loyalty/referral apps in tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect referral program configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OFR-004', featureName: 'Seasonal Promotions', sectorName: 'Offers & Incentives',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Seasonal promotions are time-specific campaigns. Not reliably detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine promotional campaign scheduling.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OFR-005', featureName: 'Bundle Deals', sectorName: 'Offers & Incentives',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Detectable via bundle apps in tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect bundle deal configurations.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'OFR-006', featureName: 'Volume Discounts', sectorName: 'Offers & Incentives',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Detectable via discount/volume pricing apps in tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect volume discount configurations.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'OFR-007', featureName: 'Flash Sales', sectorName: 'Offers & Incentives',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Flash sales are time-specific events. Not reliably detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine flash sale scheduling.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OFR-008', featureName: 'Exclusive Member Offers', sectorName: 'Offers & Incentives',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Exclusive member offers are operational decisions. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect member-only offers.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // OMNICHANNEL (OMN-001 to OMN-014) - 14 features
    // ============================================================
    {
      featureId: 'OMN-001', featureName: 'Unified Customer Profile', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'customers API', reason: 'Can detect unified customer profiles via Shopify customer data API.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess customer profile unification.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-002', featureName: 'Buy Online Pickup In Store', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'locations[]', reason: 'Can detect BOPIS capability via active locations with pickup enabled.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect BOPIS availability.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-003', featureName: 'Ship from Store', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'locations[]', reason: 'Can detect ship-from-store capability via multiple active fulfillment locations.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect fulfillment configurations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-004', featureName: 'Return to Store', sectorName: 'Omnichannel',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Return to store is an operational policy. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect return policies.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-005', featureName: 'In-Store Inventory Visibility', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'inventoryLevels[]', reason: 'Can detect multi-location inventory visibility via inventory levels API across multiple locations.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect inventory visibility features.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-006', featureName: 'Store Locator', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'locations[]', reason: 'Can infer store locator from multiple active retail locations.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect store locator features.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'OMN-007', featureName: 'Endless Aisle', sectorName: 'Omnichannel',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Endless aisle requires POS integration. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect POS integration features.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-008', featureName: 'Mobile App', sectorName: 'Omnichannel',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Mobile app is an external platform. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect mobile app existence.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-009', featureName: 'Push Notifications', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect push notification apps via tech stack detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect push notification configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'OMN-010', featureName: 'Social Commerce', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect social commerce apps via tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect social commerce integration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-011', featureName: 'Marketplace Integration', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect marketplace integration apps via tech stack detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect marketplace integrations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-012', featureName: 'Google Shopping Integration', sectorName: 'Omnichannel',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect Google Shopping integration via tech stack detection.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect Google Shopping feed configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-013', featureName: 'Cross-Channel Cart', sectorName: 'Omnichannel',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Cross-channel cart requires multi-platform integration. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect cross-channel cart features.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'OMN-014', featureName: 'Consistent Pricing Across Channels', sectorName: 'Omnichannel',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Consistent pricing requires multi-platform comparison. Not detectable via Shopify Admin API alone.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot compare pricing across channels.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // PAID ADVERTISING EXTENDED (PAD-011 to PAD-022) - 12 features
    // ============================================================
    {
      featureId: 'PAD-011', featureName: 'Influencer Tracking', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Influencer tracking is managed on external platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'utm_parameters', reason: 'Can detect influencer tracking via UTM parameter usage in GA4 campaign data.', confidence: 'medium' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-012', featureName: 'UTM Parameter Usage', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'UTM parameters are URL-based tracking. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'campaign_data', reason: 'Can detect UTM parameter usage via GA4 campaign and source/medium data.', confidence: 'high' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'PAD-013', featureName: 'Landing Page Optimization', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Landing page optimization requires page performance analysis. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'landing_page_performance', reason: 'Can assess landing page optimization via GA4 landing page performance metrics.', confidence: 'medium' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PAD-014', featureName: 'Ad Creative Testing', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Ad creative testing is managed on ad platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess ad creative testing strategies.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-015', featureName: 'Audience Segmentation', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Audience segmentation is managed on ad platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'audience_data', reason: 'Can assess audience segmentation via GA4 audience data and user properties.', confidence: 'medium' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-016', featureName: 'Lookalike Audiences', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Lookalike audiences are configured on ad platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect lookalike audience configurations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-017', featureName: 'Budget Allocation Strategy', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Budget allocation is an ad platform strategy. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess budget allocation strategies.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-018', featureName: 'ROAS Tracking', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'ROAS tracking requires ad spend data. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'revenue_cost_data', reason: 'Can assess ROAS tracking via GA4 revenue and cost data integration.', confidence: 'medium' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-019', featureName: 'Cross-Channel Attribution', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Cross-channel attribution requires multi-platform data. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'attribution_models', reason: 'Can assess cross-channel attribution via GA4 attribution model data.', confidence: 'medium' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-020', featureName: 'Bid Strategy Optimization', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Bid strategy is managed on ad platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess bid strategy optimization.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-021', featureName: 'Ad Frequency Management', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Ad frequency is managed on ad platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess ad frequency management.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-022', featureName: 'Campaign Structure Best Practices', sectorName: 'Paid Advertising',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Campaign structure is managed on ad platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess campaign structure practices.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // PERFORMANCE EXTENDED (PRF-009 to PRF-014) - 6 features
    // ============================================================
    {
      featureId: 'PRF-009', featureName: 'Async/Defer Scripts', sectorName: 'Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Async/defer script usage requires HTML inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect script loading strategies.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'PRF-010', featureName: 'Preload Key Resources', sectorName: 'Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Resource preloading requires HTML inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect resource preloading configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'PRF-011', featureName: 'Font Display Swap', sectorName: 'Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Font display swap requires CSS inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect font loading strategies.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'PRF-012', featureName: 'Limited Third-Party Scripts', sectorName: 'Performance',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.totalAppsDetected', reason: 'Can assess third-party script count via total apps detected in tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot count third-party scripts.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'PRF-013', featureName: 'Mobile Performance Parity', sectorName: 'Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Mobile performance parity requires device-specific performance testing. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'device_performance', reason: 'Can assess mobile vs desktop performance parity via GA4 device performance data.', confidence: 'medium' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'PRF-014', featureName: 'PageSpeed Score 75+', sectorName: 'Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'PageSpeed score requires external API testing. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine PageSpeed scores.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },

    // ============================================================
    // RETENTION EXTENDED (RET-017 to RET-019) - 3 features
    // ============================================================
    {
      featureId: 'RET-017', featureName: 'Email A/B Testing', sectorName: 'Retention & Email',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.email_marketing', reason: 'Can detect advanced email marketing apps with A/B testing capability via tech stack analysis.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect email A/B testing configurations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'RET-018', featureName: 'Exit Intent Popup', sectorName: 'Retention & Email',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.popup_conversion', reason: 'Detectable via popup/conversion apps in tech stack analysis.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect exit intent popups.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'RET-019', featureName: 'Customer Review Requests', sectorName: 'Retention & Email',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.reviews', reason: 'Can detect review request apps via tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect review request configurations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // SOCIAL PROOF & REVIEWS (REV-001 to REV-018) - 18 features
    // ============================================================
    {
      featureId: 'REV-001', featureName: 'Product Reviews Displayed', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.reviews', reason: 'Detectable via review apps in tech stack analysis.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect review display elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-002', featureName: 'Star Ratings Visible', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.reviews', reason: 'Detectable via review apps that include star rating widgets.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect star rating UI elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-003', featureName: 'Review Photos/Video', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.reviews', reason: 'Can detect review apps with photo/video capability via tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect review media features.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-004', featureName: 'Verified Purchase Badge', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.reviews', reason: 'Can detect review apps that support verified purchase badges.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect verified purchase badges.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-005', featureName: 'Review Moderation', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.reviews', reason: 'Can detect review apps with moderation capability via tech stack analysis.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect review moderation features.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'REV-006', featureName: 'Review Incentives', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Review incentives are an operational policy. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect review incentive programs.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'REV-007', featureName: 'Review Response Rate', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Review response rate is an operational metric. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot measure review response rates.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'REV-008', featureName: 'Q&A Section', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect Q&A apps via tech stack detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect Q&A section features.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-009', featureName: 'Testimonials Page', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'pages[]', reason: 'Can detect testimonials pages via pages API handle/content matching.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect testimonial page content.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-010', featureName: 'Trust Badges', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect trust badge apps via tech stack detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect trust badge UI elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-011', featureName: 'Press/Media Mentions', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'pages[]', reason: 'Can detect press/media pages via pages API handle/content matching.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect press mention content.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-012', featureName: 'Certifications/Awards', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Certifications and awards require manual verification. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect certifications or awards.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'REV-013', featureName: 'User-Generated Content', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.social_proof', reason: 'Can detect UGC via social proof and review apps in tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect UGC features.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-014', featureName: 'Influencer Endorsements', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Influencer endorsements are external partnerships. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect influencer endorsement content.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'REV-015', featureName: 'Real-Time Sales Notifications', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.social_proof', reason: 'Detectable via social proof apps that display real-time sales notifications.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect sales notification popups.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-016', featureName: 'Customer Count/Stats', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'metrics.totalCustomers', reason: 'Can detect customer count via Shopify metrics data.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot provide customer count statistics.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-017', featureName: 'Case Studies', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'pages[]', reason: 'Can detect case study pages via pages API handle/content matching.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect case study content.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'REV-018', featureName: 'Review Schema Markup', sectorName: 'Social Proof & Reviews',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Review schema markup requires HTML inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect schema markup.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },

    // ============================================================
    // SEO EXTENDED (SEO-021 to SEO-028) - 8 features
    // ============================================================
    {
      featureId: 'SEO-021', featureName: 'Blog/Content Section', sectorName: 'SEO',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'blogs[], articles[]', reason: 'Can detect blog/content sections via Shopify blogs and articles API.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect blog section configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SEO-022', featureName: 'FAQ Schema', sectorName: 'SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'FAQ schema is HTML markup. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect schema markup.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-023', featureName: 'Review Aggregate Schema', sectorName: 'SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Review aggregate schema is HTML markup. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect schema markup.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-024', featureName: 'Video Schema', sectorName: 'SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Video schema is HTML markup. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect schema markup.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-025', featureName: 'Local Business Schema', sectorName: 'SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Local business schema is HTML markup. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect schema markup.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEO-026', featureName: 'Index Coverage (GSC)', sectorName: 'SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Index coverage requires Google Search Console data. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot provide Search Console index coverage data.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEO-027', featureName: 'Core Web Vitals Pass', sectorName: 'SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require performance testing. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine Core Web Vitals pass status.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'SEO-028', featureName: 'Keyword Optimization', sectorName: 'SEO',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Keyword optimization requires SEO analysis. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess keyword optimization quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // SOCIAL MEDIA EXTENDED (SOC-011 to SOC-019) - 9 features
    // ============================================================
    {
      featureId: 'SOC-011', featureName: 'Hashtag Campaign', sectorName: 'Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Hashtag campaigns are managed on social platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect hashtag campaign activity.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-012', featureName: 'Social Content Calendar', sectorName: 'Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social content calendars are internal planning tools. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect content calendar usage.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-013', featureName: 'Community Engagement Rate', sectorName: 'Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Community engagement is measured on social platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot measure social engagement rates.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-014', featureName: 'Social Response Time', sectorName: 'Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social response time is measured on social platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot measure social response times.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-015', featureName: 'Brand Mentions Monitoring', sectorName: 'Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Brand mentions monitoring requires social listening tools. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot monitor brand mentions.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-016', featureName: 'Social Contests/Giveaways', sectorName: 'Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social contests are managed on social platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect social contest activity.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-017', featureName: 'Video Content Strategy', sectorName: 'Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Video content strategy is an internal planning decision. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess video content strategy.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-018', featureName: 'Social Storefront', sectorName: 'Social Media',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect social commerce apps via tech stack detection for social storefront integration.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect social storefront configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-019', featureName: 'Audience Growth Rate', sectorName: 'Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Audience growth rate is measured on social platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot measure social audience growth.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // SERVER & CDN (SRV-001 to SRV-015) - 15 features
    // ============================================================
    {
      featureId: 'SRV-001', featureName: 'CDN Enabled', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify uses Fastly CDN by default for all stores. Platform default feature.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect CDN configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-002', featureName: 'HTTPS/SSL Certificate', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'All Shopify stores have SSL certificates by default. Platform default feature.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect SSL certificate status.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-003', featureName: 'HTTP/2 or HTTP/3', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify supports HTTP/2 by default via its CDN infrastructure.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect HTTP protocol version.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'SRV-004', featureName: 'Gzip/Brotli Compression', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify enables compression by default via its CDN infrastructure.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect compression configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'SRV-005', featureName: 'Cache Headers Configured', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify configures cache headers by default via its CDN infrastructure.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect cache header configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'SRV-006', featureName: 'WAF (Web Application Firewall)', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify provides WAF protection by default for all stores.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect WAF configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-007', featureName: 'DDoS Protection', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify provides DDoS protection by default for all stores.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect DDoS protection.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-008', featureName: 'Bot Protection', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify provides bot protection by default for all stores.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect bot protection.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-009', featureName: 'Server Location Optimized', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify uses global CDN with optimized server locations by default.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess server location optimization.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-010', featureName: 'Uptime SLA 99.9%+', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify guarantees 99.9%+ uptime as a platform default.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify uptime SLA compliance.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-011', featureName: 'Auto-Scaling Available', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify provides auto-scaling by default as a managed platform.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect auto-scaling configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-012', featureName: 'Backup System', sectorName: 'Server & CDN',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'platform_default', reason: 'Shopify provides backup systems by default as a managed platform.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect backup system configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SRV-013', featureName: 'TTFB Under 200ms', sectorName: 'Server & CDN',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'TTFB requires performance testing. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot measure TTFB directly.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'SRV-014', featureName: 'IPv6 Support', sectorName: 'Server & CDN',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'IPv6 support requires network configuration testing. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect IPv6 support.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRV-015', featureName: 'DNS Optimization', sectorName: 'Server & CDN',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'DNS optimization requires DNS check. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess DNS optimization.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // CUSTOMER SUPPORT (SUP-001 to SUP-009) - 9 features
    // ============================================================
    {
      featureId: 'SUP-001', featureName: 'Live Chat Available', sectorName: 'Customer Support',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.chat_support', reason: 'Detectable via chat support apps in tech stack analysis.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect live chat availability.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUP-002', featureName: 'Support Email Visible', sectorName: 'Customer Support',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.email, pages[]', reason: 'Can detect support email via shop email and pages API content analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect support email visibility.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUP-003', featureName: 'Phone Support Available', sectorName: 'Customer Support',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.phone, pages[]', reason: 'Can detect phone support via shop phone and pages API content analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect phone support availability.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUP-004', featureName: 'Help Center/Knowledge Base', sectorName: 'Customer Support',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'pages[]', reason: 'Can detect help/support pages via pages API handle/content matching.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect help center existence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUP-005', featureName: 'Contact Form', sectorName: 'Customer Support',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'pages[]', reason: 'Can detect contact page via pages API handle matching.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect contact form presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUP-006', featureName: 'Support Hours Clear', sectorName: 'Customer Support',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Support hours clarity requires content inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect support hours display.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUP-007', featureName: 'Response Time Promise', sectorName: 'Customer Support',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Response time promise is a policy check. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect response time promises.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUP-008', featureName: 'AI Chatbot', sectorName: 'Customer Support',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.chat_support', reason: 'Can detect AI chatbot apps via chat support tech stack analysis.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect AI chatbot presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUP-009', featureName: 'Social Media Support', sectorName: 'Customer Support',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social media support is managed on external platforms. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect social media support channels.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // SUSTAINABILITY EXTENDED (SUS-009 to SUS-012) - 4 features
    // ============================================================
    {
      featureId: 'SUS-009', featureName: 'Supply Chain Transparency', sectorName: 'Sustainability',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Supply chain transparency is an operational decision. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess supply chain transparency.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUS-010', featureName: 'Charitable Giving/Donations', sectorName: 'Sustainability',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect charitable giving/donation apps via tech stack detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect donation program configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUS-011', featureName: 'Second-Hand/Resale Program', sectorName: 'Sustainability',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Second-hand/resale programs are business model decisions. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect resale program existence.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUS-012', featureName: 'Sustainability Certifications', sectorName: 'Sustainability',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability certifications require manual verification. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify sustainability certifications.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // UX & DESIGN (UX-001 to UX-021) - 21 features
    // ============================================================
    {
      featureId: 'UX-001', featureName: 'Mobile Responsive Design', sectorName: 'UX & Design',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'themes[]', reason: 'Can detect responsive design via modern Shopify themes which are responsive by default.', confidence: 'medium' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'device_breakdown', reason: 'Can assess mobile responsiveness via GA4 device breakdown and bounce rate data.', confidence: 'medium' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'UX-002', featureName: 'Navigation Intuitive', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Navigation intuitiveness requires visual inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess navigation intuitiveness.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-003', featureName: 'Visual Hierarchy Clear', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Visual hierarchy requires visual inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess visual hierarchy.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-004', featureName: 'CTA Buttons Visible', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CTA button visibility requires visual inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CTA button visibility.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-005', featureName: 'Consistent Branding', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Consistent branding requires visual inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess branding consistency.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-006', featureName: 'White Space Usage', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'White space usage requires visual inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess white space usage.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-007', featureName: 'Typography Readability', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Typography readability requires visual inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess typography readability.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-008', featureName: 'Color Contrast Adequate', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Color contrast requires visual inspection. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess color contrast.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-009', featureName: 'Loading Indicators', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Loading indicators are frontend behavior. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect loading indicator implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-010', featureName: 'Error States Clear', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Error state clarity is frontend behavior. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess error state UI quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-011', featureName: 'Success Confirmations', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Success confirmations are frontend behavior. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect success confirmation UI.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-012', featureName: 'Sticky Header/Cart', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sticky header/cart is a theme feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect sticky header implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-013', featureName: 'Mega Menu (if complex catalog)', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Mega menu is a theme feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect mega menu implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-014', featureName: 'Footer Navigation', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Footer navigation is a theme feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect footer navigation structure.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-015', featureName: 'Breadcrumbs', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Breadcrumbs are a theme feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect breadcrumb implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-016', featureName: 'Back to Top Button', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Back to top button is a theme feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect back to top button.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-017', featureName: 'Skeleton Loading', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Skeleton loading is a frontend pattern. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect skeleton loading pattern.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-018', featureName: 'Infinite Scroll / Pagination', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Infinite scroll/pagination is a theme feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect scroll/pagination pattern.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-019', featureName: 'Recently Viewed', sectorName: 'UX & Design',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect recently viewed product apps via tech stack detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect recently viewed feature.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-020', featureName: 'Announcement Bar', sectorName: 'UX & Design',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Announcement bar is a theme feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect announcement bar.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'UX-021', featureName: 'Cookie Consent UX', sectorName: 'UX & Design',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.detectedApps', reason: 'Can detect cookie consent apps via tech stack detection.', confidence: 'low' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect cookie consent implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },

    // ============================================================
    // VOICE COMMERCE (VOC-001 to VOC-008) - 8 features
    // ============================================================
    {
      featureId: 'VOC-001', featureName: 'Voice Search Optimization', sectorName: 'Voice Commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Voice search optimization is a frontend/SEO concern. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess voice search optimization.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'VOC-002', featureName: 'Alexa Skill', sectorName: 'Voice Commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Alexa Skills are external platform integrations. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect Alexa Skill existence.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'VOC-003', featureName: 'Google Assistant Action', sectorName: 'Voice Commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Google Assistant Actions are external platform integrations. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect Google Assistant Action existence.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'VOC-004', featureName: 'Voice Reordering', sectorName: 'Voice Commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Voice reordering is an external platform feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect voice reordering capability.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'VOC-005', featureName: 'FAQ Schema for Voice', sectorName: 'Voice Commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'FAQ schema for voice is HTML markup. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect FAQ schema markup.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'VOC-006', featureName: 'Conversational Content', sectorName: 'Voice Commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Conversational content requires content analysis. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess content conversational quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'VOC-007', featureName: 'Long-Tail Voice Keywords', sectorName: 'Voice Commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Long-tail voice keywords require SEO analysis. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess keyword optimization for voice.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'VOC-008', featureName: 'Voice Order Tracking', sectorName: 'Voice Commerce',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Voice order tracking is an external platform feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect voice order tracking capability.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // ACCESSIBILITY (WCAG 2.1 AA) (A11Y-001 to A11Y-018) - 18 features
    // ============================================================
    {
      featureId: 'A11Y-001', featureName: 'Alt Text on Images', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Alt text on images is an HTML/accessibility attribute. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect alt text on images.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'A11Y-002', featureName: 'Keyboard Navigation', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-003', featureName: 'Color Contrast Ratio', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Color contrast ratio is an HTML/accessibility attribute. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect color contrast ratio.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'A11Y-004', featureName: 'Focus Indicators', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-005', featureName: 'Form Labels', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Form labels is an HTML/accessibility attribute. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect form labels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'A11Y-006', featureName: 'Error Identification', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-007', featureName: 'Skip Links', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Skip links is an HTML/accessibility attribute. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect skip links.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'A11Y-008', featureName: 'Heading Hierarchy', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Heading hierarchy is an HTML/accessibility attribute. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect heading hierarchy.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'A11Y-009', featureName: 'Link Purpose Clear', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-010', featureName: 'Language Attribute', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Language attribute is an HTML/accessibility attribute. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect language attribute.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'A11Y-011', featureName: 'ARIA Labels', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'ARIA labels is an HTML/accessibility attribute. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect aria labels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'A11Y-012', featureName: 'Video Captions', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-013', featureName: 'Audio Descriptions', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-014', featureName: 'Text Resize Support', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-015', featureName: 'Consistent Navigation', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Consistent navigation is an HTML/accessibility attribute. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect consistent navigation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'A11Y-016', featureName: 'No Auto-Play Media', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-017', featureName: 'Accessibility Statement', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'A11Y-018', featureName: 'Accessibility Widget', sectorName: 'Accessibility (WCAG 2.1 AA)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Accessibility compliance requires specialized testing tools.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess accessibility compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // AI & MACHINE LEARNING (AI-001 to AI-018) - 18 features
    // ============================================================
    {
      featureId: 'AI-001', featureName: 'AI Product Recommendations', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI product recommendations can sometimes be detected via app/script detection but requires frontend analysis.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect ai product recommendations implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'AI-002', featureName: 'AI-Powered Search', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI-powered search can sometimes be detected via app/script detection but requires frontend analysis.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect ai-powered search implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'AI-003', featureName: 'Personalized Content', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-004', featureName: 'AI Chatbot', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI chatbot can be detected via frontend script/widget detection.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect AI chatbot presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'AI-005', featureName: 'Predictive Analytics', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-006', featureName: 'Dynamic Pricing', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-007', featureName: 'Visual Search', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-008', featureName: 'Size Recommendation AI', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-009', featureName: 'Fraud Detection AI', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-010', featureName: 'Email Send Time Optimization', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-011', featureName: 'AI-Generated Product Descriptions', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-012', featureName: 'Sentiment Analysis (Reviews)', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-013', featureName: 'Churn Prediction', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-014', featureName: 'Customer Segmentation AI', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-015', featureName: 'Automated Merchandising', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-016', featureName: 'Voice Commerce Ready', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-017', featureName: 'AR/Virtual Try-On', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'AI-018', featureName: 'AI Image Tagging', sectorName: 'AI & Machine Learning',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'AI/ML capabilities require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess AI/ML feature implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // API & INTEGRATIONS (API-001 to API-010) - 10 features
    // ============================================================
    {
      featureId: 'API-001', featureName: 'Headless Commerce Ready', sectorName: 'API & Integrations',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.plan_name, storefront_api', reason: 'Headless commerce readiness can be inferred from Shopify plan level and Storefront API availability.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine headless commerce capability.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'API-002', featureName: 'ERP Integration', sectorName: 'API & Integrations',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Integration configuration requires manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect system integration configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'API-003', featureName: 'Inventory Management Integration', sectorName: 'API & Integrations',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Integration configuration requires manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect system integration configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'API-004', featureName: 'Accounting Integration', sectorName: 'API & Integrations',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Integration configuration requires manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect system integration configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'API-005', featureName: 'Shipping Integration', sectorName: 'API & Integrations',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.shipping', reason: 'Shipping integrations detectable via installed shipping apps and carrier services.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect shipping integration configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'API-006', featureName: 'Marketing Automation Integration', sectorName: 'API & Integrations',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Integration configuration requires manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect system integration configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'API-007', featureName: 'CRM Integration', sectorName: 'API & Integrations',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Integration configuration requires manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect system integration configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'API-008', featureName: 'PIM Integration', sectorName: 'API & Integrations',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Integration configuration requires manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect system integration configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'API-009', featureName: 'Webhook Support', sectorName: 'API & Integrations',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'webhooks', reason: 'Webhook subscriptions can be listed via Shopify Admin API webhooks endpoint.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect webhook configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'API-010', featureName: 'Zapier/Make Integration', sectorName: 'API & Integrations',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Integration configuration requires manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect system integration configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // BI & REPORTING (BI-001 to BI-013) - 13 features
    // ============================================================
    {
      featureId: 'BI-001', featureName: 'Daily Sales Dashboard', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.analytics, orders', reason: 'Daily sales data available via Shopify analytics and order data.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 provides limited daily sales data without ecommerce setup.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'BI-002', featureName: 'Revenue Tracking', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.analytics, orders', reason: 'Revenue data available via Shopify analytics and order data.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 provides limited revenue data without ecommerce setup.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'BI-003', featureName: 'AOV Tracking', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.analytics, orders', reason: 'AOV data available via Shopify analytics and order data.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 provides limited aov data without ecommerce setup.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'BI-004', featureName: 'Conversion Rate Tracking', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.analytics, orders', reason: 'Conversion rate data available via Shopify analytics and order data.', confidence: 'medium' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'analytics_reports', reason: 'Conversion rate tracking available via GA4 reports.', confidence: 'medium' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'BI-005', featureName: 'Traffic Source Analysis', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.analytics, orders', reason: 'Traffic sources data available via Shopify analytics and order data.', confidence: 'medium' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'analytics_reports', reason: 'Traffic sources tracking available via GA4 reports.', confidence: 'medium' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'BI-006', featureName: 'Product Performance', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.analytics, orders', reason: 'Product performance data available via Shopify analytics and order data.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 provides limited product performance data without ecommerce setup.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'BI-007', featureName: 'Customer LTV Reporting', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced reporting features require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess reporting tool configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'BI-008', featureName: 'Cohort Analysis', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced reporting features require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess reporting tool configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'BI-009', featureName: 'Margin Reporting', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced reporting features require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess reporting tool configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'BI-010', featureName: 'Inventory Reporting', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced reporting features require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess reporting tool configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'BI-011', featureName: 'Google Looker Studio', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Looker Studio integration requires BuiltWith/frontend detection.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect Looker Studio integration.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'BI-012', featureName: 'Custom Reporting', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced reporting features require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess reporting tool configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'BI-013', featureName: 'Automated Reports', sectorName: 'BI & Reporting',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced reporting features require manual platform assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess reporting tool configuration.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // CONVERSION RATE OPTIMIZATION (CRO-001 to CRO-020) - 20 features
    // ============================================================
    {
      featureId: 'CRO-001', featureName: 'A/B Testing Platform', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'A/B testing platform detectable via BuiltWith technology analysis. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect CRO tool installations.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-002', featureName: 'Heatmap Analysis', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Heatmap tool detectable via BuiltWith technology analysis. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect CRO tool installations.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-003', featureName: 'Session Recordings', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Session recording tool detectable via BuiltWith technology analysis. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect CRO tool installations.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-004', featureName: 'Funnel Analysis', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Funnel analysis requires analytics platform review.', confidence: 'n/a' as const },
      ga4: { canAutoScore: true, currentlyScored: false, dataSource: 'funnel_exploration', reason: 'GA4 funnel exploration reports can provide funnel analysis data.', confidence: 'medium' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'CRO-005', featureName: 'Form Analytics', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CRO strategy requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRO implementation quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRO-006', featureName: 'Exit Intent Popups', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Exit intent popups is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-007', featureName: 'Urgency/Scarcity Elements', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Urgency/scarcity elements is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-008', featureName: 'Social Proof Notifications', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social proof notifications is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-009', featureName: 'Announcement Bar', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Announcement bar is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-010', featureName: 'Sticky Add-to-Cart', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sticky add-to-cart is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-011', featureName: 'Cart Drawer/Slide-Out', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Cart drawer/slide-out is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-012', featureName: 'Progress Bar to Free Shipping', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Progress bar to free shipping is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-013', featureName: 'Trust Badges Placement', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Trust badges placement is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-014', featureName: 'Value Proposition Clear', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CRO strategy requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRO implementation quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRO-015', featureName: 'CTA Button Optimization', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CTA button optimization is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect frontend CRO elements.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'CRO-016', featureName: 'Above-the-Fold Optimization', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CRO strategy requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRO implementation quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRO-017', featureName: 'Mobile Conversion Focus', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CRO strategy requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRO implementation quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRO-018', featureName: 'Checkout Optimization', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CRO strategy requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRO implementation quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRO-019', featureName: 'Error Recovery UX', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CRO strategy requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRO implementation quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRO-020', featureName: 'CRO Roadmap/Process', sectorName: 'Conversion Rate Optimization',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CRO strategy requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRO implementation quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // CORE WEB VITALS (CWV-001 to CWV-012) - 12 features
    // ============================================================
    {
      featureId: 'CWV-001', featureName: 'LCP (Largest Contentful Paint)', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-002', featureName: 'INP (Interaction to Next Paint)', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-003', featureName: 'CLS (Cumulative Layout Shift)', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-004', featureName: 'TTFB (Time to First Byte)', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-005', featureName: 'FCP (First Contentful Paint)', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-006', featureName: 'TBT (Total Blocking Time)', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-007', featureName: 'Speed Index', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-008', featureName: 'Mobile CWV Pass Rate', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-009', featureName: 'Desktop CWV Pass Rate', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-010', featureName: 'Real User Metrics (CrUX)', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-011', featureName: 'Performance Monitoring Active', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'CWV-012', featureName: 'Performance Budget Defined', sectorName: 'Core Web Vitals',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Core Web Vitals require real browser measurement. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure Core Web Vitals metrics.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },

    // ============================================================
    // CRM & EMAIL MARKETING (CRM-004 to CRM-008) - 5 features
    // ============================================================
    {
      featureId: 'CRM-004', featureName: 'Customer Segmentation', sectorName: 'CRM & Email Marketing',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced CRM features require manual review of CRM platform configuration.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRM platform capabilities.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRM-005', featureName: 'RFM Analysis', sectorName: 'CRM & Email Marketing',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced CRM features require manual review of CRM platform configuration.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRM platform capabilities.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRM-006', featureName: 'Customer LTV Tracking', sectorName: 'CRM & Email Marketing',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced CRM features require manual review of CRM platform configuration.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRM platform capabilities.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRM-007', featureName: 'Churn Prediction', sectorName: 'CRM & Email Marketing',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced CRM features require manual review of CRM platform configuration.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRM platform capabilities.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'CRM-008', featureName: 'Omnichannel Profiles', sectorName: 'CRM & Email Marketing',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced CRM features require manual review of CRM platform configuration.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess CRM platform capabilities.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // INTERNATIONALIZATION (I18N) (I18-001 to I18-009) - 9 features
    // ============================================================
    {
      featureId: 'I18-001', featureName: 'Multi-Currency Support', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.enabled_presentment_currencies', reason: 'Multi-currency support directly available from shop API enabled_presentment_currencies field.', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot determine currency configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'I18-002', featureName: 'Multi-Language Support', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Multi-language support requires frontend detection of language selector and hreflang tags.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect multi-language implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'I18-003', featureName: 'Local Payment Methods', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'techStack.appsByCategory.payments', reason: 'Local payment methods detectable via payment apps and Shopify Payments configuration.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect payment method availability.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'I18-004', featureName: 'Geo-IP Detection', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Internationalization feature requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess internationalization implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'I18-005', featureName: 'Country/Region Selector', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Internationalization feature requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess internationalization implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'I18-006', featureName: 'Hreflang Tags', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Hreflang tags are HTML meta elements detectable via frontend crawl.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect hreflang tag implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'I18-007', featureName: 'Localized Content', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Internationalization feature requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess internationalization implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'I18-008', featureName: 'International Shipping', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Internationalization feature requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess internationalization implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'I18-009', featureName: 'Duties & Taxes Calculator', sectorName: 'Internationalization (i18n)',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Internationalization feature requires manual assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess internationalization implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // INVENTORY MANAGEMENT (INV-004 to INV-005) - 2 features
    // ============================================================
    {
      featureId: 'INV-004', featureName: 'Pre-Order Capability', sectorName: 'Inventory Management',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'products[].variants', reason: 'Pre-order capability can be inferred from product templates and inventory policy settings.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect pre-order configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'INV-005', featureName: 'Backorder Handling', sectorName: 'Inventory Management',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'products[].variants.inventory_policy', reason: 'Backorder handling detectable via variant inventory_policy setting (continue vs deny).', confidence: 'high' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect inventory management settings.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },

    // ============================================================
    // LEGAL & COMPLIANCE (LEG-001 to LEG-010) - 10 features
    // ============================================================
    {
      featureId: 'LEG-001', featureName: 'Privacy Policy', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Privacy policy page presence detectable via frontend crawl of footer links.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect privacy policy page presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'LEG-002', featureName: 'Terms of Service', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Terms of service page presence detectable via frontend crawl of footer links.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect terms of service page presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'LEG-003', featureName: 'Cookie Consent Banner', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Cookie consent banner is a frontend UI element detectable via crawl or BuiltWith.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect cookie consent banner presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'LEG-004', featureName: 'GDPR Compliance', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Legal compliance requires manual review of policies and implementation.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess legal compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'LEG-005', featureName: 'CCPA Compliance', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Legal compliance requires manual review of policies and implementation.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess legal compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'LEG-006', featureName: 'ADA/Accessibility Statement', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Legal compliance requires manual review of policies and implementation.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess legal compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'LEG-007', featureName: 'Return/Refund Policy', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Legal compliance requires manual review of policies and implementation.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess legal compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'LEG-008', featureName: 'Shipping Policy', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Legal compliance requires manual review of policies and implementation.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess legal compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'LEG-009', featureName: 'PCI Compliance', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Legal compliance requires manual review of policies and implementation.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess legal compliance.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'LEG-010', featureName: 'SSL Certificate Valid', sectorName: 'Legal & Compliance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'SSL certificate validity requires frontend connection inspection.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify SSL certificate validity.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },

    // ============================================================
    // ORGANIC SOCIAL MEDIA (SOC-002 to SOC-010) - 9 features
    // ============================================================
    {
      featureId: 'SOC-002', featureName: 'Social Share Buttons', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social share buttons are frontend UI elements. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect social share button presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SOC-003', featureName: 'User-Generated Content (UGC)', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social media integration requires platform-specific assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess social media integration depth.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-004', featureName: 'Social Login', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social login is a frontend authentication feature. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect social login options.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SOC-005', featureName: 'Social Media Links', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social media links are frontend UI elements. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect social media link presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SOC-006', featureName: 'TikTok Integration', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social media integration requires platform-specific assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess social media integration depth.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-007', featureName: 'Pinterest Rich Pins', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social media integration requires platform-specific assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess social media integration depth.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-008', featureName: 'Facebook Shop Integration', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social media integration requires platform-specific assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess social media integration depth.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-009', featureName: 'Social Proof Notifications', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social media integration requires platform-specific assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess social media integration depth.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SOC-010', featureName: 'Influencer/Ambassador Program', sectorName: 'Organic Social Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Social media integration requires platform-specific assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess social media integration depth.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // PAID MEDIA (PAD-002 to PAD-010) - 9 features
    // ============================================================
    {
      featureId: 'PAD-002', featureName: 'Google Ads Integration', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Google Ads tracking requires frontend pixel detection. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party advertising pixels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PAD-003', featureName: 'Google Shopping Feed', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Google Shopping tracking requires frontend pixel detection. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party advertising pixels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PAD-004', featureName: 'Retargeting Campaigns Active', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Active retargeting campaigns require ad platform access to verify.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify active retargeting campaigns.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'PAD-005', featureName: 'Dynamic Product Ads (DPA)', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Dynamic Product Ads tracking requires frontend pixel detection. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party advertising pixels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PAD-006', featureName: 'TikTok Pixel', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'TikTok Pixel tracking requires frontend pixel detection. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party advertising pixels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PAD-007', featureName: 'Pinterest Tag', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Pinterest Tag tracking requires frontend pixel detection. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party advertising pixels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PAD-008', featureName: 'Snapchat Pixel', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Snapchat Pixel tracking requires frontend pixel detection. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party advertising pixels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PAD-009', featureName: 'Microsoft/Bing Ads', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Microsoft/Bing Ads tracking requires frontend pixel detection. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect third-party advertising pixels.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PAD-010', featureName: 'Affiliate Program', sectorName: 'Paid Media',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Affiliate program requires platform-specific detection.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect affiliate program presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // WEBSITE PERFORMANCE (PRF-002 to PRF-008) - 7 features
    // ============================================================
    {
      featureId: 'PRF-002', featureName: 'LCP (Largest Contentful Paint) <2.5s', sectorName: 'Website Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'LCP measurement requires real browser testing. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure LCP.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'PRF-003', featureName: 'FID/INP <100ms', sectorName: 'Website Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'FID/INP measurement requires real browser testing. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure FID/INP.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'PRF-004', featureName: 'CLS <0.1', sectorName: 'Website Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CLS measurement requires real browser testing. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 does not directly measure CLS.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'PRF-005', featureName: 'Image Optimization', sectorName: 'Website Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Image optimization is a frontend implementation detail. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect image optimization implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PRF-006', featureName: 'Lazy Loading Images', sectorName: 'Website Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Lazy loading is a frontend implementation detail. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect lazy loading implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PRF-007', featureName: 'Minified CSS/JS', sectorName: 'Website Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'CSS/JS minification is a frontend implementation detail. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect css/js minification implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'PRF-008', featureName: 'Critical CSS Inlined', sectorName: 'Website Performance',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Critical CSS inlining is a frontend optimization. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect CSS optimization strategies.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },

    // ============================================================
    // ADVANCED SECURITY & FRAUD (SEC-001 to SEC-015) - 15 features
    // ============================================================
    {
      featureId: 'SEC-001', featureName: 'SSL/TLS Certificate', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'SSL/TLS certificate verification requires frontend connection inspection.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot verify SSL certificate status.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SEC-002', featureName: 'PCI DSS Compliance', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-003', featureName: 'Fraud Detection System', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-004', featureName: '3D Secure / SCA', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.plan_name, payment_settings', reason: '3D Secure/SCA is a payment security feature configurable in Shopify Payments settings.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect 3D Secure/SCA configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SEC-005', featureName: 'Address Verification (AVS)', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.plan_name, payment_settings', reason: 'Address Verification (AVS) is a payment security feature configurable in Shopify Payments settings.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect Address Verification (AVS) configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SEC-006', featureName: 'CVV Verification', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: true, currentlyScored: false, dataSource: 'shop.plan_name, payment_settings', reason: 'CVV Verification is a payment security feature configurable in Shopify Payments settings.', confidence: 'medium' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect CVV Verification configuration.', confidence: 'n/a' as const },
      alternativeMethod: '',
    },
    {
      featureId: 'SEC-007', featureName: 'Bot Protection', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-008', featureName: 'WAF (Web Application Firewall)', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-009', featureName: 'DDoS Protection', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-010', featureName: 'Rate Limiting', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-011', featureName: 'Account Security (2FA)', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-012', featureName: 'Secure Headers', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Secure headers require HTTP response inspection. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot inspect HTTP security headers.', confidence: 'n/a' as const },
      alternativeMethod: 'PageSpeed API',
    },
    {
      featureId: 'SEC-013', featureName: 'Vulnerability Scanning', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-014', featureName: 'Chargeback Management', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SEC-015', featureName: 'Data Breach Response Plan', sectorName: 'Advanced Security & Fraud',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Security configuration requires specialized security assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess security implementations.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // WEBSITE SEARCH (SRC-001 to SRC-016) - 16 features
    // ============================================================
    {
      featureId: 'SRC-001', featureName: 'Search Box Prominent', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Search box is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect search box implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SRC-002', featureName: 'Autocomplete/Suggestions', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Autocomplete/suggestions is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect autocomplete/suggestions implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SRC-003', featureName: 'Search Speed <300ms', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-004', featureName: 'Typo Tolerance', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-005', featureName: 'Synonym Handling', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-006', featureName: 'Visual Search Results', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-007', featureName: 'Search Filters', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Search filters is a frontend UI element. Not detectable via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect search filters implementation.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SRC-008', featureName: 'No-Results Page Optimized', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-009', featureName: 'Search Analytics', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-010', featureName: 'Personalized Results', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-011', featureName: 'AI/Semantic Search', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-012', featureName: 'Mobile Search Optimized', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-013', featureName: 'Voice Search', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-014', featureName: 'Visual/Image Search', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-015', featureName: 'Search Merchandising', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SRC-016', featureName: 'Search Redirects', sectorName: 'Website Search',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Advanced search features require specialized assessment.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess search functionality quality.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // SUSTAINABILITY & ETHICS (SUS-001 to SUS-008) - 8 features
    // ============================================================
    {
      featureId: 'SUS-001', featureName: 'Sustainability Page/Commitment', sectorName: 'Sustainability & Ethics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability page presence can be detected via frontend crawl. Not available via Shopify Admin API.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot detect sustainability page presence.', confidence: 'n/a' as const },
      alternativeMethod: 'Frontend crawl',
    },
    {
      featureId: 'SUS-002', featureName: 'Carbon Neutral Shipping', sectorName: 'Sustainability & Ethics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability initiatives require manual verification.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess sustainability practices.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUS-003', featureName: 'Eco-Friendly Packaging', sectorName: 'Sustainability & Ethics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability initiatives require manual verification.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess sustainability practices.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUS-004', featureName: 'Product Sustainability Info', sectorName: 'Sustainability & Ethics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability initiatives require manual verification.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess sustainability practices.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUS-005', featureName: 'B-Corp Certification', sectorName: 'Sustainability & Ethics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability initiatives require manual verification.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess sustainability practices.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUS-006', featureName: 'Carbon Offset Option', sectorName: 'Sustainability & Ethics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability initiatives require manual verification.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess sustainability practices.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUS-007', featureName: 'Recycling Program', sectorName: 'Sustainability & Ethics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability initiatives require manual verification.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess sustainability practices.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },
    {
      featureId: 'SUS-008', featureName: 'Ethical Sourcing Disclosure', sectorName: 'Sustainability & Ethics',
      shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'Sustainability initiatives require manual verification.', confidence: 'n/a' as const },
      ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess sustainability practices.', confidence: 'n/a' as const },
      alternativeMethod: 'Manual review',
    },

    // ============================================================
    // CODE QUALITY (CQ-*) - 25 features
    // ============================================================
    ...[
      'CQ-ACCESS-001', 'CQ-BP-001', 'CQ-BP-002', 'CQ-BP-003', 'CQ-BP-004', 'CQ-BP-005',
      'CQ-MAINT-001', 'CQ-MAINT-002', 'CQ-MAINT-003', 'CQ-MAINT-004', 'CQ-MAINT-005',
      'CQ-MOBILE-001',
      'CQ-PERF-001', 'CQ-PERF-002', 'CQ-PERF-003', 'CQ-PERF-004', 'CQ-PERF-005',
      'CQ-SEC-001', 'CQ-SEC-002', 'CQ-SEC-003', 'CQ-SEC-004', 'CQ-SEC-005',
      'CQ-SHOP-001', 'CQ-SHOP-002', 'CQ-SHOP-003',
    ].map((id) => {
      const names: Record<string, string> = {
        'CQ-ACCESS-001': 'Accessibility Code Standards',
        'CQ-BP-001': 'HTML Validation', 'CQ-BP-002': 'CSS Best Practices', 'CQ-BP-003': 'JavaScript Best Practices',
        'CQ-BP-004': 'Semantic HTML Usage', 'CQ-BP-005': 'Code Documentation',
        'CQ-MAINT-001': 'Code Modularity', 'CQ-MAINT-002': 'Unused Code Removal', 'CQ-MAINT-003': 'Dependency Management',
        'CQ-MAINT-004': 'Version Control', 'CQ-MAINT-005': 'Code Review Process',
        'CQ-MOBILE-001': 'Mobile-First CSS',
        'CQ-PERF-001': 'Render-Blocking Resources', 'CQ-PERF-002': 'Asset Compression', 'CQ-PERF-003': 'Image Format Optimization',
        'CQ-PERF-004': 'Critical CSS Inlining', 'CQ-PERF-005': 'JavaScript Async Loading',
        'CQ-SEC-001': 'XSS Prevention', 'CQ-SEC-002': 'CSRF Protection', 'CQ-SEC-003': 'Content Security Policy',
        'CQ-SEC-004': 'Input Sanitization', 'CQ-SEC-005': 'Secure Cookie Flags',
        'CQ-SHOP-001': 'Shopify Theme Standards', 'CQ-SHOP-002': 'Liquid Code Quality', 'CQ-SHOP-003': 'Theme Section Architecture',
      };
      return {
        featureId: id, featureName: names[id] || id, sectorName: 'Code Quality',
        shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: `${names[id] || id} requires source code analysis. Shopify Admin API does not expose theme source code for analysis.`, confidence: 'n/a' as const },
        ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: 'GA4 cannot assess code quality.', confidence: 'n/a' as const },
        alternativeMethod: 'Code scanner',
      };
    }),
  ];

  return features;
}

export function getFullCoverageAnalysis(): CoverageAnalysis {
  const features = buildAllFeatures();

  let shopifyCanScore = 0;
  let shopifyCurrentlyScored = 0;
  let ga4CanScore = 0;
  let ga4CurrentlyScored = 0;
  let codeScannerCount = 0;
  let pageSpeedCount = 0;
  let frontendCrawlCount = 0;
  let manualOnlyCount = 0;

  for (const f of features) {
    if (f.shopify.canAutoScore) shopifyCanScore++;
    if (f.shopify.currentlyScored) shopifyCurrentlyScored++;
    if (f.ga4.canAutoScore) ga4CanScore++;
    if (f.ga4.currentlyScored) ga4CurrentlyScored++;

    if (f.alternativeMethod === 'Code scanner') codeScannerCount++;
    else if (f.alternativeMethod === 'PageSpeed API') pageSpeedCount++;
    else if (f.alternativeMethod === 'Frontend crawl') frontendCrawlCount++;
    else if (f.alternativeMethod === 'Manual review') manualOnlyCount++;
  }

  return {
    totalFeatures: features.length,
    shopify: {
      canAutoScore: shopifyCanScore,
      currentlyScored: shopifyCurrentlyScored,
      couldAdd: shopifyCanScore - shopifyCurrentlyScored,
    },
    ga4: {
      canAutoScore: ga4CanScore,
      currentlyScored: ga4CurrentlyScored,
      couldAdd: ga4CanScore - ga4CurrentlyScored,
    },
    lighthouse: {
      totalFeatures: 27,
      implemented: true,
    },
    builtWith: {
      totalFeatures: 18,
      implemented: true,
    },
    frontendCrawler: {
      totalFeatures: 50,
      implemented: true,
    },
    codeScanner: codeScannerCount,
    pageSpeedApi: pageSpeedCount,
    frontendCrawl: frontendCrawlCount,
    manualOnly: manualOnlyCount,
    features,
  };
}
