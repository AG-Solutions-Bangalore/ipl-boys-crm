import { Eye, EyeOff, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { isTrue } from "@/lib/format";
import type { LeagueProfile } from "@/modules/leagues/types/league.types";
import { useCreateLeagueMember } from "@/modules/managers/hooks/use-managers";
import { useAppFeedback } from "@/shared/context/feedback-context";

export function AddLeagueMemberForm({
  profileId,
  profile,
}: {
  profileId: string;
  profile?: LeagueProfile;
}) {
  const createMember = useCreateLeagueMember();
  const { notify, showError } = useAppFeedback();
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isArchived = isTrue(profile?.archived);
  const needsActivation = profile?.archived == null;

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profileId) return;
    if (isArchived) {
      showError("This league is archived. Unarchive it before adding members.");
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const display_name = String(data.get("display_name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const mobile = String(data.get("mobile") ?? "").trim();
    const team_name = String(data.get("team_name") ?? "").trim();
    const password = String(data.get("password") ?? "");

    setSaving(true);
    try {
      await createMember.mutateAsync({
        profileId,
        member: { display_name, email, mobile, team_name, password },
        activate: needsActivation,
      });
      form.reset();
      notify(
        "Member and fantasy team added. The member can sign in with the email and temporary password.",
      );
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="panel add-form" onSubmit={add}>
      <div className="form-head">
        <h3>Add league member</h3>
        <p className="muted">
          Create a new manager account and their fantasy team in the selected league in one step.
        </p>
      </div>
      {isArchived && (
        <p className="error-banner" role="alert">
          This league is archived. Unarchive it before adding members.
        </p>
      )}
      {!isArchived && needsActivation && (
        <p className="hint" role="status">
          This legacy league has no active flag yet. It will be activated automatically when you add
          the first member.
        </p>
      )}
      <label>
        Full name
        <input name="display_name" required maxLength={255} placeholder="e.g. Rohan Mehta" />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          required
          maxLength={255}
          placeholder="member@example.com"
          autoComplete="off"
        />
      </label>
      <label>
        Mobile
        <input
          name="mobile"
          type="tel"
          required
          pattern="[+]?[0-9]{7,15}"
          placeholder="+919876543210"
        />
      </label>
      <label>
        Team name
        <input name="team_name" required maxLength={255} placeholder="e.g. Mumbai Strikers" />
      </label>
      <label>
        <span>Temporary password</span>
        <div className="relative">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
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
        <button type="submit" className="primary" disabled={saving || !profileId || isArchived}>
          <UserPlus size={14} strokeWidth={1.75} />
          {saving ? "Adding…" : "Add member and team"}
        </button>
      </div>
    </form>
  );
}
