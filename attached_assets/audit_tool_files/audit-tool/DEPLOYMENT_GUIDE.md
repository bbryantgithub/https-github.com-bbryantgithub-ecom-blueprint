# eComBlueprint Audit Tool - Replit Deployment Guide
## Complete Setup & Usage Instructions v5.0

---

## 📋 PROJECT CONTEXT

### What This Tool Does
The eComBlueprint Audit Tool is a comprehensive e-commerce website analyzer that automatically evaluates online stores across **522 features** in **31 audit sectors**. It generates professional reports with actionable recommendations based on industry benchmarks.

### Who It's For
- E-commerce consultants auditing client websites
- Store owners wanting to identify optimization opportunities
- Agencies conducting competitive analysis
- Anyone evaluating e-commerce site quality

### Key Capabilities
- **Automated Detection**: 51% of checks run fully automatically (T1-AUTO)
- **Technology Detection**: Identifies 109,823+ technologies via BuiltWith API
- **Regional Awareness**: Auto-detects region from domain (ZA, UK, AU, EU, US)
- **South African Support**: Recognizes Payflex, PayJustNow, Ozow, SnapScan, etc.
- **Professional Reports**: HTML, JSON, and PDF output formats
- **Weighted Scoring**: Industry-standard scoring with sector weights

---

## 🚀 DEPLOYMENT INSTRUCTIONS

### Step 1: Create Replit Project

1. Go to [replit.com](https://replit.com)
2. Click **"+ Create Repl"**
3. Select **"Python"** template
4. Name it: `ecomblueprint-audit-tool`
5. Click **"Create Repl"**

### Step 2: Upload Files

**Option A: Upload Zip**
1. Download the `audit-tool.zip` file
2. In Replit, click the three dots (⋮) in the Files panel
3. Select **"Upload file"**
4. Upload the zip file
5. Open Shell and run: `unzip audit-tool.zip && mv audit-tool/* . && rm -rf audit-tool audit-tool.zip`

**Option B: Upload Individual Files**
Upload these files maintaining the folder structure:
```
├── main.py
├── config.py
├── requirements.txt
├── .replit
├── README.md
├── core/
│   ├── __init__.py
│   ├── auditor.py
│   ├── browser.py
│   └── reporter.py
├── data/
│   ├── __init__.py
│   └── element_definitions.py
└── reports/
```

### Step 3: Install Dependencies

Dependencies should auto-install on first run. If not:
1. Open the **Shell** tab
2. Run: `pip install -r requirements.txt`

### Step 4: Configure API Keys (Optional but Recommended)

**For BuiltWith API (Enhanced Technology Detection):**
1. Get key from: https://builtwith.com/api
2. In Replit, click **"Secrets"** (lock icon in Tools)
3. Add: Key = `BUILTWITH_API_KEY`, Value = your API key

**For PageSpeed Insights API (Core Web Vitals):**
1. Get key from: https://developers.google.com/speed/docs/insights/v5/get-started
2. Add Secret: Key = `PAGESPEED_API_KEY`, Value = your API key

### Step 5: Run the Tool

Click the green **"Run"** button or press Ctrl+Enter

---

## 📖 HOW TO USE

### Interactive Mode (Default)

When you run without arguments, the tool enters interactive mode:

```
╔══════════════════════════════════════════════════════════════════╗
║   eComBlueprint Audit Tool v5.0                                  ║
║   31 Sectors  │  522 Features  │  268 Automated Checks           ║
╚══════════════════════════════════════════════════════════════════╝

Enter the website URL to audit:
(e.g., https://example.com or just example.com)

URL: _
```

1. **Enter URL**: Type the website URL (e.g., `takealot.com` or `https://shop.example.co.za`)
2. **Select Mode**: Choose audit depth:
   - `1` = Quick Audit (T1 checks only, ~2-3 minutes)
   - `2` = Standard Audit (T1 + T2 checks, ~5-8 minutes)
   - `3` = Deep Audit (All checks + screenshots, ~10-15 minutes)
3. **Press Enter** to start

### Command Line Mode

For automation or scripting:

```bash
# Basic audit
python main.py https://example.com

# Quick audit (fastest)
python main.py https://example.com --quick

# Deep audit (most thorough)
python main.py https://example.com --deep

# Specific sectors only
python main.py https://example.com --sectors checkout,seo,performance

# All report formats
python main.py https://example.com --format all

# With BuiltWith API key
python main.py https://example.com --builtwith-key YOUR_KEY

# Verbose output (debugging)
python main.py https://example.com --verbose
```

### Available Options

| Option | Short | Description |
|--------|-------|-------------|
| `--quick` | `-q` | T1-AUTO checks only (fastest) |
| `--deep` | `-d` | All checks including screenshots |
| `--format` | `-f` | Output format: html, json, pdf, all |
| `--output` | `-o` | Custom output directory |
| `--sectors` | `-s` | Comma-separated sector filter |
| `--builtwith-key` | | BuiltWith API key |
| `--verbose` | `-v` | Detailed progress output |
| `--no-color` | | Disable colored output |
| `--help` | | Show help message |

---

## 📊 UNDERSTANDING THE OUTPUT

### Console Output

During the audit, you'll see:
```
──────────────────────────────────────────────────────────────
  RUNNING AUDIT
──────────────────────────────────────────────────────────────

  Initializing browser...
  Loading https://example.com...
  Detecting technologies...
  Analyzing page structure...

  Auditing: ████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░ 12/31 Merchandising

✓ Audit completed in 45.2 seconds
```

### Summary Output

After completion:
```
──────────────────────────────────────────────────────────────
  AUDIT SUMMARY
──────────────────────────────────────────────────────────────

  Overall Score: 72.5% (B)
  Features Checked: 268
  Issues Found: 3 critical, 15 warnings

  Sector Scores:
    Checkout Process               ████████████████░░░░ 82%
    Technical & On-Page SEO        ███████████████░░░░░ 75%
    Website Performance            ██████████████░░░░░░ 68%
    Customer Retention & CRM       █████████████░░░░░░░ 65%
    Merchandising                  ████████████░░░░░░░░ 58%
    ... and 26 more sectors

  Top Recommendations:
    ● Guest Checkout
      Account creation is the #1 cause of cart abandonment...
    ● Express Checkout Options
      Reduces checkout time from 2+ minutes to seconds...
```

### Generated Reports

Reports are saved to the `reports/` folder:
- `example_com_20241215_143052.html` - Visual HTML report
- `example_com_20241215_143052.json` - Machine-readable data
- `example_com_20241215_143052.pdf` - Print-ready PDF

---

## 🎯 THE 31 AUDIT SECTORS

### Tier 1: Revenue Critical (Weight 1.4-1.5x)
| Sector | Features | What It Checks |
|--------|----------|----------------|
| Checkout Process | 45 | Guest checkout, express pay, BNPL, cart recovery |
| Server & CDN | 15 | CDN, SSL, HTTP/2, compression, TTFB |
| Website Performance | 14 | Load time, Core Web Vitals, image optimization |
| Core Web Vitals | 12 | LCP, INP, CLS, FCP, TBT |
| Technical SEO | 28 | Schema, meta tags, sitemap, mobile-friendly |
| Legal & Compliance | 11 | Privacy policy, GDPR, POPIA, PCI |
| CRO | 20 | A/B testing, heatmaps, exit intent |

### Tier 2: Growth Focused (Weight 1.1-1.3x)
| Sector | Features | What It Checks |
|--------|----------|----------------|
| Customer Retention | 19 | Email signup, loyalty, SMS marketing |
| Merchandising | 32 | Product images, recommendations, bundles |
| Customer Experience | 23 | Live chat, FAQ, policies |
| Social Proof & Reviews | 18 | Reviews, trust badges, UGC |
| UX & Design | 21 | Navigation, mobile, accessibility |
| Advanced E-commerce | 18 | BNPL, subscriptions, pre-orders |
| Advanced Security | 15 | Fraud detection, WAF, 3D Secure |
| BI & Reporting | 13 | Analytics dashboards, LTV tracking |
| Metrics & Analytics | 8 | GA4, pixels, attribution |
| Accessibility | 18 | WCAG 2.1 AA compliance |

### Tier 3: Standard (Weight 0.9-1.0x)
| Sector | Features | What It Checks |
|--------|----------|----------------|
| Delivery & Returns | 28 | Free shipping, tracking, return policy |
| Paid Media | 22 | Pixels, retargeting, Google Shopping |
| Website Search | 16 | Autocomplete, filters, AI search |
| CRM & Email | 8 | Klaviyo, segmentation |
| Customer Support | 9 | Live chat, help center |
| Offers & Incentives | 8 | First purchase, bundles, referrals |
| AI & Machine Learning | 18 | Personalization, recommendations |
| Internationalization | 15 | Multi-currency, languages |
| Omnichannel | 14 | BOPIS, marketplace integration |
| API & Integrations | 10 | Headless, ERP, shipping |

### Tier 4: Emerging (Weight 0.6-0.8x)
| Sector | Features | What It Checks |
|--------|----------|----------------|
| Organic Social | 19 | Instagram, UGC, social login |
| Sustainability | 12 | Carbon neutral, ethical sourcing |
| Voice Commerce | 8 | Voice search, Alexa skills |
| Inventory | 5 | Stock status, back-in-stock alerts |

---

## 🌍 REGIONAL DETECTION

The tool auto-detects region from the domain:

| Domain | Region | Currency | Special Checks |
|--------|--------|----------|----------------|
| `.co.za` | South Africa | ZAR | Payflex, PayJustNow, Ozow, SnapScan, POPIA |
| `.co.uk` | UK | GBP | Klarna, Clearpay, GDPR |
| `.com.au` | Australia | AUD | Afterpay, Zip |
| `.de/.fr/.nl` | EU | EUR | GDPR, iDEAL |
| `.com` | US | USD | Affirm, Sezzle, CCPA |

### South African BNPL Providers Detected:
- Payflex
- PayJustNow
- HappyPay
- Float
- Mobicred
- MoreTyme

### South African Payment Methods Detected:
- Ozow (instant EFT)
- SnapScan
- Zapper
- Yoco
- PayFast
- Peach Payments
- Capitec Pay

---

## 📈 SCORING METHODOLOGY

### How Scores Are Calculated

1. **Per Feature**: Each feature has a max score (e.g., 10 points)
2. **Per Sector**: Sum of feature scores ÷ Max possible = Percentage
3. **Overall**: Weighted average of all sectors

### Sector Weights
```
Critical (1.5x): Checkout, Server, Performance, Core Web Vitals
High (1.3-1.4x): SEO, Legal, CRO, Merchandising, UX, Retention
Standard (1.0-1.2x): Most other sectors
Low (0.6-0.9x): Social, Sustainability, Voice, Inventory
```

### Grade Scale

| Score | Grade | Meaning |
|-------|-------|---------|
| 90-100 | A+ | Industry leading |
| 85-89 | A | Best practices |
| 80-84 | A- | Very good |
| 75-79 | B+ | Good |
| 70-74 | B | Good with room to improve |
| 65-69 | B- | Above average |
| 60-64 | C+ | Average |
| 55-59 | C | Average with gaps |
| 50-54 | C- | Below average |
| 45-49 | D+ | Poor |
| 40-44 | D | Poor with critical issues |
| <40 | F | Failing |

---

## 🔧 TROUBLESHOOTING

### Common Issues

**"Module not found" error**
```bash
pip install -r requirements.txt
```

**Timeout errors**
- The site may be slow or blocking requests
- Try `--quick` mode first
- Increase timeout in config.py: `timeout: int = 60`

**No technologies detected**
- Add BuiltWith API key for 109,823+ technology detection
- Without API, detection is limited to common scripts

**PDF generation fails**
```bash
pip install weasyprint
```
On Linux: `apt-get install libpango-1.0-0 libpangocairo-1.0-0`

**Browser-related errors**
- The tool falls back to aiohttp if Playwright isn't available
- For full browser automation: `pip install playwright && playwright install chromium`

**Rate limiting**
- Add delay between requests in config.py: `request_delay: float = 1.0`
- BuiltWith free API has rate limits

### Getting Help

1. Run with `--verbose` flag for detailed output
2. Check the `reports/` folder for partial results
3. Review the README.md for additional documentation

---

## 💡 TIPS FOR BEST RESULTS

1. **Start with Quick mode** to verify the tool works
2. **Add BuiltWith API** for comprehensive technology detection
3. **Run Standard mode** for most client audits
4. **Use Deep mode** when you need screenshots for evidence
5. **Filter sectors** with `--sectors` when focusing on specific areas
6. **Compare over time** by saving JSON reports
7. **Run during off-peak hours** for faster page loads

---

## 📁 FILE REFERENCE

| File | Purpose |
|------|---------|
| `main.py` | Entry point, CLI handling |
| `config.py` | Settings, colors, constants |
| `core/auditor.py` | Main audit orchestration |
| `core/browser.py` | Page loading & analysis |
| `core/reporter.py` | Report generation |
| `data/element_definitions.py` | 522 feature definitions with benchmarks |
| `requirements.txt` | Python dependencies |
| `.replit` | Replit configuration |

---

## 🎉 QUICK START CHECKLIST

- [ ] Create Python Repl on replit.com
- [ ] Upload files (zip or individual)
- [ ] (Optional) Add BuiltWith API key in Secrets
- [ ] Click Run
- [ ] Enter URL when prompted
- [ ] Select audit mode (1=Quick, 2=Standard, 3=Deep)
- [ ] Wait for audit to complete
- [ ] Review console summary
- [ ] Download report from `reports/` folder

---

**Version 5.0** | 31 Sectors | 522 Features | 6,151 Lines of Code

Ready to audit! 🚀
