import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DollarSign, TrendingUp, AlertCircle, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

interface FinancialProjectionProps {
  baseRevenue: number;
  marginalGain: number;
  pillars: any[];
}

export function FinancialProjection({ baseRevenue, marginalGain, pillars }: FinancialProjectionProps) {
  // Calculate specific gains based on categories (just a simulation for now)
  // In a real app, different pillars would impact different parts of the PNL
  
  const optimizedRevenue = baseRevenue * (1 + (marginalGain / 100));
  const moneyLeftOnTable = optimizedRevenue - baseRevenue;
  
  // Generate 12-month forecast data
  const data = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    // Simple compound growth simulation
    const baseline = baseRevenue / 12; // Monthly base
    const growthFactor = 1 + (marginalGain / 100);
    
    // Simulate compounding effect of marginal gains over time
    const optimized = baseline * Math.pow(growthFactor, month / 6); // Slower ramp up
    
    return {
      name: `M${month}`,
      current: baseline,
      potential: optimized,
      gap: optimized - baseline
    };
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(val);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
      {/* Key Metrics Cards */}
      <Card className="bg-card/50 backdrop-blur border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Current Annual Run Rate</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold font-mono">{formatCurrency(baseRevenue)}</div>
          <p className="text-xs text-muted-foreground mt-1">Based on trailing 12mo</p>
        </CardContent>
      </Card>

      <Card className="bg-primary/10 backdrop-blur border-primary/40 relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 animate-pulse pointer-events-none" />
        <CardHeader className="pb-2 relative">
          <CardTitle className="text-sm font-medium text-primary flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> Potential Run Rate
          </CardTitle>
        </CardHeader>
        <CardContent className="relative">
          <motion.div 
            key={optimizedRevenue}
            initial={{ scale: 0.9, opacity: 0.8 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-2xl font-bold font-mono text-primary"
          >
            {formatCurrency(optimizedRevenue)}
          </motion.div>
          <p className="text-xs text-primary/80 mt-1">
            With {marginalGain}% aggregate optimization
          </p>
        </CardContent>
      </Card>

      <Card className="bg-destructive/10 backdrop-blur border-destructive/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-destructive flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> Money Left on Table
          </CardTitle>
        </CardHeader>
        <CardContent>
          <motion.div 
             key={moneyLeftOnTable}
             initial={{ y: 5, opacity: 0 }}
             animate={{ y: 0, opacity: 1 }}
             className="text-2xl font-bold font-mono text-destructive"
          >
            {formatCurrency(moneyLeftOnTable)}
          </motion.div>
          <p className="text-xs text-destructive/80 mt-1">
            Annual revenue opportunity lost
          </p>
        </CardContent>
      </Card>

      {/* Projection Chart */}
      <Card className="md:col-span-3 bg-card/30 border-white/5">
        <CardHeader>
          <CardTitle className="text-lg font-display flex justify-between items-center">
            <span>Forecast Trajectory</span>
            <span className="text-sm font-normal text-muted-foreground font-sans">
              12-Month Projection
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorPotential" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorCurrent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--muted-foreground))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--muted-foreground))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} vertical={false} />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false}
                tickFormatter={(value) => `$${value/1000}k`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  borderColor: "hsl(var(--border))",
                  color: "hsl(var(--foreground))"
                }}
                itemStyle={{ color: "hsl(var(--foreground))" }}
                formatter={(value: number) => [new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value), "Revenue"]}
              />
              <Area 
                type="monotone" 
                dataKey="potential" 
                stroke="hsl(var(--primary))" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorPotential)" 
                name="Optimized Scenario"
              />
              <Area 
                type="monotone" 
                dataKey="current" 
                stroke="hsl(var(--muted-foreground))" 
                strokeWidth={2}
                strokeDasharray="5 5"
                fillOpacity={1} 
                fill="url(#colorCurrent)" 
                name="Current Trajectory"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
