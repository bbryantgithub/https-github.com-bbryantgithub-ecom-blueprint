import * as fs from 'fs';
import * as path from 'path';

export interface CodeFinding {
  featureId: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: 'security' | 'performance' | 'accessibility' | 'maintainability' | 'best_practice';
  title: string;
  description: string;
  filePath: string;
  lineNumber?: number;
  endLineNumber?: number;
  codeSnippet?: string;
  fixRecommendation: string;
  references?: string[];
}

export interface QualityScore {
  security: number;
  performance: number;
  accessibility: number;
  maintainability: number;
  bestPractices: number;
  overall: number;
}

export interface AnalysisResult {
  findings: CodeFinding[];
  scores: QualityScore;
  fileCount: number;
  analyzedFiles: string[];
  techStack: string[];
  platform?: string;
}

const PATTERNS = {
  secrets: [
    { pattern: /['"]?api[_-]?key['"]?\s*[:=]\s*['"][a-zA-Z0-9]{20,}['"]/, severity: 'critical' as const, name: 'API Key Exposed' },
    { pattern: /['"]?secret['"]?\s*[:=]\s*['"][a-zA-Z0-9]{16,}['"]/, severity: 'critical' as const, name: 'Secret Exposed' },
    { pattern: /password\s*[:=]\s*['"][^'"]+['"]/, severity: 'critical' as const, name: 'Password Hardcoded' },
    { pattern: /private[_-]?key\s*[:=]/, severity: 'critical' as const, name: 'Private Key Reference' },
    { pattern: /sk_(live|test)_[a-zA-Z0-9]{24,}/, severity: 'critical' as const, name: 'Stripe Secret Key' },
    { pattern: /AKIA[0-9A-Z]{16}/, severity: 'critical' as const, name: 'AWS Access Key' },
  ],
  sqlInjection: [
    { pattern: /query\s*\(\s*['"`].*\$\{.*\}.*['"`]\s*\)/, severity: 'critical' as const, name: 'Template String SQL' },
    { pattern: /execute\s*\(\s*['"`].*\+.*['"`]\s*\)/, severity: 'critical' as const, name: 'Concatenated SQL' },
    { pattern: /\.raw\s*\(\s*['"`].*\$\{/, severity: 'high' as const, name: 'Raw SQL with Interpolation' },
  ],
  xss: [
    { pattern: /innerHTML\s*=\s*[^'"]*(?:input|data|user)/, severity: 'high' as const, name: 'innerHTML with User Data' },
    { pattern: /document\.write\s*\(/, severity: 'high' as const, name: 'document.write Usage' },
    { pattern: /\{\{\s*[^|]*\|[\s]*raw\s*\}\}/, severity: 'high' as const, name: 'Unescaped Template Output' },
    { pattern: /dangerouslySetInnerHTML/, severity: 'medium' as const, name: 'dangerouslySetInnerHTML' },
  ],
  consoleLogs: [
    { pattern: /console\.(log|debug|info)\s*\(/, severity: 'low' as const, name: 'Console Statement' },
  ],
  todos: [
    { pattern: /\/\/\s*(TODO|FIXME|HACK|XXX):/i, severity: 'info' as const, name: 'TODO Comment' },
    { pattern: /\/\*\s*(TODO|FIXME|HACK):/i, severity: 'info' as const, name: 'TODO Block Comment' },
  ],
  lazyLoading: [
    { pattern: /<img[^>]+(?!loading\s*=)/, severity: 'low' as const, name: 'Image Without Lazy Loading', isNegative: true },
  ],
  liquidIssues: [
    { pattern: /\{%\s*for\s+.*\s+in\s+.*\s*%\}[\s\S]*?\{%\s*for\s+.*\s+in\s+.*\s*%\}/, severity: 'medium' as const, name: 'Nested Liquid Loops' },
    { pattern: /\|\s*json\s*\|\s*raw/, severity: 'high' as const, name: 'Unescaped JSON in Liquid' },
  ],
  renderBlocking: [
    { pattern: /<script(?![^>]*(?:async|defer))[^>]*src=/, severity: 'medium' as const, name: 'Render Blocking Script' },
  ],
  accessibilityPatterns: [
    { pattern: /<img[^>]+(?!alt\s*=)[^>]*>/, severity: 'medium' as const, name: 'Image Missing Alt' },
    { pattern: /<button[^>]*>\s*<\/button>/, severity: 'medium' as const, name: 'Empty Button' },
    { pattern: /<a[^>]*href="#"[^>]*>/, severity: 'low' as const, name: 'Empty Link Href' },
  ],
};

function detectTechStack(files: string[]): string[] {
  const stack: Set<string> = new Set();
  
  for (const file of files) {
    if (file.endsWith('.liquid')) stack.add('liquid');
    if (file.endsWith('.php')) stack.add('php');
    if (file.endsWith('.tsx') || file.endsWith('.ts')) stack.add('typescript');
    if (file.endsWith('.jsx') || file.endsWith('.js')) stack.add('javascript');
    if (file.endsWith('.vue')) stack.add('vue');
    if (file.endsWith('.scss') || file.endsWith('.sass')) stack.add('sass');
    if (file.endsWith('.css')) stack.add('css');
    if (file.includes('package.json')) stack.add('node');
    if (file.includes('composer.json')) stack.add('composer');
    if (file.includes('Gemfile')) stack.add('ruby');
  }
  
  return Array.from(stack);
}

function detectPlatform(files: string[], contents: Map<string, string>): string | undefined {
  const filePaths = files.join('\n').toLowerCase();
  
  if (filePaths.includes('shopify') || files.some(f => f.includes('.liquid'))) {
    return 'shopify';
  }
  if (filePaths.includes('wp-content') || filePaths.includes('wordpress')) {
    return 'wordpress';
  }
  if (filePaths.includes('magento')) {
    return 'magento';
  }
  if (filePaths.includes('bigcommerce')) {
    return 'bigcommerce';
  }
  
  const entries = Array.from(contents.entries());
  for (let i = 0; i < entries.length; i++) {
    const [file, content] = entries[i];
    if (file.endsWith('package.json')) {
      if (content.includes('shopify')) return 'shopify';
      if (content.includes('woocommerce')) return 'woocommerce';
    }
  }
  
  return undefined;
}

function scanPatterns(
  content: string,
  filePath: string,
  patterns: Array<{ pattern: RegExp; severity: CodeFinding['severity']; name: string; isNegative?: boolean }>,
  featureId: string,
  category: CodeFinding['category']
): CodeFinding[] {
  const findings: CodeFinding[] = [];
  const lines = content.split('\n');
  
  for (const { pattern, severity, name, isNegative } of patterns) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const matches = pattern.test(line);
      
      if (isNegative) {
        pattern.lastIndex = 0;
      }
      
      if (matches && !isNegative) {
        findings.push({
          featureId,
          severity,
          category,
          title: name,
          description: `Found potential ${name.toLowerCase()} issue`,
          filePath,
          lineNumber: i + 1,
          codeSnippet: line.trim().substring(0, 200),
          fixRecommendation: getFixRecommendation(featureId, name),
        });
      }
    }
  }
  
  return findings;
}

function checkMissingLazyLoading(content: string, filePath: string): CodeFinding[] {
  const findings: CodeFinding[] = [];
  
  const imgPattern = /<img[^>]+>/gi;
  let match;
  
  while ((match = imgPattern.exec(content)) !== null) {
    const imgTag = match[0];
    if (!imgTag.includes('loading=') && !imgTag.includes('loading =')) {
      const lineNum = content.substring(0, match.index).split('\n').length;
      findings.push({
        featureId: 'CQ-PERF-003',
        severity: 'low',
        category: 'performance',
        title: 'Image Without Lazy Loading',
        description: 'Image tag is missing loading="lazy" attribute which helps improve page load performance',
        filePath,
        lineNumber: lineNum,
        codeSnippet: imgTag.substring(0, 200),
        fixRecommendation: 'Add loading="lazy" attribute to images below the fold.',
      });
    }
  }
  
  return findings;
}

function getFixRecommendation(featureId: string, name: string): string {
  const recommendations: Record<string, string> = {
    'CQ-SEC-001': 'Move sensitive values to environment variables and use a secrets manager.',
    'CQ-SEC-002': 'Use parameterized queries or ORM methods instead of string concatenation.',
    'CQ-SEC-003': 'Sanitize user input and use framework escaping methods.',
    'CQ-BP-001': 'Remove console.log statements or use a proper logging library.',
    'CQ-BP-002': 'Address TODO comments before deploying to production.',
    'CQ-PERF-003': 'Add loading="lazy" attribute to images below the fold.',
    'CQ-PERF-004': 'Add async or defer attribute to non-critical scripts.',
    'CQ-ACCESS-001': 'Add descriptive alt text to all images.',
    'CQ-SHOP-002': 'Avoid nested for loops in Liquid templates; use pagination or lazy loading.',
  };
  
  return recommendations[featureId] || `Review and fix the ${name.toLowerCase()} issue.`;
}

function analyzeFile(filePath: string, content: string): CodeFinding[] {
  const findings: CodeFinding[] = [];
  const ext = path.extname(filePath).toLowerCase();
  
  findings.push(...scanPatterns(content, filePath, PATTERNS.secrets, 'CQ-SEC-001', 'security'));
  
  if (['.js', '.ts', '.jsx', '.tsx', '.php'].includes(ext)) {
    findings.push(...scanPatterns(content, filePath, PATTERNS.sqlInjection, 'CQ-SEC-002', 'security'));
    findings.push(...scanPatterns(content, filePath, PATTERNS.xss, 'CQ-SEC-003', 'security'));
    findings.push(...scanPatterns(content, filePath, PATTERNS.consoleLogs, 'CQ-BP-001', 'best_practice'));
  }
  
  findings.push(...scanPatterns(content, filePath, PATTERNS.todos, 'CQ-BP-002', 'best_practice'));
  
  if (['.html', '.liquid', '.php', '.jsx', '.tsx'].includes(ext)) {
    findings.push(...checkMissingLazyLoading(content, filePath));
    findings.push(...scanPatterns(content, filePath, PATTERNS.renderBlocking, 'CQ-PERF-004', 'performance'));
    findings.push(...scanPatterns(content, filePath, PATTERNS.accessibilityPatterns, 'CQ-ACCESS-001', 'accessibility'));
  }
  
  if (ext === '.liquid') {
    findings.push(...scanPatterns(content, filePath, PATTERNS.liquidIssues, 'CQ-SHOP-002', 'performance'));
  }
  
  return findings;
}

interface FunctionHash {
  file: string;
  line: number;
  snippet: string;
}

function checkDuplicates(files: Map<string, string>): CodeFinding[] {
  const findings: CodeFinding[] = [];
  const functionHashes: Map<string, FunctionHash[]> = new Map();
  
  const functionPattern = /(?:function\s+\w+|const\s+\w+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>|(?:async\s+)?(?:function|def|fn)\s+\w+)\s*[({][^}]{50,}/g;
  
  const fileEntries = Array.from(files.entries());
  for (let i = 0; i < fileEntries.length; i++) {
    const [filePath, content] = fileEntries[i];
    let match;
    
    while ((match = functionPattern.exec(content)) !== null) {
      const snippet = match[0].substring(0, 100);
      const normalizedSnippet = snippet.replace(/\s+/g, ' ').trim();
      
      const lineNum = content.substring(0, match.index).split('\n').length;
      
      if (!functionHashes.has(normalizedSnippet)) {
        functionHashes.set(normalizedSnippet, []);
      }
      functionHashes.get(normalizedSnippet)!.push({ file: filePath, line: lineNum, snippet });
    }
  }
  
  const hashEntries = Array.from(functionHashes.entries());
  for (let i = 0; i < hashEntries.length; i++) {
    const [_hash, occurrences] = hashEntries[i];
    if (occurrences.length > 1) {
      for (const { file, line, snippet } of occurrences.slice(1)) {
        findings.push({
          featureId: 'CQ-MAINT-002',
          severity: 'medium',
          category: 'maintainability',
          title: 'Duplicate Code Pattern',
          description: `Similar code found in ${occurrences.length} locations`,
          filePath: file,
          lineNumber: line,
          codeSnippet: snippet,
          fixRecommendation: 'Extract common code into a reusable function or module.',
          references: occurrences.map((o: FunctionHash) => `${o.file}:${o.line}`),
        });
      }
    }
  }
  
  return findings;
}

function checkDependencies(packageJson: string): CodeFinding[] {
  const findings: CodeFinding[] = [];
  
  try {
    const pkg = JSON.parse(packageJson);
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    
    for (const [name, version] of Object.entries(allDeps)) {
      if (typeof version === 'string' && (version.startsWith('^') || version.startsWith('~') || version === '*' || version === 'latest')) {
        findings.push({
          featureId: 'CQ-BP-005',
          severity: 'low',
          category: 'best_practice',
          title: 'Unpinned Dependency',
          description: `Dependency ${name} uses version range: ${version}`,
          filePath: 'package.json',
          fixRecommendation: 'Use exact version numbers (e.g., "1.2.3") for production stability.',
        });
      }
    }
    
    const knownVulnerable: Record<string, string> = {
      'lodash': '<4.17.21',
      'axios': '<0.21.1',
      'node-fetch': '<2.6.1',
    };
    
    for (const [name, badVersion] of Object.entries(knownVulnerable)) {
      if (allDeps[name]) {
        findings.push({
          featureId: 'CQ-SEC-005',
          severity: 'high',
          category: 'security',
          title: 'Potentially Vulnerable Dependency',
          description: `${name} should be checked for known vulnerabilities. Versions ${badVersion} have known issues.`,
          filePath: 'package.json',
          fixRecommendation: `Update ${name} to the latest version and run npm audit.`,
        });
      }
    }
  } catch (e) {
  }
  
  return findings;
}

function calculateScores(findings: CodeFinding[]): QualityScore {
  const categoryPenalties: Record<string, number> = {
    security: 0,
    performance: 0,
    accessibility: 0,
    maintainability: 0,
    best_practice: 0,
  };
  
  const severityWeights: Record<string, number> = {
    critical: 25,
    high: 15,
    medium: 8,
    low: 3,
    info: 1,
  };
  
  for (const finding of findings) {
    const penalty = severityWeights[finding.severity] || 5;
    categoryPenalties[finding.category] = (categoryPenalties[finding.category] || 0) + penalty;
  }
  
  const cap = (score: number) => Math.max(0, Math.min(100, score));
  
  return {
    security: cap(100 - categoryPenalties.security),
    performance: cap(100 - categoryPenalties.performance),
    accessibility: cap(100 - categoryPenalties.accessibility),
    maintainability: cap(100 - categoryPenalties.maintainability),
    bestPractices: cap(100 - categoryPenalties.best_practice),
    overall: cap(100 - (Object.values(categoryPenalties).reduce((a, b) => a + b, 0) / 5)),
  };
}

export async function analyzeCodeDirectory(dirPath: string): Promise<AnalysisResult> {
  const findings: CodeFinding[] = [];
  const analyzedFiles: string[] = [];
  const fileContents: Map<string, string> = new Map();
  
  const supportedExtensions = ['.js', '.ts', '.jsx', '.tsx', '.liquid', '.php', '.css', '.scss', '.html', '.vue', '.json'];
  
  function walkDir(dir: string): string[] {
    const files: string[] = [];
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'vendor') {
          continue;
        }
        if (entry.isDirectory()) {
          files.push(...walkDir(fullPath));
        } else if (supportedExtensions.some(ext => entry.name.endsWith(ext))) {
          files.push(fullPath);
        }
      }
    } catch (e) {
    }
    return files;
  }
  
  const files = walkDir(dirPath);
  
  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(dirPath, file);
      fileContents.set(relativePath, content);
      analyzedFiles.push(relativePath);
      
      findings.push(...analyzeFile(relativePath, content));
    } catch (e) {
    }
  }
  
  findings.push(...checkDuplicates(fileContents));
  
  const packageJsonPath = path.join(dirPath, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    try {
      const packageJson = fs.readFileSync(packageJsonPath, 'utf-8');
      findings.push(...checkDependencies(packageJson));
    } catch (e) {
    }
  }
  
  const techStack = detectTechStack(analyzedFiles);
  const platform = detectPlatform(analyzedFiles, fileContents);
  const scores = calculateScores(findings);
  
  return {
    findings,
    scores,
    fileCount: analyzedFiles.length,
    analyzedFiles,
    techStack,
    platform,
  };
}

export async function analyzeCodeContent(files: Map<string, string>): Promise<AnalysisResult> {
  const findings: CodeFinding[] = [];
  const analyzedFiles: string[] = [];
  
  const fileEntries = Array.from(files.entries());
  for (let i = 0; i < fileEntries.length; i++) {
    const [filePath, content] = fileEntries[i];
    analyzedFiles.push(filePath);
    findings.push(...analyzeFile(filePath, content));
  }
  
  findings.push(...checkDuplicates(files));
  
  const packageJson = files.get('package.json');
  if (packageJson) {
    findings.push(...checkDependencies(packageJson));
  }
  
  const techStack = detectTechStack(analyzedFiles);
  const platform = detectPlatform(analyzedFiles, files);
  const scores = calculateScores(findings);
  
  return {
    findings,
    scores,
    fileCount: analyzedFiles.length,
    analyzedFiles,
    techStack,
    platform,
  };
}
