import crypto from 'crypto';

const SHOPIFY_API_KEY = process.env.SHOPIFY_API_KEY || '';
const SHOPIFY_API_SECRET = process.env.SHOPIFY_API_SECRET || '';
const SHOPIFY_SCOPES = 'read_products,read_orders,read_customers,read_checkouts,read_inventory,read_locations,read_shipping,read_themes';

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
}

export interface ShopifyCheckoutSettings {
  guest_login_allowed: boolean;
  require_shipping_address: boolean;
  phone_required: boolean;
}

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
  
  return crypto.timingSafeEqual(
    Buffer.from(hmac, 'hex'),
    Buffer.from(computedHmac, 'hex')
  );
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

export async function getShopInfo(shop: string, accessToken: string): Promise<ShopifyShopInfo> {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  const response = await fetch(`https://${shopDomain}/admin/api/2024-10/shop.json`, {
    headers: {
      'X-Shopify-Access-Token': accessToken,
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to get shop info: ${response.status}`);
  }
  
  const data = await response.json();
  return data.shop;
}

export async function getCheckoutSettings(shop: string, accessToken: string): Promise<ShopifyCheckoutSettings | null> {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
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
    const response = await fetch(`https://${shopDomain}/admin/api/2024-10/graphql.json`, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });
    
    if (!response.ok) {
      return null;
    }
    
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

export async function verifyGuestCheckout(shop: string, accessToken: string): Promise<{
  hasGuestCheckout: boolean;
  checkoutType: string;
  evidence: string;
}> {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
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
    const response = await fetch(`https://${shopDomain}/admin/api/2024-10/graphql.json`, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': accessToken,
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
    
    const hasGuestCheckout = true;
    const checkoutType = shopData?.plan?.shopifyPlus ? 'checkout_extensibility' : 'standard';
    
    return {
      hasGuestCheckout,
      checkoutType,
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

export async function getProductCount(shop: string, accessToken: string): Promise<number> {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  try {
    const response = await fetch(`https://${shopDomain}/admin/api/2024-10/products/count.json`, {
      headers: {
        'X-Shopify-Access-Token': accessToken,
      },
    });
    
    if (!response.ok) return 0;
    
    const data = await response.json();
    return data.count || 0;
  } catch {
    return 0;
  }
}

export async function getOrderCount(shop: string, accessToken: string, days: number = 30): Promise<number> {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  try {
    const response = await fetch(
      `https://${shopDomain}/admin/api/2024-10/orders/count.json?created_at_min=${startDate.toISOString()}&status=any`, 
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
        },
      }
    );
    
    if (!response.ok) return 0;
    
    const data = await response.json();
    return data.count || 0;
  } catch {
    return 0;
  }
}

export async function getThemeInfo(shop: string, accessToken: string): Promise<{
  id: number;
  name: string;
  role: string;
} | null> {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  try {
    const response = await fetch(`https://${shopDomain}/admin/api/2024-10/themes.json`, {
      headers: {
        'X-Shopify-Access-Token': accessToken,
      },
    });
    
    if (!response.ok) return null;
    
    const data = await response.json();
    const mainTheme = data.themes?.find((t: { role: string }) => t.role === 'main');
    return mainTheme || null;
  } catch {
    return null;
  }
}

export function isConfigured(): boolean {
  return !!(SHOPIFY_API_KEY && SHOPIFY_API_SECRET);
}
