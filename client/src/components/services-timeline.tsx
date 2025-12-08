import { CheckCircle2, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

export function ServicesTimeline() {
  const steps = [
    {
      title: "The Audit",
      duration: "2 Weeks",
      step: "01",
      description: "We analyze your business across 21 vectors using our Kinetic Flywheel methodology. We identify friction points, technical debt, and velocity leaks.",
      points: ["Full Tech Stack Review", "Customer Journey Mapping", "21-Point Flywheel Analysis"]
    },
    {
      title: "The Roadmap",
      duration: "6 Weeks",
      step: "02",
      description: "We build a prioritized action plan based on the Eisenhower Matrix. Focus on 'Quick Wins' and 'Velocity Accelerators' for immediate ROI.",
      points: ["Prioritized Action Plan", "Resource Allocation", "Revenue Projections"]
    },
    {
      title: "Execution & Scale",
      duration: "Ongoing",
      step: "03",
      description: "Our team implements the roadmap alongside yours. We track marginal gains in real-time and continuously optimize for maximum velocity.",
      points: ["Monthly Sprints", "Real-time Dashboards", "Continuous Optimization"]
    }
  ];

  return (
    <div className="py-20 container mx-auto px-4" id="process">
      <div className="text-center mb-12">
        <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">From Chaos to Symmetry</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Our proven process takes you from "putting out fires" to a predictable, scalable e-commerce machine.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {steps.map((step, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
            viewport={{ once: true }}
            className="relative group"
          >
            <div className="bg-card/30 border border-white/5 p-6 rounded-2xl backdrop-blur-sm hover:border-primary/30 transition-all duration-300 h-full flex flex-col">
              <div className="flex items-start justify-between mb-4">
                <span className="text-5xl font-display font-bold text-primary/20 group-hover:text-primary/40 transition-colors">
                  {step.step}
                </span>
                <div className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-mono border border-primary/20">
                  {step.duration}
                </div>
              </div>
              
              <h3 className="text-xl font-display font-bold mb-3">{step.title}</h3>
              <p className="text-muted-foreground text-sm mb-4 leading-relaxed flex-grow">
                {step.description}
              </p>
              
              <ul className="space-y-2 mt-auto">
                {step.points.map((point, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-foreground/80">
                    <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            {index < steps.length - 1 && (
              <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-background border border-primary/30 items-center justify-center">
                <ArrowRight className="w-3 h-3 text-primary" />
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
