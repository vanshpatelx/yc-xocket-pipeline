import { Badge } from "./ui/badge";
import { stageMeta } from "@/lib/stages";
import type { PersonStage } from "@/lib/types";

export function StageBadge({ stage }: { stage: PersonStage }) {
  const m = stageMeta(stage);
  return <Badge className={m.color}>{m.label}</Badge>;
}
