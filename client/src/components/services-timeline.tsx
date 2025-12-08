import { CheckCircle2 } from "lucide-react";

export function ServicesTimeline() {
  const steps = [
    {
      title: "The Audit",
      duration: "2 Weeks",
      description: "We analyze your business across 21 pillars using our Wagon Wheel methodology. We identify broken spokes, technical debt, and money left on the table.",
      points: ["Full Tech Stack Review", "Customer Journey Mapping", "21-Point Wagon Wheel Analysis"]
    },
    {
      title: "The Roadmap",
      duration: "6 Weeks",
      description: "We build a prioritized action plan based on the Eisenhower Matrix. We focus on 'Quick Wins' and 'Performance Accelerators' to get you immediate ROI.",
      points: ["Prioritized Action Plan", "Resource Allocation", "Revenue Projections"]
    },
    {
      title: "Execution & Scale",
      duration: "Ongoing",
      description: "Our expert team implements the roadmap alongside yours. We track marginal gains in real-time and continuously optimize for the perfect symmetrical wheel.",
      points: ["Monthly Sprints", "Real-time Dashboards", "Continuous Optimization"]
    }
  ];

  return (
    <div className="py-20 container mx-auto px-4" id="process">
      <div className="text-center mb-16">
        <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">From Chaos to Symmetry</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Our proven process takes you from "putting out fires" to a predictable, scalable e-commerce machine.
        </p>
      </div>

      <div className="relative">
        {/* Connector Line */}
        <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary/50 via-primary/20 to-transparent hidden md:block"></div>

        <div className="space-y-12">
          {steps.map((step, index) => (
            <div key={index} className={`flex flex-col md:flex-row gap-8 items-center ${index % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
              
              {/* Content Side */}
              <div className="flex-1 w-full md:text-right">
                 <div className={`bg-card/30 border border-white/5 p-8 rounded-2xl backdrop-blur-sm hover:border-primary/30 transition-colors duration-500 ${index % 2 === 1 ? 'md:text-left' : 'md:text-right'}`}>
                   <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-mono mb-4 border border-primary/20">
                     {step.duration}
                   </div>
                   <h3 className="text-2xl font-display font-bold mb-3">{step.title}</h3>
                   <p className="text-muted-foreground mb-6 leading-relaxed">
                     {step.description}
                   </p>
                   <ul className={`space-y-2 inline-block text-left`}>
                     {step.points.map((point, i) => (
                       <li key={i} className="flex items-center gap-2 text-sm text-foreground/80">
                         <CheckCircle2 className="w-4 h-4 text-primary" />
                         {point}
                       </li>
                     ))}
                   </ul>
                 </div>
              </div>

              {/* Center Marker */}
              <div className="relative z-10 flex items-center justify-center w-8 h-8 rounded-full bg-background border-2 border-primary shadow-[0_0_15px_hsl(var(--primary))] shrink-0">
                <div className="w-2 h-2 rounded-full bg-primary"></div>
              </div>

              {/* Spacer Side */}
              <div className="flex-1 hidden md:block"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
