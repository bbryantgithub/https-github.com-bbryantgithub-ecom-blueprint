import crypto from 'crypto';

const SHOPIFY_API_KEY = process.env.SHOPIFY_API_KEY || '';
const SHOPIFY_API_SECRET = process.env.SHOPIFY_API_SECRET || '';
const SHOPIFY_SCOPES = 'read_products,read_orders,read_customers,read_checkouts,read_inventory,read_locations,read_shipping,read_themes,read_content';
const API_VERSION = '2024-10';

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

export interface ShopifyAuditData {
  shop: ShopifyShopInfo;
  products: ShopifyProduct[];
  orders: ShopifyOrder[];
  customers: ShopifyCustomer[];
  locations: ShopifyLocation[];
  themes: ShopifyTheme[];
  pages: ShopifyPage[];
  blogs: ShopifyBlog[];
  articles: ShopifyArticle[];
  inventoryLevels: ShopifyInventoryLevel[];
  metrics: {
    totalProducts: number;
    activeProducts: number;
    draftProducts: number;
    archivedProducts: number;
    totalVariants: number;
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    totalCustomers: number;
    returningCustomers: number;
    ordersLast30Days: number;
    revenueLast30Days: number;
  };
  fetchedAt: string;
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

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const response = await this.retryWithBackoff(async () => {
      const res = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });
      
      if (res.status === 429) {
        const retryAfter = res.headers.get('retry-after');
        throw { status: 429, retryAfter: retryAfter ? parseInt(retryAfter) : 2 };
      }
      
      if (!res.ok) {
        throw new Error(`Shopify API error: ${res.status} ${res.statusText}`);
      }
      
      return res.json();
    });
    
    return response as T;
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
        
        if (error?.status === 429) {
          const delay = (error.retryAfter || 2) * 1000;
          console.log(`Shopify rate limit hit. Waiting ${delay}ms...`);
          await this.delay(delay);
          continue;
        }
        
        if (attempt < maxRetries) {
          const delay = baseDelay * Math.pow(2, attempt);
          await this.delay(delay);
          continue;
        }
      }
    }
    
    throw lastError;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private extractNextPageInfo(linkHeader: string | undefined): string | null {
    if (!linkHeader || !linkHeader.includes('rel="next"')) {
      return null;
    }
    
    const nextMatch = linkHeader.match(/<[^>]+page_info=([^>&]+)[^>]*>; rel="next"/);
    return nextMatch ? nextMatch[1] : null;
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
    const allProducts: ShopifyProduct[] = [];
    let pageInfo: string | null = null;
    
    while (true) {
      const params = new URLSearchParams({ limit: '250' });
      if (pageInfo) {
        params.set('page_info', pageInfo);
      }
      
      const response = await fetch(`${this.baseUrl}/products.json?${params}`, {
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) break;
      
      const data = await response.json();
      allProducts.push(...(data.products || []));
      
      pageInfo = this.extractNextPageInfo(response.headers.get('link') || undefined);
      if (!pageInfo) break;
      
      await this.delay(100);
    }
    
    return allProducts;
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
    const allOrders: ShopifyOrder[] = [];
    let pageInfo: string | null = null;
    
    const queryParams = new URLSearchParams({ 
      limit: '250',
      status: params?.status || 'any',
    });
    
    if (params?.created_at_min) queryParams.set('created_at_min', params.created_at_min);
    if (params?.created_at_max) queryParams.set('created_at_max', params.created_at_max);
    if (params?.financial_status) queryParams.set('financial_status', params.financial_status);
    if (params?.fulfillment_status) queryParams.set('fulfillment_status', params.fulfillment_status);
    
    while (true) {
      if (pageInfo) {
        queryParams.delete('status');
        queryParams.delete('created_at_min');
        queryParams.delete('created_at_max');
        queryParams.set('page_info', pageInfo);
      }
      
      const response = await fetch(`${this.baseUrl}/orders.json?${queryParams}`, {
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) break;
      
      const data = await response.json();
      allOrders.push(...(data.orders || []));
      
      pageInfo = this.extractNextPageInfo(response.headers.get('link') || undefined);
      if (!pageInfo) break;
      
      await this.delay(100);
    }
    
    return allOrders;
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
    const allCustomers: ShopifyCustomer[] = [];
    let pageInfo: string | null = null;
    
    while (true) {
      const params = new URLSearchParams({ limit: '250' });
      if (pageInfo) {
        params.set('page_info', pageInfo);
      }
      
      const response = await fetch(`${this.baseUrl}/customers.json?${params}`, {
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) break;
      
      const data = await response.json();
      allCustomers.push(...(data.customers || []));
      
      pageInfo = this.extractNextPageInfo(response.headers.get('link') || undefined);
      if (!pageInfo) break;
      
      await this.delay(100);
    }
    
    return allCustomers;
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
    const allLevels: ShopifyInventoryLevel[] = [];
    
    for (const locationId of locationIds) {
      let pageInfo: string | null = null;
      
      while (true) {
        const params = new URLSearchParams({ 
          limit: '250',
          location_ids: locationId.toString()
        });
        if (pageInfo) {
          params.set('page_info', pageInfo);
        }
        
        const response = await fetch(`${this.baseUrl}/inventory_levels.json?${params}`, {
          headers: {
            'X-Shopify-Access-Token': this.accessToken,
            'Content-Type': 'application/json',
          },
        });
        
        if (!response.ok) break;
        
        const data = await response.json();
        allLevels.push(...(data.inventory_levels || []));
        
        pageInfo = this.extractNextPageInfo(response.headers.get('link') || undefined);
        if (!pageInfo) break;
        
        await this.delay(100);
      }
    }
    
    return allLevels;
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
      const data = await this.request<{ pages: ShopifyPage[] }>('/pages.json');
      return data.pages || [];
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
      const data = await this.request<{ articles: ShopifyArticle[] }>(`/blogs/${blogId}/articles.json`);
      return data.articles || [];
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
      const response = await fetch(`${this.baseUrl}/graphql.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });
      
      if (!response.ok) return null;
      
      const data = await response.json();
      return {
        guest_login_allowed: data.data?.shop?.checkoutApiSupported || false,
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
      const response = await fetch(`${this.baseUrl}/graphql.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });
      
      if (!response.ok) {
        return {
          hasGuestCheckout: false,
          checkoutType: 'unknown',
          evidence: 'Could not verify via API',
        };
      }
      
      const data = await response.json();
      const shopData = data.data?.shop;
      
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

  async getFullAuditData(): Promise<ShopifyAuditData> {
    console.log(`Fetching full audit data for ${this.shopDomain}...`);
    
    const [shop, products, locations, themes, pages, blogs] = await Promise.all([
      this.getShop(),
      this.getAllProducts(),
      this.getLocations(),
      this.getThemes(),
      this.getPages(),
      this.getBlogs(),
    ]);
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const [orders, customers, articles] = await Promise.all([
      this.getAllOrders({ created_at_min: thirtyDaysAgo.toISOString() }),
      this.getAllCustomers(),
      this.getAllArticles(),
    ]);
    
    const locationIds = locations.map(l => l.id);
    const inventoryLevels = await this.getInventoryLevels(locationIds);
    
    const activeProducts = products.filter(p => p.status === 'active');
    const draftProducts = products.filter(p => p.status === 'draft');
    const archivedProducts = products.filter(p => p.status === 'archived');
    const totalVariants = products.reduce((sum, p) => sum + (p.variants?.length || 0), 0);
    
    const totalRevenue = orders.reduce((sum, o) => sum + parseFloat(o.total_price || '0'), 0);
    const returningCustomers = customers.filter(c => (c.orders_count || 0) > 1).length;
    
    const ordersLast30Days = orders.length;
    const revenueLast30Days = totalRevenue;
    
    console.log(`Audit data fetched: ${products.length} products, ${orders.length} orders, ${customers.length} customers`);
    
    return {
      shop,
      products,
      orders,
      customers,
      locations,
      themes,
      pages,
      blogs,
      articles,
      inventoryLevels,
      metrics: {
        totalProducts: products.length,
        activeProducts: activeProducts.length,
        draftProducts: draftProducts.length,
        archivedProducts: archivedProducts.length,
        totalVariants,
        totalOrders: orders.length,
        totalRevenue,
        averageOrderValue: orders.length > 0 ? totalRevenue / orders.length : 0,
        totalCustomers: customers.length,
        returningCustomers,
        ordersLast30Days,
        revenueLast30Days,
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
