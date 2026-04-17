export type PersonStage =
  | "invite_queued"
  | "invite_sent"
  | "connected"
  | "messaging"       // intro DM sent, in active conversation / follow-up track
  | "declined"
  | "not_reachable"
  | "not_responsive"  // hit max follow-ups, gave up
  | "blocked";        // person said stop / BDE chose to never contact again

export interface Company {
  id: string;
  name: string;
  batch: string;
  yc_slug: string;
  yc_url: string;
  website: string | null;
  one_liner: string | null;
  long_description: string | null;
  industry_tags: string[] | null;
}

export interface Person {
  id: string;
  company_id: string;
  full_name: string;
  role: string | null;
  linkedin_url: string | null;
  headline: string | null;
  location: string | null;
  priority: number;
  stage: PersonStage;
  connection_sent_at: string | null;
  connected_at: string | null;
  intro_msg_sent_at: string | null;
  followup_1_sent_at: string | null;   // legacy, kept for DB compat
  followup_2_sent_at: string | null;   // legacy, kept for DB compat
  followup_count: number;
  last_message_at: string | null;      // last message BDE sent — drives FU SLA
  replied_at: string | null;           // last reply received
  last_touch_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  companies?: Company | null;
}

export interface Message {
  id: string;
  person_id: string;
  direction: "sent" | "received";
  body: string;
  message_type: "intro_dm" | "followup" | "reply" | "general" | null;
  followup_num: number | null;
  created_at: string;
}
