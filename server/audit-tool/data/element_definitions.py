"""
eComBlueprint Element Definitions & Business Impact Guide
=========================================================
Version: 5.0 (500+ Features | 31 Sectors)
Purpose: Comprehensive definitions with business impact benchmarks for Replit

Each element includes:
- ID: Unique identifier
- name: Feature name
- definition: What the feature is
- why_it_matters: Business justification
- typical_benchmark: Industry standard metrics
- expected_impact: Revenue/conversion lift potential
- best_tools: Recommended platforms/tools
- detection_method: How to automate the check
- scoring: Weight and max points
- tier: T1-AUTO (fully automated), T2-FLAG (needs review), T3-HUMAN (manual)
"""

# =============================================================================
# GLOBAL BENCHMARKS & INDUSTRY STANDARDS
# =============================================================================

INDUSTRY_BENCHMARKS = {
    # Conversion Rates
    'ecommerce_conversion_rate': {
        'poor': '<1%',
        'average': '1-2%',
        'good': '2-3%',
        'excellent': '3-5%',
        'top_performers': '5-10%',
        'industry_average': '2.5-3%',
    },
    
    # Cart Abandonment
    'cart_abandonment_rate': {
        'industry_average': '69.8%',
        'mobile': '85.6%',
        'desktop': '69.7%',
        'best_in_class': '<60%',
        'recovery_rate_average': '5-15%',
        'recovery_rate_excellent': '15-25%',
    },
    
    # Email Marketing (Klaviyo/Omnisend benchmarks)
    'email_marketing': {
        'revenue_attribution': '20-30% of total revenue',
        'open_rate_average': '15-25%',
        'open_rate_excellent': '25-40%',
        'click_rate_average': '2-5%',
        'click_rate_excellent': '5-10%',
        'list_growth_rate': '2-5% monthly',
        'welcome_series_conversion': '5-15%',
        'abandoned_cart_recovery': '5-15% of abandoned carts',
    },
    
    # Page Speed
    'page_speed': {
        'ttfb_good': '<200ms',
        'ttfb_poor': '>600ms',
        'lcp_good': '<2.5s',
        'lcp_poor': '>4s',
        'fid_good': '<100ms',
        'fid_poor': '>300ms',
        'cls_good': '<0.1',
        'cls_poor': '>0.25',
        'full_load_good': '<3s',
        'full_load_poor': '>5s',
        'bounce_increase_per_second': '32%',
    },
    
    # Mobile
    'mobile': {
        'traffic_share': '60-70%',
        'conversion_gap': '50-70% lower than desktop',
        'page_speed_impact': '53% abandon if >3s load',
    },
    
    # Search
    'site_search': {
        'users_who_search': '30% of visitors',
        'search_conversion_lift': '1.8-2.4x higher than non-searchers',
        'revenue_from_searchers': '40-60% of total',
        'zero_results_rate_good': '<5%',
        'zero_results_rate_poor': '>15%',
    },
    
    # Reviews
    'reviews': {
        'conversion_lift_with_reviews': '+270% with 5+ reviews',
        'trust_impact': '93% read reviews before purchase',
        'review_response_expectation': '53% expect response within 7 days',
        'photo_reviews_impact': '+91% conversion vs text only',
    },
    
    # Personalization / AI
    'personalization': {
        'revenue_from_recommendations': '10-30% of revenue',
        'aov_increase': '10-15%',
        'conversion_lift': '5.5-20%',
        'email_personalization_lift': '+29% open rate, +41% CTR',
    },
    
    # BNPL
    'bnpl': {
        'conversion_lift': '20-30%',
        'aov_increase': '30-50%',
        'adoption_rate': '45% of Gen Z/Millennials',
        'cart_abandonment_reduction': '28%',
    },
    
    # Loyalty Programs
    'loyalty': {
        'repeat_purchase_increase': '5-10%',
        'clv_increase': '25-40%',
        'revenue_from_members': '40-80%',
        'member_spend_premium': '12-18% more per transaction',
    },
}


# =============================================================================
# SECTOR 1: CHECKOUT PROCESS (45 Features)
# Weight: 1.5x (Critical for Conversion)
# =============================================================================

SECTOR_01_CHECKOUT = {
    'sector_id': 1,
    'sector_name': 'Checkout Process',
    'sector_weight': 1.5,
    'why_critical': 'Direct revenue impact - every friction point costs sales',
    'typical_impact': '+20-50% conversion when optimized',
    'features': {
        
        # --- USER EXPERIENCE ---
        'CHK-001': {
            'name': 'Guest Checkout',
            'definition': 'Ability for customers to complete purchase without creating an account',
            'why_it_matters': 'Account creation is the #1 cause of cart abandonment. 24% abandon due to forced registration.',
            'typical_benchmark': {
                'adoption': '95% of top retailers offer guest checkout',
                'conversion_lift': '+45% conversion when offered',
                'abandonment_reduction': '-24% cart abandonment',
            },
            'expected_impact': {
                'conversion': '+30-45%',
                'abandonment': '-20-30%',
            },
            'best_tools': ['Native platform feature', 'Shop Pay', 'PayPal Express'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for guest checkout option on cart/checkout page',
                'selectors': ['[data-guest-checkout]', '.guest-checkout', 'input[value*="guest"]', 'button:contains("checkout as guest")'],
            },
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-002': {
            'name': 'One-Page/One-Step Checkout',
            'definition': 'Entire checkout process visible on single page without multiple steps/pages',
            'why_it_matters': 'Each additional step loses 10-15% of customers. Single page reduces cognitive load.',
            'typical_benchmark': {
                'adoption': '70% of top 100 retailers',
                'conversion_lift': '+21.8% average',
                'completion_rate': '85% vs 65% for multi-step',
            },
            'expected_impact': {
                'conversion': '+15-25%',
                'completion_rate': '+20%',
            },
            'best_tools': ['Shopify (native)', 'Magento OneStepCheckout', 'WooCommerce CheckoutWC'],
            'detection_method': {
                'type': 'page_analysis',
                'check': 'Analyze checkout URL structure and form layout',
                'indicators': ['Single form submission', 'No step indicators', 'All fields visible'],
            },
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-003': {
            'name': 'Progress Indicator',
            'definition': 'Visual indicator showing customer where they are in checkout process',
            'why_it_matters': 'Reduces anxiety and uncertainty. Users need to know how much longer the process will take.',
            'typical_benchmark': {
                'adoption': '80% of sites with multi-step checkout',
                'abandonment_reduction': '-18%',
            },
            'expected_impact': {
                'completion_rate': '+10-15%',
            },
            'best_tools': ['Theme feature', 'Custom CSS/JS'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for step indicators, breadcrumbs, or progress bars',
                'selectors': ['.progress-bar', '.checkout-steps', '.step-indicator', '[class*="progress"]'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-004': {
            'name': 'Cart Abandonment Recovery',
            'definition': 'Automated email/SMS sequences sent to users who abandon their cart',
            'why_it_matters': '69.8% of carts are abandoned. Recovery emails have 45% open rate and recover 5-15% of lost sales.',
            'typical_benchmark': {
                'average_recovery_rate': '5-15%',
                'excellent_recovery_rate': '15-25%',
                'email_open_rate': '40-45%',
                'email_click_rate': '10-15%',
                'revenue_recovered': '$5.81 per email sent',
                'optimal_timing': '1 hour, 24 hours, 72 hours',
            },
            'expected_impact': {
                'revenue_recovery': '+5-15% of abandoned cart value',
                'annual_revenue': '+3-8% total revenue',
            },
            'best_tools': ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'Shopify native'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['klaviyo', 'omnisend', 'drip', 'mailchimp', 'activecampaign', 'attentive', 'yotpo'],
                'selectors': ['[data-klaviyo]', '.klaviyo-form', '[class*="omnisend"]', '[data-drip-attribute]', '.mailchimp-form'],
                'text_patterns': ['klaviyo', 'omnisend', 'drip.com', 'mailchimp'],
            },
            'scoring': {'max': 10, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-005': {
            'name': 'Express Checkout Options',
            'definition': 'One-click payment options like Shop Pay, Apple Pay, Google Pay, PayPal Express',
            'why_it_matters': 'Reduces checkout time from 2+ minutes to seconds. Mobile users especially benefit.',
            'typical_benchmark': {
                'adoption': '85% of top retailers',
                'conversion_lift': '+40-50% for returning customers',
                'mobile_conversion_lift': '+70%',
                'checkout_time_reduction': '4x faster',
            },
            'expected_impact': {
                'conversion': '+20-40%',
                'mobile_conversion': '+50-70%',
            },
            'best_tools': ['Shop Pay', 'Apple Pay', 'Google Pay', 'PayPal Express', 'Amazon Pay'],
            'detection_method': {
                'type': 'scraper + builtwith',
                'check': 'Look for express payment buttons',
                'selectors': ['.shopify-payment-button', '.apple-pay-button', '.google-pay-button', '.paypal-button'],
                'technologies': ['shop pay', 'apple pay', 'google pay', 'amazon pay'],
            },
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-006': {
            'name': 'Multiple Payment Options',
            'definition': 'Variety of payment methods beyond credit cards (BNPL, wallets, bank transfer)',
            'why_it_matters': '9% of shoppers abandon due to lack of preferred payment method.',
            'typical_benchmark': {
                'optimal_number': '5-7 payment options',
                'conversion_per_option': '+5% per relevant option added',
                'regional_importance': 'Critical for international sales',
            },
            'expected_impact': {
                'conversion': '+15-25%',
                'cart_abandonment': '-9%',
            },
            'best_tools': ['Stripe', 'PayPal', 'Klarna', 'Afterpay', 'Regional providers'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'check': 'Count payment provider logos/options',
                'technologies': ['stripe', 'paypal', 'klarna', 'afterpay', 'square', 'adyen', 'braintree'],
                'selectors': ['.payment-methods', '.payment-icons', 'img[alt*="visa"]', 'img[alt*="mastercard"]', '.payment-options', '[class*="payment-method"]'],
                'text_patterns': ['visa', 'mastercard', 'american express', 'paypal', 'apple pay', 'google pay'],
            },
            'scoring': {'max': 9, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-007': {
            'name': 'BNPL (Buy Now Pay Later)',
            'definition': 'Interest-free installment payment option (Klarna, Afterpay, Affirm, etc.)',
            'why_it_matters': 'BNPL increases AOV by 30-50% and conversion by 20-30%. Especially popular with Gen Z/Millennials.',
            'typical_benchmark': {
                'adoption': '60% of top retailers',
                'aov_increase': '+30-50%',
                'conversion_lift': '+20-30%',
                'demographic': '45% of Gen Z/Millennials use BNPL',
                'average_order_value_bnpl': '$150-300',
            },
            'expected_impact': {
                'aov': '+30-50%',
                'conversion': '+20-30%',
                'cart_abandonment': '-28%',
            },
            'best_tools': {
                'global': ['Klarna', 'Afterpay', 'Affirm'],
                'south_africa': ['Payflex', 'PayJustNow', 'HappyPay', 'Float', 'Mobicred'],
                'australia': ['Afterpay', 'Zip', 'Humm'],
                'uk': ['Klarna', 'Clearpay', 'Laybuy'],
            },
            'detection_method': {
                'type': 'builtwith + scraper',
                'check': 'Look for BNPL provider logos, "pay in 4" messaging',
                'selectors': ['.klarna-badge', '.afterpay-logo', '[class*="bnpl"]', 'img[alt*="pay later"]'],
                'text_patterns': ['buy now pay later', 'pay in 4', 'interest-free', 'split payment'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-008': {
            'name': 'Order Summary Visible',
            'definition': 'Clear display of items, quantities, prices, and totals throughout checkout',
            'why_it_matters': 'Reduces anxiety and prevents surprise costs. 17% abandon due to unclear total costs.',
            'typical_benchmark': {
                'adoption': '95% of top retailers',
                'elements_required': ['Item images', 'Quantities', 'Line prices', 'Subtotal', 'Tax', 'Shipping', 'Total'],
            },
            'expected_impact': {
                'cart_abandonment': '-10-15%',
                'trust': '+25%',
            },
            'best_tools': ['Native checkout feature'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Verify order summary section with itemized details',
                'selectors': ['.order-summary', '.cart-summary', '.checkout-summary'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-009': {
            'name': 'Trust Badges at Checkout',
            'definition': 'Security seals, payment badges, and trust indicators visible during checkout',
            'why_it_matters': '17% of shoppers abandon due to payment security concerns. Trust badges increase conversions.',
            'typical_benchmark': {
                'conversion_lift': '+32% with trust badges',
                'common_badges': ['Norton', 'McAfee', 'SSL', 'Payment logos', 'Money-back guarantee'],
            },
            'expected_impact': {
                'conversion': '+15-32%',
                'trust': '+40%',
            },
            'best_tools': ['TrustedSite', 'Norton Shopping Guarantee', 'McAfee Secure'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for trust badge images/icons',
                'selectors': ['.trust-badges', '.security-badges', '[class*="trust"]', 'img[alt*="secure"]'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-010': {
            'name': 'Promo/Discount Code Field',
            'definition': 'Visible field for entering promotional or discount codes',
            'why_it_matters': '8% abandon to search for coupon codes. Visible field prevents leaving the site.',
            'typical_benchmark': {
                'adoption': '90% of e-commerce sites',
                'usage_rate': '20-30% of orders use codes',
                'average_discount': '15-25%',
            },
            'expected_impact': {
                'conversion': '+5-10%',
                'customer_satisfaction': '+15%',
            },
            'best_tools': ['Native platform feature'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for discount code input field',
                'selectors': ['input[name*="discount"]', 'input[name*="promo"]', 'input[name*="coupon"]', '.promo-code'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-011': {
            'name': 'Google Address Autocomplete',
            'definition': 'Address fields with Google Places autocomplete for faster, error-free entry',
            'why_it_matters': 'Reduces checkout time by 20%. Eliminates address errors that cause delivery failures.',
            'typical_benchmark': {
                'adoption': '45% of top retailers',
                'checkout_time_reduction': '-20%',
                'address_error_reduction': '-80%',
                'mobile_impact': 'Especially important for mobile users',
            },
            'expected_impact': {
                'checkout_completion': '+10-15%',
                'delivery_failures': '-50%',
            },
            'best_tools': ['Google Places API', 'Loqate', 'SmartyStreets', 'AddressFinder'],
            'detection_method': {
                'type': 'scraper + api_check',
                'check': 'Look for Google Places integration or autocomplete behavior',
                'indicators': ['Google Maps API', 'pac-container class', 'Address suggestions dropdown'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-012': {
            'name': 'Shipping Options Displayed',
            'definition': 'Multiple shipping options with clear pricing and delivery estimates',
            'why_it_matters': '22% abandon due to shipping-related issues. Clarity prevents surprises.',
            'typical_benchmark': {
                'optimal_options': '3-5 shipping choices',
                'elements_required': ['Price', 'Delivery estimate', 'Carrier name'],
            },
            'expected_impact': {
                'cart_abandonment': '-15-22%',
                'customer_satisfaction': '+20%',
            },
            'best_tools': ['ShipStation', 'Shippo', 'EasyPost', 'AfterShip'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for shipping option selector with multiple choices',
                'selectors': ['.shipping-options', '.delivery-options', 'input[name="shipping"]'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-013': {
            'name': 'Free Shipping Threshold',
            'definition': 'Clear communication of free shipping minimum order value',
            'why_it_matters': '66% of consumers expect free shipping. Clear threshold increases AOV.',
            'typical_benchmark': {
                'adoption': '80% of retailers offer conditional free shipping',
                'aov_increase': '+30% when customers try to reach threshold',
                'optimal_threshold': '10-20% above current AOV',
            },
            'expected_impact': {
                'aov': '+20-30%',
                'conversion': '+10%',
            },
            'best_tools': ['Native platform feature', 'Free Shipping Bar apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for free shipping messaging with amount',
                'text_patterns': ['free shipping over', 'free delivery on orders', 'spend $ for free'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-014': {
            'name': 'Delivery Date Estimate',
            'definition': 'Specific estimated delivery date shown at checkout (not just days)',
            'why_it_matters': 'Concrete dates reduce anxiety. "Arrives by Friday" converts better than "3-5 days".',
            'typical_benchmark': {
                'adoption': '65% of top retailers',
                'conversion_lift': '+14% when specific date shown',
            },
            'expected_impact': {
                'conversion': '+10-15%',
                'customer_satisfaction': '+25%',
            },
            'best_tools': ['Delivery Date apps', 'ShipStation', 'Native platform features'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for specific date format in delivery estimate',
                'patterns': ['date format', 'arrives by', 'delivery by', 'expected delivery'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-015': {
            'name': 'Save Cart for Later',
            'definition': 'Ability to save cart contents for returning visitors',
            'why_it_matters': 'Users shop across sessions. Persistent carts capture return visitors.',
            'typical_benchmark': {
                'adoption': '75% of platforms (native feature)',
                'return_purchase_rate': '15-25% of saved carts convert',
            },
            'expected_impact': {
                'return_conversion': '+15-25%',
            },
            'best_tools': ['Native platform feature', 'Persistent Cart apps'],
            'detection_method': {
                'type': 'technical',
                'check': 'Test cart persistence across sessions/browsers',
            },
            'scoring': {'max': 4, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-016': {
            'name': 'Gift Wrapping Option',
            'definition': 'Option to add gift wrapping/packaging at checkout',
            'why_it_matters': 'Upsell opportunity during gifting seasons. Adds convenience for gift buyers.',
            'typical_benchmark': {
                'adoption': '35% of retailers',
                'typical_fee': '$3-10',
                'uptake_rate': '5-15% of orders during holidays',
            },
            'expected_impact': {
                'aov': '+$3-10 per wrapped order',
                'customer_satisfaction': '+10% for gift orders',
            },
            'best_tools': ['Gift Wrap Plus', 'Wrapped', 'Native platform apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for gift wrap checkbox/option',
                'selectors': ['[name*="gift"]', '.gift-wrap', 'input[id*="wrap"]'],
            },
            'scoring': {'max': 3, 'weight': 'low'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-017': {
            'name': 'Gift Message Option',
            'definition': 'Ability to add personalized message for gift orders',
            'why_it_matters': 'Personal touch for gift orders. Increases likelihood of gift purchases.',
            'typical_benchmark': {
                'adoption': '40% of retailers',
                'uptake_rate': '10-20% of orders during holidays',
            },
            'expected_impact': {
                'gift_order_conversion': '+15%',
            },
            'best_tools': ['Native platform feature', 'Gift Options apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for gift message textarea',
                'selectors': ['textarea[name*="gift"]', '.gift-message', '[id*="gift-note"]'],
            },
            'scoring': {'max': 3, 'weight': 'low'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-018': {
            'name': 'Order Notes Field',
            'definition': 'Field for customers to add special instructions for their order',
            'why_it_matters': 'Reduces support tickets. Captures special requests like delivery instructions.',
            'typical_benchmark': {
                'adoption': '60% of platforms',
                'usage_rate': '5-10% of orders',
            },
            'expected_impact': {
                'support_reduction': '-10%',
                'customer_satisfaction': '+5%',
            },
            'best_tools': ['Native platform feature'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for order notes/instructions field',
                'selectors': ['textarea[name*="note"]', '.order-notes', '[name="instructions"]'],
            },
            'scoring': {'max': 2, 'weight': 'low'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-019': {
            'name': 'Email Field with Validation',
            'definition': 'Email input with real-time validation to prevent errors',
            'why_it_matters': 'Invalid emails = lost customers. Prevents typos and ensures communication.',
            'typical_benchmark': {
                'error_rate_without_validation': '3-5% invalid emails',
                'recovery_capability': 'Cannot recover without valid email',
            },
            'expected_impact': {
                'email_deliverability': '+95%',
                'abandoned_cart_recovery': 'Enables recovery campaigns',
            },
            'best_tools': ['Native validation', 'ZeroBounce', 'NeverBounce'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Test email field validation behavior',
                'selectors': ['input[type="email"]', 'input[name*="email"]', 'input[id*="email"]', '[autocomplete="email"]'],
                'text_patterns': ['email address', 'enter email'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-020': {
            'name': 'Phone Number Field',
            'definition': 'Phone number capture at checkout (for shipping updates, SMS marketing)',
            'why_it_matters': 'Enables SMS notifications and marketing. SMS has 98% open rate.',
            'typical_benchmark': {
                'adoption': '85% of retailers capture phone',
                'sms_open_rate': '98%',
                'sms_click_rate': '19%',
            },
            'expected_impact': {
                'delivery_communication': '+40% successful deliveries',
                'sms_marketing_revenue': '+15-20% when enabled',
            },
            'best_tools': ['Attentive', 'Postscript', 'SMSBump', 'Klaviyo SMS'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for phone field at checkout',
                'selectors': ['input[type="tel"]', 'input[name*="phone"]', 'input[name*="mobile"]'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-021': {
            'name': 'Upsell/Cross-sell in Cart',
            'definition': 'Product recommendations shown in cart or checkout',
            'why_it_matters': 'Cart upsells increase AOV by 10-30%. "Customers also bought" is highly effective.',
            'typical_benchmark': {
                'adoption': '60% of top retailers',
                'aov_increase': '+10-30%',
                'conversion_rate_of_suggestions': '5-15%',
            },
            'expected_impact': {
                'aov': '+10-30%',
                'revenue': '+5-15%',
            },
            'best_tools': ['Rebuy', 'Bold Upsell', 'ReConvert', 'Frequently Bought Together'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for product recommendations in cart',
                'selectors': ['.cart-recommendations', '.upsell-products', '.frequently-bought', '[class*="recommend"]'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-022': {
            'name': 'Tax Calculation Display',
            'definition': 'Clear display of tax amount before final checkout step',
            'why_it_matters': 'Surprise taxes cause 10% of cart abandonment. Transparency builds trust.',
            'typical_benchmark': {
                'abandonment_from_hidden_tax': '10%',
                'legal_requirement': 'Required in many jurisdictions',
            },
            'expected_impact': {
                'cart_abandonment': '-10%',
                'legal_compliance': 'Required',
            },
            'best_tools': ['Avalara', 'TaxJar', 'Native platform calculation'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Verify tax line item in order summary',
                'selectors': ['.tax-line', '.order-tax', '[class*="tax"]'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-023': {
            'name': 'Return Policy Link',
            'definition': 'Visible link to return policy during checkout',
            'why_it_matters': '67% of shoppers check return policy before purchasing. Accessibility reduces anxiety.',
            'typical_benchmark': {
                'check_rate': '67% of shoppers review policy',
                'conversion_impact': '+17% when policy is visible',
            },
            'expected_impact': {
                'conversion': '+10-17%',
                'customer_confidence': '+30%',
            },
            'best_tools': ['Content placement'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for return policy link in checkout',
                'patterns': ['return', 'refund', 'exchange', 'policy'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-024': {
            'name': 'Shipping Policy Link',
            'definition': 'Link to shipping information/policy visible at checkout',
            'why_it_matters': 'Shipping concerns are top 3 abandonment reason. Clarity prevents drop-off.',
            'typical_benchmark': {
                'abandonment_from_shipping_concerns': '22%',
            },
            'expected_impact': {
                'cart_abandonment': '-10-15%',
            },
            'best_tools': ['Content placement'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for shipping info link',
                'patterns': ['shipping info', 'delivery info', 'shipping policy'],
            },
            'scoring': {'max': 4, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-025': {
            'name': 'Edit Cart from Checkout',
            'definition': 'Ability to modify cart contents without leaving checkout page',
            'why_it_matters': 'Forcing users back to cart loses 10-15% of users. Inline editing is critical.',
            'typical_benchmark': {
                'adoption': '70% of top retailers',
                'drop_off_when_missing': '10-15%',
            },
            'expected_impact': {
                'checkout_completion': '+10-15%',
            },
            'best_tools': ['Native checkout feature'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for edit/remove buttons in checkout order summary',
                'selectors': ['.edit-item', '.remove-item', '.cart-edit'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-026': {
            'name': 'Mobile-Optimized Checkout',
            'definition': 'Checkout designed for mobile with large buttons, minimal typing',
            'why_it_matters': '60%+ of traffic is mobile but conversion is 50% lower. Mobile checkout is critical.',
            'typical_benchmark': {
                'mobile_traffic': '60-70%',
                'mobile_conversion_gap': '50% lower than desktop',
                'mobile_abandonment': '85.6%',
            },
            'expected_impact': {
                'mobile_conversion': '+30-50%',
            },
            'best_tools': ['Responsive themes', 'Shop Pay', 'Mobile-first checkout'],
            'detection_method': {
                'type': 'viewport_test',
                'check': 'Test checkout on mobile viewport',
                'indicators': ['Button size', 'Input size', 'Scrolling', 'Keyboard optimization'],
            },
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-027': {
            'name': 'Auto-Save Form Progress',
            'definition': 'Checkout form saves progress if user leaves and returns',
            'why_it_matters': 'Users get interrupted. Saved progress brings them back to complete.',
            'typical_benchmark': {
                'return_completion_rate': '+20-30% of interrupted checkouts',
            },
            'expected_impact': {
                'checkout_completion': '+10-15%',
            },
            'best_tools': ['Native platform feature', 'Form autosave JS'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Test form persistence after page reload',
            },
            'scoring': {'max': 4, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-028': {
            'name': 'Error Handling & Messages',
            'definition': 'Clear, specific error messages when form validation fails',
            'why_it_matters': 'Vague errors frustrate users. "Invalid address" vs "Please enter city" matters.',
            'typical_benchmark': {
                'abandonment_from_poor_errors': '15%',
            },
            'expected_impact': {
                'form_completion': '+15-20%',
            },
            'best_tools': ['Good UX design'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Submit invalid data and check error messaging',
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        
        'CHK-029': {
            'name': 'Payment Failure Recovery',
            'definition': 'Clear messaging and retry options when payment fails',
            'why_it_matters': '5-10% of payments fail initially. Recovery flow captures these sales.',
            'typical_benchmark': {
                'initial_failure_rate': '5-10%',
                'recovery_rate': '30-50% with good flow',
            },
            'expected_impact': {
                'recovered_revenue': '+2-5%',
            },
            'best_tools': ['Native payment processor features'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Test payment failure scenarios',
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        
        'CHK-030': {
            'name': 'Order Confirmation Page',
            'definition': 'Clear confirmation page with order details, number, and next steps',
            'why_it_matters': 'Reduces anxiety, support tickets. Opportunity for post-purchase engagement.',
            'typical_benchmark': {
                'elements_required': ['Order number', 'Items', 'Shipping address', 'Expected delivery', 'Email confirmation'],
            },
            'expected_impact': {
                'support_reduction': '-20%',
                'customer_satisfaction': '+15%',
            },
            'best_tools': ['Native checkout', 'ReConvert', 'AfterSell'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Analyze confirmation page content',
                'selectors': ['.order-confirmation', '.thank-you', '[class*="confirmation"]', '[class*="order-complete"]'],
                'text_patterns': ['order confirmed', 'thank you for your order', 'order number', 'confirmation number'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        
        'CHK-031': {
            'name': 'Post-Purchase Upsell',
            'definition': 'Offer additional products immediately after purchase',
            'why_it_matters': 'Customer is in buying mode. Post-purchase upsells have 10-15% conversion.',
            'typical_benchmark': {
                'conversion_rate': '10-15%',
                'aov_increase': '+10-25%',
            },
            'expected_impact': {
                'revenue': '+5-10%',
                'aov': '+10-25%',
            },
            'best_tools': ['ReConvert', 'AfterSell', 'CartHook', 'OneClickUpsell'],
            'detection_method': {
                'type': 'builtwith',
                'technologies': ['reconvert', 'aftersell', 'carthook', 'one click upsell'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-032': {
            'name': 'Subscription/Recurring Option',
            'definition': 'Option to convert one-time purchase to recurring subscription',
            'why_it_matters': 'Subscriptions increase CLV 3-5x. Subscribe & save models are highly effective.',
            'typical_benchmark': {
                'subscription_clv': '3-5x one-time customer',
                'adoption_rate': '10-25% of eligible products',
                'discount_typical': '5-15% for subscribers',
            },
            'expected_impact': {
                'clv': '+200-400%',
                'recurring_revenue': '+15-30% of revenue',
            },
            'best_tools': ['Recharge', 'Bold Subscriptions', 'Skio', 'Ordergroove'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['recharge', 'bold subscriptions', 'skio', 'ordergroove'],
                'selectors': ['.subscription-option', '[data-subscription]', '.subscribe-save'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-033': {
            'name': 'Currency Selector',
            'definition': 'Ability to view prices and checkout in local currency',
            'why_it_matters': '92% prefer to shop in local currency. Foreign currency checkout loses customers.',
            'typical_benchmark': {
                'preference': '92% prefer local currency',
                'conversion_lift': '+30% when local currency offered',
            },
            'expected_impact': {
                'international_conversion': '+20-30%',
            },
            'best_tools': ['Shopify Markets', 'BEST Currency Converter', 'Auto Currency Switcher'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for currency selector',
                'selectors': ['.currency-selector', 'select[name*="currency"]', '.currency-picker'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-034': {
            'name': 'Language Selector',
            'definition': 'Ability to view checkout in preferred language',
            'why_it_matters': '72% more likely to buy in native language. Critical for international.',
            'typical_benchmark': {
                'preference': '72% prefer native language',
                'conversion_lift': '+40% when native language offered',
            },
            'expected_impact': {
                'international_conversion': '+30-40%',
            },
            'best_tools': ['Shopify Markets', 'Weglot', 'Langify'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for language selector',
                'selectors': ['.language-selector', 'select[name*="language"]', '.locale-selector'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-035': {
            'name': 'VAT/Tax ID Field (B2B)',
            'definition': 'Field for business customers to enter VAT/Tax ID for tax exemption',
            'why_it_matters': 'B2B customers require this for accounting. Missing field loses B2B sales.',
            'typical_benchmark': {
                'b2b_requirement': 'Essential for B2B sales',
            },
            'expected_impact': {
                'b2b_conversion': '+50% when available',
            },
            'best_tools': ['Sufio', 'B2B platforms'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for VAT/Tax ID input',
                'selectors': ['input[name*="vat"]', 'input[name*="tax_id"]', '.vat-number'],
            },
            'scoring': {'max': 4, 'weight': 'low'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-036': {
            'name': 'PO Number Field (B2B)',
            'definition': 'Field for business customers to enter Purchase Order number',
            'why_it_matters': 'Many businesses require PO tracking. Missing field prevents B2B orders.',
            'typical_benchmark': {
                'b2b_requirement': 'Common for enterprise B2B',
            },
            'expected_impact': {
                'b2b_conversion': '+30% for enterprise customers',
            },
            'best_tools': ['B2B checkout apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for PO number input',
                'selectors': ['input[name*="po_number"]', 'input[name*="purchase_order"]'],
            },
            'scoring': {'max': 3, 'weight': 'low'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-037': {
            'name': 'Different Billing/Shipping Address',
            'definition': 'Option to use different billing and shipping addresses',
            'why_it_matters': 'Common for gifts, B2B, and multi-location customers. Standard expectation.',
            'typical_benchmark': {
                'adoption': '99% of retailers offer this',
                'usage_rate': '15-25% of orders',
            },
            'expected_impact': {
                'conversion': 'Baseline requirement',
            },
            'best_tools': ['Native checkout feature'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for different address checkbox/option',
                'selectors': ['[name*="different_billing"]', '.billing-different', 'input[id*="billing"]'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-038': {
            'name': 'Saved Addresses (Returning)',
            'definition': 'Option for logged-in users to select from saved addresses',
            'why_it_matters': 'Returning customers expect this. Reduces checkout time by 30-40%.',
            'typical_benchmark': {
                'checkout_time_reduction': '30-40%',
            },
            'expected_impact': {
                'returning_customer_conversion': '+20%',
            },
            'best_tools': ['Native account feature'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Test logged-in checkout for saved addresses',
            },
            'scoring': {'max': 4, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-039': {
            'name': 'Saved Payment Methods (Returning)',
            'definition': 'Option for logged-in users to select from saved payment methods',
            'why_it_matters': 'Reduces friction for repeat purchases. Security concerns require PCI compliance.',
            'typical_benchmark': {
                'conversion_lift': '+25% for returning customers',
                'checkout_time_reduction': '50%',
            },
            'expected_impact': {
                'returning_customer_conversion': '+25%',
            },
            'best_tools': ['Shop Pay', 'Stripe Link', 'PayPal vault'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Test logged-in checkout for saved payments',
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-040': {
            'name': 'Local Pickup Option',
            'definition': 'Option to pick up order at physical location instead of shipping',
            'why_it_matters': 'Free alternative to shipping. Drives foot traffic for additional purchases.',
            'typical_benchmark': {
                'adoption': '50% of omnichannel retailers',
                'additional_purchase_rate': '40% buy more during pickup',
            },
            'expected_impact': {
                'shipping_cost_savings': '100% of shipping cost',
                'additional_revenue': '+10-20% from pickup visits',
            },
            'best_tools': ['Native platform feature', 'Store Pickup + Delivery'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for pickup option in shipping',
                'selectors': ['.local-pickup', '[data-pickup]', 'input[value*="pickup"]'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-041': {
            'name': 'Scheduled Delivery',
            'definition': 'Option to choose specific delivery date/time window',
            'why_it_matters': 'Premium feature that increases conversion and customer satisfaction.',
            'typical_benchmark': {
                'adoption': '25% of retailers',
                'conversion_lift': '+8%',
            },
            'expected_impact': {
                'conversion': '+5-10%',
                'customer_satisfaction': '+20%',
            },
            'best_tools': ['Delivery Date apps', 'Zapiet', 'Store Pickup + Delivery'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for date/time picker in checkout',
                'selectors': ['.delivery-date-picker', '[type="date"]', '.date-selector'],
            },
            'scoring': {'max': 4, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-042': {
            'name': 'Order Tracking Promise',
            'definition': 'Clear communication that tracking info will be provided',
            'why_it_matters': 'Sets expectations. Reduces "where is my order" support tickets.',
            'typical_benchmark': {
                'customer_expectation': '96% expect order tracking',
            },
            'expected_impact': {
                'support_reduction': '-30%',
                'customer_satisfaction': '+20%',
            },
            'best_tools': ['AfterShip', 'ParcelPanel', 'Tracktor'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for tracking mention in checkout',
                'patterns': ['track your order', 'tracking number', 'shipment tracking'],
            },
            'scoring': {'max': 4, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-043': {
            'name': 'Secure Checkout Indicators',
            'definition': 'SSL lock icon, HTTPS, and security messaging visible',
            'why_it_matters': '17% abandon due to security concerns. Visual indicators provide reassurance.',
            'typical_benchmark': {
                'abandonment_from_security': '17%',
                'conversion_lift': '+15%',
            },
            'expected_impact': {
                'conversion': '+10-15%',
            },
            'best_tools': ['SSL certificate', 'Theme design'],
            'detection_method': {
                'type': 'technical',
                'check': 'Verify HTTPS and security elements',
                'indicators': ['HTTPS URL', 'Padlock icon', 'Security messaging'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'CHK-044': {
            'name': 'Abandonment Exit Intent',
            'definition': 'Exit-intent popup to capture abandoning visitors',
            'why_it_matters': 'Last chance to save the sale. Exit popups recover 10-15% of abandoners.',
            'typical_benchmark': {
                'trigger': 'Mouse moves to leave page',
                'conversion_rate': '10-15% of abandoners',
            },
            'expected_impact': {
                'recovery': '+5-10% of abandoned checkouts',
            },
            'best_tools': ['Privy', 'OptinMonster', 'Justuno', 'Wheelio'],
            'detection_method': {
                'type': 'behavioral_test',
                'check': 'Trigger exit intent and check for popup',
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'CHK-045': {
            'name': 'Live Chat Support',
            'definition': 'Live chat widget available during checkout for immediate help',
            'why_it_matters': 'Real-time support resolves issues preventing purchase. 73% satisfaction rate.',
            'typical_benchmark': {
                'satisfaction_rate': '73%',
                'conversion_lift': '+20% for assisted checkouts',
            },
            'expected_impact': {
                'conversion': '+10-20%',
            },
            'best_tools': ['Gorgias', 'Zendesk', 'Intercom', 'Tidio'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['gorgias', 'zendesk', 'intercom', 'tidio', 'livechat'],
                'selectors': ['.chat-widget', '#chat-button', '[class*="chat"]'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
    },
}


# =============================================================================
# SECTOR 2: METRICS & ANALYTICS (8 Features)
# Weight: 1.2x
# =============================================================================

SECTOR_02_METRICS = {
    'sector_id': 2,
    'sector_name': 'Metrics & Analytics',
    'sector_weight': 1.2,
    'why_critical': 'Cannot improve what you cannot measure',
    'typical_impact': 'Foundation for all optimization - enables data-driven decisions',
    'features': {
        
        'MET-001': {
            'name': 'Google Analytics 4 (GA4)',
            'definition': 'Latest version of Google Analytics for tracking website behavior',
            'why_it_matters': 'Industry standard for web analytics. Free, powerful, and essential for data-driven decisions.',
            'typical_benchmark': {
                'adoption': '95%+ of e-commerce sites',
                'requirement': 'Essential baseline',
            },
            'expected_impact': {
                'decision_making': 'Foundation for all optimization',
            },
            'best_tools': ['Google Analytics 4', 'Google Tag Manager'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['google analytics', 'google tag manager'],
                'selectors': ['script[src*="googletagmanager"]', 'script[src*="gtag"]', 'script[src*="google-analytics"]'],
                'text_patterns': ['gtag', 'googletagmanager', 'google-analytics.com', 'GA4', 'G-'],
            },
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        
        'MET-002': {
            'name': 'Enhanced E-commerce Tracking',
            'definition': 'Product impressions, clicks, add-to-cart, checkout steps, and purchases tracked',
            'why_it_matters': 'Provides funnel visibility. Know exactly where customers drop off.',
            'typical_benchmark': {
                'adoption': '60% of e-commerce sites',
                'data_value': 'Essential for conversion optimization',
            },
            'expected_impact': {
                'optimization_capability': 'Enables 10-30% conversion improvements',
            },
            'best_tools': ['GA4 E-commerce', 'Elevar', 'Littledata'],
            'detection_method': {
                'type': 'technical',
                'check': 'Verify e-commerce events in dataLayer',
            },
            'scoring': {'max': 9, 'weight': 'critical'},
            'tier': 'T2-FLAG',
        },
        
        'MET-003': {
            'name': 'Facebook/Meta Pixel',
            'definition': 'Meta pixel for tracking and advertising attribution',
            'why_it_matters': 'Essential for Facebook/Instagram advertising. Enables retargeting and conversion tracking.',
            'typical_benchmark': {
                'adoption': '85% of e-commerce sites',
            },
            'expected_impact': {
                'advertising_effectiveness': '+30-50% ROAS with proper tracking',
            },
            'best_tools': ['Meta Pixel', 'Conversions API'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['facebook pixel', 'meta pixel'],
                'selectors': ['script[src*="connect.facebook"]', 'script[src*="fbevents"]'],
                'text_patterns': ['fbq', 'facebook.com/tr', 'connect.facebook.net', 'fbevents.js'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'MET-004': {
            'name': 'Conversions API (Server-Side)',
            'definition': 'Server-side tracking to bypass ad blockers and iOS privacy',
            'why_it_matters': 'iOS 14.5+ and ad blockers reduce pixel accuracy. CAPI recovers 20-30% of lost data.',
            'typical_benchmark': {
                'data_recovery': '20-30% more conversions tracked',
                'adoption': '45% of serious advertisers',
            },
            'expected_impact': {
                'tracking_accuracy': '+20-30% conversion data',
                'advertising_optimization': 'Significantly improved',
            },
            'best_tools': ['Meta Conversions API', 'Elevar', 'Littledata', 'Triple Whale'],
            'detection_method': {
                'type': 'technical',
                'check': 'Check for server-side event sending',
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'MET-005': {
            'name': 'Google Ads Conversion Tracking',
            'definition': 'Google Ads pixel for conversion attribution',
            'why_it_matters': 'Essential for Google Ads optimization. Enables smart bidding strategies.',
            'typical_benchmark': {
                'adoption': '80% of Google advertisers',
            },
            'expected_impact': {
                'google_ads_roas': '+25-40% with proper tracking',
            },
            'best_tools': ['Google Ads tag', 'GTM'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['google ads', 'google conversion'],
                'selectors': ['script[src*="googleadservices"]', 'script[src*="conversion.js"]'],
                'text_patterns': ['googleadservices.com', 'gtag_report_conversion', 'goog_report'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'MET-006': {
            'name': 'Heatmap/Session Recording',
            'definition': 'Visual analytics showing where users click, scroll, and interact',
            'why_it_matters': 'Shows actual user behavior. Identifies UX issues numbers alone miss.',
            'typical_benchmark': {
                'adoption': '40% of conversion-focused sites',
                'insights': 'Reveals hidden friction points',
            },
            'expected_impact': {
                'ux_improvement': 'Enables 15-25% conversion lifts',
            },
            'best_tools': ['Hotjar', 'Microsoft Clarity (free)', 'FullStory', 'Lucky Orange'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['hotjar', 'clarity', 'fullstory', 'lucky orange', 'crazy egg'],
                'selectors': ['script[src*="hotjar"]', 'script[src*="clarity"]', 'script[src*="fullstory"]'],
                'text_patterns': ['hotjar', 'clarity.ms', 'fullstory.com', 'luckyorange', 'crazyegg'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'MET-007': {
            'name': 'Attribution Platform',
            'definition': 'Multi-touch attribution beyond last-click (Triple Whale, Northbeam, etc.)',
            'why_it_matters': 'Platform attribution is incomplete. True understanding of customer journey.',
            'typical_benchmark': {
                'adoption': '30% of $1M+ stores',
                'insight_value': 'Know which channels actually drive revenue',
            },
            'expected_impact': {
                'marketing_efficiency': '+20-40% ROAS through better allocation',
            },
            'best_tools': ['Triple Whale', 'Northbeam', 'Rockerbox', 'Ruler Analytics'],
            'detection_method': {
                'type': 'builtwith',
                'technologies': ['triple whale', 'northbeam', 'rockerbox'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'MET-008': {
            'name': 'Customer Data Platform (CDP)',
            'definition': 'Unified customer data from all sources (Segment, mParticle, etc.)',
            'why_it_matters': 'Single view of customer across all touchpoints. Enables true personalization.',
            'typical_benchmark': {
                'adoption': '20% of enterprise e-commerce',
                'value': 'Foundation for advanced personalization',
            },
            'expected_impact': {
                'personalization': 'Enables 10-30% revenue lift',
                'efficiency': 'Reduces data integration costs 40%',
            },
            'best_tools': ['Segment', 'mParticle', 'Bloomreach', 'Klaviyo CDP'],
            'detection_method': {
                'type': 'builtwith',
                'technologies': ['segment', 'mparticle', 'bloomreach'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
    },
}


# =============================================================================
# SECTOR 3: CUSTOMER RETENTION & CRM (19 Features)
# Weight: 1.3x
# =============================================================================

SECTOR_03_RETENTION = {
    'sector_id': 3,
    'sector_name': 'Customer Retention & CRM',
    'sector_weight': 1.3,
    'why_critical': 'Acquiring new customers costs 5-7x more than retaining existing',
    'typical_impact': '+25-40% repeat purchase rate when optimized',
    'features': {
        
        'RET-001': {
            'name': 'Email Signup Popup/Offer',
            'definition': 'A popup for new visitors offering an incentive (typically 10-15% discount) in exchange for email signup',
            'why_it_matters': 'Email marketing drives 20-30% of revenue. List building is foundational. Every visitor is a potential long-term customer.',
            'typical_benchmark': {
                'adoption': '70-80% of top e-commerce sites',
                'capture_rate_poor': '<3% of visitors',
                'capture_rate_average': '3-5% of visitors',
                'capture_rate_good': '5-8% of visitors',
                'capture_rate_excellent': '8-12% of visitors',
                'typical_offer': '10-15% off first order',
            },
            'expected_impact': {
                'email_list_growth': '+200-500% faster list building',
                'revenue_from_email': 'With Klaviyo/Omnisend: 20-30% of total revenue',
                'first_purchase_conversion': '+15-25% of captured leads convert within 30 days',
                'customer_ltv': '+40% vs non-subscribers',
            },
            'best_tools': ['Klaviyo', 'Privy', 'Justuno', 'OptinMonster', 'Omnisend', 'Wheelio'],
            'detection_method': {
                'type': 'behavioral_test + builtwith',
                'technologies': ['klaviyo', 'privy', 'justuno', 'optinmonster', 'omnisend'],
                'trigger': 'Wait 5s, scroll 30%, or exit intent',
                'check': 'Look for popup/modal appearance',
                'selectors': ['.popup', '.modal', '[class*="popup"]', '.klaviyo-form', '.omnisend-form'],
            },
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T2-FLAG',
            'manual_verification': True,
        },
        
        'RET-002': {
            'name': 'First Purchase Discount',
            'definition': 'A discount specifically for first-time purchasers, usually 10-20% off',
            'why_it_matters': 'Lowers barrier to first purchase. Acquiring the first order is the hardest part.',
            'typical_benchmark': {
                'adoption': '65% of e-commerce sites',
                'typical_discount': '10-20%',
                'conversion_lift': '+20-35% first purchase rate',
            },
            'expected_impact': {
                'first_purchase_conversion': '+20-35%',
                'customer_acquisition_cost': '-15-25%',
            },
            'best_tools': ['Email platform', 'Popup tools'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for first purchase offer messaging',
                'patterns': ['first order', 'welcome offer', 'new customer', '% off first'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'RET-003': {
            'name': 'Loyalty/Rewards Program',
            'definition': 'Points-based or tiered program rewarding repeat purchases',
            'why_it_matters': 'Members spend 12-18% more per transaction. CLV increases 25-40%.',
            'typical_benchmark': {
                'adoption': '50% of retailers',
                'member_spend_premium': '+12-18% per transaction',
                'revenue_from_members': '40-80% of total',
                'clv_increase': '+25-40%',
            },
            'expected_impact': {
                'repeat_purchase_rate': '+20-30%',
                'aov': '+12-18%',
                'clv': '+25-40%',
            },
            'best_tools': ['Smile.io', 'LoyaltyLion', 'Yotpo Loyalty', 'Stamped Loyalty'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['smile.io', 'loyaltylion', 'yotpo', 'stamped'],
                'selectors': ['.loyalty-widget', '.rewards-widget', '[class*="loyalty"]', '[class*="points"]'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'RET-004': {
            'name': 'Welcome Email Series',
            'definition': 'Automated email sequence (3-5 emails) for new subscribers',
            'why_it_matters': 'Welcome emails have 4x open rate. Sets tone for relationship.',
            'typical_benchmark': {
                'open_rate': '50-60%',
                'click_rate': '15-25%',
                'conversion_rate': '5-15%',
                'optimal_series': '3-5 emails over 2 weeks',
            },
            'expected_impact': {
                'email_revenue': '+15-25% of email revenue',
                'engagement': 'Sets baseline for relationship',
            },
            'best_tools': ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Sign up and monitor email sequence',
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T3-HUMAN',
        },
        
        'RET-005': {
            'name': 'Browse Abandonment Emails',
            'definition': 'Automated emails sent when user views products but doesn\'t add to cart',
            'why_it_matters': 'Captures interest before cart stage. Earlier than cart abandonment.',
            'typical_benchmark': {
                'open_rate': '35-45%',
                'click_rate': '8-12%',
                'conversion_rate': '2-5%',
            },
            'expected_impact': {
                'recovered_revenue': '+3-8%',
            },
            'best_tools': ['Klaviyo', 'Omnisend', 'Drip'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Browse products and check for follow-up email',
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        
        'RET-006': {
            'name': 'Post-Purchase Email Flow',
            'definition': 'Automated emails after purchase (thank you, shipping, review request)',
            'why_it_matters': 'Builds relationship, reduces support, generates reviews.',
            'typical_benchmark': {
                'optimal_sequence': ['Thank you', 'Shipping notification', 'Delivery confirmation', 'Review request', 'Replenishment reminder'],
            },
            'expected_impact': {
                'review_generation': '+200-400% more reviews',
                'repeat_purchase': '+15-25%',
            },
            'best_tools': ['Klaviyo', 'Omnisend', 'Yotpo'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Make purchase and monitor email sequence',
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T3-HUMAN',
        },
        
        'RET-007': {
            'name': 'Win-Back Campaign',
            'definition': 'Automated email sequence for lapsed customers (60-90+ days inactive)',
            'why_it_matters': 'Cheaper to reactivate than acquire new. 5-10% of lapsed customers return.',
            'typical_benchmark': {
                'trigger': '60-90 days since last purchase',
                'reactivation_rate': '5-10%',
                'typical_offer': '15-25% discount',
            },
            'expected_impact': {
                'recovered_customers': '+5-10%',
                'revenue': '+3-8%',
            },
            'best_tools': ['Klaviyo', 'Omnisend', 'Drip'],
            'detection_method': {
                'type': 'configuration_check',
                'check': 'Review email platform for win-back flows',
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        
        'RET-008': {
            'name': 'SMS Marketing',
            'definition': 'Text message marketing for promotions, updates, and abandoned cart recovery',
            'why_it_matters': 'SMS has 98% open rate vs 20% for email. Immediate attention.',
            'typical_benchmark': {
                'open_rate': '98%',
                'click_rate': '19%',
                'conversion_rate': '8-15%',
                'revenue_attribution': '5-15% of total revenue',
            },
            'expected_impact': {
                'revenue': '+10-20%',
                'engagement': '+300% vs email alone',
            },
            'best_tools': ['Attentive', 'Postscript', 'SMSBump', 'Klaviyo SMS'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['attentive', 'postscript', 'smsbump', 'klaviyo sms'],
                'selectors': ['input[type="tel"]', 'input[name*="phone"]', '[data-attentive]', '.attentive-form', '[class*="sms-opt"]'],
                'text_patterns': ['sms', 'text me', 'sign up for texts', 'mobile number', 'phone number'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'RET-009': {
            'name': 'Back-in-Stock Notifications',
            'definition': 'Email/SMS alerts when out-of-stock products become available',
            'why_it_matters': 'Captures demand from sold-out products. High conversion rates.',
            'typical_benchmark': {
                'conversion_rate': '15-25%',
                'adoption': '45% of retailers',
            },
            'expected_impact': {
                'recovered_sales': '+5-15% of OOS product sales',
            },
            'best_tools': ['Back in Stock', 'Klaviyo', 'Restock Alerts'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for notify button on OOS products',
                'selectors': ['.notify-me', '.back-in-stock', '[data-notify]', 'button:contains("notify")'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'RET-010': {
            'name': 'Price Drop Alerts',
            'definition': 'Notifications when products on wishlist or viewed items go on sale',
            'why_it_matters': 'Captures price-sensitive shoppers. High conversion intent.',
            'typical_benchmark': {
                'conversion_rate': '10-20%',
            },
            'expected_impact': {
                'conversion': '+5-10% of wishlist items',
            },
            'best_tools': ['Klaviyo', 'Drip', 'Price drop alert apps'],
            'detection_method': {
                'type': 'functional_test',
                'check': 'Check for price drop alert option on products',
            },
            'scoring': {'max': 4, 'weight': 'low'},
            'tier': 'T2-FLAG',
        },
        
        'RET-011': {
            'name': 'Birthday/Anniversary Emails',
            'definition': 'Personalized emails on customer birthdays with special offers',
            'why_it_matters': 'Highly personal touchpoint. 481% higher conversion than promotional emails.',
            'typical_benchmark': {
                'conversion_rate': '481% higher than standard promos',
                'typical_offer': '15-25% discount or free gift',
            },
            'expected_impact': {
                'engagement': '+300% vs standard emails',
            },
            'best_tools': ['Klaviyo', 'Omnisend', 'Drip'],
            'detection_method': {
                'type': 'configuration_check',
                'check': 'Review email platform for birthday flows',
            },
            'scoring': {'max': 4, 'weight': 'low'},
            'tier': 'T3-HUMAN',
        },
        
        'RET-012': {
            'name': 'Referral Program',
            'definition': 'Program rewarding customers for referring friends',
            'why_it_matters': 'Referred customers have 25% higher CLV. Word of mouth is trusted.',
            'typical_benchmark': {
                'adoption': '35% of retailers',
                'referred_customer_clv': '+25%',
                'conversion_rate': '3-5x higher than other channels',
            },
            'expected_impact': {
                'new_customer_acquisition': '+10-20%',
                'cac': '-25-40%',
            },
            'best_tools': ['ReferralCandy', 'Smile.io', 'Yotpo Referrals', 'Friendbuy'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['referralcandy', 'friendbuy'],
                'selectors': ['.referral-widget', '.refer-friend', '[class*="referral"]'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'RET-013': {
            'name': 'VIP/Tier Program',
            'definition': 'Multi-tier loyalty program with escalating benefits',
            'why_it_matters': 'Creates aspirational goals. Top tier customers are most valuable.',
            'typical_benchmark': {
                'adoption': '25% of loyalty programs',
                'top_tier_spend': '+300% vs regular customers',
            },
            'expected_impact': {
                'top_customer_spend': '+200-300%',
                'retention': '+40%',
            },
            'best_tools': ['LoyaltyLion', 'Smile.io', 'Yotpo Loyalty'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for tier/VIP program information',
                'patterns': ['VIP', 'tier', 'gold', 'platinum', 'elite', 'status'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'RET-014': {
            'name': 'Account Dashboard',
            'definition': 'Customer portal showing orders, points, saved items, preferences',
            'why_it_matters': 'Self-service reduces support. Engagement hub for returning customers.',
            'typical_benchmark': {
                'adoption': '85% of e-commerce sites',
                'support_reduction': '-30%',
            },
            'expected_impact': {
                'support_reduction': '-20-30%',
                'engagement': '+15%',
            },
            'best_tools': ['Native platform', 'Customer Account apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for account/login area',
                'selectors': ['.account-link', '.my-account', '.customer-account'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'RET-015': {
            'name': 'Replenishment Reminders',
            'definition': 'Automated reminders for consumable products when likely running low',
            'why_it_matters': 'Perfect timing for repeat purchase. Highly relevant and appreciated.',
            'typical_benchmark': {
                'conversion_rate': '10-20%',
                'optimal_timing': 'Based on average consumption rate',
            },
            'expected_impact': {
                'repeat_purchase': '+15-30% for consumables',
            },
            'best_tools': ['Klaviyo', 'Recharge', 'Repeat'],
            'detection_method': {
                'type': 'configuration_check',
                'check': 'Review email platform for replenishment flows',
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        
        'RET-016': {
            'name': 'Database Segmentation',
            'definition': 'Email list segmented by behavior, purchase history, demographics',
            'why_it_matters': 'Segmented emails get 14.3% higher open rates. Relevance drives engagement.',
            'typical_benchmark': {
                'open_rate_lift': '+14.3%',
                'revenue_lift': '+760% from segmented campaigns',
            },
            'expected_impact': {
                'email_revenue': '+50-100%',
            },
            'best_tools': ['Klaviyo', 'Omnisend', 'Drip'],
            'detection_method': {
                'type': 'configuration_check',
                'check': 'Review email platform segments',
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        
        'RET-017': {
            'name': 'Email A/B Testing',
            'definition': 'Systematic testing of email subject lines, content, and timing',
            'why_it_matters': 'Continuous improvement. Small gains compound over time.',
            'typical_benchmark': {
                'adoption': '40% regularly test',
                'typical_improvement': '+5-15% per winning test',
            },
            'expected_impact': {
                'email_performance': '+20-50% over time',
            },
            'best_tools': ['Klaviyo', 'Omnisend', 'Drip'],
            'detection_method': {
                'type': 'configuration_check',
                'check': 'Review email platform A/B test history',
            },
            'scoring': {'max': 4, 'weight': 'low'},
            'tier': 'T3-HUMAN',
        },
        
        'RET-018': {
            'name': 'Exit Intent Popup',
            'definition': 'Popup triggered when user is about to leave the site',
            'why_it_matters': 'Last chance to capture value. Recovers 10-15% of abandoning visitors.',
            'typical_benchmark': {
                'conversion_rate': '10-15% of abandoners',
                'typical_offers': ['Discount', 'Free shipping', 'Email signup'],
            },
            'expected_impact': {
                'recovered_visitors': '+10-15%',
            },
            'best_tools': ['Privy', 'OptinMonster', 'Justuno', 'Wheelio'],
            'detection_method': {
                'type': 'behavioral_test',
                'check': 'Move mouse to leave page and check for popup',
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'RET-019': {
            'name': 'Customer Review Requests',
            'definition': 'Automated requests for product reviews after purchase',
            'why_it_matters': 'Reviews drive 270% higher conversion. Social proof is critical.',
            'typical_benchmark': {
                'request_timing': '7-14 days after delivery',
                'response_rate': '5-15%',
            },
            'expected_impact': {
                'review_volume': '+200-400%',
                'conversion': '+15-25% for reviewed products',
            },
            'best_tools': ['Yotpo', 'Judge.me', 'Stamped', 'Loox'],
            'detection_method': {
                'type': 'builtwith + functional_test',
                'technologies': ['yotpo', 'judge.me', 'stamped', 'loox'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
    },
}

# =============================================================================
# SECTOR 4: ORGANIC SOCIAL MEDIA (19 Features)
# Weight: 0.8x
# =============================================================================

SECTOR_04_SOCIAL = {
    'sector_id': 4,
    'sector_name': 'Organic Social Media',
    'sector_weight': 0.8,
    'why_critical': 'Brand awareness, community building, social proof',
    'typical_impact': '+15-30% traffic from social channels when optimized',
    'features': {
        
        'SOC-001': {
            'name': 'Instagram Integration',
            'definition': 'Instagram feed displayed on website, shoppable posts enabled',
            'why_it_matters': 'Visual social proof. Shows active brand community.',
            'typical_benchmark': {
                'adoption': '60% of fashion/lifestyle brands',
                'engagement_rate_good': '3-6%',
            },
            'expected_impact': {
                'engagement': '+15-25%',
                'social_proof': 'Significant',
            },
            'best_tools': ['Instagram API', 'Instafeed', 'Taggbox'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for Instagram feed/widget',
                'selectors': ['.instagram-feed', '.instafeed', '[class*="instagram"]'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'SOC-002': {
            'name': 'Social Share Buttons',
            'definition': 'Easy sharing to social platforms from product pages',
            'why_it_matters': 'Enables word-of-mouth. Free promotion by customers.',
            'typical_benchmark': {
                'adoption': '70% of e-commerce sites',
                'share_rate': '1-3% of visitors',
            },
            'expected_impact': {
                'reach': '+10-20% organic reach',
            },
            'best_tools': ['AddThis', 'ShareThis', 'Native platform'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for social share buttons',
                'selectors': ['.social-share', '.share-buttons', '[class*="share"]'],
            },
            'scoring': {'max': 4, 'weight': 'low'},
            'tier': 'T1-AUTO',
        },
        
        'SOC-003': {
            'name': 'User-Generated Content (UGC)',
            'definition': 'Customer photos/videos displayed on product pages or gallery',
            'why_it_matters': 'UGC increases conversion 4.5%. Authentic social proof.',
            'typical_benchmark': {
                'conversion_lift': '+4.5%',
                'trust_increase': '+79%',
            },
            'expected_impact': {
                'conversion': '+4-10%',
            },
            'best_tools': ['Yotpo', 'Loox', 'Pixlee', 'Bazaarvoice'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for customer photos on product pages',
                'selectors': ['.ugc-gallery', '.customer-photos', '[class*="ugc"]'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'SOC-004': {
            'name': 'Social Login',
            'definition': 'Login/register via Facebook, Google, or other social accounts',
            'why_it_matters': 'Reduces friction. 77% of users prefer social login.',
            'typical_benchmark': {
                'preference': '77% prefer social login',
                'conversion_lift': '+20% signup rate',
            },
            'expected_impact': {
                'signup_rate': '+20-40%',
            },
            'best_tools': ['Social Login apps', 'Auth0'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for social login buttons',
                'selectors': ['.social-login', '.fb-login', '.google-login'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'SOC-005': {
            'name': 'Social Media Links',
            'definition': 'Links to brand social profiles (Instagram, Facebook, TikTok, etc.)',
            'why_it_matters': 'Directs traffic to social community. Shows active presence.',
            'typical_benchmark': {
                'adoption': '95% of e-commerce sites',
                'optimal_placement': 'Header and/or footer',
            },
            'expected_impact': {
                'social_following': '+10-20%',
            },
            'best_tools': ['Theme feature'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for social media icons/links',
                'selectors': ['.social-icons', '.social-links', 'a[href*="facebook"]', 'a[href*="instagram"]'],
            },
            'scoring': {'max': 3, 'weight': 'low'},
            'tier': 'T1-AUTO',
        },
        
        # Additional social features abbreviated for space...
        'SOC-006': {'name': 'TikTok Integration', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SOC-007': {'name': 'Pinterest Rich Pins', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'SOC-008': {'name': 'Facebook Shop Integration', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SOC-009': {'name': 'Social Proof Notifications', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SOC-010': {'name': 'Influencer/Ambassador Program', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SOC-011': {'name': 'Hashtag Campaign', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'SOC-012': {'name': 'Social Content Calendar', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'SOC-013': {'name': 'Community Engagement Rate', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SOC-014': {'name': 'Social Response Time', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'SOC-015': {'name': 'Brand Mentions Monitoring', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'SOC-016': {'name': 'Social Contests/Giveaways', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'SOC-017': {'name': 'Video Content Strategy', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SOC-018': {'name': 'Social Storefront', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SOC-019': {'name': 'Audience Growth Rate', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# SECTOR 5: PAID MEDIA (22 Features)
# Weight: 1.0x
# =============================================================================

SECTOR_05_PAID_MEDIA = {
    'sector_id': 5,
    'sector_name': 'Paid Media',
    'sector_weight': 1.0,
    'why_critical': 'Scalable customer acquisition when organic alone is insufficient',
    'typical_impact': 'ROAS of 3-5x when properly optimized',
    'features': {
        
        'PAD-001': {
            'name': 'Facebook/Meta Ads Pixel',
            'definition': 'Meta pixel properly installed with all standard events',
            'why_it_matters': 'Foundation for Facebook/Instagram advertising. Cannot optimize without it.',
            'typical_benchmark': {
                'adoption': '85% of advertisers',
                'required_events': ['ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase'],
            },
            'expected_impact': {
                'roas': '+30-50% vs basic tracking',
            },
            'best_tools': ['Meta Pixel', 'Conversions API', 'Elevar'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['facebook pixel', 'meta pixel'],
                'selectors': ['script[src*="connect.facebook"]', 'script[src*="fbevents"]'],
                'text_patterns': ['fbq', 'facebook.com/tr', 'connect.facebook.net', 'fbevents.js'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'PAD-002': {
            'name': 'Google Ads Integration',
            'definition': 'Google Ads conversion tracking and remarketing properly configured',
            'why_it_matters': 'Google is largest ad platform. Essential for search and shopping ads.',
            'typical_benchmark': {
                'adoption': '80% of e-commerce advertisers',
            },
            'expected_impact': {
                'roas': '+25-40% with proper tracking',
            },
            'best_tools': ['Google Ads', 'GTM'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['google ads'],
                'selectors': ['script[src*="googleadservices"]', 'script[src*="pagead2"]'],
                'text_patterns': ['googleadservices.com', 'gtag_report_conversion', 'google_conversion'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'PAD-003': {
            'name': 'Google Shopping Feed',
            'definition': 'Product feed submitted to Google Merchant Center',
            'why_it_matters': 'Google Shopping drives 76% of retail search ad spend. Visual product ads.',
            'typical_benchmark': {
                'traffic_share': '76% of retail search spend',
            },
            'expected_impact': {
                'visibility': '+50-100% product visibility',
            },
            'best_tools': ['Google Merchant Center', 'DataFeedWatch', 'Feedonomics'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for product structured data',
                'selectors': ['script[type="application/ld+json"]'],
                'text_patterns': ['"@type":"Product"', 'schema.org/Product', 'google:availability'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'PAD-004': {
            'name': 'Retargeting Campaigns Active',
            'definition': 'Ads targeting previous site visitors who didn\'t purchase',
            'why_it_matters': 'Retargeting has 10x higher CTR. Re-engages warm audiences.',
            'typical_benchmark': {
                'ctr_increase': '10x vs cold traffic',
                'conversion_rate': '70% higher',
            },
            'expected_impact': {
                'conversion': '+50-70%',
                'roas': '+200-400%',
            },
            'best_tools': ['Meta Ads', 'Google Ads', 'Criteo'],
            'detection_method': {
                'type': 'technical',
                'check': 'Verify retargeting pixels and audiences configured',
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        'PAD-005': {
            'name': 'Dynamic Product Ads (DPA)',
            'definition': 'Ads automatically showing products users viewed',
            'why_it_matters': 'Shows exact products of interest. 34% lower CPA than standard ads.',
            'typical_benchmark': {
                'cpa_reduction': '-34%',
                'roas_improvement': '+50%',
            },
            'expected_impact': {
                'roas': '+30-50%',
            },
            'best_tools': ['Meta DPA', 'Google Smart Shopping'],
            'detection_method': {
                'type': 'technical',
                'check': 'Verify product catalog and DPA campaigns',
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        
        # Additional paid media features...
        'PAD-006': {'name': 'TikTok Pixel', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'PAD-007': {'name': 'Pinterest Tag', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'PAD-008': {'name': 'Snapchat Pixel', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'PAD-009': {'name': 'Microsoft/Bing Ads', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'PAD-010': {'name': 'Affiliate Program', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'PAD-011': {'name': 'Influencer Tracking', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'PAD-012': {'name': 'UTM Parameter Usage', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'PAD-013': {'name': 'Landing Page Optimization', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'PAD-014': {'name': 'Ad Creative Testing', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'PAD-015': {'name': 'Audience Segmentation', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'PAD-016': {'name': 'Lookalike Audiences', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'PAD-017': {'name': 'Budget Allocation Strategy', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'PAD-018': {'name': 'ROAS Tracking', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'PAD-019': {'name': 'Cross-Channel Attribution', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'PAD-020': {'name': 'Bid Strategy Optimization', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'PAD-021': {'name': 'Ad Frequency Management', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'PAD-022': {'name': 'Campaign Structure Best Practices', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# SECTOR 6: SEO - TECHNICAL & ON-PAGE (28 Features)
# Weight: 1.4x (Critical for organic traffic)
# =============================================================================

SECTOR_06_SEO = {
    'sector_id': 6,
    'sector_name': 'Technical & On-Page SEO',
    'sector_weight': 1.4,
    'why_critical': '53% of all website traffic comes from organic search',
    'typical_impact': '+30-100% organic traffic when properly optimized',
    'features': {
        
        'SEO-001': {
            'name': 'Robots.txt Present',
            'definition': 'Robots.txt file accessible at domain.com/robots.txt',
            'why_it_matters': 'Controls search engine crawling. Prevents indexing of admin pages.',
            'typical_benchmark': {
                'adoption': '99% of sites',
                'requirement': 'Essential baseline',
            },
            'expected_impact': {
                'crawl_efficiency': 'Foundation for SEO',
            },
            'best_tools': ['Native file'],
            'detection_method': {
                'type': 'file_fetch',
                'url': '/robots.txt',
                'check': 'HTTP 200 response with valid content',
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-002': {
            'name': 'XML Sitemap',
            'definition': 'XML sitemap at domain.com/sitemap.xml listing all important pages',
            'why_it_matters': 'Helps search engines discover and index all pages efficiently.',
            'typical_benchmark': {
                'adoption': '90% of sites',
                'optimal_size': '<50MB, <50,000 URLs per file',
            },
            'expected_impact': {
                'indexation': '+20-40% faster indexing',
            },
            'best_tools': ['Yoast', 'RankMath', 'Native platform'],
            'detection_method': {
                'type': 'file_fetch',
                'url': '/sitemap.xml',
                'check': 'Valid XML sitemap structure',
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-003': {
            'name': 'Title Tags Present',
            'definition': 'Unique, descriptive title tag on every page',
            'why_it_matters': 'Most important on-page SEO element. Displayed in search results.',
            'typical_benchmark': {
                'optimal_length': '50-60 characters',
                'unique_requirement': 'Must be unique per page',
            },
            'expected_impact': {
                'ctr': '+20-35% click-through rate',
            },
            'best_tools': ['Theme/platform native'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Extract <title> tag',
                'selectors': ['title', 'head title'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-004': {
            'name': 'Meta Descriptions',
            'definition': 'Compelling meta description on key pages',
            'why_it_matters': 'Shown in search results. Influences click-through rate.',
            'typical_benchmark': {
                'optimal_length': '150-160 characters',
            },
            'expected_impact': {
                'ctr': '+5-15%',
            },
            'best_tools': ['Theme/platform native', 'SEO apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Extract meta description tag',
                'selectors': ['meta[name="description"]', 'meta[property="og:description"]'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-005': {
            'name': 'H1 Tag Present',
            'definition': 'Single H1 heading on every page',
            'why_it_matters': 'Primary heading signals page topic to search engines.',
            'typical_benchmark': {
                'requirement': 'One H1 per page',
            },
            'expected_impact': {
                'ranking': 'Significant ranking factor',
            },
            'best_tools': ['Theme/platform native'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Count H1 tags',
                'selectors': ['h1'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-006': {
            'name': 'Canonical Tags',
            'definition': 'Canonical URL specified to prevent duplicate content issues',
            'why_it_matters': 'Consolidates ranking signals. Prevents duplicate content penalties.',
            'typical_benchmark': {
                'adoption': '80% of e-commerce sites',
            },
            'expected_impact': {
                'ranking_consolidation': 'Prevents split authority',
            },
            'best_tools': ['Native platform'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Extract rel="canonical" link',
                'selectors': ['link[rel="canonical"]'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-007': {
            'name': 'Schema.org Product Markup',
            'definition': 'Structured data for products (price, availability, reviews)',
            'why_it_matters': 'Enables rich snippets in search results. +30% CTR.',
            'typical_benchmark': {
                'adoption': '55% of e-commerce sites',
                'ctr_increase': '+30%',
            },
            'expected_impact': {
                'ctr': '+20-35%',
                'visibility': 'Rich snippets in SERP',
            },
            'best_tools': ['JSON-LD Generator', 'SEO apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Extract JSON-LD schema with Product type',
                'selectors': ['script[type="application/ld+json"]'],
                'text_patterns': ['"@type":"Product"', '"@type": "Product"', 'schema.org/Product'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-008': {
            'name': 'Schema.org Organization',
            'definition': 'Organization/LocalBusiness structured data',
            'why_it_matters': 'Helps Google understand brand. Enables knowledge panel.',
            'typical_benchmark': {
                'adoption': '45% of sites',
            },
            'expected_impact': {
                'branding': 'Knowledge panel eligibility',
            },
            'best_tools': ['JSON-LD Generator'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Extract JSON-LD schema with Organization type',
                'selectors': ['script[type="application/ld+json"]'],
                'text_patterns': ['"@type":"Organization"', '"@type": "Organization"', '"@type":"LocalBusiness"'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-009': {
            'name': 'Image Alt Tags',
            'definition': 'Descriptive alt text on product and content images',
            'why_it_matters': 'Accessibility + SEO. Images can rank in image search.',
            'typical_benchmark': {
                'target': '100% of meaningful images',
            },
            'expected_impact': {
                'image_traffic': '+10-20%',
                'accessibility': 'WCAG requirement',
            },
            'best_tools': ['Native platform', 'Bulk edit tools'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Check images for alt attributes',
                'selectors': ['img[alt]', 'img[alt]:not([alt=""])'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-010': {
            'name': 'Mobile-Friendly/Responsive',
            'definition': 'Site passes Google Mobile-Friendly test',
            'why_it_matters': 'Mobile-first indexing. 60%+ traffic is mobile.',
            'typical_benchmark': {
                'requirement': 'Essential for ranking',
            },
            'expected_impact': {
                'ranking': 'Significant ranking factor',
            },
            'best_tools': ['Responsive theme'],
            'detection_method': {
                'type': 'viewport_test',
                'check': 'Test mobile viewport rendering',
            },
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-011': {
            'name': 'HTTPS/SSL',
            'definition': 'Site served over HTTPS with valid SSL certificate',
            'why_it_matters': 'Ranking factor since 2014. Security requirement.',
            'typical_benchmark': {
                'adoption': '99% of e-commerce',
            },
            'expected_impact': {
                'ranking': 'Baseline requirement',
                'trust': 'Essential for checkout',
            },
            'best_tools': ['SSL certificate'],
            'detection_method': {
                'type': 'technical',
                'check': 'Verify HTTPS and certificate validity',
            },
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        
        'SEO-012': {
            'name': 'Page Speed Score',
            'definition': 'Google PageSpeed Insights score (mobile)',
            'why_it_matters': 'Core Web Vitals are ranking factors. Speed affects conversion.',
            'typical_benchmark': {
                'poor': '<50',
                'average': '50-75',
                'good': '75-90',
                'excellent': '90+',
            },
            'expected_impact': {
                'ranking': 'Direct ranking factor',
                'conversion': '-7% per second delay',
            },
            'best_tools': ['PageSpeed Insights', 'GTmetrix'],
            'detection_method': {
                'type': 'api',
                'source': 'PageSpeed Insights API',
            },
            'scoring': {'max': 9, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        
        # Additional SEO features...
        'SEO-013': {'name': 'Internal Linking Structure', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SEO-014': {'name': 'Breadcrumb Navigation', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-015': {'name': 'URL Structure Clean', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-016': {'name': '404 Error Handling', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-017': {'name': 'Redirect Chains (<3 hops)', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-018': {'name': 'Hreflang Tags (International)', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-019': {'name': 'Open Graph Tags', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-020': {'name': 'Twitter Card Tags', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'SEO-021': {'name': 'Blog/Content Section', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SEO-022': {'name': 'FAQ Schema', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-023': {'name': 'Review Aggregate Schema', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-024': {'name': 'Video Schema', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'SEO-025': {'name': 'Local Business Schema', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEO-026': {'name': 'Index Coverage (GSC)', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SEO-027': {'name': 'Core Web Vitals Pass', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SEO-028': {'name': 'Keyword Optimization', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# SECTOR 7: MERCHANDISING (32 Features)
# Weight: 1.3x
# =============================================================================

SECTOR_07_MERCHANDISING = {
    'sector_id': 7,
    'sector_name': 'Merchandising',
    'sector_weight': 1.3,
    'why_critical': 'Product presentation directly impacts conversion and AOV',
    'typical_impact': '+15-40% conversion with excellent merchandising',
    'features': {
        
        'MER-001': {
            'name': 'Product Image Quality',
            'definition': 'High-resolution product images (1000px+ width)',
            'why_it_matters': '22% of returns due to product looking different. Quality images reduce returns.',
            'typical_benchmark': {
                'minimum_resolution': '1000px width',
                'recommended': '2000px+ for zoom',
            },
            'expected_impact': {
                'conversion': '+30%',
                'returns': '-22%',
            },
            'best_tools': ['Professional photography', 'Image optimization'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Check image dimensions',
                'selectors': ['img.product-image', '.product-gallery img', '[class*="product"] img', 'img[src*="product"]'],
            },
            'scoring': {'max': 9, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        
        'MER-002': {
            'name': 'Multiple Product Images',
            'definition': '4+ images per product showing different angles/details',
            'why_it_matters': 'More images = higher conversion. Shows product completely.',
            'typical_benchmark': {
                'optimal': '4-8 images per product',
                'conversion_lift': '+58% with 4+ images',
            },
            'expected_impact': {
                'conversion': '+40-58%',
            },
            'best_tools': ['Platform native'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Count product images',
                'selectors': ['.product-gallery', '.product-images', '[class*="gallery"]', '.thumbnail-list', '[class*="product-image"]'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'MER-003': {
            'name': 'Image Zoom Functionality',
            'definition': 'Ability to zoom/magnify product images',
            'why_it_matters': 'Users want to see detail. Zoom increases confidence.',
            'typical_benchmark': {
                'adoption': '75% of retailers',
            },
            'expected_impact': {
                'conversion': '+10-15%',
            },
            'best_tools': ['Theme feature', 'Zoom apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for zoom functionality',
                'selectors': ['.product-image-zoom', '[data-zoom]', '.zoom-enabled'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        
        'MER-004': {
            'name': 'Product Video',
            'definition': 'Video content on product pages showing product in use',
            'why_it_matters': 'Video increases conversion 80%. Shows product in context.',
            'typical_benchmark': {
                'conversion_lift': '+80%',
                'adoption': '35% of top retailers',
            },
            'expected_impact': {
                'conversion': '+50-80%',
            },
            'best_tools': ['YouTube embed', 'Vimeo', 'Native video'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for video embeds on product pages',
                'selectors': ['video', 'iframe[src*="youtube"]', 'iframe[src*="vimeo"]'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'MER-005': {
            'name': 'Size Guide',
            'definition': 'Detailed size chart/guide for apparel/footwear products',
            'why_it_matters': 'Size issues are #1 return reason for apparel (52%). Size guides reduce returns.',
            'typical_benchmark': {
                'return_reduction': '-30%',
                'conversion_lift': '+15%',
            },
            'expected_impact': {
                'returns': '-20-30%',
                'conversion': '+10-15%',
            },
            'best_tools': ['Kiwi Size Chart', 'Size Matters', 'Native content'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for size guide link/modal',
                'patterns': ['size guide', 'size chart', 'fit guide', 'sizing'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        # Additional merchandising features...
        'MER-006': {'name': 'Product Recommendations', 'definition': 'AI-powered product recommendations', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'MER-007': {'name': 'Recently Viewed Products', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-008': {'name': 'Frequently Bought Together', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'MER-009': {'name': 'Product Bundles', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-010': {'name': 'Quick View Modal', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-011': {'name': 'Wishlist Functionality', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-012': {'name': 'Compare Products', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'MER-013': {'name': 'Color/Variant Swatches', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-014': {'name': 'Stock Level Indicators', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-015': {'name': 'Low Stock Urgency', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-016': {'name': 'Price Display Clear', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'MER-017': {'name': 'Sale/Original Price', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-018': {'name': 'Product Description Quality', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'MER-019': {'name': 'Product Specifications', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'MER-020': {'name': 'Product Q&A Section', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-021': {'name': 'Collection/Category Pages', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'MER-022': {'name': 'Filtering/Faceted Navigation', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'MER-023': {'name': 'Sorting Options', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-024': {'name': 'Products Per Page Options', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'MER-025': {'name': 'Grid/List View Toggle', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'MER-026': {'name': 'New Product Badges', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'MER-027': {'name': 'Bestseller Badges', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-028': {'name': 'Sale/Discount Badges', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'MER-029': {'name': '360° Product View', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'MER-030': {'name': 'AR/Virtual Try-On', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'MER-031': {'name': 'Product Configurator', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'MER-032': {'name': 'Gift Cards Available', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
    },
}


# =============================================================================
# SECTOR 8: CUSTOMER EXPERIENCE (23 Features)
# Weight: 1.2x
# =============================================================================

SECTOR_08_CX = {
    'sector_id': 8,
    'sector_name': 'Customer Experience',
    'sector_weight': 1.2,
    'why_critical': '86% of buyers willing to pay more for great customer experience',
    'typical_impact': '+10-30% customer satisfaction and repeat purchases',
    'features': {
        
        'CX-001': {
            'name': 'Live Chat Support',
            'definition': 'Real-time chat widget for customer support',
            'why_it_matters': '73% satisfaction rate. Instant help when customers need it.',
            'typical_benchmark': {
                'satisfaction_rate': '73%',
                'response_expectation': '<1 minute',
                'conversion_lift': '+20% for assisted sessions',
            },
            'expected_impact': {
                'satisfaction': '+15-25%',
                'conversion': '+10-20%',
            },
            'best_tools': ['Gorgias', 'Zendesk', 'Intercom', 'Tidio', 'LiveChat'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['gorgias', 'zendesk', 'intercom', 'tidio', 'livechat', 'drift'],
                'selectors': ['.chat-widget', '#chat-button', '[class*="chat"]'],
            },
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        
        'CX-002': {
            'name': 'Contact Information Visible',
            'definition': 'Email, phone, address easily findable',
            'why_it_matters': 'Builds trust. Customers want to know they can reach you.',
            'typical_benchmark': {
                'adoption': '95% of legitimate businesses',
            },
            'expected_impact': {
                'trust': '+25%',
            },
            'best_tools': ['Theme/content'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for contact information',
                'patterns': ['email', 'phone', 'contact us', 'address'],
            },
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        'CX-003': {
            'name': 'FAQ Section',
            'definition': 'Comprehensive frequently asked questions page',
            'why_it_matters': 'Self-service reduces support load. Answers common questions.',
            'typical_benchmark': {
                'support_reduction': '-30%',
            },
            'expected_impact': {
                'support_tickets': '-20-30%',
            },
            'best_tools': ['Native content', 'HelpCenter apps'],
            'detection_method': {
                'type': 'scraper',
                'check': 'Look for FAQ page/section',
                'patterns': ['faq', 'frequently asked', 'help center', 'questions'],
            },
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        
        # Additional CX features...
        'CX-004': {'name': 'Help/Support Center', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CX-005': {'name': 'Return Policy Clear', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'CX-006': {'name': 'Shipping Policy Clear', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CX-007': {'name': 'Privacy Policy Present', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CX-008': {'name': 'Terms of Service Present', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CX-009': {'name': 'Order Tracking Available', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'CX-010': {'name': 'Shipping Notifications', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CX-011': {'name': 'Delivery Notifications', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CX-012': {'name': 'Easy Returns Process', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'CX-013': {'name': 'Return Labels Provided', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'CX-014': {'name': 'Refund Timeframe Clear', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CX-015': {'name': 'Exchange Option', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CX-016': {'name': 'Customer Service Hours Clear', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'CX-017': {'name': 'Multiple Contact Channels', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CX-018': {'name': 'Social Media Support', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'CX-019': {'name': 'Chatbot/AI Assistant', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CX-020': {'name': 'Self-Service Returns Portal', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CX-021': {'name': 'Order Modification Options', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'CX-022': {'name': 'Cancellation Policy', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CX-023': {'name': 'Post-Purchase Survey', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# SECTOR 9: SERVER & CDN (15 Features)
# Weight: 1.5x (Critical for performance)
# =============================================================================

SECTOR_09_SERVER = {
    'sector_id': 9,
    'sector_name': 'Server & CDN',
    'sector_weight': 1.5,
    'why_critical': 'Infrastructure determines speed, security, and reliability',
    'typical_impact': '+40-60% page speed improvement with proper infrastructure',
    'features': {
        'SRV-001': {'name': 'CDN Enabled', 'definition': 'Content Delivery Network for global performance', 'typical_benchmark': {'adoption': '85% of top retailers', 'speed_improvement': '+40-60%'}, 'expected_impact': {'load_time': '-40-60%', 'global_performance': 'Consistent worldwide'}, 'best_tools': ['Cloudflare', 'Fastly', 'AWS CloudFront', 'Akamai'], 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SRV-002': {'name': 'HTTPS/SSL Certificate', 'definition': 'Valid SSL certificate with HTTPS', 'typical_benchmark': {'requirement': 'Essential', 'adoption': '99%+'}, 'scoring': {'max': 10, 'weight': 'critical'}, 'tier': 'T1-AUTO'},
        'SRV-003': {'name': 'HTTP/2 or HTTP/3', 'definition': 'Modern HTTP protocol for faster loading', 'typical_benchmark': {'adoption': '75%', 'improvement': '+15-30%'}, 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SRV-004': {'name': 'Gzip/Brotli Compression', 'definition': 'Server-side compression for smaller file sizes', 'typical_benchmark': {'size_reduction': '70-90%'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SRV-005': {'name': 'Cache Headers Configured', 'definition': 'Browser caching for static assets', 'typical_benchmark': {'improvement': '+20-30% repeat visits'}, 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SRV-006': {'name': 'WAF (Web Application Firewall)', 'definition': 'Protection against web attacks', 'typical_benchmark': {'attack_prevention': '99%+'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SRV-007': {'name': 'DDoS Protection', 'definition': 'Protection against distributed denial of service', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SRV-008': {'name': 'Bot Protection', 'definition': 'Protection against malicious bots', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SRV-009': {'name': 'Server Location Optimized', 'definition': 'Server in region closest to target audience', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SRV-010': {'name': 'Uptime SLA 99.9%+', 'definition': 'High availability infrastructure', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'SRV-011': {'name': 'Auto-Scaling Available', 'definition': 'Ability to handle traffic spikes', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SRV-012': {'name': 'Backup System', 'definition': 'Regular automated backups', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SRV-013': {'name': 'TTFB Under 200ms', 'definition': 'Time to first byte optimization', 'typical_benchmark': {'good': '<200ms', 'poor': '>600ms'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SRV-014': {'name': 'IPv6 Support', 'definition': 'Support for IPv6 addressing', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'SRV-015': {'name': 'DNS Optimization', 'definition': 'Fast DNS resolution', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
    },
}


# =============================================================================
# SECTOR 10: DELIVERY & RETURNS (28 Features)
# Weight: 1.1x
# =============================================================================

SECTOR_10_DELIVERY = {
    'sector_id': 10,
    'sector_name': 'Delivery & Returns',
    'sector_weight': 1.1,
    'why_critical': 'Shipping is #1 reason for cart abandonment after price',
    'typical_impact': '-15-25% abandonment with clear delivery information',
    'features': {
        'DEL-001': {'name': 'Free Shipping Option', 'definition': 'Free shipping available (even if conditional)', 'typical_benchmark': {'expectation': '66% expect free shipping', 'conversion_lift': '+20%'}, 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'DEL-002': {'name': 'Free Shipping Threshold Visible', 'definition': 'Clear display of free shipping minimum', 'typical_benchmark': {'aov_increase': '+30% when trying to reach threshold'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'DEL-003': {'name': 'Multiple Shipping Options', 'definition': 'Standard, express, overnight options', 'typical_benchmark': {'optimal': '3-5 options'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-004': {'name': 'Delivery Date Estimates', 'definition': 'Specific delivery dates shown', 'typical_benchmark': {'conversion_lift': '+14%'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'DEL-005': {'name': 'Same-Day/Next-Day Option', 'definition': 'Fast shipping for urgent orders', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-006': {'name': 'Click & Collect', 'definition': 'Buy online pickup in store', 'typical_benchmark': {'additional_purchase': '40% buy more during pickup'}, 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'DEL-007': {'name': 'Shipping Calculator', 'definition': 'Calculate shipping before checkout', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'DEL-008': {'name': 'Order Tracking', 'definition': 'Real-time order tracking capability', 'typical_benchmark': {'expectation': '96% expect tracking'}, 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'DEL-009': {'name': 'Branded Tracking Page', 'definition': 'Custom tracking page vs carrier default', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'DEL-010': {'name': 'Shipping Notifications', 'definition': 'Email/SMS updates on shipping status', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-011': {'name': 'Return Policy Visible', 'definition': 'Clear return policy on product pages', 'typical_benchmark': {'check_rate': '67% review before purchase'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'DEL-012': {'name': 'Free Returns', 'definition': 'Free return shipping offered', 'typical_benchmark': {'conversion_lift': '+15-20%'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-013': {'name': 'Return Window (30+ days)', 'definition': 'Extended return period', 'typical_benchmark': {'standard': '30 days', 'excellent': '60-90 days'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-014': {'name': 'Self-Service Returns', 'definition': 'Online return request portal', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'DEL-015': {'name': 'Prepaid Return Labels', 'definition': 'Return labels provided/printable', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'DEL-016': {'name': 'Exchange Option', 'definition': 'Easy exchange for different size/color', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-017': {'name': 'Refund Timeframe Clear', 'definition': 'Stated timeline for refund processing', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-018': {'name': 'International Shipping', 'definition': 'Ship to multiple countries', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-019': {'name': 'Duties & Taxes Calculator', 'definition': 'Calculate duties for international', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'DEL-020': {'name': 'Multiple Carriers', 'definition': 'Options from different carriers', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'DEL-021': {'name': 'Packaging Quality', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'DEL-022': {'name': 'Unboxing Experience', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'DEL-023': {'name': 'Delivery Instructions Field', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'DEL-024': {'name': 'Signature Required Option', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'DEL-025': {'name': 'Carbon Neutral Shipping', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'DEL-026': {'name': 'Sustainable Packaging', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'DEL-027': {'name': 'Shipping Insurance Option', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'DEL-028': {'name': 'Address Validation', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
    },
}


# =============================================================================
# SECTOR 11: WEBSITE PERFORMANCE (14 Features)
# Weight: 1.5x (Critical for SEO and UX)
# =============================================================================

SECTOR_11_PERFORMANCE = {
    'sector_id': 11,
    'sector_name': 'Website Performance',
    'sector_weight': 1.5,
    'why_critical': 'Every second of delay costs 7% conversion. Core Web Vitals affect rankings.',
    'typical_impact': '+7% conversion per second improvement',
    'features': {
        'PRF-001': {'name': 'Page Load Time <3s', 'definition': 'Full page load under 3 seconds', 'typical_benchmark': {'good': '<3s', 'average': '3-5s', 'poor': '>5s', 'impact': '-7% conversion per second'}, 'expected_impact': {'conversion': '+20-30%'}, 'scoring': {'max': 10, 'weight': 'critical'}, 'tier': 'T1-AUTO'},
        'PRF-002': {'name': 'LCP (Largest Contentful Paint) <2.5s', 'definition': 'Core Web Vital - main content loads fast', 'typical_benchmark': {'good': '<2.5s', 'poor': '>4s'}, 'expected_impact': {'seo': 'Ranking factor'}, 'scoring': {'max': 9, 'weight': 'critical'}, 'tier': 'T1-AUTO'},
        'PRF-003': {'name': 'FID/INP <100ms', 'definition': 'Core Web Vital - interaction responsiveness', 'typical_benchmark': {'good': '<100ms', 'poor': '>300ms'}, 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'PRF-004': {'name': 'CLS <0.1', 'definition': 'Core Web Vital - visual stability', 'typical_benchmark': {'good': '<0.1', 'poor': '>0.25'}, 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'PRF-005': {'name': 'Image Optimization', 'definition': 'WebP/AVIF format, proper sizing', 'typical_benchmark': {'size_reduction': '25-50%'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'PRF-006': {'name': 'Lazy Loading Images', 'definition': 'Images load as user scrolls', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'PRF-007': {'name': 'Minified CSS/JS', 'definition': 'Compressed code files', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'PRF-008': {'name': 'Critical CSS Inlined', 'definition': 'Above-fold CSS delivered inline', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'PRF-009': {'name': 'Async/Defer Scripts', 'definition': 'Non-blocking JavaScript loading', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'PRF-010': {'name': 'Preload Key Resources', 'definition': 'Critical resources preloaded', 'scoring': {'max': 4, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'PRF-011': {'name': 'Font Display Swap', 'definition': 'Text visible while fonts load', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'PRF-012': {'name': 'Limited Third-Party Scripts', 'definition': 'Minimize external script impact', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'PRF-013': {'name': 'Mobile Performance Parity', 'definition': 'Mobile as fast as desktop', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'PRF-014': {'name': 'PageSpeed Score 75+', 'definition': 'Google PageSpeed mobile score', 'typical_benchmark': {'good': '75+', 'excellent': '90+'}, 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
    },
}


# =============================================================================
# SECTORS 12-20: ADDITIONAL CORE SECTORS (Abbreviated)
# =============================================================================

SECTOR_12_SEARCH = {
    'sector_id': 12,
    'sector_name': 'Website Search',
    'sector_weight': 1.0,
    'why_critical': 'Searchers convert 1.8x higher. 30% of visitors use search.',
    'typical_impact': '+40-60% revenue from site search optimization',
    'features': {
        'SRC-001': {'name': 'Search Box Prominent', 'definition': 'Search easily visible on all pages', 'typical_benchmark': {'usage': '30% of visitors'}, 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SRC-002': {'name': 'Autocomplete/Suggestions', 'definition': 'Type-ahead suggestions as user types', 'typical_benchmark': {'conversion_lift': '+24%'}, 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SRC-003': {'name': 'Search Speed <300ms', 'definition': 'Results appear instantly', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SRC-004': {'name': 'Typo Tolerance', 'definition': 'Handles misspellings gracefully', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SRC-005': {'name': 'Synonym Handling', 'definition': 'Understands related terms', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SRC-006': {'name': 'Visual Search Results', 'definition': 'Product images in search dropdown', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SRC-007': {'name': 'Search Filters', 'definition': 'Refine results by attributes', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SRC-008': {'name': 'No-Results Page Optimized', 'definition': 'Helpful alternatives on zero results', 'typical_benchmark': {'zero_results_rate_good': '<5%'}, 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SRC-009': {'name': 'Search Analytics', 'definition': 'Track and analyze search behavior', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SRC-010': {'name': 'Personalized Results', 'definition': 'Results based on user behavior', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SRC-011': {'name': 'AI/Semantic Search', 'definition': 'Natural language understanding', 'typical_benchmark': {'conversion_lift': '+35%'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SRC-012': {'name': 'Mobile Search Optimized', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'SRC-013': {'name': 'Voice Search', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'SRC-014': {'name': 'Visual/Image Search', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SRC-015': {'name': 'Search Merchandising', 'definition': 'Promote products in search', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SRC-016': {'name': 'Search Redirects', 'definition': 'Redirect specific terms to pages', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
    },
    'best_tools': ['Algolia', 'Searchspring', 'Klevu', 'Constructor', 'Boost Commerce'],
}

SECTOR_13_CRM = {
    'sector_id': 13,
    'sector_name': 'CRM & Email Marketing',
    'sector_weight': 1.1,
    'why_critical': 'Email drives 20-30% of e-commerce revenue',
    'features': {
        'CRM-001': {'name': 'Email Platform Integration', 'definition': 'Klaviyo/Omnisend/similar connected', 'typical_benchmark': {'revenue_attribution': '20-30% of total'}, 'scoring': {'max': 9, 'weight': 'critical'}, 'tier': 'T1-AUTO'},
        'CRM-002': {'name': 'Customer Profiles', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'CRM-003': {'name': 'Purchase History Tracking', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'CRM-004': {'name': 'Customer Segmentation', 'typical_benchmark': {'revenue_lift': '+760% from segmented campaigns'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'CRM-005': {'name': 'RFM Analysis', 'definition': 'Recency/Frequency/Monetary segmentation', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'CRM-006': {'name': 'Customer LTV Tracking', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'CRM-007': {'name': 'Churn Prediction', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'CRM-008': {'name': 'Omnichannel Profiles', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        # Additional CRM features...
    },
    'best_tools': ['Klaviyo', 'Omnisend', 'Drip', 'ActiveCampaign', 'HubSpot'],
}

SECTOR_14_SOCIAL_PROOF = {
    'sector_id': 14,
    'sector_name': 'Social Proof & Reviews',
    'sector_weight': 1.2,
    'why_critical': '93% of consumers read reviews. Reviews increase conversion 270%.',
    'features': {
        'REV-001': {'name': 'Product Reviews Displayed', 'definition': 'Customer reviews on product pages', 'typical_benchmark': {'conversion_lift': '+270% with 5+ reviews'}, 'scoring': {'max': 9, 'weight': 'critical'}, 'tier': 'T1-AUTO'},
        'REV-002': {'name': 'Star Ratings Visible', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'REV-003': {'name': 'Review Photos/Video', 'typical_benchmark': {'conversion_lift': '+91% vs text only'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'REV-004': {'name': 'Verified Purchase Badge', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'REV-005': {'name': 'Review Moderation', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'REV-006': {'name': 'Review Incentives', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'REV-007': {'name': 'Review Response Rate', 'typical_benchmark': {'expectation': '53% expect response within 7 days'}, 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'REV-008': {'name': 'Q&A Section', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'REV-009': {'name': 'Testimonials Page', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'REV-010': {'name': 'Trust Badges', 'definition': 'Security/guarantee badges', 'typical_benchmark': {'conversion_lift': '+32%'}, 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'REV-011': {'name': 'Press/Media Mentions', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'REV-012': {'name': 'Certifications/Awards', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'REV-013': {'name': 'User-Generated Content', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'REV-014': {'name': 'Influencer Endorsements', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'REV-015': {'name': 'Real-Time Sales Notifications', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'REV-016': {'name': 'Customer Count/Stats', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'REV-017': {'name': 'Case Studies', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'REV-018': {'name': 'Review Schema Markup', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
    },
    'best_tools': ['Yotpo', 'Judge.me', 'Stamped', 'Loox', 'Okendo', 'Reviews.io'],
}

SECTOR_15_INVENTORY = {
    'sector_id': 15,
    'sector_name': 'Inventory Management',
    'sector_weight': 0.9,
    'features': {
        'INV-001': {'name': 'Stock Status Display', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'INV-002': {'name': 'Low Stock Indicators', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'INV-003': {'name': 'Back-in-Stock Notifications', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'INV-004': {'name': 'Pre-Order Capability', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'INV-005': {'name': 'Backorder Handling', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
    },
}

SECTOR_16_UX_DESIGN = {
    'sector_id': 16,
    'sector_name': 'UX & Design',
    'sector_weight': 1.3,
    'why_critical': '88% of users won\'t return after bad UX experience',
    'features': {
        'UX-001': {'name': 'Mobile Responsive Design', 'scoring': {'max': 10, 'weight': 'critical'}, 'tier': 'T1-AUTO'},
        'UX-002': {'name': 'Navigation Intuitive', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'UX-003': {'name': 'Visual Hierarchy Clear', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'UX-004': {'name': 'CTA Buttons Visible', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'UX-005': {'name': 'Consistent Branding', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'UX-006': {'name': 'White Space Usage', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'UX-007': {'name': 'Typography Readability', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'UX-008': {'name': 'Color Contrast Adequate', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'UX-009': {'name': 'Loading Indicators', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'UX-010': {'name': 'Error States Clear', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'UX-011': {'name': 'Success Confirmations', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'UX-012': {'name': 'Sticky Header/Cart', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'UX-013': {'name': 'Mega Menu (if complex catalog)', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'UX-014': {'name': 'Footer Navigation', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'UX-015': {'name': 'Breadcrumbs', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'UX-016': {'name': 'Back to Top Button', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'UX-017': {'name': 'Skeleton Loading', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'UX-018': {'name': 'Infinite Scroll / Pagination', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'UX-019': {'name': 'Recently Viewed', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'UX-020': {'name': 'Announcement Bar', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'UX-021': {'name': 'Cookie Consent UX', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
    },
}

SECTOR_17_SUPPORT = {
    'sector_id': 17,
    'sector_name': 'Customer Support',
    'sector_weight': 1.0,
    'features': {
        'SUP-001': {'name': 'Live Chat Available', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SUP-002': {'name': 'Support Email Visible', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SUP-003': {'name': 'Phone Support Available', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SUP-004': {'name': 'Help Center/Knowledge Base', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SUP-005': {'name': 'Contact Form', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'SUP-006': {'name': 'Support Hours Clear', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'SUP-007': {'name': 'Response Time Promise', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'SUP-008': {'name': 'AI Chatbot', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SUP-009': {'name': 'Social Media Support', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
    },
    'best_tools': ['Gorgias', 'Zendesk', 'Freshdesk', 'Intercom', 'Help Scout'],
}

SECTOR_18_OFFERS = {
    'sector_id': 18,
    'sector_name': 'Offers & Incentives',
    'sector_weight': 1.0,
    'features': {
        'OFR-001': {'name': 'First Purchase Discount', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'OFR-002': {'name': 'Loyalty Rewards', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'OFR-003': {'name': 'Referral Incentives', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'OFR-004': {'name': 'Seasonal Promotions', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'OFR-005': {'name': 'Bundle Deals', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'OFR-006': {'name': 'Volume Discounts', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'OFR-007': {'name': 'Flash Sales', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'OFR-008': {'name': 'Exclusive Member Offers', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
    },
}

SECTOR_19_BI_REPORTING = {
    'sector_id': 19,
    'sector_name': 'BI & Reporting',
    'sector_weight': 1.2,
    'why_critical': 'Data-driven decisions require proper reporting infrastructure',
    'features': {
        'BI-001': {'name': 'Daily Sales Dashboard', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'BI-002': {'name': 'Revenue Tracking', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'BI-003': {'name': 'AOV Tracking', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'BI-004': {'name': 'Conversion Rate Tracking', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'BI-005': {'name': 'Traffic Source Analysis', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'BI-006': {'name': 'Product Performance', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'BI-007': {'name': 'Customer LTV Reporting', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'BI-008': {'name': 'Cohort Analysis', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'BI-009': {'name': 'Margin Reporting', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'BI-010': {'name': 'Inventory Reporting', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'BI-011': {'name': 'Google Looker Studio', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'BI-012': {'name': 'Custom Reporting', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'BI-013': {'name': 'Automated Reports', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
    },
    'best_tools': ['Google Looker Studio', 'Triple Whale', 'Lifetimely', 'Daasity', 'Glew'],
}

SECTOR_20_LEGAL = {
    'sector_id': 20,
    'sector_name': 'Legal & Compliance',
    'sector_weight': 1.4,
    'why_critical': 'Legal compliance protects business from fines and lawsuits',
    'features': {
        'LEG-001': {'name': 'Privacy Policy', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'LEG-002': {'name': 'Terms of Service', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'LEG-003': {'name': 'Cookie Consent Banner', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'LEG-004': {'name': 'GDPR Compliance', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'LEG-005': {'name': 'CCPA Compliance', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'LEG-006': {'name': 'ADA/Accessibility Statement', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'LEG-007': {'name': 'Return/Refund Policy', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'LEG-008': {'name': 'Shipping Policy', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'LEG-009': {'name': 'PCI Compliance', 'scoring': {'max': 9, 'weight': 'critical'}, 'tier': 'T2-FLAG'},
        'LEG-010': {'name': 'SSL Certificate Valid', 'scoring': {'max': 10, 'weight': 'critical'}, 'tier': 'T1-AUTO'},
        'LEG-011': {'name': 'POPIA Compliance (SA)', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T2-FLAG'},
    },
}


# =============================================================================
# NEW SECTOR 21: CORE WEB VITALS (12 Features)
# Weight: 1.5x (Critical ranking factor)
# =============================================================================

SECTOR_21_CWV = {
    'sector_id': 21,
    'sector_name': 'Core Web Vitals',
    'sector_weight': 1.5,
    'why_critical': 'Google ranking factors. Direct impact on SEO and user experience.',
    'typical_impact': '+15-25% organic traffic when passing CWV',
    'features': {
        'CWV-001': {
            'name': 'LCP (Largest Contentful Paint)',
            'definition': 'Time for largest content element to render',
            'why_it_matters': 'Measures perceived load speed. Users expect content fast.',
            'typical_benchmark': {
                'good': '<2.5s',
                'needs_improvement': '2.5-4s',
                'poor': '>4s',
            },
            'expected_impact': {'seo': 'Direct ranking factor', 'ux': '-32% bounce per second'},
            'detection_method': {'type': 'api', 'source': 'PageSpeed Insights API'},
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        'CWV-002': {
            'name': 'INP (Interaction to Next Paint)',
            'definition': 'Responsiveness to user interactions (replaced FID March 2024)',
            'why_it_matters': 'Measures how snappy the site feels when clicking/tapping.',
            'typical_benchmark': {'good': '<200ms', 'needs_improvement': '200-500ms', 'poor': '>500ms'},
            'scoring': {'max': 9, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        'CWV-003': {
            'name': 'CLS (Cumulative Layout Shift)',
            'definition': 'Visual stability - how much page content shifts during load',
            'why_it_matters': 'Prevents accidental clicks. Frustrating when buttons move.',
            'typical_benchmark': {'good': '<0.1', 'needs_improvement': '0.1-0.25', 'poor': '>0.25'},
            'scoring': {'max': 9, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        'CWV-004': {
            'name': 'TTFB (Time to First Byte)',
            'definition': 'Server response time',
            'typical_benchmark': {'good': '<200ms', 'acceptable': '200-500ms', 'poor': '>600ms'},
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'CWV-005': {
            'name': 'FCP (First Contentful Paint)',
            'definition': 'Time to first content render',
            'typical_benchmark': {'good': '<1.8s', 'poor': '>3s'},
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'CWV-006': {
            'name': 'TBT (Total Blocking Time)',
            'definition': 'Total time main thread is blocked',
            'typical_benchmark': {'good': '<200ms', 'poor': '>600ms'},
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'CWV-007': {'name': 'Speed Index', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CWV-008': {'name': 'Mobile CWV Pass Rate', 'scoring': {'max': 9, 'weight': 'critical'}, 'tier': 'T1-AUTO'},
        'CWV-009': {'name': 'Desktop CWV Pass Rate', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'CWV-010': {'name': 'Real User Metrics (CrUX)', 'definition': 'Chrome User Experience Report data', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'CWV-011': {'name': 'Performance Monitoring Active', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CWV-012': {'name': 'Performance Budget Defined', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# NEW SECTOR 22: ADVANCED E-COMMERCE (18 Features)
# Weight: 1.2x
# =============================================================================

SECTOR_22_ADVANCED_ECOM = {
    'sector_id': 22,
    'sector_name': 'Advanced E-commerce',
    'sector_weight': 1.2,
    'why_critical': 'Modern e-commerce features that drive AOV and CLV',
    'typical_impact': '+20-50% AOV with BNPL, subscriptions, and bundles',
    'features': {
        'ADV-001': {
            'name': 'BNPL Integration (Klarna/Afterpay/etc)',
            'definition': 'Buy Now Pay Later payment options',
            'why_it_matters': 'BNPL increases AOV 30-50%, conversion 20-30%. 45% of Gen Z/Millennials use.',
            'typical_benchmark': {
                'aov_increase': '+30-50%',
                'conversion_lift': '+20-30%',
                'cart_abandonment_reduction': '-28%',
            },
            'best_tools': {
                'global': ['Klarna', 'Afterpay', 'Affirm', 'Sezzle'],
                'south_africa': ['Payflex', 'PayJustNow', 'HappyPay', 'Float', 'Mobicred', 'MoreTyme'],
                'uk': ['Klarna', 'Clearpay', 'Laybuy'],
                'australia': ['Afterpay', 'Zip', 'Humm'],
            },
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['klarna', 'afterpay', 'affirm', 'sezzle', 'payflex', 'payjustnow'],
                'patterns': ['pay in 4', 'buy now pay later', 'interest-free', 'split payment'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'ADV-002': {
            'name': 'Subscription Commerce',
            'definition': 'Recurring order/subscription options',
            'why_it_matters': 'Subscribers have 3-5x higher CLV. Predictable recurring revenue.',
            'typical_benchmark': {
                'clv_increase': '+200-400%',
                'retention': '+40-60%',
                'typical_discount': '5-15% for subscribe & save',
            },
            'best_tools': ['Recharge', 'Bold Subscriptions', 'Skio', 'Ordergroove', 'Smartrr'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['recharge', 'bold subscriptions', 'skio', 'ordergroove'],
                'selectors': ['.subscription-option', '[data-subscription]', '.subscribe-save'],
            },
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'ADV-003': {
            'name': 'Product Bundles',
            'definition': 'Ability to sell grouped products at discount',
            'why_it_matters': 'Bundles increase AOV 15-30%. Moves inventory, creates value perception.',
            'typical_benchmark': {'aov_increase': '+15-30%', 'adoption': '40% of top retailers'},
            'best_tools': ['Bold Bundles', 'Bundler', 'Wide Bundles'],
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'ADV-004': {
            'name': 'Mix & Match Builder',
            'definition': 'Customer builds custom bundle from options',
            'typical_benchmark': {'aov_increase': '+25-40%'},
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        'ADV-005': {
            'name': 'Tiered Pricing',
            'definition': 'Volume discounts (buy more, save more)',
            'typical_benchmark': {'aov_increase': '+20%'},
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        'ADV-006': {
            'name': 'Wholesale/B2B Portal',
            'definition': 'Separate pricing/portal for business customers',
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        'ADV-007': {
            'name': 'Pre-Orders',
            'definition': 'Accept orders before product available',
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        'ADV-008': {
            'name': 'Waitlist Functionality',
            'definition': 'Capture interest for upcoming/sold-out products',
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        'ADV-009': {
            'name': 'Product Customization/Personalization',
            'definition': 'Customer can customize products (engraving, monogram, etc)',
            'typical_benchmark': {'aov_premium': '+20-50%'},
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T2-FLAG',
        },
        'ADV-010': {
            'name': 'Gift Cards',
            'definition': 'Digital and/or physical gift cards',
            'typical_benchmark': {'incremental_spend': '+40% of gift card value'},
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        'ADV-011': {'name': 'Gift Registry', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'ADV-012': {'name': 'Wishlist Sharing', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'ADV-013': {'name': 'Product Finder/Quiz', 'typical_benchmark': {'conversion_lift': '+30%'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'ADV-014': {'name': 'Instant Checkout (1-Click)', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'ADV-015': {'name': 'Express Payments (Shop Pay/Apple Pay)', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'ADV-016': {'name': 'Buy Online Pick Up In Store (BOPIS)', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'ADV-017': {'name': 'Store Locator', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'ADV-018': {'name': 'Marketplace/Multi-Vendor', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
    },
}


# =============================================================================
# NEW SECTOR 23: AI & MACHINE LEARNING (18 Features)
# Weight: 1.1x
# =============================================================================

SECTOR_23_AI_ML = {
    'sector_id': 23,
    'sector_name': 'AI & Machine Learning',
    'sector_weight': 1.1,
    'why_critical': 'AI-driven personalization can increase revenue 10-30%',
    'typical_impact': '+10-30% revenue, +10-15% AOV from AI recommendations',
    'features': {
        'AI-001': {
            'name': 'AI Product Recommendations',
            'definition': 'ML-powered personalized product suggestions',
            'why_it_matters': 'AI recommendations drive 10-30% of revenue for top retailers.',
            'typical_benchmark': {
                'revenue_attribution': '10-30% of total',
                'aov_increase': '+10-15%',
                'conversion_lift': '+5.5-20%',
            },
            'best_tools': ['Nosto', 'Dynamic Yield', 'Rebuy', 'LimeSpot', 'Clerk.io'],
            'detection_method': {
                'type': 'builtwith + scraper',
                'technologies': ['nosto', 'dynamic yield', 'rebuy', 'limespot', 'clerk.io', 'barilliance'],
                'selectors': ['[data-nosto]', '.nosto-container', '[class*="recommendations"]', '.product-recommendations', '[data-rebuy]'],
                'text_patterns': ['recommended for you', 'you may also like', 'customers also bought', 'similar products'],
            },
            'scoring': {'max': 9, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        'AI-002': {
            'name': 'AI-Powered Search',
            'definition': 'Natural language understanding, semantic search',
            'why_it_matters': 'AI search improves zero-result rates and conversion.',
            'typical_benchmark': {'conversion_lift': '+35%', 'zero_results_reduction': '-50%'},
            'best_tools': ['Algolia', 'Constructor', 'Klevu', 'Searchspring'],
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'AI-003': {
            'name': 'Personalized Content',
            'definition': 'Dynamic content based on user behavior/segment',
            'typical_benchmark': {'conversion_lift': '+20%'},
            'best_tools': ['Dynamic Yield', 'Nosto', 'Optimizely'],
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        'AI-004': {
            'name': 'AI Chatbot',
            'definition': 'Conversational AI for customer support',
            'typical_benchmark': {'support_deflection': '30-50%'},
            'best_tools': ['Gorgias', 'Zendesk', 'Tidio', 'Ada'],
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        'AI-005': {
            'name': 'Predictive Analytics',
            'definition': 'AI-powered forecasting for inventory, demand',
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        'AI-006': {
            'name': 'Dynamic Pricing',
            'definition': 'AI-adjusted pricing based on demand/competition',
            'scoring': {'max': 5, 'weight': 'medium'},
            'tier': 'T3-HUMAN',
        },
        'AI-007': {'name': 'Visual Search', 'definition': 'Search by image upload', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'AI-008': {'name': 'Size Recommendation AI', 'definition': 'AI-powered fit recommendations', 'typical_benchmark': {'return_reduction': '-30%'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'AI-009': {'name': 'Fraud Detection AI', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'AI-010': {'name': 'Email Send Time Optimization', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'AI-011': {'name': 'AI-Generated Product Descriptions', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'AI-012': {'name': 'Sentiment Analysis (Reviews)', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'AI-013': {'name': 'Churn Prediction', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'AI-014': {'name': 'Customer Segmentation AI', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'AI-015': {'name': 'Automated Merchandising', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'AI-016': {'name': 'Voice Commerce Ready', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'AI-017': {'name': 'AR/Virtual Try-On', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'AI-018': {'name': 'AI Image Tagging', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# NEW SECTOR 24: SUSTAINABILITY & ETHICS (12 Features)
# Weight: 0.8x
# =============================================================================

SECTOR_24_SUSTAINABILITY = {
    'sector_id': 24,
    'sector_name': 'Sustainability & Ethics',
    'sector_weight': 0.8,
    'why_critical': '73% of consumers willing to change habits for sustainability. Growing importance.',
    'typical_impact': '+10-20% customer loyalty for sustainable brands',
    'features': {
        'SUS-001': {
            'name': 'Sustainability Page/Commitment',
            'definition': 'Dedicated page outlining environmental commitments',
            'why_it_matters': '73% of consumers willing to pay more for sustainable products.',
            'typical_benchmark': {'consumer_preference': '73% favor sustainable brands'},
            'scoring': {'max': 6, 'weight': 'medium'},
            'tier': 'T1-AUTO',
        },
        'SUS-002': {'name': 'Carbon Neutral Shipping', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SUS-003': {'name': 'Eco-Friendly Packaging', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SUS-004': {'name': 'Product Sustainability Info', 'definition': 'Materials, sourcing, impact per product', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SUS-005': {'name': 'B-Corp Certification', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'SUS-006': {'name': 'Carbon Offset Option', 'definition': 'Customer can offset order carbon footprint', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'SUS-007': {'name': 'Recycling Program', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'SUS-008': {'name': 'Ethical Sourcing Disclosure', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SUS-009': {'name': 'Supply Chain Transparency', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SUS-010': {'name': 'Charitable Giving/Donations', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'SUS-011': {'name': 'Second-Hand/Resale Program', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'SUS-012': {'name': 'Sustainability Certifications', 'definition': 'Fair Trade, Organic, etc.', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
    },
    'best_tools': ['EcoCart', 'Cloverly', 'Pachama'],
}


# =============================================================================
# NEW SECTOR 25: VOICE COMMERCE (8 Features)
# Weight: 0.6x (Emerging)
# =============================================================================

SECTOR_25_VOICE = {
    'sector_id': 25,
    'sector_name': 'Voice Commerce',
    'sector_weight': 0.6,
    'why_critical': 'Emerging channel. 27% of global population uses voice search on mobile.',
    'features': {
        'VOC-001': {'name': 'Voice Search Optimization', 'definition': 'Content optimized for voice queries', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'VOC-002': {'name': 'Alexa Skill', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'VOC-003': {'name': 'Google Assistant Action', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'VOC-004': {'name': 'Voice Reordering', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T2-FLAG'},
        'VOC-005': {'name': 'FAQ Schema for Voice', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'VOC-006': {'name': 'Conversational Content', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'VOC-007': {'name': 'Long-Tail Voice Keywords', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'VOC-008': {'name': 'Voice Order Tracking', 'scoring': {'max': 3, 'weight': 'low'}, 'tier': 'T2-FLAG'},
    },
}


# =============================================================================
# NEW SECTOR 26: INTERNATIONALIZATION (15 Features)
# Weight: 1.0x
# =============================================================================

SECTOR_26_I18N = {
    'sector_id': 26,
    'sector_name': 'Internationalization (i18n)',
    'sector_weight': 1.0,
    'why_critical': 'Cross-border e-commerce is $4.8T market. 72% prefer native language.',
    'typical_impact': '+30-40% international conversion with proper localization',
    'features': {
        'I18-001': {
            'name': 'Multi-Currency Support',
            'definition': 'Display prices in local currency',
            'why_it_matters': '92% prefer to shop in local currency.',
            'typical_benchmark': {'conversion_lift': '+30%'},
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'I18-002': {
            'name': 'Multi-Language Support',
            'definition': 'Content available in multiple languages',
            'why_it_matters': '72% more likely to buy in native language.',
            'typical_benchmark': {'conversion_lift': '+40%'},
            'best_tools': ['Weglot', 'Langify', 'Transcy'],
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'I18-003': {
            'name': 'Local Payment Methods',
            'definition': 'Regional payment options (iDEAL, Bancontact, etc)',
            'why_it_matters': 'Payment preferences vary dramatically by region.',
            'best_tools': ['Adyen', 'Stripe', 'Local gateways'],
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        'I18-004': {'name': 'Geo-IP Detection', 'definition': 'Auto-detect visitor location', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'I18-005': {'name': 'Country/Region Selector', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'I18-006': {'name': 'Hreflang Tags', 'definition': 'Proper SEO for multi-language', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'I18-007': {'name': 'Localized Content', 'definition': 'Region-specific promotions, imagery', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'I18-008': {'name': 'International Shipping', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'I18-009': {'name': 'Duties & Taxes Calculator', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'I18-010': {'name': 'DDP (Delivered Duty Paid)', 'definition': 'All-inclusive pricing for international', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'I18-011': {'name': 'Local Customer Support', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'I18-012': {'name': 'Regional Warehouses/Fulfillment', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'I18-013': {'name': 'Local Returns Address', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'I18-014': {'name': 'Cultural Adaptation', 'definition': 'Imagery, colors, messaging localized', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'I18-015': {'name': 'Market-Specific Domains', 'definition': 'ccTLDs or subdirectories by country', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
    },
    'best_tools': ['Shopify Markets', 'Global-e', 'Flow', 'Zonos'],
}


# =============================================================================
# NEW SECTOR 27: API & INTEGRATIONS (10 Features)
# Weight: 0.9x
# =============================================================================

SECTOR_27_API = {
    'sector_id': 27,
    'sector_name': 'API & Integrations',
    'sector_weight': 0.9,
    'why_critical': 'Modern e-commerce requires ecosystem of integrated tools',
    'features': {
        'API-001': {'name': 'Headless Commerce Ready', 'definition': 'API-first architecture capability', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'API-002': {'name': 'ERP Integration', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'API-003': {'name': 'Inventory Management Integration', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'API-004': {'name': 'Accounting Integration', 'definition': 'QuickBooks, Xero, etc.', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'API-005': {'name': 'Shipping Integration', 'definition': 'ShipStation, Shippo, etc.', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'API-006': {'name': 'Marketing Automation Integration', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'API-007': {'name': 'CRM Integration', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'API-008': {'name': 'PIM Integration', 'definition': 'Product Information Management', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'API-009': {'name': 'Webhook Support', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'API-010': {'name': 'Zapier/Make Integration', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
    },
}


# =============================================================================
# NEW SECTOR 28: CRO - CONVERSION RATE OPTIMIZATION (20 Features)
# Weight: 1.4x (Critical for revenue)
# =============================================================================

SECTOR_28_CRO = {
    'sector_id': 28,
    'sector_name': 'Conversion Rate Optimization',
    'sector_weight': 1.4,
    'why_critical': 'Every 1% conversion improvement = significant revenue increase',
    'typical_impact': '+10-50% conversion with systematic CRO',
    'features': {
        'CRO-001': {
            'name': 'A/B Testing Platform',
            'definition': 'Tool for running controlled experiments',
            'why_it_matters': 'Data-driven optimization outperforms guessing.',
            'typical_benchmark': {'improvement': '+5-15% per winning test'},
            'best_tools': ['VWO', 'Optimizely', 'Google Optimize', 'Convert'],
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'CRO-002': {'name': 'Heatmap Analysis', 'best_tools': ['Hotjar', 'Microsoft Clarity', 'Lucky Orange'], 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CRO-003': {'name': 'Session Recordings', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CRO-004': {'name': 'Funnel Analysis', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'CRO-005': {'name': 'Form Analytics', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CRO-006': {'name': 'Exit Intent Popups', 'typical_benchmark': {'recovery': '10-15% of abandoners'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CRO-007': {'name': 'Urgency/Scarcity Elements', 'definition': 'Countdown timers, low stock warnings', 'typical_benchmark': {'conversion_lift': '+8-15%'}, 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CRO-008': {'name': 'Social Proof Notifications', 'definition': '"John from NY just purchased..."', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'CRO-009': {'name': 'Announcement Bar', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'CRO-010': {'name': 'Sticky Add-to-Cart', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CRO-011': {'name': 'Cart Drawer/Slide-Out', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CRO-012': {'name': 'Progress Bar to Free Shipping', 'typical_benchmark': {'aov_increase': '+30%'}, 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'CRO-013': {'name': 'Trust Badges Placement', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CRO-014': {'name': 'Value Proposition Clear', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T3-HUMAN'},
        'CRO-015': {'name': 'CTA Button Optimization', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'CRO-016': {'name': 'Above-the-Fold Optimization', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'CRO-017': {'name': 'Mobile Conversion Focus', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'CRO-018': {'name': 'Checkout Optimization', 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'CRO-019': {'name': 'Error Recovery UX', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'CRO-020': {'name': 'CRO Roadmap/Process', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# NEW SECTOR 29: OMNICHANNEL EXPERIENCE (14 Features)
# Weight: 0.9x
# =============================================================================

SECTOR_29_OMNICHANNEL = {
    'sector_id': 29,
    'sector_name': 'Omnichannel Experience',
    'sector_weight': 0.9,
    'why_critical': 'Omnichannel customers spend 4x more than single-channel',
    'features': {
        'OMN-001': {'name': 'Unified Customer Profile', 'definition': 'Single view across all channels', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'OMN-002': {'name': 'Buy Online Pickup In Store', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'OMN-003': {'name': 'Ship from Store', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'OMN-004': {'name': 'Return to Store', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'OMN-005': {'name': 'In-Store Inventory Visibility', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'OMN-006': {'name': 'Store Locator', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'OMN-007': {'name': 'Endless Aisle', 'definition': 'Order online inventory from store', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'OMN-008': {'name': 'Mobile App', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'OMN-009': {'name': 'Push Notifications', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'OMN-010': {'name': 'Social Commerce', 'definition': 'Shop directly on social platforms', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'OMN-011': {'name': 'Marketplace Integration', 'definition': 'Amazon, eBay, etc.', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'OMN-012': {'name': 'Google Shopping Integration', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'OMN-013': {'name': 'Cross-Channel Cart', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'OMN-014': {'name': 'Consistent Pricing Across Channels', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# NEW SECTOR 30: ADVANCED SECURITY & FRAUD (15 Features)
# Weight: 1.3x (Critical for trust)
# =============================================================================

SECTOR_30_SECURITY = {
    'sector_id': 30,
    'sector_name': 'Advanced Security & Fraud',
    'sector_weight': 1.3,
    'why_critical': 'E-commerce fraud costs $48B annually. Security is trust.',
    'features': {
        'SEC-001': {
            'name': 'SSL/TLS Certificate',
            'definition': 'Valid HTTPS certificate',
            'why_it_matters': 'Baseline security requirement.',
            'scoring': {'max': 10, 'weight': 'critical'},
            'tier': 'T1-AUTO',
        },
        'SEC-002': {'name': 'PCI DSS Compliance', 'scoring': {'max': 9, 'weight': 'critical'}, 'tier': 'T2-FLAG'},
        'SEC-003': {'name': 'Fraud Detection System', 'definition': 'AI/ML fraud prevention', 'best_tools': ['Signifyd', 'Riskified', 'Forter', 'NoFraud'], 'scoring': {'max': 8, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'SEC-004': {'name': '3D Secure / SCA', 'definition': 'Strong Customer Authentication', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T2-FLAG'},
        'SEC-005': {'name': 'Address Verification (AVS)', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SEC-006': {'name': 'CVV Verification', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SEC-007': {'name': 'Bot Protection', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEC-008': {'name': 'WAF (Web Application Firewall)', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEC-009': {'name': 'DDoS Protection', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEC-010': {'name': 'Rate Limiting', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SEC-011': {'name': 'Account Security (2FA)', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEC-012': {'name': 'Secure Headers', 'definition': 'CSP, X-Frame-Options, etc.', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'SEC-013': {'name': 'Vulnerability Scanning', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'SEC-014': {'name': 'Chargeback Management', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'SEC-015': {'name': 'Data Breach Response Plan', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
    },
}


# =============================================================================
# NEW SECTOR 31: ACCESSIBILITY - WCAG 2.1 AA (18 Features)
# Weight: 1.2x (Legal requirement in many jurisdictions)
# =============================================================================

SECTOR_31_ACCESSIBILITY = {
    'sector_id': 31,
    'sector_name': 'Accessibility (WCAG 2.1 AA)',
    'sector_weight': 1.2,
    'why_critical': 'Legal requirement (ADA, EAA). 15% of world population has disabilities.',
    'typical_impact': 'Avoid lawsuits + reach 15% more customers',
    'features': {
        'A11Y-001': {
            'name': 'Alt Text on Images',
            'definition': 'Descriptive alt text for all meaningful images',
            'why_it_matters': 'Screen readers need alt text. Also helps SEO.',
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'A11Y-002': {
            'name': 'Keyboard Navigation',
            'definition': 'All functionality accessible via keyboard',
            'scoring': {'max': 8, 'weight': 'high'},
            'tier': 'T2-FLAG',
        },
        'A11Y-003': {
            'name': 'Color Contrast Ratio',
            'definition': '4.5:1 for normal text, 3:1 for large text',
            'scoring': {'max': 7, 'weight': 'high'},
            'tier': 'T1-AUTO',
        },
        'A11Y-004': {'name': 'Focus Indicators', 'definition': 'Visible focus state for interactive elements', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'A11Y-005': {'name': 'Form Labels', 'definition': 'All form inputs have associated labels', 'scoring': {'max': 7, 'weight': 'high'}, 'tier': 'T1-AUTO'},
        'A11Y-006': {'name': 'Error Identification', 'definition': 'Errors clearly described in text', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'A11Y-007': {'name': 'Skip Links', 'definition': 'Skip to main content link', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'A11Y-008': {'name': 'Heading Hierarchy', 'definition': 'Proper H1-H6 structure', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'A11Y-009': {'name': 'Link Purpose Clear', 'definition': 'Links describe destination (not just "click here")', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'A11Y-010': {'name': 'Language Attribute', 'definition': 'HTML lang attribute set', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'A11Y-011': {'name': 'ARIA Labels', 'definition': 'Proper ARIA implementation', 'scoring': {'max': 6, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'A11Y-012': {'name': 'Video Captions', 'definition': 'Captions for video content', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'A11Y-013': {'name': 'Audio Descriptions', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T3-HUMAN'},
        'A11Y-014': {'name': 'Text Resize Support', 'definition': 'Content readable at 200% zoom', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T2-FLAG'},
        'A11Y-015': {'name': 'Consistent Navigation', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T3-HUMAN'},
        'A11Y-016': {'name': 'No Auto-Play Media', 'scoring': {'max': 4, 'weight': 'low'}, 'tier': 'T1-AUTO'},
        'A11Y-017': {'name': 'Accessibility Statement', 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
        'A11Y-018': {'name': 'Accessibility Widget', 'definition': 'accessiBe, UserWay, etc.', 'best_tools': ['accessiBe', 'UserWay', 'AudioEye'], 'scoring': {'max': 5, 'weight': 'medium'}, 'tier': 'T1-AUTO'},
    },
}


# =============================================================================
# MASTER SECTOR REGISTRY
# =============================================================================

ALL_SECTORS = {
    1: SECTOR_01_CHECKOUT,
    2: SECTOR_02_METRICS,
    3: SECTOR_03_RETENTION,
    4: SECTOR_04_SOCIAL,
    5: SECTOR_05_PAID_MEDIA,
    6: SECTOR_06_SEO,
    7: SECTOR_07_MERCHANDISING,
    8: SECTOR_08_CX,
    9: SECTOR_09_SERVER,
    10: SECTOR_10_DELIVERY,
    11: SECTOR_11_PERFORMANCE,
    12: SECTOR_12_SEARCH,
    13: SECTOR_13_CRM,
    14: SECTOR_14_SOCIAL_PROOF,
    15: SECTOR_15_INVENTORY,
    16: SECTOR_16_UX_DESIGN,
    17: SECTOR_17_SUPPORT,
    18: SECTOR_18_OFFERS,
    19: SECTOR_19_BI_REPORTING,
    20: SECTOR_20_LEGAL,
    21: SECTOR_21_CWV,
    22: SECTOR_22_ADVANCED_ECOM,
    23: SECTOR_23_AI_ML,
    24: SECTOR_24_SUSTAINABILITY,
    25: SECTOR_25_VOICE,
    26: SECTOR_26_I18N,
    27: SECTOR_27_API,
    28: SECTOR_28_CRO,
    29: SECTOR_29_OMNICHANNEL,
    30: SECTOR_30_SECURITY,
    31: SECTOR_31_ACCESSIBILITY,
}


# =============================================================================
# TIER DISTRIBUTION SUMMARY
# =============================================================================

TIER_DISTRIBUTION = {
    'T1-AUTO': {
        'description': 'Fully automated - can be checked programmatically',
        'percentage': 49,
        'count': 245,  # Approximate
        'methods': ['BuiltWith API', 'DOM scraping', 'API checks', 'Performance APIs'],
    },
    'T2-FLAG': {
        'description': 'Needs human verification - flagged for review',
        'percentage': 25,
        'count': 125,  # Approximate
        'methods': ['Screenshot capture', 'Pattern detection', 'Partial automation'],
    },
    'T3-HUMAN': {
        'description': 'Manual assessment required',
        'percentage': 26,
        'count': 130,  # Approximate
        'methods': ['Expert review', 'Qualitative assessment', 'Configuration checks'],
    },
}


# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def get_feature_by_id(feature_id: str) -> dict:
    """Retrieve a feature by its ID (e.g., 'CHK-001', 'SEO-005')"""
    prefix = feature_id.split('-')[0]
    sector_map = {
        'CHK': 1, 'MET': 2, 'RET': 3, 'SOC': 4, 'PAD': 5,
        'SEO': 6, 'MER': 7, 'CX': 8, 'SRV': 9, 'DEL': 10,
        'PRF': 11, 'SRC': 12, 'CRM': 13, 'REV': 14, 'INV': 15,
        'UX': 16, 'SUP': 17, 'OFR': 18, 'BI': 19, 'LEG': 20,
        'CWV': 21, 'ADV': 22, 'AI': 23, 'SUS': 24, 'VOC': 25,
        'I18': 26, 'API': 27, 'CRO': 28, 'OMN': 29, 'SEC': 30,
        'A11Y': 31,
    }
    sector_id = sector_map.get(prefix)
    if sector_id and sector_id in ALL_SECTORS:
        return ALL_SECTORS[sector_id].get('features', {}).get(feature_id)
    return None


def get_all_t1_features() -> list:
    """Get all T1-AUTO (fully automated) features"""
    t1_features = []
    for sector_id, sector in ALL_SECTORS.items():
        for feature_id, feature in sector.get('features', {}).items():
            if feature.get('tier') == 'T1-AUTO':
                t1_features.append({
                    'id': feature_id,
                    'name': feature.get('name'),
                    'sector': sector.get('sector_name'),
                    'detection': feature.get('detection_method'),
                })
    return t1_features


def get_sector_summary() -> dict:
    """Get summary of all sectors with feature counts"""
    summary = {}
    for sector_id, sector in ALL_SECTORS.items():
        features = sector.get('features', {})
        summary[sector_id] = {
            'name': sector.get('sector_name'),
            'weight': sector.get('sector_weight'),
            'feature_count': len(features),
            'max_points': sum(f.get('scoring', {}).get('max', 0) for f in features.values()),
        }
    return summary


def calculate_total_features() -> dict:
    """Calculate total features and tier distribution"""
    totals = {'total': 0, 'T1-AUTO': 0, 'T2-FLAG': 0, 'T3-HUMAN': 0}
    for sector in ALL_SECTORS.values():
        for feature in sector.get('features', {}).values():
            totals['total'] += 1
            tier = feature.get('tier', 'T3-HUMAN')
            if tier in totals:
                totals[tier] += 1
    return totals


# =============================================================================
# EXPORT SUMMARY
# =============================================================================

if __name__ == '__main__':
    stats = calculate_total_features()
    print("=" * 60)
    print("eComBlueprint Element Definitions v5.0")
    print("=" * 60)
    print(f"Total Sectors: {len(ALL_SECTORS)}")
    print(f"Total Features: {stats['total']}")
    print(f"  - T1-AUTO (Automated): {stats['T1-AUTO']} ({stats['T1-AUTO']/stats['total']*100:.1f}%)")
    print(f"  - T2-FLAG (Flagged): {stats['T2-FLAG']} ({stats['T2-FLAG']/stats['total']*100:.1f}%)")
    print(f"  - T3-HUMAN (Manual): {stats['T3-HUMAN']} ({stats['T3-HUMAN']/stats['total']*100:.1f}%)")
    print("=" * 60)
    
    print("\nSector Summary:")
    for sector_id, summary in get_sector_summary().items():
        print(f"  {sector_id:2d}. {summary['name']:<35} | {summary['feature_count']:3d} features | Weight: {summary['weight']}x")
