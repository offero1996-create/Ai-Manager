import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getRiskColor(level: string) {
  switch (level?.toLowerCase()) {
    case "critical": return "text-red-400";
    case "high": return "text-orange-400";
    case "medium": return "text-yellow-400";
    case "low": return "text-green-400";
    default: return "text-muted-foreground";
  }
}

export function getRiskBg(level: string) {
  switch (level?.toLowerCase()) {
    case "critical": return "bg-red-500/10 border-red-500/20 text-red-400";
    case "high": return "bg-orange-500/10 border-orange-500/20 text-orange-400";
    case "medium": return "bg-yellow-500/10 border-yellow-500/20 text-yellow-400";
    case "low": return "bg-green-500/10 border-green-500/20 text-green-400";
    default: return "bg-muted text-muted-foreground";
  }
}

export function getHealthColor(score: number) {
  if (score >= 75) return "text-green-400";
  if (score >= 50) return "text-yellow-400";
  if (score >= 25) return "text-orange-400";
  return "text-red-400";
}
