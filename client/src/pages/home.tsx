import { useState, useMemo, useEffect, useRef } from "react";
import { BlueprintRadar } from "@/components/blueprint-radar";
import { ScenarioSimulator } from "@/components/scenario-simulator";
import { StickyMetricsBar } from "@/components/sticky-metrics-bar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ServicesTimeline } from "@/components/services-timeline";
import { TechStackSection } from "@/components/tech-stack-section";
import { PNLAnalyzer } from "@/components/pnl-analyzer";
import { ConversionTruth } from "@/components/conversion-truth";
import { UseCasesSection } from "@/components/use-cases-section";
import { FlywheelComparison } from "@/components/flywheel-comparison";
import { InfiniteLogoScroll } from "@/components/infinite-logo-scroll";
import { LeadCaptureDialog } from "@/components/lead-capture-dialog";
import { PotentialCalculatorHeader } from "@/components/potential-calculator-header";
import { PNLTransformation } from "@/components/pnl-transformation";
import { MarginLevers } from "@/components/margin-levers";
import { BlueprintOriginStory } from "@/components/blueprint-origin-story";
import { motion } from "framer-motion";
import gridBg from "@assets/generated_images/minimalist_digital_abstract_network_background.png";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Zap } from "lucide-react";
import { BASELINE_PILLARS, SCENARIOS, calculateKPIs, applyScenario, type Pillar } from "@/lib/simulator-data";

export default function Home() {
  const [basePillars] = useState<Pillar[]>(BASELINE_PILLARS);
  const [customPillars, setCustomPillars] = useState<Pillar[]>(BASELINE_PILLARS);
  const [selectedScenario, setSelectedScenario] = useState('current');
  const [optimizationLevel, setOptimizationLevel] = useState(0);
  const [baseRevenue] = useState(10000000);
  const [showStickyMetrics, setShowStickyMetrics] = useState(false);
  const simulatorSectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (headerRef.current && simulatorSectionRef.current) {
        const headerRect = headerRef.current.getBoundingClientRect();
        const simulatorRect = simulatorSectionRef.current.getBoundingClientRect();
        const isHeaderHidden = headerRect.bottom < 80;
        const isStillInSimulator = simulatorRect.bottom > 150;
        setShowStickyMetrics(isHeaderHidden && isStillInSimulator);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleScenarioChange = (scenarioId: string) => {
    setSelectedScenario(scenarioId);
    const scenario = SCENARIOS.find(s => s.id === scenarioId);
    if (scenario) {
      setOptimizationLevel(scenario.multiplier);
    }
  };

  const handleOptimizationChange = (level: number) => {
    setOptimizationLevel(level);
    if (level === 0) setSelectedScenario('current');
    else if (level <= 5) setSelectedScenario('conservative');
    else if (level <= 12) setSelectedScenario('moderate');
    else setSelectedScenario('aggressive');
  };

  const handlePillarChange = (name: string, value: number) => {
    setCustomPillars(prev => prev.map(p => 
      p.name === name ? { ...p, score: value } : p
    ));
  };

  const simulatedPillars = useMemo(() => {
    return applyScenario(customPillars, optimizationLevel);
  }, [customPillars, optimizationLevel]);

  const kpis = useMemo(() => {
    return calculateKPIs(simulatedPillars, baseRevenue, optimizationLevel);
  }, [simulatedPillars, baseRevenue, optimizationLevel]);

  const baselineKpis = useMemo(() => {
    return calculateKPIs(BASELINE_PILLARS, baseRevenue, 0);
  }, [baseRevenue]);

  const optimizedKpis = useMemo(() => {
    return calculateKPIs(applyScenario(BASELINE_PILLARS, 20), baseRevenue, 20);
  }, [baseRevenue]);

  const simulationSnapshot = useMemo(() => ({
    pillars: simulatedPillars,
    marginalGain: optimizationLevel,
    effectiveGrowthPercentage: ((kpis.revenue - baseRevenue) / baseRevenue) * 100,
    moneyLeftOnTable: kpis.revenue - baseRevenue,
    optimizedRevenue: kpis.revenue
  }), [simulatedPillars, optimizationLevel, kpis, baseRevenue]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 overflow-x-hidden">
      <SiteHeader />
      
      <StickyMetricsBar
        baseRevenue={baseRevenue}
        optimizedRevenue={kpis.revenue}
        moneyLeftOnTable={kpis.revenue - baseRevenue}
        marginalGain={((kpis.revenue - baseRevenue) / baseRevenue) * 100}
        isVisible={showStickyMetrics}
      />
      
      <div 
        className="fixed inset-0 z-0 opacity-10 pointer-events-none mix-blend-screen"
        style={{ backgroundImage: `url(${gridBg})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />

      {/* HERO SECTION */}
      <section className="relative z-10 pt-32 pb-20 lg:pt-48 lg:pb-32 container mx-auto px-4 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Badge variant="outline" className="mb-6 border-primary/30 bg-primary/5 text-primary px-4 py-1 text-sm rounded-full backdrop-blur-sm">
            eCommerce Growth Intelligence
          </Badge>
          <h1 className="text-5xl md:text-7xl font-display font-bold tracking-tight mb-6 max-w-4xl mx-auto leading-[1.1]">
            Most eCommerce Businesses Operate at Just <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-cyan-200">
              40% of Their True Potential
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            We use real data and a proven process to close the gap. See exactly what's possible—and the roadmap to achieve it.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <LeadCaptureDialog simulationSnapshot={simulationSnapshot} currentRevenue={baseRevenue}>
              <Button size="lg" className="bg-primary text-background hover:bg-primary/90 text-lg px-8 h-12 shadow-[0_0_20px_hsl(var(--primary)/0.3)]" data-testid="button-audit-hero">
                Audit Your Business
              </Button>
            </LeadCaptureDialog>
            <Button size="lg" variant="outline" className="border-white/10 hover:bg-white/5 text-lg h-12 px-8" data-testid="button-case-studies">
              Explore Case Studies
            </Button>
          </div>
        </motion.div>

        <InfiniteLogoScroll />
      </section>

      {/* BLUEPRINT ORIGIN STORY */}
      <BlueprintOriginStory />

      {/* THE INTERACTIVE SIMULATOR */}
      <section id="simulator" ref={simulatorSectionRef} className="relative z-10 py-16 bg-black/40 border-y border-white/5">
        <div className="container mx-auto px-4">
          {/* Section Header */}
          <div ref={headerRef} className="text-center mb-6">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
                <Zap className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-2xl md:text-3xl font-display font-bold">Growth Flywheel Simulator</h2>
            </div>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Select a scenario or adjust the slider to see how optimization impacts your key metrics
            </p>
          </div>

          {/* MOBILE LAYOUT */}
          <div className="lg:hidden">
            {/* Sticky Radar with Growth % */}
            <div className="sticky top-16 z-20 bg-background/95 backdrop-blur-md -mx-4 px-4 pb-4 pt-2 border-b border-white/5">
              <div className="bg-card/20 border border-white/10 rounded-xl p-3 relative overflow-hidden">
                <BlueprintRadar 
                  data={simulatedPillars} 
                  growthPercent={((kpis.revenue - baseRevenue) / baseRevenue) * 100}
                  compact={true}
                />
              </div>
            </div>

            {/* Condensed Scenario Cards */}
            <div className="grid grid-cols-2 gap-2 mt-4 mb-4">
              {[
                { id: 'current', label: 'As-Is', name: 'Current', desc: 'Today', color: 'bg-muted' },
                { id: 'conservative', label: '+5%', name: 'Conservative', desc: 'Quick wins', color: 'bg-yellow-500/20 text-yellow-400' },
                { id: 'moderate', label: '+12%', name: 'Moderate', desc: 'Balanced', color: 'bg-primary/20 text-primary' },
                { id: 'aggressive', label: '+20%', name: 'Aggressive', desc: 'Full optimization', color: 'bg-green-500/20 text-green-400' },
              ].map((scenario) => (
                <button
                  key={scenario.id}
                  onClick={() => handleScenarioChange(scenario.id)}
                  className={`
                    p-3 rounded-lg border-2 text-left transition-all
                    ${selectedScenario === scenario.id 
                      ? 'border-primary bg-primary/10 shadow-[0_0_15px_rgba(0,255,255,0.2)]' 
                      : 'border-white/10 bg-card/30'}
                  `}
                >
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${scenario.color}`}>
                    {scenario.label}
                  </span>
                  <div className="font-semibold text-sm mt-1">{scenario.name}</div>
                  <div className="text-[10px] text-muted-foreground">{scenario.desc}</div>
                </button>
              ))}
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <div className="bg-card/30 border border-white/10 rounded-lg p-3">
                <div className="text-[10px] text-muted-foreground uppercase">Revenue</div>
                <div className="text-lg font-mono font-bold text-primary">
                  ${(kpis.revenue / 1000000).toFixed(1)}M
                </div>
              </div>
              <div className="bg-card/30 border border-white/10 rounded-lg p-3">
                <div className="text-[10px] text-muted-foreground uppercase">Conversion</div>
                <div className="text-lg font-mono font-bold text-emerald-400">
                  {kpis.conversionRate.toFixed(2)}%
                </div>
              </div>
            </div>

            {/* Money Left on Table */}
            {kpis.revenue > baseRevenue && (
              <div className="p-3 rounded-lg bg-rose-500/20 border-2 border-rose-500/60 flex items-center justify-between mb-4">
                <div className="text-sm font-semibold text-rose-400">Money Left on Table</div>
                <div className="text-lg font-mono font-bold text-rose-400">
                  ${((kpis.revenue - baseRevenue) / 1000000).toFixed(2)}M
                </div>
              </div>
            )}
          </div>

          {/* DESKTOP LAYOUT */}
          <div className="hidden lg:block">
            <PotentialCalculatorHeader kpis={kpis} baseRevenue={baseRevenue} />

            <div className="grid grid-cols-2 gap-8 items-stretch">
              <div className="bg-card/20 backdrop-blur-md border border-white/10 rounded-2xl p-6 relative overflow-hidden flex items-center justify-center">
                <div className="absolute top-0 left-0 w-20 h-20 border-t-2 border-l-2 border-primary/20 rounded-tl-2xl"></div>
                <div className="absolute bottom-0 right-0 w-20 h-20 border-b-2 border-r-2 border-primary/20 rounded-br-2xl"></div>
                
                <div className="w-full max-w-md mx-auto">
                  <BlueprintRadar 
                    data={simulatedPillars} 
                    growthPercent={((kpis.revenue - baseRevenue) / baseRevenue) * 100}
                  />
                </div>
              </div>

              <div>
                <ScenarioSimulator
                  selectedScenario={selectedScenario}
                  onScenarioChange={handleScenarioChange}
                  optimizationLevel={optimizationLevel}
                  onOptimizationChange={handleOptimizationChange}
                  kpis={kpis}
                  baseRevenue={baseRevenue}
                  pillars={customPillars}
                  onPillarChange={handlePillarChange}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <PNLAnalyzer />
      <PNLTransformation 
        currentKpis={baselineKpis} 
        optimizedKpis={optimizedKpis} 
        baseRevenue={baseRevenue} 
      />
      <MarginLevers />
      <ConversionTruth />
      <FlywheelComparison />
      <UseCasesSection />
      <ServicesTimeline />
      <TechStackSection />

      {/* CTA SECTION */}
      <section className="relative py-32 container mx-auto px-4 text-center">
        <div className="absolute inset-0 bg-primary/5 blur-3xl rounded-full transform -translate-y-1/2 pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl mx-auto bg-card/50 backdrop-blur-xl border border-primary/20 p-12 rounded-3xl shadow-[0_0_50px_hsl(var(--primary)/0.1)]">
          <h2 className="text-4xl font-display font-bold mb-6">Ready to Fix Your Wheel?</h2>
          <p className="text-xl text-muted-foreground mb-8">
            Don't leave millions on the table. Our data-driven audit reveals exactly where you're losing money and gives you a 6-week roadmap to fix it.
          </p>
          <LeadCaptureDialog simulationSnapshot={simulationSnapshot} currentRevenue={baseRevenue}>
            <Button size="lg" className="bg-[hsl(180,100%,50%)] text-black hover:bg-[hsl(180,100%,45%)] text-base sm:text-lg px-8 sm:px-12 py-5 sm:py-6 h-auto font-bold rounded-xl shadow-lg hover:shadow-primary/25 transition-all w-full sm:w-auto" data-testid="button-start-transformation">
              Start Your Transformation <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </LeadCaptureDialog>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
