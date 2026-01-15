export interface Pillar {
  name: string;
  score: number;
  fullMark: number;
  category: 'Conversion' | 'Traffic' | 'Retention' | 'Ops' | 'Brand' | 'Tech' | 'Strategy' | 'Sales';
}

export interface Scenario {
  id: string;
  name: string;
  label: string;
  description: string;
  multiplier: number;
  color: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'current',
    name: 'Current State',
    label: 'As-Is',
    description: 'Your business today with existing friction points',
    multiplier: 0,
    color: 'muted'
  },
  {
    id: 'conservative',
    name: 'Quick Wins',
    label: '+15%',
    description: 'Low-hanging fruit across 522 optimization variables',
    multiplier: 15,
    color: 'yellow'
  },
  {
    id: 'moderate',
    name: 'Optimized',
    label: '+40%',
    description: 'Strategic improvements across all 31 pillars',
    multiplier: 40,
    color: 'primary'
  },
  {
    id: 'aggressive',
    name: 'Full Potential',
    label: '+60%',
    description: 'Maximum optimization of all 522 variables',
    multiplier: 60,
    color: 'green'
  }
];

export const BASELINE_PILLARS: Pillar[] = [
  { name: "Checkout", score: 42, fullMark: 100, category: "Conversion" },
  { name: "Site Speed", score: 35, fullMark: 100, category: "Tech" }, 
  { name: "SEO", score: 48, fullMark: 100, category: "Traffic" },
  { name: "Email", score: 52, fullMark: 100, category: "Retention" },
  { name: "Payments", score: 65, fullMark: 100, category: "Ops" },
  { name: "Service", score: 55, fullMark: 100, category: "Ops" },
  { name: "Retention", score: 38, fullMark: 100, category: "Retention" },
  { name: "PPC", score: 50, fullMark: 100, category: "Traffic" },
  { name: "Social", score: 58, fullMark: 100, category: "Traffic" },
  { name: "Content", score: 45, fullMark: 100, category: "Brand" },
  { name: "CRO", score: 32, fullMark: 100, category: "Conversion" },
  { name: "Logistics", score: 62, fullMark: 100, category: "Ops" },
  { name: "Product", score: 68, fullMark: 100, category: "Brand" },
  { name: "Pricing", score: 55, fullMark: 100, category: "Strategy" },
  { name: "Mobile", score: 38, fullMark: 100, category: "Tech" }, 
  { name: "Marketplaces", score: 42, fullMark: 100, category: "Sales" },
  { name: "Affiliates", score: 28, fullMark: 100, category: "Sales" },
  { name: "Loyalty", score: 35, fullMark: 100, category: "Retention" },
  { name: "Reviews", score: 58, fullMark: 100, category: "Brand" },
  { name: "Data/Analytics", score: 48, fullMark: 100, category: "Strategy" },
  { name: "Tech Stack", score: 52, fullMark: 100, category: "Tech" },
];

export interface KPIResult {
  revenue: number;
  traffic: number;
  conversionRate: number;
  roas: number;
  overallScore: number;
  grossProfit: number;
  netProfit: number;
  grossMargin: number;
  netMargin: number;
  cogsPercent: number;
  marketingPercent: number;
  opsPercent: number;
  potentialRevenue: number;
  potentialEfficiency: number;
  dailyOpportunityCost: number;
}

export function calculateKPIs(pillars: Pillar[], baseRevenue: number, optimizationLevel: number = 0): KPIResult {
  const overallScore = pillars.reduce((a, p) => a + p.score, 0) / pillars.length;
  
  const baselineAverageScore = 48;
  const maxScore = 95;
  const scoreImprovement = Math.max(0, overallScore - baselineAverageScore);
  const maxImprovement = maxScore - baselineAverageScore;
  const pillarFactor = scoreImprovement / maxImprovement;
  
  const maxGrowth = 0.60;
  const revenueMultiplier = 1 + (pillarFactor * maxGrowth);
  const annualRevenue = baseRevenue * revenueMultiplier;
  
  const baseConversionRate = 0.7;
  const baseTrafficMonthly = 320000;
  
  const conversionRate = baseConversionRate + (pillarFactor * 0.3);
  const monthlyTraffic = baseTrafficMonthly * (1 + (pillarFactor * 0.08));
  
  const adSpend = baseRevenue * 0.15;
  const roas = annualRevenue / adSpend;

  const baseCogsPercent = 60;
  const baseMarketingPercent = 2.1;
  const baseOpsPercent = 22;
  
  const cogsPercent = baseCogsPercent - (pillarFactor * 10);
  const marketingPercent = baseMarketingPercent + (pillarFactor * 9.1);
  const opsPercent = baseOpsPercent - (pillarFactor * 17);
  
  const cogs = annualRevenue * (cogsPercent / 100);
  const marketing = annualRevenue * (marketingPercent / 100);
  const ops = annualRevenue * (opsPercent / 100);
  
  const grossProfit = annualRevenue - cogs;
  const grossMargin = (grossProfit / annualRevenue) * 100;
  const netProfit = annualRevenue - cogs - marketing - ops;
  const netMargin = (netProfit / annualRevenue) * 100;

  const maxPotentialMultiplier = 2.38;
  const potentialRevenue = baseRevenue * maxPotentialMultiplier;
  const potentialEfficiency = (annualRevenue / potentialRevenue) * 100;
  const dailyOpportunityCost = (potentialRevenue - annualRevenue) / 365;

  return {
    revenue: annualRevenue,
    traffic: monthlyTraffic,
    conversionRate,
    roas,
    overallScore,
    grossProfit,
    netProfit,
    grossMargin,
    netMargin,
    cogsPercent,
    marketingPercent,
    opsPercent,
    potentialRevenue,
    potentialEfficiency,
    dailyOpportunityCost
  };
}

export function applyScenario(basePillars: Pillar[], multiplier: number): Pillar[] {
  const maxMultiplier = 60;
  const progress = Math.min(1, multiplier / maxMultiplier);
  
  return basePillars.map(p => {
    const targetScore = 85 + (p.score / 100) * 10;
    const newScore = p.score + (targetScore - p.score) * progress;
    return {
      ...p,
      score: Math.min(95, Math.round(newScore))
    };
  });
}
