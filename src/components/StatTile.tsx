import { Card } from "./ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function StatTile({
  icon: Icon, label, value, hint, accent = "brand",
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  hint?: string;
  accent?: "brand" | "amber" | "emerald" | "rose" | "slate";
}) {
  const accents = {
    brand: "bg-brand-50 text-brand-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <Card className="p-5 flex items-start gap-4">
      <div className={cn("h-10 w-10 rounded-lg flex items-center justify-center", accents[accent])}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1">
        <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</div>
        <div className="mt-0.5 text-2xl font-semibold text-slate-900">{value}</div>
        {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
      </div>
    </Card>
  );
}
