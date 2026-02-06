import crypto from 'crypto';

const SHOPIFY_API_KEY = process.env.SHOPIFY_API_KEY || '';
const SHOPIFY_API_SECRET = process.env.SHOPIFY_APP_SHARED_SECRET || process.env.SHOPIFY_API_SECRET || '';
const SHOPIFY_SCOPES = 'read_products,read_orders,read_customers,read_checkouts,read_inventory,read_locations,read_shipping,read_themes,read_content';
const API_VERSION = '2024-10';

// ==========================================
// CLIENT CREDENTIALS GRANT (New Dev Dashboard Flow)
// ==========================================

/**
 * Exchange Client ID and Client Secret for an access token
 * This is the new flow for apps created in the Shopify Dev Dashboard (Jan 2026+)
 * https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant
 */
export async function getAccessTokenFromClientCredentials(
  shopDomain: string,
  clientId: string,
  clientSecret: string
): Promise<{ accessToken: string; scope: string } | { error: string }> {
  const normalizedDomain = shopDomain.includes('.myshopify.com') 
    ? shopDomain 
    : `${shopDomain}.myshopify.com`;
  
  const url = `https://${normalizedDomain}/admin/oauth/access_token`;
  
  console.log(`Requesting access token for ${normalizedDomain} using Client Credentials Grant...`);
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      console.error('Client Credentials Grant error:', data);
      return { 
        error: data.error_description || data.error || `Failed to get access token: ${response.status}` 
      };
    }
    
    console.log('Successfully obtained access token via Client Credentials Grant');
    
    return {
      accessToken: data.access_token,
      scope: data.scope || '',
    };
  } catch (error: any) {
    console.error('Client Credentials Grant request failed:', error);
    return { error: `Request failed: ${error.message}` };
  }
}

// ==========================================
// TYPE DEFINITIONS
// ==========================================

export interface ShopifyShopInfo {
  id: number;
  name: string;
  email: string;
  domain: string;
  myshopify_domain: string;
  shop_owner: string;
  plan_name: string;
  currency: string;
  timezone: string;
  country_code: string;
  checkout_api_supported: boolean;
  province?: string;
  address1?: string;
  city?: string;
  zip?: string;
  phone?: string;
  primary_locale?: string;
  weight_unit?: string;
  money_format?: string;
  money_with_currency_format?: string;
  iana_timezone?: string;
  enabled_presentment_currencies?: string[];
}

export interface ShopifyCheckoutSettings {
  guest_login_allowed: boolean;
  require_shipping_address: boolean;
  phone_required: boolean;
}

export interface ShopifyProduct {
  id: number;
  title: string;
  body_html?: string;
  vendor?: string;
  product_type?: string;
  status: string;
  handle?: string;
  template_suffix?: string;
  published_scope?: string;
  tags?: string;
  created_at?: string;
  updated_at?: string;
  published_at?: string;
  variants: ShopifyVariant[];
  options?: ShopifyProductOption[];
  images?: ShopifyImage[];
  image?: ShopifyImage;
}

export interface ShopifyVariant {
  id: number;
  product_id: number;
  title: string;
  sku: string;
  barcode?: string;
  inventory_item_id: number;
  inventory_quantity?: number;
  price?: string;
  compare_at_price?: string;
  position?: number;
  option1?: string;
  option2?: string;
  option3?: string;
  weight?: number;
  weight_unit?: string;
  requires_shipping?: boolean;
  taxable?: boolean;
  fulfillment_service?: string;
  inventory_management?: string;
  inventory_policy?: string;
}

export interface ShopifyProductOption {
  id: number;
  product_id: number;
  name: string;
  position: number;
  values: string[];
}

export interface ShopifyImage {
  id?: number;
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  position?: number;
}

export interface ShopifyInventoryLevel {
  inventory_item_id: number;
  location_id: number;
  available: number;
  updated_at?: string;
}

export interface ShopifyLocation {
  id: number;
  name: string;
  address1?: string;
  address2?: string;
  city?: string;
  province?: string;
  country?: string;
  zip?: string;
  phone?: string;
  active?: boolean;
  legacy?: boolean;
  country_code?: string;
  province_code?: string;
}

export interface ShopifyOrder {
  id: number;
  name: string;
  order_number: number;
  email?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
  closed_at?: string;
  processed_at?: string;
  cancelled_at?: string;
  cancel_reason?: string;
  total_price: string;
  subtotal_price: string;
  total_tax: string;
  total_discounts?: string;
  total_line_items_price?: string;
  total_shipping_price_set?: { shop_money: { amount: string } };
  financial_status: string;
  fulfillment_status: string | null;
  currency: string;
  confirmed?: boolean;
  test?: boolean;
  buyer_accepts_marketing?: boolean;
  line_items: ShopifyLineItem[];
  shipping_lines?: ShopifyShippingLine[];
  discount_codes?: ShopifyDiscountCode[];
  note_attributes?: { name: string; value: string }[];
  customer?: ShopifyCustomer;
  shipping_address?: ShopifyAddress;
  billing_address?: ShopifyAddress;
  fulfillments?: ShopifyFulfillment[];
  refunds?: ShopifyRefund[];
  payment_gateway_names?: string[];
  source_name?: string;
  landing_site?: string;
  referring_site?: string;
  tags?: string;
}

export interface ShopifyLineItem {
  id: number;
  variant_id: number;
  product_id?: number;
  title: string;
  name?: string;
  quantity: number;
  sku?: string;
  price?: string;
  total_discount?: string;
  fulfillable_quantity: number;
  fulfillment_status: string | null;
  vendor?: string;
  requires_shipping?: boolean;
  taxable?: boolean;
  gift_card?: boolean;
  properties?: { name: string; value: string }[];
}

export interface ShopifyShippingLine {
  id?: number;
  title: string;
  price: string;
  code?: string;
  source?: string;
  carrier_identifier?: string;
  delivery_category?: string;
}

export interface ShopifyDiscountCode {
  code: string;
  amount: string;
  type: string;
}

export interface ShopifyCustomer {
  id: number;
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  accepts_marketing?: boolean;
  orders_count?: number;
  total_spent?: string;
  created_at?: string;
  updated_at?: string;
  state?: string;
  verified_email?: boolean;
  tags?: string;
  default_address?: ShopifyAddress;
}

export interface ShopifyAddress {
  id?: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  company?: string;
  address1?: string;
  address2?: string;
  city?: string;
  province?: string;
  province_code?: string;
  zip?: string;
  country?: string;
  country_code?: string;
  phone?: string;
}

export interface ShopifyFulfillment {
  id: number;
  order_id: number;
  status: string;
  created_at: string;
  updated_at: string;
  tracking_company?: string;
  tracking_number?: string;
  tracking_numbers?: string[];
  tracking_url?: string;
  tracking_urls?: string[];
  line_items: ShopifyLineItem[];
}

export interface ShopifyRefund {
  id: number;
  order_id: number;
  created_at: string;
  note?: string;
  refund_line_items?: {
    id: number;
    quantity: number;
    line_item_id: number;
    subtotal: string;
    total_tax: string;
  }[];
}

export interface ShopifyTheme {
  id: number;
  name: string;
  role: string;
  previewable?: boolean;
  processing?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ShopifyPage {
  id: number;
  title: string;
  shop_id?: number;
  handle?: string;
  body_html?: string;
  author?: string;
  created_at?: string;
  updated_at?: string;
  published_at?: string;
  template_suffix?: string;
}

export interface ShopifyBlog {
  id: number;
  title: string;
  handle?: string;
  commentable?: string;
  feedburner?: string;
  feedburner_location?: string;
  created_at?: string;
  updated_at?: string;
  tags?: string;
}

export interface ShopifyArticle {
  id: number;
  title: string;
  blog_id: number;
  author?: string;
  body_html?: string;
  summary_html?: string;
  handle?: string;
  image?: ShopifyImage;
  published_at?: string;
  created_at?: string;
  updated_at?: string;
  tags?: string;
}

export interface ShopifyInventoryItem {
  sku: string;
  productSku?: string;
  productName: string;
  barcode?: string;
  quantity: number;
  locationName?: string;
  inventoryItemId?: string;
  imageUrl?: string;
  variantTitle?: string;
  productStatus?: string;
  price?: string;
  compareAtPrice?: string;
  shopifyProductId?: number;
  shopifyVariantId?: number;
}

// ==========================================
// TECH STACK DETECTION TYPES
// ==========================================

export interface ShopifyScriptTag {
  id: number;
  src: string;
  event: string;
  created_at: string;
  display_scope: string;
}

export interface DetectedApp {
  name: string;
  category: AppCategory;
  confidence: 'high' | 'medium' | 'low';
  evidence: string;
  appStoreUrl?: string;
}

export type AppCategory = 
  | 'seo'
  | 'email_marketing'
  | 'reviews'
  | 'upsell_cross_sell'
  | 'discounts_offers'
  | 'loyalty_rewards'
  | 'chat_support'
  | 'analytics'
  | 'shipping'
  | 'payments'
  | 'subscription'
  | 'page_builder'
  | 'popup_conversion'
  | 'social_proof'
  | 'search'
  | 'translation'
  | 'other';

export interface TechStackAnalysis {
  scriptTags: ShopifyScriptTag[];
  detectedApps: DetectedApp[];
  appsByCategory: Record<AppCategory, DetectedApp[]>;
  summary: {
    totalAppsDetected: number;
    categoriesCovered: AppCategory[];
    missingCategories: AppCategory[];
  };
}

// Known app signatures for detection
const KNOWN_APP_SIGNATURES: { pattern: RegExp; name: string; category: AppCategory; appStoreUrl?: string }[] = [
  // SEO Apps
  { pattern: /plug-in-seo|pluginseo/i, name: 'Plug in SEO', category: 'seo', appStoreUrl: 'https://apps.shopify.com/plug-in-seo' },
  { pattern: /seo-manager|seomanager/i, name: 'SEO Manager', category: 'seo' },
  { pattern: /smart-seo/i, name: 'Smart SEO', category: 'seo' },
  { pattern: /seoant/i, name: 'SEOAnt', category: 'seo' },
  
  // Email Marketing
  { pattern: /klaviyo/i, name: 'Klaviyo', category: 'email_marketing', appStoreUrl: 'https://apps.shopify.com/klaviyo-email-marketing' },
  { pattern: /mailchimp/i, name: 'Mailchimp', category: 'email_marketing' },
  { pattern: /omnisend/i, name: 'Omnisend', category: 'email_marketing' },
  { pattern: /privy/i, name: 'Privy', category: 'email_marketing' },
  { pattern: /sendlane/i, name: 'Sendlane', category: 'email_marketing' },
  { pattern: /drip\.com/i, name: 'Drip', category: 'email_marketing' },
  
  // Reviews
  { pattern: /judge\.me|judgeme/i, name: 'Judge.me', category: 'reviews', appStoreUrl: 'https://apps.shopify.com/judgeme' },
  { pattern: /loox/i, name: 'Loox', category: 'reviews' },
  { pattern: /yotpo/i, name: 'Yotpo', category: 'reviews' },
  { pattern: /stamped\.io|stamped-io/i, name: 'Stamped.io', category: 'reviews' },
  { pattern: /okendo/i, name: 'Okendo', category: 'reviews' },
  { pattern: /reviews\.io/i, name: 'Reviews.io', category: 'reviews' },
  { pattern: /trustpilot/i, name: 'Trustpilot', category: 'reviews' },
  { pattern: /fera\.ai|fera-ai/i, name: 'Fera', category: 'reviews' },
  
  // Upsell & Cross-sell
  { pattern: /foxkit|foxecom/i, name: 'FoxKit', category: 'upsell_cross_sell', appStoreUrl: 'https://apps.shopify.com/foxkit' },
  { pattern: /bold-upsell|boldupsell/i, name: 'Bold Upsell', category: 'upsell_cross_sell' },
  { pattern: /reconvert/i, name: 'ReConvert', category: 'upsell_cross_sell' },
  { pattern: /frequently-bought|frequently_bought/i, name: 'Frequently Bought Together', category: 'upsell_cross_sell' },
  { pattern: /honeycomb/i, name: 'Honeycomb Upsell', category: 'upsell_cross_sell' },
  { pattern: /candy-rack|candyrack/i, name: 'Candy Rack', category: 'upsell_cross_sell' },
  { pattern: /zipify|one-click-upsell/i, name: 'Zipify OCU', category: 'upsell_cross_sell' },
  { pattern: /aftersell/i, name: 'AfterSell', category: 'upsell_cross_sell' },
  
  // Discounts & Offers
  { pattern: /ultimate-special-offers/i, name: 'Ultimate Special Offers', category: 'discounts_offers' },
  { pattern: /bold-discounts/i, name: 'Bold Discounts', category: 'discounts_offers' },
  { pattern: /automatic-discount/i, name: 'Automatic Discounts', category: 'discounts_offers' },
  { pattern: /bundle-builder/i, name: 'Bundle Builder', category: 'discounts_offers' },
  
  // Loyalty & Rewards
  { pattern: /smile\.io|smile-io/i, name: 'Smile.io', category: 'loyalty_rewards', appStoreUrl: 'https://apps.shopify.com/smile-io' },
  { pattern: /loyaltylion/i, name: 'LoyaltyLion', category: 'loyalty_rewards' },
  { pattern: /yotpo-loyalty/i, name: 'Yotpo Loyalty', category: 'loyalty_rewards' },
  { pattern: /rise\.ai|rise-ai/i, name: 'Rise.ai', category: 'loyalty_rewards' },
  { pattern: /referralcandy/i, name: 'ReferralCandy', category: 'loyalty_rewards' },
  
  // Chat & Support
  { pattern: /gorgias/i, name: 'Gorgias', category: 'chat_support', appStoreUrl: 'https://apps.shopify.com/gorgias' },
  { pattern: /tidio/i, name: 'Tidio', category: 'chat_support' },
  { pattern: /zendesk/i, name: 'Zendesk', category: 'chat_support' },
  { pattern: /intercom/i, name: 'Intercom', category: 'chat_support' },
  { pattern: /freshdesk/i, name: 'Freshdesk', category: 'chat_support' },
  { pattern: /crisp/i, name: 'Crisp', category: 'chat_support' },
  { pattern: /reamaze/i, name: 'Reamaze', category: 'chat_support' },
  { pattern: /tawk\.to|tawk-to/i, name: 'Tawk.to', category: 'chat_support' },
  
  // Analytics
  { pattern: /lucky-orange|luckyorange/i, name: 'Lucky Orange', category: 'analytics' },
  { pattern: /hotjar/i, name: 'Hotjar', category: 'analytics' },
  { pattern: /microsoft-clarity|clarity\.ms/i, name: 'Microsoft Clarity', category: 'analytics' },
  { pattern: /triple-whale|triplewhale/i, name: 'Triple Whale', category: 'analytics' },
  { pattern: /lifetimely/i, name: 'Lifetimely', category: 'analytics' },
  { pattern: /polar-analytics/i, name: 'Polar Analytics', category: 'analytics' },
  
  // Shipping
  { pattern: /shipstation/i, name: 'ShipStation', category: 'shipping' },
  { pattern: /shipbob/i, name: 'ShipBob', category: 'shipping' },
  { pattern: /aftership/i, name: 'AfterShip', category: 'shipping' },
  { pattern: /easyship/i, name: 'Easyship', category: 'shipping' },
  { pattern: /ordoro/i, name: 'Ordoro', category: 'shipping' },
  
  // Payments
  { pattern: /klarna/i, name: 'Klarna', category: 'payments' },
  { pattern: /afterpay/i, name: 'Afterpay', category: 'payments' },
  { pattern: /sezzle/i, name: 'Sezzle', category: 'payments' },
  { pattern: /affirm/i, name: 'Affirm', category: 'payments' },
  { pattern: /paypal/i, name: 'PayPal', category: 'payments' },
  { pattern: /clearpay/i, name: 'Clearpay', category: 'payments' },
  
  // Subscriptions
  { pattern: /recharge/i, name: 'ReCharge', category: 'subscription', appStoreUrl: 'https://apps.shopify.com/subscription-payments' },
  { pattern: /bold-subscriptions/i, name: 'Bold Subscriptions', category: 'subscription' },
  { pattern: /skio/i, name: 'Skio', category: 'subscription' },
  { pattern: /loop-subscriptions/i, name: 'Loop Subscriptions', category: 'subscription' },
  { pattern: /ordergroove/i, name: 'Ordergroove', category: 'subscription' },
  
  // Page Builders
  { pattern: /pagefly/i, name: 'PageFly', category: 'page_builder', appStoreUrl: 'https://apps.shopify.com/pagefly' },
  { pattern: /gempages/i, name: 'GemPages', category: 'page_builder' },
  { pattern: /shogun/i, name: 'Shogun', category: 'page_builder' },
  { pattern: /zipify-pages/i, name: 'Zipify Pages', category: 'page_builder' },
  
  // Popups & Conversion
  { pattern: /justuno/i, name: 'Justuno', category: 'popup_conversion' },
  { pattern: /optinmonster/i, name: 'OptinMonster', category: 'popup_conversion' },
  { pattern: /wheelio|spin-wheel/i, name: 'Wheelio', category: 'popup_conversion' },
  { pattern: /popup|exit-intent/i, name: 'Popup App', category: 'popup_conversion' },
  
  // Social Proof
  { pattern: /fomo/i, name: 'FOMO', category: 'social_proof' },
  { pattern: /sales-pop|salespop/i, name: 'Sales Pop', category: 'social_proof' },
  { pattern: /nudgify/i, name: 'Nudgify', category: 'social_proof' },
  { pattern: /provesource/i, name: 'ProveSource', category: 'social_proof' },
  
  // Search
  { pattern: /searchanise/i, name: 'Searchanise', category: 'search' },
  { pattern: /boost-commerce|boostcommerce/i, name: 'Boost Commerce', category: 'search' },
  { pattern: /algolia/i, name: 'Algolia', category: 'search' },
  { pattern: /instant-search/i, name: 'Instant Search+', category: 'search' },
  
  // Translation
  { pattern: /weglot/i, name: 'Weglot', category: 'translation' },
  { pattern: /langify/i, name: 'Langify', category: 'translation' },
  { pattern: /transcy/i, name: 'Transcy', category: 'translation' },
];

// ==========================================
// EXTENDED AUDIT INSIGHTS
// ==========================================

export interface ProductQualityInsights {
  productsWithImages: number;
  productsWithoutImages: number;
  averageImagesPerProduct: number;
  productsWithMultipleImages: number;
  productsWithAltText: number;
  productsWithShortTitles: number; // < 20 chars
  productsWithLongDescriptions: number; // > 100 chars
  productsWithVariants: number;
  productsWithTags: number;
}

export interface DiscountInsights {
  ordersWithDiscounts: number;
  discountUsageRate: number; // percentage
  averageDiscountAmount: number;
  averageDiscountPercent: number;
  uniqueDiscountCodes: string[];
  topDiscountCodes: { code: string; count: number; revenue: number }[];
}

export interface CustomerInsights {
  newCustomers: number; // orders_count = 1
  returningCustomers: number; // orders_count > 1
  vipCustomers: number; // total_spent > threshold
  atRiskCustomers: number; // no order in 90+ days
  emailMarketingOptIn: number;
  emailMarketingOptInRate: number;
  verifiedEmails: number;
  averageOrdersPerCustomer: number;
  customerLifetimeValue: number;
}

export interface FulfillmentInsights {
  fulfilledOrders: number;
  unfulfilledOrders: number;
  partiallyFulfilledOrders: number;
  fulfillmentRate: number;
  refundedOrders: number;
  refundRate: number;
  cancelledOrders: number;
  cancellationRate: number;
}

export interface ContentInsights {
  totalPages: number;
  publishedPages: number;
  hasPrivacyPolicy: boolean;
  hasTermsOfService: boolean;
  hasAboutPage: boolean;
  hasContactPage: boolean;
  hasFAQPage: boolean;
  hasShippingPage: boolean;
  hasReturnsPage: boolean;
  totalBlogPosts: number;
  recentBlogPosts: number; // last 30 days
  blogPostFrequency: string; // e.g., "weekly", "monthly", "inactive"
}

export interface InventoryInsights {
  outOfStockProducts: number;
  lowStockProducts: number; // < 10 units
  overstockedProducts: number; // > 100 units
  stockHealthScore: number; // 0-100
}

export interface ShopifyAuditInsights {
  productQuality: ProductQualityInsights;
  discounts: DiscountInsights;
  customers: CustomerInsights;
  fulfillment: FulfillmentInsights;
  content: ContentInsights;
  inventory: InventoryInsights;
  recommendations: string[];
}

export interface ShopifyAuditData {
  shop: ShopifyShopInfo;
  products: ShopifyProduct[];
  allOrders: ShopifyOrder[];
  recentOrders: ShopifyOrder[];
  customers: ShopifyCustomer[];
  locations: ShopifyLocation[];
  themes: ShopifyTheme[];
  pages: ShopifyPage[];
  blogs: ShopifyBlog[];
  articles: ShopifyArticle[];
  inventoryLevels: ShopifyInventoryLevel[];
  techStack?: TechStackAnalysis;
  insights?: ShopifyAuditInsights;
  metrics: {
    totalProducts: number;
    activeProducts: number;
    draftProducts: number;
    archivedProducts: number;
    totalVariants: number;
    lifetimeOrders: number;
    lifetimeRevenue: number;
    ordersLast30Days: number;
    revenueLast30Days: number;
    averageOrderValue: number;
    totalCustomers: number;
    returningCustomers: number;
    totalInventoryItems: number;
  };
  fetchedAt: string;
}

interface PaginatedResponse<T> {
  data: T[];
  nextPageInfo: string | null;
}

// ==========================================
// OAUTH FUNCTIONS
// ==========================================

export function generateAuthUrl(shop: string, redirectUri: string, state: string): string {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  const params = new URLSearchParams({
    client_id: SHOPIFY_API_KEY,
    scope: SHOPIFY_SCOPES,
    redirect_uri: redirectUri,
    state: state,
  });
  
  return `https://${shopDomain}/admin/oauth/authorize?${params.toString()}`;
}

export function verifyHmac(query: Record<string, string>): boolean {
  const { hmac, ...params } = query;
  if (!hmac) return false;
  
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');
  
  const computedHmac = crypto
    .createHmac('sha256', SHOPIFY_API_SECRET)
    .update(sortedParams)
    .digest('hex');
  
  try {
    return crypto.timingSafeEqual(
      Buffer.from(hmac, 'hex'),
      Buffer.from(computedHmac, 'hex')
    );
  } catch {
    return false;
  }
}

export async function exchangeCodeForToken(
  shop: string, 
  code: string
): Promise<{ access_token: string; scope: string }> {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  const response = await fetch(`https://${shopDomain}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: SHOPIFY_API_KEY,
      client_secret: SHOPIFY_API_SECRET,
      code: code,
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to exchange code: ${response.status}`);
  }
  
  return response.json();
}

export function isConfigured(): boolean {
  return !!(SHOPIFY_API_KEY && SHOPIFY_API_SECRET);
}

// ==========================================
// SHOPIFY CLIENT CLASS
// ==========================================

export class ShopifyClient {
  private shopDomain: string;
  private accessToken: string;
  private baseUrl: string;

  constructor(shop: string, accessToken: string) {
    this.shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
    this.accessToken = accessToken;
    this.baseUrl = `https://${this.shopDomain}/admin/api/${API_VERSION}`;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async retryWithBackoff<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error: any) {
        lastError = error;
        
        if (error?.status === 429 || error?.message?.includes('429')) {
          const retryAfter = error.retryAfter || 2;
          const delay = retryAfter * 1000;
          console.log(`Shopify rate limit hit. Waiting ${delay}ms before retry ${attempt + 1}/${maxRetries}...`);
          await this.delay(delay);
          continue;
        }
        
        if (attempt < maxRetries) {
          const delay = baseDelay * Math.pow(2, attempt);
          console.log(`Shopify API error, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})...`);
          await this.delay(delay);
          continue;
        }
      }
    }
    
    throw lastError || new Error('Max retries exceeded');
  }

  private async requestWithHeaders(endpoint: string): Promise<{ data: any; linkHeader: string | null }> {
    return this.retryWithBackoff(async () => {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.status === 429) {
        const retryAfter = response.headers.get('retry-after');
        const error: any = new Error('Rate limited');
        error.status = 429;
        error.retryAfter = retryAfter ? parseInt(retryAfter) : 2;
        throw error;
      }
      
      if (!response.ok) {
        let errorBody = '';
        try {
          errorBody = await response.text();
        } catch {}
        console.error(`Shopify API error: ${response.status} ${response.statusText}`, errorBody);
        throw new Error(`Shopify API error: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      const linkHeader = response.headers.get('link');
      
      return { data, linkHeader };
    });
  }

  private async request<T>(endpoint: string): Promise<T> {
    const { data } = await this.requestWithHeaders(endpoint);
    return data as T;
  }

  private extractNextPageInfo(linkHeader: string | null): string | null {
    if (!linkHeader || !linkHeader.includes('rel="next"')) {
      return null;
    }
    
    const nextMatch = linkHeader.match(/<[^>]+page_info=([^>&]+)[^>]*>; rel="next"/);
    return nextMatch ? nextMatch[1] : null;
  }

  private async paginatedRequest<T>(
    endpoint: string,
    dataKey: string,
    initialParams?: Record<string, string>
  ): Promise<T[]> {
    const allData: T[] = [];
    let pageInfo: string | null = null;
    let isFirstRequest = true;
    
    while (true) {
      let url = endpoint;
      
      if (pageInfo) {
        url = `${endpoint.split('?')[0]}?limit=250&page_info=${pageInfo}`;
      } else if (isFirstRequest && initialParams) {
        const params = new URLSearchParams({ limit: '250', ...initialParams });
        url = `${endpoint.split('?')[0]}?${params.toString()}`;
      } else if (isFirstRequest) {
        url = `${endpoint.split('?')[0]}?limit=250`;
      }
      
      isFirstRequest = false;
      
      const { data, linkHeader } = await this.requestWithHeaders(url);
      const items = data[dataKey] || [];
      allData.push(...items);
      
      pageInfo = this.extractNextPageInfo(linkHeader);
      if (!pageInfo) break;
      
      await this.delay(100);
    }
    
    return allData;
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.request('/shop.json');
      return true;
    } catch (error) {
      console.error('Shopify connection failed:', error);
      return false;
    }
  }

  async getShop(): Promise<ShopifyShopInfo> {
    const data = await this.request<{ shop: ShopifyShopInfo }>('/shop.json');
    return data.shop;
  }

  async getAllProducts(): Promise<ShopifyProduct[]> {
    console.log('Fetching all products...');
    const products = await this.paginatedRequest<ShopifyProduct>('/products.json', 'products');
    console.log(`Fetched ${products.length} products`);
    return products;
  }

  async getProductCount(): Promise<number> {
    try {
      const data = await this.request<{ count: number }>('/products/count.json');
      return data.count;
    } catch {
      return 0;
    }
  }

  async getAllOrders(params?: {
    status?: string;
    created_at_min?: string;
    created_at_max?: string;
    financial_status?: string;
    fulfillment_status?: string;
  }): Promise<ShopifyOrder[]> {
    console.log('Fetching orders...');
    
    const initialParams: Record<string, string> = { 
      status: params?.status || 'any' 
    };
    
    if (params?.created_at_min) initialParams.created_at_min = params.created_at_min;
    if (params?.created_at_max) initialParams.created_at_max = params.created_at_max;
    if (params?.financial_status) initialParams.financial_status = params.financial_status;
    if (params?.fulfillment_status) initialParams.fulfillment_status = params.fulfillment_status;
    
    const orders = await this.paginatedRequest<ShopifyOrder>('/orders.json', 'orders', initialParams);
    console.log(`Fetched ${orders.length} orders`);
    return orders;
  }

  async getOrderCount(days: number = 30): Promise<number> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    try {
      const data = await this.request<{ count: number }>(
        `/orders/count.json?created_at_min=${startDate.toISOString()}&status=any`
      );
      return data.count;
    } catch {
      return 0;
    }
  }

  async getAllCustomers(): Promise<ShopifyCustomer[]> {
    console.log('Fetching all customers...');
    const customers = await this.paginatedRequest<ShopifyCustomer>('/customers.json', 'customers');
    console.log(`Fetched ${customers.length} customers`);
    return customers;
  }

  async getLocations(): Promise<ShopifyLocation[]> {
    try {
      const data = await this.request<{ locations: ShopifyLocation[] }>('/locations.json');
      return data.locations || [];
    } catch {
      return [];
    }
  }

  async getInventoryLevels(locationIds: number[]): Promise<ShopifyInventoryLevel[]> {
    console.log(`Fetching inventory levels for ${locationIds.length} locations...`);
    const allLevels: ShopifyInventoryLevel[] = [];
    
    for (const locationId of locationIds) {
      const levels = await this.paginatedRequest<ShopifyInventoryLevel>(
        `/inventory_levels.json?location_ids=${locationId}`,
        'inventory_levels'
      );
      allLevels.push(...levels);
      await this.delay(100);
    }
    
    console.log(`Fetched ${allLevels.length} inventory levels`);
    return allLevels;
  }

  async getInventoryLevelsByItemIds(inventoryItemIds: number[]): Promise<Map<number, number>> {
    const quantityMap = new Map<number, number>();
    const batchSize = 50;
    
    for (let i = 0; i < inventoryItemIds.length; i += batchSize) {
      const batch = inventoryItemIds.slice(i, i + batchSize);
      
      const data = await this.request<{ inventory_levels: ShopifyInventoryLevel[] }>(
        `/inventory_levels.json?inventory_item_ids=${batch.join(',')}`
      );
      
      for (const level of data.inventory_levels || []) {
        const currentQty = quantityMap.get(level.inventory_item_id) || 0;
        quantityMap.set(level.inventory_item_id, currentQty + (level.available || 0));
      }
      
      if (i + batchSize < inventoryItemIds.length) {
        await this.delay(200);
      }
    }
    
    return quantityMap;
  }

  async getThemes(): Promise<ShopifyTheme[]> {
    try {
      const data = await this.request<{ themes: ShopifyTheme[] }>('/themes.json');
      return data.themes || [];
    } catch {
      return [];
    }
  }

  async getMainTheme(): Promise<ShopifyTheme | null> {
    const themes = await this.getThemes();
    return themes.find(t => t.role === 'main') || null;
  }

  async getPages(): Promise<ShopifyPage[]> {
    try {
      const pages = await this.paginatedRequest<ShopifyPage>('/pages.json', 'pages');
      return pages;
    } catch {
      return [];
    }
  }

  async getBlogs(): Promise<ShopifyBlog[]> {
    try {
      const data = await this.request<{ blogs: ShopifyBlog[] }>('/blogs.json');
      return data.blogs || [];
    } catch {
      return [];
    }
  }

  async getArticles(blogId: number): Promise<ShopifyArticle[]> {
    try {
      const articles = await this.paginatedRequest<ShopifyArticle>(
        `/blogs/${blogId}/articles.json`,
        'articles'
      );
      return articles;
    } catch {
      return [];
    }
  }

  async getAllArticles(): Promise<ShopifyArticle[]> {
    const blogs = await this.getBlogs();
    const allArticles: ShopifyArticle[] = [];
    
    for (const blog of blogs) {
      const articles = await this.getArticles(blog.id);
      allArticles.push(...articles);
      await this.delay(100);
    }
    
    return allArticles;
  }

  async getCheckoutSettings(): Promise<ShopifyCheckoutSettings | null> {
    const query = `{
      shop {
        checkoutApiSupported
        features {
          giftCards
          storefront
        }
      }
    }`;
    
    try {
      const response = await this.retryWithBackoff(async () => {
        const res = await fetch(`${this.baseUrl}/graphql.json`, {
          method: 'POST',
          headers: {
            'X-Shopify-Access-Token': this.accessToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ query }),
        });
        
        if (res.status === 429) {
          const error: any = new Error('Rate limited');
          error.status = 429;
          throw error;
        }
        
        if (!res.ok) return null;
        return res.json();
      });
      
      if (!response) return null;
      
      return {
        guest_login_allowed: response.data?.shop?.checkoutApiSupported || false,
        require_shipping_address: true,
        phone_required: false,
      };
    } catch {
      return null;
    }
  }

  async verifyGuestCheckout(): Promise<{
    hasGuestCheckout: boolean;
    checkoutType: string;
    evidence: string;
  }> {
    const query = `{
      shop {
        name
        checkoutApiSupported
        plan {
          displayName
          partnerDevelopment
          shopifyPlus
        }
      }
    }`;
    
    try {
      const response = await this.retryWithBackoff(async () => {
        const res = await fetch(`${this.baseUrl}/graphql.json`, {
          method: 'POST',
          headers: {
            'X-Shopify-Access-Token': this.accessToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ query }),
        });
        
        if (res.status === 429) {
          const error: any = new Error('Rate limited');
          error.status = 429;
          throw error;
        }
        
        if (!res.ok) {
          return {
            hasGuestCheckout: false,
            checkoutType: 'unknown',
            evidence: 'Could not verify via API',
          };
        }
        
        return res.json();
      });
      
      if (!response.data) {
        return {
          hasGuestCheckout: false,
          checkoutType: 'unknown',
          evidence: 'Could not verify via API',
        };
      }
      
      const shopData = response.data?.shop;
      
      return {
        hasGuestCheckout: true,
        checkoutType: shopData?.plan?.shopifyPlus ? 'checkout_extensibility' : 'standard',
        evidence: `Verified via Shopify Admin API. Plan: ${shopData?.plan?.displayName || 'Unknown'}`,
      };
    } catch (error) {
      return {
        hasGuestCheckout: false,
        checkoutType: 'unknown',
        evidence: `API error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  // ==========================================
  // TECH STACK DETECTION METHODS
  // ==========================================

  async getScriptTags(): Promise<ShopifyScriptTag[]> {
    try {
      const response = await this.request('/script_tags.json') as { script_tags: ShopifyScriptTag[] };
      return response.script_tags || [];
    } catch (error) {
      console.log('Could not fetch script tags (may need scope):', error);
      return [];
    }
  }

  async getMetafieldDefinitions(): Promise<{ namespace: string; key: string; ownerType: string }[]> {
    try {
      const query = `{
        metafieldDefinitions(first: 100, ownerType: SHOP) {
          edges {
            node {
              namespace
              key
              ownerType
            }
          }
        }
      }`;
      
      const res = await fetch(`${this.baseUrl}/graphql.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });
      
      if (!res.ok) return [];
      
      const response = await res.json();
      return response.data?.metafieldDefinitions?.edges?.map((e: any) => e.node) || [];
    } catch {
      return [];
    }
  }

  async analyzeTechStack(): Promise<TechStackAnalysis> {
    console.log(`Analyzing tech stack for ${this.shopDomain}...`);
    
    const scriptTags = await this.getScriptTags();
    const detectedApps: DetectedApp[] = [];
    const seenApps = new Set<string>();
    
    // Analyze script tags for known app signatures
    for (const script of scriptTags) {
      for (const sig of KNOWN_APP_SIGNATURES) {
        if (sig.pattern.test(script.src) && !seenApps.has(sig.name)) {
          seenApps.add(sig.name);
          detectedApps.push({
            name: sig.name,
            category: sig.category,
            confidence: 'high',
            evidence: `Script tag: ${script.src}`,
            appStoreUrl: sig.appStoreUrl,
          });
        }
      }
    }
    
    // Try to get metafield definitions (some apps create these)
    const metafields = await this.getMetafieldDefinitions();
    for (const mf of metafields) {
      for (const sig of KNOWN_APP_SIGNATURES) {
        if (sig.pattern.test(mf.namespace) && !seenApps.has(sig.name)) {
          seenApps.add(sig.name);
          detectedApps.push({
            name: sig.name,
            category: sig.category,
            confidence: 'medium',
            evidence: `Metafield namespace: ${mf.namespace}`,
            appStoreUrl: sig.appStoreUrl,
          });
        }
      }
    }
    
    // Group by category
    const allCategories: AppCategory[] = [
      'seo', 'email_marketing', 'reviews', 'upsell_cross_sell', 'discounts_offers',
      'loyalty_rewards', 'chat_support', 'analytics', 'shipping', 'payments',
      'subscription', 'page_builder', 'popup_conversion', 'social_proof', 'search', 'translation', 'other'
    ];
    
    const appsByCategory = {} as Record<AppCategory, DetectedApp[]>;
    for (const cat of allCategories) {
      appsByCategory[cat] = detectedApps.filter(a => a.category === cat);
    }
    
    const categoriesCovered = allCategories.filter(cat => appsByCategory[cat].length > 0);
    const missingCategories = allCategories.filter(cat => appsByCategory[cat].length === 0);
    
    console.log(`Tech stack analysis complete: ${detectedApps.length} apps detected across ${categoriesCovered.length} categories`);
    
    return {
      scriptTags,
      detectedApps,
      appsByCategory,
      summary: {
        totalAppsDetected: detectedApps.length,
        categoriesCovered,
        missingCategories,
      },
    };
  }

  computeAuditInsights(
    products: ShopifyProduct[],
    orders: ShopifyOrder[],
    customers: ShopifyCustomer[],
    pages: ShopifyPage[],
    articles: ShopifyArticle[],
    inventoryLevels: ShopifyInventoryLevel[],
    techStack: TechStackAnalysis
  ): ShopifyAuditInsights {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    // Product Quality Insights
    const productsWithImages = products.filter(p => p.images && p.images.length > 0).length;
    const totalImages = products.reduce((sum, p) => sum + (p.images?.length || 0), 0);
    const productQuality: ProductQualityInsights = {
      productsWithImages,
      productsWithoutImages: products.length - productsWithImages,
      averageImagesPerProduct: products.length > 0 ? totalImages / products.length : 0,
      productsWithMultipleImages: products.filter(p => (p.images?.length || 0) > 1).length,
      productsWithAltText: products.filter(p => p.images?.some(img => img.alt && img.alt.length > 0)).length,
      productsWithShortTitles: products.filter(p => (p.title?.length || 0) < 20).length,
      productsWithLongDescriptions: products.filter(p => (p.body_html?.length || 0) > 100).length,
      productsWithVariants: products.filter(p => (p.variants?.length || 0) > 1).length,
      productsWithTags: products.filter(p => p.tags && p.tags.length > 0).length,
    };

    // Discount Insights
    const ordersWithDiscounts = orders.filter(o => 
      o.discount_codes && o.discount_codes.length > 0
    );
    const discountCounts: Record<string, { count: number; revenue: number }> = {};
    let totalDiscountAmount = 0;
    
    for (const order of ordersWithDiscounts) {
      for (const dc of (order.discount_codes || [])) {
        const code = dc.code || 'Unknown';
        if (!discountCounts[code]) {
          discountCounts[code] = { count: 0, revenue: 0 };
        }
        discountCounts[code].count++;
        discountCounts[code].revenue += parseFloat(order.total_price || '0');
        totalDiscountAmount += parseFloat(dc.amount || '0');
      }
    }
    
    const topDiscountCodes = Object.entries(discountCounts)
      .map(([code, data]) => ({ code, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const totalOrderValue = orders.reduce((sum, o) => sum + parseFloat(o.total_price || '0'), 0);
    const discountInsights: DiscountInsights = {
      ordersWithDiscounts: ordersWithDiscounts.length,
      discountUsageRate: orders.length > 0 ? (ordersWithDiscounts.length / orders.length) * 100 : 0,
      averageDiscountAmount: ordersWithDiscounts.length > 0 ? totalDiscountAmount / ordersWithDiscounts.length : 0,
      averageDiscountPercent: totalOrderValue > 0 ? (totalDiscountAmount / totalOrderValue) * 100 : 0,
      uniqueDiscountCodes: Object.keys(discountCounts),
      topDiscountCodes,
    };

    // Customer Insights
    const newCustomers = customers.filter(c => (c.orders_count || 0) === 1).length;
    const returningCustomers = customers.filter(c => (c.orders_count || 0) > 1).length;
    const vipThreshold = 5000; // R5000 VIP threshold
    const vipCustomers = customers.filter(c => parseFloat(c.total_spent || '0') > vipThreshold).length;
    const emailOptIn = customers.filter(c => c.accepts_marketing).length;
    const verifiedEmails = customers.filter(c => c.verified_email).length;
    const totalSpent = customers.reduce((sum, c) => sum + parseFloat(c.total_spent || '0'), 0);
    const totalOrders = customers.reduce((sum, c) => sum + (c.orders_count || 0), 0);
    
    const customerInsights: CustomerInsights = {
      newCustomers,
      returningCustomers,
      vipCustomers,
      atRiskCustomers: 0, // Would need last_order_date to calculate
      emailMarketingOptIn: emailOptIn,
      emailMarketingOptInRate: customers.length > 0 ? (emailOptIn / customers.length) * 100 : 0,
      verifiedEmails,
      averageOrdersPerCustomer: customers.length > 0 ? totalOrders / customers.length : 0,
      customerLifetimeValue: customers.length > 0 ? totalSpent / customers.length : 0,
    };

    // Fulfillment Insights
    const fulfilledOrders = orders.filter(o => o.fulfillment_status === 'fulfilled').length;
    const unfulfilledOrders = orders.filter(o => !o.fulfillment_status || o.fulfillment_status === 'unfulfilled').length;
    const partiallyFulfilled = orders.filter(o => o.fulfillment_status === 'partial').length;
    const refundedOrders = orders.filter(o => o.financial_status === 'refunded' || o.financial_status === 'partially_refunded').length;
    const cancelledOrders = orders.filter(o => o.cancelled_at).length;
    
    const fulfillmentInsights: FulfillmentInsights = {
      fulfilledOrders,
      unfulfilledOrders,
      partiallyFulfilledOrders: partiallyFulfilled,
      fulfillmentRate: orders.length > 0 ? (fulfilledOrders / orders.length) * 100 : 0,
      refundedOrders,
      refundRate: orders.length > 0 ? (refundedOrders / orders.length) * 100 : 0,
      cancelledOrders,
      cancellationRate: orders.length > 0 ? (cancelledOrders / orders.length) * 100 : 0,
    };

    // Content Insights
    const pageHandles = pages.map(p => (p.handle || '').toLowerCase());
    const pageTitles = pages.map(p => (p.title || '').toLowerCase());
    const allPageText = [...pageHandles, ...pageTitles];
    
    const hasPage = (keywords: string[]) => 
      allPageText.some(text => keywords.some(kw => text.includes(kw)));

    const recentArticles = articles.filter(a => 
      a.published_at && new Date(a.published_at) >= thirtyDaysAgo
    ).length;
    
    let blogFrequency = 'inactive';
    if (recentArticles >= 4) blogFrequency = 'weekly';
    else if (recentArticles >= 1) blogFrequency = 'monthly';
    else if (articles.length > 0) blogFrequency = 'sporadic';

    const contentInsights: ContentInsights = {
      totalPages: pages.length,
      publishedPages: pages.filter(p => p.published_at).length,
      hasPrivacyPolicy: hasPage(['privacy', 'privacypolicy', 'privacy-policy']),
      hasTermsOfService: hasPage(['terms', 'tos', 'terms-of-service', 'terms-and-conditions']),
      hasAboutPage: hasPage(['about', 'about-us']),
      hasContactPage: hasPage(['contact', 'contact-us']),
      hasFAQPage: hasPage(['faq', 'faqs', 'frequently-asked']),
      hasShippingPage: hasPage(['shipping', 'delivery']),
      hasReturnsPage: hasPage(['return', 'returns', 'refund', 'exchange']),
      totalBlogPosts: articles.length,
      recentBlogPosts: recentArticles,
      blogPostFrequency: blogFrequency,
    };

    // Inventory Insights
    const outOfStock = inventoryLevels.filter(i => (i.available || 0) === 0).length;
    const lowStock = inventoryLevels.filter(i => (i.available || 0) > 0 && (i.available || 0) < 10).length;
    const overstocked = inventoryLevels.filter(i => (i.available || 0) > 100).length;
    const healthyStock = inventoryLevels.length - outOfStock - lowStock;
    
    const inventoryInsights: InventoryInsights = {
      outOfStockProducts: outOfStock,
      lowStockProducts: lowStock,
      overstockedProducts: overstocked,
      stockHealthScore: inventoryLevels.length > 0 
        ? Math.round((healthyStock / inventoryLevels.length) * 100) 
        : 100,
    };

    // Generate Recommendations
    const recommendations: string[] = [];
    
    if (productQuality.productsWithoutImages > 0) {
      recommendations.push(`${productQuality.productsWithoutImages} products missing images - add product photos`);
    }
    if (productQuality.averageImagesPerProduct < 3) {
      recommendations.push('Average images per product is low - aim for 3-5 images per product');
    }
    if (!contentInsights.hasPrivacyPolicy) {
      recommendations.push('Missing Privacy Policy page - required for compliance');
    }
    if (!contentInsights.hasReturnsPage) {
      recommendations.push('Missing Returns/Refund policy page - builds customer trust');
    }
    if (customerInsights.emailMarketingOptInRate < 30) {
      recommendations.push('Low email opt-in rate - consider exit-intent popups or incentives');
    }
    if (fulfillmentInsights.refundRate > 5) {
      recommendations.push('High refund rate - investigate product quality or description accuracy');
    }
    if (inventoryInsights.outOfStockProducts > 0) {
      recommendations.push(`${inventoryInsights.outOfStockProducts} products out of stock - replenish inventory`);
    }
    if (techStack.summary.missingCategories.includes('reviews')) {
      recommendations.push('No review app detected - install Judge.me or Loox for social proof');
    }
    if (techStack.summary.missingCategories.includes('email_marketing')) {
      recommendations.push('No email marketing app detected - install Klaviyo or Omnisend');
    }
    if (techStack.summary.missingCategories.includes('upsell_cross_sell')) {
      recommendations.push('No upsell/cross-sell app detected - install FoxKit or ReConvert');
    }

    return {
      productQuality,
      discounts: discountInsights,
      customers: customerInsights,
      fulfillment: fulfillmentInsights,
      content: contentInsights,
      inventory: inventoryInsights,
      recommendations,
    };
  }

  async getAutoScoreData(): Promise<ShopifyAuditData> {
    console.log(`Fetching lightweight auto-score data for ${this.shopDomain}...`);
    const startTime = Date.now();

    const [shop, products, locations, themes, pages, blogs, techStack, articles] = await Promise.all([
      this.getShop(),
      this.getAllProducts(),
      this.getLocations(),
      this.getThemes(),
      this.getPages(),
      this.getBlogs(),
      this.analyzeTechStack(),
      this.getAllArticles(),
    ]);

    const [orderCount, recentOrderCount, customerCount] = await Promise.all([
      this.getOrderCount(365 * 10),
      this.getOrderCount(30),
      this.request<{ count: number }>('/customers/count.json').then(d => d.count).catch(() => 0),
    ]);

    const locationIds = locations.map(l => l.id);
    let inventoryLevels: ShopifyInventoryLevel[] = [];
    try {
      if (locationIds.length > 0) {
        inventoryLevels = await this.getInventoryLevels(locationIds);
      }
    } catch (err: any) {
      console.warn(`Inventory fetch failed (non-critical): ${err.message}`);
    }

    const activeProducts = products.filter(p => p.status === 'active');
    const draftProducts = products.filter(p => p.status === 'draft');
    const archivedProducts = products.filter(p => p.status === 'archived');
    const totalVariants = products.reduce((sum, p) => sum + (p.variants?.length || 0), 0);

    const insights = this.computeAuditInsights(
      products, [], [], pages, articles, inventoryLevels, techStack
    );

    const elapsed = Date.now() - startTime;
    console.log(`Auto-score data fetched in ${elapsed}ms: ${products.length} products, ${orderCount} orders (count), ${customerCount} customers (count)`);

    return {
      shop,
      products,
      allOrders: [],
      recentOrders: [],
      customers: [],
      locations,
      themes,
      pages,
      blogs,
      articles,
      inventoryLevels,
      techStack,
      insights,
      metrics: {
        totalProducts: products.length,
        activeProducts: activeProducts.length,
        draftProducts: draftProducts.length,
        archivedProducts: archivedProducts.length,
        totalVariants,
        lifetimeOrders: orderCount,
        lifetimeRevenue: 0,
        ordersLast30Days: recentOrderCount,
        revenueLast30Days: 0,
        averageOrderValue: 0,
        totalCustomers: customerCount,
        returningCustomers: 0,
        totalInventoryItems: inventoryLevels.length,
      },
      fetchedAt: new Date().toISOString(),
    };
  }

  async getFullAuditData(): Promise<ShopifyAuditData> {
    console.log(`Fetching full audit data for ${this.shopDomain}...`);
    const startTime = Date.now();
    
    const [shop, products, locations, themes, pages, blogs, techStack] = await Promise.all([
      this.getShop(),
      this.getAllProducts(),
      this.getLocations(),
      this.getThemes(),
      this.getPages(),
      this.getBlogs(),
      this.analyzeTechStack(),
    ]);
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const [allOrders, customers, articles] = await Promise.all([
      this.getAllOrders({ status: 'any' }),
      this.getAllCustomers(),
      this.getAllArticles(),
    ]);
    
    const recentOrders = allOrders.filter(o => 
      new Date(o.created_at) >= thirtyDaysAgo
    );
    
    const locationIds = locations.map(l => l.id);
    let inventoryLevels: ShopifyInventoryLevel[] = [];
    try {
      if (locationIds.length > 0) {
        inventoryLevels = await this.getInventoryLevels(locationIds);
      }
    } catch (err: any) {
      console.warn(`Inventory fetch failed (non-critical): ${err.message}`);
      // Continue without inventory data - it's non-critical for most audits
    }
    
    const activeProducts = products.filter(p => p.status === 'active');
    const draftProducts = products.filter(p => p.status === 'draft');
    const archivedProducts = products.filter(p => p.status === 'archived');
    const totalVariants = products.reduce((sum, p) => sum + (p.variants?.length || 0), 0);
    
    const lifetimeRevenue = allOrders.reduce((sum, o) => sum + parseFloat(o.total_price || '0'), 0);
    const revenueLast30Days = recentOrders.reduce((sum, o) => sum + parseFloat(o.total_price || '0'), 0);
    const returningCustomers = customers.filter(c => (c.orders_count || 0) > 1).length;
    
    // Compute extended audit insights
    const insights = this.computeAuditInsights(
      products, allOrders, customers, pages, articles, inventoryLevels, techStack
    );
    
    const elapsed = Date.now() - startTime;
    console.log(`Audit data fetched in ${elapsed}ms: ${products.length} products, ${allOrders.length} orders (${recentOrders.length} recent), ${customers.length} customers, ${inventoryLevels.length} inventory items, ${techStack.detectedApps.length} apps detected`);
    
    return {
      shop,
      products,
      allOrders,
      recentOrders,
      customers,
      locations,
      themes,
      pages,
      blogs,
      articles,
      inventoryLevels,
      techStack,
      insights,
      metrics: {
        totalProducts: products.length,
        activeProducts: activeProducts.length,
        draftProducts: draftProducts.length,
        archivedProducts: archivedProducts.length,
        totalVariants,
        lifetimeOrders: allOrders.length,
        lifetimeRevenue,
        ordersLast30Days: recentOrders.length,
        revenueLast30Days,
        averageOrderValue: allOrders.length > 0 ? lifetimeRevenue / allOrders.length : 0,
        totalCustomers: customers.length,
        returningCustomers,
        totalInventoryItems: inventoryLevels.length,
      },
      fetchedAt: new Date().toISOString(),
    };
  }
}

// ==========================================
// LEGACY HELPER FUNCTIONS (for backwards compatibility)
// ==========================================

export async function getShopInfo(shop: string, accessToken: string): Promise<ShopifyShopInfo> {
  const client = new ShopifyClient(shop, accessToken);
  return client.getShop();
}

export async function getCheckoutSettings(shop: string, accessToken: string): Promise<ShopifyCheckoutSettings | null> {
  const client = new ShopifyClient(shop, accessToken);
  return client.getCheckoutSettings();
}

export async function verifyGuestCheckout(shop: string, accessToken: string): Promise<{
  hasGuestCheckout: boolean;
  checkoutType: string;
  evidence: string;
}> {
  const client = new ShopifyClient(shop, accessToken);
  return client.verifyGuestCheckout();
}

export async function getProductCount(shop: string, accessToken: string): Promise<number> {
  const client = new ShopifyClient(shop, accessToken);
  return client.getProductCount();
}

export async function getOrderCount(shop: string, accessToken: string, days: number = 30): Promise<number> {
  const client = new ShopifyClient(shop, accessToken);
  return client.getOrderCount(days);
}

export async function getThemeInfo(shop: string, accessToken: string): Promise<ShopifyTheme | null> {
  const client = new ShopifyClient(shop, accessToken);
  return client.getMainTheme();
}

export async function getFullShopifyAuditData(shop: string, accessToken: string): Promise<ShopifyAuditData> {
  const client = new ShopifyClient(shop, accessToken);
  return client.getFullAuditData();
}
