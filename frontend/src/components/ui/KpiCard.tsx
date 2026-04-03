import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  iconColor?: string;
}

export default function KpiCard({ title, value, subtitle, icon: Icon, trend, trendValue, iconColor = "text-primary" }: KpiCardProps) {
  return (
    <div className="bg-card border border-border rounded-lg p-5">
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{title}</p>
        <div className={cn("p-1.5 rounded-md bg-primary/10", iconColor.replace("text-", "bg-").replace("-400", "-500/10").replace("-500", "-500/10"))}>
          <Icon className={cn("w-3.5 h-3.5", iconColor)} />
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground mb-1">{value}</p>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      {trendValue && (
        <p className={cn("text-xs mt-1", trend === "up" ? "text-green-400" : trend === "down" ? "text-red-400" : "text-muted-foreground")}>
          {trendValue}
        </p>
      )}
    </div>
  );
}
