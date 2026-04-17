import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { computeCampaignPlan, type CampaignPlan } from "@/lib/campaign";
import type { AppSettings } from "./useSettings";

export function useCampaignPlan(settings: AppSettings) {
  const [plan, setPlan] = useState<CampaignPlan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      // Total population we could reach out to = everyone except final-state stages
      const { count: total } = await supabase
        .from("people")
        .select("*", { count: "exact", head: true })
        .not("stage", "in", "(blocked,not_reachable)");

      // "Already sent" = anyone whose invite has gone out
      const { count: sent } = await supabase
        .from("people")
        .select("*", { count: "exact", head: true })
        .not("connection_sent_at", "is", null);

      setPlan(
        computeCampaignPlan({
          totalContacts: total ?? 0,
          invitesAlreadySent: sent ?? 0,
          settings,
        })
      );
      setLoading(false);
    })();
  }, [
    settings.campaign_start_date,
    settings.weekly_invites_target,
    settings.expected_acceptance_rate,
    settings.expected_reply_rate,
    settings.working_days_per_week,
  ]);

  return { plan, loading };
}
