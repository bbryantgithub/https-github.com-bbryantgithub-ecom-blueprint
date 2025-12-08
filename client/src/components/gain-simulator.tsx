import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import { TrendingUp, AlertTriangle, Sliders } from "lucide-react";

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
  currentTotal
}: GainSimulatorProps) {
  
  const improvement = ((currentTotal - originalTotal) / originalTotal) * 100;
  
  return (
    <div className="h-full flex flex-col">
      <Card className="bg-card/50 backdrop-blur border-primary/20 shadow-lg flex-1 flex flex-col">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-display flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-primary" />
              Adjust Pillars
            </span>
            <span className="text-sm font-mono text-primary bg-primary/10 px-2 py-1 rounded">
              +{improvement.toFixed(1)}%
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col min-h-0 pt-0">
          {/* Global Improvement Slider */}
          <div className="space-y-2 pb-4 border-b border-border/50 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Global Boost (all pillars)</span>
              <span className="text-primary font-mono font-bold">+{marginalGain}%</span>
            </div>
            <Slider
              value={[marginalGain]}
              min={0}
              max={20}
              step={1}
              onValueChange={(val) => setMarginalGain(val[0])}
              className="[&_.range]:bg-primary"
              data-testid="slider-global-gain"
            />
          </div>

          {/* Individual Pillar Sliders */}
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-3">
              {pillars.map((pillar) => (
                <motion.div 
                  key={pillar.name}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-1.5"
                >
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium flex items-center gap-1.5 text-xs">
                      {pillar.score < 60 && (
                        <AlertTriangle className="w-3 h-3 text-destructive" />
                      )}
                      {pillar.name}
                    </span>
                    <span className={`font-mono text-xs ${pillar.score < 60 ? 'text-destructive' : 'text-primary/80'}`}>
                      {pillar.score.toFixed(0)}%
                    </span>
                  </div>
                  <Slider
                    value={[pillar.score]}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={(val) => onUpdatePillar(pillar.name, val[0])}
                    className={`h-1.5 ${pillar.score < 60 ? '[&_.range]:bg-destructive' : '[&_.range]:bg-primary/50'}`}
                    data-testid={`slider-pillar-${pillar.name.toLowerCase().replace(/\s+/g, '-')}`}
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
