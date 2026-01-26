"""
Browser Management and Page Analysis Module
============================================
Handles web page fetching, parsing, and element detection.
Includes anti-bot detection bypass with browser spoofing and request staggering.
"""

import asyncio
import re
import json
import random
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

from config import Config, Colors, USER_AGENT_PROFILES, USER_AGENTS, VIEWPORT_SIZES, ACCEPT_LANGUAGES


class BrowserManager:
    """Manages browser instance for page loading and screenshots with anti-bot features."""
    
    def __init__(self, config: Config):
        self.config = config
        self.browser: Optional[Browser] = None
        self.page: Optional[Page] = None
        self.context = None
        self.playwright = None
        self.response_headers = {}
        self._use_playwright = HAS_PLAYWRIGHT
        
        # Select random browser profile for consistent fingerprinting
        self._select_random_profile()
    
    def _select_random_profile(self):
        """Select a random but internally consistent browser profile."""
        # Select random profile with matching metadata
        profile = random.choice(USER_AGENT_PROFILES)
        self.user_agent = profile['ua']
        self.platform = profile['platform']
        self.sec_ch_ua = profile['sec_ch_ua']
        self.sec_ch_ua_platform = profile['sec_ch_ua_platform']
        
        # Select random viewport
        viewport = random.choice(VIEWPORT_SIZES)
        self.viewport_width = viewport['width']
        self.viewport_height = viewport['height']
        
        # Select random language
        self.accept_language = random.choice(ACCEPT_LANGUAGES)
    
    async def start(self):
        """Start the browser instance with stealth settings."""
        if self._use_playwright:
            try:
                self.playwright = await async_playwright().start()
                
                # Check for system Chromium (for Nix/Replit environments)
                import os
                import shutil
                
                # Try environment variable first, then detect via which command
                chromium_path = os.environ.get('CHROMIUM_PATH')
                if not chromium_path:
                    # Try to find chromium in PATH
                    chromium_path = shutil.which('chromium') or shutil.which('chromium-browser') or shutil.which('google-chrome')
                
                use_system_chromium = chromium_path is not None and os.path.exists(chromium_path)
                
                # Launch with stealth-focused args
                launch_opts = {
                    'headless': self.config.headless,
                    'args': [
                        '--no-sandbox',
                        '--disable-setuid-sandbox',
                        '--disable-blink-features=AutomationControlled',
                        '--disable-dev-shm-usage',
                        '--disable-infobars',
                        '--window-size=1920,1080',
                        '--start-maximized',
                        '--disable-extensions',
                        '--disable-gpu',
                        '--lang=en-US,en',
                        '--disable-web-security',
                        '--allow-running-insecure-content',
                    ]
                }
                
                if use_system_chromium:
                    launch_opts['executable_path'] = chromium_path
                    if self.config.verbose:
                        print(f"  {Colors.DIM}Using system Chromium: {chromium_path}{Colors.RESET}")
                
                self.browser = await self.playwright.chromium.launch(**launch_opts)
                
                # Create context with consistent browser profile
                self.context = await self.browser.new_context(
                    viewport={'width': self.viewport_width, 'height': self.viewport_height},
                    user_agent=self.user_agent,
                    locale='en-US',
                    timezone_id='America/New_York',
                    permissions=['geolocation'],
                    geolocation={'latitude': 40.7128, 'longitude': -74.0060},
                    color_scheme='light',
                    extra_http_headers={
                        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                        'Accept-Language': self.accept_language,
                        'Accept-Encoding': 'gzip, deflate, br',
                        'Cache-Control': 'max-age=0',
                        'Sec-Ch-Ua': self.sec_ch_ua,
                        'Sec-Ch-Ua-Mobile': '?0',
                        'Sec-Ch-Ua-Platform': self.sec_ch_ua_platform,
                        'Sec-Fetch-Dest': 'document',
                        'Sec-Fetch-Mode': 'navigate',
                        'Sec-Fetch-Site': 'none',
                        'Sec-Fetch-User': '?1',
                        'Upgrade-Insecure-Requests': '1',
                    }
                )
                
                self.page = await self.context.new_page()
                
                # Inject stealth scripts to avoid detection
                await self._inject_stealth_scripts()
                
                # Set up response listener
                self.page.on('response', self._handle_response)
                
                if self.config.verbose:
                    print(f"  {Colors.DIM}Using User-Agent: {self.user_agent[:60]}...{Colors.RESET}")
                    print(f"  {Colors.DIM}Viewport: {self.viewport_width}x{self.viewport_height}{Colors.RESET}")
                
            except Exception as e:
                print(f"  {Colors.YELLOW}Playwright not available, using fallback: {e}{Colors.RESET}")
                self._use_playwright = False
    
    async def _inject_stealth_scripts(self):
        """Inject JavaScript to bypass common bot detection with consistent fingerprint."""
        if not self.page:
            return
        
        # Build stealth script with dynamic values matching our profile
        platform = self.platform
        screen_width = self.viewport_width
        screen_height = self.viewport_height
        avail_height = screen_height - 40  # Taskbar height
        
        # Parse language from accept_language header
        lang_parts = self.accept_language.split(',')[0].split('-')
        primary_lang = lang_parts[0] if lang_parts else 'en'
        full_lang = self.accept_language.split(',')[0]
        
        stealth_script = f"""
        () => {{
            // Override navigator.webdriver
            Object.defineProperty(navigator, 'webdriver', {{
                get: () => undefined,
            }});
            
            // Override navigator.plugins to show real plugins
            Object.defineProperty(navigator, 'plugins', {{
                get: () => [
                    {{ name: 'Chrome PDF Plugin', filename: 'internal-pdf-viewer', description: 'Portable Document Format' }},
                    {{ name: 'Chrome PDF Viewer', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai', description: '' }},
                    {{ name: 'Native Client', filename: 'internal-nacl-plugin', description: '' }},
                ],
            }});
            
            // Override navigator.languages with consistent value
            Object.defineProperty(navigator, 'languages', {{
                get: () => ['{full_lang}', '{primary_lang}'],
            }});
            
            // Override navigator.platform with profile-matched value
            Object.defineProperty(navigator, 'platform', {{
                get: () => '{platform}',
            }});
            
            // Override navigator.hardwareConcurrency
            Object.defineProperty(navigator, 'hardwareConcurrency', {{
                get: () => 8,
            }});
            
            // Override navigator.deviceMemory
            Object.defineProperty(navigator, 'deviceMemory', {{
                get: () => 8,
            }});
            
            // Hide automation-related properties in chrome object
            window.chrome = {{
                runtime: {{}},
                loadTimes: function() {{}},
                csi: function() {{}},
                app: {{}},
            }};
            
            // Override permissions API
            const originalQuery = window.navigator.permissions.query;
            window.navigator.permissions.query = (parameters) => (
                parameters.name === 'notifications' ?
                    Promise.resolve({{ state: Notification.permission }}) :
                    originalQuery(parameters)
            );
            
            // Spoof screen dimensions matching viewport
            Object.defineProperty(screen, 'availWidth', {{ get: () => {screen_width} }});
            Object.defineProperty(screen, 'availHeight', {{ get: () => {avail_height} }});
            Object.defineProperty(screen, 'width', {{ get: () => {screen_width} }});
            Object.defineProperty(screen, 'height', {{ get: () => {screen_height} }});
            Object.defineProperty(screen, 'colorDepth', {{ get: () => 24 }});
            Object.defineProperty(screen, 'pixelDepth', {{ get: () => 24 }});
            
            // Remove Selenium/WebDriver traces
            delete window.callPhantom;
            delete window._phantom;
            delete window.phantom;
            delete window.__nightmare;
            delete window.domAutomation;
            delete window.domAutomationController;
        }}
        """
        
        await self.page.add_init_script(stealth_script)
    
    async def _random_delay(self):
        """Add random delay between requests to simulate human behavior."""
        if self.config.simulate_human_behavior:
            delay = random.uniform(
                self.config.request_stagger_min,
                self.config.request_stagger_max
            )
            await asyncio.sleep(delay)
    
    async def _simulate_human_scroll(self):
        """Simulate human-like scrolling behavior."""
        if not self.page or not self.config.simulate_human_behavior:
            return
        
        try:
            # Random scroll steps
            scroll_steps = random.randint(2, 5)
            for _ in range(scroll_steps):
                scroll_amount = random.randint(100, 400)
                await self.page.evaluate(f'window.scrollBy(0, {scroll_amount})')
                await asyncio.sleep(random.uniform(0.1, 0.3))
        except:
            pass
    
    async def _simulate_mouse_movement(self):
        """Simulate random mouse movements."""
        if not self.page or not self.config.simulate_human_behavior:
            return
        
        try:
            # Random mouse movements
            for _ in range(random.randint(2, 4)):
                x = random.randint(100, self.viewport_width - 100)
                y = random.randint(100, self.viewport_height - 100)
                await self.page.mouse.move(x, y)
                await asyncio.sleep(random.uniform(0.05, 0.15))
        except:
            pass
    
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
    
    async def load_page(self, url: str, retry_count: int = 0) -> Optional[str]:
        """Load a page and return HTML content with anti-bot bypass."""
        max_retries = self.config.max_retries
        
        if self._use_playwright and self.page:
            try:
                # Add initial random delay
                await self._random_delay()
                
                response = await self.page.goto(
                    url,
                    timeout=self.config.timeout * 1000,
                    wait_until='domcontentloaded'  # Use domcontentloaded instead of networkidle for faster loading
                )
                
                if response:
                    status = response.status
                    
                    # Handle successful response
                    if response.ok:
                        # Wait for dynamic content
                        await asyncio.sleep(random.uniform(0.5, 1.5))
                        
                        # Simulate human behavior to avoid detection
                        if self.config.simulate_human_behavior:
                            await self._simulate_mouse_movement()
                            await self._simulate_human_scroll()
                        
                        # Wait for any remaining network activity
                        try:
                            await self.page.wait_for_load_state('networkidle', timeout=5000)
                        except:
                            pass  # Continue even if networkidle times out
                        
                        return await self.page.content()
                    
                    # Handle bot detection responses (403, 429, 503)
                    elif status in [403, 429, 503] and retry_count < max_retries:
                        print(f"  {Colors.YELLOW}HTTP {status} - Bot detection triggered, retrying with different profile...{Colors.RESET}")
                        
                        # Switch to a completely new consistent profile
                        self._select_random_profile()
                        
                        # Wait longer before retry
                        await asyncio.sleep(random.uniform(2.0, 5.0))
                        
                        # Restart browser with new profile
                        await self.stop()
                        await self.start()
                        
                        return await self.load_page(url, retry_count + 1)
                    else:
                        print(f"  {Colors.RED}HTTP {status}{Colors.RESET}")
                        return None
                else:
                    print(f"  {Colors.RED}No response received{Colors.RESET}")
                    return None
                    
            except Exception as e:
                if retry_count < max_retries:
                    print(f"  {Colors.YELLOW}Error, retrying ({retry_count + 1}/{max_retries}): {e}{Colors.RESET}")
                    await asyncio.sleep(random.uniform(1.0, 3.0))
                    return await self.load_page(url, retry_count + 1)
                print(f"  {Colors.RED}Error loading page: {e}{Colors.RESET}")
                return None
        else:
            # Fallback to aiohttp
            return await self._fetch_with_aiohttp(url, retry_count)
    
    async def _fetch_with_aiohttp(self, url: str, retry_count: int = 0) -> Optional[str]:
        """Fetch page using aiohttp (fallback) with anti-bot headers."""
        if not HAS_AIOHTTP:
            print(f"  {Colors.RED}No HTTP client available{Colors.RESET}")
            return None
        
        max_retries = self.config.max_retries
        
        # Comprehensive browser-like headers with consistent profile
        headers = {
            'User-Agent': self.user_agent,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': self.accept_language,
            'Accept-Encoding': 'gzip, deflate, br',
            'Cache-Control': 'max-age=0',
            'Connection': 'keep-alive',
            'Sec-Ch-Ua': self.sec_ch_ua,
            'Sec-Ch-Ua-Mobile': '?0',
            'Sec-Ch-Ua-Platform': self.sec_ch_ua_platform,
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'none',
            'Sec-Fetch-User': '?1',
            'Upgrade-Insecure-Requests': '1',
        }
        
        try:
            await self._random_delay()
            
            timeout = aiohttp.ClientTimeout(total=self.config.timeout)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                async with session.get(url, headers=headers, allow_redirects=True) as response:
                    self.response_headers = dict(response.headers)
                    
                    if response.status == 200:
                        return await response.text()
                    elif response.status in [403, 429, 503] and retry_count < max_retries:
                        print(f"  {Colors.YELLOW}HTTP {response.status} - Retrying with different profile...{Colors.RESET}")
                        self._select_random_profile()
                        await asyncio.sleep(random.uniform(2.0, 5.0))
                        return await self._fetch_with_aiohttp(url, retry_count + 1)
                    else:
                        print(f"  {Colors.RED}HTTP {response.status}{Colors.RESET}")
                        return None
        except Exception as e:
            if retry_count < max_retries:
                print(f"  {Colors.YELLOW}Fetch error, retrying: {e}{Colors.RESET}")
                await asyncio.sleep(random.uniform(1.0, 3.0))
                return await self._fetch_with_aiohttp(url, retry_count + 1)
            print(f"  {Colors.RED}Fetch error: {e}{Colors.RESET}")
            return None
    
    async def fetch_url(self, url: str) -> Optional[str]:
        """Fetch a specific URL content with anti-bot headers."""
        if HAS_AIOHTTP:
            try:
                await self._random_delay()
                
                headers = {
                    'User-Agent': self.user_agent,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': self.accept_language,
                    'Accept-Encoding': 'gzip, deflate, br',
                }
                
                timeout = aiohttp.ClientTimeout(total=10)
                async with aiohttp.ClientSession(timeout=timeout) as session:
                    async with session.get(url, headers=headers) as response:
                        if response.status == 200:
                            return await response.text()
            except:
                pass
        return None
    
    async def get_response_headers(self) -> dict:
        """Get response headers from last page load."""
        return self.response_headers
    
    async def take_screenshot(self, path: str, full_page: bool = True) -> bool:
        """Take a screenshot of current page as compressed JPEG."""
        if self._use_playwright and self.page:
            try:
                # Convert path to .jpg if it ends with .png
                if path.lower().endswith('.png'):
                    path = path[:-4] + '.jpg'
                
                # Take screenshot as JPEG with 85% quality for good compression
                await self.page.screenshot(path=path, full_page=full_page, type='jpeg', quality=85)
                return True
            except:
                pass
        return False
    
    async def get_element_bounds(self, selector: str) -> Optional[Dict]:
        """Get bounding box of an element by CSS selector."""
        if self._use_playwright and self.page:
            try:
                element = await self.page.query_selector(selector)
                if element:
                    box = await element.bounding_box()
                    if box:
                        return {
                            'x': box['x'],
                            'y': box['y'],
                            'width': box['width'],
                            'height': box['height']
                        }
            except:
                pass
        return None
    
    async def get_all_element_bounds(self, selector: str) -> List[Dict]:
        """Get bounding boxes for all matching elements."""
        bounds = []
        if self._use_playwright and self.page:
            try:
                elements = await self.page.query_selector_all(selector)
                for element in elements[:10]:  # Limit to first 10 to avoid performance issues
                    box = await element.bounding_box()
                    if box:
                        bounds.append({
                            'x': box['x'],
                            'y': box['y'],
                            'width': box['width'],
                            'height': box['height']
                        })
            except:
                pass
        return bounds
    
    async def take_annotated_screenshot(self, path: str, annotations: List[Dict]) -> bool:
        """Take a screenshot and annotate it with circles/boxes around detected elements.
        
        annotations: List of dicts with keys:
            - bounds: {x, y, width, height}
            - color: tuple (R, G, B) default red
            - label: optional text label
            - type: 'circle' or 'box' (default box)
        """
        if not self._use_playwright or not self.page:
            return False
        
        try:
            from PIL import Image, ImageDraw, ImageFont
            import io
            
            # Take raw screenshot as bytes
            screenshot_bytes = await self.page.screenshot(full_page=False)
            
            # Open with PIL
            img = Image.open(io.BytesIO(screenshot_bytes))
            draw = ImageDraw.Draw(img)
            
            # Draw each annotation
            for ann in annotations:
                bounds = ann.get('bounds', {})
                if not bounds:
                    continue
                
                x = bounds.get('x', 0)
                y = bounds.get('y', 0)
                w = bounds.get('width', 0)
                h = bounds.get('height', 0)
                
                color = ann.get('color', (255, 0, 0))  # Red default
                ann_type = ann.get('type', 'box')
                label = ann.get('label', '')
                
                if ann_type == 'circle':
                    # Draw ellipse around element with padding
                    padding = 10
                    draw.ellipse(
                        [x - padding, y - padding, x + w + padding, y + h + padding],
                        outline=color,
                        width=3
                    )
                else:
                    # Draw rectangle
                    draw.rectangle(
                        [x, y, x + w, y + h],
                        outline=color,
                        width=3
                    )
                
                # Add label if provided
                if label:
                    try:
                        font = ImageFont.load_default()
                        draw.text((x, y - 20), label, fill=color, font=font)
                    except:
                        pass
            
            # Save annotated image as JPEG with compression
            if path.lower().endswith('.png'):
                path = path[:-4] + '.jpg'
            
            # Convert to RGB mode for JPEG (removes alpha channel)
            if img.mode in ('RGBA', 'P'):
                img = img.convert('RGB')
            
            img.save(path, 'JPEG', quality=85, optimize=True)
            return True
            
        except Exception as e:
            print(f"Error creating annotated screenshot: {e}")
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
    
    def get_element_html(self, selector: str, max_length: int = 500) -> Optional[str]:
        """Get the outer HTML of an element matching the selector."""
        if self.soup:
            try:
                element = self.soup.select_one(selector)
                if element:
                    html = str(element)
                    if len(html) > max_length:
                        return html[:max_length] + '...'
                    return html
            except:
                pass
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
