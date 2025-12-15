"""
Report Generator Module for eComBlueprint
==========================================
Generates HTML, JSON, and PDF reports from audit results.
"""

import os
import json
from datetime import datetime
from typing import Dict, List, Optional

from config import Config, Colors, SECTOR_NAMES, get_grade


class ReportGenerator:
    """Generates audit reports in various formats."""
    
    def __init__(self, config: Config):
        self.config = config
        self.output_dir = config.output_dir
        
        # Ensure output directory exists
        os.makedirs(self.output_dir, exist_ok=True)
    
    def generate_html(self, results: dict) -> Optional[str]:
        """Generate HTML report."""
        try:
            domain = results.get('domain', 'unknown')
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"{domain.replace('.', '_')}_{timestamp}.html"
            filepath = os.path.join(self.output_dir, filename)
            
            html = self._build_html_report(results)
            
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(html)
            
            return filepath
        except Exception as e:
            print(f"  {Colors.RED}Error generating HTML: {e}{Colors.RESET}")
            return None
    
    def generate_json(self, results: dict) -> Optional[str]:
        """Generate JSON report."""
        try:
            domain = results.get('domain', 'unknown')
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"{domain.replace('.', '_')}_{timestamp}.json"
            filepath = os.path.join(self.output_dir, filename)
            
            with open(filepath, 'w', encoding='utf-8') as f:
                json.dump(results, f, indent=2, default=str)
            
            return filepath
        except Exception as e:
            print(f"  {Colors.RED}Error generating JSON: {e}{Colors.RESET}")
            return None
    
    def generate_pdf(self, results: dict) -> Optional[str]:
        """Generate PDF report (requires weasyprint or similar)."""
        try:
            # Try to import weasyprint
            try:
                from weasyprint import HTML
                has_weasyprint = True
            except ImportError:
                has_weasyprint = False
            
            if not has_weasyprint:
                print(f"  {Colors.YELLOW}PDF generation requires weasyprint (pip install weasyprint){Colors.RESET}")
                return None
            
            domain = results.get('domain', 'unknown')
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"{domain.replace('.', '_')}_{timestamp}.pdf"
            filepath = os.path.join(self.output_dir, filename)
            
            html = self._build_html_report(results, for_pdf=True)
            HTML(string=html).write_pdf(filepath)
            
            return filepath
        except Exception as e:
            print(f"  {Colors.RED}Error generating PDF: {e}{Colors.RESET}")
            return None
    
    def _build_html_report(self, results: dict, for_pdf: bool = False) -> str:
        """Build the HTML report content."""
        overall_score = results.get('overall_score', 0)
        grade = results.get('grade', 'N/A')
        
        # Determine score color
        if overall_score >= 80:
            score_color = '#22c55e'  # green
        elif overall_score >= 60:
            score_color = '#eab308'  # yellow
        elif overall_score >= 40:
            score_color = '#f97316'  # orange
        else:
            score_color = '#ef4444'  # red
        
        html = f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>eComBlueprint Audit Report - {results.get('domain', 'Unknown')}</title>
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}
        
        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            line-height: 1.6;
            color: #1f2937;
            background: #f9fafb;
        }}
        
        .container {{
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
        }}
        
        header {{
            background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%);
            color: white;
            padding: 3rem 2rem;
            border-radius: 12px;
            margin-bottom: 2rem;
        }}
        
        h1 {{
            font-size: 2.5rem;
            margin-bottom: 0.5rem;
        }}
        
        .subtitle {{
            opacity: 0.9;
            font-size: 1.1rem;
        }}
        
        .score-card {{
            display: flex;
            align-items: center;
            gap: 2rem;
            margin-top: 2rem;
            padding: 1.5rem;
            background: rgba(255,255,255,0.1);
            border-radius: 8px;
        }}
        
        .score-circle {{
            width: 120px;
            height: 120px;
            border-radius: 50%;
            background: {score_color};
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
        }}
        
        .score-number {{
            font-size: 2.5rem;
            line-height: 1;
        }}
        
        .score-grade {{
            font-size: 1.2rem;
            opacity: 0.9;
        }}
        
        .score-details {{
            flex: 1;
        }}
        
        .score-details h2 {{
            font-size: 1.5rem;
            margin-bottom: 0.5rem;
        }}
        
        .meta-info {{
            display: flex;
            gap: 2rem;
            margin-top: 1rem;
            font-size: 0.9rem;
            opacity: 0.9;
        }}
        
        section {{
            background: white;
            border-radius: 12px;
            padding: 2rem;
            margin-bottom: 2rem;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }}
        
        section h2 {{
            font-size: 1.5rem;
            color: #1e3a5f;
            margin-bottom: 1.5rem;
            padding-bottom: 0.5rem;
            border-bottom: 2px solid #e5e7eb;
        }}
        
        .sector-grid {{
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
            gap: 1rem;
        }}
        
        .sector-card {{
            padding: 1rem;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            transition: box-shadow 0.2s;
        }}
        
        .sector-card:hover {{
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }}
        
        .sector-header {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 0.5rem;
        }}
        
        .sector-name {{
            font-weight: 600;
            color: #374151;
        }}
        
        .sector-score {{
            font-weight: bold;
            padding: 0.25rem 0.75rem;
            border-radius: 999px;
            font-size: 0.875rem;
        }}
        
        .score-high {{ background: #dcfce7; color: #166534; }}
        .score-medium {{ background: #fef9c3; color: #854d0e; }}
        .score-low {{ background: #fee2e2; color: #991b1b; }}
        
        .progress-bar {{
            height: 8px;
            background: #e5e7eb;
            border-radius: 4px;
            overflow: hidden;
        }}
        
        .progress-fill {{
            height: 100%;
            border-radius: 4px;
            transition: width 0.3s;
        }}
        
        .recommendations {{
            list-style: none;
        }}
        
        .recommendation {{
            padding: 1rem;
            border-left: 4px solid;
            margin-bottom: 1rem;
            background: #f9fafb;
            border-radius: 0 8px 8px 0;
        }}
        
        .rec-critical {{ border-color: #ef4444; }}
        .rec-high {{ border-color: #f97316; }}
        .rec-medium {{ border-color: #eab308; }}
        .rec-low {{ border-color: #22c55e; }}
        
        .rec-header {{
            display: flex;
            justify-content: space-between;
            align-items: start;
            margin-bottom: 0.5rem;
        }}
        
        .rec-title {{
            font-weight: 600;
            color: #1f2937;
        }}
        
        .rec-sector {{
            font-size: 0.75rem;
            color: #6b7280;
            background: #e5e7eb;
            padding: 0.125rem 0.5rem;
            border-radius: 999px;
        }}
        
        .rec-description {{
            color: #4b5563;
            font-size: 0.9rem;
            margin-bottom: 0.5rem;
        }}
        
        .rec-impact {{
            font-size: 0.85rem;
            color: #059669;
        }}
        
        .tech-list {{
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
        }}
        
        .tech-badge {{
            background: #e0e7ff;
            color: #3730a3;
            padding: 0.25rem 0.75rem;
            border-radius: 999px;
            font-size: 0.875rem;
        }}
        
        .summary-stats {{
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 1rem;
            margin-bottom: 2rem;
        }}
        
        .stat-card {{
            text-align: center;
            padding: 1.5rem;
            background: #f3f4f6;
            border-radius: 8px;
        }}
        
        .stat-number {{
            font-size: 2rem;
            font-weight: bold;
            color: #1e3a5f;
        }}
        
        .stat-label {{
            font-size: 0.875rem;
            color: #6b7280;
        }}
        
        table {{
            width: 100%;
            border-collapse: collapse;
        }}
        
        th, td {{
            padding: 0.75rem 1rem;
            text-align: left;
            border-bottom: 1px solid #e5e7eb;
        }}
        
        th {{
            background: #f9fafb;
            font-weight: 600;
            color: #374151;
        }}
        
        .status-pass {{
            color: #059669;
            font-weight: 500;
        }}
        
        .status-fail {{
            color: #dc2626;
            font-weight: 500;
        }}
        
        footer {{
            text-align: center;
            padding: 2rem;
            color: #6b7280;
            font-size: 0.875rem;
        }}
        
        @media (max-width: 768px) {{
            .container {{
                padding: 1rem;
            }}
            
            .score-card {{
                flex-direction: column;
                text-align: center;
            }}
            
            .summary-stats {{
                grid-template-columns: repeat(2, 1fr);
            }}
            
            .sector-grid {{
                grid-template-columns: 1fr;
            }}
        }}
        
        @media print {{
            body {{
                background: white;
            }}
            
            section {{
                box-shadow: none;
                border: 1px solid #e5e7eb;
            }}
            
            .recommendation {{
                break-inside: avoid;
            }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>eComBlueprint Audit Report</h1>
            <p class="subtitle">{results.get('url', 'Unknown URL')}</p>
            
            <div class="score-card">
                <div class="score-circle">
                    <span class="score-number">{overall_score:.0f}</span>
                    <span class="score-grade">{grade}</span>
                </div>
                <div class="score-details">
                    <h2>{results.get('grade_description', 'Score Analysis')}</h2>
                    <p>Platform: {results.get('platform', 'Unknown')} | Region: {results.get('region', 'Unknown')}</p>
                    <div class="meta-info">
                        <span>📅 {results.get('audit_date', datetime.now().isoformat())[:10]}</span>
                        <span>🔍 {results.get('features_checked', 0)} features checked</span>
                        <span>✅ {results.get('features_passed', 0)} passed</span>
                    </div>
                </div>
            </div>
        </header>
        
        <section>
            <h2>Summary Statistics</h2>
            <div class="summary-stats">
                <div class="stat-card">
                    <div class="stat-number">{results.get('features_checked', 0)}</div>
                    <div class="stat-label">Features Checked</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">{results.get('features_passed', 0)}</div>
                    <div class="stat-label">Passed</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: #dc2626;">{results.get('issues_critical', 0)}</div>
                    <div class="stat-label">Critical Issues</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: #f97316;">{results.get('issues_warning', 0)}</div>
                    <div class="stat-label">Warnings</div>
                </div>
            </div>
        </section>
        
        <section>
            <h2>Detected Technologies</h2>
            <div class="tech-list">
                {self._render_tech_badges(results.get('technologies', {}))}
            </div>
        </section>
        
        <section>
            <h2>Sector Scores</h2>
            <div class="sector-grid">
                {self._render_sector_cards(results.get('sector_scores', {}))}
            </div>
        </section>
        
        <section>
            <h2>Top Recommendations</h2>
            <ul class="recommendations">
                {self._render_recommendations(results.get('top_recommendations', [])[:10])}
            </ul>
        </section>
        
        <section>
            <h2>Detailed Results</h2>
            <table>
                <thead>
                    <tr>
                        <th>Feature</th>
                        <th>Sector</th>
                        <th>Status</th>
                        <th>Score</th>
                        <th>Details</th>
                    </tr>
                </thead>
                <tbody>
                    {self._render_results_table(results.get('results', []))}
                </tbody>
            </table>
        </section>
        
        <footer>
            <p>Generated by eComBlueprint Audit Tool v5.0</p>
            <p>31 Sectors | 522 Features | Comprehensive E-commerce Analysis</p>
        </footer>
    </div>
</body>
</html>'''
        
        return html
    
    def _render_tech_badges(self, technologies: dict) -> str:
        """Render technology badges HTML."""
        badges = []
        
        platform = technologies.get('platform')
        if platform:
            badges.append(f'<span class="tech-badge" style="background: #dbeafe; color: #1e40af;">🛒 {platform}</span>')
        
        for category, techs in technologies.items():
            if category == 'platform':
                continue
            if isinstance(techs, list):
                for tech in techs[:5]:  # Limit to 5 per category
                    badges.append(f'<span class="tech-badge">{tech}</span>')
        
        return '\n'.join(badges) if badges else '<span class="tech-badge">No technologies detected</span>'
    
    def _render_sector_cards(self, sector_scores: dict) -> str:
        """Render sector score cards HTML."""
        cards = []
        
        sorted_sectors = sorted(sector_scores.items(), key=lambda x: x[1], reverse=True)
        
        for sector_name, score in sorted_sectors:
            # Determine score class
            if score >= 80:
                score_class = 'score-high'
                bar_color = '#22c55e'
            elif score >= 60:
                score_class = 'score-medium'
                bar_color = '#eab308'
            else:
                score_class = 'score-low'
                bar_color = '#ef4444'
            
            card = f'''
            <div class="sector-card">
                <div class="sector-header">
                    <span class="sector-name">{sector_name}</span>
                    <span class="sector-score {score_class}">{score:.0f}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: {score}%; background: {bar_color};"></div>
                </div>
            </div>'''
            cards.append(card)
        
        return '\n'.join(cards)
    
    def _render_recommendations(self, recommendations: list) -> str:
        """Render recommendations list HTML."""
        items = []
        
        for rec in recommendations:
            impact = rec.get('impact', 'medium')
            impact_class = f'rec-{impact}'
            
            expected = rec.get('expected_impact', {})
            impact_text = ', '.join([f"{k}: {v}" for k, v in expected.items()][:2]) if expected else ''
            
            tools = rec.get('best_tools', [])
            tools_text = f"Recommended tools: {', '.join(tools[:3])}" if tools else ''
            
            item = f'''
            <li class="recommendation {impact_class}">
                <div class="rec-header">
                    <span class="rec-title">{rec.get('title', 'Unknown')}</span>
                    <span class="rec-sector">{rec.get('sector', 'Unknown')}</span>
                </div>
                <p class="rec-description">{rec.get('description', '')[:200]}</p>
                {f'<p class="rec-impact">📈 Expected Impact: {impact_text}</p>' if impact_text else ''}
                {f'<p class="rec-impact">🔧 {tools_text}</p>' if tools_text else ''}
            </li>'''
            items.append(item)
        
        return '\n'.join(items) if items else '<li class="recommendation">No recommendations - excellent work!</li>'
    
    def _render_results_table(self, results: list) -> str:
        """Render detailed results table HTML."""
        rows = []
        
        for result in results[:100]:  # Limit to 100 for readability
            status_class = 'status-pass' if result.get('passed') else 'status-fail'
            status_text = '✓ Pass' if result.get('passed') else '✗ Fail'
            
            sector_name = SECTOR_NAMES.get(result.get('sector_id', 0), 'Unknown')
            
            row = f'''
            <tr>
                <td>{result.get('name', 'Unknown')}</td>
                <td>{sector_name}</td>
                <td class="{status_class}">{status_text}</td>
                <td>{result.get('score', 0):.0f}/{result.get('max_score', 0):.0f}</td>
                <td>{result.get('details', '')[:50]}</td>
            </tr>'''
            rows.append(row)
        
        return '\n'.join(rows)
