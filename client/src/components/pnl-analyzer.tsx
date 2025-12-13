import { useState } from "react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar } from "recharts";
import { TrendingUp, DollarSign, Users, ShoppingCart, Percent, ArrowUpRight, Target } from "lucide-react";

const blueprintPillars = [
  { id: "traffic", name: "Traffic Drivers", icon: Users, color: "#22d3ee" },
  { id: "conversion", name: "Conversion Drivers", icon: Target, color: "#a78bfa" },
  { id: "experience", name: "Customer Experience", icon: ShoppingCart, color: "#34d399" },
  { id: "retention", name: "Retention", icon: TrendingUp, color: "#fbbf24" },
  { id: "costs", name: "Costs", icon: DollarSign, color: "#f87171" },
];

const metricsData = [
  { month: "Jan", traffic: 280000, revenue: 720000, transactions: 4200, aov: 171, margin: 12, cr: 1.5 },
  { month: "Feb", traffic: 295000, revenue: 755000, transactions: 4350, aov: 174, margin: 13, cr: 1.47 },
  { month: "Mar", traffic: 310000, revenue: 798000, transactions: 4520, aov: 177, margin: 14, cr: 1.46 },
  { month: "Apr", traffic: 325000, revenue: 845000, transactions: 4750, aov: 178, margin: 15.5, cr: 1.46 },
  { month: "May", traffic: 342000, revenue: 905000, transactions: 5020, aov: 180, margin: 17, cr: 1.47 },
  { month: "Jun", traffic: 360000, revenue: 972000, transactions: 5350, aov: 182, margin: 19, cr: 1.49 },
  { month: "Jul", traffic: 378000, revenue: 1045000, transactions: 5680, aov: 184, margin: 21, cr: 1.5 },
  { month: "Aug", traffic: 398000, revenue: 1125000, transactions: 6050, aov: 186, margin: 23.5, cr: 1.52 },
  { month: "Sep", traffic: 420000, revenue: 1215000, transactions: 6480, aov: 188, margin: 26, cr: 1.54 },
  { month: "Oct", traffic: 445000, revenue: 1320000, transactions: 6950, aov: 190, margin: 28.5, cr: 1.56 },
  { month: "Nov", traffic: 470000, revenue: 1435000, transactions: 7480, aov: 192, margin: 31, cr: 1.59 },
  { month: "Dec", traffic: 500000, revenue: 1560000, transactions: 8050, aov: 194, margin: 33.8, cr: 1.61 },
];

const pillarImpacts = {
  traffic: { 
    metrics: ["traffic", "revenue"],
    description: "Accelerating qualified traffic through SEO, paid media, and partnerships",
    improvements: ["+56% organic sessions", "+2.1x paid traffic efficiency", "+340% referral traffic"]
  },
  conversion: { 
    metrics: ["cr", "transactions"],
    description: "Optimizing every touchpoint from landing to checkout",
    improvements: ["+0.7% conversion rate", "-23% cart abandonment", "+15% checkout completion"]
  },
  experience: { 
    metrics: ["aov", "transactions"],
    description: "Elevating the shopping journey to increase basket size",
    improvements: ["+$23 average order value", "+45% cross-sell rate", "+18% upsell acceptance"]
  },
  retention: { 
    metrics: ["revenue", "margin"],
    description: "Building customer lifetime value through strategic retention",
    improvements: ["+62% repeat purchase rate", "+3.2x email revenue", "-35% churn rate"]
  },
  costs: { 
    metrics: ["margin"],
    description: "Optimizing operational costs while maintaining quality",
    improvements: ["-10% COGS", "-17% operations", "+21.9% net margin improvement"]
  },
};

export function PNLAnalyzer() {
  const [activePillar, setActivePillar] = useState<string>("traffic");
  const [hoveredMetric, setHoveredMetric] = useState<string | null>(null);

  const currentPillar = pillarImpacts[activePillar as keyof typeof pillarImpacts];
  const PillarIcon = blueprintPillars.find(p => p.id === activePillar)?.icon || Users;

  const formatValue = (value: number, key: string) => {
    if (key === "traffic") return `${(value / 1000).toFixed(0)}K`;
    if (key === "revenue") return `$${(value / 1000).toFixed(0)}K`;
    if (key === "transactions") return value.toLocaleString();
    if (key === "aov") return `$${value}`;
    if (key === "margin" || key === "cr") return `${value}%`;
    return value;
  };

  return (
    <section className="hidden md:block py-24 container mx-auto px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-display font-bold leading-tight mb-4">
            The P&L <span className="text-primary">Truth Serum</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Do you know your operating margin? It's the single most important number in your business.
          </p>
        </div>

        {/* Operating Margin Explainer */}
        <div className="bg-card/30 border border-white/10 rounded-2xl p-8 mb-12">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-2xl font-display font-bold mb-4 flex items-center gap-3">
                <Percent className="w-6 h-6 text-primary" />
                Why Operating Margin Matters
              </h3>
              <p className="text-muted-foreground mb-4 leading-relaxed">
                Revenue is vanity—<span className="text-foreground font-semibold">margin is sanity</span>. A business doing $10M at 5% margin keeps $500K. The same business at 20% margin keeps $2M. That's 4x the profit without selling more.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                We calculate your true operating margin by analyzing dozens of variables across 5 pillars, then show you exactly where the leaks are and how to plug them.
              </p>
            </div>
            <div className="bg-black/40 rounded-xl p-6 border border-primary/20">
              <div className="text-center">
                <div className="text-sm text-muted-foreground mb-2">Operating Margin Formula</div>
                <div className="text-2xl font-mono text-primary mb-4">
                  (Revenue − Costs) ÷ Revenue × 100
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-primary/10 rounded-lg p-3">
                    <div className="text-muted-foreground">Typical eComm</div>
                    <div className="text-xl font-bold text-yellow-500">8-12%</div>
                  </div>
                  <div className="bg-primary/10 rounded-lg p-3">
                    <div className="text-muted-foreground">Optimized</div>
                    <div className="text-xl font-bold text-primary">25-35%</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Blueprint Pillars Tabs */}
        <div className="mb-8">
          <div className="text-center mb-6">
            <h3 className="text-xl font-display font-semibold mb-2">The 5 Pillars That Drive Margin</h3>
            <p className="text-sm text-muted-foreground">Click each pillar to see how it impacts your key metrics</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {blueprintPillars.map((pillar) => {
              const Icon = pillar.icon;
              const isActive = activePillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  onClick={() => setActivePillar(pillar.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg transition-all ${
                    isActive 
                      ? "bg-primary text-background font-semibold shadow-[0_0_20px_hsl(var(--primary)/0.3)]" 
                      : "bg-card/50 border border-white/10 hover:border-primary/30 text-muted-foreground hover:text-foreground"
                  }`}
                  data-testid={`pillar-${pillar.id}`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm">{pillar.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Chart + Pillar Details */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Chart */}
          <div className="lg:col-span-2 bg-card/30 border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h4 className="font-display font-semibold">12-Month Transformation</h4>
              <div className="flex gap-4 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-primary"></span>
                  Margin %
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-cyan-400/50"></span>
                  Revenue
                </span>
              </div>
            </div>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metricsData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMargin" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fill: '#888', fontSize: 12 }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} />
                  <YAxis 
                    yAxisId="left" 
                    tick={{ fill: '#888', fontSize: 12 }} 
                    axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis 
                    yAxisId="right" 
                    orientation="right" 
                    tick={{ fill: '#888', fontSize: 12 }} 
                    axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                    tickFormatter={(v) => `$${(v/1000000).toFixed(1)}M`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px'
                    }}
                    labelStyle={{ color: 'white', fontWeight: 'bold' }}
                    formatter={(value: number, name: string) => {
                      if (name === "margin") return [`${value}%`, "Margin"];
                      if (name === "revenue") return [`$${(value/1000).toFixed(0)}K`, "Revenue"];
                      if (name === "cr") return [`${value}%`, "Conversion Rate"];
                      return [value, name];
                    }}
                  />
                  <Area 
                    yAxisId="right"
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#22d3ee" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorRevenue)" 
                  />
                  <Area 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="margin" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorMargin)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            
            {/* Metric Cards */}
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mt-6">
              {[
                { key: "traffic", label: "Traffic", start: "280K", end: "500K", change: "+79%" },
                { key: "revenue", label: "Revenue", start: "$720K", end: "$1.56M", change: "+117%" },
                { key: "transactions", label: "Orders", start: "4,200", end: "8,050", change: "+92%" },
                { key: "aov", label: "AOV", start: "$171", end: "$194", change: "+13%" },
                { key: "cr", label: "Conv. Rate", start: "1.5%", end: "1.61%", change: "+7%" },
                { key: "margin", label: "Margin", start: "12%", end: "33.8%", change: "+182%" },
              ].map((metric) => (
                <div 
                  key={metric.key}
                  className={`bg-black/30 rounded-lg p-3 text-center border transition-all ${
                    currentPillar.metrics.includes(metric.key) 
                      ? "border-primary/50 bg-primary/10" 
                      : "border-white/5"
                  }`}
                >
                  <div className="text-xs text-muted-foreground mb-1">{metric.label}</div>
                  <div className="text-sm font-mono font-semibold text-foreground">{metric.end}</div>
                  <div className="text-xs text-primary">{metric.change}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Pillar Details */}
          <div className="bg-card/30 border border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
                <PillarIcon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h4 className="font-display font-semibold">
                  {blueprintPillars.find(p => p.id === activePillar)?.name}
                </h4>
                <p className="text-xs text-muted-foreground">Impact Analysis</p>
              </div>
            </div>
            
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
              {currentPillar.description}
            </p>
            
            <div className="space-y-3">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Key Improvements
              </div>
              {currentPillar.improvements.map((improvement, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-lg px-3 py-2"
                >
                  <ArrowUpRight className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-sm">{improvement}</span>
                </motion.div>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-white/10">
              <div className="text-xs text-muted-foreground mb-2">Metrics Impacted</div>
              <div className="flex flex-wrap gap-2">
                {currentPillar.metrics.map((metric) => (
                  <span 
                    key={metric}
                    className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full font-mono"
                  >
                    {metric.toUpperCase()}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
