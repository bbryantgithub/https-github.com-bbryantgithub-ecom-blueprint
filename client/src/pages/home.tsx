import { useState, useEffect, useMemo } from "react";
import { BlueprintRadar } from "@/components/blueprint-radar";
import { GainSimulator } from "@/components/gain-simulator";
import { motion } from "framer-motion";
import gridBg from "@assets/generated_images/dark_technical_blueprint_grid_texture.png";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Activity, Zap, Layers, RefreshCw } from "lucide-react";

// The 21 Pillars of the E-commerce Wagon Wheel
const INITIAL_DATA = [
  { name: "Checkout", score: 65, fullMark: 100, category: "Conversion" },
  { name: "Site Speed", score: 45, fullMark: 100, category: "Tech" }, // Broken spoke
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
  { name: "Mobile", score: 50, fullMark: 100, category: "Tech" }, // Weak point
  { name: "Marketplaces", score: 65, fullMark: 100, category: "Sales" },
  { name: "Affiliates", score: 40, fullMark: 100, category: "Sales" },
  { name: "Loyalty", score: 58, fullMark: 100, category: "Retention" },
  { name: "Reviews", score: 82, fullMark: 100, category: "Brand" },
  { name: "Data/Analytics", score: 70, fullMark: 100, category: "Strategy" },
  { name: "Tech Stack", score: 75, fullMark: 100, category: "Tech" },
];

export default function Home() {
  const [pillars, setPillars] = useState(INITIAL_DATA);
  const [marginalGain, setMarginalGain] = useState(0);

  // Calculate simulated values based on marginal gain
  const simulatedPillars = useMemo(() => {
    return pillars.map(p => ({
      ...p,
      score: Math.min(100, p.score * (1 + marginalGain / 100))
    }));
  }, [pillars, marginalGain]);

  const originalTotal = useMemo(() => pillars.reduce((acc, p) => acc + p.score, 0), [pillars]);
  const currentTotal = useMemo(() => simulatedPillars.reduce((acc, p) => acc + p.score, 0), [simulatedPillars]);

  const updatePillar = (name: string, value: number) => {
    setPillars(prev => prev.map(p => p.name === name ? { ...p, score: value } : p));
  };

  const resetSimulation = () => {
    setPillars(INITIAL_DATA);
    setMarginalGain(0);
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden font-sans selection:bg-primary/20">
      {/* Background Texture */}
      <div 
        className="fixed inset-0 z-0 opacity-20 pointer-events-none mix-blend-screen"
        style={{ backgroundImage: `url(${gridBg})`, backgroundSize: 'cover' }}
      ></div>

      <div className="relative z-10 container mx-auto px-4 py-8 lg:h-screen lg:overflow-hidden flex flex-col">
        {/* Header */}
        <header className="flex justify-between items-center mb-8 border-b border-white/10 pb-4">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tighter flex items-center gap-3">
              <Activity className="text-primary" />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-white/50">
                Econ Blueprint.AI
              </span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1 font-mono">
              Wagon Wheel Strategy Analysis • v2.1.0
            </p>
          </div>
          <div className="flex gap-4">
            <Button variant="outline" size="sm" onClick={resetSimulation} className="border-primary/20 hover:bg-primary/10 hover:text-primary">
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset Simulation
            </Button>
            <Button size="sm" className="bg-primary text-background hover:bg-primary/90">
              Generate Report <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </header>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0">
          
          {/* Left Column: Visualizer */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="flex-1 bg-card/20 backdrop-blur-sm border border-white/5 rounded-xl p-6 relative group overflow-hidden flex flex-col items-center justify-center">
              {/* Decorative Elements */}
              <div className="absolute top-0 left-0 w-20 h-20 border-t border-l border-primary/30 rounded-tl-xl"></div>
              <div className="absolute bottom-0 right-0 w-20 h-20 border-b border-r border-primary/30 rounded-br-xl"></div>
              
              <div className="absolute top-6 left-6 z-20">
                <Badge variant="outline" className="bg-black/50 border-primary/30 text-primary font-mono mb-2">
                  <Zap className="w-3 h-3 mr-1" /> LIVE ANALYSIS
                </Badge>
                <h2 className="text-2xl font-display font-bold">Wagon Wheel Symmetry</h2>
                <p className="text-muted-foreground text-sm max-w-md mt-2">
                  The goal is a perfect circle. Any indentation represents a broken spoke that threatens the structural integrity of your business.
                </p>
              </div>

              {/* The Radar Chart */}
              <div className="w-full max-w-2xl aspect-square flex items-center justify-center">
                 <BlueprintRadar data={simulatedPillars} />
              </div>

              {/* Stats Bar */}
              <div className="absolute bottom-6 left-6 right-6 grid grid-cols-3 gap-4">
                <div className="bg-black/40 border border-white/5 p-3 rounded backdrop-blur">
                  <div className="text-xs text-muted-foreground uppercase tracking-widest">Efficiency</div>
                  <div className="text-xl font-mono text-primary">{(currentTotal / (pillars.length * 100) * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-black/40 border border-white/5 p-3 rounded backdrop-blur">
                  <div className="text-xs text-muted-foreground uppercase tracking-widest">Risk Factor</div>
                  <div className="text-xl font-mono text-destructive">
                    {simulatedPillars.filter(p => p.score < 50).length} Critical
                  </div>
                </div>
                <div className="bg-black/40 border border-white/5 p-3 rounded backdrop-blur">
                  <div className="text-xs text-muted-foreground uppercase tracking-widest">Variables</div>
                  <div className="text-xl font-mono text-white">357</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Controls */}
          <div className="lg:col-span-4 h-full min-h-0">
            <GainSimulator 
              pillars={pillars}
              onUpdatePillar={updatePillar}
              marginalGain={marginalGain}
              setMarginalGain={setMarginalGain}
              originalTotal={originalTotal}
              currentTotal={currentTotal}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
