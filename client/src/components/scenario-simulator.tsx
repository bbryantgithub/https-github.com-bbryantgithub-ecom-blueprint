import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { 
  TrendingUp, 
  DollarSign, 
  Users, 
  Target, 
  BarChart3,
  AlertTriangle,
  Sparkles,
  Play,
  Pause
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
  const [isPlaying, setIsPlaying] = useState(true);
  const scenarioOrder = ['current', 'conservative', 'moderate', 'aggressive'];
  const scenarioRef = useRef(selectedScenario);
  const onChangeRef = useRef(onScenarioChange);
  
  // Keep refs updated
  useEffect(() => {
    scenarioRef.current = selectedScenario;
    onChangeRef.current = onScenarioChange;
  }, [selectedScenario, onScenarioChange]);
  
  // Auto-cycle through scenarios - stable interval that doesn't reset
  useEffect(() => {
    if (!isPlaying) return;
    
    const interval = setInterval(() => {
      const currentIndex = scenarioOrder.indexOf(scenarioRef.current);
      const nextIndex = (currentIndex + 1) % scenarioOrder.length;
      onChangeRef.current(scenarioOrder[nextIndex]);
    }, 3000); // 3 seconds per scenario
    
    return () => clearInterval(interval);
  }, [isPlaying]);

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

      {/* Optimization Level Display with Play/Pause */}
      <Card className="bg-card/50 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center hover:bg-primary/30 transition-colors"
                data-testid="button-play-pause"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 text-primary" />
                ) : (
                  <Play className="w-4 h-4 text-primary ml-0.5" />
                )}
              </button>
              <div>
                <span className="text-sm font-medium flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Optimization Level
                </span>
                <span className="text-xs text-muted-foreground">
                  {isPlaying ? 'Auto-cycling scenarios' : 'Paused - click to resume'}
                </span>
              </div>
            </div>
            <span className="text-2xl font-mono font-bold text-primary">
              +{optimizationLevel}%
            </span>
          </div>
          
          {/* Progress dots */}
          <div className="flex justify-center gap-2 mt-4">
            {scenarioOrder.map((id, index) => (
              <div 
                key={id}
                className={`h-2 rounded-full transition-all duration-500 ${
                  selectedScenario === id 
                    ? 'w-8 bg-primary' 
                    : 'w-2 bg-white/20'
                }`}
              />
            ))}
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

      {/* Key Performance Indicators */}
      <Card className="bg-card/30 border-white/10">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Key Performance Indicators</span>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-background/30 border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Conversion Rate</div>
              <div className="text-lg font-mono font-bold text-primary">
                {(2.1 + (optimizationLevel / 100) * 1.5).toFixed(2)}%
              </div>
              <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3" />
                +{((optimizationLevel / 100) * 1.5).toFixed(2)}%
              </div>
            </div>
            
            <div className="p-3 rounded-lg bg-background/30 border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Avg Order Value</div>
              <div className="text-lg font-mono font-bold text-primary">
                ${(85 + (optimizationLevel / 100) * 35).toFixed(0)}
              </div>
              <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3" />
                +${((optimizationLevel / 100) * 35).toFixed(0)}
              </div>
            </div>
            
            <div className="p-3 rounded-lg bg-background/30 border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Cart Abandonment</div>
              <div className="text-lg font-mono font-bold text-amber-400">
                {(72 - (optimizationLevel / 100) * 15).toFixed(1)}%
              </div>
              <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3 rotate-180" />
                -{((optimizationLevel / 100) * 15).toFixed(1)}%
              </div>
            </div>
            
            <div className="p-3 rounded-lg bg-background/30 border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Customer LTV</div>
              <div className="text-lg font-mono font-bold text-primary">
                ${(320 + (optimizationLevel / 100) * 180).toFixed(0)}
              </div>
              <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3" />
                +${((optimizationLevel / 100) * 180).toFixed(0)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
