import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, ArrowRight, CheckCircle2, TrendingDown, TrendingUp } from "lucide-react";

interface PNLItem {
  name: string;
  actual: number;
  benchmark: number;
  status: "good" | "warning" | "critical";
  insight: string;
}

export function PNLAnalyzer() {
  const pnlData: PNLItem[] = [
    {
      name: "Email Revenue",
      actual: 5,
      benchmark: 30,
      status: "critical",
      insight: "Using basic Mailchimp? Missing flows? No signup offer? You're leaving 25% on the table."
    },
    {
      name: "Operating Margin",
      actual: 8,
      benchmark: 20,
      status: "warning",
      insight: "Ad spend is inefficient. ROAS is dragging down profitability."
    },
    {
      name: "Organic Search",
      actual: 12,
      benchmark: 25,
      status: "warning",
      insight: "Content strategy is weak. Reliance on paid media is too high."
    },
    {
      name: "Paid Media (ROAS)",
      actual: 2.1,
      benchmark: 4.0,
      status: "critical",
      insight: "Creative fatigue or poor audience targeting. Burning cash."
    }
  ];

  return (
    <section className="py-24 container mx-auto px-4">
      <div className="flex flex-col lg:flex-row gap-16">
        
        {/* Left: Explanation */}
        <div className="lg:w-1/3 space-y-6">
          <h2 className="text-3xl md:text-4xl font-display font-bold leading-tight">
            The P&L <br />
            <span className="text-primary">Truth Serum</span>
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            We don't just look at "Revenue." We dissect your P&L to find the hidden leaks. 
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Every line item has a "Golden Ratio." If your Email revenue is 5% but should be 30%, that's not a bad month—that's a broken system (wrong tool, no flows, bad offer).
          </p>
          <div className="p-6 bg-card border border-white/10 rounded-xl mt-8">
            <h4 className="font-bold mb-2 text-white">Common Culprits:</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                Using "Basic" tools (e.g., Mailchimp) vs. Specialized (Klaviyo)
              </li>
              <li className="flex gap-2">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                Paying for traffic but failing to capture emails (No offer)
              </li>
              <li className="flex gap-2">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                Scaling ad spend into a leaky bucket (Low conversion)
              </li>
            </ul>
          </div>
        </div>

        {/* Right: The Analyzer Visual */}
        <div className="lg:w-2/3">
          <div className="grid gap-6">
            {pnlData.map((item, index) => (
              <div key={index} className="bg-card/50 border border-white/5 p-6 rounded-xl hover:border-primary/20 transition-all group">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-3">
                    {item.status === 'critical' ? (
                      <TrendingDown className="w-5 h-5 text-destructive" />
                    ) : (
                      <TrendingUp className="w-5 h-5 text-yellow-500" />
                    )}
                    <h3 className="font-bold text-lg">{item.name}</h3>
                  </div>
                  <div className="text-right">
                    <span className={`font-mono font-bold text-xl ${
                      item.status === 'critical' ? 'text-destructive' : 'text-yellow-500'
                    }`}>
                      {item.actual}%
                    </span>
                    <span className="text-xs text-muted-foreground ml-2">
                      Target: {item.benchmark}%
                    </span>
                  </div>
                </div>

                {/* Progress Bar Visualizing the Gap */}
                <div className="relative h-2 bg-white/5 rounded-full mb-4 overflow-hidden">
                  <div 
                    className="absolute top-0 left-0 h-full bg-primary/20 w-full"
                    style={{ width: `${(item.benchmark / 40) * 100}%` }} // Scaling for visual
                  ></div>
                  <div 
                    className={`absolute top-0 left-0 h-full rounded-full ${
                      item.status === 'critical' ? 'bg-destructive' : 'bg-yellow-500'
                    }`}
                    style={{ width: `${(item.actual / 40) * 100}%` }}
                  ></div>
                </div>

                <div className="flex items-start gap-3 bg-black/20 p-3 rounded-lg">
                  <ArrowRight className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-sm text-muted-foreground">
                    <span className="text-white font-medium">Diagnosis: </span>
                    {item.insight}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
