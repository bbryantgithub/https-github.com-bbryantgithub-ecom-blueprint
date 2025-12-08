import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, AlertCircle, DollarSign, ArrowRight } from "lucide-react";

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
          className="fixed top-16 left-0 right-0 z-40 bg-background/95 backdrop-blur-md border-b border-primary/20 shadow-lg shadow-black/20"
          data-testid="sticky-metrics-bar"
        >
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-6 flex-wrap">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Current:</span>
                  <span className="font-mono font-semibold text-foreground">{formatCurrency(baseRevenue)}</span>
                </div>
                
                <ArrowRight className="w-4 h-4 text-primary hidden sm:block" />
                
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span className="text-sm text-primary">Potential:</span>
                  <motion.span 
                    key={optimizedRevenue}
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    className="font-mono font-bold text-primary"
                  >
                    {formatCurrency(optimizedRevenue)}
                  </motion.span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/10 border border-destructive/30">
                  <AlertCircle className="w-4 h-4 text-destructive" />
                  <span className="text-xs text-destructive/80 hidden sm:inline">Left on Table:</span>
                  <motion.span 
                    key={moneyLeftOnTable}
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    className="font-mono font-bold text-destructive"
                  >
                    {formatCurrency(moneyLeftOnTable)}
                  </motion.span>
                </div>
                
                <div className="px-3 py-1.5 rounded-full bg-primary/10 border border-primary/30">
                  <span className="font-mono font-bold text-primary text-sm">
                    +{marginalGain.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
