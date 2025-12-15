# eComBlueprint Audit Tool v5.0

> Comprehensive e-commerce website auditor with **522 automated checks** across **31 sectors**.

[![Python](https://img.shields.io/badge/Python-3.11+-blue.svg)](https://python.org)
[![Replit](https://img.shields.io/badge/Replit-Ready-orange.svg)](https://replit.com)
[![License](https://img.shields.io/badge/License-Proprietary-red.svg)]()

## 🚀 Quick Start

### On Replit

1. **Fork this Repl** or create a new Python Repl
2. Upload all files maintaining the folder structure
3. Click **Run** button
4. Enter the URL to audit when prompted

### Locally

```bash
# Clone or download files
cd audit-tool

# Install dependencies
pip install -r requirements.txt

# Run audit
python main.py https://example.com
```

## 📊 What It Audits

### 31 Comprehensive Sectors

| # | Sector | Features | Weight | Focus |
|---|--------|----------|--------|-------|
| 1 | Checkout Process | 45 | 1.5x | Cart, payments, UX |
| 2 | Metrics & Analytics | 8 | 1.2x | Tracking, attribution |
| 3 | Customer Retention | 19 | 1.3x | Email, loyalty, CRM |
| 4 | Organic Social | 19 | 0.8x | Instagram, UGC |
| 5 | Paid Media | 22 | 1.0x | Pixels, retargeting |
| 6 | Technical SEO | 28 | 1.4x | Schema, speed, mobile |
| 7 | Merchandising | 32 | 1.3x | Images, recommendations |
| 8 | Customer Experience | 23 | 1.2x | Support, policies |
| 9 | Server & CDN | 15 | 1.5x | Performance, security |
| 10 | Delivery & Returns | 28 | 1.1x | Shipping, tracking |
| 11 | Website Performance | 14 | 1.5x | Load time, optimization |
| 12 | Website Search | 16 | 1.0x | Algolia, autocomplete |
| 13 | CRM & Email | 8 | 1.1x | Klaviyo, segmentation |
| 14 | Social Proof | 18 | 1.2x | Reviews, trust badges |
| 15 | Inventory | 5 | 0.9x | Stock, back-in-stock |
| 16 | UX & Design | 21 | 1.3x | Navigation, mobile |
| 17 | Customer Support | 9 | 1.0x | Chat, help center |
| 18 | Offers & Incentives | 8 | 1.0x | Discounts, bundles |
| 19 | BI & Reporting | 13 | 1.2x | Dashboards, analytics |
| 20 | Legal & Compliance | 11 | 1.4x | GDPR, privacy |
| 21 | **Core Web Vitals** | 12 | 1.5x | LCP, INP, CLS |
| 22 | **Advanced E-commerce** | 18 | 1.2x | BNPL, subscriptions |
| 23 | **AI & ML** | 18 | 1.1x | Personalization, search |
| 24 | **Sustainability** | 12 | 0.8x | Carbon, ethics |
| 25 | **Voice Commerce** | 8 | 0.6x | Alexa, voice search |
| 26 | **Internationalization** | 15 | 1.0x | Multi-currency, i18n |
| 27 | **API & Integrations** | 10 | 0.9x | Headless, ERP |
| 28 | **CRO** | 20 | 1.4x | A/B testing, heatmaps |
| 29 | **Omnichannel** | 14 | 0.9x | BOPIS, marketplace |
| 30 | **Advanced Security** | 15 | 1.3x | Fraud, WAF, PCI |
| 31 | **Accessibility** | 18 | 1.2x | WCAG 2.1 AA |

### Three-Tier Evidence System

| Tier | Type | % of Checks | Method |
|------|------|-------------|--------|
| T1-AUTO | Fully Automated | 51.3% | BuiltWith API, DOM scraping, API calls |
| T2-FLAG | Needs Review | 28.4% | Screenshots, pattern detection |
| T3-HUMAN | Manual | 20.3% | Expert review, configuration checks |

## 🎯 Usage Examples

### Interactive Mode (Default)
```bash
python main.py
```
Prompts for URL and audit mode selection.

### Direct Audit
```bash
python main.py https://shop.example.com
```

### Quick Audit (T1 checks only, ~2-3 min)
```bash
python main.py https://shop.example.com --quick
```

### Deep Audit (All checks + screenshots, ~10-15 min)
```bash
python main.py https://shop.example.com --deep
```

### Specific Sectors
```bash
python main.py https://shop.example.com --sectors checkout,seo,performance
```

### All Report Formats
```bash
python main.py https://shop.example.com --format all
```

### With BuiltWith API
```bash
python main.py https://shop.example.com --builtwith-key YOUR_API_KEY
```

## 🔑 API Keys (Optional but Recommended)

### BuiltWith API
- **Purpose**: Enhanced technology detection (109,823+ technologies)
- **Get Key**: https://builtwith.com/api
- **Usage**: `--builtwith-key YOUR_KEY` or set `BUILTWITH_API_KEY` env variable

### PageSpeed Insights API
- **Purpose**: Core Web Vitals data
- **Get Key**: https://developers.google.com/speed/docs/insights/v5/get-started
- **Usage**: Set `PAGESPEED_API_KEY` env variable

## 📁 Project Structure

```
audit-tool/
├── main.py                 # Entry point
├── config.py               # Configuration & constants
├── requirements.txt        # Python dependencies
├── .replit                 # Replit configuration
├── README.md               # This file
├── core/
│   ├── __init__.py
│   ├── auditor.py          # Main audit logic
│   ├── browser.py          # Browser & page analysis
│   └── reporter.py         # Report generation
├── data/
│   ├── __init__.py
│   └── element_definitions.py  # 522 feature definitions
└── reports/                # Generated reports
```

## 📋 Output Reports

### HTML Report
- Professional, styled report
- Overall score with grade
- Sector-by-sector breakdown
- Top 10 recommendations
- Detailed results table

### JSON Report
- Machine-readable format
- Complete audit data
- Integration-friendly
- API consumption ready

### PDF Report
- Print-ready format
- Client presentations
- Requires `weasyprint`

## 🌍 Regional Support

### South Africa 🇿🇦
The tool automatically detects `.co.za` domains and enables:
- **BNPL providers**: Payflex, PayJustNow, HappyPay, Float, Mobicred, MoreTyme
- **Payment methods**: Ozow, SnapScan, Zapper, Yoco, PayFast, Peach Payments
- **Currency**: ZAR

### Other Regions
- 🇬🇧 UK: GBP, Klarna, Clearpay
- 🇦🇺 Australia: AUD, Afterpay, Zip
- 🇪🇺 EU: EUR, GDPR compliance
- 🇺🇸 US: USD, Affirm, Sezzle

## 🔧 Customization

### Sector Weights
Edit `config.py` to adjust sector weights:

```python
sector_weights = {
    'checkout': 1.5,      # Increase for checkout-focused audits
    'seo': 1.4,           # Increase for SEO-focused audits
    'sustainability': 0.8, # Decrease if less important
    # ...
}
```

### Adding Custom Checks
Add to `data/element_definitions.py`:

```python
'CUSTOM-001': {
    'name': 'My Custom Check',
    'definition': 'What this check does',
    'why_it_matters': 'Business justification',
    'detection_method': {
        'type': 'scraper',
        'selectors': ['.my-element'],
    },
    'scoring': {'max': 10, 'weight': 'high'},
    'tier': 'T1-AUTO',
}
```

## ⚡ Performance Tips

1. **Start with Quick mode** for initial assessment
2. **Use BuiltWith API** for accurate technology detection
3. **Run during off-peak hours** for faster responses
4. **Cache results** for comparison over time

## 🐛 Troubleshooting

### "Module not found" errors
```bash
pip install -r requirements.txt
```

### Timeout errors
- Increase timeout in `config.py`: `timeout: int = 60`
- Check if site is accessible
- Try with `--quick` mode

### No technologies detected
- Add BuiltWith API key for enhanced detection
- Site may use custom/private technologies

### PDF generation fails
```bash
pip install weasyprint
```
On Linux, you may also need: `sudo apt-get install libpango-1.0-0`

## 📈 Scoring Methodology

### Overall Score Formula
```
Overall Score = Σ(Sector Score × Sector Weight) / Σ(Weights)
```

### Grade Thresholds
| Score | Grade | Description |
|-------|-------|-------------|
| 90+ | A+ | Excellent - Industry leading |
| 85-89 | A | Excellent - Best practices |
| 80-84 | A- | Very Good |
| 75-79 | B+ | Good |
| 70-74 | B | Good - Room for improvement |
| 65-69 | B- | Above Average |
| 60-64 | C+ | Average |
| 55-59 | C | Average - Significant gaps |
| 50-54 | C- | Below Average |
| 45-49 | D+ | Poor |
| 40-44 | D | Poor - Critical issues |
| <40 | F | Failing |

## 📄 License

Proprietary - eComBlueprint. All rights reserved.

## 🆘 Support

For issues or feature requests, contact the eComBlueprint team.

---

Built with ❤️ for e-commerce excellence.

**Version 5.0** | 31 Sectors | 522 Features | Production Ready
