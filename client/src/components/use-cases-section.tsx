import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Target, Users, Search, AlertTriangle, ShieldCheck } from "lucide-react";

export function UseCasesSection() {
  return (
    <section className="py-24 container mx-auto px-4">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <Badge variant="outline" className="mb-4 border-primary/30 bg-primary/5 text-primary px-3 py-1 text-xs rounded-full">
          Strategic Application
        </Badge>
        <h2 className="text-4xl md:text-5xl font-display font-bold mb-6">
          Who Needs The Blueprint?
        </h2>
        <p className="text-xl text-muted-foreground leading-relaxed">
          Most businesses only look at 3 or 4 variables. It's tunnel vision. 
          <span className="text-white block mt-2">
            We analyze 21 elements to leave no stone unturned.
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Use Case 1: The CEO / In-House Evaluation */}
        <Card className="bg-card/50 border-white/10 hover:border-primary/30 transition-all duration-300 group">
          <CardHeader>
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <CardTitle className="text-xl font-bold font-display">Evaluate Your Team</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm leading-relaxed">
              Is your in-house team truly optimizing everything, or just the things they're good at? Use the Blueprint as an objective audit tool.
            </p>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>Eliminate internal bias</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>Identify skill gaps</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>Set clear KPIs across 31 pillars</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Use Case 2: External Partner Audit */}
        <Card className="bg-card/50 border-white/10 hover:border-primary/30 transition-all duration-300 group">
          <CardHeader>
            <div className="w-12 h-12 rounded-lg bg-cyan-500/10 flex items-center justify-center mb-4 group-hover:bg-cyan-500/20 transition-colors">
              <Search className="w-6 h-6 text-cyan-500" />
            </div>
            <CardTitle className="text-xl font-bold font-display">Audit Your Agencies</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm leading-relaxed">
              Agencies often hide behind vanity metrics. We peel back the layers to see if they are actually driving net-new revenue.
            </p>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-cyan-500 mt-0.5 shrink-0" />
                <span>Validate ROAS claims</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-cyan-500 mt-0.5 shrink-0" />
                <span>Check technical implementation</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-cyan-500 mt-0.5 shrink-0" />
                <span>Ensure channel alignment</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Use Case 3: Single Point of Failure */}
        <Card className="bg-card/50 border-white/10 hover:border-primary/30 transition-all duration-300 group">
          <CardHeader>
            <div className="w-12 h-12 rounded-lg bg-rose-500/10 flex items-center justify-center mb-4 group-hover:bg-rose-500/20 transition-colors">
              <ShieldCheck className="w-6 h-6 text-rose-500" />
            </div>
            <CardTitle className="text-xl font-bold font-display">Find the "Single Point"</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm leading-relaxed">
              If one critical spoke breaks, the wheel collapses. We identify the single point of failure that is holding back your entire operation.
            </p>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                <span>Detect "Silent Killers" (e.g., Speed)</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                <span>Fix disproportionate P&L ratios</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                <span>Restore structural symmetry</span>
              </li>
            </ul>
          </CardContent>
        </Card>

      </div>

      {/* The "Shooting Fish in a Barrel" Visual Metaphor */}
      <div className="mt-16 p-8 rounded-2xl bg-gradient-to-r from-primary/10 to-transparent border border-primary/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-32 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
          <div className="w-16 h-16 rounded-full bg-primary text-background flex items-center justify-center shrink-0 shadow-[0_0_20px_hsl(var(--primary))]">
            <Target className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-2xl font-bold font-display text-white mb-2">Like Shooting Fish in a Barrel</h3>
            <p className="text-muted-foreground max-w-2xl">
              When you have visibility on all 21 elements while your competitors are only looking at 4, winning becomes inevitable. 
              The Blueprint gives you an unfair information advantage.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
