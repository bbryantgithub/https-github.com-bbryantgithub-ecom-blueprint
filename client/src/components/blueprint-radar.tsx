import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip
} from "recharts";
import { motion } from "framer-motion";

interface PillarData {
  name: string;
  score: number;
  fullMark: number;
}

interface BlueprintRadarProps {
  data: PillarData[];
}

export function BlueprintRadar({ data }: BlueprintRadarProps) {
  return (
    <div className="w-full h-[500px] relative">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
          <PolarGrid stroke="hsl(var(--border))" />
          <PolarAngleAxis 
            dataKey="name" 
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
          />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name="Current State"
            dataKey="score"
            stroke="hsl(var(--primary))"
            strokeWidth={3}
            fill="hsl(var(--primary))"
            fillOpacity={0.2}
            isAnimationActive={true}
          />
        </RadarChart>
      </ResponsiveContainer>
      
      {/* Animated Flywheel Ring */}
      <div className="absolute inset-0 border-2 border-primary/10 rounded-full animate-[spin_60s_linear_infinite] pointer-events-none"></div>
      <div className="absolute inset-4 border border-primary/5 rounded-full animate-[spin_40s_linear_infinite_reverse] pointer-events-none"></div>

      {/* Central Hub */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        <div className="w-4 h-4 rounded-full bg-primary animate-pulse shadow-[0_0_20px_hsl(var(--primary))]"></div>
      </div>
    </div>
  );
}
