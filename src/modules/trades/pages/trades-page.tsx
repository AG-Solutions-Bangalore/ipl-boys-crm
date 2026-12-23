import { useState, type FormEvent } from "react";
import { asText, isTrue } from "@/lib/format";
import { useAuctionAssignments, useAuctionPlayers } from "@/modules/auction/hooks/use-auction";
import { useSession } from "@/modules/auth/hooks/use-session";
import { useScoreGameweeks } from "@/modules/scores/hooks/use-scores";
import { useAdminContext } from "@/modules/shell/context/admin-context";
import { useTeams } from "@/modules/teams/hooks/use-teams";
import {
  useCancelTrade,
  useExecuteTrade,
  useManagedTeams,
  useProposeTrade,
  useTrades,
} from "@/modules/trades/hooks/use-trades";
import type { Trade } from "@/modules/trades/types/trade.types";
import { DataTable } from "@/shared/components/data-table";
import { PanelTitle } from "@/shared/components/panel-title";
import { useAppFeedback } from "@/shared/context/feedback-context";

export function TradesPage() {
  const { profileId } = useAdminContext();
  const { user, isAppAdmin } = useSession();
  const userId = user?.id ?? "";
  const trades = useTrades(profileId);
  const teams = useTeams(profileId);
  const assignments = useAuctionAssignments(profileId);
  const players = useAuctionPlayers();
  const managed = useManagedTeams(profileId, userId);
  const gameweeks = useScoreGameweeks(profileId);
  const proposeTrade = useProposeTrade();
  const executeTrade = useExecuteTrade();
  const cancelTrade = useCancelTrade();
  const { notify, showError } = useAppFeedback();
  const [busy, setBusy] = useState("");
  const [fromTeamId, setFromTeamId] = useState("");
  const [toTeamId, setToTeamId] = useState("");
  const [offeredPlayerId, setOfferedPlayerId] = useState("");
  const [requestedPlayerId, setRequestedPlayerId] = useState("");
  const [gameweekId, setGameweekId] = useState("");

  const owned = new Set(
    managed.rows
      .filter((row) => String(row.user_id) === userId)
      .map((row) => asText(row.team_id)),
  );
  const sourceTeams = teams.rows.filter((team) => isAppAdmin || owned.has(String(team.id)));
  // The API allows trades for the active unlocked, incomplete gameweek, or any
  // unlocked, incomplete gameweek whose deadline is still in the future.
  const openGameweeks = gameweeks.rows.filter((week) => {
    if (isTrue(week.is_locked) || isTrue(week.is_complete)) return false;
    if (isTrue(week.is_active)) return true;
    const deadline = Date.parse(asText(week.deadline));
    return Number.isFinite(deadline) && deadline > Date.now();
  });

  const teamName = (id: unknown) =>
    asText(teams.rows.find((team) => String(team.id) === String(id))?.name) || String(id || "—");

  const teamPlayers = (id: string) => {
    if (!id) return [];
    const ids = new Set(
      assignments.rows
        .filter((row) => String(row.fpl_team_id) === id)
        .map((row) => asText(row.player_id)),
    );
    return players.rows.filter((player) => player.id && ids.has(String(player.id)) && player.role !== "TEAM");
  };

  const propose = async (event: FormEvent) => {
    event.preventDefault();
    if (!profileId || !fromTeamId || !toTeamId || !offeredPlayerId || !requestedPlayerId || !gameweekId) {
      return;
    }
    setBusy("propose");
    try {
      await proposeTrade.mutateAsync({
        profile_id: profileId,
        from_team_id: fromTeamId,
        to_team_id: toTeamId,
        gameweek: gameweekId,
        players_from: [offeredPlayerId],
        players_to: [requestedPlayerId],
        is_permanent: true,
      });
      setFromTeamId("");
      setToTeamId("");
      setOfferedPlayerId("");
      setRequestedPlayerId("");
      setGameweekId("");
      notify("Trade proposal sent to the receiving team.");
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setBusy("");
    }
  };

  const execute = async (row: Trade) => {
    if (!row.id) return;
    setBusy(String(row.id));
    try {
      await executeTrade.mutateAsync(String(row.id));
      trades.setRows((current) =>
        current.map((item) => (item.id === row.id ? { ...item, status: "accepted" } : item)),
      );
      notify("Trade accepted and processed.");
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setBusy("");
    }
  };

  const cancel = async (row: Trade) => {
    if (!row.id) return;
    setBusy(String(row.id));
    try {
      await cancelTrade.mutateAsync(String(row.id));
      trades.setRows((current) =>
        current.map((item) => (item.id === row.id ? { ...item, status: "cancelled" } : item)),
      );
      notify("Pending trade cancelled.");
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <PanelTitle
        eyebrow="Transfers & loans"
        title="Trade review"
        description="Propose a player exchange, review trade history, and cancel pending offers. Ownership, budget, roster, and weight checks are applied on the server."
      />
      {sourceTeams.length > 0 && teams.rows.length > 1 && (
        <form className="panel add-form mb-6" onSubmit={propose}>
          <div className="form-head">
            <h3>Propose a player swap</h3>
            <p className="muted">
              Select two teams, one player from each squad, and the open gameweek deadline.
            </p>
            {openGameweeks.length === 0 && (
              <p className="hint" role="status">
                No open gameweek with a future deadline. Create or update a gameweek deadline in
                Gameweeks before proposing a trade.
              </p>
            )}
          </div>
          <label>
            Offering team
            <select
              required
              value={fromTeamId}
              onChange={(e) => {
                setFromTeamId(e.target.value);
                setOfferedPlayerId("");
                setToTeamId("");
                setRequestedPlayerId("");
              }}
            >
              <option value="">Choose a team</option>
              {sourceTeams.map((team) => (
                <option key={String(team.id)} value={String(team.id)}>
                  {asText(team.name)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Offering player
            <select
              required
              value={offeredPlayerId}
              onChange={(e) => setOfferedPlayerId(e.target.value)}
            >
              <option value="">Choose a player</option>
              {teamPlayers(fromTeamId).map((player) => (
                <option key={String(player.id)} value={String(player.id)}>
                  {asText(player.name)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Receiving team
            <select
              required
              value={toTeamId}
              onChange={(e) => {
                setToTeamId(e.target.value);
                setRequestedPlayerId("");
              }}
            >
              <option value="">Choose a team</option>
              {teams.rows
                .filter((team) => String(team.id) !== fromTeamId)
                .map((team) => (
                  <option key={String(team.id)} value={String(team.id)}>
                    {asText(team.name)}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Requested player
            <select
              required
              value={requestedPlayerId}
              onChange={(e) => setRequestedPlayerId(e.target.value)}
            >
              <option value="">Choose a player</option>
              {teamPlayers(toTeamId).map((player) => (
                <option key={String(player.id)} value={String(player.id)}>
                  {asText(player.name)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Accept before gameweek lock
            <select
              required
              value={gameweekId}
              onChange={(e) => setGameweekId(e.target.value)}
            >
              <option value="">Choose an open gameweek</option>
              {openGameweeks.map((week) => (
                <option key={String(week.id)} value={String(week.id)}>
                  {asText(week.name) || `Gameweek ${asText(week.number)}`}
                </option>
              ))}
            </select>
          </label>
          <div className="add-form-actions">
            <button type="submit" className="primary" disabled={busy === "propose" || !profileId}>
              {busy === "propose" ? "Sending…" : "Send proposal"}
            </button>
          </div>
        </form>
      )}
      <div className="panel">
        <DataTable
          rows={trades.rows.map((trade) => ({
            ...trade,
            from_team_name: teamName(trade.from_team_id),
            to_team_name: teamName(trade.to_team_id),
          }))}
          loading={trades.loading || teams.loading}
          columns={[
            { key: "created_at", label: "Created" },
            { key: "type", label: "Type" },
            { key: "from_team_name", label: "Offering team" },
            { key: "to_team_name", label: "Receiving team" },
            { key: "status", label: "Status" },
            { key: "cash_from", label: "Cash from" },
            { key: "cash_to", label: "Cash to" },
          ]}
          actions={(row) =>
            asText(row.status) === "pending" ? (
              <div className="row-actions">
                {(asText(row.type) !== "player_swap" ||
                  (owned.has(asText(row.to_team_id)) &&
                    !owned.has(asText(row.from_team_id)))) && (
                  <button
                    type="button"
                    className="primary small"
                    disabled={busy === row.id}
                    onClick={() => execute(row as Trade)}
                  >
                    {busy === row.id ? "Working…" : "Accept"}
                  </button>
                )}
                <button
                  type="button"
                  className="text-button"
                  disabled={busy === row.id}
                  onClick={() => cancel(row as Trade)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <span className="muted">—</span>
            )
          }
        />
      </div>
    </>
  );
}
