import { motion } from "framer-motion";
import { ArrowRight, TrendingUp, Package, Megaphone, Settings, DollarSign } from "lucide-react";
import type { KPIResult } from "@/lib/simulator-data";

interface PNLTransformationProps {
  currentKpis: KPIResult;
  optimizedKpis: KPIResult;
  baseRevenue: number;
}

export function PNLTransformation({ currentKpis, optimizedKpis, baseRevenue }: PNLTransformationProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(val);
  };

  const monthlyRevenue = currentKpis.revenue / 12;
  const monthlyOptimizedRevenue = optimizedKpis.revenue / 12;
  const monthlyNetProfit = currentKpis.netProfit / 12;
  const monthlyOptimizedNetProfit = optimizedKpis.netProfit / 12;
  const profitMultiple = monthlyOptimizedNetProfit / monthlyNetProfit;

  const lineItems = [
    {
      label: "Revenue",
      currentValue: monthlyRevenue,
      optimizedValue: monthlyOptimizedRevenue,
      icon: DollarSign,
      isPercent: false
    },
    {
      label: "COGS",
      currentValue: currentKpis.cogsPercent,
      optimizedValue: optimizedKpis.cogsPercent,
      icon: Package,
      isPercent: true,
      isExpense: true
    },
    {
      label: "Marketing",
      currentValue: currentKpis.marketingPercent,
      optimizedValue: optimizedKpis.marketingPercent,
      icon: Megaphone,
      isPercent: true,
      isExpense: true
    },
    {
      label: "Operations",
      currentValue: currentKpis.opsPercent,
      optimizedValue: optimizedKpis.opsPercent,
      icon: Settings,
      isPercent: true,
      isExpense: true
    }
  ];

  return (
    <section className="py-20 container mx-auto px-4">
      <div className="text-center mb-12">
        <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
          P&L <span className="text-primary">Transformation</span>
        </h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          PRISM analysis reveals not just revenue potential, but profit transformation. 
          Revenue is vanity—profit is sanity.
        </p>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="bg-card/50 backdrop-blur-md border border-white/10 rounded-2xl p-8">
          {/* Header */}
          <div className="grid grid-cols-3 gap-4 mb-6 pb-4 border-b border-white/10">
            <div className="text-sm font-medium text-muted-foreground">Line Item</div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Current State</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-primary uppercase tracking-wider flex items-center justify-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Optimized
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-4">
            {lineItems.map((item, index) => {
              const Icon = item.icon;
              const delta = item.isPercent 
                ? item.currentValue - item.optimizedValue 
                : item.optimizedValue - item.currentValue;
              const improved = item.isExpense ? delta > 0 : delta > 0;
              
              return (
                <motion.div 
                  key={item.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="grid grid-cols-3 gap-4 items-center py-3 border-b border-white/5 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      item.isExpense ? 'bg-destructive/10' : 'bg-primary/10'
                    }`}>
                      <Icon className={`w-4 h-4 ${item.isExpense ? 'text-destructive/70' : 'text-primary'}`} />
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  
                  <div className="text-center">
                    <span className="font-mono text-lg">
                      {item.isPercent ? `${item.currentValue.toFixed(0)}%` : formatCurrency(item.currentValue)}
                    </span>
                  </div>
                  
                  <div className="text-center flex items-center justify-center gap-2">
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    <span className={`font-mono text-lg font-bold ${improved ? 'text-primary' : 'text-white'}`}>
                      {item.isPercent ? `${item.optimizedValue.toFixed(0)}%` : formatCurrency(item.optimizedValue)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Net Profit Summary */}
          <div className="mt-8 pt-6 border-t-2 border-primary/30">
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                  <DollarSign className="w-4 h-4 text-primary" />
                </div>
                <span className="font-bold text-lg">Net Profit</span>
              </div>
              
              <div className="text-center">
                <div className="font-mono text-xl">{formatCurrency(monthlyNetProfit)}</div>
                <div className="text-xs text-muted-foreground">
                  {currentKpis.netMargin.toFixed(1)}% margin
                </div>
              </div>
              
              <div className="text-center flex flex-col items-center">
                <div className="flex items-center gap-2">
                  <ArrowRight className="w-4 h-4 text-primary" />
                  <span className="font-mono text-2xl font-bold text-primary">
                    {formatCurrency(monthlyOptimizedNetProfit)}
                  </span>
                </div>
                <div className="text-xs text-primary/80">
                  {optimizedKpis.netMargin.toFixed(1)}% margin
                </div>
              </div>
            </div>
          </div>

          {/* Profit Impact Highlight */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-6 p-4 rounded-xl bg-gradient-to-r from-primary/20 to-green-500/20 border border-primary/30 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="text-3xl">💰</div>
              <div>
                <div className="font-bold text-lg">Profit Increase: {profitMultiple.toFixed(1)}x</div>
                <div className="text-sm text-muted-foreground">
                  {formatCurrency(monthlyOptimizedNetProfit - monthlyNetProfit)} more per month
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted-foreground">Annual Impact</div>
              <div className="font-mono font-bold text-xl text-primary">
                +{formatCurrency((monthlyOptimizedNetProfit - monthlyNetProfit) * 12)}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
