#!/usr/bin/env python3
"""
eComBlueprint Audit Tool v5.0
=============================
Comprehensive e-commerce website auditor with 522 automated checks across 31 sectors.

Usage:
    python main.py                          # Interactive mode
    python main.py https://example.com      # Direct audit
    python main.py --help                   # Show help

Features:
    - 31 audit sectors with weighted scoring
    - 522 total features (268 fully automated)
    - BuiltWith API integration for technology detection
    - Real-time progress with color-coded output
    - Professional HTML/JSON/PDF report generation
    - South African market optimizations (BNPL, currencies, domains)
"""

import sys
import argparse
import asyncio
from datetime import datetime
from urllib.parse import urlparse

from config import Config, Colors, print_banner, print_section
from core.auditor import EcomAuditor
from core.reporter import ReportGenerator


def validate_url(url: str) -> str:
    """Validate and normalize URL input."""
    url = url.strip()
    
    # Add protocol if missing
    if not url.startswith(('http://', 'https://')):
        url = 'https://' + url
    
    # Validate URL structure
    try:
        parsed = urlparse(url)
        if not parsed.netloc:
            raise ValueError("Invalid URL: no domain found")
        
        # Check for valid TLD
        domain_parts = parsed.netloc.split('.')
        if len(domain_parts) < 2:
            raise ValueError("Invalid URL: missing TLD")
        
        return url
    except Exception as e:
        raise ValueError(f"Invalid URL: {e}")


def parse_arguments():
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(
        description='eComBlueprint E-commerce Audit Tool v5.0',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
    python main.py https://example.com
    python main.py example.com --format html
    python main.py https://shop.co.za --sectors checkout,seo,performance
    python main.py https://store.com --quick
        """
    )
    
    parser.add_argument(
        'url',
        nargs='?',
        help='Website URL to audit (e.g., https://example.com)'
    )
    
    parser.add_argument(
        '--format', '-f',
        choices=['html', 'json', 'pdf', 'all'],
        default='html',
        help='Output report format (default: html)'
    )
    
    parser.add_argument(
        '--output', '-o',
        help='Output directory for reports (default: ./reports)'
    )
    
    parser.add_argument(
        '--sectors', '-s',
        help='Comma-separated list of sectors to audit (default: all)'
    )
    
    parser.add_argument(
        '--quick', '-q',
        action='store_true',
        help='Quick audit (T1-AUTO checks only, faster)'
    )
    
    parser.add_argument(
        '--deep', '-d',
        action='store_true',
        help='Deep audit (includes T2-FLAG with screenshots)'
    )
    
    parser.add_argument(
        '--builtwith-key',
        help='BuiltWith API key for enhanced technology detection'
    )
    
    parser.add_argument(
        '--verbose', '-v',
        action='store_true',
        help='Verbose output with detailed progress'
    )
    
    parser.add_argument(
        '--no-color',
        action='store_true',
        help='Disable colored output'
    )
    
    parser.add_argument(
        '--version',
        action='version',
        version='eComBlueprint Audit Tool v5.0 (522 features, 31 sectors)'
    )
    
    return parser.parse_args()


def get_url_interactive() -> str:
    """Get URL from user in interactive mode."""
    print(f"\n{Colors.CYAN}Enter the website URL to audit:{Colors.RESET}")
    print(f"{Colors.DIM}(e.g., https://example.com or just example.com){Colors.RESET}")
    
    while True:
        try:
            url = input(f"\n{Colors.BOLD}URL: {Colors.RESET}").strip()
            if not url:
                print(f"{Colors.YELLOW}Please enter a URL{Colors.RESET}")
                continue
            
            validated_url = validate_url(url)
            print(f"{Colors.GREEN}✓ Valid URL: {validated_url}{Colors.RESET}")
            return validated_url
            
        except ValueError as e:
            print(f"{Colors.RED}✗ {e}{Colors.RESET}")
            print(f"{Colors.DIM}Please try again...{Colors.RESET}")
        except KeyboardInterrupt:
            print(f"\n{Colors.YELLOW}Audit cancelled.{Colors.RESET}")
            sys.exit(0)


def select_audit_mode() -> str:
    """Let user select audit mode."""
    print(f"\n{Colors.CYAN}Select audit mode:{Colors.RESET}")
    print(f"  {Colors.BOLD}1.{Colors.RESET} Quick Audit   - T1-AUTO checks only (~2-3 min)")
    print(f"  {Colors.BOLD}2.{Colors.RESET} Standard Audit - T1 + T2-FLAG checks (~5-8 min)")
    print(f"  {Colors.BOLD}3.{Colors.RESET} Deep Audit    - All checks with screenshots (~10-15 min)")
    
    while True:
        try:
            choice = input(f"\n{Colors.BOLD}Choice [1-3]: {Colors.RESET}").strip()
            if choice == '1':
                return 'quick'
            elif choice == '2':
                return 'standard'
            elif choice == '3':
                return 'deep'
            elif choice == '':
                return 'standard'  # Default
            else:
                print(f"{Colors.YELLOW}Please enter 1, 2, or 3{Colors.RESET}")
        except KeyboardInterrupt:
            print(f"\n{Colors.YELLOW}Audit cancelled.{Colors.RESET}")
            sys.exit(0)


async def run_audit(url: str, config: Config) -> dict:
    """Run the audit and return results."""
    auditor = EcomAuditor(config)
    
    try:
        results = await auditor.audit(url)
        return results
    except Exception as e:
        print(f"{Colors.RED}✗ Audit failed: {e}{Colors.RESET}")
        if config.verbose:
            import traceback
            traceback.print_exc()
        return None


def generate_reports(results: dict, config: Config) -> list:
    """Generate reports in requested formats."""
    reporter = ReportGenerator(config)
    generated_files = []
    
    if config.output_format in ['html', 'all']:
        html_file = reporter.generate_html(results)
        if html_file:
            generated_files.append(('HTML', html_file))
    
    if config.output_format in ['json', 'all']:
        json_file = reporter.generate_json(results)
        if json_file:
            generated_files.append(('JSON', json_file))
    
    if config.output_format in ['pdf', 'all']:
        pdf_file = reporter.generate_pdf(results)
        if pdf_file:
            generated_files.append(('PDF', pdf_file))
    
    return generated_files


def print_summary(results: dict):
    """Print audit summary to console."""
    print_section("AUDIT SUMMARY")
    
    overall = results.get('overall_score', 0)
    grade = results.get('grade', 'N/A')
    
    # Color-code based on score
    if overall >= 80:
        score_color = Colors.GREEN
    elif overall >= 60:
        score_color = Colors.YELLOW
    elif overall >= 40:
        score_color = Colors.ORANGE
    else:
        score_color = Colors.RED
    
    print(f"\n  {Colors.BOLD}Overall Score:{Colors.RESET} {score_color}{overall:.1f}%{Colors.RESET} ({grade})")
    print(f"  {Colors.BOLD}Features Checked:{Colors.RESET} {results.get('features_checked', 0)}")
    print(f"  {Colors.BOLD}Issues Found:{Colors.RESET} {results.get('issues_critical', 0)} critical, {results.get('issues_warning', 0)} warnings")
    
    # Top sector scores
    print(f"\n  {Colors.BOLD}Sector Scores:{Colors.RESET}")
    sectors = results.get('sector_scores', {})
    sorted_sectors = sorted(sectors.items(), key=lambda x: x[1], reverse=True)
    
    for sector_name, score in sorted_sectors[:5]:
        if score >= 80:
            bar_color = Colors.GREEN
        elif score >= 60:
            bar_color = Colors.YELLOW
        else:
            bar_color = Colors.RED
        
        bar_width = int(score / 5)
        bar = '█' * bar_width + '░' * (20 - bar_width)
        print(f"    {sector_name:<30} {bar_color}{bar}{Colors.RESET} {score:.0f}%")
    
    if len(sorted_sectors) > 5:
        print(f"    {Colors.DIM}... and {len(sorted_sectors) - 5} more sectors{Colors.RESET}")
    
    # Top recommendations
    print(f"\n  {Colors.BOLD}Top Recommendations:{Colors.RESET}")
    recommendations = results.get('top_recommendations', [])[:5]
    for i, rec in enumerate(recommendations, 1):
        impact = rec.get('impact', 'medium')
        if impact == 'critical':
            icon = f"{Colors.RED}●{Colors.RESET}"
        elif impact == 'high':
            icon = f"{Colors.ORANGE}●{Colors.RESET}"
        else:
            icon = f"{Colors.YELLOW}●{Colors.RESET}"
        print(f"    {icon} {rec.get('title', 'Unknown')}")
        print(f"      {Colors.DIM}{rec.get('description', '')[:60]}...{Colors.RESET}")


def main():
    """Main entry point."""
    args = parse_arguments()
    
    # Initialize config
    config = Config()
    config.verbose = args.verbose
    config.use_colors = not args.no_color
    config.output_format = args.format
    
    if args.output:
        config.output_dir = args.output
    
    if args.builtwith_key:
        config.builtwith_api_key = args.builtwith_key
    
    # Print banner
    print_banner()
    
    # Get URL
    if args.url:
        try:
            url = validate_url(args.url)
        except ValueError as e:
            print(f"{Colors.RED}Error: {e}{Colors.RESET}")
            sys.exit(1)
    else:
        url = get_url_interactive()
    
    # Determine audit mode
    if args.quick:
        config.audit_mode = 'quick'
    elif args.deep:
        config.audit_mode = 'deep'
    elif not args.url:
        config.audit_mode = select_audit_mode()
    else:
        config.audit_mode = 'standard'
    
    # Parse sector filter
    if args.sectors:
        config.sector_filter = [s.strip().lower() for s in args.sectors.split(',')]
    
    # Show audit configuration
    print_section("AUDIT CONFIGURATION")
    print(f"  {Colors.BOLD}Target:{Colors.RESET} {url}")
    print(f"  {Colors.BOLD}Mode:{Colors.RESET} {config.audit_mode.title()}")
    print(f"  {Colors.BOLD}Output:{Colors.RESET} {config.output_format.upper()}")
    if config.sector_filter:
        print(f"  {Colors.BOLD}Sectors:{Colors.RESET} {', '.join(config.sector_filter)}")
    print(f"  {Colors.BOLD}BuiltWith:{Colors.RESET} {'Enabled' if config.builtwith_api_key else 'Disabled (add --builtwith-key for enhanced detection)'}")
    
    # Confirm start
    if not args.url:
        print(f"\n{Colors.CYAN}Press Enter to start audit or Ctrl+C to cancel...{Colors.RESET}")
        try:
            input()
        except KeyboardInterrupt:
            print(f"\n{Colors.YELLOW}Audit cancelled.{Colors.RESET}")
            sys.exit(0)
    
    # Run audit
    print_section("RUNNING AUDIT")
    start_time = datetime.now()
    
    try:
        results = asyncio.run(run_audit(url, config))
    except KeyboardInterrupt:
        print(f"\n{Colors.YELLOW}Audit interrupted.{Colors.RESET}")
        sys.exit(1)
    
    if not results:
        print(f"{Colors.RED}Audit failed. Check the URL and try again.{Colors.RESET}")
        sys.exit(1)
    
    elapsed = (datetime.now() - start_time).total_seconds()
    print(f"\n{Colors.GREEN}✓ Audit completed in {elapsed:.1f} seconds{Colors.RESET}")
    
    # Print summary
    print_summary(results)
    
    # Generate reports
    print_section("GENERATING REPORTS")
    generated = generate_reports(results, config)
    
    if generated:
        print(f"\n{Colors.GREEN}✓ Reports generated:{Colors.RESET}")
        for format_name, filepath in generated:
            print(f"    {Colors.BOLD}{format_name}:{Colors.RESET} {filepath}")
    else:
        print(f"{Colors.YELLOW}No reports generated{Colors.RESET}")
    
    # Final message
    print(f"\n{Colors.CYAN}{'═' * 60}{Colors.RESET}")
    print(f"{Colors.BOLD}Audit complete! Review the reports for detailed findings.{Colors.RESET}")
    print(f"{Colors.CYAN}{'═' * 60}{Colors.RESET}\n")
    
    return 0


if __name__ == '__main__':
    sys.exit(main())
