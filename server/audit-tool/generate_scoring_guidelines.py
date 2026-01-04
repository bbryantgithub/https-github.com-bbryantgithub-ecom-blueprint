#!/usr/bin/env python3
"""
Generate scoring guidelines for all 522 audit features.
Reads from element_definitions.py and creates scoring_guidelines.json
"""

import json
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from data.element_definitions import (
    SECTOR_01_CHECKOUT, SECTOR_02_METRICS, SECTOR_03_RETENTION,
    SECTOR_04_SOCIAL, SECTOR_05_PAID_MEDIA, SECTOR_06_SEO,
    SECTOR_07_MERCHANDISING, SECTOR_08_CX, SECTOR_09_SERVER,
    SECTOR_10_DELIVERY, SECTOR_11_PERFORMANCE, SECTOR_12_SEARCH,
    SECTOR_13_CRM, SECTOR_14_SOCIAL_PROOF, SECTOR_15_INVENTORY,
    SECTOR_16_UX_DESIGN, SECTOR_17_SUPPORT, SECTOR_18_OFFERS,
    SECTOR_19_BI_REPORTING, SECTOR_20_LEGAL, SECTOR_21_CWV,
    SECTOR_22_ADVANCED_ECOM, SECTOR_23_AI_ML, SECTOR_24_SUSTAINABILITY,
    SECTOR_25_VOICE, SECTOR_26_I18N, SECTOR_27_API,
    SECTOR_28_CRO, SECTOR_29_OMNICHANNEL, SECTOR_30_SECURITY,
    SECTOR_31_ACCESSIBILITY
)

DEFAULT_BANDS = [
    {"score": 4, "label": "Excellent", "criteria": "Feature fully present and optimized", "evidenceRequired": "Screenshot showing complete implementation"},
    {"score": 3, "label": "Good", "criteria": "Feature present with minor issues", "evidenceRequired": "Screenshot with notes on minor issues"},
    {"score": 2, "label": "Partial", "criteria": "Feature present but suboptimal", "evidenceRequired": "Screenshot showing where feature is limited"},
    {"score": 1, "label": "Minimal", "criteria": "Feature barely present or hard to find", "evidenceRequired": "Screenshot with navigation steps to find it"},
    {"score": 0, "label": "Missing", "criteria": "Feature not found", "evidenceRequired": "Screenshot proving absence"}
]

def get_weight_multiplier(weight):
    """Convert weight string to max score"""
    if weight == "critical":
        return 4
    elif weight == "high":
        return 4
    elif weight == "medium":
        return 3
    else:
        return 2

def generate_criteria_from_definition(definition, name):
    """Generate scoring criteria from feature definition"""
    full_criteria = f"{name} is fully implemented and optimized. {definition}"
    partial_criteria = f"{name} exists but may be incomplete or suboptimal."
    zero_criteria = f"{name} is not present or cannot be detected."
    return full_criteria[:300], partial_criteria[:200], zero_criteria[:150]

def get_manual_review_protocol(feature, sector_name):
    """Generate manual review protocol for features requiring human review"""
    tier = feature.get('tier', 'T1-AUTO')
    detection = feature.get('detection_method', {})
    
    if tier != 'T3-HUMAN' and tier != 'T2-FLAG':
        return None
    
    protocol = {
        "dataCollection": {
            "targetPages": ["Homepage", "Product page", "Checkout page"],
            "navigationSteps": [],
            "evidenceArtifacts": ["Screenshot of feature location"],
            "dataPoints": [f"Is {feature.get('name', 'feature')} present?", "Quality assessment"]
        },
        "scoring": {
            "scale": "0-4",
            "bands": DEFAULT_BANDS[:3]
        }
    }
    
    if detection.get('type') == 'page_analysis':
        protocol['dataCollection']['navigationSteps'] = [
            "Navigate to target page",
            "Analyze page layout and content",
            "Document findings"
        ]
    elif 'checkout' in sector_name.lower():
        protocol['dataCollection']['targetPages'] = ["Cart page", "Checkout page"]
        protocol['dataCollection']['navigationSteps'] = [
            "Add item to cart",
            "Proceed to checkout",
            "Examine checkout flow"
        ]
        protocol['flags'] = {"requiresCheckout": True}
    elif 'email' in sector_name.lower() or 'retention' in sector_name.lower():
        protocol['dataCollection']['navigationSteps'] = [
            "Wait 30 seconds on homepage",
            "Try exit intent (move mouse to close)",
            "Check footer for signup options"
        ]
    elif 'account' in feature.get('name', '').lower() or 'login' in feature.get('name', '').lower():
        protocol['flags'] = {"requiresLogin": True}
    
    return protocol

def process_sector(sector_data, sector_name):
    """Process a sector and generate guidelines for all features"""
    guidelines = {}
    features = sector_data.get('features', {})
    
    for feature_id, feature in features.items():
        name = feature.get('name', '')
        definition = feature.get('definition', '')
        scoring = feature.get('scoring', {})
        weight = scoring.get('weight', 'medium')
        max_score = get_weight_multiplier(weight)
        
        full_criteria, partial_criteria, zero_criteria = generate_criteria_from_definition(definition, name)
        
        guideline = {
            "name": name,
            "maxScore": max_score,
            "scoringScale": "0-4",
            "fullPointsCriteria": full_criteria,
            "partialPointsCriteria": partial_criteria,
            "zeroPointsCriteria": zero_criteria,
            "bands": DEFAULT_BANDS.copy(),
            "exampleEvidence": f"Screenshot showing {name} implementation"
        }
        
        protocol = get_manual_review_protocol(feature, sector_name)
        if protocol:
            guideline["manualReviewProtocol"] = protocol
        
        normalized_id = feature_id.replace('CHK-', 'CHECKOUT-').replace('RET-', 'RETENTION-').replace('SRC-', 'SEARCH-')
        normalized_id = normalized_id.replace('EML-', 'EMAIL-').replace('PDP-', 'PRODUCT-').replace('NAV-', 'NAVIGATION-')
        normalized_id = normalized_id.replace('TRS-', 'TRUST-').replace('PER-', 'PERSONALIZATION-').replace('SEO-', 'SEO-')
        normalized_id = normalized_id.replace('SPD-', 'SPEED-').replace('MOB-', 'MOBILE-').replace('SOC-', 'SOCIAL-')
        normalized_id = normalized_id.replace('PRC-', 'PRICING-').replace('SHP-', 'SHIPPING-').replace('RTN-', 'RETURNS-')
        normalized_id = normalized_id.replace('UPS-', 'UPSELL-').replace('SVC-', 'SERVICE-').replace('ACC-', 'ACCESSIBILITY-')
        normalized_id = normalized_id.replace('CNT-', 'CONTENT-').replace('ANL-', 'ANALYTICS-').replace('SEC-', 'SECURITY-')
        normalized_id = normalized_id.replace('INT-', 'INTEGRATION-').replace('INV-', 'INVENTORY-').replace('LOY-', 'LOYALTY-')
        normalized_id = normalized_id.replace('GLO-', 'INTERNATIONAL-').replace('RMK-', 'REMARKETING-').replace('MKT-', 'MARKETPLACE-')
        normalized_id = normalized_id.replace('SUB-', 'SUBSCRIPTION-').replace('B2B-', 'B2B-').replace('SUS-', 'SUSTAINABILITY-')
        normalized_id = normalized_id.replace('AIA-', 'AI-')
        
        guidelines[normalized_id] = guideline
    
    return guidelines

def main():
    all_sectors = [
        (SECTOR_01_CHECKOUT, "Checkout Process"),
        (SECTOR_02_METRICS, "Core Metrics"),
        (SECTOR_03_RETENTION, "Customer Retention"),
        (SECTOR_04_SOCIAL, "Social Media"),
        (SECTOR_05_PAID_MEDIA, "Paid Media"),
        (SECTOR_06_SEO, "SEO"),
        (SECTOR_07_MERCHANDISING, "Merchandising"),
        (SECTOR_08_CX, "Customer Experience"),
        (SECTOR_09_SERVER, "Server & Infrastructure"),
        (SECTOR_10_DELIVERY, "Delivery"),
        (SECTOR_11_PERFORMANCE, "Performance"),
        (SECTOR_12_SEARCH, "Site Search"),
        (SECTOR_13_CRM, "CRM"),
        (SECTOR_14_SOCIAL_PROOF, "Social Proof"),
        (SECTOR_15_INVENTORY, "Inventory"),
        (SECTOR_16_UX_DESIGN, "UX Design"),
        (SECTOR_17_SUPPORT, "Customer Support"),
        (SECTOR_18_OFFERS, "Offers & Promotions"),
        (SECTOR_19_BI_REPORTING, "BI & Reporting"),
        (SECTOR_20_LEGAL, "Legal & Compliance"),
        (SECTOR_21_CWV, "Core Web Vitals"),
        (SECTOR_22_ADVANCED_ECOM, "Advanced E-commerce"),
        (SECTOR_23_AI_ML, "AI & Machine Learning"),
        (SECTOR_24_SUSTAINABILITY, "Sustainability"),
        (SECTOR_25_VOICE, "Voice Commerce"),
        (SECTOR_26_I18N, "Internationalization"),
        (SECTOR_27_API, "API & Integrations"),
        (SECTOR_28_CRO, "Conversion Rate Optimization"),
        (SECTOR_29_OMNICHANNEL, "Omnichannel"),
        (SECTOR_30_SECURITY, "Security"),
        (SECTOR_31_ACCESSIBILITY, "Accessibility"),
    ]
    
    all_guidelines = {
        "sectorDefaults": {},
        "featureGuidelines": {}
    }
    
    total_features = 0
    for sector_data, sector_name in all_sectors:
        sector_id = sector_data.get('sector_id', 0)
        all_guidelines["sectorDefaults"][str(sector_id)] = {
            "sectorName": sector_name,
            "defaultScale": "0-4",
            "defaultBands": DEFAULT_BANDS
        }
        
        guidelines = process_sector(sector_data, sector_name)
        all_guidelines["featureGuidelines"].update(guidelines)
        total_features += len(guidelines)
    
    output_path = os.path.join(os.path.dirname(__file__), 'data', 'scoring_guidelines.json')
    with open(output_path, 'w') as f:
        json.dump(all_guidelines, f, indent=2)
    
    print(f"Generated scoring guidelines for {total_features} features across {len(all_sectors)} sectors")
    print(f"Output saved to: {output_path}")

if __name__ == "__main__":
    main()
