import { motion } from "framer-motion";
import { Lightbulb, FlaskConical, Circle, TrendingUp, Layers, Users, ChevronRight } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const stats = [
  { value: "20", label: "Checkout Experiments", suffix: "" },
  { value: "2x", label: "Conversion Lift", suffix: "" },
  { value: "21", label: "Pillars Analyzed", suffix: "" },
  { value: "380", label: "Variables Tracked", suffix: "+" },
];

export function BlueprintOriginStory() {
  return (
    <section className="relative z-10 py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/3 to-transparent"></div>
      
      <div className="container mx-auto px-4 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
              <Lightbulb className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-3xl md:text-4xl font-display font-bold">The Blueprint Was Born From Frustration</h2>
          </div>
        </motion.div>

        {/* Timeline Layout */}
        <div className="max-w-5xl mx-auto">
          {/* Origin Story */}
          <div className="grid lg:grid-cols-2 gap-12 mb-16">
            {/* Left: The Story */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="space-y-6"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center flex-shrink-0">
                  <FlaskConical className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold mb-2">The Problem</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    As a digital agency, we were constantly judged on results we couldn't fully control—like being blamed for how the cake tastes when we only supplied the eggs.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center flex-shrink-0">
                  <Lightbulb className="w-6 h-6 text-yellow-400" />
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold mb-2">The Breakthrough</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    When our first client underperformed, our founder didn't make excuses. He ran <span className="text-primary font-semibold">20 experiments on checkout alone</span> and doubled their conversion rate.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center flex-shrink-0">
                  <Layers className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold mb-2">The Obsession</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    That moment sparked a decade-long obsession: documenting every element that moves the needle, client by client, insight by insight.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Right: Stats Grid */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-2 gap-4"
            >
              {stats.map((stat, idx) => (
                <div 
                  key={idx}
                  className="bg-card/50 border border-white/10 rounded-xl p-6 text-center hover:border-primary/30 transition-all group"
                >
                  <div className="text-4xl md:text-5xl font-display font-bold text-primary mb-2 group-hover:scale-110 transition-transform">
                    {stat.value}<span className="text-2xl">{stat.suffix}</span>
                  </div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Symmetry Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 border border-primary/20 rounded-2xl p-8 mb-16"
          >
            <div className="grid md:grid-cols-2 gap-8 items-center">
              {/* Visual: Circles - 5 Categories with Framer Motion Animation */}
              <div className="flex justify-center">
                <div className="relative w-56 h-56">
                  {/* Outer ring - Traffic (Blue) */}
                  <motion.div 
                    className="absolute inset-0 border-[3px] border-blue-400/60 rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                  />
                  {/* Ring 2 - Conversion (Green) */}
                  <motion.div 
                    className="absolute inset-4 border-[3px] border-green-400/60 rounded-full"
                    animate={{ rotate: -360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                  />
                  {/* Ring 3 - Experience (Purple) */}
                  <motion.div 
                    className="absolute inset-8 border-[3px] border-purple-400/60 rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                  />
                  {/* Ring 4 - Retention (Amber) */}
                  <motion.div 
                    className="absolute inset-12 border-[3px] border-amber-400/60 rounded-full"
                    animate={{ rotate: -360 }}
                    transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                  />
                  {/* Ring 5 - Costs (Red) */}
                  <motion.div 
                    className="absolute inset-16 border-[3px] border-red-400 rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  />
                  {/* Center - pulsing */}
                  <motion.div 
                    className="absolute inset-20 bg-gradient-to-br from-primary/30 to-primary/10 rounded-full flex items-center justify-center border border-primary/50"
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <Circle className="w-8 h-8 text-primary" />
                  </motion.div>
                  {/* Orbit dots - animated along with rings */}
                  {[
                    { radius: 108, duration: 25, color: "bg-blue-400", direction: 1 },
                    { radius: 92, duration: 20, color: "bg-green-400", direction: -1 },
                    { radius: 76, duration: 15, color: "bg-purple-400", direction: 1 },
                    { radius: 60, duration: 12, color: "bg-amber-400", direction: -1 },
                    { radius: 44, duration: 8, color: "bg-red-400", direction: 1 },
                  ].map((dot, i) => (
                    <motion.div
                      key={i}
                      className={`absolute w-3 h-3 ${dot.color} rounded-full shadow-lg shadow-current`}
                      style={{
                        top: '50%',
                        left: '50%',
                        marginTop: -6,
                        marginLeft: -6,
                      }}
                      animate={{ 
                        x: [dot.radius, 0, -dot.radius, 0, dot.radius],
                        y: [0, dot.radius * dot.direction, 0, -dot.radius * dot.direction, 0],
                      }}
                      transition={{ 
                        duration: dot.duration, 
                        repeat: Infinity, 
                        ease: "linear",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Text */}
              <div>
                <h3 className="text-2xl font-display font-bold mb-4 flex items-center gap-3">
                  <span className="text-primary">Symmetry Creates Strength</span>
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Look anywhere in the natural world and you'll find circles: planets, cells, tree rings, ripples in water. They endure because <span className="text-foreground font-semibold">balance distributes force evenly</span>.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Your eCommerce business works the same way. Most agencies focus on 3-4 pillars—SEO, paid media, maybe email. We assess <span className="text-primary font-semibold">21 interconnected pillars</span>, because a wagon wheel with broken spokes doesn't roll.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Marginal Gains - Pillar Matrix */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="bg-card/30 border border-white/10 rounded-2xl p-8"
          >
            <div className="text-center mb-8">
              <h3 className="text-2xl font-display font-bold mb-3 flex items-center justify-center gap-3">
                <TrendingUp className="w-6 h-6 text-primary" />
                <span>The Power of Marginal Gains</span>
              </h3>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                We analyze <span className="text-primary font-semibold">380 variables</span> across 21 pillars. 
                Each variable optimized by just 1% compounds into transformational growth.
              </p>
            </div>

            {/* Pillar Categories - Pie chart on mobile, cards on desktop */}
            {/* Mobile: Interactive Pie Chart */}
            <div className="md:hidden mb-8">
              <div className="flex flex-col items-center">
                <div className="w-48 h-48 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: "Traffic", value: 72, pillars: 4 },
                          { name: "Conversion", value: 95, pillars: 5 },
                          { name: "Experience", value: 68, pillars: 4 },
                          { name: "Retention", value: 76, pillars: 4 },
                          { name: "Costs", value: 69, pillars: 4 },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={35}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        <Cell fill="#3b82f6" />
                        <Cell fill="#22c55e" />
                        <Cell fill="#a855f7" />
                        <Cell fill="#f59e0b" />
                        <Cell fill="#f87171" />
                      </Pie>
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-card/95 border border-white/20 rounded-lg px-3 py-2 text-xs">
                                <div className="font-bold text-foreground">{data.name}</div>
                                <div className="text-muted-foreground">{data.pillars} pillars · {data.value} variables</div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center">
                      <div className="text-xl font-display font-bold text-primary">21</div>
                      <div className="text-[10px] text-muted-foreground">pillars</div>
                    </div>
                  </div>
                </div>
                
                {/* Legend */}
                <div className="grid grid-cols-3 gap-x-4 gap-y-2 mt-4">
                  {[
                    { name: "Traffic", color: "bg-blue-500", pillars: 4, vars: 72 },
                    { name: "Conversion", color: "bg-green-500", pillars: 5, vars: 95 },
                    { name: "Experience", color: "bg-purple-500", pillars: 4, vars: 68 },
                    { name: "Retention", color: "bg-amber-500", pillars: 4, vars: 76 },
                    { name: "Costs", color: "bg-red-400", pillars: 4, vars: 69 },
                  ].map((cat, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${cat.color}`} />
                      <span className="text-[11px] text-muted-foreground">{cat.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Desktop: Original cards */}
            <div className="hidden md:grid md:grid-cols-5 gap-4 mb-8">
              {[
                { category: "Traffic", pillars: 4, elements: 72, color: "from-blue-500/20 to-blue-500/5 border-blue-500/30" },
                { category: "Conversion", pillars: 5, elements: 95, color: "from-green-500/20 to-green-500/5 border-green-500/30" },
                { category: "Experience", pillars: 4, elements: 68, color: "from-purple-500/20 to-purple-500/5 border-purple-500/30" },
                { category: "Retention", pillars: 4, elements: 76, color: "from-amber-500/20 to-amber-500/5 border-amber-500/30" },
                { category: "Costs", pillars: 4, elements: 69, color: "from-red-400/40 to-red-400/15 border-red-400/60" },
              ].map((cat, idx) => (
                <div 
                  key={idx}
                  className={`bg-gradient-to-b ${cat.color} border rounded-xl p-4 text-center`}
                >
                  <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">{cat.category}</div>
                  <div className="text-2xl font-display font-bold text-foreground mb-1">{cat.pillars}</div>
                  <div className="text-xs text-muted-foreground">pillars</div>
                  <div className="mt-2 pt-2 border-t border-white/10">
                    <span className="text-sm font-mono text-primary">{cat.elements}</span>
                    <span className="text-xs text-muted-foreground ml-1">variables</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Compound Calculator */}
            <div className="bg-black/40 rounded-xl p-6 border border-primary/20">
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div>
                  <div className="text-sm text-muted-foreground mb-4">
                    When you optimize <span className="text-primary font-semibold">multiple variables by 1% each</span>, 
                    the gains don't add—they <span className="text-foreground font-semibold">multiply</span>.
                  </div>
                  <div className="bg-primary/10 rounded-lg p-4 border border-primary/20">
                    <div className="text-xs text-muted-foreground mb-2">The Compound Formula</div>
                    <div className="text-xl font-mono text-primary">
                      (1.01)<sup>n</sup> = Revenue Multiplier
                    </div>
                    <div className="text-xs text-muted-foreground mt-2">
                      where n = number of 1% improvements
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {[
                    { vars: 20, multiplier: "1.22x", label: "20 variables", pct: 20 },
                    { vars: 50, multiplier: "1.64x", label: "50 variables", pct: 35 },
                    { vars: 100, multiplier: "2.70x", label: "100 variables", pct: 55 },
                    { vars: 200, multiplier: "7.32x", label: "200 variables", pct: 80 },
                    { vars: 380, multiplier: "10x+", label: "All 380 variables", pct: 100 },
                  ].map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="w-28 text-xs text-muted-foreground">{row.label}</div>
                      <div className="flex-1 h-2.5 bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-gradient-to-r from-primary/60 to-primary rounded-full"
                          initial={{ width: 0 }}
                          whileInView={{ width: `${row.pct}%` }}
                          viewport={{ once: true }}
                          transition={{ delay: idx * 0.1, duration: 0.5 }}
                        />
                      </div>
                      <div className="w-14 text-right text-base font-mono font-bold text-primary">{row.multiplier}</div>
                    </div>
                  ))}
                  <div className="pt-4 mt-2 border-t border-white/10 text-center">
                    <span className="text-xs text-muted-foreground">We've tested </span>
                    <span className="text-primary font-semibold">100+ clients</span>
                    <span className="text-xs text-muted-foreground"> to find which of the 380 move the needle most</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
