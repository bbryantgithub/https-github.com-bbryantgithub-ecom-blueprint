#!/usr/bin/env python3
"""
Test detection methods against sample HTML to verify selectors work correctly.
"""

from bs4 import BeautifulSoup
import json

# Sample HTML with various e-commerce elements
SAMPLE_HTML = """
<!DOCTYPE html>
<html lang="en">
<head>
    <title>Test E-commerce Store - Quality Products</title>
    <meta name="description" content="Shop our wide selection of quality products with free shipping.">
    <link rel="canonical" href="https://example.com/products">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXX"></script>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-XXXXXXXX');
    </script>
    <script src="https://connect.facebook.net/en_US/fbevents.js"></script>
    <script>
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        fbq('init', '1234567890');
        fbq('track', 'PageView');
    </script>
    <script src="https://static.hotjar.com/c/hotjar-123456.js"></script>
    <script type="application/ld+json">
    {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "Sample Product",
        "price": "29.99",
        "availability": "InStock"
    }
    </script>
    <script type="application/ld+json">
    {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "Test Store",
        "url": "https://example.com"
    }
    </script>
</head>
<body>
    <header>
        <h1>Welcome to Test Store</h1>
        <nav>
            <a href="/cart">Cart</a>
        </nav>
    </header>
    
    <main>
        <div class="product-gallery">
            <img src="/images/product1.jpg" alt="Product view from front" class="product-image">
            <img src="/images/product2.jpg" alt="Product side view" class="product-image">
            <img src="/images/product3.jpg" alt="Product details" class="product-image">
        </div>
        
        <div class="product-recommendations">
            <h2>You may also like</h2>
            <div class="recommendation-item">Product A</div>
            <div class="recommendation-item">Product B</div>
        </div>
        
        <form class="checkout-form">
            <input type="email" name="email" placeholder="Enter your email">
            <input type="tel" name="phone" placeholder="Phone number">
            <div class="payment-methods">
                <img src="/icons/visa.png" alt="Visa">
                <img src="/icons/mastercard.png" alt="Mastercard">
                <img src="/icons/paypal.png" alt="PayPal">
            </div>
            <button class="shopify-payment-button">Buy with Shop Pay</button>
        </form>
        
        <div class="trust-badges">
            <img src="/badges/secure.png" alt="Secure checkout">
        </div>
        
        <div class="order-summary">
            <h3>Order Summary</h3>
            <p>Subtotal: $29.99</p>
            <p>Shipping: Free</p>
            <p>Total: $29.99</p>
        </div>
    </main>
</body>
</html>
"""

def test_selector(soup, selector):
    """Test if a selector matches any elements."""
    try:
        elements = soup.select(selector)
        return len(elements) > 0, len(elements)
    except Exception as e:
        return False, str(e)

def test_text_pattern(html, pattern):
    """Test if a text pattern exists in HTML."""
    return pattern.lower() in html.lower()

def run_tests():
    """Run detection tests against sample HTML."""
    soup = BeautifulSoup(SAMPLE_HTML, 'html.parser')
    html_lower = SAMPLE_HTML.lower()
    
    # Test cases: (name, selectors, text_patterns, expected_pass)
    test_cases = [
        # SEO Elements
        ("Title Tag", ["title"], [], True),
        ("Meta Description", ['meta[name="description"]'], [], True),
        ("H1 Tag", ["h1"], [], True),
        ("Canonical Tag", ['link[rel="canonical"]'], [], True),
        ("Schema Product", ['script[type="application/ld+json"]'], ['"@type":"Product"'], True),
        ("Schema Organization", ['script[type="application/ld+json"]'], ['"@type":"Organization"'], True),
        ("Image Alt Tags", ['img[alt]'], [], True),
        
        # Tracking
        ("Google Analytics", ['script[src*="googletagmanager"]'], ["gtag"], True),
        ("Facebook Pixel", ['script[src*="connect.facebook"]'], ["fbq"], True),
        ("Hotjar", ['script[src*="hotjar"]'], ["hotjar"], True),
        
        # E-commerce
        ("Email Field", ['input[type="email"]'], [], True),
        ("Phone Field", ['input[type="tel"]'], [], True),
        ("Payment Methods", ['.payment-methods'], ["visa", "mastercard"], True),
        ("Express Checkout", ['.shopify-payment-button'], [], True),
        ("Product Gallery", ['.product-gallery'], [], True),
        ("Product Images", ['img.product-image'], [], True),
        ("Recommendations", ['.product-recommendations'], ["you may also like"], True),
        ("Trust Badges", ['.trust-badges'], [], True),
        ("Order Summary", ['.order-summary'], [], True),
        
        # Negative tests (should fail)
        ("Guest Checkout (not present)", ['[data-guest-checkout]'], [], False),
        ("Klarna (not present)", ['.klarna-badge'], ["klarna"], False),
    ]
    
    results = {
        "passed": 0,
        "failed": 0,
        "details": []
    }
    
    print("=" * 60)
    print("DETECTION METHOD VALIDATION TEST")
    print("=" * 60)
    print()
    
    for name, selectors, patterns, expected in test_cases:
        selector_match = False
        pattern_match = False
        match_details = []
        
        for s in selectors:
            found, count = test_selector(soup, s)
            if found:
                selector_match = True
                match_details.append(f"Selector '{s}' matched {count} element(s)")
        
        for p in patterns:
            if test_text_pattern(html_lower, p):
                pattern_match = True
                match_details.append(f"Pattern '{p}' found")
        
        actual_pass = selector_match or pattern_match
        test_passed = (actual_pass == expected)
        
        status = "✓ PASS" if test_passed else "✗ FAIL"
        results["passed" if test_passed else "failed"] += 1
        
        print(f"{status}: {name}")
        if match_details:
            for d in match_details:
                print(f"       {d}")
        if not test_passed:
            print(f"       Expected: {'found' if expected else 'not found'}, Got: {'found' if actual_pass else 'not found'}")
        
        results["details"].append({
            "name": name,
            "passed": test_passed,
            "expected": expected,
            "actual": actual_pass,
            "details": match_details
        })
    
    print()
    print("=" * 60)
    print(f"SUMMARY: {results['passed']} passed, {results['failed']} failed")
    print("=" * 60)
    
    return results

if __name__ == "__main__":
    results = run_tests()
    
    # Save results to JSON
    with open("test_detection_results.json", "w") as f:
        json.dump(results, f, indent=2)
    
    exit(0 if results["failed"] == 0 else 1)
