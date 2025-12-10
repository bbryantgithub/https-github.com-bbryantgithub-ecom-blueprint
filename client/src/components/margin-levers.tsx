import { motion } from "framer-motion";
import { Package, Megaphone, Settings, TrendingUp } from "lucide-react";

export function MarginLevers() {
  const levers = [
    {
      icon: Package,
      title: "COGS Optimization",
      subtitle: "60% → 50%",
      color: "text-orange-400",
      bgColor: "bg-orange-500/10",
      borderColor: "border-orange-500/20",
      actions: [
        "Supplier renegotiation at scale",
        "Product mix optimization",
        "Waste reduction & inventory management"
      ]
    },
    {
      icon: Megaphone,
      title: "Marketing Efficiency",
      subtitle: "Higher ROAS",
      color: "text-blue-400",
      bgColor: "bg-blue-500/10",
      borderColor: "border-blue-500/20",
      actions: [
        "Higher ROAS means more revenue per ad dollar",
        "Email automation reduces CAC",
        "Organic growth compounds over time"
      ]
    },
    {
      icon: Settings,
      title: "Operational Excellence",
      subtitle: "22% → 5%",
      color: "text-purple-400",
      bgColor: "bg-purple-500/10",
      borderColor: "border-purple-500/20",
      actions: [
        "Automation reduces labor costs",
        "Better inventory management",
        "Streamlined fulfillment processes"
      ]
    }
  ];

  return (
    <section className="py-16 container mx-auto px-4">
      <div className="text-center mb-10">
        <h3 className="text-2xl font-display font-bold mb-3">
          How PRISM <span className="text-primary">Improves Margins</span>
        </h3>
        <p className="text-muted-foreground max-w-xl mx-auto text-sm">
          Strategic levers that transform your P&L from revenue-focused to profit-optimized
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {levers.map((lever, index) => {
          const Icon = lever.icon;
          return (
            <motion.div
              key={lever.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.15 }}
              className={`p-6 rounded-xl ${lever.bgColor} border ${lever.borderColor} hover:scale-[1.02] transition-transform`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-lg ${lever.bgColor} border ${lever.borderColor} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${lever.color}`} />
                </div>
                <div>
                  <div className="font-bold">{lever.title}</div>
                  <div className={`text-sm ${lever.color} font-mono`}>{lever.subtitle}</div>
                </div>
              </div>
              
              <ul className="space-y-2">
                {lever.actions.map((action, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <TrendingUp className={`w-3 h-3 ${lever.color} mt-1 shrink-0`} />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>

      {/* Bridge Narrative */}
      <div className="mt-12 max-w-3xl mx-auto text-center p-6 rounded-xl bg-card/30 border border-white/10">
        <p className="text-muted-foreground leading-relaxed">
          <span className="text-primary font-semibold">PRISM analysis</span> shows your revenue AND profit ceiling.{" "}
          <span className="text-white font-semibold">Blueprint's marginal gains</span> approach shows you how to capture it:
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-4 text-sm">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20">
            <span className="text-primary font-mono">7 small wins</span>
            <span className="text-muted-foreground">= Revenue growth</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/20">
            <span className="text-green-400 font-mono">Margin improvements</span>
            <span className="text-muted-foreground">= Profit multiplication</span>
          </div>
        </div>
      </div>
    </section>
  );
}
