import { useState } from "react";
import { asText, isTrue } from "@/lib/format";
import { tableApi } from "@/shared/api/table.api";
import { useRows } from "@/shared/hooks/use-rows";
import { DataTable } from "@/shared/components/data-table";
import type { Row } from "@/shared/types/common.types";

export function PlayerOwnership({
  profileId,
  canManage,
  onChanged,
  onNotice,
}: {
  profileId: string;
  canManage: boolean;
  onChanged: () => void;
  onNotice: (message: string) => void;
}) {
  const { rows: players, loading } = useRows<Row>("players", { order: "name.asc" });
  const { rows: assignments, loading: loadingAssignments } = useRows<Row>("player_assignments", {
    profile_id: profileId,
  });
  const { rows: teams, loading: loadingTeams } = useRows<Row>("fpl_teams", {
    profile_id: profileId,
  });
  const [search, setSearch] = useState("");
  const [owner, setOwner] = useState("");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);

  async function changeCategory(player: Row) {
    if (!player.id) return;
    setBusy(true);
    try {
      await tableApi.update("players", String(player.id), {
        is_overseas: !isTrue(player.is_overseas),
      } as Row);
      onNotice("Player category updated across the IPL catalog.");
      onChanged();
    } catch (error) {
      onNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const supportsCategory = players.some((player) =>
    Object.prototype.hasOwnProperty.call(player, "is_overseas"),
  );
  const teamNames = new Map(teams.map((team) => [String(team.id), asText(team.name)]));
  const holdings = new Map(assignments.map((item) => [asText(item.player_id), item]));
  const visible = players.filter((player) => {
    const teamId = asText(holdings.get(String(player.id))?.fpl_team_id);
    return (
      asText(player.name).toLowerCase().includes(search.toLowerCase()) &&
      (!owner || (owner === "unassigned" ? !teamId : teamId === owner))
    );
  });
  const rows = visible.slice(page * 50, (page + 1) * 50).map((player) => {
    const held = holdings.get(String(player.id));
    return {
      ...player,
      team: teamNames.get(asText(held?.fpl_team_id)) ?? "Unassigned",
      nationality:
        player.role === "TEAM"
          ? "Franchise asset"
          : !supportsCategory
            ? "Not tracked"
            : isTrue(player.is_overseas)
              ? "Overseas"
              : "Indian",
      price: held?.purchase_price ?? held?.original_purchase_price,
    };
  });

  return (
    <section className="panel settings-form">
      <h3>Player ownership in this league</h3>
      {!loading && !supportsCategory && (
        <p className="hint">
          Overseas/Indian categories are unavailable until the API exposes players.is_overseas.
          Ownership, purchase prices, and filters still work.
        </p>
      )}
      <div className="field-grid my-4">
        <label>
          Player name
          <input
            placeholder="search with player name.."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label>
          Fantasy team
          <select
            value={owner}
            onChange={(e) => {
              setOwner(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All players</option>
            <option value="unassigned">Unassigned</option>
            {teams.map((team) => (
              <option key={String(team.id)} value={String(team.id)}>
                {asText(team.name)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <DataTable
        rows={rows}
        loading={loading || loadingAssignments || loadingTeams}
        columns={[
          { key: "name", label: "Player" },
          { key: "role", label: "Role" },
          { key: "nationality", label: "Category" },
          { key: "team", label: "Fantasy team" },
          { key: "price", label: "Purchase price (L)" },
        ]}
        actions={
          canManage && supportsCategory
            ? (row) =>
                row.role !== "TEAM" && (
                  <button
                    className="text-button"
                    disabled={busy}
                    onClick={() => void changeCategory(row)}
                  >
                    {isTrue(row.is_overseas) ? "Mark Indian" : "Mark overseas"}
                  </button>
                )
            : undefined
        }
      />
      <div className="row-actions">
        <button className="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>{visible.length} players</span>
        <button
          className="secondary"
          disabled={(page + 1) * 50 >= visible.length}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
