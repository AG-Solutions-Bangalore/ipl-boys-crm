import { Plus, Wallet } from "lucide-react";
import { useState, type FormEvent } from "react";
import { asText } from "@/lib/format";
import { useSession } from "@/modules/auth/hooks/use-session";
import { useAdminContext } from "@/modules/shell/context/admin-context";
import { CreateTeamForm } from "@/modules/teams/components/create-team-form";
import {
  useTeamFranchises,
  useTeamProfile,
  useTeams,
  useUpdateTeam,
} from "@/modules/teams/hooks/use-teams";
import type { FantasyTeam } from "@/modules/teams/types/team.types";
import { DataTable } from "@/shared/components/data-table";
import { PanelTitle } from "@/shared/components/panel-title";
import { useAppFeedback } from "@/shared/context/feedback-context";

export function TeamsPage() {
  const { profileId } = useAdminContext();
  const { isAdmin, isAppAdmin } = useSession();
  const teams = useTeams(profileId);
  const franchises = useTeamFranchises();
  const profileRows = useTeamProfile(profileId);
  const updateTeam = useUpdateTeam();
  const { notify, showError } = useAppFeedback();
  const configuredBudget = Number(profileRows.rows[0]?.starting_budget);
  const startingBudget = Number.isFinite(configuredBudget) ? configuredBudget : 5000;
  const [adding, setAdding] = useState(false);
  const [purseTeam, setPurseTeam] = useState<FantasyTeam | null>(null);
  const [purse, setPurse] = useState("");
  const [savingPurse, setSavingPurse] = useState(false);

  const editPurse = (team: FantasyTeam) => {
    setPurseTeam(team);
    setPurse(asText(team.budget));
  };

  const savePurse = async (event: FormEvent) => {
    event.preventDefault();
    if (!purseTeam?.id) return;
    const numericPurse = Number(purse);
    if (!Number.isFinite(numericPurse) || numericPurse < 0) {
      showError("Remaining purse must be a non-negative number.");
      return;
    }
    setSavingPurse(true);
    try {
      await updateTeam.mutateAsync({ id: String(purseTeam.id), row: { budget: numericPurse } });
      notify("Remaining team purse updated.");
      setPurseTeam(null);
      setPurse("");
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSavingPurse(false);
    }
  };

  return (
    <>
      <PanelTitle
        eyebrow="Squad management"
        title="Fantasy teams"
        description="Review league rosters, budgets, owners, and franchise assignments."
        actions={
          isAdmin && (
            <button type="button" className="primary" onClick={() => setAdding((value) => !value)}>
              <Plus size={14} strokeWidth={1.75} /> Add team
            </button>
          )
        }
      />
      {adding && (
        <CreateTeamForm
          profileId={profileId}
          franchises={franchises.rows}
          startingBudget={startingBudget}
          sortOrder={teams.rows.length}
          onClose={() => setAdding(false)}
        />
      )}
      <div className="panel">
        <DataTable
          rows={teams.rows.map((team) => ({
            ...team,
            franchise_name:
              franchises.rows.find((franchise) => String(franchise.id) === String(team.ipl_team_id))
                ?.name || team.ipl_team_id,
          }))}
          loading={teams.loading || franchises.loading}
          columns={[
            { key: "name", label: "Fantasy team" },
            { key: "owner", label: "Manager" },
            { key: "budget", label: "Budget" },
            { key: "squad_value", label: "Squad value" },
            { key: "franchise_name", label: "IPL franchise" },
          ]}
          actions={
            isAppAdmin
              ? (row) => (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => editPurse(row as FantasyTeam)}
                  >
                    Edit purse
                  </button>
                )
              : undefined
          }
        />
      </div>
      {purseTeam && (
        <form className="panel add-form" onSubmit={savePurse}>
          <div className="form-head">
            <h3>Adjust team purse</h3>
            <p className="muted">
              Set {asText(purseTeam.name) || "the team"}'s remaining auction budget. Use this for
              documented corrections only.
            </p>
          </div>
          <label>
            Remaining purse
            <input
              required
              type="number"
              min="0"
              max="1000000"
              step="1"
              value={purse}
              onChange={(event) => setPurse(event.target.value)}
            />
          </label>
          <div className="add-form-actions">
            <button type="submit" className="primary" disabled={savingPurse}>
              <Wallet size={14} strokeWidth={1.75} />
              {savingPurse ? "Saving…" : "Save purse"}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={savingPurse}
              onClick={() => {
                setPurseTeam(null);
                setPurse("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </>
  );
}
