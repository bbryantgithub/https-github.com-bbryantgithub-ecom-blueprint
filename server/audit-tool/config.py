"""
Configuration and Settings for eComBlueprint Audit Tool
========================================================
"""

import os
from dataclasses import dataclass, field
from typing import List, Optional


class Colors:
    """ANSI color codes for terminal output."""
    # Basic colors
    RED = '\033[91m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    MAGENTA = '\033[95m'
    CYAN = '\033[96m'
    WHITE = '\033[97m'
    ORANGE = '\033[38;5;208m'
    
    # Styles
    BOLD = '\033[1m'
    DIM = '\033[2m'
    ITALIC = '\033[3m'
    UNDERLINE = '\033[4m'
    
    # Reset
    RESET = '\033[0m'
    
    # Status indicators
    SUCCESS = GREEN
    WARNING = YELLOW
    ERROR = RED
    INFO = CYAN
    
    @classmethod
    def disable(cls):
        """Disable all colors (for non-TTY output)."""
        for attr in dir(cls):
            if not attr.startswith('_') and isinstance(getattr(cls, attr), str):
                setattr(cls, attr, '')


@dataclass
class Config:
    """Main configuration class for the auditor."""
    
    # General settings
    verbose: bool = False
    use_colors: bool = True
    debug: bool = False
    
    # Audit settings
    audit_mode: str = 'standard'  # quick, standard, deep
    sector_filter: List[str] = field(default_factory=list)
    timeout: int = 30
    max_retries: int = 3
    
    # Output settings
    output_format: str = 'html'  # html, json, pdf, all
    output_dir: str = './reports'
    
    # API Keys (from environment or arguments)
    builtwith_api_key: Optional[str] = field(default_factory=lambda: os.environ.get('BUILTWITH_API_KEY'))
    pagespeed_api_key: Optional[str] = field(default_factory=lambda: os.environ.get('PAGESPEED_API_KEY'))
    
    # Browser settings
    headless: bool = True
    viewport_width: int = 1920
    viewport_height: int = 1080
    mobile_viewport_width: int = 375
    mobile_viewport_height: int = 812
    user_agent: str = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    
    # Screenshot settings
    capture_screenshots: bool = True
    screenshot_quality: int = 80
    screenshot_dir: str = './screenshots'
    
    # Rate limiting
    request_delay: float = 0.5  # seconds between requests
    max_concurrent: int = 5
    
    # Scoring weights by sector (can be customized)
    sector_weights: dict = field(default_factory=lambda: {
        'checkout': 1.5,
        'metrics': 1.2,
        'retention': 1.3,
        'social': 0.8,
        'paid_media': 1.0,
        'seo': 1.4,
        'merchandising': 1.3,
        'customer_experience': 1.2,
        'server': 1.5,
        'delivery': 1.1,
        'performance': 1.5,
        'search': 1.0,
        'crm': 1.1,
        'social_proof': 1.2,
        'inventory': 0.9,
        'ux_design': 1.3,
        'support': 1.0,
        'offers': 1.0,
        'bi_reporting': 1.2,
        'legal': 1.4,
        'core_web_vitals': 1.5,
        'advanced_ecom': 1.2,
        'ai_ml': 1.1,
        'sustainability': 0.8,
        'voice': 0.6,
        'i18n': 1.0,
        'api': 0.9,
        'cro': 1.4,
        'omnichannel': 0.9,
        'security': 1.3,
        'accessibility': 1.2,
    })
    
    # Regional settings (default: auto-detect)
    region: str = 'auto'
    currency: str = 'auto'
    
    # South African specific settings
    sa_bnpl_providers: List[str] = field(default_factory=lambda: [
        'payflex', 'payjustnow', 'happypay', 'float', 'mobicred', 'moretyme'
    ])
    
    sa_payment_methods: List[str] = field(default_factory=lambda: [
        'ozow', 'snapscan', 'zapper', 'masterpass', 'payfast', 'peach payments',
        'yoco', 'ikhokha', 'stitch', 'capitec pay'
    ])


# Sector ID to name mapping
SECTOR_NAMES = {
    1: 'Checkout Process',
    2: 'Metrics & Analytics',
    3: 'Customer Retention & CRM',
    4: 'Organic Social Media',
    5: 'Paid Media',
    6: 'Technical & On-Page SEO',
    7: 'Merchandising',
    8: 'Customer Experience',
    9: 'Server & CDN',
    10: 'Delivery & Returns',
    11: 'Website Performance',
    12: 'Website Search',
    13: 'CRM & Email Marketing',
    14: 'Social Proof & Reviews',
    15: 'Inventory Management',
    16: 'UX & Design',
    17: 'Customer Support',
    18: 'Offers & Incentives',
    19: 'BI & Reporting',
    20: 'Legal & Compliance',
    21: 'Core Web Vitals',
    22: 'Advanced E-commerce',
    23: 'AI & Machine Learning',
    24: 'Sustainability & Ethics',
    25: 'Voice Commerce',
    26: 'Internationalization',
    27: 'API & Integrations',
    28: 'Conversion Rate Optimization',
    29: 'Omnichannel Experience',
    30: 'Advanced Security & Fraud',
    31: 'Accessibility (WCAG 2.1)',
}


# Grade thresholds
GRADE_THRESHOLDS = {
    90: ('A+', 'Excellent - Industry leading'),
    85: ('A', 'Excellent - Best practices implemented'),
    80: ('A-', 'Very Good - Minor improvements possible'),
    75: ('B+', 'Good - Some optimization opportunities'),
    70: ('B', 'Good - Several areas for improvement'),
    65: ('B-', 'Above Average - Notable gaps exist'),
    60: ('C+', 'Average - Multiple improvements needed'),
    55: ('C', 'Average - Significant gaps'),
    50: ('C-', 'Below Average - Major improvements required'),
    45: ('D+', 'Poor - Substantial work needed'),
    40: ('D', 'Poor - Critical issues present'),
    35: ('D-', 'Very Poor - Urgent attention required'),
    0: ('F', 'Failing - Fundamental issues'),
}


def get_grade(score: float) -> tuple:
    """Get grade letter and description for a score."""
    for threshold, (grade, description) in sorted(GRADE_THRESHOLDS.items(), reverse=True):
        if score >= threshold:
            return grade, description
    return 'F', 'Failing - Fundamental issues'


def print_banner():
    """Print the tool banner."""
    banner = f"""
{Colors.CYAN}╔══════════════════════════════════════════════════════════════════╗
║                                                                    ║
║   {Colors.BOLD}eComBlueprint Audit Tool v5.0{Colors.RESET}{Colors.CYAN}                                  ║
║   {Colors.DIM}Comprehensive E-commerce Website Auditor{Colors.RESET}{Colors.CYAN}                       ║
║                                                                    ║
║   {Colors.WHITE}31 Sectors  │  522 Features  │  268 Automated Checks{Colors.CYAN}           ║
║                                                                    ║
╚══════════════════════════════════════════════════════════════════╝{Colors.RESET}
"""
    print(banner)


def print_section(title: str):
    """Print a section header."""
    print(f"\n{Colors.CYAN}{'─' * 60}{Colors.RESET}")
    print(f"{Colors.BOLD}{Colors.WHITE}  {title}{Colors.RESET}")
    print(f"{Colors.CYAN}{'─' * 60}{Colors.RESET}")


def print_progress(current: int, total: int, prefix: str = '', suffix: str = ''):
    """Print a progress bar."""
    bar_length = 40
    progress = current / total if total > 0 else 0
    filled = int(bar_length * progress)
    bar = '█' * filled + '░' * (bar_length - filled)
    
    # Color based on progress
    if progress < 0.33:
        color = Colors.RED
    elif progress < 0.66:
        color = Colors.YELLOW
    else:
        color = Colors.GREEN
    
    print(f"\r  {prefix} {color}{bar}{Colors.RESET} {current}/{total} {suffix}", end='', flush=True)
    
    if current >= total:
        print()  # Newline when complete


def print_check_result(name: str, passed: bool, score: float = None, details: str = ''):
    """Print the result of a single check."""
    if passed:
        icon = f"{Colors.GREEN}✓{Colors.RESET}"
        status = f"{Colors.GREEN}PASS{Colors.RESET}"
    else:
        icon = f"{Colors.RED}✗{Colors.RESET}"
        status = f"{Colors.RED}FAIL{Colors.RESET}"
    
    score_str = f"({score:.0f}%)" if score is not None else ''
    
    print(f"    {icon} {name:<40} {status} {score_str}")
    if details:
        print(f"      {Colors.DIM}{details}{Colors.RESET}")


# Technology categories for BuiltWith detection
TECH_CATEGORIES = {
    'analytics': [
        'google analytics', 'ga4', 'google tag manager', 'gtm', 'segment',
        'mixpanel', 'amplitude', 'heap', 'hotjar', 'clarity', 'fullstory',
        'lucky orange', 'crazy egg'
    ],
    'email_marketing': [
        'klaviyo', 'omnisend', 'mailchimp', 'drip', 'activecampaign',
        'sendgrid', 'postmark', 'customer.io', 'braze', 'iterable'
    ],
    'sms_marketing': [
        'attentive', 'postscript', 'smsbump', 'klaviyo sms', 'yotpo sms'
    ],
    'reviews': [
        'yotpo', 'judge.me', 'stamped', 'loox', 'okendo', 'reviews.io',
        'trustpilot', 'bazaarvoice', 'powerreviews'
    ],
    'loyalty': [
        'smile.io', 'loyaltylion', 'yotpo loyalty', 'stamped loyalty',
        'swell rewards', 'rise.ai'
    ],
    'search': [
        'algolia', 'searchspring', 'klevu', 'constructor', 'boost commerce',
        'fast simon', 'doofinder'
    ],
    'personalization': [
        'nosto', 'dynamic yield', 'rebuy', 'limespot', 'clerk.io',
        'barilliance', 'bloomreach'
    ],
    'subscriptions': [
        'recharge', 'bold subscriptions', 'skio', 'ordergroove', 'smartrr',
        'stay ai', 'loop subscriptions'
    ],
    'upsell': [
        'rebuy', 'bold upsell', 'reconvert', 'aftersell', 'carthook',
        'one click upsell', 'zipify'
    ],
    'bnpl': [
        'klarna', 'afterpay', 'affirm', 'sezzle', 'zip', 'quadpay',
        'payflex', 'payjustnow', 'happypay', 'float', 'mobicred', 'moretyme'
    ],
    'payment': [
        'stripe', 'paypal', 'square', 'adyen', 'braintree', 'authorize.net',
        'payfast', 'ozow', 'snapscan', 'zapper', 'yoco', 'peach payments'
    ],
    'cdn': [
        'cloudflare', 'fastly', 'akamai', 'cloudfront', 'stackpath',
        'bunnycdn', 'keycdn'
    ],
    'chat': [
        'gorgias', 'zendesk', 'intercom', 'tidio', 'livechat', 'drift',
        'crisp', 'freshdesk', 'help scout'
    ],
    'popup': [
        'privy', 'justuno', 'optinmonster', 'wheelio', 'sumo', 'wisepops',
        'sleeknote', 'popupsmart'
    ],
    'shipping': [
        'shipstation', 'shippo', 'aftership', 'easypost', 'shipbob',
        'deliverr', 'shiprocket'
    ],
    'fraud': [
        'signifyd', 'riskified', 'forter', 'nofraud', 'kount', 'sift'
    ],
    'attribution': [
        'triple whale', 'northbeam', 'rockerbox', 'ruler analytics',
        'wicked reports', 'hyros'
    ],
    'accessibility': [
        'accessibe', 'userway', 'audioeye', 'equalweb', 'texthelp'
    ],
    'platform': [
        'shopify', 'shopify plus', 'magento', 'bigcommerce', 'woocommerce',
        'salesforce commerce', 'vtex', 'commercetools', 'prestashop'
    ],
}


# Common CSS selectors for element detection
SELECTORS = {
    # Checkout
    'guest_checkout': [
        '[data-guest-checkout]', '.guest-checkout', 'input[value*="guest"]',
        'button:contains("checkout as guest")', '#guest-checkout',
        '.checkout-guest', 'a[href*="guest"]'
    ],
    'express_checkout': [
        '.shopify-payment-button', '.apple-pay-button', '.google-pay-button',
        '.paypal-button', '.amazon-pay-button', '.shop-pay-button',
        '[data-testid="ApplePayButton"]', '.gpay-button'
    ],
    'bnpl': [
        '.klarna-badge', '.afterpay-logo', '.affirm-logo', '[class*="bnpl"]',
        'img[alt*="pay later"]', '.payflex-badge', '.payjustnow-logo',
        '[data-afterpay]', '[data-klarna]'
    ],
    'discount_code': [
        'input[name*="discount"]', 'input[name*="promo"]', 'input[name*="coupon"]',
        '.promo-code', '.discount-code', '#discount-code'
    ],
    'trust_badges': [
        '.trust-badges', '.security-badges', '[class*="trust"]', 'img[alt*="secure"]',
        '.payment-badges', '.ssl-badge', '.norton-badge', '.mcafee-badge'
    ],
    
    # Search
    'search_box': [
        'input[type="search"]', 'input[name*="search"]', 'input[name*="q"]',
        '.search-input', '#search', '.search-box', '[data-search]'
    ],
    'search_autocomplete': [
        '.search-suggestions', '.autocomplete-results', '.search-dropdown',
        '[class*="autocomplete"]', '.predictive-search'
    ],
    
    # Reviews
    'reviews': [
        '.product-reviews', '.customer-reviews', '.review-section',
        '.yotpo-reviews', '.judgeme-reviews', '.stamped-reviews',
        '[data-reviews]', '.star-rating'
    ],
    
    # Popup/Modal
    'popup': [
        '.popup', '.modal', '[class*="popup"]', '.klaviyo-form',
        '.omnisend-form', '.privy-popup', '.justuno-modal'
    ],
    
    # Chat
    'chat_widget': [
        '.chat-widget', '#chat-button', '[class*="chat"]',
        '.gorgias-chat', '.zendesk-chat', '.intercom-messenger'
    ],
    
    # Cart/Checkout
    'cart_icon': [
        '.cart-icon', '.cart-link', '[data-cart]', '.header-cart',
        '.cart-count', '.mini-cart'
    ],
    'add_to_cart': [
        '.add-to-cart', 'button[name="add"]', '[data-add-to-cart]',
        '.product-form__submit', '.btn-addtocart'
    ],
    
    # Social
    'social_links': [
        '.social-icons', '.social-links', 'a[href*="facebook"]',
        'a[href*="instagram"]', 'a[href*="twitter"]', 'a[href*="tiktok"]'
    ],
    
    # Footer
    'footer_links': [
        'footer a', '.footer-links', '.footer-menu'
    ],
    
    # Policies
    'privacy_policy': [
        'a[href*="privacy"]', 'a[href*="policy"]', '.privacy-link'
    ],
    'return_policy': [
        'a[href*="return"]', 'a[href*="refund"]', '.returns-link'
    ],
}
