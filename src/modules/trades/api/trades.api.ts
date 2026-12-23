import type { Trade } from "@/modules/trades/types/trade.types";
import type { ManagerAssignment } from "@/modules/managers/types/manager.types";
import { tableApi } from "@/shared/api/table.api";

export type ProposeTradePayload = {
  profile_id: string;
  from_team_id: string;
  to_team_id: string;
  gameweek: string;
  players_from: string[];
  players_to: string[];
  is_permanent: boolean;
};

export const tradesApi = {
  list: (profileId: string) =>
    tableApi.list<Trade>("trades", {
      profile_id: profileId,
      order: "created_at.desc",
      limit: "200",
    }),
  listManaged: (profileId: string, userId: string) =>
    tableApi.list<ManagerAssignment>("user_team_assignments", {
      profile_id: profileId,
      user_id: userId,
    }),
  propose: (payload: ProposeTradePayload) => tableApi.rpc("create_trade", payload),
  execute: (tradeId: string) => tableApi.rpc("execute_trade", { trade_id: tradeId }),
  cancel: (tradeId: string) => tableApi.rpc("admin_cancel_trade", { trade_id: tradeId }),
};
