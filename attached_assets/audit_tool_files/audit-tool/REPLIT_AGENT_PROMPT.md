# REPLIT AGENT PROMPT: eComBlueprint Audit Tool v5.0

Copy and paste this entire prompt into Replit Agent to build the e-commerce audit tool.

---

## PROJECT OVERVIEW

Build a comprehensive e-commerce website audit tool with the following specifications:

**Name:** eComBlueprint Audit Tool v5.0
**Language:** Python 3.11+
**Purpose:** Automated e-commerce website analyzer that evaluates online stores across 522 features in 31 audit sectors

## CORE REQUIREMENTS

### 1. Project Structure
```
/
├── main.py                 # Entry point with CLI
├── config.py               # Configuration, colors, constants
├── requirements.txt        # Dependencies
├── .replit                 # Replit configuration
├── core/
│   ├── __init__.py
│   ├── auditor.py          # Main audit orchestration
│   ├── browser.py          # Page fetching & DOM analysis
│   └── reporter.py         # HTML/JSON/PDF report generation
├── data/
│   ├── __init__.py
│   └── element_definitions.py  # All 522 feature definitions
└── reports/                # Output directory for generated reports
```

### 2. Dependencies (requirements.txt)
```
aiohttp>=3.9.0
beautifulsoup4>=4.12.0
lxml>=4.9.0
python-dateutil>=2.8.0
colorama>=0.4.6
```

### 3. Main Features Required

**A. Three Audit Modes:**
- Quick Mode: T1-AUTO checks only (~2-3 min)
- Standard Mode: T1 + T2-FLAG checks (~5-8 min)  
- Deep Mode: All checks with screenshots (~10-15 min)

**B. Technology Detection:**
- Detect e-commerce platforms (Shopify, Magento, WooCommerce, BigCommerce)
- Detect analytics tools (GA4, GTM, Hotjar, Clarity)
- Detect email marketing (Klaviyo, Omnisend, Mailchimp)
- Detect payment providers (Stripe, PayPal, Klarna, Afterpay)
- Detect BNPL providers including South African ones (Payflex, PayJustNow, HappyPay, Float, Mobicred)
- Detect CDN (Cloudflare, Fastly, Akamai)
- Detect review platforms (Yotpo, Judge.me, Stamped, Loox)
- Detect chat widgets (Gorgias, Zendesk, Intercom, Tidio)
- Optional BuiltWith API integration for enhanced detection

**C. Page Analysis:**
- Extract title, meta description, canonical URL
- Find H1 tags, images with alt text analysis
- Detect structured data (JSON-LD schemas)
- Check for specific CSS selectors (guest checkout, express pay, trust badges, etc.)
- Analyze scripts for technology fingerprinting

**D. Regional Auto-Detection:**
- `.co.za` domains → South Africa (ZAR)
- `.co.uk` domains → UK (GBP)
- `.com.au` domains → Australia (AUD)
- `.de/.fr/.nl` domains → EU (EUR)
- Other → US (USD)

**E. Report Generation:**
- HTML: Professional styled report with scores, charts, recommendations
- JSON: Machine-readable complete audit data
- PDF: Print-ready format (requires weasyprint)

### 4. The 31 Audit Sectors

Create these sectors with the specified weights:

| ID | Sector Name | Weight | Feature Count |
|----|-------------|--------|---------------|
| 1 | Checkout Process | 1.5x | 45 |
| 2 | Metrics & Analytics | 1.2x | 8 |
| 3 | Customer Retention & CRM | 1.3x | 19 |
| 4 | Organic Social Media | 0.8x | 19 |
| 5 | Paid Media | 1.0x | 22 |
| 6 | Technical & On-Page SEO | 1.4x | 28 |
| 7 | Merchandising | 1.3x | 32 |
| 8 | Customer Experience | 1.2x | 23 |
| 9 | Server & CDN | 1.5x | 15 |
| 10 | Delivery & Returns | 1.1x | 28 |
| 11 | Website Performance | 1.5x | 14 |
| 12 | Website Search | 1.0x | 16 |
| 13 | CRM & Email Marketing | 1.1x | 8 |
| 14 | Social Proof & Reviews | 1.2x | 18 |
| 15 | Inventory Management | 0.9x | 5 |
| 16 | UX & Design | 1.3x | 21 |
| 17 | Customer Support | 1.0x | 9 |
| 18 | Offers & Incentives | 1.0x | 8 |
| 19 | BI & Reporting | 1.2x | 13 |
| 20 | Legal & Compliance | 1.4x | 11 |
| 21 | Core Web Vitals | 1.5x | 12 |
| 22 | Advanced E-commerce | 1.2x | 18 |
| 23 | AI & Machine Learning | 1.1x | 18 |
| 24 | Sustainability & Ethics | 0.8x | 12 |
| 25 | Voice Commerce | 0.6x | 8 |
| 26 | Internationalization | 1.0x | 15 |
| 27 | API & Integrations | 0.9x | 10 |
| 28 | Conversion Rate Optimization | 1.4x | 20 |
| 29 | Omnichannel Experience | 0.9x | 14 |
| 30 | Advanced Security & Fraud | 1.3x | 15 |
| 31 | Accessibility (WCAG 2.1) | 1.2x | 18 |

**TOTAL: 522 Features**

### 5. Three-Tier Evidence System

Each feature must be classified:
- **T1-AUTO (51%)**: Fully automated via scraping, API, or DOM analysis
- **T2-FLAG (28%)**: Partially automated, flagged for human review
- **T3-HUMAN (21%)**: Requires manual assessment

### 6. Key Feature Examples to Implement

**Sector 1 - Checkout (Examples):**
```python
'CHK-001': {
    'name': 'Guest Checkout',
    'definition': 'Ability to complete purchase without creating account',
    'why_it_matters': '24% abandon due to forced registration',
    'typical_benchmark': {'adoption': '95% of top retailers', 'conversion_lift': '+45%'},
    'expected_impact': {'conversion': '+30-45%', 'abandonment': '-20-30%'},
    'best_tools': ['Native platform', 'Shop Pay', 'PayPal Express'],
    'detection_method': {
        'type': 'scraper',
        'selectors': ['[data-guest-checkout]', '.guest-checkout', 'input[value*="guest"]']
    },
    'scoring': {'max': 10, 'weight': 'critical'},
    'tier': 'T1-AUTO'
}

'CHK-005': {
    'name': 'Express Checkout Options',
    'definition': 'One-click payment (Shop Pay, Apple Pay, Google Pay)',
    'typical_benchmark': {'conversion_lift': '+40-50%', 'mobile_lift': '+70%'},
    'detection_method': {
        'type': 'scraper + builtwith',
        'selectors': ['.shopify-payment-button', '.apple-pay-button', '.google-pay-button'],
        'technologies': ['shop pay', 'apple pay', 'google pay']
    },
    'scoring': {'max': 10, 'weight': 'critical'},
    'tier': 'T1-AUTO'
}

'CHK-007': {
    'name': 'BNPL (Buy Now Pay Later)',
    'definition': 'Interest-free installment options',
    'typical_benchmark': {'aov_increase': '+30-50%', 'conversion_lift': '+20-30%'},
    'best_tools': {
        'global': ['Klarna', 'Afterpay', 'Affirm'],
        'south_africa': ['Payflex', 'PayJustNow', 'HappyPay', 'Float', 'Mobicred']
    },
    'detection_method': {
        'type': 'builtwith + scraper',
        'technologies': ['klarna', 'afterpay', 'payflex', 'payjustnow'],
        'text_patterns': ['pay in 4', 'buy now pay later', 'interest-free']
    },
    'scoring': {'max': 8, 'weight': 'high'},
    'tier': 'T1-AUTO'
}
```

**Sector 6 - SEO (Examples):**
```python
'SEO-001': {
    'name': 'Robots.txt Present',
    'detection_method': {'type': 'file_fetch', 'url': '/robots.txt'},
    'scoring': {'max': 5},
    'tier': 'T1-AUTO'
}

'SEO-002': {
    'name': 'XML Sitemap',
    'detection_method': {'type': 'file_fetch', 'url': '/sitemap.xml'},
    'scoring': {'max': 6},
    'tier': 'T1-AUTO'
}

'SEO-007': {
    'name': 'Schema.org Product Markup',
    'typical_benchmark': {'ctr_increase': '+30%'},
    'detection_method': {
        'type': 'scraper',
        'check': 'Look for JSON-LD with Product type'
    },
    'scoring': {'max': 7},
    'tier': 'T1-AUTO'
}
```

**Sector 21 - Core Web Vitals (Examples):**
```python
'CWV-001': {
    'name': 'LCP (Largest Contentful Paint)',
    'typical_benchmark': {'good': '<2.5s', 'poor': '>4s'},
    'detection_method': {'type': 'api', 'source': 'PageSpeed Insights API'},
    'scoring': {'max': 10, 'weight': 'critical'},
    'tier': 'T1-AUTO'
}

'CWV-002': {
    'name': 'INP (Interaction to Next Paint)',
    'typical_benchmark': {'good': '<200ms', 'poor': '>500ms'},
    'scoring': {'max': 9, 'weight': 'critical'},
    'tier': 'T1-AUTO'
}

'CWV-003': {
    'name': 'CLS (Cumulative Layout Shift)',
    'typical_benchmark': {'good': '<0.1', 'poor': '>0.25'},
    'scoring': {'max': 9, 'weight': 'critical'},
    'tier': 'T1-AUTO'
}
```

### 7. CLI Interface Requirements

**Interactive Mode (default):**
```
╔══════════════════════════════════════════════════════════════════╗
║   eComBlueprint Audit Tool v5.0                                  ║
║   31 Sectors  │  522 Features  │  268 Automated Checks           ║
╚══════════════════════════════════════════════════════════════════╝

Enter the website URL to audit:
URL: _

Select audit mode:
  1. Quick Audit   - T1-AUTO checks only (~2-3 min)
  2. Standard Audit - T1 + T2-FLAG checks (~5-8 min)
  3. Deep Audit    - All checks with screenshots (~10-15 min)

Choice [1-3]: _
```

**Command Line Arguments:**
```
python main.py https://example.com
python main.py https://example.com --quick
python main.py https://example.com --deep
python main.py https://example.com --format all
python main.py https://example.com --sectors checkout,seo,performance
python main.py https://example.com --builtwith-key YOUR_KEY
python main.py https://example.com --verbose
```

### 8. Scoring System

**Grade Thresholds:**
- 90+: A+ (Excellent - Industry leading)
- 85-89: A (Excellent - Best practices)
- 80-84: A- (Very Good)
- 75-79: B+ (Good)
- 70-74: B (Good - Room for improvement)
- 65-69: B- (Above Average)
- 60-64: C+ (Average)
- 55-59: C (Average - Significant gaps)
- 50-54: C- (Below Average)
- 45-49: D+ (Poor)
- 40-44: D (Poor - Critical issues)
- <40: F (Failing)

**Overall Score Formula:**
```
Overall = Σ(Sector_Score × Sector_Weight) / Σ(Weights)
```

### 9. HTML Report Template

Generate a professional HTML report with:
- Header with logo, URL, date
- Score circle with grade (color-coded: green >80, yellow 60-80, red <60)
- Summary stats (features checked, passed, critical issues, warnings)
- Detected technologies section
- Sector score cards with progress bars
- Top 10 recommendations with impact and suggested tools
- Detailed results table
- Footer with version info

### 10. Console Output

Use colored output:
- Green for success/pass
- Red for fail/critical
- Yellow for warnings
- Cyan for headers/info
- Progress bar during audit showing current sector

### 11. Error Handling

- Graceful fallback if Playwright not available (use aiohttp)
- Timeout handling for slow sites
- Continue audit even if individual checks fail
- Clear error messages for common issues

### 12. Environment Variables

Support these environment variables:
- `BUILTWITH_API_KEY`: BuiltWith API key for enhanced detection
- `PAGESPEED_API_KEY`: Google PageSpeed Insights API key

## IMPLEMENTATION NOTES

1. **Start with main.py** - CLI entry point with argument parsing
2. **Build config.py** - All constants, colors, sector definitions
3. **Create core/browser.py** - Async page fetching with aiohttp + BeautifulSoup
4. **Create core/auditor.py** - Main audit logic routing checks to appropriate methods
5. **Create core/reporter.py** - Report generation (HTML priority)
6. **Build data/element_definitions.py** - All 522 feature definitions with benchmarks

## SAMPLE DATA STRUCTURES

**Audit Result:**
```python
{
    'url': 'https://example.com',
    'domain': 'example.com',
    'region': 'ZA',
    'audit_date': '2024-12-15T14:30:52',
    'platform': 'Shopify',
    'overall_score': 72.5,
    'grade': 'B',
    'features_checked': 268,
    'features_passed': 195,
    'issues_critical': 3,
    'issues_warning': 15,
    'sector_scores': {
        'Checkout Process': 82.5,
        'Technical & On-Page SEO': 75.0,
        ...
    },
    'technologies': {
        'platform': 'Shopify',
        'analytics': ['Google Analytics', 'Hotjar'],
        'marketing': ['Klaviyo'],
        'payments': ['Stripe', 'PayPal', 'Payflex'],
        ...
    },
    'results': [...],
    'top_recommendations': [...]
}
```

## RUN COMMAND

When complete, the tool should run with:
```bash
python main.py
```

And display the interactive prompt, or accept command-line arguments.

---

## END OF PROMPT

Build this complete e-commerce audit tool following the specifications above. Prioritize:
1. Working CLI interface
2. Core audit functionality (at least T1-AUTO checks)
3. HTML report generation
4. Extensible structure for all 522 features

The tool should be production-ready for auditing e-commerce websites.
