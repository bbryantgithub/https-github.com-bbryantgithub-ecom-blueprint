import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Cpu, Clock, Wallet, ShieldCheck, Zap } from "lucide-react";

export function TechStackSection() {
  return (
    <section className="py-24 bg-card/10 border-y border-white/5 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] pointer-events-none -translate-y-1/2 translate-x-1/2"></div>
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col lg:flex-row gap-16 items-center">
          
          {/* Text Content */}
          <div className="lg:w-1/2 space-y-8">
            <div className="space-y-4">
              <Badge variant="outline" className="border-primary/30 bg-primary/5 text-primary px-3 py-1 text-xs rounded-full">
                Technology Acceleration
              </Badge>
              <h2 className="text-4xl md:text-5xl font-display font-bold leading-tight">
                Stop Guessing. <br />
                <span className="text-white">Start Scaling.</span>
              </h2>
              <p className="text-xl text-muted-foreground leading-relaxed">
                The marketing technology landscape is a minefield. We have tested hundreds of tools, plugins, and platforms to curate the "Best of the Best." 
              </p>
              <p className="text-muted-foreground">
                Don't waste months on trial-and-error. Plug into a pre-validated, pre-configured ecosystem that drives results from Day 1.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
                  <Clock className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-white">Save 100+ Hours</h3>
                  <p className="text-sm text-muted-foreground">Skip the research, demos, and configuration nightmares.</p>
                </div>
              </div>
              
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
                  <Wallet className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-white">Preferred Pricing</h3>
                  <p className="text-sm text-muted-foreground">Access our exclusive agency partner rates and discounts.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
                  <ShieldCheck className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-white">Battle-Tested</h3>
                  <p className="text-sm text-muted-foreground">Only tools that have proven ROI in the real world make the cut.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-white">Rapid Results</h3>
                  <p className="text-sm text-muted-foreground">Pre-configured setups that start working immediately.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Side */}
          <div className="lg:w-1/2 w-full">
            <div className="relative">
              {/* Funnel Concept Visual */}
              <div className="relative z-10 bg-card border border-white/10 rounded-2xl p-8 backdrop-blur-xl shadow-2xl">
                <div className="space-y-6">
                  {/* Top Layer: Chaos */}
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-muted-foreground uppercase text-center mb-2">The Market (100s of Tools)</div>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {[
                        { name: 'Mailchimp', color: 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10' },
                        { name: 'Klaviyo', color: 'text-green-400 border-green-400/30 bg-green-400/10' },
                        { name: 'Sendgrid', color: 'text-blue-400 border-blue-400/30 bg-blue-400/10' },
                        { name: 'HubSpot', color: 'text-orange-400 border-orange-400/30 bg-orange-400/10' },
                        { name: 'Salesforce', color: 'text-sky-400 border-sky-400/30 bg-sky-400/10' },
                        { name: 'Zendesk', color: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10' },
                        { name: 'Yotpo', color: 'text-purple-400 border-purple-400/30 bg-purple-400/10' },
                        { name: 'Judge.me', color: 'text-pink-400 border-pink-400/30 bg-pink-400/10' },
                        { name: 'Smile.io', color: 'text-rose-400 border-rose-400/30 bg-rose-400/10' },
                        { name: 'LoyaltyLion', color: 'text-amber-400 border-amber-400/30 bg-amber-400/10' },
                        { name: 'Algolia', color: 'text-indigo-400 border-indigo-400/30 bg-indigo-400/10' },
                        { name: 'Searchspring', color: 'text-teal-400 border-teal-400/30 bg-teal-400/10' },
                        { name: 'Hotjar', color: 'text-red-400 border-red-400/30 bg-red-400/10' },
                        { name: 'Mixpanel', color: 'text-violet-400 border-violet-400/30 bg-violet-400/10' },
                        { name: 'Intercom', color: 'text-blue-300 border-blue-300/30 bg-blue-300/10' },
                        { name: 'Drift', color: 'text-cyan-400 border-cyan-400/30 bg-cyan-400/10' },
                        { name: 'Gorgias', color: 'text-lime-400 border-lime-400/30 bg-lime-400/10' },
                        { name: 'Recharge', color: 'text-fuchsia-400 border-fuchsia-400/30 bg-fuchsia-400/10' },
                        { name: 'Bold', color: 'text-orange-300 border-orange-300/30 bg-orange-300/10' },
                        { name: 'Privy', color: 'text-emerald-300 border-emerald-300/30 bg-emerald-300/10' },
                        { name: '+ 80 More', color: 'text-white/80 border-white/20 bg-white/5' },
                      ].map((tool, i) => (
                        <div 
                          key={i} 
                          className={`px-2 py-1 text-[10px] rounded border font-mono font-medium ${tool.color}`}
                        >
                          {tool.name}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Filter Arrow */}
                  <div className="flex justify-center">
                    <div className="bg-primary/20 text-primary px-4 py-1 rounded-full text-xs font-mono border border-primary/30 flex items-center gap-2">
                      <Cpu className="w-3 h-3" />
                      eCom Blueprint Vetted
                    </div>
                  </div>

                  {/* Bottom Layer: Curated */}
                  <div className="bg-primary/5 rounded-xl p-6 border border-primary/20">
                    <div className="text-xs font-mono text-primary uppercase text-center mb-4">The Curated Stack</div>
                    <div className="grid grid-cols-2 gap-4">
                      {['Best-in-Class Email', 'Top-Tier Loyalty', 'Optimized Search', 'Seamless Reviews'].map((tool, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-card border border-primary/20 rounded-lg shadow-sm">
                          <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                          <span className="font-medium text-sm text-white">{tool}</span>
                        </div>
                      ))}
                    </div>
                    
                    {/* Approved Integrations */}
                    <div className="mt-6 pt-4 border-t border-primary/20">
                      <div className="text-xs font-mono text-muted-foreground uppercase text-center mb-3">Approved Integrations</div>
                      <div className="flex justify-center gap-3">
                        <div className="flex items-center gap-2 px-3 py-2 bg-green-500/10 border border-green-500/30 rounded-lg">
                          <svg viewBox="0 0 24 24" className="w-5 h-5 text-green-400" fill="currentColor">
                            <path d="M15.337 23.979l7.216-7.216a.833.833 0 0 0 0-1.179l-7.216-7.216a.833.833 0 0 0-1.179 0l-1.179 1.179a.833.833 0 0 0 0 1.179l4.57 4.57H6.667A.833.833 0 0 0 5.833 16v1.667a.833.833 0 0 0 .834.833h10.882l-4.57 4.57a.833.833 0 0 0 0 1.179l1.179 1.179a.833.833 0 0 0 1.179-.449z"/>
                          </svg>
                          <span className="text-xs font-medium text-green-400">Shopify</span>
                          <CheckCircle2 className="w-3 h-3 text-green-400" />
                        </div>
                        <div className="flex items-center gap-2 px-3 py-2 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                          <svg viewBox="0 0 24 24" className="w-5 h-5 text-orange-400" fill="currentColor">
                            <path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"/>
                          </svg>
                          <span className="text-xs font-medium text-orange-400">GA4</span>
                          <CheckCircle2 className="w-3 h-3 text-orange-400" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Decorative elements behind */}
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-500/20 rounded-full blur-3xl"></div>
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl"></div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
