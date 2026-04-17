import { supabase } from "./supabase";
import type { PersonStage, Message } from "./types";

/**
 * Advance a person to the next stage. Stamps the appropriate timestamp.
 */
export async function advanceStage(
  personId: string,
  nextStage: PersonStage,
  extra: Record<string, any> = {}
): Promise<void> {
  const now = new Date().toISOString();
  const patch: Record<string, any> = {
    stage: nextStage,
    last_touch_at: now,
    ...extra,
  };
  if (nextStage === "invite_sent") patch.connection_sent_at = now;
  if (nextStage === "connected")   patch.connected_at = now;
  const { error } = await supabase.from("people").update(patch).eq("id", personId);
  if (error) throw error;
}

/**
 * Send intro DM — moves person to "messaging" stage.
 */
export async function sendIntroDM(personId: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("people")
    .update({
      stage: "messaging",
      intro_msg_sent_at: now,
      last_message_at: now,
      last_touch_at: now,
    })
    .eq("id", personId);
  if (error) throw error;
}

/**
 * Mark a follow-up as sent. Increments followup_count, resets last_message_at.
 * If followup_count reaches maxFollowups, auto-transitions to not_responsive.
 */
export async function sendFollowup(
  personId: string,
  currentCount: number,
  maxFollowups: number = 10
): Promise<void> {
  const now = new Date().toISOString();
  const newCount = currentCount + 1;
  const patch: Record<string, any> = {
    followup_count: newCount,
    last_message_at: now,
    last_touch_at: now,
    // Clear replied_at when we send a new follow-up (conversation resets)
    replied_at: null,
  };
  // Auto-close at max follow-ups
  if (newCount >= maxFollowups) {
    patch.stage = "not_responsive";
  }
  const { error } = await supabase
    .from("people")
    .update(patch)
    .eq("id", personId);
  if (error) throw error;
}

/**
 * Block a person — permanently remove from all queues.
 */
export async function blockPerson(personId: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("people")
    .update({ stage: "blocked", last_touch_at: now })
    .eq("id", personId);
  if (error) throw error;
}

/**
 * Mark that they replied. Sets replied_at. Does NOT reset last_message_at
 * because the 5-day timer should restart from when BDE sends their reply back.
 * This person will appear in "needs reply" section until BDE replies.
 */
export async function markReplyReceived(personId: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("people")
    .update({ replied_at: now, last_touch_at: now })
    .eq("id", personId);
  if (error) throw error;
}

/**
 * BDE replied back to them. Resets the 5-day follow-up timer.
 * Keeps followup_count as-is — total FUs accumulate toward max_followups.
 * If they ghost again, the next follow-up picks up where it left off.
 */
export async function markRepliedBack(personId: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("people")
    .update({
      last_message_at: now,
      last_touch_at: now,
      replied_at: null,     // Clear so they leave "needs reply" section
    })
    .eq("id", personId);
  if (error) throw error;
}

/**
 * Mark that BDE sent a message (generic). Resets the 5-day timer.
 */
export async function markMessageSent(personId: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("people")
    .update({ last_message_at: now, last_touch_at: now })
    .eq("id", personId);
  if (error) throw error;
}

/**
 * Auto-close as not_responsive (hit max follow-ups).
 */
export async function markNotResponsive(personId: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("people")
    .update({ stage: "not_responsive", last_touch_at: now })
    .eq("id", personId);
  if (error) throw error;
}

/**
 * Add a message to a person's chat thread.
 */
export async function addMessage(
  personId: string,
  direction: "sent" | "received",
  body: string,
  messageType: Message["message_type"] = "general",
  followupNum: number | null = null
): Promise<void> {
  const { error } = await supabase.from("messages").insert({
    person_id: personId,
    direction,
    body,
    message_type: messageType,
    followup_num: followupNum,
  });
  if (error) throw error;

  // Update person's timestamps based on direction
  if (direction === "sent") {
    await markMessageSent(personId);
  } else {
    await markReplyReceived(personId);
  }
}

/**
 * Fetch all messages for a person, ordered by created_at.
 */
export async function getMessages(personId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("person_id", personId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Message[];
}
