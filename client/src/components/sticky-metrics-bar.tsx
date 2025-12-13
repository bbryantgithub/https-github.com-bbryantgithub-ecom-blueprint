import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, AlertCircle, DollarSign, Zap } from "lucide-react";

interface StickyMetricsBarProps {
  baseRevenue: number;
  optimizedRevenue: number;
  moneyLeftOnTable: number;
  marginalGain: number;
  isVisible: boolean;
}

export function StickyMetricsBar({ 
  baseRevenue, 
  optimizedRevenue, 
  moneyLeftOnTable, 
  marginalGain,
  isVisible 
}: StickyMetricsBarProps) {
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
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="hidden lg:block fixed top-16 left-0 right-0 z-50 bg-gradient-to-r from-background via-card to-background border-b-2 border-primary/40 shadow-[0_4px_30px_rgba(0,255,255,0.15)]"
          data-testid="sticky-metrics-bar"
        >
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-center gap-4 md:gap-8 flex-wrap">
              <div className="flex items-center gap-3 px-4 py-2 bg-card/50 rounded-lg border border-border">
                <DollarSign className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground tracking-wide">Current</div>
                  <div className="font-mono font-bold text-lg text-foreground">{formatCurrency(baseRevenue)}</div>
                </div>
              </div>
              
              <div className="flex items-center">
                <Zap className="w-6 h-6 text-primary animate-pulse" />
              </div>
              
              <div className="flex items-center gap-3 px-4 py-2 bg-primary/10 rounded-lg border border-primary/40 shadow-[0_0_20px_rgba(0,255,255,0.2)]">
                <TrendingUp className="w-5 h-5 text-primary" />
                <div>
                  <div className="text-[10px] uppercase text-primary tracking-wide">Potential</div>
                  <motion.div 
                    key={optimizedRevenue}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    className="font-mono font-bold text-lg text-primary"
                  >
                    {formatCurrency(optimizedRevenue)}
                  </motion.div>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-3 px-5 py-2 bg-destructive/15 rounded-lg border-2 border-destructive/50 shadow-[0_0_20px_rgba(239,68,68,0.2)]">
                <AlertCircle className="w-5 h-5 text-destructive animate-pulse" />
                <div>
                  <div className="text-[10px] uppercase text-destructive tracking-wide">Money on Table</div>
                  <motion.div 
                    key={moneyLeftOnTable}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    className="font-mono font-bold text-xl text-destructive"
                  >
                    {formatCurrency(moneyLeftOnTable)}
                  </motion.div>
                </div>
              </div>
              
              <div className="px-4 py-2 rounded-full bg-primary/20 border-2 border-primary/50">
                <motion.span 
                  key={marginalGain}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  className="font-mono font-bold text-lg text-primary"
                >
                  +{marginalGain.toFixed(1)}%
                </motion.span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
