import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  TrendingUp, 
  DollarSign, 
  Users, 
  Target, 
  BarChart3,
  ChevronDown,
  Sparkles,
  AlertTriangle
} from "lucide-react";
import { SCENARIOS, type Scenario, type Pillar, type KPIResult } from "@/lib/simulator-data";

interface ScenarioSimulatorProps {
  selectedScenario: string;
  onScenarioChange: (scenarioId: string) => void;
  optimizationLevel: number;
  onOptimizationChange: (level: number) => void;
  kpis: KPIResult;
  baseRevenue: number;
  pillars: Pillar[];
  onPillarChange: (name: string, value: number) => void;
}

export function ScenarioSimulator({
  selectedScenario,
  onScenarioChange,
  optimizationLevel,
  onOptimizationChange,
  kpis,
  baseRevenue,
  pillars,
  onPillarChange
}: ScenarioSimulatorProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(val);
  };

  const formatNumber = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(val);
  };

  const revenueGain = kpis.revenue - baseRevenue;
  const revenueGainPct = ((kpis.revenue - baseRevenue) / baseRevenue) * 100;

  return (
    <div className="space-y-6">
      {/* Scenario Selection */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {SCENARIOS.map((scenario) => (
          <motion.button
            key={scenario.id}
            onClick={() => onScenarioChange(scenario.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`
              relative p-4 rounded-xl border-2 text-left transition-all duration-300
              ${selectedScenario === scenario.id 
                ? 'border-primary bg-primary/10 shadow-[0_0_20px_rgba(0,255,255,0.2)]' 
                : 'border-white/10 bg-card/30 hover:border-white/20 hover:bg-card/50'}
            `}
            data-testid={`scenario-${scenario.id}`}
          >
            {selectedScenario === scenario.id && (
              <motion.div 
                layoutId="scenarioIndicator"
                className="absolute inset-0 rounded-xl border-2 border-primary"
              />
            )}
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <span className={`
                  text-xs font-mono font-bold px-2 py-0.5 rounded
                  ${scenario.id === 'current' ? 'bg-muted text-muted-foreground' : ''}
                  ${scenario.id === 'conservative' ? 'bg-yellow-500/20 text-yellow-400' : ''}
                  ${scenario.id === 'moderate' ? 'bg-primary/20 text-primary' : ''}
                  ${scenario.id === 'aggressive' ? 'bg-green-500/20 text-green-400' : ''}
                `}>
                  {scenario.label}
                </span>
                {selectedScenario === scenario.id && (
                  <Sparkles className="w-4 h-4 text-primary" />
                )}
              </div>
              <div className="font-semibold text-sm">{scenario.name}</div>
              <div className="text-[10px] text-muted-foreground mt-1 line-clamp-2">
                {scenario.description}
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Master Optimization Slider */}
      <Card className="bg-card/50 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Optimization Level
            </span>
            <span className="text-lg font-mono font-bold text-primary">
              +{optimizationLevel}%
            </span>
          </div>
          <Slider
            value={[optimizationLevel]}
            min={0}
            max={25}
            step={1}
            onValueChange={(val) => onOptimizationChange(val[0])}
            className="[&_.range]:bg-gradient-to-r [&_.range]:from-yellow-500 [&_.range]:via-primary [&_.range]:to-green-500"
            data-testid="slider-optimization-level"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground mt-2">
            <span>Current</span>
            <span>Conservative</span>
            <span>Moderate</span>
            <span>Aggressive</span>
          </div>
        </CardContent>
      </Card>

      {/* KPI Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <motion.div 
          key={`revenue-${kpis.revenue}`}
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/30"
        >
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-primary" />
            <span className="text-xs text-primary uppercase font-medium">Revenue</span>
          </div>
          <div className="font-mono font-bold text-xl text-primary">
            {formatCurrency(kpis.revenue)}
          </div>
          {revenueGain > 0 && (
            <div className="text-xs text-primary/80 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              +{formatCurrency(revenueGain)}
            </div>
          )}
        </motion.div>

        <motion.div 
          key={`traffic-${kpis.traffic}`}
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          className="p-4 rounded-xl bg-card/50 border border-border"
        >
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground uppercase font-medium">Traffic/Mo</span>
          </div>
          <div className="font-mono font-bold text-xl">
            {formatNumber(kpis.traffic)}
          </div>
        </motion.div>

        <motion.div 
          key={`cvr-${kpis.conversionRate}`}
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          className="p-4 rounded-xl bg-card/50 border border-border"
        >
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground uppercase font-medium">Conv. Rate</span>
          </div>
          <div className="font-mono font-bold text-xl">
            {kpis.conversionRate.toFixed(2)}%
          </div>
        </motion.div>

        <motion.div 
          key={`roas-${kpis.roas}`}
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          className="p-4 rounded-xl bg-card/50 border border-border"
        >
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground uppercase font-medium">ROAS</span>
          </div>
          <div className="font-mono font-bold text-xl">
            {kpis.roas.toFixed(1)}x
          </div>
        </motion.div>
      </div>

      {/* Money Left on Table Highlight */}
      <AnimatePresence>
        {revenueGain > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 rounded-xl bg-rose-500/20 border-2 border-rose-500/60 flex items-center justify-between shadow-lg shadow-rose-500/10"
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <div>
                <div className="text-sm font-semibold text-rose-400">Money Left on Table</div>
                <div className="text-xs text-rose-300/80">Annual revenue opportunity you're missing</div>
              </div>
            </div>
            <div className="text-2xl font-mono font-bold text-rose-400">
              {formatCurrency(revenueGain)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Pillar Controls */}
      <Card className="bg-card/30 border-white/10">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">Fine-Tune Individual Pillars</span>
            </div>
            <span className="text-xs text-muted-foreground">
              {pillars.filter(p => p.score < 60).length} need attention
            </span>
          </div>
          
          {/* Preview: Show 4 key pillars always visible */}
          <div className="space-y-3 mb-3">
            {pillars.slice(0, 4).map((pillar) => (
              <div key={pillar.name} className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="font-medium flex items-center gap-1.5 text-xs">
                    {pillar.score < 60 && (
                      <AlertTriangle className="w-3 h-3 text-rose-400" />
                    )}
                    {pillar.name}
                  </span>
                  <span className={`font-mono text-xs font-bold ${pillar.score < 60 ? 'text-rose-400' : 'text-primary'}`}>
                    {pillar.score.toFixed(0)}%
                  </span>
                </div>
                <Slider
                  value={[pillar.score]}
                  min={0}
                  max={100}
                  step={1}
                  onValueChange={(val) => onPillarChange(pillar.name, val[0])}
                  className="h-2"
                />
              </div>
            ))}
          </div>

          {/* Expandable: More pillars */}
          <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
            <CollapsibleTrigger asChild>
              <Button 
                variant="outline" 
                size="sm"
                className="w-full justify-center gap-2 border-white/10 hover:bg-white/5 text-xs"
                data-testid="toggle-advanced"
              >
                <span>{showAdvanced ? 'Show Less' : `Show All ${pillars.length} Pillars`}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-3 mt-4 pt-4 border-t border-white/10">
                {pillars.slice(4).map((pillar) => (
                  <div key={pillar.name} className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-medium flex items-center gap-1.5 text-xs">
                        {pillar.score < 60 && (
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                        )}
                        {pillar.name}
                        <span className="text-[10px] text-muted-foreground">({pillar.category})</span>
                      </span>
                      <span className={`font-mono text-xs font-bold ${pillar.score < 60 ? 'text-rose-400' : 'text-primary'}`}>
                        {pillar.score.toFixed(0)}%
                      </span>
                    </div>
                    <Slider
                      value={[pillar.score]}
                      min={0}
                      max={100}
                      step={1}
                      onValueChange={(val) => onPillarChange(pillar.name, val[0])}
                      className="h-2"
                    />
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </div>
  );
}
