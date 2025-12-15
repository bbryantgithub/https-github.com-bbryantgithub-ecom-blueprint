"""
Browser Management and Page Analysis Module
============================================
Handles web page fetching, parsing, and element detection.
"""

import asyncio
import re
import json
from typing import Dict, List, Optional, Tuple
from urllib.parse import urlparse, urljoin

try:
    from bs4 import BeautifulSoup
    HAS_BS4 = True
except ImportError:
    HAS_BS4 = False

try:
    from playwright.async_api import async_playwright, Browser, Page
    HAS_PLAYWRIGHT = True
except ImportError:
    HAS_PLAYWRIGHT = False

try:
    import aiohttp
    HAS_AIOHTTP = True
except ImportError:
    HAS_AIOHTTP = False

from config import Config, Colors


class BrowserManager:
    """Manages browser instance for page loading and screenshots."""
    
    def __init__(self, config: Config):
        self.config = config
        self.browser: Optional[Browser] = None
        self.page: Optional[Page] = None
        self.playwright = None
        self.response_headers = {}
        self._use_playwright = HAS_PLAYWRIGHT
    
    async def start(self):
        """Start the browser instance."""
        if self._use_playwright:
            try:
                self.playwright = await async_playwright().start()
                self.browser = await self.playwright.chromium.launch(
                    headless=self.config.headless,
                    args=['--no-sandbox', '--disable-setuid-sandbox']
                )
                self.page = await self.browser.new_page(
                    viewport={'width': self.config.viewport_width, 'height': self.config.viewport_height},
                    user_agent=self.config.user_agent
                )
                
                # Set up response listener
                self.page.on('response', self._handle_response)
                
            except Exception as e:
                print(f"  {Colors.YELLOW}Playwright not available, using fallback: {e}{Colors.RESET}")
                self._use_playwright = False
    
    async def stop(self):
        """Stop the browser instance."""
        if self.browser:
            await self.browser.close()
        if self.playwright:
            await self.playwright.stop()
    
    def _handle_response(self, response):
        """Handle response to capture headers."""
        if response.url == self.page.url:
            self.response_headers = dict(response.headers)
    
    async def load_page(self, url: str) -> Optional[str]:
        """Load a page and return HTML content."""
        if self._use_playwright and self.page:
            try:
                response = await self.page.goto(
                    url,
                    timeout=self.config.timeout * 1000,
                    wait_until='networkidle'
                )
                
                if response and response.ok:
                    # Wait a bit for dynamic content
                    await asyncio.sleep(1)
                    return await self.page.content()
                else:
                    print(f"  {Colors.RED}Page load failed: {response.status if response else 'No response'}{Colors.RESET}")
                    return None
                    
            except Exception as e:
                print(f"  {Colors.RED}Error loading page: {e}{Colors.RESET}")
                return None
        else:
            # Fallback to aiohttp
            return await self._fetch_with_aiohttp(url)
    
    async def _fetch_with_aiohttp(self, url: str) -> Optional[str]:
        """Fetch page using aiohttp (fallback)."""
        if not HAS_AIOHTTP:
            print(f"  {Colors.RED}No HTTP client available{Colors.RESET}")
            return None
        
        try:
            headers = {'User-Agent': self.config.user_agent}
            async with aiohttp.ClientSession() as session:
                async with session.get(url, headers=headers, timeout=self.config.timeout) as response:
                    self.response_headers = dict(response.headers)
                    if response.status == 200:
                        return await response.text()
                    else:
                        print(f"  {Colors.RED}HTTP {response.status}{Colors.RESET}")
                        return None
        except Exception as e:
            print(f"  {Colors.RED}Fetch error: {e}{Colors.RESET}")
            return None
    
    async def fetch_url(self, url: str) -> Optional[str]:
        """Fetch a specific URL content."""
        if HAS_AIOHTTP:
            try:
                headers = {'User-Agent': self.config.user_agent}
                async with aiohttp.ClientSession() as session:
                    async with session.get(url, headers=headers, timeout=10) as response:
                        if response.status == 200:
                            return await response.text()
            except:
                pass
        return None
    
    async def get_response_headers(self) -> dict:
        """Get response headers from last page load."""
        return self.response_headers
    
    async def take_screenshot(self, path: str) -> bool:
        """Take a screenshot of current page."""
        if self._use_playwright and self.page:
            try:
                await self.page.screenshot(path=path, full_page=True)
                return True
            except:
                pass
        return False
    
    async def scroll_page(self, percentage: float = 0.5):
        """Scroll page to trigger lazy loading."""
        if self._use_playwright and self.page:
            try:
                await self.page.evaluate(f'window.scrollTo(0, document.body.scrollHeight * {percentage})')
                await asyncio.sleep(0.5)
            except:
                pass
    
    async def trigger_exit_intent(self):
        """Simulate exit intent by moving mouse to top of page."""
        if self._use_playwright and self.page:
            try:
                # Move mouse to top edge
                await self.page.mouse.move(500, 0)
                await asyncio.sleep(2)
            except:
                pass
    
    async def wait_for_popup(self, timeout: int = 5) -> bool:
        """Wait for popup to appear."""
        if self._use_playwright and self.page:
            try:
                await self.page.wait_for_selector('.modal, .popup, [class*="popup"]', timeout=timeout * 1000)
                return True
            except:
                pass
        return False


class PageAnalyzer:
    """Analyzes page HTML content for various elements."""
    
    def __init__(self, html: str, url: str):
        self.html = html
        self.url = url
        self.domain = urlparse(url).netloc
        
        if HAS_BS4:
            self.soup = BeautifulSoup(html, 'html.parser')
        else:
            self.soup = None
    
    def get_title(self) -> str:
        """Get page title."""
        if self.soup:
            title_tag = self.soup.find('title')
            return title_tag.get_text().strip() if title_tag else ''
        else:
            match = re.search(r'<title[^>]*>(.*?)</title>', self.html, re.IGNORECASE | re.DOTALL)
            return match.group(1).strip() if match else ''
    
    def get_meta_description(self) -> str:
        """Get meta description."""
        if self.soup:
            meta = self.soup.find('meta', attrs={'name': 'description'})
            return meta.get('content', '') if meta else ''
        else:
            match = re.search(r'<meta[^>]*name=["\']description["\'][^>]*content=["\']([^"\']*)["\']', self.html, re.IGNORECASE)
            if not match:
                match = re.search(r'<meta[^>]*content=["\']([^"\']*)["\'][^>]*name=["\']description["\']', self.html, re.IGNORECASE)
            return match.group(1) if match else ''
    
    def get_canonical(self) -> str:
        """Get canonical URL."""
        if self.soup:
            link = self.soup.find('link', attrs={'rel': 'canonical'})
            return link.get('href', '') if link else ''
        else:
            match = re.search(r'<link[^>]*rel=["\']canonical["\'][^>]*href=["\']([^"\']*)["\']', self.html, re.IGNORECASE)
            return match.group(1) if match else ''
    
    def get_h1_tags(self) -> List[str]:
        """Get all H1 tags."""
        if self.soup:
            return [h1.get_text().strip() for h1 in self.soup.find_all('h1')]
        else:
            return re.findall(r'<h1[^>]*>(.*?)</h1>', self.html, re.IGNORECASE | re.DOTALL)
    
    def get_images(self) -> List[dict]:
        """Get all images with their attributes."""
        images = []
        if self.soup:
            for img in self.soup.find_all('img'):
                images.append({
                    'src': img.get('src', ''),
                    'alt': img.get('alt', ''),
                    'width': img.get('width', ''),
                    'height': img.get('height', ''),
                    'loading': img.get('loading', ''),
                })
        else:
            for match in re.finditer(r'<img[^>]*>', self.html, re.IGNORECASE):
                img_tag = match.group(0)
                images.append({
                    'src': self._extract_attr(img_tag, 'src'),
                    'alt': self._extract_attr(img_tag, 'alt'),
                })
        return images
    
    def _extract_attr(self, tag: str, attr: str) -> str:
        """Extract attribute value from tag string."""
        match = re.search(rf'{attr}=["\']([^"\']*)["\']', tag, re.IGNORECASE)
        return match.group(1) if match else ''
    
    def get_links(self) -> List[dict]:
        """Get all links."""
        links = []
        if self.soup:
            for a in self.soup.find_all('a', href=True):
                links.append({
                    'href': a.get('href', ''),
                    'text': a.get_text().strip()[:100],
                    'rel': a.get('rel', []),
                })
        return links
    
    def get_scripts(self) -> List[str]:
        """Get all script sources."""
        scripts = []
        if self.soup:
            for script in self.soup.find_all('script', src=True):
                scripts.append(script.get('src', ''))
        else:
            scripts = re.findall(r'<script[^>]*src=["\']([^"\']*)["\']', self.html, re.IGNORECASE)
        return scripts
    
    def get_structured_data(self) -> List[dict]:
        """Get JSON-LD structured data."""
        structured_data = []
        if self.soup:
            for script in self.soup.find_all('script', type='application/ld+json'):
                try:
                    data = json.loads(script.get_text())
                    if isinstance(data, list):
                        structured_data.extend(data)
                    else:
                        structured_data.append(data)
                except json.JSONDecodeError:
                    pass
        else:
            for match in re.finditer(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', self.html, re.IGNORECASE | re.DOTALL):
                try:
                    data = json.loads(match.group(1))
                    if isinstance(data, list):
                        structured_data.extend(data)
                    else:
                        structured_data.append(data)
                except:
                    pass
        return structured_data
    
    def has_structured_data_type(self, type_name: str) -> bool:
        """Check if structured data contains a specific type."""
        for data in self.get_structured_data():
            if data.get('@type', '').lower() == type_name.lower():
                return True
            if type_name.lower() in str(data.get('@type', '')).lower():
                return True
        return False
    
    def has_any_selector(self, selectors: List[str]) -> bool:
        """Check if any of the selectors exist on page."""
        if self.soup:
            for selector in selectors:
                try:
                    # Handle simple selectors
                    if selector.startswith('.'):
                        if self.soup.find(class_=selector[1:]):
                            return True
                    elif selector.startswith('#'):
                        if self.soup.find(id=selector[1:]):
                            return True
                    elif '[' in selector:
                        # Attribute selector
                        attr_match = re.match(r'\[([^=\]]+)(?:([*^$]?)=(["\']?)([^"\'\]]*)\3)?\]', selector)
                        if attr_match:
                            attr_name = attr_match.group(1)
                            attr_value = attr_match.group(4)
                            for elem in self.soup.find_all(attrs={attr_name: True}):
                                if not attr_value or attr_value in str(elem.get(attr_name, '')):
                                    return True
                    else:
                        # Tag selector
                        if self.soup.find(selector.split('[')[0].split('.')[0].split('#')[0]):
                            return True
                except:
                    pass
        
        # Fallback to regex
        for selector in selectors:
            if selector.startswith('.'):
                if re.search(rf'class=["\'][^"\']*{re.escape(selector[1:])}[^"\']*["\']', self.html, re.IGNORECASE):
                    return True
            elif selector.startswith('#'):
                if re.search(rf'id=["\'][^"\']*{re.escape(selector[1:])}[^"\']*["\']', self.html, re.IGNORECASE):
                    return True
        
        return False
    
    def find_selector(self, selectors: List[str]) -> Optional[str]:
        """Find first matching selector."""
        for selector in selectors:
            if self.has_any_selector([selector]):
                return selector
        return None
    
    def get_all_text(self) -> str:
        """Get all visible text content."""
        if self.soup:
            # Remove script and style elements
            for element in self.soup(['script', 'style', 'head', 'meta', 'link']):
                element.decompose()
            return self.soup.get_text(separator=' ', strip=True)
        else:
            # Remove tags
            text = re.sub(r'<script[^>]*>.*?</script>', '', self.html, flags=re.IGNORECASE | re.DOTALL)
            text = re.sub(r'<style[^>]*>.*?</style>', '', text, flags=re.IGNORECASE | re.DOTALL)
            text = re.sub(r'<[^>]+>', ' ', text)
            return ' '.join(text.split())
    
    def check_meta_viewport(self) -> bool:
        """Check for mobile viewport meta tag."""
        if self.soup:
            meta = self.soup.find('meta', attrs={'name': 'viewport'})
            if meta:
                content = meta.get('content', '').lower()
                return 'width=device-width' in content
        return 'width=device-width' in self.html.lower()
    
    def get_open_graph(self) -> dict:
        """Get Open Graph meta tags."""
        og_data = {}
        if self.soup:
            for meta in self.soup.find_all('meta', property=True):
                prop = meta.get('property', '')
                if prop.startswith('og:'):
                    og_data[prop] = meta.get('content', '')
        return og_data
    
    def get_twitter_cards(self) -> dict:
        """Get Twitter Card meta tags."""
        tc_data = {}
        if self.soup:
            for meta in self.soup.find_all('meta', attrs={'name': True}):
                name = meta.get('name', '')
                if name.startswith('twitter:'):
                    tc_data[name] = meta.get('content', '')
        return tc_data
    
    def check_hreflang(self) -> List[dict]:
        """Check for hreflang tags."""
        hreflang_tags = []
        if self.soup:
            for link in self.soup.find_all('link', rel='alternate', hreflang=True):
                hreflang_tags.append({
                    'lang': link.get('hreflang', ''),
                    'href': link.get('href', ''),
                })
        return hreflang_tags
    
    def count_words(self) -> int:
        """Count words in page content."""
        text = self.get_all_text()
        return len(text.split())
    
    def get_internal_links(self) -> List[str]:
        """Get all internal links."""
        internal = []
        for link in self.get_links():
            href = link.get('href', '')
            if href.startswith('/') or self.domain in href:
                internal.append(href)
        return internal
    
    def get_external_links(self) -> List[str]:
        """Get all external links."""
        external = []
        for link in self.get_links():
            href = link.get('href', '')
            if href.startswith('http') and self.domain not in href:
                external.append(href)
        return external
