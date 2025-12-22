#!/usr/bin/env python3
"""
Export element definitions to JSON for database seeding
"""
import json
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from data.element_definitions import ALL_SECTORS

def export_to_json():
    """Export all sectors and features to JSON format for DB seeding"""
    
    sectors = []
    features = []
    
    for sector_id, sector_data in ALL_SECTORS.items():
        sector_entry = {
            'sectorId': sector_id,
            'name': sector_data.get('sector_name', f'Sector {sector_id}'),
            'slug': sector_data.get('sector_name', '').lower().replace(' ', '-').replace('/', '-').replace('&', 'and'),
            'description': sector_data.get('why_critical', ''),
            'weight': str(sector_data.get('sector_weight', 1.0)),
            'whyCritical': sector_data.get('why_critical', ''),
            'typicalImpact': sector_data.get('typical_impact', ''),
            'featureCount': len(sector_data.get('features', {})),
            'isActive': 1,
            'sortOrder': sector_id,
        }
        sectors.append(sector_entry)
        
        for feature_id, feature_data in sector_data.get('features', {}).items():
            scoring = feature_data.get('scoring', {})
            feature_entry = {
                'featureId': feature_id,
                'sectorId': sector_id,
                'name': feature_data.get('name', feature_id),
                'definition': feature_data.get('definition', ''),
                'whyItMatters': feature_data.get('why_it_matters', ''),
                'tier': feature_data.get('tier', 'T3-HUMAN'),
                'maxScore': scoring.get('max', 10),
                'weight': scoring.get('weight', 'medium'),
                'requiresHumanReview': 1 if feature_data.get('tier') in ['T2-FLAG', 'T3-HUMAN'] else 0,
                'evidenceRequired': 1 if feature_data.get('tier') == 'T3-HUMAN' else 0,
                'screenshotRequired': 1 if feature_data.get('tier') in ['T2-FLAG', 'T3-HUMAN'] else 0,
                'isActive': 1,
            }
            features.append(feature_entry)
    
    sectors.sort(key=lambda x: x['sectorId'])
    features.sort(key=lambda x: (x['sectorId'], x['featureId']))
    
    result = {
        'sectors': sectors,
        'features': features,
        'stats': {
            'totalSectors': len(sectors),
            'totalFeatures': len(features),
            'byTier': {
                'T1-AUTO': sum(1 for f in features if f['tier'] == 'T1-AUTO'),
                'T2-FLAG': sum(1 for f in features if f['tier'] == 'T2-FLAG'),
                'T3-HUMAN': sum(1 for f in features if f['tier'] == 'T3-HUMAN'),
            }
        }
    }
    
    return result


if __name__ == '__main__':
    data = export_to_json()
    print(json.dumps(data, indent=2))
