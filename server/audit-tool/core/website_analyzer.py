"""
Website Analyzer
Combines browser automation with code scanning to perform comprehensive website analysis.
"""

import asyncio
import json
from typing import Dict, List, Optional, Any
from dataclasses import dataclass, asdict

from .code_scanner import CodeScanner, ScanResult, create_scanner


@dataclass
class AnalysisRequest:
    """Request to analyze a website."""
    url: str
    scan_depth: str = "full"  # quick, standard, full
    include_subpages: bool = False
    max_pages: int = 10


@dataclass
class AnalysisResult:
    """Complete analysis result."""
    request: AnalysisRequest
    main_page: ScanResult
    subpages: List[ScanResult] = None
    summary: Dict[str, Any] = None
    
    def __post_init__(self):
        if self.subpages is None:
            self.subpages = []
        if self.summary is None:
            self.summary = {}
    
    def to_dict(self) -> Dict:
        return {
            "request": asdict(self.request),
            "main_page": self.main_page.to_dict(),
            "subpages": [p.to_dict() for p in self.subpages],
            "summary": self.summary,
        }
    
    def to_json(self) -> str:
        return json.dumps(self.to_dict(), indent=2)


class WebsiteAnalyzer:
    """
    Performs comprehensive website analysis combining browser automation 
    and code scanning.
    """
    
    def __init__(self, browser=None):
        """
        Initialize the analyzer.
        
        Args:
            browser: Browser instance for page navigation
        """
        self.browser = browser
        self.scanner = create_scanner(browser)
    
    async def analyze(self, request: AnalysisRequest) -> AnalysisResult:
        """
        Analyze a website based on the request parameters.
        
        Args:
            request: The analysis request
            
        Returns:
            Complete analysis result
        """
        # If no browser, do a basic analysis with requests
        if self.browser is None:
            return await self._analyze_basic(request)
        
        return await self._analyze_with_browser(request)
    
    async def _analyze_basic(self, request: AnalysisRequest) -> AnalysisResult:
        """Perform basic analysis without browser automation."""
        import urllib.request
        import ssl
        
        # Fetch the page
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        
        req = urllib.request.Request(request.url, headers=headers)
        
        try:
            with urllib.request.urlopen(req, context=ctx, timeout=30) as response:
                html = response.read().decode('utf-8', errors='ignore')
                response_headers = dict(response.headers)
        except Exception as e:
            # Return empty result on error
            from .code_scanner import PlatformDetection, ThemeInfo
            return AnalysisResult(
                request=request,
                main_page=ScanResult(
                    url=request.url,
                    platform=PlatformDetection(platform="error", confidence=0, indicators=[str(e)]),
                    theme=ThemeInfo(),
                    tech_stack=[],
                    apps=[],
                    code_issues=[],
                    raw_data={"error": str(e)}
                ),
                summary={"error": str(e)}
            )
        
        # Extract script URLs from HTML
        import re
        script_pattern = r'<script[^>]*src\s*=\s*["\']([^"\']+)["\']'
        script_urls = re.findall(script_pattern, html, re.IGNORECASE)
        
        # Also capture inline script content
        inline_scripts = re.findall(r'<script[^>]*>([^<]+)</script>', html, re.IGNORECASE)
        
        # Scan the page
        main_page_result = await self.scanner.scan_url(
            url=request.url,
            html=html,
            headers=response_headers,
            scripts=script_urls + inline_scripts
        )
        
        # Generate summary
        summary = self._generate_summary(main_page_result)
        
        return AnalysisResult(
            request=request,
            main_page=main_page_result,
            summary=summary
        )
    
    async def _analyze_with_browser(self, request: AnalysisRequest) -> AnalysisResult:
        """Perform analysis with browser automation for full JS rendering."""
        page = None
        
        try:
            page = await self.browser.new_page()
            
            # Navigate to the URL
            await page.goto(request.url, wait_until='networkidle', timeout=60000)
            
            # Wait for dynamic content
            await asyncio.sleep(2)
            
            # Get rendered HTML
            html = await page.content()
            
            # Get all script sources
            script_elements = await page.query_selector_all('script[src]')
            script_urls = []
            for script in script_elements:
                src = await script.get_attribute('src')
                if src:
                    script_urls.append(src)
            
            # Get inline scripts
            inline_scripts = await page.evaluate('''
                () => Array.from(document.querySelectorAll('script:not([src])'))
                    .map(s => s.textContent || '')
            ''')
            
            # Get cookies
            cookies = await page.context.cookies()
            
            # Get response headers if available
            headers = {}
            
            # Scan the page
            main_page_result = await self.scanner.scan_url(
                url=request.url,
                html=html,
                headers=headers,
                scripts=script_urls + inline_scripts,
                cookies=cookies
            )
            
            # Scan subpages if requested
            subpages = []
            if request.include_subpages and request.scan_depth != "quick":
                subpage_urls = await self._find_internal_links(page, request.url, request.max_pages)
                for subpage_url in subpage_urls[:request.max_pages]:
                    try:
                        subpage_result = await self._scan_subpage(page, subpage_url)
                        subpages.append(subpage_result)
                    except Exception:
                        pass  # Skip failed subpages
            
            # Generate summary
            summary = self._generate_summary(main_page_result, subpages)
            
            return AnalysisResult(
                request=request,
                main_page=main_page_result,
                subpages=subpages,
                summary=summary
            )
            
        finally:
            if page:
                await page.close()
    
    async def _find_internal_links(self, page, base_url: str, max_links: int) -> List[str]:
        """Find internal links on the page."""
        from urllib.parse import urlparse, urljoin
        
        base_domain = urlparse(base_url).netloc
        
        links = await page.evaluate('''
            () => Array.from(document.querySelectorAll('a[href]'))
                .map(a => a.href)
                .filter(href => href.startsWith('http'))
        ''')
        
        internal_links = []
        seen = set()
        
        for link in links:
            parsed = urlparse(link)
            if parsed.netloc == base_domain and link not in seen:
                seen.add(link)
                internal_links.append(link)
                if len(internal_links) >= max_links:
                    break
        
        return internal_links
    
    async def _scan_subpage(self, page, url: str) -> ScanResult:
        """Scan a subpage."""
        await page.goto(url, wait_until='networkidle', timeout=30000)
        await asyncio.sleep(1)
        
        html = await page.content()
        
        script_elements = await page.query_selector_all('script[src]')
        script_urls = []
        for script in script_elements:
            src = await script.get_attribute('src')
            if src:
                script_urls.append(src)
        
        inline_scripts = await page.evaluate('''
            () => Array.from(document.querySelectorAll('script:not([src])'))
                .map(s => s.textContent || '')
        ''')
        
        return await self.scanner.scan_url(
            url=url,
            html=html,
            headers={},
            scripts=script_urls + inline_scripts
        )
    
    def _generate_summary(self, main_page: ScanResult, 
                          subpages: List[ScanResult] = None) -> Dict[str, Any]:
        """Generate a summary of the analysis."""
        subpages = subpages or []
        
        # Count issues by severity
        all_issues = main_page.code_issues + [
            issue for page in subpages for issue in page.code_issues
        ]
        
        issues_by_severity = {
            "critical": 0,
            "high": 0,
            "medium": 0,
            "low": 0
        }
        
        issues_by_category = {}
        
        for issue in all_issues:
            issues_by_severity[issue.severity] = issues_by_severity.get(issue.severity, 0) + 1
            issues_by_category[issue.category] = issues_by_category.get(issue.category, 0) + 1
        
        # Tech stack summary
        all_tech = main_page.tech_stack + [
            tech for page in subpages for tech in page.tech_stack
        ]
        unique_tech = list({t.name: t for t in all_tech}.values())
        
        tech_by_category = {}
        for tech in unique_tech:
            if tech.category not in tech_by_category:
                tech_by_category[tech.category] = []
            tech_by_category[tech.category].append(tech.name)
        
        # Apps summary
        all_apps = main_page.apps + [
            app for page in subpages for app in page.apps
        ]
        unique_apps = list({a.name: a for a in all_apps}.values())
        
        return {
            "platform": main_page.platform.platform,
            "platform_confidence": main_page.platform.confidence,
            "platform_tier": main_page.platform.plan_tier,
            "theme_name": main_page.theme.name,
            "theme_is_custom": main_page.theme.is_custom,
            "pages_scanned": 1 + len(subpages),
            "tech_stack_count": len(unique_tech),
            "tech_by_category": tech_by_category,
            "apps_detected": len(unique_apps),
            "apps_list": [a.name for a in unique_apps],
            "total_issues": len(all_issues),
            "issues_by_severity": issues_by_severity,
            "issues_by_category": issues_by_category,
            "health_score": self._calculate_health_score(issues_by_severity),
        }
    
    def _calculate_health_score(self, issues_by_severity: Dict[str, int]) -> int:
        """Calculate an overall health score (0-100)."""
        # Start at 100, deduct points for issues
        score = 100
        score -= issues_by_severity.get("critical", 0) * 15
        score -= issues_by_severity.get("high", 0) * 10
        score -= issues_by_severity.get("medium", 0) * 5
        score -= issues_by_severity.get("low", 0) * 2
        
        return max(0, min(100, score))


def create_analyzer(browser=None) -> WebsiteAnalyzer:
    """Factory function to create a WebsiteAnalyzer instance."""
    return WebsiteAnalyzer(browser=browser)


# CLI interface for testing
if __name__ == "__main__":
    import sys
    
    async def main():
        if len(sys.argv) < 2:
            print("Usage: python website_analyzer.py <url>")
            sys.exit(1)
        
        url = sys.argv[1]
        if not url.startswith("http"):
            url = f"https://{url}"
        
        print(f"Analyzing {url}...")
        
        analyzer = create_analyzer()
        request = AnalysisRequest(url=url, scan_depth="standard")
        result = await analyzer.analyze(request)
        
        print("\n" + "="*60)
        print("ANALYSIS RESULT")
        print("="*60)
        print(f"\nPlatform: {result.summary.get('platform', 'Unknown')}")
        print(f"Confidence: {result.summary.get('platform_confidence', 0)}%")
        print(f"Plan/Tier: {result.summary.get('platform_tier', 'Unknown')}")
        print(f"\nTheme: {result.summary.get('theme_name', 'Unknown')}")
        print(f"Custom Theme: {result.summary.get('theme_is_custom', False)}")
        print(f"\nTech Stack ({result.summary.get('tech_stack_count', 0)} items):")
        for category, items in result.summary.get('tech_by_category', {}).items():
            print(f"  {category}: {', '.join(items)}")
        print(f"\nApps Detected ({result.summary.get('apps_detected', 0)}):")
        for app in result.summary.get('apps_list', []):
            print(f"  - {app}")
        print(f"\nHealth Score: {result.summary.get('health_score', 0)}/100")
        print(f"\nIssues Found ({result.summary.get('total_issues', 0)}):")
        for severity, count in result.summary.get('issues_by_severity', {}).items():
            if count > 0:
                print(f"  {severity.upper()}: {count}")
        
        print("\n" + "="*60)
        print("DETAILED ISSUES")
        print("="*60)
        for issue in result.main_page.code_issues:
            print(f"\n[{issue.severity.upper()}] {issue.title}")
            print(f"  Category: {issue.category}")
            print(f"  {issue.description}")
            print(f"  Recommendation: {issue.recommendation}")
    
    asyncio.run(main())
