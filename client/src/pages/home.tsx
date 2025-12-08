import { useState, useMemo, useEffect, useRef } from "react";
import { BlueprintRadar } from "@/components/blueprint-radar";
import { GainSimulator } from "@/components/gain-simulator";
import { FinancialProjection } from "@/components/financial-projection";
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
import { motion } from "framer-motion";
import gridBg from "@assets/generated_images/minimalist_digital_abstract_network_background.png";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Zap, Layers, RefreshCw, ChevronDown, CheckCircle } from "lucide-react";

// The 21 Pillars of the E-commerce Wagon Wheel
const INITIAL_DATA = [
  { name: "Checkout", score: 65, fullMark: 100, category: "Conversion" },
  { name: "Site Speed", score: 45, fullMark: 100, category: "Tech" }, 
  { name: "SEO", score: 70, fullMark: 100, category: "Traffic" },
  { name: "Email", score: 80, fullMark: 100, category: "Retention" },
  { name: "Payments", score: 90, fullMark: 100, category: "Ops" },
  { name: "Service", score: 75, fullMark: 100, category: "Ops" },
  { name: "Retention", score: 60, fullMark: 100, category: "Retention" },
  { name: "PPC", score: 72, fullMark: 100, category: "Traffic" },
  { name: "Social", score: 85, fullMark: 100, category: "Traffic" },
  { name: "Content", score: 68, fullMark: 100, category: "Brand" },
  { name: "CRO", score: 55, fullMark: 100, category: "Conversion" },
  { name: "Logistics", score: 88, fullMark: 100, category: "Ops" },
  { name: "Product", score: 92, fullMark: 100, category: "Brand" },
  { name: "Pricing", score: 78, fullMark: 100, category: "Strategy" },
  { name: "Mobile", score: 50, fullMark: 100, category: "Tech" }, 
  { name: "Marketplaces", score: 65, fullMark: 100, category: "Sales" },
  { name: "Affiliates", score: 40, fullMark: 100, category: "Sales" },
  { name: "Loyalty", score: 58, fullMark: 100, category: "Retention" },
  { name: "Reviews", score: 82, fullMark: 100, category: "Brand" },
  { name: "Data/Analytics", score: 70, fullMark: 100, category: "Strategy" },
  { name: "Tech Stack", score: 75, fullMark: 100, category: "Tech" },
];

export default function Home() {
  const INITIAL_TOTAL = INITIAL_DATA.reduce((acc, p) => acc + p.score, 0);

  const [pillars, setPillars] = useState(INITIAL_DATA);
  const [marginalGain, setMarginalGain] = useState(0);
  const [baseRevenue, setBaseRevenue] = useState(10000000); // $10M Default
  const [showStickyMetrics, setShowStickyMetrics] = useState(false);
  const financialProjectionRef = useRef<HTMLDivElement>(null);
  const simulatorSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (financialProjectionRef.current && simulatorSectionRef.current) {
        const projectionRect = financialProjectionRef.current.getBoundingClientRect();
        const simulatorRect = simulatorSectionRef.current.getBoundingClientRect();
        const isProjectionHidden = projectionRect.bottom < 80;
        const isStillInSimulator = simulatorRect.bottom > 150;
        setShowStickyMetrics(isProjectionHidden && isStillInSimulator);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Calculate simulated values based on marginal gain
  const simulatedPillars = useMemo(() => {
    return pillars.map(p => ({
      ...p,
      score: Math.min(100, p.score * (1 + marginalGain / 100))
    }));
  }, [pillars, marginalGain]);

  // Calculate current total from simulated pillars
  const currentTotal = useMemo(() => simulatedPillars.reduce((acc, p) => acc + p.score, 0), [simulatedPillars]);

  // Calculate the effective growth percentage based on the difference from the absolute baseline
  const effectiveGrowthPercentage = useMemo(() => {
    return ((currentTotal - INITIAL_TOTAL) / INITIAL_TOTAL) * 100;
  }, [currentTotal]);

  const optimizedRevenue = baseRevenue * (1 + (effectiveGrowthPercentage / 100));
  const moneyLeftOnTable = optimizedRevenue - baseRevenue;

  const simulationSnapshot = useMemo(() => ({
    pillars: simulatedPillars,
    marginalGain,
    effectiveGrowthPercentage,
    moneyLeftOnTable,
    optimizedRevenue
  }), [simulatedPillars, marginalGain, effectiveGrowthPercentage, moneyLeftOnTable, optimizedRevenue]);

  const updatePillar = (name: string, value: number) => {
    setPillars(prev => prev.map(p => p.name === name ? { ...p, score: value } : p));
  };

  const resetSimulation = () => {
    setPillars(INITIAL_DATA);
    setMarginalGain(0);
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 overflow-x-hidden">
      <SiteHeader />
      
      <StickyMetricsBar
        baseRevenue={baseRevenue}
        optimizedRevenue={optimizedRevenue}
        moneyLeftOnTable={moneyLeftOnTable}
        marginalGain={effectiveGrowthPercentage}
        isVisible={showStickyMetrics}
      />
      
      {/* Background Texture - Parallax Fixed */}
      <div 
        className="fixed inset-0 z-0 opacity-10 pointer-events-none mix-blend-screen"
        style={{ backgroundImage: `url(${gridBg})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      ></div>

      {/* HERO SECTION */}
      <section className="relative z-10 pt-32 pb-20 lg:pt-48 lg:pb-32 container mx-auto px-4 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Badge variant="outline" className="mb-6 border-primary/30 bg-primary/5 text-primary px-4 py-1 text-sm rounded-full backdrop-blur-sm">
            E-commerce Optimization & Growth
          </Badge>
          <h1 className="text-5xl md:text-7xl font-display font-bold tracking-tight mb-6 max-w-4xl mx-auto leading-[1.1]">
            Is Your Growth Flywheel <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-cyan-200">
              Balanced?
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            We analyze your business across 21 critical vectors. Any friction point creates drag on your revenue. Balance the flywheel, remove drag, and maximize velocity.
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

        {/* Infinite Logo Scroll */}
        <InfiniteLogoScroll />
      </section>

      {/* THE INTERACTIVE SIMULATOR (THE "DEMO") */}
      <section id="simulator" ref={simulatorSectionRef} className="relative z-10 py-16 bg-black/40 border-y border-white/5">
        <div className="container mx-auto px-4">
          {/* Compact Header with Inline Metrics */}
          <div ref={financialProjectionRef} className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-display font-bold">Growth Flywheel Simulator</h2>
                <p className="text-sm text-muted-foreground">Adjust sliders to see how marginal gains compound into revenue</p>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <div className="px-4 py-2 rounded-lg bg-card/50 border border-border">
                <div className="text-[10px] uppercase text-muted-foreground">Current</div>
                <div className="font-mono font-bold text-lg">${(baseRevenue / 1000000).toFixed(0)}M</div>
              </div>
              <div className="text-primary">→</div>
              <div className="px-4 py-2 rounded-lg bg-primary/10 border border-primary/40">
                <div className="text-[10px] uppercase text-primary">Potential</div>
                <motion.div key={optimizedRevenue} initial={{ scale: 1.1 }} animate={{ scale: 1 }} className="font-mono font-bold text-lg text-primary">
                  ${(optimizedRevenue / 1000000).toFixed(2)}M
                </motion.div>
              </div>
              <div className="px-4 py-2 rounded-lg bg-destructive/10 border border-destructive/40">
                <div className="text-[10px] uppercase text-destructive">Left on Table</div>
                <motion.div key={moneyLeftOnTable} initial={{ scale: 1.1 }} animate={{ scale: 1 }} className="font-mono font-bold text-lg text-destructive">
                  ${(moneyLeftOnTable / 1000).toFixed(0)}K
                </motion.div>
              </div>
              <Button variant="ghost" size="sm" onClick={resetSimulation} className="text-muted-foreground hover:text-primary">
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Main Interactive Area - Radar & Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <div className="bg-card/20 backdrop-blur-md border border-white/10 rounded-xl p-6 relative overflow-hidden flex flex-col items-center justify-center min-h-[500px] shadow-2xl">
                <div className="absolute top-0 left-0 w-24 h-24 border-t-2 border-l-2 border-primary/20 rounded-tl-2xl"></div>
                <div className="absolute bottom-0 right-0 w-24 h-24 border-b-2 border-r-2 border-primary/20 rounded-br-2xl"></div>
                
                <div className="w-full max-w-lg aspect-square flex items-center justify-center">
                   <BlueprintRadar data={simulatedPillars} />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <GainSimulator 
                pillars={pillars}
                onUpdatePillar={updatePillar}
                marginalGain={marginalGain}
                setMarginalGain={setMarginalGain}
                originalTotal={INITIAL_TOTAL}
                currentTotal={currentTotal}
                revenueImpact={optimizedRevenue}
                moneyLeftOnTable={moneyLeftOnTable}
              />
            </div>
          </div>
        </div>
      </section>

      {/* PNL ANALYZER SECTION */}
      <PNLAnalyzer />

      {/* CONVERSION TRUTH SECTION */}
      <ConversionTruth />

      {/* FLYWHEEL COMPARISON SECTION */}
      <FlywheelComparison />

      {/* USE CASES SECTION */}
      <UseCasesSection />

      {/* PROCESS TIMELINE */}
      <ServicesTimeline />

      {/* TECH STACK SECTION */}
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
            <Button size="lg" className="bg-primary text-background hover:bg-primary/90 text-lg px-12 py-6 h-auto font-bold rounded-xl shadow-lg hover:shadow-primary/25 transition-all" data-testid="button-start-transformation">
              Start Your Transformation <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </LeadCaptureDialog>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
