import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Kanban, Send, CheckCircle2,
  MessageCircle, RotateCcw, Users, LogOut, Settings as SettingsIcon,
  Sun, CalendarRange,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const sections: { heading?: string; items: { to: string; icon: any; label: string }[] }[] = [
  {
    items: [
      { to: "/today",  icon: Sun,             label: "Today" },
      { to: "/",       icon: LayoutDashboard, label: "Dashboard" },
      { to: "/plan",   icon: CalendarRange,   label: "Campaign Plan" },
    ],
  },
  {
    heading: "Queues",
    items: [
      { to: "/queue/invite_queued", icon: Send,          label: "Send Requests" },
      { to: "/queue/invite_sent",   icon: CheckCircle2,  label: "Check Acceptance" },
      { to: "/queue/connected",     icon: MessageCircle, label: "Send Intro DM" },
      { to: "/queue/followup",      icon: RotateCcw,     label: "Follow-ups" },
    ],
  },
  {
    heading: "Data",
    items: [
      { to: "/kanban",   icon: Kanban,       label: "Kanban" },
      { to: "/contacts", icon: Users,        label: "All Contacts" },
      { to: "/settings", icon: SettingsIcon, label: "Settings" },
    ],
  },
];

export function Sidebar() {
  const { signOut } = useAuth();
  return (
    <aside className="w-60 shrink-0 bg-white border-r border-slate-200 flex flex-col">
      <div className="h-16 px-5 flex items-center gap-2 border-b border-slate-200">
        <div className="h-8 w-8 rounded-md bg-brand-600 flex items-center justify-center text-white font-bold">X</div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-slate-900">Xocket</div>
          <div className="text-[11px] text-slate-500">YC Pipeline</div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
        {sections.map((section, i) => (
          <div key={i} className="space-y-0.5">
            {section.heading && (
              <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-wider text-slate-400">
                {section.heading}
              </div>
            )}
            {section.items.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                    isActive
                      ? "bg-brand-50 text-brand-700 font-medium"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-slate-200">
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-slate-600 hover:bg-slate-100"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </aside>
  );
}
