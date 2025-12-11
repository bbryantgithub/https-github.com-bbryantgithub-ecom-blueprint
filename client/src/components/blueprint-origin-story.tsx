import { motion } from "framer-motion";
import { Lightbulb, FlaskConical, Circle, TrendingUp, Layers, Users, ChevronRight } from "lucide-react";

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
              {/* Visual: Circles */}
              <div className="flex justify-center">
                <div className="relative w-48 h-48">
                  <motion.div 
                    className="absolute inset-0 border-2 border-primary/30 rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                  />
                  <motion.div 
                    className="absolute inset-4 border-2 border-primary/40 rounded-full"
                    animate={{ rotate: -360 }}
                    transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                  />
                  <motion.div 
                    className="absolute inset-8 border-2 border-primary/50 rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  />
                  <div className="absolute inset-12 bg-primary/20 rounded-full flex items-center justify-center">
                    <Circle className="w-10 h-10 text-primary" />
                  </div>
                  {/* Orbit dots */}
                  {[0, 60, 120, 180, 240, 300].map((deg, i) => (
                    <motion.div
                      key={i}
                      className="absolute w-3 h-3 bg-primary rounded-full"
                      style={{
                        top: '50%',
                        left: '50%',
                        transform: `rotate(${deg}deg) translateX(92px) translateY(-50%)`,
                      }}
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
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

          {/* Marginal Gains */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="bg-card/30 border border-white/10 rounded-2xl p-8"
          >
            <div className="grid md:grid-cols-2 gap-8 items-center">
              {/* Text */}
              <div>
                <h3 className="text-2xl font-display font-bold mb-4 flex items-center gap-3">
                  <TrendingUp className="w-6 h-6 text-primary" />
                  <span>The Power of Marginal Gains</span>
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Improve each variable by just <span className="text-primary font-semibold">1%</span>, and the compound effect transforms your business.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  We've made the expensive mistakes across <span className="text-primary font-semibold">100+ clients</span> so you don't have to—giving you a shortcut to what took global brands decades and millions to figure out.
                </p>
              </div>

              {/* Visual: Compound Effect */}
              <div className="bg-black/30 rounded-xl p-6 border border-white/5">
                <div className="space-y-3">
                  {/* Pillar breakdown */}
                  <div className="grid grid-cols-3 gap-3 mb-4 pb-4 border-b border-white/10">
                    <div className="text-center">
                      <div className="text-2xl font-display font-bold text-primary">21</div>
                      <div className="text-xs text-muted-foreground">Pillars</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-display font-bold text-primary">15-30</div>
                      <div className="text-xs text-muted-foreground">Elements Each</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-display font-bold text-primary">380</div>
                      <div className="text-xs text-muted-foreground">Variables Total</div>
                    </div>
                  </div>
                  
                  <div className="text-xs text-center text-muted-foreground mb-3">
                    Each of 380 variables can deliver <span className="text-primary font-semibold">+1% improvement</span>
                  </div>
                  
                  {[
                    { label: "Traffic", gain: "+1%", compound: "1.01x" },
                    { label: "Conversion", gain: "+1%", compound: "1.02x" },
                    { label: "AOV", gain: "+1%", compound: "1.03x" },
                    { label: "Frequency", gain: "+1%", compound: "1.04x" },
                    { label: "Retention", gain: "+1%", compound: "1.05x" },
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="w-24 text-sm text-muted-foreground">{item.label}</div>
                      <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-primary/60 rounded-full"
                          initial={{ width: 0 }}
                          whileInView={{ width: `${20 + idx * 15}%` }}
                          viewport={{ once: true }}
                          transition={{ delay: idx * 0.1, duration: 0.5 }}
                        />
                      </div>
                      <div className="w-12 text-xs text-primary font-mono">{item.gain}</div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      <div className="w-14 text-sm font-mono text-foreground">{item.compound}</div>
                    </div>
                  ))}
                  <div className="pt-4 mt-4 border-t border-white/10 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Combined Effect</span>
                    <span className="text-2xl font-display font-bold text-primary">1.27x Revenue</span>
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
