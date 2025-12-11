import { motion } from "framer-motion";
import { AlertTriangle, TrendingUp, Zap } from "lucide-react";
import type { KPIResult } from "@/lib/simulator-data";

interface PotentialCalculatorHeaderProps {
  kpis: KPIResult;
  baseRevenue: number;
}

export function PotentialCalculatorHeader({ kpis, baseRevenue }: PotentialCalculatorHeaderProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(val);
  };

  const monthlyRevenue = kpis.revenue / 12;
  const monthlyPotential = kpis.potentialRevenue / 12;

  return (
    <motion.div 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-destructive/10 via-card/50 to-primary/10 border border-white/10 backdrop-blur-sm"
    >
      <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
        {/* Efficiency Gauge */}
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="text-white/10"
              />
              <motion.path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="url(#gradient)"
                strokeWidth="3"
                strokeDasharray={`${kpis.potentialEfficiency}, 100`}
                initial={{ strokeDasharray: "0, 100" }}
                animate={{ strokeDasharray: `${kpis.potentialEfficiency}, 100` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="hsl(var(--destructive))" />
                  <stop offset="100%" stopColor="hsl(var(--primary))" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-mono font-bold text-primary">
                {kpis.potentialEfficiency.toFixed(0)}%
              </span>
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Operating at</div>
            <div className="text-xl font-bold">
              <span className={kpis.potentialEfficiency < 50 ? "text-destructive" : "text-primary"}>
                {kpis.potentialEfficiency.toFixed(0)}%
              </span>
              <span className="text-muted-foreground text-sm font-normal ml-1">of potential</span>
            </div>
          </div>
        </div>

        {/* Revenue Comparison */}
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Current</div>
            <div className="text-2xl font-mono font-bold text-white">
              {formatCurrency(monthlyRevenue)}
              <span className="text-xs text-muted-foreground font-normal">/mo</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <div className="w-16 h-0.5 bg-gradient-to-r from-white/20 to-primary"></div>
          </div>
          
          <div className="text-center">
            <div className="text-xs text-primary uppercase tracking-wider mb-1 flex items-center gap-1 justify-center">
              <Zap className="w-3 h-3" />
              PRISM Potential
            </div>
            <div className="text-2xl font-mono font-bold text-primary">
              {formatCurrency(monthlyPotential)}
              <span className="text-xs text-primary/70 font-normal">/mo</span>
            </div>
          </div>
        </div>

        {/* Daily Opportunity Cost */}
        <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-rose-500/25 border-2 border-rose-500/60 shadow-lg shadow-rose-500/10">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
          <div>
            <div className="text-xs text-rose-300 uppercase tracking-wider font-medium">Daily Opportunity Cost</div>
            <div className="text-xl font-mono font-bold text-rose-400">
              {formatCurrency(kpis.dailyOpportunityCost)}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
