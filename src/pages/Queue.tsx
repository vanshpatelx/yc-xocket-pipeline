import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertCircle, Sun, Archive, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { usePeople } from "@/hooks/usePeople";
import { ContactCard } from "@/components/ContactCard";
import { Card, CardBody } from "@/components/ui/card";
import { useSettings } from "@/hooks/useSettings";
import { useDailyProgress } from "@/hooks/useDailyProgress";
import { useCampaignProgress } from "@/hooks/useCampaignProgress";
import { deriveTargets } from "@/lib/targets";
import { splitQueue } from "@/lib/splitQueue";
import type { Person, PersonStage } from "@/lib/types";

interface QueueCfg {
  title: string;
  blurb: string;
  stages: PersonStage[];
  todayLabel: string;
  todayHint: string;
  overdueLabel: string;
  overdueHint: string;
  backlogLabel: string;
}

const QUEUES: Record<string, QueueCfg> = {
  invite_queued: {
    title: "Send Requests",
    blurb: "Queued invites. Open LinkedIn, send without a note, click 'Invite sent ✓'.",
    stages: ["invite_queued"],
    todayLabel: "Today's invite quota",
    todayHint: "Send exactly this many today to stay on weekly plan.",
    overdueLabel: "Behind on invites",
    overdueHint: "Should have been sent earlier to stay on plan.",
    backlogLabel: "Rest of the invite queue",
  },
  invite_sent: {
    title: "Check Acceptance",
    blurb: "Check on LinkedIn whether they accepted. Mark as Accepted or Declined.",
    stages: ["invite_sent"],
    todayLabel: "Due to check today",
    todayHint: "Invite hit the SLA today — go check if they accepted.",
    overdueLabel: "Overdue acceptance checks",
    overdueHint: "Passed the SLA — check these first.",
    backlogLabel: "Not due yet",
  },
  connected: {
    title: "Send Intro DM",
    blurb: "Newly accepted — send your real intro within 24 hours. Then click 'Intro DM sent ✓'.",
    stages: ["connected"],
    todayLabel: "Send intro now",
    todayHint: "Hot window: reply rates drop fast after 24h.",
    overdueLabel: "Late intro DMs",
    overdueHint: "Accepted more than 24h ago and still no intro.",
    backlogLabel: "Already DM'd",
  },
  followup: {
    title: "Follow-ups Due",
    blurb: "Silent connections — send the next follow-up in the cadence.",
    stages: ["messaging"],
    todayLabel: "Due today",
    todayHint: "Last message was 5+ days ago — time to follow up.",
    overdueLabel: "Overdue follow-ups",
    overdueHint: "Past SLA — send these first.",
    backlogLabel: "Within SLA (not yet due)",
  },
};

export function Queue() {
  const { key = "invite_queued" } = useParams();
  const cfg = QUEUES[key] ?? QUEUES.invite_queued;
  const { settings } = useSettings();
  const { data, loading, reload } = usePeople({ stage: cfg.stages });
  const daily = useDailyProgress();
  const campaign = useCampaignProgress(settings);
  const [search, setSearch] = useState("");

  const t = deriveTargets(settings);

  const remainingInvites = Math.max(0, t.dailyInvites - daily.invitesSentToday);

  const expectedInvitesByNow = campaign.workingDaysElapsed * t.dailyInvites;
  const inviteOverdue = Math.max(0, expectedInvitesByNow - (campaign.invitesSentSinceStart - daily.invitesSentToday));

  // Filter people who should appear in follow-up queue
  // Exclude people without intro DM (they belong in "connected" queue)
  // Exclude people who replied recently (BDE needs to respond via profile, not follow up)
  const filtered = useMemo(() => {
    let list = data;
    if (key === "followup" || key === "messaging") {
      list = list.filter((p) => {
        // Must have sent intro DM to be in follow-up queue
        if (!p.intro_msg_sent_at) return false;
        // If they replied AFTER our last message, don't show as follow-up
        // (BDE needs to reply back first — do that via profile/chat)
        if (p.replied_at && p.last_message_at && new Date(p.replied_at) > new Date(p.last_message_at)) return false;
        return true;
      });
    }
    // Apply search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) =>
        p.full_name?.toLowerCase().includes(q) ||
        (p.companies as any)?.name?.toLowerCase().includes(q) ||
        p.role?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [data, key, search]);

  const split = useMemo(
    () => splitQueue(key, filtered, settings, remainingInvites, inviteOverdue),
    [key, filtered, settings, remainingInvites, inviteOverdue]
  );

  const reloadAll = () => { reload(); daily.reload(); campaign.reload(); };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{cfg.title}</h1>
          <p className="text-sm text-slate-500 mt-1">{cfg.blurb}</p>
          <div className="mt-2 text-xs text-slate-400">
            {loading
              ? "Loading…"
              : `${split.today.length} to do today · ${split.overdue.length} overdue · ${split.backlog.length} in backlog`}
          </div>
        </div>
        {/* Inline search for this queue */}
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, role, company…"
            className="w-full pl-9 pr-8 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent bg-white"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {!loading && filtered.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          {search ? `No matches for "${search}"` : "Nothing in this stage right now."}
        </div>
      )}

      {split.overdue.length > 0 && (
        <Section
          tone="rose"
          icon={AlertCircle}
          title={cfg.overdueLabel}
          subtitle={cfg.overdueHint}
          count={split.overdue.length}
          people={split.overdue}
          reload={reloadAll}
          defaultOpen
        />
      )}

      {split.today.length > 0 && (
        <Section
          tone="brand"
          icon={Sun}
          title={`${cfg.todayLabel} (${split.today.length})`}
          subtitle={cfg.todayHint}
          count={split.today.length}
          people={split.today}
          reload={reloadAll}
          defaultOpen
        />
      )}

      {split.today.length === 0 && split.overdue.length === 0 && filtered.length > 0 && (
        <Card>
          <CardBody className="py-8 text-center text-slate-500 text-sm">
            Nothing due in this queue today — you're on track.
          </CardBody>
        </Card>
      )}

      {split.backlog.length > 0 && (
        <Section
          tone="slate"
          icon={Archive}
          title={cfg.backlogLabel}
          subtitle="Not due today. Only open this if you want to get ahead."
          count={split.backlog.length}
          people={split.backlog}
          reload={reloadAll}
          defaultOpen={false}
        />
      )}
    </div>
  );
}

function Section({
  tone, icon: Icon, title, subtitle, count, people, reload, defaultOpen,
}: {
  tone: "brand" | "rose" | "slate";
  icon: any;
  title: string;
  subtitle: string;
  count: number;
  people: Person[];
  reload: () => void;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const toneStyle =
    tone === "brand" ? "bg-brand-50 text-brand-700 border-brand-200" :
    tone === "rose"  ? "bg-rose-50 text-rose-700 border-rose-200" :
                       "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <Card>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-5 py-4 text-left"
      >
        <div className={`h-9 w-9 rounded-md border ${toneStyle} flex items-center justify-center`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <span className="text-xs bg-slate-100 text-slate-700 rounded-full px-2 py-0.5">{count}</span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        {open ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
      </button>
      {open && (
        <div className="px-5 pb-5 grid grid-cols-1 lg:grid-cols-2 gap-3">
          {people.map((p) => <ContactCard key={p.id} p={p} onActionDone={reload} />)}
        </div>
      )}
    </Card>
  );
}
