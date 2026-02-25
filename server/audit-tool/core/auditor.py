"""
Main Auditor Module for eComBlueprint
======================================
Orchestrates all audit checks across 31 sectors with 522 features.
"""

import asyncio
import json
import os
import re
import time
from datetime import datetime
from typing import Dict, List, Optional, Tuple
from urllib.parse import urlparse, urljoin

from config import (
    Config, Colors, SECTOR_NAMES, TECH_CATEGORIES, SELECTORS,
    get_grade, print_progress, print_check_result, print_section
)
from core.browser import BrowserManager, PageAnalyzer
from data.element_definitions import ALL_SECTORS, INDUSTRY_BENCHMARKS


class AuditResult:
    """Container for audit results."""
    
    def __init__(self, feature_id: str, name: str, sector_id: int):
        self.feature_id = feature_id
        self.name = name
        self.sector_id = sector_id
        self.sector_name = ''
        self.passed = False
        self.score = 0.0
        self.max_score = 0.0
        self.tier = 'T1-AUTO'
        self.details = ''
        self.evidence = None
        self.evidence_html = None
        self.screenshot = None
        self.recommendation = None
        self.impact = 'medium'
        self.detected_tools = []
        self.auto_status = 'pending'
        self.found_selector = None
        self.requires_human = False
        self.time_to_implement = 'weeks'
        self.cost = 'medium'
        self.priority_score = 5
        self.priority_category = 'should_do'
    
    def to_dict(self) -> dict:
        return {
            'feature_id': self.feature_id,
            'name': self.name,
            'sector_id': self.sector_id,
            'sector_name': self.sector_name,
            'passed': self.passed,
            'score': self.score,
            'max_score': self.max_score,
            'tier': self.tier,
            'details': self.details,
            'evidence': self.evidence,
            'evidence_html': self.evidence_html,
            'screenshot': self.screenshot,
            'recommendation': self.recommendation,
            'impact': self.impact,
            'time_to_implement': self.time_to_implement,
            'cost': self.cost,
            'priority_score': self.priority_score,
            'priority_category': self.priority_category,
            'detected_tools': self.detected_tools,
            'auto_status': self.auto_status,
            'requires_human': self.requires_human,
            'found_selector': self.found_selector,
        }


class EcomAuditor:
    """Main e-commerce auditor class."""
    
    def __init__(self, config: Config):
        self.config = config
        self.browser = None
        self.page_analyzer = None
        self.results: List[AuditResult] = []
        self.technologies = {}
        self.page_data = {}
        self.start_time = None
        self.priority_data = self._load_priority_data()
        self.features_completed = 0
        self.total_features = 0
    
    def _load_priority_data(self) -> dict:
        """Load priority matrix data for all features."""
        priority_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'priority_matrix.json')
        try:
            with open(priority_path, 'r') as f:
                return json.load(f)
        except:
            return {}
    
    async def audit(self, url: str) -> dict:
        """Run full audit on the given URL."""
        self.start_time = datetime.now()
        self.url = url
        self.domain = urlparse(url).netloc
        
        # Detect region from domain
        self._detect_region()
        
        # Initialize browser
        print(f"\n  {Colors.DIM}Initializing browser...{Colors.RESET}")
        self.browser = BrowserManager(self.config)
        await self.browser.start()
        
        try:
            # Load main page
            print(f"  {Colors.DIM}Loading {url}...{Colors.RESET}")
            page_html = await self.browser.load_page(url)
            
            if not page_html:
                print(f"  {Colors.RED}Failed to load page{Colors.RESET}")
                return None
            
            # Initialize page analyzer
            self.page_analyzer = PageAnalyzer(page_html, url)
            
            # Fetch technology data (BuiltWith API if available)
            print(f"  {Colors.DIM}Detecting technologies...{Colors.RESET}")
            await self._detect_technologies()
            
            # Collect page data
            print(f"  {Colors.DIM}Analyzing page structure...{Colors.RESET}")
            self.page_data = await self._collect_page_data()
            
            # Capture main page screenshot
            self.main_screenshot = None
            if self.browser.page:
                import os
                base_dir = os.path.dirname(os.path.dirname(__file__))
                screenshot_dir = os.path.join(base_dir, 'reports', 'screenshots')
                os.makedirs(screenshot_dir, exist_ok=True)
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                screenshot_filename = f'{self.domain.replace(".", "_")}_{timestamp}.jpg'
                abs_screenshot_path = os.path.join(screenshot_dir, screenshot_filename)
                if await self.browser.take_screenshot(abs_screenshot_path):
                    self.main_screenshot = f'server/audit-tool/reports/screenshots/{screenshot_filename}'
                    print(f"  {Colors.DIM}Screenshot captured{Colors.RESET}")
            
            # Run sector audits
            await self._run_all_sectors()
            
            # Calculate scores
            final_results = self._calculate_final_scores()
            
            return final_results
            
        finally:
            await self.browser.stop()
    
    def _detect_region(self):
        """Detect region from domain TLD."""
        tld = self.domain.split('.')[-1].lower()
        
        # South African domains
        if tld == 'za' or self.domain.endswith('.co.za'):
            self.config.region = 'ZA'
            self.config.currency = 'ZAR'
        elif tld in ['uk', 'co.uk']:
            self.config.region = 'UK'
            self.config.currency = 'GBP'
        elif tld in ['au', 'com.au']:
            self.config.region = 'AU'
            self.config.currency = 'AUD'
        elif tld in ['eu', 'de', 'fr', 'nl', 'be']:
            self.config.region = 'EU'
            self.config.currency = 'EUR'
        else:
            self.config.region = 'US'
            self.config.currency = 'USD'
        
        if self.config.verbose:
            print(f"  {Colors.DIM}Detected region: {self.config.region}{Colors.RESET}")
    
    async def _detect_technologies(self):
        """Detect technologies using BuiltWith API and page analysis."""
        self.technologies = {
            'platform': None,
            'analytics': [],
            'marketing': [],
            'payments': [],
            'cdn': [],
            'other': [],
        }
        
        # Try BuiltWith API first
        if self.config.builtwith_api_key:
            try:
                bw_data = await self._call_builtwith_api()
                if bw_data:
                    self._parse_builtwith_response(bw_data)
            except Exception as e:
                if self.config.verbose:
                    print(f"  {Colors.DIM}BuiltWith API error: {e}{Colors.RESET}")
        
        # Supplement with page analysis
        await self._detect_technologies_from_page()
    
    async def _call_builtwith_api(self) -> Optional[dict]:
        """Call BuiltWith API for technology detection."""
        import aiohttp
        
        api_url = f"https://api.builtwith.com/free1/api.json?KEY={self.config.builtwith_api_key}&LOOKUP={self.domain}"
        
        async with aiohttp.ClientSession() as session:
            async with session.get(api_url, timeout=10) as response:
                if response.status == 200:
                    return await response.json()
        return None
    
    def _parse_builtwith_response(self, data: dict):
        """Parse BuiltWith API response."""
        results = data.get('Results', [])
        if not results:
            return
        
        for result in results:
            paths = result.get('Result', {}).get('Paths', [])
            for path in paths:
                technologies = path.get('Technologies', [])
                for tech in technologies:
                    name = tech.get('Name', '').lower()
                    categories = tech.get('Categories', [])
                    
                    # Categorize the technology
                    self._categorize_technology(name, categories)
    
    def _categorize_technology(self, name: str, categories: list):
        """Categorize a detected technology."""
        name_lower = name.lower()
        
        # Check against our tech categories
        for category, tech_list in TECH_CATEGORIES.items():
            for tech in tech_list:
                if tech in name_lower:
                    if category == 'platform':
                        self.technologies['platform'] = name
                    elif category in ['analytics', 'attribution']:
                        self.technologies['analytics'].append(name)
                    elif category in ['email_marketing', 'sms_marketing', 'popup', 'personalization']:
                        self.technologies['marketing'].append(name)
                    elif category in ['payment', 'bnpl']:
                        self.technologies['payments'].append(name)
                    elif category == 'cdn':
                        self.technologies['cdn'].append(name)
                    else:
                        self.technologies['other'].append(name)
                    return
    
    async def _detect_technologies_from_page(self):
        """Detect technologies from page source analysis."""
        html = self.page_analyzer.html
        
        # Platform detection
        if 'shopify' in html.lower() or 'cdn.shopify.com' in html:
            self.technologies['platform'] = self.technologies['platform'] or 'Shopify'
        elif 'magento' in html.lower():
            self.technologies['platform'] = self.technologies['platform'] or 'Magento'
        elif 'woocommerce' in html.lower() or 'wc-' in html:
            self.technologies['platform'] = self.technologies['platform'] or 'WooCommerce'
        elif 'bigcommerce' in html.lower():
            self.technologies['platform'] = self.technologies['platform'] or 'BigCommerce'
        
        # Script-based detection
        script_patterns = {
            'google analytics': [r'gtag\(', r'google-analytics\.com', r'googletagmanager\.com'],
            'facebook pixel': [r'fbevents\.js', r'connect\.facebook\.net'],
            'klaviyo': [r'klaviyo\.com', r'a\.klaviyo\.com'],
            'hotjar': [r'hotjar\.com', r'static\.hotjar\.com'],
            'clarity': [r'clarity\.ms'],
            'intercom': [r'intercom\.io', r'widget\.intercom\.io'],
            'zendesk': [r'zendesk\.com', r'zdassets\.com'],
            'gorgias': [r'gorgias\.chat'],
            'yotpo': [r'yotpo\.com', r'staticw2\.yotpo\.com'],
            'judge.me': [r'judge\.me'],
            'stamped': [r'stamped\.io'],
            'cloudflare': [r'cloudflare\.com', r'cdnjs\.cloudflare\.com'],
            'stripe': [r'stripe\.com', r'js\.stripe\.com'],
            'paypal': [r'paypal\.com', r'paypalobjects\.com'],
            'klarna': [r'klarna\.com', r'x\.klarnacdn\.net'],
            'afterpay': [r'afterpay\.com', r'static\.afterpay\.com'],
            'affirm': [r'affirm\.com', r'cdn1\.affirm\.com'],
        }
        
        for tech_name, patterns in script_patterns.items():
            for pattern in patterns:
                if re.search(pattern, html, re.IGNORECASE):
                    # Add to appropriate category
                    if 'analytics' in tech_name or 'pixel' in tech_name or 'clarity' in tech_name or 'hotjar' in tech_name:
                        if tech_name not in self.technologies['analytics']:
                            self.technologies['analytics'].append(tech_name)
                    elif any(x in tech_name for x in ['stripe', 'paypal', 'klarna', 'afterpay', 'affirm']):
                        if tech_name not in self.technologies['payments']:
                            self.technologies['payments'].append(tech_name)
                    elif 'cloudflare' in tech_name:
                        if tech_name not in self.technologies['cdn']:
                            self.technologies['cdn'].append(tech_name)
                    else:
                        if tech_name not in self.technologies['marketing']:
                            self.technologies['marketing'].append(tech_name)
                    break
    
    async def _collect_page_data(self) -> dict:
        """Collect various page data for analysis."""
        data = {
            'title': self.page_analyzer.get_title(),
            'meta_description': self.page_analyzer.get_meta_description(),
            'canonical': self.page_analyzer.get_canonical(),
            'h1_tags': self.page_analyzer.get_h1_tags(),
            'images': self.page_analyzer.get_images(),
            'links': self.page_analyzer.get_links(),
            'scripts': self.page_analyzer.get_scripts(),
            'structured_data': self.page_analyzer.get_structured_data(),
            'has_ssl': self.url.startswith('https'),
            'response_headers': await self.browser.get_response_headers(),
        }
        
        # Check for specific elements
        for selector_name, selectors in SELECTORS.items():
            data[f'has_{selector_name}'] = self.page_analyzer.has_any_selector(selectors)
        
        return data
    
    async def _run_all_sectors(self):
        """Run audits for all sectors."""
        total_sectors = len(ALL_SECTORS)
        
        # Count total features first for progress tracking
        self.total_features = 0
        for sector_id, sector_data in ALL_SECTORS.items():
            features = sector_data.get('features', {})
            for feature_id, feature in features.items():
                tier = feature.get('tier', 'T3-HUMAN')
                if self.config.audit_mode == 'quick' and tier != 'T1-AUTO':
                    continue
                if self.config.audit_mode == 'standard' and tier == 'T3-HUMAN':
                    continue
                self.total_features += 1
        
        self.features_completed = 0
        print(f"[PROGRESS] Starting audit with {self.total_features} features", flush=True)
        
        for idx, (sector_id, sector_data) in enumerate(ALL_SECTORS.items()):
            sector_name = sector_data.get('sector_name', f'Sector {sector_id}')
            
            # Check sector filter
            if self.config.sector_filter:
                sector_key = sector_name.lower().replace(' ', '_').replace('&', '').replace('/', '_')
                if not any(f in sector_key for f in self.config.sector_filter):
                    continue
            
            print_progress(idx + 1, total_sectors, f"Auditing:", sector_name)
            
            # Run sector checks
            await self._audit_sector(sector_id, sector_data)
        
        print()  # Newline after progress
    
    async def _audit_sector(self, sector_id: int, sector_data: dict):
        """Audit a single sector."""
        features = sector_data.get('features', {})
        sector_name = sector_data.get('sector_name', f'Sector {sector_id}')
        
        for feature_id, feature in features.items():
            # Check tier filter (quick mode only does T1-AUTO)
            tier = feature.get('tier', 'T3-HUMAN')
            if self.config.audit_mode == 'quick' and tier != 'T1-AUTO':
                continue
            if self.config.audit_mode == 'standard' and tier == 'T3-HUMAN':
                continue
            
            # Create result object
            result = AuditResult(
                feature_id=feature_id,
                name=feature.get('name', 'Unknown'),
                sector_id=sector_id
            )
            result.sector_name = sector_name
            result.tier = tier
            result.max_score = feature.get('scoring', {}).get('max', 0)
            result.impact = feature.get('scoring', {}).get('weight', 'medium')
            
            priority = self.priority_data.get(feature_id, {})
            result.time_to_implement = priority.get('time_to_implement', 'weeks')
            result.cost = priority.get('cost', 'medium')
            result.priority_score = priority.get('priority_score', 5)
            result.priority_category = priority.get('priority_category', 'should_do')
            
            # Run the check
            try:
                await self._run_feature_check(result, feature)
                # Set auto_status using correct enum values: detected/not_detected/partial/error/manual_only
                if tier == 'T3-HUMAN':
                    result.auto_status = 'manual_only'
                elif result.passed:
                    result.auto_status = 'detected'
                else:
                    result.auto_status = 'not_detected'
                
                # Mark T2-FLAG and T3-HUMAN items for human verification
                if tier in ('T2-FLAG', 'T3-HUMAN'):
                    result.requires_human = True
                
                # CAPTURE EVIDENCE SCREENSHOT FOR ALL FINDINGS (passed and failed)
                # Evidence is non-negotiable - every finding needs visual proof
                if self.browser.page:
                    try:
                        import os
                        # Use relative path from project root for portability
                        base_dir = os.path.dirname(os.path.dirname(__file__))
                        screenshot_dir = os.path.join(base_dir, 'reports', 'screenshots')
                        os.makedirs(screenshot_dir, exist_ok=True)
                        
                        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                        filename = f'{self.domain.replace(".", "_")}_{feature_id}_{timestamp}.jpg'
                        abs_screenshot_path = os.path.join(screenshot_dir, filename)
                        # Store relative path in result for portability
                        rel_screenshot_path = f'server/audit-tool/reports/screenshots/{filename}'
                        
                        # Try to get element bounds for annotated screenshot if selector available and item passed
                        if result.passed and result.found_selector:
                            bounds = await self.browser.get_element_bounds(result.found_selector)
                            if bounds:
                                # Green for passed items
                                annotations = [{
                                    'bounds': bounds,
                                    'color': (0, 255, 0),  # Green circle for detected element
                                    'type': 'circle',
                                    'label': result.name
                                }]
                                
                                if await self.browser.take_annotated_screenshot(abs_screenshot_path, annotations):
                                    result.screenshot = rel_screenshot_path
                        
                        # Capture plain screenshot if no annotated screenshot captured
                        # This provides evidence for admin to manually review (especially for failed items)
                        if not result.screenshot:
                            if await self.browser.take_screenshot(abs_screenshot_path, full_page=False):
                                result.screenshot = rel_screenshot_path
                        
                        # Ensure text evidence is captured if not already set
                        if not result.evidence and result.details:
                            result.evidence = result.details
                    except Exception as screenshot_error:
                        if self.config.verbose:
                            print(f"    {Colors.DIM}Could not capture screenshot: {screenshot_error}{Colors.RESET}")
                                
            except Exception as e:
                result.details = f"Check failed: {str(e)}"
                result.auto_status = 'error'
                if self.config.verbose:
                    print(f"    {Colors.RED}Error checking {feature_id}: {e}{Colors.RESET}")
            
            self.results.append(result)
            
            # Emit progress for real-time updates
            self.features_completed += 1
            status = "passed" if result.passed else "failed"
            has_evidence = "yes" if result.screenshot or result.evidence else "no"
            print(f"[PROGRESS] {self.features_completed}/{self.total_features} | {feature_id} | {status} | evidence:{has_evidence}", flush=True)
    
    async def _run_feature_check(self, result: AuditResult, feature: dict):
        """Run a single feature check."""
        detection = feature.get('detection_method', {})
        detection_type = detection.get('type', 'manual')
        
        # Route to appropriate check method
        if detection_type == 'builtwith':
            self._check_via_builtwith(result, feature)
        elif detection_type == 'builtwith + scraper':
            self._check_via_builtwith_and_scraper(result, feature)
        elif detection_type == 'scraper':
            self._check_via_scraper(result, feature)
        elif detection_type == 'file_fetch':
            await self._check_via_file_fetch(result, feature)
        elif detection_type == 'api':
            await self._check_via_api(result, feature)
        elif detection_type == 'technical':
            self._check_technical(result, feature)
        elif detection_type == 'viewport_test':
            await self._check_viewport(result, feature)
        elif detection_type == 'behavioral_test':
            await self._check_behavioral(result, feature)
        elif detection_type == 'page_analysis':
            self._check_page_analysis(result, feature)
        else:
            # Manual check - flag for review
            result.details = "Requires manual verification"
            result.score = result.max_score * 0.5  # Assume average
            result.evidence = {
                'method': 'manual_review',
                'detection_type': detection_type,
                'reason': 'No automated detection method available',
                'tier': feature.get('tier', 'T3-HUMAN'),
                'url': self.url,
                'timestamp': time.time()
            }
    
    def _check_via_builtwith(self, result: AuditResult, feature: dict):
        """Check using BuiltWith detected technologies."""
        detection = feature.get('detection_method', {})
        tech_list = detection.get('technologies', [])
        
        # Check if any technology is detected
        all_detected = []
        all_detected_details = {}
        for category, tech_list_item in self.technologies.items():
            if isinstance(tech_list_item, list):
                for t in tech_list_item:
                    all_detected.append(t.lower())
                    all_detected_details[t.lower()] = {'name': t, 'category': category}
            elif tech_list_item:
                all_detected.append(tech_list_item.lower())
                all_detected_details[tech_list_item.lower()] = {'name': tech_list_item, 'category': category}
        
        found = []
        found_details = []
        for tech in tech_list:
            for detected in all_detected:
                if tech.lower() in detected:
                    found.append(tech)
                    details = all_detected_details.get(detected, {})
                    found_details.append({
                        'technology': tech,
                        'detected_as': detected,
                        'category': details.get('category', 'unknown')
                    })
                    break
        
        if found:
            result.passed = True
            result.score = result.max_score
            result.detected_tools = found
            result.details = f"Detected: {', '.join(found)}"
            # Structured evidence with full technology details
            result.evidence = {
                'method': 'builtwith',
                'searched_for': tech_list,
                'found': found_details,
                'all_technologies': dict(self.technologies),
                'timestamp': time.time()
            }
        else:
            result.passed = False
            result.score = 0
            result.recommendation = feature.get('best_tools', [])
            result.evidence = {
                'method': 'builtwith',
                'searched_for': tech_list,
                'found': [],
                'all_technologies': dict(self.technologies),
                'timestamp': time.time()
            }
    
    def _check_via_builtwith_and_scraper(self, result: AuditResult, feature: dict):
        """Check using both BuiltWith and DOM scraping."""
        detection = feature.get('detection_method', {})
        selectors = detection.get('selectors', [])
        text_patterns = detection.get('text_patterns', [])
        tech_list = detection.get('technologies', [])
        
        # First try BuiltWith
        self._check_via_builtwith(result, feature)
        
        # If found via BuiltWith, return early (evidence already set)
        if result.passed:
            return
        
        # Try scraping - check selectors
        if selectors:
            found_selector = self.page_analyzer.find_selector(selectors)
            if found_selector:
                result.passed = True
                result.score = result.max_score
                result.details = "Detected via page elements"
                result.found_selector = found_selector
                result.evidence = {
                    'method': 'scraper',
                    'detection_type': 'selector',
                    'selector': found_selector,
                    'html_snippet': self.page_analyzer.get_element_html(found_selector),
                    'url': self.url,
                    'timestamp': time.time()
                }
                return
        
        # Check text patterns
        if text_patterns:
            html_lower = self.page_analyzer.html.lower()
            for pattern in text_patterns:
                if pattern.lower() in html_lower:
                    result.passed = True
                    result.score = result.max_score
                    result.details = f"Detected text pattern: {pattern}"
                    idx = html_lower.find(pattern.lower())
                    start = max(0, idx - 100)
                    end = min(len(self.page_analyzer.html), idx + len(pattern) + 100)
                    result.evidence = {
                        'method': 'scraper',
                        'detection_type': 'text_pattern',
                        'pattern': pattern,
                        'context': self.page_analyzer.html[start:end],
                        'url': self.url,
                        'timestamp': time.time()
                    }
                    return
        
        # Both methods failed - ensure we have evidence documenting what was tried
        result.passed = False
        result.score = 0
        result.evidence = {
            'method': 'builtwith_and_scraper',
            'detection_type': 'combined_failure',
            'technologies_searched': tech_list,
            'selectors_tried': selectors,
            'text_patterns_tried': text_patterns,
            'all_technologies': dict(self.technologies) if self.technologies else {},
            'url': self.url,
            'timestamp': time.time()
        }
    
    def _check_via_scraper(self, result: AuditResult, feature: dict):
        """Check using DOM scraping only."""
        detection = feature.get('detection_method', {})
        selectors = detection.get('selectors', [])
        patterns = detection.get('patterns', detection.get('text_patterns', []))
        
        # Check selectors
        if selectors:
            found_selector = self.page_analyzer.find_selector(selectors)
            if found_selector:
                result.passed = True
                result.score = result.max_score
                result.details = f"Found element: {found_selector}"
                # Store selector for potential screenshot annotation
                result.found_selector = found_selector
                # Capture structured evidence with HTML snippet
                html_snippet = self.page_analyzer.get_element_html(found_selector)
                result.evidence = {
                    'method': 'scraper',
                    'detection_type': 'selector',
                    'selector': found_selector,
                    'selectors_tried': selectors,
                    'html_snippet': html_snippet[:1000] if html_snippet and len(html_snippet) > 1000 else html_snippet,
                    'url': self.url,
                    'timestamp': time.time()
                }
                return
        
        # Check text patterns
        if patterns:
            html_lower = self.page_analyzer.html.lower()
            for pattern in patterns:
                if pattern.lower() in html_lower:
                    result.passed = True
                    result.score = result.max_score
                    result.details = f"Found pattern: {pattern}"
                    # Capture evidence - surrounding context
                    idx = html_lower.find(pattern.lower())
                    start = max(0, idx - 100)
                    end = min(len(self.page_analyzer.html), idx + len(pattern) + 100)
                    context = self.page_analyzer.html[start:end]
                    result.evidence = {
                        'method': 'scraper',
                        'detection_type': 'text_pattern',
                        'pattern': pattern,
                        'patterns_tried': patterns,
                        'context': context,
                        'url': self.url,
                        'timestamp': time.time()
                    }
                    return
        
        result.passed = False
        result.score = 0
        result.evidence = {
            'method': 'scraper',
            'detection_type': 'none',
            'selectors_tried': selectors,
            'patterns_tried': patterns,
            'url': self.url,
            'timestamp': time.time()
        }
    
    async def _check_via_file_fetch(self, result: AuditResult, feature: dict):
        """Check by fetching a specific file (robots.txt, sitemap.xml, etc)."""
        detection = feature.get('detection_method', {})
        file_path = detection.get('url', '')
        
        if not file_path:
            result.evidence = {
                'method': 'file_fetch',
                'error': 'No file path specified',
                'url': self.url,
                'timestamp': time.time()
            }
            return
        
        full_url = urljoin(self.url, file_path)
        
        try:
            content = await self.browser.fetch_url(full_url)
            if content:
                result.passed = True
                result.score = result.max_score
                result.details = f"File found: {file_path}"
                
                # Capture structured evidence with file content
                result.evidence = {
                    'method': 'file_fetch',
                    'file_path': file_path,
                    'file_url': full_url,
                    'raw_value': content[:2000] if len(content) > 2000 else content,
                    'content_length': len(content),
                    'truncated': len(content) > 2000,
                    'url': self.url,
                    'timestamp': time.time()
                }
                
                # Navigate to the file URL and take a screenshot
                try:
                    await self.browser.page.goto(full_url, wait_until='domcontentloaded', timeout=15000)
                    await asyncio.sleep(0.5)
                    
                    base_dir = os.path.dirname(os.path.dirname(__file__))
                    screenshot_dir = os.path.join(base_dir, 'reports', 'screenshots')
                    os.makedirs(screenshot_dir, exist_ok=True)
                    screenshot_filename = f"{self.domain.replace('.', '_')}_{feature.get('feature_id', 'file')}_{int(time.time())}.jpg"
                    abs_screenshot_path = os.path.join(screenshot_dir, screenshot_filename)
                    if await self.browser.take_screenshot(abs_screenshot_path, full_page=True):
                        result.screenshot = f'server/audit-tool/reports/screenshots/{screenshot_filename}'
                    
                    await self.browser.page.goto(self.url, wait_until='domcontentloaded', timeout=30000)
                except Exception as nav_err:
                    result.details += f" (screenshot failed: {nav_err})"
                
                # Additional validation for sitemaps
                if 'sitemap' in file_path and '<?xml' not in content:
                    result.score = result.max_score * 0.5
                    result.details = "Sitemap exists but may have issues"
                    result.evidence['validation_issue'] = 'Missing XML declaration'
            else:
                result.passed = False
                result.score = 0
                result.details = f"File not found: {file_path}"
                result.evidence = {
                    'method': 'file_fetch',
                    'file_path': file_path,
                    'file_url': full_url,
                    'raw_value': None,
                    'found': False,
                    'url': self.url,
                    'timestamp': time.time()
                }
        except Exception as e:
            result.details = f"Error checking {file_path}: {e}"
            result.evidence = {
                'method': 'file_fetch',
                'file_path': file_path,
                'file_url': full_url,
                'error': str(e),
                'url': self.url,
                'timestamp': time.time()
            }
    
    async def _check_via_api(self, result: AuditResult, feature: dict):
        """Check using external API (PageSpeed, etc)."""
        detection = feature.get('detection_method', {})
        api_source = detection.get('source', '')
        
        if 'pagespeed' in api_source.lower() or 'page_speed' in api_source.lower() or 'lighthouse' in api_source.lower():
            await self._check_pagespeed(result, feature)
        else:
            result.details = "API check not implemented"
            result.evidence = {
                'method': 'api',
                'api_source': api_source,
                'reason': f'API source "{api_source}" not supported',
                'url': self.url,
                'timestamp': time.time()
            }
    
    async def _check_pagespeed(self, result: AuditResult, feature: dict):
        """Check PageSpeed Insights metrics."""
        import aiohttp
        
        api_key = self.config.pagespeed_api_key or ''
        strategy = 'mobile'  # or 'desktop'
        
        api_url = f"https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url={self.url}&strategy={strategy}"
        if api_key:
            api_url += f"&key={api_key}"
        
        try:
            timeout = aiohttp.ClientTimeout(total=120)  # 2 minutes for complex sites
            async with aiohttp.ClientSession(timeout=timeout) as session:
                async with session.get(api_url) as response:
                    if response.status == 200:
                        data = await response.json()
                        
                        # Extract Core Web Vitals
                        lighthouse = data.get('lighthouseResult', {})
                        audits = lighthouse.get('audits', {})
                        categories = lighthouse.get('categories', {})
                        
                        # Get specific metric based on feature
                        metric_map = {
                            'LCP': 'largest-contentful-paint',
                            'INP': 'interactive',  # Closest proxy
                            'CLS': 'cumulative-layout-shift',
                            'FCP': 'first-contentful-paint',
                            'TTFB': 'server-response-time',
                            'TBT': 'total-blocking-time',
                        }
                        
                        feature_name = feature.get('name', '')
                        for metric_key, audit_key in metric_map.items():
                            if metric_key in feature_name:
                                audit = audits.get(audit_key, {})
                                score = audit.get('score', 0) or 0
                                display_value = audit.get('displayValue', 'N/A')
                                numeric_value = audit.get('numericValue', 0)
                                
                                result.passed = score >= 0.75
                                result.score = result.max_score * score
                                result.details = f"{metric_key}: {display_value}"
                                # Structured evidence with full metric data
                                result.evidence = {
                                    'method': 'pagespeed_api',
                                    'metric': metric_key,
                                    'audit_key': audit_key,
                                    'score': score,
                                    'display_value': display_value,
                                    'numeric_value': numeric_value,
                                    'strategy': strategy,
                                    'url': self.url,
                                    'performance_score': categories.get('performance', {}).get('score', 0),
                                    'timestamp': time.time()
                                }
                                return
                        
                        # Default: use overall performance score
                        perf_score = categories.get('performance', {}).get('score', 0) or 0
                        result.passed = perf_score >= 0.75
                        result.score = result.max_score * perf_score
                        result.details = f"Performance score: {perf_score * 100:.0f}%"
                        result.evidence = {
                            'method': 'pagespeed_api',
                            'metric': 'overall_performance',
                            'score': perf_score,
                            'strategy': strategy,
                            'url': self.url,
                            'categories': {k: v.get('score', 0) for k, v in categories.items()},
                            'timestamp': time.time()
                        }
                    else:
                        result.details = f"PageSpeed API error: {response.status}"
                        result.evidence = {
                            'method': 'pagespeed_api',
                            'error': f"HTTP {response.status}",
                            'url': self.url,
                            'timestamp': time.time()
                        }
        except Exception as e:
            result.details = f"PageSpeed check failed: {e}"
            result.evidence = {
                'method': 'pagespeed_api',
                'error': str(e),
                'url': self.url,
                'timestamp': time.time()
            }
    
    def _check_technical(self, result: AuditResult, feature: dict):
        """Technical infrastructure checks."""
        detection = feature.get('detection_method', {})
        check_type = detection.get('check', '')
        headers = self.page_data.get('response_headers', {})
        
        if 'https' in check_type.lower() or 'ssl' in check_type.lower():
            result.passed = self.page_data.get('has_ssl', False)
            result.score = result.max_score if result.passed else 0
            result.details = "HTTPS enabled" if result.passed else "HTTPS not enabled"
            result.evidence = {
                'method': 'technical',
                'check_type': 'ssl',
                'has_ssl': result.passed,
                'url': self.url,
                'protocol': self.url.split('://')[0] if '://' in self.url else 'unknown',
                'timestamp': time.time()
            }
        
        elif 'http/2' in check_type.lower() or 'http/3' in check_type.lower():
            # Check response headers for protocol
            protocol = headers.get(':status') or headers.get('protocol', 'unknown')
            result.details = "HTTP protocol check requires advanced detection"
            result.evidence = {
                'method': 'technical',
                'check_type': 'http_protocol',
                'detected_protocol': protocol,
                'headers': dict(headers) if headers else {},
                'url': self.url,
                'timestamp': time.time()
            }
        
        elif 'gzip' in check_type.lower() or 'brotli' in check_type.lower():
            content_encoding = headers.get('content-encoding', '').lower()
            result.passed = 'gzip' in content_encoding or 'br' in content_encoding
            result.score = result.max_score if result.passed else 0
            result.details = f"Compression: {content_encoding or 'none detected'}"
            result.evidence = {
                'method': 'technical',
                'check_type': 'compression',
                'content_encoding': content_encoding or 'none',
                'compression_type': 'brotli' if 'br' in content_encoding else ('gzip' if 'gzip' in content_encoding else 'none'),
                'url': self.url,
                'timestamp': time.time()
            }
        else:
            result.evidence = {
                'method': 'technical',
                'check_type': check_type,
                'headers': dict(headers) if headers else {},
                'url': self.url,
                'timestamp': time.time()
            }
    
    async def _check_viewport(self, result: AuditResult, feature: dict):
        """Check mobile viewport compatibility."""
        html = self.page_analyzer.html
        
        has_viewport = 'viewport' in html.lower() and 'width=device-width' in html.lower()
        
        result.passed = has_viewport
        result.score = result.max_score if result.passed else 0
        result.details = "Viewport meta tag configured" if result.passed else "Missing viewport configuration"
        
        # Capture viewport meta tag as evidence
        viewport_tag = None
        if has_viewport:
            viewport_match = re.search(r'<meta[^>]*viewport[^>]*>', html, re.IGNORECASE)
            if viewport_match:
                viewport_tag = viewport_match.group(0)
        
        result.evidence = {
            'method': 'viewport_test',
            'has_viewport_meta': has_viewport,
            'viewport_tag': viewport_tag,
            'has_width_device_width': 'width=device-width' in html.lower() if html else False,
            'url': self.url,
            'timestamp': time.time()
        }
        
        # Take mobile viewport screenshot
        try:
            base_dir = os.path.dirname(os.path.dirname(__file__))
            screenshot_dir = os.path.join(base_dir, 'reports', 'screenshots')
            os.makedirs(screenshot_dir, exist_ok=True)
            
            # Set mobile viewport
            await self.browser.page.set_viewport_size({'width': 375, 'height': 812})
            await asyncio.sleep(0.3)
            
            screenshot_filename = f"{self.domain.replace('.', '_')}_{feature.get('feature_id', 'viewport')}_mobile_{int(time.time())}.jpg"
            abs_screenshot_path = os.path.join(screenshot_dir, screenshot_filename)
            if await self.browser.take_screenshot(abs_screenshot_path, full_page=False):
                result.screenshot = f'server/audit-tool/reports/screenshots/{screenshot_filename}'
            
            # Reset to desktop viewport
            await self.browser.page.set_viewport_size({'width': 1280, 'height': 800})
        except Exception as e:
            result.details += f" (mobile screenshot failed: {e})"
    
    async def _check_behavioral(self, result: AuditResult, feature: dict):
        """Check behavioral elements (popups, exit intent, etc)."""
        detection = feature.get('detection_method', {})
        check_desc = detection.get('check', '')
        
        # For behavioral checks, we look for the scripts/elements that would trigger them
        if 'popup' in check_desc.lower() or 'exit' in check_desc.lower():
            # Check for popup tools
            popup_detected = False
            detected_evidence = []
            detected_tools = []
            for tech in self.technologies.get('marketing', []):
                if any(x in tech.lower() for x in ['privy', 'justuno', 'optinmonster', 'wheelio', 'popup']):
                    popup_detected = True
                    result.detected_tools.append(tech)
                    detected_tools.append(tech)
                    detected_evidence.append({'type': 'technology', 'name': tech})
            
            # Also check DOM
            if self.page_data.get('has_popup', False):
                popup_detected = True
                detected_evidence.append({'type': 'dom_element', 'name': 'popup element'})
            
            result.passed = popup_detected
            result.score = result.max_score if result.passed else 0
            result.details = "Popup functionality detected" if result.passed else "No popup tools detected"
            result.evidence = {
                'method': 'behavioral_test',
                'check_type': check_desc,
                'popup_detected': popup_detected,
                'detected_tools': detected_tools,
                'detected_evidence': detected_evidence,
                'marketing_technologies': self.technologies.get('marketing', []),
                'url': self.url,
                'timestamp': time.time()
            }
        else:
            result.evidence = {
                'method': 'behavioral_test',
                'check_type': check_desc,
                'url': self.url,
                'timestamp': time.time()
            }
    
    def _check_page_analysis(self, result: AuditResult, feature: dict):
        """Deep page content analysis."""
        detection = feature.get('detection_method', {})
        indicators = detection.get('indicators', [])
        
        found_indicators = []
        indicator_contexts = []
        html_lower = self.page_analyzer.html.lower()
        
        for indicator in indicators:
            if indicator.lower() in html_lower:
                found_indicators.append(indicator)
                # Capture context around found indicator
                idx = html_lower.find(indicator.lower())
                start = max(0, idx - 50)
                end = min(len(self.page_analyzer.html), idx + len(indicator) + 50)
                indicator_contexts.append({
                    'indicator': indicator,
                    'context': self.page_analyzer.html[start:end]
                })
        
        coverage = len(found_indicators) / len(indicators) if indicators else 0
        
        if found_indicators:
            result.passed = True
            result.score = result.max_score * coverage
            result.details = f"Found: {', '.join(found_indicators)}"
        else:
            result.passed = False
            result.score = 0
            result.details = "No indicators found"
        
        result.evidence = {
            'method': 'page_analysis',
            'indicators_searched': indicators,
            'indicators_found': found_indicators,
            'indicator_contexts': indicator_contexts[:5],  # Limit to 5 for readability
            'coverage': coverage,
            'coverage_percent': f"{coverage * 100:.1f}%",
            'url': self.url,
            'timestamp': time.time()
        }
    
    def _calculate_final_scores(self) -> dict:
        """Calculate final scores and generate summary."""
        sector_scores = {}
        sector_max_scores = {}
        
        # Calculate per-sector scores
        for result in self.results:
            sector_name = SECTOR_NAMES.get(result.sector_id, f'Sector {result.sector_id}')
            
            if sector_name not in sector_scores:
                sector_scores[sector_name] = 0
                sector_max_scores[sector_name] = 0
            
            sector_scores[sector_name] += result.score
            sector_max_scores[sector_name] += result.max_score
        
        # Calculate percentages
        sector_percentages = {}
        for sector_name in sector_scores:
            max_score = sector_max_scores[sector_name]
            if max_score > 0:
                sector_percentages[sector_name] = round((sector_scores[sector_name] / max_score) * 100)
            else:
                sector_percentages[sector_name] = 0
        
        # Calculate weighted overall score
        total_weighted_score = 0
        total_weight = 0
        
        for sector_name, percentage in sector_percentages.items():
            # Find sector weight
            weight = 1.0
            for sector_id, name in SECTOR_NAMES.items():
                if name == sector_name:
                    weight = ALL_SECTORS.get(sector_id, {}).get('sector_weight', 1.0)
                    break
            
            total_weighted_score += percentage * weight
            total_weight += weight
        
        overall_score = total_weighted_score / total_weight if total_weight > 0 else 0
        grade, grade_desc = get_grade(overall_score)
        
        # Count issues
        critical_issues = sum(1 for r in self.results if not r.passed and r.impact == 'critical')
        warning_issues = sum(1 for r in self.results if not r.passed and r.impact in ['high', 'medium'])
        
        # Generate recommendations
        recommendations = self._generate_recommendations()
        
        failed_results = [r for r in self.results if not r.passed]
        quick_wins = [r.to_dict() for r in failed_results if r.priority_category == 'quick_win']
        should_do = [r.to_dict() for r in failed_results if r.priority_category == 'should_do']
        strategic = [r.to_dict() for r in failed_results if r.priority_category == 'strategic']
        backlog = [r.to_dict() for r in failed_results if r.priority_category == 'backlog']
        
        radar_chart_data = [
            {'sector': sector_name, 'score': round(sector_percentages[sector_name], 1)}
            for sector_name in sorted(sector_percentages.keys())
        ]
        
        return {
            'url': self.url,
            'domain': self.domain,
            'region': self.config.region,
            'audit_date': datetime.now().isoformat(),
            'audit_mode': self.config.audit_mode,
            'platform': self.technologies.get('platform', 'Unknown'),
            'overall_score': overall_score,
            'grade': grade,
            'grade_description': grade_desc,
            'features_checked': len(self.results),
            'features_passed': sum(1 for r in self.results if r.passed),
            'issues_critical': critical_issues,
            'issues_warning': warning_issues,
            'sector_scores': sector_percentages,
            'sector_details': {
                sector_name: {
                    'score': sector_scores[sector_name],
                    'max_score': sector_max_scores[sector_name],
                    'percentage': sector_percentages[sector_name],
                }
                for sector_name in sector_scores
            },
            'radar_chart_data': radar_chart_data,
            'priority_segmentation': {
                'quick_wins': quick_wins,
                'should_do': should_do,
                'strategic': strategic,
                'backlog': backlog,
                'summary': {
                    'quick_wins_count': len(quick_wins),
                    'should_do_count': len(should_do),
                    'strategic_count': len(strategic),
                    'backlog_count': len(backlog),
                }
            },
            'technologies': self.technologies,
            'results': [r.to_dict() for r in self.results],
            'findings': [r.to_dict() for r in self.results],
            'main_screenshot': getattr(self, 'main_screenshot', None),
            'top_recommendations': recommendations[:10],
            'all_recommendations': recommendations,
            'industry_benchmarks': INDUSTRY_BENCHMARKS,
        }
    
    def _generate_recommendations(self) -> list:
        """Generate prioritized recommendations from failed checks."""
        recommendations = []
        
        for result in self.results:
            if not result.passed:
                # Get feature data
                feature = None
                for sector_data in ALL_SECTORS.values():
                    features = sector_data.get('features', {})
                    if result.feature_id in features:
                        feature = features[result.feature_id]
                        break
                
                if not feature:
                    continue
                
                # Build recommendation
                rec = {
                    'feature_id': result.feature_id,
                    'title': result.name,
                    'sector': SECTOR_NAMES.get(result.sector_id, 'Unknown'),
                    'impact': result.impact,
                    'description': feature.get('why_it_matters', feature.get('definition', '')),
                    'expected_impact': feature.get('expected_impact', {}),
                    'best_tools': feature.get('best_tools', []),
                    'benchmark': feature.get('typical_benchmark', {}),
                    'priority_score': self._calculate_priority(result, feature),
                }
                recommendations.append(rec)
        
        # Sort by priority
        recommendations.sort(key=lambda x: x['priority_score'], reverse=True)
        
        return recommendations
    
    def _calculate_priority(self, result: AuditResult, feature: dict) -> float:
        """Calculate recommendation priority score."""
        # Base score on impact level
        impact_scores = {
            'critical': 100,
            'high': 75,
            'medium': 50,
            'low': 25,
        }
        score = impact_scores.get(result.impact, 50)
        
        # Boost for high max_score features
        score += result.max_score * 2
        
        # Boost based on expected impact
        expected = feature.get('expected_impact', {})
        if 'conversion' in str(expected).lower():
            score += 20
        if 'revenue' in str(expected).lower():
            score += 25
        
        return score
