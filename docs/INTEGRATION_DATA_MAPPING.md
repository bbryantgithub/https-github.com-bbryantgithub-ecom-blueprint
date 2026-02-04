# Integration Data Mapping: GA4 & Shopify → Audit Sectors

This document maps available data from GA4 and Shopify integrations to all 32 audit sectors, showing what can be verified automatically vs. manually.

## Available Integration Data

### Shopify Data (via Admin API)
| Data Type | Fields Available |
|-----------|------------------|
| **Shop Info** | name, email, domain, currency, country, timezone, plan_name, checkout_api_supported |
| **Products** | id, title, status, vendor, product_type, variants, images, tags, inventory_quantity |
| **Orders** | id, total_price, currency, financial_status, fulfillment_status, customer, line_items, created_at |
| **Customers** | id, email, orders_count, total_spent, tags, accepts_marketing, verified_email |
| **Themes** | id, name, role (main/unpublished), theme_store_id |
| **Pages** | id, title, handle, body_html, published_at |
| **Blogs/Articles** | blog_id, title, author, content, published_at, tags |
| **Inventory** | inventory_item_id, location_id, available, updated_at |
| **Locations** | id, name, active, fulfills_online_orders |
| **Checkout Settings** | customer_accounts_v2 (DISABLED/OPTIONAL/REQUIRED) |

### Computed Shopify Metrics
- totalProducts, activeProducts, draftProducts, archivedProducts
- totalVariants
- lifetimeOrders, lifetimeRevenue
- ordersLast30Days, revenueLast30Days
- averageOrderValue (AOV)
- totalCustomers, returningCustomers
- totalInventoryItems

### Shopify Tech Stack Detection (NEW)
The system now detects installed Shopify apps by analyzing script tags and metafield definitions.

| App Category | Example Apps Detected | Audit Sectors Impacted |
|--------------|----------------------|------------------------|
| **SEO** | Plug in SEO, SEO Manager, Smart SEO, SEOAnt | SEO (6) |
| **Email Marketing** | Klaviyo, Mailchimp, Omnisend, Privy, Drip | CRM & Email (13), Customer Retention (3) |
| **Reviews** | Judge.me, Loox, Yotpo, Stamped.io, Okendo, Trustpilot | Social Proof (14), Customer Experience (8) |
| **Upsell/Cross-sell** | FoxKit, Bold Upsell, ReConvert, Candy Rack, AfterSell | CRO (28), Merchandising (7), Checkout (1) |
| **Discounts** | Ultimate Special Offers, Bold Discounts, Bundle Builder | Offers & Incentives (18), CRO (28) |
| **Loyalty/Rewards** | Smile.io, LoyaltyLion, Rise.ai, ReferralCandy | Customer Retention (3), Loyalty features |
| **Chat/Support** | Gorgias, Tidio, Zendesk, Intercom, Crisp, Tawk.to | Customer Support (17), Customer Experience (8) |
| **Analytics** | Lucky Orange, Hotjar, Microsoft Clarity, Triple Whale | Metrics & Analytics (2), BI & Reporting (19) |
| **Shipping** | ShipStation, ShipBob, AfterShip, Easyship | Delivery & Returns (10) |
| **Payments** | Klarna, Afterpay, Sezzle, Affirm, PayPal | Checkout Process (1), Payments |
| **Subscription** | ReCharge, Bold Subscriptions, Skio, Loop | Advanced E-commerce (22), Retention (3) |
| **Page Builder** | PageFly, GemPages, Shogun, Zipify Pages | UX & Design (16), CRO (28) |
| **Popup/Conversion** | Justuno, OptinMonster, Wheelio | CRO (28), Popup features |
| **Social Proof** | FOMO, Sales Pop, Nudgify, ProveSource | Social Proof (14), CRO (28) |
| **Search** | Searchanise, Boost Commerce, Algolia | Website Search (12) |
| **Translation** | Weglot, Langify, Transcy | Internationalization (26) |

### How Tech Stack Impacts Audit Scoring

| If App Detected | Audit Feature | Score Impact |
|-----------------|---------------|--------------|
| Klaviyo/Omnisend | Email marketing capability | +2-4 points |
| Judge.me/Loox | Product reviews present | +3-4 points |
| FoxKit/Bold | Cross-sell functionality | +2-3 points |
| Gorgias/Tidio | Live chat support | +2-3 points |
| ReCharge | Subscription capability | +3-4 points |
| Klarna/Afterpay | Buy-now-pay-later | +2-3 points |
| Lucky Orange/Hotjar | Session recording/heatmaps | +2-3 points |
| PageFly/GemPages | Custom landing pages | +1-2 points |
| AfterShip | Order tracking | +2-3 points |
| Weglot | Multi-language support | +3-4 points |

### Missing App Categories = Audit Recommendations

When app category is missing, generate recommendations:

| Missing Category | Recommendation Priority | Suggested Apps |
|-----------------|------------------------|----------------|
| Email Marketing | Critical | Klaviyo, Omnisend |
| Reviews | High | Judge.me, Loox |
| Chat Support | Medium | Gorgias, Tidio |
| Upsell/Cross-sell | High | FoxKit, ReConvert |
| Analytics (beyond GA4) | Medium | Lucky Orange, Hotjar |
| Loyalty | Medium | Smile.io, LoyaltyLion |

### GA4 Data (via Data API)
| Data Type | Fields Available |
|-----------|------------------|
| **Core Metrics** | totalUsers, sessions, transactions, totalRevenue |
| **Channel Breakdown** | channel (Organic Search, Paid Search, Direct, etc.), users, sessions, conversions, revenue |
| **Province Analytics** | region/province, users, sessions, conversions, revenue |
| **Device Analytics** | deviceCategory (desktop/mobile/tablet), users, sessions, conversions, revenue |
| **Product Analytics** | itemName, itemCategory, itemRevenue, itemsPurchased |
| **Top Pages** | pagePath, screenPageViews, averageSessionDuration |
| **Conversion Funnel** | page_view → view_item → add_to_cart → begin_checkout → purchase (users at each step, dropoff rates) |

---

## Sector-by-Sector Integration Mapping

### 1. Checkout Process (45 features)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Guest Checkout | `checkout_settings.customer_accounts_v2` | - | ✅ |
| Checkout Conversion | - | `begin_checkout → purchase` funnel | ✅ |
| Payment Methods | Shop plan/checkout API | - | Partial |
| Express Checkout | Theme code detection | - | ✅ |
| Cart Abandonment | Orders vs Checkout starts | `add_to_cart → begin_checkout` dropoff | ✅ |
| Trust Signals | Theme/page content | - | Manual |

### 2. Metrics & Analytics (8 features)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| GA4 Implementation | - | Connection status, property ID | ✅ |
| E-commerce Tracking | - | `transactions`, `totalRevenue` present | ✅ |
| Conversion Tracking | - | Conversion funnel data completeness | ✅ |
| Enhanced E-commerce | - | `itemName`, product events present | ✅ |
| Event Tracking | - | Event variety, custom events | ✅ |
| Cross-domain Tracking | - | Multiple domains in data | ✅ |
| Tag Management | - | - | Manual (GTM check) |
| Data Accuracy | Shopify revenue vs GA4 revenue comparison | Revenue match % | ✅ |

### 3. Customer Retention & CRM (19 features)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Customer Accounts | `checkout_settings.customer_accounts_v2` | - | ✅ |
| Repeat Purchase Rate | `customers.orders_count > 1` / total | Returning users % | ✅ |
| Customer Segmentation | `customers.tags`, `total_spent` | User cohorts | Partial |
| Email Marketing Opt-in | `customers.accepts_marketing` % | - | ✅ |
| Customer LTV | `customers.total_spent` distribution | Revenue per user | ✅ |
| Win-back Campaigns | Orders gap analysis | User return frequency | ✅ |
| Loyalty Program | Customer tags, order patterns | - | Partial |
| VIP Identification | Top spenders from orders | Top revenue users | ✅ |

### 4. Organic Social Media (19 features)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Social Traffic | - | Channel = "Organic Social" metrics | ✅ |
| Social Conversion | - | Social channel conversions/revenue | ✅ |
| Social Share Buttons | Theme/page code | - | Manual |
| UGC Integration | - | Referral sources analysis | Partial |
| Social Proof | Product tags, reviews apps | - | Manual |

### 5. Paid Media (22 features)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Paid Search Performance | - | Channel = "Paid Search" conversions | ✅ |
| Paid Social Performance | - | Channel = "Paid Social" conversions | ✅ |
| Display Advertising | - | Channel = "Display" metrics | ✅ |
| ROAS Tracking | - | Revenue / (estimated spend from conversions) | Partial |
| Campaign Attribution | - | Source/medium analysis | ✅ |
| Landing Page Performance | - | Top pages by conversion rate | ✅ |
| Audience Targeting | - | Device, geo, behavior patterns | ✅ |

### 6. Technical & On-Page SEO (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Organic Traffic Health | - | Channel = "Organic Search" trend | ✅ |
| Top Organic Pages | - | Top pages from organic source | ✅ |
| Product SEO | Product titles, descriptions | Product page views | ✅ |
| Blog SEO | Articles content, titles | Blog page performance | ✅ |
| Page Indexability | Pages list, published status | - | ✅ |
| Internal Linking | Page/article content analysis | User flow patterns | Partial |

### 7. Merchandising (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Product Catalog Health | Active/draft/archived counts | - | ✅ |
| Inventory Levels | `inventoryLevels.available` | - | ✅ |
| Out of Stock Detection | Products with 0 inventory | - | ✅ |
| Product Performance | - | `itemRevenue`, `itemsPurchased` | ✅ |
| Category Performance | Product types, vendors | itemCategory analysis | ✅ |
| Best Sellers | Order line items analysis | Top products by revenue | ✅ |
| Dead Stock | Low/no sales products | Products with views but no purchases | ✅ |
| Product Variants | Variant count per product | - | ✅ |
| Product Images | Images array per product | - | ✅ |

### 8. Customer Experience (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Bounce Rate | - | Session bounce analysis | ✅ |
| Session Duration | - | averageSessionDuration | ✅ |
| User Flow | - | Page path progression | ✅ |
| Mobile Experience | - | Device breakdown (mobile %) | ✅ |
| Checkout Experience | Checkout API features | Checkout funnel dropoff | ✅ |
| Error Rates | - | Error events if tracked | Partial |

### 9. Server & CDN (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Platform Detection | Shop info, plan | - | ✅ |
| CDN Usage | Shopify handles this | - | ✅ (Shopify) |
| Geographic Performance | - | Province/region response patterns | Partial |

### 10. Delivery & Returns (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Fulfillment Locations | Locations count, active status | - | ✅ |
| Shipping Options | Shop checkout settings | - | Partial |
| Order Fulfillment Rate | fulfillment_status analysis | - | ✅ |
| Return Rate | Refunded orders % | - | ✅ |
| Delivery Time | Order → fulfillment date analysis | - | ✅ |

### 11. Website Performance (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Page Load Impact | - | Bounce rate by page | ✅ |
| Mobile Performance | - | Mobile conversion vs desktop | ✅ |
| Performance by Device | - | Device category metrics | ✅ |
| Peak Traffic Handling | - | Session patterns over time | ✅ |

### 12. Website Search (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Search Usage | - | Search events if tracked | Partial |
| Search Conversion | - | Search → purchase path | Partial |
| Zero Results | - | Search terms with no results | Manual |

### 13. CRM & Email Marketing (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Email Opt-in Rate | `accepts_marketing` % | - | ✅ |
| Email Channel Performance | - | Channel = "Email" metrics | ✅ |
| Email Conversion Rate | - | Email source conversions | ✅ |
| Customer Communication | Order email presence | - | Partial |

### 14. Social Proof & Reviews (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Review App Detection | Theme code, apps | - | Manual |
| Social Traffic | - | Social referral metrics | ✅ |
| UGC Impact | - | Social source conversion rate | ✅ |

### 15. Inventory Management (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Stock Levels | `inventoryLevels` data | - | ✅ |
| Multi-location Inventory | Locations count | - | ✅ |
| Low Stock Alerts | Items < threshold | - | ✅ |
| Dead Stock Detection | Low sales + high inventory | Low view products | ✅ |
| Inventory Turnover | Orders vs inventory ratio | Product velocity | ✅ |
| Stockout Frequency | Historical 0-stock periods | - | ✅ |

### 16. UX & Design (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Theme Quality | Theme store ID, name | - | ✅ |
| Mobile Responsiveness | - | Mobile bounce rate | ✅ |
| User Engagement | - | Pages per session, duration | ✅ |
| Navigation Effectiveness | - | Page flow patterns | ✅ |
| Visual Hierarchy | Theme analysis | - | Manual |

### 17. Customer Support (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Contact Page Presence | Pages list | Contact page views | ✅ |
| Support Channel Options | Page content | - | Manual |
| FAQ/Help Section | Pages/articles | Help page engagement | ✅ |

### 18. Offers & Incentives (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Discount Usage | Order discount codes | - | ✅ |
| Promotion Effectiveness | Discounted order % | Promo campaign conversions | ✅ |
| Average Discount Rate | Discount amount vs total | - | ✅ |
| First Purchase Offers | New customer order patterns | New user conversion rate | ✅ |

### 19. BI & Reporting (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Data Availability | All Shopify data accessible | All GA4 data accessible | ✅ |
| Revenue Accuracy | Shopify revenue | GA4 revenue | ✅ (compare) |
| Attribution Clarity | - | Channel attribution completeness | ✅ |
| Trend Analysis | Order trends | Traffic/conversion trends | ✅ |

### 20. Legal & Compliance (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Privacy Policy | Pages list | - | ✅ |
| Terms of Service | Pages list | - | ✅ |
| Cookie Consent | - | Consent mode data | Partial |
| GDPR Compliance | Customer data handling | - | Manual |

### 21. Core Web Vitals (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Mobile Performance | - | Mobile user experience | ✅ |
| Page Experience | - | Engagement metrics by page | ✅ |
| Speed Impact | - | Bounce rate correlation | ✅ |

### 22. Advanced E-commerce (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Product Variants | Variant complexity | - | ✅ |
| Cross-sell Opportunity | Product relationships | Product affinity | ✅ |
| Bundle Detection | Multi-item orders | - | ✅ |
| Subscription Model | Recurring order patterns | Returning purchasers | ✅ |

### 23. AI & Machine Learning (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Personalization Potential | Customer segments | User behavior data | ✅ |
| Recommendation Data | Purchase patterns | Product view → purchase | ✅ |
| Predictive Analytics | Historical orders | Conversion patterns | ✅ |

### 24. Sustainability & Ethics (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Sustainability Pages | Pages/articles | Sustainability page views | ✅ |
| Ethical Product Tags | Product tags | - | ✅ |

### 25. Voice Commerce (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Voice Search Ready | Product data structure | - | Partial |

### 26. Internationalization (i18n) (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Multi-currency | Shop currency settings | Revenue by country | ✅ |
| Geographic Reach | - | Province/country breakdown | ✅ |
| Local Market Performance | - | Conversion by region | ✅ |
| Language Detection | Theme/page content | - | Manual |

### 27. API & Integrations (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Shopify API Access | Connection status | - | ✅ |
| GA4 Integration | - | Connection status | ✅ |
| Third-party Apps | Theme code, checkout | - | Partial |

### 28. Conversion Rate Optimization (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Overall Conversion Rate | Orders / (estimated visits) | transactions / sessions | ✅ |
| Funnel Analysis | - | Full conversion funnel | ✅ |
| A/B Testing | - | Variant performance | Manual |
| Checkout Conversion | - | begin_checkout → purchase | ✅ |
| Add to Cart Rate | - | view_item → add_to_cart | ✅ |
| Mobile Conversion | - | Mobile device conversion % | ✅ |
| Desktop Conversion | - | Desktop conversion % | ✅ |

### 29. Omnichannel Experience (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Multi-location | Locations list | - | ✅ |
| Click & Collect | Fulfillment options | - | Partial |
| Cross-channel Attribution | - | Channel paths | ✅ |

### 30. Advanced Security & Fraud (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Fraud Indicators | Order risk flags | - | ✅ |
| Payment Security | Checkout settings | - | ✅ (Shopify handles) |
| SSL/HTTPS | Shop domain | - | ✅ |

### 31. Accessibility (WCAG 2.1 AA) (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Alt Text Coverage | Product images | - | ✅ |
| Page Structure | Pages content | - | Partial |
| Theme Accessibility | Theme info | - | Manual |

### 32. Code Quality & Technical Debt (varies)
| Feature Area | Shopify Data | GA4 Data | Auto-Detect |
|--------------|--------------|----------|-------------|
| Theme Age | Theme created date | - | ✅ |
| Custom Code | Theme customization | - | Manual |
| App Bloat | - | Performance metrics | Partial |

---

## Priority Implementation Order

### Phase 1: High-Value Auto-Detection (Already Available)
1. Guest Checkout verification (CHK-001) ✅
2. Customer account status ✅
3. Product/inventory metrics ✅
4. Order/revenue metrics ✅

### Phase 2: GA4-Powered Detection (Next Priority)
1. Conversion funnel analysis (all 5 steps)
2. Channel performance breakdown
3. Device performance comparison
4. Top products by revenue
5. Revenue accuracy check (Shopify vs GA4)

### Phase 3: Advanced Cross-Integration
1. Dead stock detection (low views + high inventory)
2. Customer LTV correlation
3. Geographic performance optimization
4. Repeat purchase pattern analysis

### Phase 4: Derived Insights
1. ROAS estimation by channel
2. Product affinity / cross-sell opportunities
3. Seasonal trend detection
4. Churn risk identification

---

## Data Quality Indicators

| Indicator | Calculation | Healthy Threshold |
|-----------|-------------|-------------------|
| Revenue Match | Shopify rev / GA4 rev | 90-110% |
| Order Match | Shopify orders / GA4 transactions | 90-110% |
| Data Freshness | Last sync timestamp | < 24 hours |
| Coverage | Data points available / expected | > 80% |

---

## Usage in Audit Findings

When generating audit findings, the system should:

1. **Auto-score features** where integration data provides clear pass/fail criteria
2. **Pre-fill evidence** with actual data values from integrations
3. **Highlight discrepancies** between expected and actual values
4. **Calculate impact** based on revenue and traffic data
5. **Prioritize recommendations** based on revenue opportunity

Example auto-finding:
```json
{
  "feature_code": "CHK-001",
  "feature_name": "Guest Checkout",
  "auto_detected": true,
  "score": 4,
  "evidence": {
    "source": "shopify_api",
    "value": "customer_accounts_v2 = OPTIONAL",
    "verified_at": "2026-02-04T13:00:00Z"
  },
  "impact": "Enables all visitors to purchase without account creation"
}
```

---

## Computed Audit Insights (NEW)

The system now computes the following additional insights from raw data:

### Product Quality Insights
| Insight | Calculation | Audit Use |
|---------|-------------|-----------|
| Products with images | Count of products with at least 1 image | UX/Design scoring |
| Average images per product | Total images / products | Merchandising quality |
| Products with alt text | Products where images have alt text | SEO + Accessibility |
| Products with short titles | Titles < 20 chars | SEO scoring |
| Products with long descriptions | Body HTML > 100 chars | Content quality |
| Products with variants | Variant count > 1 | Merchandising complexity |
| Products with tags | Has tags array | SEO + filtering |

### Discount & Offers Insights
| Insight | Calculation | Audit Use |
|---------|-------------|-----------|
| Orders with discounts | Orders containing discount codes | Promotion effectiveness |
| Discount usage rate | % of orders with discounts | Offers & Incentives scoring |
| Average discount amount | Sum of discounts / count | Revenue impact |
| Top discount codes | Most used codes + revenue | Strategy analysis |
| Unique discount codes | Count of unique codes used | Variety analysis |

### Customer Health Insights
| Insight | Calculation | Audit Use |
|---------|-------------|-----------|
| New customers | orders_count = 1 | Acquisition analysis |
| Returning customers | orders_count > 1 | Retention scoring |
| VIP customers | total_spent > R5000 | Loyalty potential |
| Email opt-in rate | accepts_marketing % | CRM scoring |
| Verified emails | verified_email % | Email deliverability |
| Customer LTV | Total spent / customers | Revenue potential |
| Orders per customer | Total orders / customers | Retention metric |

### Fulfillment & Operations Insights
| Insight | Calculation | Audit Use |
|---------|-------------|-----------|
| Fulfillment rate | Fulfilled / total orders % | Operations scoring |
| Refund rate | Refunded orders % | Quality/trust issues |
| Cancellation rate | Cancelled orders % | UX/trust issues |
| Unfulfilled orders | Pending fulfillment count | Operational health |

### Content Compliance Insights
| Insight | Calculation | Audit Use |
|---------|-------------|-----------|
| Has Privacy Policy | Page with "privacy" in handle/title | Legal compliance |
| Has Terms of Service | Page with "terms" in handle/title | Legal compliance |
| Has About page | Page with "about" in handle/title | Trust signals |
| Has Contact page | Page with "contact" in handle/title | Customer support |
| Has FAQ page | Page with "faq" in handle/title | Self-service support |
| Has Shipping page | Page with "shipping" in handle/title | Transparency |
| Has Returns page | Page with "return" in handle/title | Trust signals |
| Blog frequency | Posts per month calculation | Content marketing |

### Inventory Health Insights
| Insight | Calculation | Audit Use |
|---------|-------------|-----------|
| Out of stock products | Available = 0 | Revenue loss risk |
| Low stock products | Available < 10 | Replenishment alerts |
| Overstocked products | Available > 100 | Capital tied up |
| Stock health score | % healthy stock level | Inventory management |

### Auto-Generated Recommendations
Based on insights, the system generates prioritized recommendations:
- Missing required pages (Privacy Policy, Terms)
- Low email opt-in rates
- High refund rates
- Out of stock inventory
- Missing app categories (reviews, email marketing, etc.)
- Low product image coverage
- Inactive blog

---

## Summary: Total Data Points Available

| Source | Data Points | Auto-Detect Ready |
|--------|-------------|-------------------|
| Shopify Core Data | 12 object types | ✅ |
| Shopify Tech Stack | 70+ apps, 16 categories | ✅ |
| Shopify Computed Insights | 40+ metrics | ✅ |
| GA4 Analytics | 15+ report types | ✅ |
| Combined Insights | 10+ cross-platform metrics | ✅ |

**Total: 100+ data points for audit automation**
