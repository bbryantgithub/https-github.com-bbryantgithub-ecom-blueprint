import { motion } from "framer-motion";
import { Lightbulb, Target, Circle, TrendingUp } from "lucide-react";

export function BlueprintOriginStory() {
  return (
    <section className="relative z-10 py-20 bg-gradient-to-b from-transparent via-primary/5 to-transparent">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto"
        >
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
                <Lightbulb className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-2xl md:text-3xl font-display font-bold">The Blueprint Was Born From Frustration</h2>
            </div>
          </div>

          <div className="bg-card/30 backdrop-blur-md border border-white/10 rounded-2xl p-8 md:p-10 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-32 h-32 border-t-2 border-l-2 border-primary/20 rounded-tl-2xl"></div>
            <div className="absolute bottom-0 right-0 w-32 h-32 border-b-2 border-r-2 border-primary/20 rounded-br-2xl"></div>
            
            <div className="space-y-6 text-lg text-muted-foreground leading-relaxed relative z-10">
              <p>
                As a digital agency, we were constantly judged on results we couldn't fully control—like being blamed for how the cake tastes when we only supplied the eggs. When our first client underperformed, our founder didn't make excuses. He ran <span className="text-primary font-semibold">20 experiments on checkout alone</span> and doubled their conversion rate.
              </p>
              
              <p>
                That moment sparked a decade-long obsession: documenting every element that moves the needle, client by client, insight by insight.
              </p>

              <div className="flex items-start gap-4 bg-primary/5 border border-primary/20 rounded-xl p-6 my-8">
                <Circle className="w-8 h-8 text-primary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-foreground font-display font-semibold text-xl mb-2">Symmetry Creates Strength</h3>
                  <p className="text-base">
                    What emerged was a methodology built on a simple truth from nature—symmetry creates strength. Look anywhere in the natural world and you'll find circles: planets, cells, tree rings, ripples in water. They endure because balance distributes force evenly.
                  </p>
                </div>
              </div>

              <p>
                <span className="text-foreground font-semibold">Your eCommerce business works the same way.</span> Most agencies focus on 3-4 pillars—SEO, paid media, maybe email. We assess <span className="text-primary font-semibold">21 interconnected pillars with 380 variables</span>, because a wagon wheel with broken spokes doesn't roll.
              </p>

              <div className="flex items-start gap-4 bg-primary/5 border border-primary/20 rounded-xl p-6 my-8">
                <TrendingUp className="w-8 h-8 text-primary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-foreground font-display font-semibold text-xl mb-2">The Power of Marginal Gains</h3>
                  <p className="text-base">
                    Improve each variable by just 1%, and the compound effect transforms your business. We've made the expensive mistakes across <span className="text-primary font-semibold">100+ clients</span> so you don't have to—giving you a shortcut to what took global brands decades and millions to figure out.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
