import { Check, Eye, EyeOff, ShieldAlert } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { asText, isTrue } from "@/lib/format";
import { AddLeagueMemberForm } from "@/modules/managers/components/add-league-member-form";
import {
  useAssignManager,
  useManagerAssignments,
  useManagerProfiles,
  useManagerTeams,
  useRemoveAssignment,
  useResetPassword,
} from "@/modules/managers/hooks/use-managers";
import type { ManagerAssignment } from "@/modules/managers/types/manager.types";
import { useAdminContext } from "@/modules/shell/context/admin-context";
import { DataTable } from "@/shared/components/data-table";
import { PanelTitle } from "@/shared/components/panel-title";
import { useAppFeedback } from "@/shared/context/feedback-context";

export function ManagersPage() {
  const { profileId, selectedProfile } = useAdminContext();
  const users = useManagerProfiles();
  const teams = useManagerTeams(profileId);
  const assignments = useManagerAssignments(profileId);
  const assignManager = useAssignManager();
  const removeAssignment = useRemoveAssignment();
  const resetPassword = useResetPassword();
  const { notify, showError } = useAppFeedback();
  const [assignmentUserId, setAssignmentUserId] = useState("");
  const [resetUserId, setResetUserId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [busy, setBusy] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const approvedUsers = users.rows.filter((user) => {
    if (!isTrue(user.approved)) return false;
    const assignedProfile = asText(user.assigned_profile_id).trim();
    return !assignedProfile || assignedProfile === profileId;
  });

  useEffect(() => {
    const approvedUserIds = new Set(
      approvedUsers.filter((user) => user.user_id).map((user) => String(user.user_id)),
    );
    const teamIds = new Set(teams.rows.filter((team) => team.id).map((team) => String(team.id)));
    if (!approvedUserIds.has(assignmentUserId)) {
      setAssignmentUserId(approvedUsers[0]?.user_id ? String(approvedUsers[0].user_id) : "");
    }
    if (!approvedUserIds.has(resetUserId)) {
      setResetUserId(approvedUsers[0]?.user_id ? String(approvedUsers[0].user_id) : "");
    }
    if (!teamIds.has(teamId)) setTeamId(String(teams.rows[0]?.id ?? ""));
  }, [approvedUsers, teams.rows, assignmentUserId, resetUserId, teamId]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!profileId || !assignmentUserId || !teamId) return;
    setBusy(assignmentUserId);
    try {
      const current = assignments.rows.find((row) => String(row.user_id) === assignmentUserId);
      if (current && String(current.team_id) === teamId) {
        showError("This manager is already assigned to that team.");
        return;
      }
      await assignManager.mutateAsync({ userId: assignmentUserId, profileId, teamId });
      notify("Manager assigned to the selected team.");
    } catch (err) {
      showError(`Assignment failed: ${(err as Error).message}`);
    } finally {
      setBusy("");
    }
  };

  const remove = async (row: ManagerAssignment) => {
    if (!row.id) return;
    setBusy(String(row.id));
    try {
      await removeAssignment.mutateAsync(String(row.id));
      notify("Manager assignment removed.");
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setBusy("");
    }
  };

  const reset = async (event: FormEvent) => {
    event.preventDefault();
    if (!resetUserId) return;
    setBusy("password");
    try {
      await resetPassword.mutateAsync({ userId: resetUserId, password: newPassword });
      setNewPassword("");
      notify(
        "Password reset. Share the temporary password with the manager through your usual private channel.",
      );
    } catch (err) {
      showError(`Password reset failed: ${(err as Error).message}`);
    } finally {
      setBusy("");
    }
  };

  const userName = (id: unknown) => {
    const item = users.rows.find((user) => String(user.user_id) === String(id));
    return asText(item?.display_name) || asText(item?.email) || String(id || "—");
  };

  const teamName = (id: unknown) =>
    asText(teams.rows.find((team) => String(team.id) === String(id))?.name) || String(id || "—");

  return (
    <>
      <PanelTitle
        eyebrow="Account access"
        title="Manager assignments"
        description="Add a member and team, or manage existing assignments in the selected league."
      />
      <AddLeagueMemberForm profileId={profileId} profile={selectedProfile} />
      <form className="panel add-form" onSubmit={save}>
        <div className="form-head">
          <h3>Assign manager to team</h3>
        </div>
        <label>
          Approved manager
          <select
            required
            value={assignmentUserId}
            onChange={(e) => setAssignmentUserId(e.target.value)}
          >
            <option value="">Choose a manager</option>
            {approvedUsers.map((user) => (
              <option key={String(user.user_id)} value={String(user.user_id)}>
                {asText(user.display_name) || asText(user.email)} · {asText(user.email)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Fantasy team
          <select required value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            <option value="">Choose a team</option>
            {teams.rows.map((team) => (
              <option key={String(team.id)} value={String(team.id)}>
                {asText(team.name)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="primary"
          disabled={!assignmentUserId || !teamId || !!busy || users.loading || teams.loading}
        >
          Assign manager
        </button>
      </form>
      <form className="panel add-form" onSubmit={reset}>
        <div className="form-head">
          <h3>Reset manager password</h3>
          <p className="muted">
            Set a temporary password of at least 8 characters for an approved manager account.
          </p>
        </div>
        <label>
          Approved account
          <select required value={resetUserId} onChange={(e) => setResetUserId(e.target.value)}>
            <option value="">Choose an approved manager</option>
            {approvedUsers.map((user) => (
              <option key={String(user.user_id)} value={String(user.user_id)}>
                {asText(user.display_name) || asText(user.email)} · {asText(user.email)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Temporary password</span>
          <div className="relative">
            <input
              required
              minLength={8}
              type={showPassword ? "text" : "password"}
              placeholder="Minimum 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{ paddingRight: "36px" }}
            />
            <button
              type="button"
              className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[var(--muted-ink)] transition-colors hover:text-[var(--text-primary)]"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </label>
        <div className="add-form-actions">
          <button
            type="submit"
            className="secondary"
            disabled={!resetUserId || newPassword.length < 8 || !!busy}
          >
            {busy === "password" ? "Resetting…" : "Reset password"}
          </button>
        </div>
        <div className="col-span-full -mt-1 text-xs">
          {newPassword.length >= 8 ? (
            <span className="flex items-center gap-1.5 font-medium text-[var(--green)]">
              <Check size={13} strokeWidth={2.5} /> Password meets requirements (
              {newPassword.length} characters)
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-[var(--muted-ink)]">
              <ShieldAlert size={13} /> Minimum 8 characters (currently {newPassword.length}/8)
            </span>
          )}
        </div>
      </form>
      <div className="panel">
        <div className="panel-head">
          <h3>Current assignments</h3>
          <span className="mini-tag">One manager per league</span>
        </div>
        <DataTable
          rows={assignments.rows.map((row) => ({
            ...row,
            manager: userName(row.user_id),
            team: teamName(row.team_id),
          }))}
          loading={assignments.loading}
          columns={[
            { key: "manager", label: "Manager" },
            { key: "team", label: "Fantasy team" },
            { key: "created_at", label: "Assigned" },
          ]}
          actions={(row) => (
            <button
              className="text-button"
              disabled={busy === row.id}
              onClick={() => remove(row as ManagerAssignment)}
            >
              Remove
            </button>
          )}
        />
      </div>
    </>
  );
}
