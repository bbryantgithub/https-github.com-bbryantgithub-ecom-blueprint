# eComBlueprint Audit Scoring System Documentation

## Overview

The eComBlueprint Audit System analyzes e-commerce websites against **522 features** across **31 sectors**. Each feature is classified by detection tier (automated vs manual) and scored using a standardized 0-4 band system.

## Tier System

Features are classified into three tiers based on automation capability:

### T1-AUTO (268 features - 51%)
**Fully Automated Detection**
- Detection runs automatically via browser scraping
- Produces reliable pass/fail results without human intervention
- Evidence captured via screenshots and DOM inspection
- Manual review optional for quality assurance

**Status Flow:** `detected` → `scanned` (ready for review)

### T2-FLAG (148 features - 28%)
**Automated Detection with Human Verification**
- Initial detection is automated but results require human confirmation
- Common for features that need contextual judgment
- Auto-detection may produce false positives/negatives
- Human reviewer confirms or corrects the automated finding

**Status Flow:** `detected/not_detected` → `needs_review` → `confirmed/rejected`

### T3-HUMAN (106 features - 20%)
**Manual Review Required**
- Cannot be reliably detected via automation
- Requires human auditor to evaluate
- Examples: policy quality, content tone, UX flows
- Auto-status set to `manual_only`

**Status Flow:** `manual_only` → `needs_review` → scored manually

## Auto-Detection Status Values

The `auto_status` field indicates the result of automated detection:

| Status | Description | Next Step |
|--------|-------------|-----------|
| `detected` | Feature found and verified | Score based on quality |
| `not_detected` | Feature not found on site | Score 0, needs confirmation |
| `partial` | Feature partially implemented | Score 1-2, review quality |
| `error` | Detection failed due to error | Retry or manual review |
| `manual_only` | T3 feature, no auto-detection | Manual review required |
| `pending` | Not yet processed | Awaiting scan |
| `blocked` | Site blocked bot detection | Manual access required |
| `no_access` | Could not access resource | Check authentication |
| `timeout` | Detection timed out | Retry with longer timeout |
| `rate_limited` | Site rate limiting applied | Wait and retry |
| `bot_detected` | Anti-bot measures triggered | Use different approach |
| `dns_error` | DNS resolution failed | Verify URL |
| `skipped` | Feature skipped (not applicable) | Mark as N/A |

## Manual Review Status Values

The `manual_status` field tracks human review progress:

| Status | Description |
|--------|-------------|
| `pending` | Not yet reviewed |
| `scanned` | Auto-scan complete, T1 feature ready |
| `needs_review` | Requires human verification (T2/T3 or access issues) |
| `confirmed` | Human confirmed auto-detection result |
| `rejected` | Human rejected auto-detection result |
| `overridden` | Manual score differs from auto-score |

## Scoring Bands (0-4 Scale)

Each feature is scored on a 0-4 scale with specific criteria:

| Score | Label | Criteria | Evidence Required |
|-------|-------|----------|-------------------|
| **4** | Excellent | Feature fully present and optimized | Screenshot showing complete implementation |
| **3** | Good | Feature present with minor issues | Screenshot with notes on minor issues |
| **2** | Partial | Feature present but suboptimal | Screenshot showing where feature is limited |
| **1** | Minimal | Feature barely present or hard to find | Screenshot with navigation steps to find it |
| **0** | Missing | Feature not found | Screenshot proving absence |

### Score Normalization

Raw scores (0-4) are normalized to a 0-10 scale for reporting:
- Score 4 → 10 points (100%)
- Score 3 → 7.5 points (75%)
- Score 2 → 5 points (50%)
- Score 1 → 2.5 points (25%)
- Score 0 → 0 points (0%)

## Sector Scoring

Overall sector scores are calculated as weighted averages:

```
Sector Score = (Sum of Feature Scores / Sum of Max Scores) × 100
```

Example:
- Sector has 15 features
- Total score achieved: 95 points
- Total max score: 150 points (15 × 10)
- Sector Score: 95/150 × 100 = 63.3%

## Overall Grade Calculation

The overall grade is derived from the average sector score:

| Score Range | Grade |
|-------------|-------|
| 90-100% | A |
| 80-89% | B+ |
| 70-79% | B |
| 60-69% | C+ |
| 50-59% | C |
| 40-49% | D+ |
| 30-39% | D |
| 0-29% | F |

## Detection Methods

The audit tool uses multiple detection techniques:

### 1. DOM Scraping
- CSS selector matching
- XPath queries
- Text content analysis
- Attribute inspection

### 2. Network Analysis
- Third-party script detection
- API call monitoring
- Resource loading patterns

### 3. Structured Data
- Schema.org markup parsing
- Open Graph meta tags
- JSON-LD extraction

### 4. Visual Analysis
- Screenshot capture
- Element visibility checks
- Layout pattern detection

## Evidence Requirements

For current audit reports (January 2026+), each finding should include both screenshot AND structured data evidence. Legacy reports (pre-2026) may have limited evidence coverage.

### Current Report Requirements (Recommended)

### Screenshot Evidence
- Captured at feature detection time
- Stored in `reports/screenshots/` directory
- Named: `{domain}_{feature_id}_{timestamp}.png`
- Shows the relevant page area

### Structured Data Evidence
- JSON object with detection details
- Includes: method, selectors tried, patterns matched
- Timestamp of detection
- URL of detected page

Example evidence structure:
```json
{
  "method": "scraper",
  "detection_type": "selector_match",
  "selectors_tried": ["[data-guest-checkout]", ".guest-checkout"],
  "found_selector": ".guest-checkout",
  "url": "https://example.com/checkout",
  "timestamp": 1767765550.604
}
```

### Legacy Reports

Reports generated before January 2026 may use:
- `passed`/`failed` auto_status values (instead of `detected`/`not_detected`)
- Limited structured evidence data
- Screenshot-only evidence

These are still valid for historical analysis but don't meet current evidence standards.

## Audit Flow

1. **Initiation**: Audit created with target URL
2. **Platform Detection**: Identify e-commerce platform (Shopify/Magento/WooCommerce/BigCommerce)
3. **Sector Processing**: For each of 31 sectors:
   - Load sector features from master_features
   - Run automated detection for T1/T2 features
   - Capture screenshots and evidence
   - Calculate sector score
4. **Finding Storage**: Save all findings to database
5. **Manual Queue**: T2/T3 features queued for human review
6. **Scoring**: Calculate overall score and grade
7. **Report Generation**: Create JSON and HTML reports

## Manual Review Workflow

For features requiring human review:

1. **Queue Entry**: Finding appears in review queue
2. **Reviewer Assignment**: Auditor claims the finding
3. **Evidence Review**: Check screenshot and structured data
4. **Score Assignment**: Auditor assigns 0-4 score
5. **Sign-Off**: Sector lead confirms all findings reviewed
6. **Report Update**: Final scores updated in report

## API Status Mapping

The audit runner maps detection results to database status:

```typescript
// Access issue statuses that require manual review
const accessIssueStatuses = [
  'blocked', 'no_access', 'timeout', 'rate_limited', 
  'bot_detected', 'dns_error', 'error', 'skipped'
];

// Determine manual_status based on auto_status and tier
if (autoStatus === 'detected' || autoStatus === 'not_detected' || autoStatus === 'partial') {
  manualStatus = requiresHuman ? 'needs_review' : 'scanned';
} else if (autoStatus === 'manual_only' || hasAccessIssue) {
  manualStatus = 'needs_review';
}
```

## Data Model

### master_sectors Table
Stores the 31 sector definitions with metadata.

### master_features Table
Stores all 522 features with:
- `feature_id`: Unique identifier (e.g., CHK-001)
- `sector_id`: Parent sector reference
- `tier`: T1-AUTO, T2-FLAG, or T3-HUMAN
- `detection_method`: How feature is detected
- `scoring_guidance`: Specific scoring criteria

### audit_findings Table
Stores per-audit results with:
- `auto_status`: Automated detection result
- `manual_status`: Human review status
- `score`: Final score (0-10 normalized)
- `max_score`: Maximum possible score (default 10)
- `evidence`: Structured detection data (JSON)
- `screenshot_path`: Path to screenshot file

## Validation Framework

Bradley's validation framework tracks:
- Per-sector review progress
- AI confidence scores for automated detections
- Manual override tracking
- Cross-platform validation (Shopify/Magento/WooCommerce/BigCommerce)

See `sector_validation_sessions` table for implementation details.

---

*Last updated: January 2026*
*Features: 522 across 31 sectors*
*Automation: 51% T1-AUTO, 28% T2-FLAG, 20% T3-HUMAN*
