#!/usr/bin/env python3
"""
Add priority matrix fields (Impact, Time, Cost) to all 522 features.
This enables Quick Wins segmentation and action plan prioritization.

Priority Categories:
- QUICK WINS: High Impact + Days + Low Cost
- SHOULD DO: Medium combinations  
- STRATEGIC: Requires significant investment but important
- BACKLOG: Low priority items
"""

import json
import re

PRIORITY_MAPPINGS = {
    'CHK': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {
            'CHK-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'CHK-003': {'impact': 'medium', 'time': 'days', 'cost': 'low'},
            'CHK-005': {'impact': 'high', 'time': 'weeks', 'cost': 'medium'},
            'CHK-006': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'CHK-007': {'impact': 'high', 'time': 'weeks', 'cost': 'medium'},
            'CHK-010': {'impact': 'medium', 'time': 'days', 'cost': 'low'},
            'CHK-019': {'impact': 'medium', 'time': 'days', 'cost': 'low'},
            'CHK-023': {'impact': 'medium', 'time': 'days', 'cost': 'low'},
            'CHK-024': {'impact': 'medium', 'time': 'days', 'cost': 'low'},
        }
    },
    'MET': {
        'default_impact': 'high',
        'default_time': 'days',
        'default_cost': 'low',
        'overrides': {
            'MET-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'MET-003': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'MET-005': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'MET-006': {'impact': 'medium', 'time': 'days', 'cost': 'medium'},
        }
    },
    'RET': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {
            'RET-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'RET-008': {'impact': 'high', 'time': 'weeks', 'cost': 'medium'},
        }
    },
    'SOC': {
        'default_impact': 'medium',
        'default_time': 'weeks',
        'default_cost': 'low',
        'overrides': {}
    },
    'PAD': {
        'default_impact': 'high',
        'default_time': 'days',
        'default_cost': 'medium',
        'overrides': {
            'PAD-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'PAD-002': {'impact': 'high', 'time': 'days', 'cost': 'low'},
        }
    },
    'SEO': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'low',
        'overrides': {
            'SEO-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'SEO-002': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'SEO-003': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'SEO-004': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'SEO-005': {'impact': 'medium', 'time': 'days', 'cost': 'low'},
            'SEO-008': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'SEO-010': {'impact': 'high', 'time': 'weeks', 'cost': 'medium'},
            'SEO-012': {'impact': 'high', 'time': 'weeks', 'cost': 'medium'},
        }
    },
    'MER': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {
            'MER-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
            'MER-002': {'impact': 'high', 'time': 'days', 'cost': 'low'},
        }
    },
    'CXP': {
        'default_impact': 'medium',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    },
    'SRV': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'high',
        'overrides': {
            'SRV-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
        }
    },
    'DEL': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    },
    'PRF': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {
            'PRF-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
        }
    },
    'SRC': {
        'default_impact': 'medium',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    },
    'CRM': {
        'default_impact': 'high',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'SPR': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {
            'SPR-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
        }
    },
    'INV': {
        'default_impact': 'medium',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'UXD': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    },
    'SUP': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    },
    'OFF': {
        'default_impact': 'high',
        'default_time': 'days',
        'default_cost': 'low',
        'overrides': {}
    },
    'BIR': {
        'default_impact': 'medium',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'LEG': {
        'default_impact': 'high',
        'default_time': 'days',
        'default_cost': 'low',
        'overrides': {}
    },
    'CWV': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    },
    'ADV': {
        'default_impact': 'medium',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'AI': {
        'default_impact': 'medium',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'SUS': {
        'default_impact': 'low',
        'default_time': 'months',
        'default_cost': 'medium',
        'overrides': {}
    },
    'VOI': {
        'default_impact': 'low',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'I18': {
        'default_impact': 'medium',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'API': {
        'default_impact': 'medium',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'CRO': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    },
    'OMN': {
        'default_impact': 'medium',
        'default_time': 'months',
        'default_cost': 'high',
        'overrides': {}
    },
    'SEC': {
        'default_impact': 'high',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {
            'SEC-001': {'impact': 'high', 'time': 'days', 'cost': 'low'},
        }
    },
    'A11Y': {
        'default_impact': 'medium',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    },
}

def calculate_priority_score(impact: str, time: str, cost: str) -> int:
    """
    Calculate priority score (1-9) for sorting.
    Higher score = higher priority (do first)
    
    QUICK WINS (7-9): High impact, low time, low cost
    SHOULD DO (4-6): Medium combinations
    STRATEGIC (2-3): Important but expensive/slow
    BACKLOG (1): Low priority
    """
    impact_score = {'high': 3, 'medium': 2, 'low': 1}[impact]
    time_score = {'days': 3, 'weeks': 2, 'months': 1}[time]
    cost_score = {'low': 3, 'medium': 2, 'high': 1}[cost]
    
    return impact_score + time_score + cost_score

def get_priority_category(score: int) -> str:
    """Get human-readable priority category."""
    if score >= 7:
        return 'quick_win'
    elif score >= 5:
        return 'should_do'
    elif score >= 3:
        return 'strategic'
    else:
        return 'backlog'

def get_priority_for_feature(feature_id: str) -> dict:
    """Get priority data for a feature."""
    prefix = feature_id.split('-')[0]
    
    mapping = PRIORITY_MAPPINGS.get(prefix, {
        'default_impact': 'medium',
        'default_time': 'weeks',
        'default_cost': 'medium',
        'overrides': {}
    })
    
    if feature_id in mapping.get('overrides', {}):
        priority = mapping['overrides'][feature_id]
    else:
        priority = {
            'impact': mapping['default_impact'],
            'time': mapping['default_time'],
            'cost': mapping['default_cost']
        }
    
    score = calculate_priority_score(priority['impact'], priority['time'], priority['cost'])
    category = get_priority_category(score)
    
    return {
        'impact': priority['impact'],
        'time_to_implement': priority['time'],
        'cost': priority['cost'],
        'priority_score': score,
        'priority_category': category
    }

def generate_priority_data():
    """Generate priority data for all features."""
    import sys
    sys.path.insert(0, '.')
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
    
    all_sectors = [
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
    ]
    
    priority_data = {}
    category_counts = {'quick_win': 0, 'should_do': 0, 'strategic': 0, 'backlog': 0}
    
    for sector in all_sectors:
        for feature_id in sector.get('features', {}).keys():
            priority = get_priority_for_feature(feature_id)
            priority_data[feature_id] = priority
            category_counts[priority['priority_category']] += 1
    
    with open('data/priority_matrix.json', 'w') as f:
        json.dump(priority_data, f, indent=2)
    
    print(f"Generated priority data for {len(priority_data)} features")
    print(f"\nPriority Distribution:")
    print(f"  Quick Wins: {category_counts['quick_win']}")
    print(f"  Should Do: {category_counts['should_do']}")
    print(f"  Strategic: {category_counts['strategic']}")
    print(f"  Backlog: {category_counts['backlog']}")
    
    return priority_data

if __name__ == '__main__':
    generate_priority_data()
