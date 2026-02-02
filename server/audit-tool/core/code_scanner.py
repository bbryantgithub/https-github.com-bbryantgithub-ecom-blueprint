"""
Code Scanner Module
Scans e-commerce websites to detect CMS platform, tech stack, and analyze code quality.
"""

import re
import json
from typing import Dict, List, Optional, Any
from dataclasses import dataclass, asdict
from enum import Enum


class CMSPlatform(Enum):
    SHOPIFY = "shopify"
    WOOCOMMERCE = "woocommerce"
    MAGENTO = "magento"
    BIGCOMMERCE = "bigcommerce"
    PRESTASHOP = "prestashop"
    OPENCART = "opencart"
    SQUARESPACE = "squarespace"
    WIX = "wix"
    CUSTOM = "custom"
    UNKNOWN = "unknown"


class ShopifyPlan(Enum):
    BASIC = "basic"
    SHOPIFY = "shopify"
    ADVANCED = "advanced"
    PLUS = "plus"
    UNKNOWN = "unknown"


@dataclass
class PlatformDetection:
    platform: str
    confidence: float  # 0-100
    version: Optional[str] = None
    plan_tier: Optional[str] = None
    indicators: List[str] = None
    
    def __post_init__(self):
        if self.indicators is None:
            self.indicators = []


@dataclass
class TechStackItem:
    name: str
    category: str  # framework, library, analytics, payment, cdn, etc.
    version: Optional[str] = None
    source: str = ""  # where it was detected


@dataclass
class AppDetection:
    name: str
    app_type: str  # native, custom, third_party
    platform: str  # shopify, woocommerce, etc.
    is_custom: bool = False
    indicators: List[str] = None
    
    def __post_init__(self):
        if self.indicators is None:
            self.indicators = []


@dataclass
class ThemeInfo:
    name: Optional[str] = None
    is_custom: bool = False
    framework: Optional[str] = None  # liquid, php, react, etc.
    version: Optional[str] = None
    parent_theme: Optional[str] = None


@dataclass
class CodeQualityIssue:
    severity: str  # critical, high, medium, low
    category: str  # security, performance, seo, accessibility, best_practice
    title: str
    description: str
    location: Optional[str] = None
    recommendation: str = ""


@dataclass
class ScanResult:
    url: str
    platform: PlatformDetection
    theme: ThemeInfo
    tech_stack: List[TechStackItem]
    apps: List[AppDetection]
    code_issues: List[CodeQualityIssue]
    raw_data: Dict[str, Any] = None
    
    def __post_init__(self):
        if self.raw_data is None:
            self.raw_data = {}
    
    def to_dict(self) -> Dict:
        return {
            "url": self.url,
            "platform": asdict(self.platform),
            "theme": asdict(self.theme),
            "tech_stack": [asdict(t) for t in self.tech_stack],
            "apps": [asdict(a) for a in self.apps],
            "code_issues": [asdict(i) for i in self.code_issues],
        }


class CodeScanner:
    """
    Scans websites to detect CMS, tech stack, and code quality issues.
    """
    
    # Platform detection signatures
    PLATFORM_SIGNATURES = {
        CMSPlatform.SHOPIFY: {
            "html_patterns": [
                r'cdn\.shopify\.com',
                r'Shopify\.theme',
                r'shopify-section',
                r'data-shopify',
                r'\/\/cdn\.shopify\.com\/s\/files',
                r'myshopify\.com',
                r'shopify-payment-button',
            ],
            "headers": ["x-shopify-stage", "x-shopid"],
            "meta_patterns": [r'shopify-digital-wallet'],
            "script_patterns": [r'cdn\.shopify\.com\/shopifycloud'],
        },
        CMSPlatform.WOOCOMMERCE: {
            "html_patterns": [
                r'woocommerce',
                r'wc-block',
                r'wp-content\/plugins\/woocommerce',
                r'woocommerce-product',
                r'add_to_cart',
                r'wc-ajax',
            ],
            "headers": [],
            "meta_patterns": [r'generator.*WooCommerce'],
            "script_patterns": [r'wc-add-to-cart', r'woocommerce'],
        },
        CMSPlatform.MAGENTO: {
            "html_patterns": [
                r'Magento',
                r'mage-init',
                r'data-mage-init',
                r'Magento_',
                r'\/static\/frontend\/',
                r'requirejs-config',
                r'checkout\/cart',
            ],
            "headers": ["x-magento-"],
            "meta_patterns": [r'generator.*Magento'],
            "script_patterns": [r'mage\/cookies', r'Magento_Ui'],
        },
        CMSPlatform.BIGCOMMERCE: {
            "html_patterns": [
                r'bigcommerce',
                r'cdn\.bigcommerce\.com',
                r'data-product-id',
                r'stencil',
                r'BigCommerce',
                r'\/product_images\/',
            ],
            "headers": ["x-bc-"],
            "meta_patterns": [r'generator.*BigCommerce'],
            "script_patterns": [r'bigcommerce'],
        },
        CMSPlatform.PRESTASHOP: {
            "html_patterns": [
                r'prestashop',
                r'modules\/ps_',
                r'PrestaShop',
                r'id_product',
            ],
            "headers": [],
            "meta_patterns": [r'generator.*PrestaShop'],
            "script_patterns": [r'prestashop'],
        },
        CMSPlatform.SQUARESPACE: {
            "html_patterns": [
                r'squarespace',
                r'static\.squarespace\.com',
                r'sqs-block',
                r'data-block-type',
            ],
            "headers": ["x-servedby"],
            "meta_patterns": [r'generator.*Squarespace'],
            "script_patterns": [r'squarespace'],
        },
        CMSPlatform.WIX: {
            "html_patterns": [
                r'wix\.com',
                r'static\.wixstatic\.com',
                r'wix-dropdown',
                r'data-mesh-id',
            ],
            "headers": ["x-wix-"],
            "meta_patterns": [r'generator.*Wix'],
            "script_patterns": [r'wix'],
        },
    }
    
    # Known Shopify apps
    SHOPIFY_APPS = {
        "klaviyo": {"patterns": [r'klaviyo', r'static\.klaviyo\.com'], "type": "email_marketing"},
        "judge_me": {"patterns": [r'judge\.me', r'judgeme'], "type": "reviews"},
        "loox": {"patterns": [r'loox\.io', r'looxapp'], "type": "reviews"},
        "yotpo": {"patterns": [r'yotpo', r'staticw2\.yotpo\.com'], "type": "reviews"},
        "privy": {"patterns": [r'privy\.com', r'widget\.privy'], "type": "popups"},
        "smile_io": {"patterns": [r'smile\.io', r'cdn\.smile\.io'], "type": "loyalty"},
        "recharge": {"patterns": [r'recharge', r'rechargepayments'], "type": "subscriptions"},
        "bold": {"patterns": [r'boldapps', r'bold\.co'], "type": "various"},
        "aftership": {"patterns": [r'aftership', r'track\.aftership'], "type": "shipping"},
        "gorgias": {"patterns": [r'gorgias', r'chat\.gorgias'], "type": "support"},
        "tidio": {"patterns": [r'tidio', r'code\.tidio\.co'], "type": "chat"},
        "zendesk": {"patterns": [r'zendesk', r'zdassets\.com'], "type": "support"},
        "shopify_inbox": {"patterns": [r'shopify-chat', r'shopify_chat'], "type": "chat"},
        "seo_manager": {"patterns": [r'seo-manager'], "type": "seo"},
        "pagefly": {"patterns": [r'pagefly'], "type": "page_builder"},
        "shogun": {"patterns": [r'shogun', r'getshogun'], "type": "page_builder"},
        "stamped": {"patterns": [r'stamped\.io'], "type": "reviews"},
        "okendo": {"patterns": [r'okendo'], "type": "reviews"},
        "omnisend": {"patterns": [r'omnisend'], "type": "email_marketing"},
        "mailchimp": {"patterns": [r'mailchimp', r'chimpstatic'], "type": "email_marketing"},
        "google_analytics": {"patterns": [r'google-analytics\.com', r'gtag', r'googletagmanager'], "type": "analytics"},
        "facebook_pixel": {"patterns": [r'connect\.facebook\.net', r'fbq\('], "type": "analytics"},
        "hotjar": {"patterns": [r'hotjar', r'static\.hotjar\.com'], "type": "analytics"},
        "lucky_orange": {"patterns": [r'luckyorange'], "type": "analytics"},
        "shopify_flow": {"patterns": [r'shopify-flow'], "type": "automation"},
    }
    
    # WooCommerce plugins
    WOOCOMMERCE_PLUGINS = {
        "yoast_seo": {"patterns": [r'yoast', r'wpseo'], "type": "seo"},
        "elementor": {"patterns": [r'elementor'], "type": "page_builder"},
        "wpforms": {"patterns": [r'wpforms'], "type": "forms"},
        "contact_form_7": {"patterns": [r'wpcf7'], "type": "forms"},
        "wordfence": {"patterns": [r'wordfence'], "type": "security"},
        "woocommerce_subscriptions": {"patterns": [r'wcs-'], "type": "subscriptions"},
        "stripe_gateway": {"patterns": [r'wc-stripe'], "type": "payment"},
        "paypal_gateway": {"patterns": [r'wc-paypal', r'ppcp'], "type": "payment"},
    }
    
    # Tech stack detection
    TECH_SIGNATURES = {
        # JavaScript Frameworks
        "react": {"patterns": [r'react', r'_reactRootContainer', r'__NEXT_DATA__'], "category": "framework"},
        "vue": {"patterns": [r'vue\.js', r'__vue__', r'v-cloak'], "category": "framework"},
        "angular": {"patterns": [r'ng-version', r'ng-app', r'angular'], "category": "framework"},
        "next_js": {"patterns": [r'__NEXT_DATA__', r'_next\/static'], "category": "framework"},
        "nuxt": {"patterns": [r'__NUXT__', r'_nuxt'], "category": "framework"},
        "gatsby": {"patterns": [r'___gatsby', r'gatsby-'], "category": "framework"},
        "jquery": {"patterns": [r'jquery', r'\$\(document\)'], "category": "library"},
        "alpinejs": {"patterns": [r'x-data', r'x-show', r'alpine'], "category": "framework"},
        
        # CSS Frameworks
        "tailwind": {"patterns": [r'tailwindcss', r'tw-'], "category": "css_framework"},
        "bootstrap": {"patterns": [r'bootstrap', r'btn-primary'], "category": "css_framework"},
        
        # Analytics
        "google_analytics_4": {"patterns": [r'gtag.*G-', r'google-analytics\.com\/g\/'], "category": "analytics"},
        "google_tag_manager": {"patterns": [r'googletagmanager\.com', r'GTM-'], "category": "analytics"},
        "segment": {"patterns": [r'segment\.com', r'analytics\.js'], "category": "analytics"},
        "mixpanel": {"patterns": [r'mixpanel'], "category": "analytics"},
        "amplitude": {"patterns": [r'amplitude'], "category": "analytics"},
        "heap": {"patterns": [r'heap-'], "category": "analytics"},
        
        # Payment
        "stripe": {"patterns": [r'stripe\.com', r'js\.stripe\.com'], "category": "payment"},
        "paypal": {"patterns": [r'paypal\.com', r'paypalobjects'], "category": "payment"},
        "klarna": {"patterns": [r'klarna'], "category": "payment"},
        "afterpay": {"patterns": [r'afterpay', r'afterpay-js'], "category": "payment"},
        "apple_pay": {"patterns": [r'apple-pay', r'ApplePaySession'], "category": "payment"},
        "google_pay": {"patterns": [r'google-pay', r'GooglePayButton'], "category": "payment"},
        "shop_pay": {"patterns": [r'shop-pay', r'shopify-payment'], "category": "payment"},
        
        # CDN
        "cloudflare": {"patterns": [r'cloudflare', r'cf-ray', r'__cf_bm'], "category": "cdn"},
        "fastly": {"patterns": [r'fastly'], "category": "cdn"},
        "akamai": {"patterns": [r'akamai'], "category": "cdn"},
        "cloudfront": {"patterns": [r'cloudfront\.net'], "category": "cdn"},
        
        # Chat/Support
        "intercom": {"patterns": [r'intercom', r'widget\.intercom\.io'], "category": "support"},
        "drift": {"patterns": [r'drift\.com', r'driftt'], "category": "support"},
        "crisp": {"patterns": [r'crisp\.chat'], "category": "support"},
        "freshchat": {"patterns": [r'freshchat'], "category": "support"},
        "livechat": {"patterns": [r'livechatinc\.com'], "category": "support"},
        
        # Marketing
        "hubspot": {"patterns": [r'hubspot', r'hs-scripts'], "category": "marketing"},
        "marketo": {"patterns": [r'marketo', r'munchkin'], "category": "marketing"},
        "pardot": {"patterns": [r'pardot', r'pi\.pardot'], "category": "marketing"},
        
        # A/B Testing
        "optimizely": {"patterns": [r'optimizely'], "category": "ab_testing"},
        "vwo": {"patterns": [r'vwo\.com', r'visualwebsiteoptimizer'], "category": "ab_testing"},
        "google_optimize": {"patterns": [r'googleoptimize'], "category": "ab_testing"},
        
        # Personalization
        "dynamic_yield": {"patterns": [r'dynamicyield'], "category": "personalization"},
        "nosto": {"patterns": [r'nosto', r'connect\.nosto'], "category": "personalization"},
        "klevu": {"patterns": [r'klevu'], "category": "search"},
        "algolia": {"patterns": [r'algolia', r'algoliasearch'], "category": "search"},
        "searchspring": {"patterns": [r'searchspring'], "category": "search"},
        
        # Social Proof
        "fomo": {"patterns": [r'fomo\.com', r'fomo-widget'], "category": "social_proof"},
        "proof": {"patterns": [r'useproof\.com'], "category": "social_proof"},
    }
    
    def __init__(self, browser=None):
        """
        Initialize the code scanner.
        
        Args:
            browser: Optional browser instance for page interaction
        """
        self.browser = browser
    
    async def scan_url(self, url: str, html: str, headers: Dict[str, str] = None, 
                       scripts: List[str] = None, cookies: List[Dict] = None) -> ScanResult:
        """
        Scan a URL and return comprehensive analysis.
        
        Args:
            url: The URL being scanned
            html: The page HTML content
            headers: Response headers (optional)
            scripts: List of script URLs/content on the page
            cookies: List of cookies set by the page
        """
        headers = headers or {}
        scripts = scripts or []
        cookies = cookies or []
        
        # Detect platform
        platform = self._detect_platform(html, headers, scripts)
        
        # Detect theme
        theme = self._detect_theme(html, platform.platform)
        
        # Detect tech stack
        tech_stack = self._detect_tech_stack(html, scripts)
        
        # Detect apps/plugins
        apps = self._detect_apps(html, scripts, platform.platform)
        
        # Analyze code quality
        code_issues = self._analyze_code_quality(html, scripts, platform.platform)
        
        return ScanResult(
            url=url,
            platform=platform,
            theme=theme,
            tech_stack=tech_stack,
            apps=apps,
            code_issues=code_issues,
            raw_data={
                "scripts_count": len(scripts),
                "cookies_count": len(cookies),
                "html_size": len(html),
            }
        )
    
    def _detect_platform(self, html: str, headers: Dict[str, str], 
                         scripts: List[str]) -> PlatformDetection:
        """Detect the CMS platform from HTML, headers, and scripts."""
        
        scores = {}
        indicators = {}
        
        for platform, signatures in self.PLATFORM_SIGNATURES.items():
            score = 0
            found_indicators = []
            
            # Check HTML patterns
            for pattern in signatures.get("html_patterns", []):
                if re.search(pattern, html, re.IGNORECASE):
                    score += 15
                    found_indicators.append(f"HTML: {pattern}")
            
            # Check headers
            for header_key in signatures.get("headers", []):
                for h_key in headers.keys():
                    if header_key.lower() in h_key.lower():
                        score += 25
                        found_indicators.append(f"Header: {h_key}")
            
            # Check meta patterns
            for pattern in signatures.get("meta_patterns", []):
                if re.search(pattern, html, re.IGNORECASE):
                    score += 20
                    found_indicators.append(f"Meta: {pattern}")
            
            # Check script patterns
            scripts_text = " ".join(scripts)
            for pattern in signatures.get("script_patterns", []):
                if re.search(pattern, scripts_text, re.IGNORECASE):
                    score += 10
                    found_indicators.append(f"Script: {pattern}")
            
            if score > 0:
                scores[platform] = score
                indicators[platform] = found_indicators
        
        if not scores:
            return PlatformDetection(
                platform=CMSPlatform.UNKNOWN.value,
                confidence=0,
                indicators=[]
            )
        
        # Get the best match
        best_platform = max(scores, key=scores.get)
        max_possible_score = 100  # Normalize to percentage
        confidence = min(100, (scores[best_platform] / max_possible_score) * 100)
        
        # Detect version and plan tier for Shopify
        version = None
        plan_tier = None
        
        if best_platform == CMSPlatform.SHOPIFY:
            plan_tier = self._detect_shopify_plan(html, scripts)
        elif best_platform == CMSPlatform.MAGENTO:
            version = self._detect_magento_version(html)
        elif best_platform == CMSPlatform.WOOCOMMERCE:
            version = self._detect_woocommerce_version(html)
        
        return PlatformDetection(
            platform=best_platform.value,
            confidence=round(confidence, 1),
            version=version,
            plan_tier=plan_tier,
            indicators=indicators.get(best_platform, [])
        )
    
    def _detect_shopify_plan(self, html: str, scripts: List[str]) -> str:
        """Detect Shopify plan tier."""
        scripts_text = " ".join(scripts) + html
        
        # Plus indicators
        plus_indicators = [
            r'shopify\.com\/plus',
            r'checkout\.shopifycs\.com',  # Checkout customization (Plus only)
            r'shopify-accelerated-checkout',
            r'Shopify\.Checkout',
        ]
        
        for pattern in plus_indicators:
            if re.search(pattern, scripts_text, re.IGNORECASE):
                return ShopifyPlan.PLUS.value
        
        # Advanced indicators (advanced reports, more staff accounts)
        advanced_indicators = [
            r'advanced-report',
            r'calculated-shipping',
        ]
        
        for pattern in advanced_indicators:
            if re.search(pattern, scripts_text, re.IGNORECASE):
                return ShopifyPlan.ADVANCED.value
        
        return ShopifyPlan.UNKNOWN.value
    
    def _detect_magento_version(self, html: str) -> Optional[str]:
        """Detect Magento version."""
        # Magento 2.x detection
        if re.search(r'Magento/2\.', html):
            match = re.search(r'Magento/(2\.\d+\.\d+)', html)
            if match:
                return match.group(1)
            return "2.x"
        
        # Magento 1.x (legacy)
        if re.search(r'Magento/1\.', html) or re.search(r'skin/frontend', html):
            return "1.x"
        
        return None
    
    def _detect_woocommerce_version(self, html: str) -> Optional[str]:
        """Detect WooCommerce version."""
        match = re.search(r'WooCommerce[\s/]+(\d+\.\d+\.?\d*)', html, re.IGNORECASE)
        if match:
            return match.group(1)
        return None
    
    def _detect_theme(self, html: str, platform: str) -> ThemeInfo:
        """Detect theme information."""
        theme = ThemeInfo()
        
        if platform == CMSPlatform.SHOPIFY.value:
            # Detect Shopify theme
            theme_match = re.search(r'Shopify\.theme\s*=\s*{[^}]*"name":\s*"([^"]+)"', html)
            if theme_match:
                theme.name = theme_match.group(1)
            
            theme.framework = "liquid"
            
            # Check for common theme names
            known_themes = ["Dawn", "Debut", "Supply", "Brooklyn", "Narrative", "Minimal", "Boundless"]
            if theme.name and any(t.lower() in theme.name.lower() for t in known_themes):
                theme.is_custom = False
            elif theme.name:
                theme.is_custom = True
                
        elif platform == CMSPlatform.WOOCOMMERCE.value:
            theme.framework = "php"
            
            # Try to detect theme from HTML
            theme_match = re.search(r'wp-content/themes/([^/]+)', html)
            if theme_match:
                theme.name = theme_match.group(1)
                
            known_wp_themes = ["storefront", "astra", "flavflavor", "flavor", "flavor", "flavor"]
            if theme.name and theme.name.lower() in known_wp_themes:
                theme.is_custom = False
            elif theme.name:
                theme.is_custom = True
                
        elif platform == CMSPlatform.MAGENTO.value:
            theme.framework = "phtml"
            
            theme_match = re.search(r'/static/frontend/([^/]+)/([^/]+)', html)
            if theme_match:
                theme.name = f"{theme_match.group(1)}/{theme_match.group(2)}"
                
        return theme
    
    def _detect_tech_stack(self, html: str, scripts: List[str]) -> List[TechStackItem]:
        """Detect technology stack from HTML and scripts."""
        tech_stack = []
        combined_content = html + " ".join(scripts)
        
        for tech_name, config in self.TECH_SIGNATURES.items():
            for pattern in config["patterns"]:
                if re.search(pattern, combined_content, re.IGNORECASE):
                    tech_stack.append(TechStackItem(
                        name=tech_name.replace("_", " ").title(),
                        category=config["category"],
                        source="html/scripts"
                    ))
                    break  # Found this tech, move to next
        
        return tech_stack
    
    def _detect_apps(self, html: str, scripts: List[str], 
                     platform: str) -> List[AppDetection]:
        """Detect installed apps/plugins."""
        apps = []
        combined_content = html + " ".join(scripts)
        
        # Select appropriate app catalog based on platform
        if platform == CMSPlatform.SHOPIFY.value:
            app_catalog = self.SHOPIFY_APPS
        elif platform == CMSPlatform.WOOCOMMERCE.value:
            app_catalog = self.WOOCOMMERCE_PLUGINS
        else:
            app_catalog = {}
        
        for app_name, config in app_catalog.items():
            for pattern in config["patterns"]:
                if re.search(pattern, combined_content, re.IGNORECASE):
                    apps.append(AppDetection(
                        name=app_name.replace("_", " ").title(),
                        app_type=config.get("type", "unknown"),
                        platform=platform,
                        is_custom=False,
                        indicators=[f"Pattern: {pattern}"]
                    ))
                    break
        
        # Detect custom apps (Shopify)
        if platform == CMSPlatform.SHOPIFY.value:
            custom_app_patterns = re.findall(
                r'https?://[^"\']+\.myshopify\.com/apps/([^/"\'\s]+)',
                combined_content
            )
            for app_path in set(custom_app_patterns):
                if not any(a.name.lower().replace(" ", "_") == app_path.lower() for a in apps):
                    apps.append(AppDetection(
                        name=app_path.replace("-", " ").title(),
                        app_type="custom",
                        platform=platform,
                        is_custom=True,
                        indicators=[f"Custom app path: /apps/{app_path}"]
                    ))
        
        return apps
    
    def _analyze_code_quality(self, html: str, scripts: List[str], 
                              platform: str) -> List[CodeQualityIssue]:
        """Analyze code for quality issues."""
        issues = []
        
        # Check for inline styles (bad practice)
        inline_styles = len(re.findall(r'style\s*=\s*["\'][^"\']+["\']', html))
        if inline_styles > 50:
            issues.append(CodeQualityIssue(
                severity="medium",
                category="best_practice",
                title="Excessive Inline Styles",
                description=f"Found {inline_styles} inline style attributes. This hurts maintainability and caching.",
                recommendation="Move styles to external CSS files or use CSS classes."
            ))
        
        # Check for missing alt attributes on images
        images_without_alt = len(re.findall(r'<img(?![^>]*\balt\s*=)[^>]*>', html, re.IGNORECASE))
        if images_without_alt > 0:
            issues.append(CodeQualityIssue(
                severity="high",
                category="accessibility",
                title="Images Missing Alt Text",
                description=f"Found {images_without_alt} images without alt attributes.",
                recommendation="Add descriptive alt text to all images for accessibility and SEO."
            ))
        
        # Check for deprecated HTML tags
        deprecated_tags = ["<font", "<center", "<marquee", "<blink"]
        for tag in deprecated_tags:
            if tag in html.lower():
                issues.append(CodeQualityIssue(
                    severity="low",
                    category="best_practice",
                    title=f"Deprecated HTML Tag: {tag}>",
                    description=f"The {tag}> tag is deprecated and should not be used.",
                    recommendation="Use CSS for styling instead of deprecated HTML tags."
                ))
        
        # Check for render-blocking scripts
        scripts_in_head = len(re.findall(
            r'<head[^>]*>.*?<script(?![^>]*\b(?:async|defer)\b)[^>]*>',
            html, re.DOTALL | re.IGNORECASE
        ))
        if scripts_in_head > 3:
            issues.append(CodeQualityIssue(
                severity="high",
                category="performance",
                title="Render-Blocking Scripts in Head",
                description=f"Found {scripts_in_head} scripts in <head> without async/defer.",
                recommendation="Add async or defer attributes, or move scripts to end of body."
            ))
        
        # Check for console.log statements (potential debug code in production)
        console_logs = len(re.findall(r'console\.log\s*\(', " ".join(scripts)))
        if console_logs > 5:
            issues.append(CodeQualityIssue(
                severity="low",
                category="best_practice",
                title="Debug Code in Production",
                description=f"Found {console_logs} console.log statements.",
                recommendation="Remove console.log statements from production code."
            ))
        
        # Check for HTTP resources on HTTPS page
        if 'https://' in html[:100]:  # Page is HTTPS
            mixed_content = len(re.findall(r'(src|href)\s*=\s*["\']http://', html, re.IGNORECASE))
            if mixed_content > 0:
                issues.append(CodeQualityIssue(
                    severity="critical",
                    category="security",
                    title="Mixed Content Warning",
                    description=f"Found {mixed_content} HTTP resources on HTTPS page.",
                    recommendation="Update all resources to use HTTPS."
                ))
        
        # Check for large inline scripts
        inline_scripts = re.findall(r'<script[^>]*>([^<]+)</script>', html, re.IGNORECASE)
        for i, script in enumerate(inline_scripts):
            if len(script) > 10000:  # More than 10KB inline
                issues.append(CodeQualityIssue(
                    severity="medium",
                    category="performance",
                    title="Large Inline Script",
                    description=f"Found an inline script with {len(script)} characters.",
                    location=f"Inline script #{i+1}",
                    recommendation="Move large scripts to external files for better caching."
                ))
        
        # Check for missing viewport meta tag
        if not re.search(r'<meta[^>]*name\s*=\s*["\']viewport["\']', html, re.IGNORECASE):
            issues.append(CodeQualityIssue(
                severity="high",
                category="seo",
                title="Missing Viewport Meta Tag",
                description="Page is missing the viewport meta tag.",
                recommendation="Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
            ))
        
        # Check for missing lang attribute
        if not re.search(r'<html[^>]*lang\s*=', html, re.IGNORECASE):
            issues.append(CodeQualityIssue(
                severity="medium",
                category="accessibility",
                title="Missing Language Attribute",
                description="The <html> tag is missing the lang attribute.",
                recommendation="Add lang attribute, e.g., <html lang=\"en\">"
            ))
        
        # Check for third-party script count
        third_party_scripts = len([s for s in scripts if 'http' in s and not any(
            domain in s for domain in ['shopify.com', 'example.com']
        )])
        if third_party_scripts > 20:
            issues.append(CodeQualityIssue(
                severity="high",
                category="performance",
                title="Too Many Third-Party Scripts",
                description=f"Found {third_party_scripts} third-party scripts.",
                recommendation="Audit and remove unnecessary third-party scripts to improve page load time."
            ))
        
        return issues


def create_scanner(browser=None) -> CodeScanner:
    """Factory function to create a CodeScanner instance."""
    return CodeScanner(browser=browser)
