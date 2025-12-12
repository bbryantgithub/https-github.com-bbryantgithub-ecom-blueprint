import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, DollarSign, AlertTriangle } from "lucide-react";
import type { KPIResult } from "@/lib/simulator-data";

interface MobileStickyKPIsProps {
  kpis: KPIResult;
  baseRevenue: number;
  isVisible: boolean;
}

export function MobileStickyKPIs({ kpis, baseRevenue, isVisible }: MobileStickyKPIsProps) {
  const revenueGain = kpis.revenue - baseRevenue;
  const growthPct = ((kpis.revenue - baseRevenue) / baseRevenue) * 100;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(val);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-card/95 backdrop-blur-xl border-t border-primary/30 shadow-[0_-4px_30px_rgba(0,255,255,0.15)]"
        >
          <div className="px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 text-center border-r border-white/10">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">Revenue</div>
                <div className="text-lg font-mono font-bold text-primary">
                  {formatCurrency(kpis.revenue / 12)}
                  <span className="text-[10px] text-muted-foreground font-normal">/mo</span>
                </div>
              </div>
              
              <div className="flex-1 text-center border-r border-white/10">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">Growth</div>
                <div className="text-lg font-mono font-bold text-green-400 flex items-center justify-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  +{growthPct.toFixed(0)}%
                </div>
              </div>
              
              <div className="flex-1 text-center">
                <div className="text-[10px] text-rose-300 uppercase tracking-wider mb-0.5 flex items-center justify-center gap-1">
                  <AlertTriangle className="w-2.5 h-2.5" />
                  Left on Table
                </div>
                <div className="text-lg font-mono font-bold text-rose-400">
                  {formatCurrency(revenueGain)}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
