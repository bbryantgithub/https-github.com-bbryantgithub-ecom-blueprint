import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { motion } from "framer-motion";

interface PillarData {
  name: string;
  score: number;
  fullMark: number;
}

interface BlueprintRadarProps {
  data: PillarData[];
  growthPercent?: number;
  compact?: boolean;
}

export function BlueprintRadar({ data, growthPercent, compact = false }: BlueprintRadarProps) {
  const height = compact ? 280 : 500;
  const outerRadius = compact ? "70%" : "80%";
  const fontSize = compact ? 8 : 10;

  return (
    <div className={`w-full relative`} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius={outerRadius} data={data}>
          <PolarGrid stroke="hsl(var(--border))" />
          <PolarAngleAxis 
            dataKey="name" 
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize }}
          />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name="Current State"
            dataKey="score"
            stroke="hsl(var(--primary))"
            strokeWidth={compact ? 2 : 3}
            fill="hsl(var(--primary))"
            fillOpacity={0.2}
            isAnimationActive={true}
          />
        </RadarChart>
      </ResponsiveContainer>
      
      {/* Animated Flywheel Ring */}
      <div className="absolute inset-0 border-2 border-primary/10 rounded-full animate-[spin_60s_linear_infinite] pointer-events-none"></div>
      <div className="absolute inset-4 border border-primary/5 rounded-full animate-[spin_40s_linear_infinite_reverse] pointer-events-none"></div>

      {/* Central Hub with Growth Percent */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        {growthPercent !== undefined ? (
          <motion.div 
            key={growthPercent}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-background/80 backdrop-blur-sm border border-primary/30 rounded-full px-4 py-2 shadow-[0_0_20px_hsl(var(--primary)/0.3)]"
          >
            <div className="text-center">
              <div className={`font-bold font-mono text-primary ${compact ? 'text-xl' : 'text-2xl'}`}>
                +{growthPercent.toFixed(1)}%
              </div>
              <div className="text-[10px] text-muted-foreground uppercase">Growth</div>
            </div>
          </motion.div>
        ) : (
          <div className="w-4 h-4 rounded-full bg-primary animate-pulse shadow-[0_0_20px_hsl(var(--primary))]"></div>
        )}
      </div>
    </div>
  );
}
