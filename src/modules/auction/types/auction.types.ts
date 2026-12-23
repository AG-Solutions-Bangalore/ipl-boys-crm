import type { Row } from "@/shared/types/common.types";

export type PlayerAssignment = Row & {
  profile_id?: unknown;
  player_id?: unknown;
  team_id?: unknown;
};

export type AuctionState = {
  can_spin: boolean;
  server_time: number;
  lot: Row | null;
  last_result: Row | null;
  franchises: Row[];
  teams: Row[];
};
