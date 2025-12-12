import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { ArrowUpRight, Users, DollarSign, MousePointerClick, RefreshCw, Mail, TrendingUp } from "lucide-react";

export function FlywheelComparison() {
  const [optimizationLevel, setOptimizationLevel] = useState(50);

  const lerp = (start: number, end: number, t: number) => {
    return start + (end - start) * (t / 100);
  };

  const metrics = [
    {
      label: "Monthly Revenue",
      icon: DollarSign,
      before: 85000,
      after: 215000,
      format: (v: number) => `$${(v / 1000).toFixed(1)}k`,
      color: "text-primary"
    },
    {
      label: "Traffic (Monthly)",
      icon: Users,
      before: 45000,
      after: 92000,
      format: (v: number) => `${(v / 1000).toFixed(1)}k`,
      color: "text-blue-400"
    },
    {
      label: "Conversion Rate",
      icon: MousePointerClick,
      before: 1.2,
      after: 2.8,
      format: (v: number) => `${v.toFixed(2)}%`,
      color: "text-emerald-400"
    },
    {
      label: "ROAS",
      icon: TrendingUp,
      before: 2.1,
      after: 4.8,
      format: (v: number) => `${v.toFixed(2)}x`,
      color: "text-purple-400"
    },
    {
      label: "Retention (LTV)",
      icon: RefreshCw,
      before: 55,
      after: 125,
      format: (v: number) => `$${v.toFixed(0)}`,
      color: "text-orange-400"
    },
    {
      label: "Subscribers",
      icon: Mail,
      before: 12000,
      after: 45000,
      format: (v: number) => `${(v / 1000).toFixed(1)}k`,
      color: "text-pink-400"
    }
  ];

  const velocity = lerp(1, 10, optimizationLevel);

  return (
    <section className="py-24 container mx-auto px-4 bg-black/40 border-y border-white/5 relative overflow-hidden">
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] pointer-events-none transition-opacity duration-500"
        style={{ opacity: 0.2 + (optimizationLevel / 200) }}
      ></div>

      <div className="text-center max-w-3xl mx-auto mb-12 relative z-10">
        <Badge variant="outline" className="mb-4 border-primary/30 bg-primary/5 text-primary px-3 py-1 text-xs rounded-full">
          Impact Analysis
        </Badge>
        <h2 className="text-4xl md:text-5xl font-display font-bold mb-6">
          The <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-cyan-200">Flywheel Effect</span>
        </h2>
        <p className="text-xl text-muted-foreground">
          Drag the slider to see how optimizing the 21 pillars accelerates every metric in your business simultaneously.
        </p>
      </div>

      <div className="max-w-5xl mx-auto relative z-10">
        
        {/* MOBILE LAYOUT: Velocity + Key Metrics Summary First */}
        <div className="md:hidden mb-8">
          <div className="bg-card/50 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                <motion.div 
                  className="absolute inset-0 rounded-full border-2 border-dashed border-primary/30"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20 - (optimizationLevel * 0.18), repeat: Infinity, ease: "linear" }}
                />
                <motion.div 
                  className="absolute inset-4 rounded-full border-2 border-cyan-500/20"
                  animate={{ rotate: -360 }}
                  transition={{ duration: 15 - (optimizationLevel * 0.12), repeat: Infinity, ease: "linear" }}
                />
                <div 
                  className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/10 to-cyan-500/10 blur-xl"
                  style={{ opacity: 0.2 + (optimizationLevel / 150) }}
                ></div>
                <div className="relative z-10 text-center">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">Velocity</div>
                  <div className="text-2xl font-bold font-display text-white">{velocity.toFixed(1)}x</div>
                </div>
              </div>
              
              <div className="flex-1 space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Revenue</span>
                  <span className="font-mono font-bold text-primary">{metrics[0].format(lerp(metrics[0].before, metrics[0].after, optimizationLevel))}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Conversion</span>
                  <span className="font-mono font-bold text-emerald-400">{metrics[2].format(lerp(metrics[2].before, metrics[2].after, optimizationLevel))}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">ROAS</span>
                  <span className="font-mono font-bold text-purple-400">{metrics[3].format(lerp(metrics[3].before, metrics[3].after, optimizationLevel))}</span>
                </div>
              </div>
            </div>
            
            <div className="text-center mb-4">
              <div className="text-xs font-mono text-primary mb-1">OPTIMIZATION LEVEL</div>
              <div className="text-2xl font-bold font-mono text-primary">{optimizationLevel}%</div>
            </div>
            
            <Slider
              value={[optimizationLevel]}
              min={0}
              max={100}
              step={1}
              onValueChange={(val) => setOptimizationLevel(val[0])}
              className="cursor-pointer py-2"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-2 font-mono">
              <span>Broken Spokes</span>
              <span>Optimized</span>
            </div>
          </div>
        </div>

        {/* MOBILE: All Metrics Grid */}
        <div className="md:hidden grid grid-cols-2 gap-3">
          {metrics.map((metric, i) => (
            <MobileMetricCard 
              key={i} 
              metric={metric} 
              level={optimizationLevel} 
              lerp={lerp} 
            />
          ))}
        </div>

        {/* DESKTOP LAYOUT: Original Layout */}
        <div className="hidden md:block">
          <div className="bg-card/50 backdrop-blur-md border border-white/10 p-8 rounded-2xl mb-12 shadow-2xl">
            <div className="flex justify-between items-end mb-6">
              <div>
                <div className="text-sm font-mono text-muted-foreground uppercase mb-2">Current State (Chaos)</div>
                <div className={`text-2xl font-bold font-display transition-colors duration-300 ${optimizationLevel < 30 ? 'text-white' : 'text-muted-foreground'}`}>Before</div>
              </div>
              <div className="text-center">
                <div className="text-xs font-mono text-primary mb-1">BLUEPRINT OPTIMIZATION</div>
                <div className="text-3xl font-bold font-mono text-primary">{optimizationLevel}%</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-mono text-muted-foreground uppercase mb-2">Future State (Symmetry)</div>
                <div className={`text-2xl font-bold font-display transition-colors duration-300 ${optimizationLevel > 70 ? 'text-primary' : 'text-muted-foreground'}`}>After</div>
              </div>
            </div>
            
            <Slider
              value={[optimizationLevel]}
              min={0}
              max={100}
              step={1}
              onValueChange={(val) => setOptimizationLevel(val[0])}
              className="cursor-pointer py-4"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-2 font-mono">
              <span>Broken Spokes</span>
              <span>Optimized Ecosystem</span>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-8 items-center">
            <div className="col-span-3 space-y-4">
              {metrics.slice(0, 3).map((metric, i) => (
                <MetricCard 
                  key={i} 
                  metric={metric} 
                  level={optimizationLevel} 
                  lerp={lerp} 
                  align="right"
                />
              ))}
            </div>

            <div className="col-span-6 flex justify-center">
              <div className="relative w-80 h-80 flex items-center justify-center">
                <motion.div 
                  className="absolute inset-0 rounded-full border-2 border-dashed border-primary/30"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20 - (optimizationLevel * 0.18), repeat: Infinity, ease: "linear" }}
                />
                <motion.div 
                  className="absolute inset-8 rounded-full border-2 border-cyan-500/20"
                  animate={{ rotate: -360 }}
                  transition={{ duration: 15 - (optimizationLevel * 0.12), repeat: Infinity, ease: "linear" }}
                />
                <div 
                  className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/10 to-cyan-500/10 blur-xl transition-all duration-500"
                  style={{ opacity: 0.2 + (optimizationLevel / 150), transform: `scale(${0.8 + (optimizationLevel / 200)})` }}
                ></div>
                <div className="relative z-10 text-center">
                  <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Velocity</div>
                  <div className="text-4xl font-bold font-display text-white tabular-nums">{velocity.toFixed(1)}x</div>
                </div>
              </div>
            </div>

            <div className="col-span-3 space-y-4">
              {metrics.slice(3, 6).map((metric, i) => (
                <MetricCard 
                  key={i} 
                  metric={metric} 
                  level={optimizationLevel} 
                  lerp={lerp} 
                  align="left"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MobileMetricCard({ metric, level, lerp }: any) {
  const currentValue = lerp(metric.before, metric.after, level);
  const growth = ((currentValue - metric.before) / metric.before) * 100;

  return (
    <Card className={`bg-card/30 border-white/5 overflow-hidden transition-all duration-300 ${level > 50 ? 'border-primary/20' : ''}`}>
      <CardContent className="p-3">
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0 ${level > 50 ? metric.color : 'text-muted-foreground'}`}>
            <metric.icon className="w-4 h-4" />
          </div>
          <p className="text-[10px] text-muted-foreground truncate">{metric.label}</p>
        </div>
        <div className="flex items-baseline justify-between">
          <div className={`text-lg font-bold font-mono ${level > 50 ? 'text-white' : 'text-muted-foreground'}`}>
            {metric.format(currentValue)}
          </div>
          {level > 0 && (
            <div className={`text-[10px] font-mono ${growth > 0 ? 'text-emerald-400' : 'text-muted-foreground'} flex items-center`}>
              {growth > 0 && <ArrowUpRight className="w-2 h-2 mr-0.5" />}
              {growth.toFixed(0)}%
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function MetricCard({ metric, level, lerp, align }: any) {
  const currentValue = lerp(metric.before, metric.after, level);
  const growth = ((currentValue - metric.before) / metric.before) * 100;

  return (
    <Card className={`bg-card/30 border-white/5 overflow-hidden transition-all duration-300 ${level > 50 ? 'border-primary/20 shadow-[0_0_15px_hsl(var(--primary)/0.05)]' : ''}`}>
      <CardContent className="p-4">
        <div className={`flex items-center gap-3 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
          <div className={`w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0 ${level > 50 ? metric.color : 'text-muted-foreground'}`}>
            <metric.icon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground truncate">{metric.label}</p>
            <div className="flex items-baseline gap-2 flex-wrap justify-end">
              <div className={`text-lg font-bold font-mono ${level > 50 ? 'text-white' : 'text-muted-foreground'}`}>
                {metric.format(currentValue)}
              </div>
              {level > 0 && (
                <div className={`text-[10px] font-mono ${growth > 0 ? 'text-emerald-400' : 'text-muted-foreground'} flex items-center`}>
                  {growth > 0 && <ArrowUpRight className="w-2 h-2 mr-0.5" />}
                  {growth.toFixed(0)}%
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="h-1 bg-white/5 mt-3 rounded-full overflow-hidden">
          <motion.div 
            className={`h-full ${level > 50 ? 'bg-primary' : 'bg-muted-foreground'}`}
            initial={{ width: 0 }}
            animate={{ width: `${(currentValue / metric.after) * 100}%` }}
            transition={{ type: "spring", stiffness: 100 }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
