import type { Row } from "@/shared/types/common.types";

export type ActivityLogEntry = Row & {
  created_at?: unknown;
  activity_type?: unknown;
  description?: unknown;
  user_id?: unknown;
  actor_name?: unknown;
  actor_display_name?: unknown;
  actor_email?: unknown;
  display_name?: unknown;
  email?: unknown;
};
