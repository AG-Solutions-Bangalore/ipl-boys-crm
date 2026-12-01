import { Plus } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/modules/auth/hooks/use-session";
import { useAdminContext } from "@/modules/shell/context/admin-context";
import { AddFranchiseForm } from "@/modules/players/components/add-franchise-form";
import { AddPlayerForm } from "@/modules/players/components/add-player-form";
import { PlayerOwnership } from "@/modules/players/components/player-ownership";
import { usePlayerFranchises, usePlayers } from "@/modules/players/hooks/use-players";
import { DataTable } from "@/shared/components/data-table";
import { PanelTitle } from "@/shared/components/panel-title";
import { useAppFeedback } from "@/shared/context/feedback-context";

export function PlayersPage() {
  const { isAppAdmin } = useSession();
  const { profileId } = useAdminContext();
  const players = usePlayers();
  const franchises = usePlayerFranchises();
  const queryClient = useQueryClient();
  const { notify } = useAppFeedback();
  const [adding, setAdding] = useState(false);
  const [addingFranchise, setAddingFranchise] = useState(false);

  return (
    <>
      <PanelTitle
        eyebrow="Auction pool"
        title="Player pool"
        description="Maintain the IPL franchise catalog and the player catalog used by auctions and scoring."
        actions={
          isAppAdmin && (
            <>
              <button
                type="button"
                className="secondary"
                onClick={() => setAddingFranchise((value) => !value)}
              >
                <Plus size={14} strokeWidth={1.75} /> Add franchise
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => setAdding((value) => !value)}
              >
                <Plus size={14} strokeWidth={1.75} /> Add player
              </button>
            </>
          )
        }
      />
      {addingFranchise && <AddFranchiseForm onClose={() => setAddingFranchise(false)} />}
      {adding && (
        <AddPlayerForm
          franchises={franchises.rows}
          franchiseLoading={franchises.loading}
          onClose={() => setAdding(false)}
        />
      )}
      {profileId && (
        <PlayerOwnership
          profileId={profileId}
          canManage={isAppAdmin}
          onChanged={() => queryClient.invalidateQueries()}
          onNotice={notify}
        />
      )}
      <div className="panel">
        <div className="panel-head">
          <h3>IPL franchises</h3>
        </div>
        <DataTable
          rows={franchises.rows}
          loading={franchises.loading}
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: "Franchise" },
            { key: "short", label: "Short name" },
            { key: "color", label: "Color" },
          ]}
        />
      </div>
      <div className="panel">
        <div className="panel-head">
          <h3>
            Player catalog <span className="count-pill">{players.rows.length}</span>
          </h3>
        </div>
        <DataTable
          rows={players.rows.map((player) => ({
            ...player,
            franchise_name:
              franchises.rows.find(
                (franchise) => String(franchise.id) === String(player.ipl_team_id),
              )?.name || player.ipl_team_id,
          }))}
          loading={players.loading}
          columns={[
            { key: "name", label: "Player" },
            { key: "role", label: "Role" },
            { key: "franchise_name", label: "Franchise" },
            { key: "tier", label: "Tier" },
            { key: "weight", label: "Weight" },
            { key: "base_price", label: "Base price" },
          ]}
        />
      </div>
    </>
  );
}
