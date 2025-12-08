import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Flame, Layers, Search, TrendingUp, Zap } from "lucide-react";

export function ConversionTruth() {
  return (
    <section className="py-24 container mx-auto px-4 bg-gradient-to-b from-background to-card/50">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h2 className="text-4xl md:text-5xl font-display font-bold mb-6">
          The <span className="text-primary">Elephant</span> in the Room
        </h2>
        <p className="text-xl text-muted-foreground leading-relaxed">
          If your conversion rate is not optimal, you are bleeding revenue. 
          Traditional agencies sell you a "Heatmap" to fix UX. 
          <span className="text-white font-medium block mt-2">But UX is just the tip of the iceberg.</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        
        {/* The "Old Way" vs "Blueprint Way" */}
        <div className="space-y-8">
          <div className="p-6 rounded-2xl bg-white/5 border border-white/10 opacity-70 hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-3 mb-4">
              <Flame className="w-6 h-6 text-orange-500" />
              <h3 className="text-xl font-bold">The "Traditional" Model</h3>
            </div>
            <p className="text-muted-foreground mb-4">
              "Let's run a heatmap and move the button."
            </p>
            <div className="flex gap-2">
              <span className="px-3 py-1 rounded bg-white/5 text-xs text-muted-foreground">Fixes UX</span>
              <span className="px-3 py-1 rounded bg-white/5 text-xs text-muted-foreground">Ignores Tech</span>
              <span className="px-3 py-1 rounded bg-white/5 text-xs text-muted-foreground">Ignores Speed</span>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-primary/10 border border-primary/20 relative overflow-hidden">
            <div className="absolute inset-0 bg-primary/5 animate-pulse pointer-events-none"></div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <Layers className="w-6 h-6 text-primary" />
                <h3 className="text-xl font-bold text-white">The Blueprint Model</h3>
              </div>
              <p className="text-primary/80 mb-4 font-medium">
                We analyze hundreds of elements. We understand the <span className="text-white">Cause & Effect</span> of every pixel and byte.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded bg-primary/20 text-xs text-primary border border-primary/20">Speed Optimization</span>
                <span className="px-3 py-1 rounded bg-primary/20 text-xs text-primary border border-primary/20">SEO Structure</span>
                <span className="px-3 py-1 rounded bg-primary/20 text-xs text-primary border border-primary/20">Trust Signals</span>
                <span className="px-3 py-1 rounded bg-primary/20 text-xs text-primary border border-primary/20">Tech Stack</span>
              </div>
            </div>
          </div>
        </div>

        {/* The Chain Reaction Visual */}
        <div className="relative">
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary/50 to-transparent border-l border-dashed border-primary/30"></div>
          
          <div className="space-y-8 relative z-10">
            <div className="flex gap-6 items-center group">
              <div className="w-16 h-16 rounded-full bg-card border-2 border-primary/30 flex items-center justify-center shadow-[0_0_20px_hsl(var(--primary)/0.1)] group-hover:border-primary group-hover:shadow-[0_0_30px_hsl(var(--primary)/0.3)] transition-all duration-500">
                <Zap className="w-8 h-8 text-primary" />
              </div>
              <div className="bg-card/50 p-4 rounded-xl border border-white/10 flex-1 backdrop-blur-sm">
                <h4 className="font-bold text-white">1. Fix Site Speed</h4>
                <p className="text-sm text-muted-foreground">Every 0.1s improvement correlates directly to revenue lift.</p>
              </div>
            </div>

            <div className="flex gap-6 items-center group">
              <div className="w-16 h-16 rounded-full bg-card border-2 border-cyan-500/30 flex items-center justify-center group-hover:border-cyan-500 transition-all duration-500">
                <Search className="w-8 h-8 text-cyan-400" />
              </div>
              <div className="bg-card/50 p-4 rounded-xl border border-white/10 flex-1 backdrop-blur-sm">
                <h4 className="font-bold text-white">2. Improve SEO</h4>
                <p className="text-sm text-muted-foreground">Google rewards speed. Higher rankings = higher visibility.</p>
              </div>
            </div>

            <div className="flex gap-6 items-center group">
              <div className="w-16 h-16 rounded-full bg-card border-2 border-emerald-500/30 flex items-center justify-center group-hover:border-emerald-500 transition-all duration-500">
                <TrendingUp className="w-8 h-8 text-emerald-400" />
              </div>
              <div className="bg-card/50 p-4 rounded-xl border border-white/10 flex-1 backdrop-blur-sm">
                <h4 className="font-bold text-white">3. Maximize Revenue</h4>
                <p className="text-sm text-muted-foreground">Better UX + Higher Traffic + Trust = Maximum Conversion Rate.</p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
