import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import type { ManagerAssignment } from "@/modules/managers/types/manager.types";
import { tradesApi, type ProposeTradePayload } from "@/modules/trades/api/trades.api";
import type { Trade } from "@/modules/trades/types/trade.types";
import { useRows } from "@/shared/hooks/use-rows";

export function useTrades(profileId: string) {
  const fetcher = useCallback(() => tradesApi.list(profileId), [profileId]);
  return useRows<Trade>(
    "trades",
    { profile_id: profileId, order: "created_at.desc", limit: "200" },
    fetcher,
    { enabled: Boolean(profileId) },
  );
}

export function useManagedTeams(profileId: string, userId: string) {
  const fetcher = useCallback(() => tradesApi.listManaged(profileId, userId), [profileId, userId]);
  return useRows<ManagerAssignment>(
    "user_team_assignments",
    { profile_id: profileId, user_id: userId },
    fetcher,
    { enabled: Boolean(profileId && userId) },
  );
}

export function useProposeTrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProposeTradePayload) => tradesApi.propose(payload),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useExecuteTrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tradeId: string) => tradesApi.execute(tradeId),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useCancelTrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tradeId: string) => tradesApi.cancel(tradeId),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
