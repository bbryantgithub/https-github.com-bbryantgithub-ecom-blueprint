import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { motion } from "framer-motion";
import { Percent, TrendingUp, AlertTriangle } from "lucide-react";

interface GainSimulatorProps {
  pillars: any[];
  onUpdatePillar: (name: string, value: number) => void;
  marginalGain: number;
  setMarginalGain: (value: number) => void;
  originalTotal: number;
  currentTotal: number;
  revenueImpact: number;
  moneyLeftOnTable: number;
}

export function GainSimulator({ 
  pillars, 
  onUpdatePillar, 
  marginalGain, 
  setMarginalGain,
  originalTotal,
  currentTotal,
  revenueImpact,
  moneyLeftOnTable
}: GainSimulatorProps) {
  
  const improvement = ((currentTotal - originalTotal) / originalTotal) * 100;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(val);
  };
  
  return (
    <div className="space-y-6 h-full flex flex-col">
      <Card className="bg-card/50 backdrop-blur border-primary/20 shadow-lg shadow-primary/5 sticky top-20 z-30">
        <CardHeader>
          <CardTitle className="text-xl font-display flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Marginal Gains Simulator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Global Improvement</span>
              <span className="text-primary font-mono font-bold">+{marginalGain}%</span>
            </div>
            <Slider
              value={[marginalGain]}
              min={0}
              max={20}
              step={1}
              onValueChange={(val) => setMarginalGain(val[0])}
              className="[&_.range]:bg-primary"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Adjusting this slider simulates a {marginalGain}% improvement across all pillars simultaneously.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="p-4 rounded-lg bg-background/50 border border-border">
              <div className="text-xs text-muted-foreground uppercase mb-1">Potential Revenue</div>
              <div className="text-xl font-mono font-bold text-foreground">
                {formatCurrency(revenueImpact)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/30 relative overflow-hidden">
              <div className="absolute inset-0 bg-primary/5 animate-pulse"></div>
              <div className="text-xs text-primary uppercase mb-1 relative z-10">Money On Table</div>
              <div className="text-xl font-mono font-bold text-primary relative z-10">
                {formatCurrency(moneyLeftOnTable)}
              </div>
              <div className="text-[10px] text-primary/80 mt-1 font-mono relative z-10 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                +{improvement.toFixed(1)}% Gain
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="flex-1 bg-card/30 border-border/50 flex flex-col min-h-0">
        <CardHeader>
          <CardTitle className="text-lg font-display">Pillar Analysis</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 min-h-0 p-0">
          <ScrollArea className="h-[400px] px-6 pb-6">
            <div className="space-y-4">
              {pillars.map((pillar) => (
                <motion.div 
                  key={pillar.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-2"
                >
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium flex items-center gap-2">
                      {pillar.score < 60 && (
                        <AlertTriangle className="w-3 h-3 text-destructive animate-pulse" />
                      )}
                      {pillar.name}
                    </span>
                    <span className={`font-mono ${pillar.score < 60 ? 'text-destructive' : 'text-primary'}`}>
                      {pillar.score.toFixed(0)}%
                    </span>
                  </div>
                  <Slider
                    value={[pillar.score]}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={(val) => onUpdatePillar(pillar.name, val[0])}
                    className={`
                      ${pillar.score < 60 ? '[&_.range]:bg-destructive' : '[&_.range]:bg-primary/50'}
                    `}
                  />
                </motion.div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
