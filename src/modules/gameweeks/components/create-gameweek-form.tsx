import { useState, type FormEvent } from "react";
import { useCreateGameweek } from "@/modules/gameweeks/hooks/use-gameweeks";
import type { GameweekFormValues } from "@/modules/gameweeks/types/gameweek.types";
import { useAppFeedback } from "@/shared/context/feedback-context";

export function CreateGameweekForm({
  profileId,
  nextNumber,
  onClose,
}: {
  profileId: string;
  nextNumber: number;
  onClose: () => void;
}) {
  const createGameweek = useCreateGameweek();
  const { notify, showError } = useAppFeedback();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<GameweekFormValues>({
    name: `Gameweek ${nextNumber}`,
    deadline: "",
    game_count: "1",
  });

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (!profileId) throw new Error("Select a league before creating a gameweek.");
      const id = `gw${nextNumber}`;
      const deadlineDate = new Date(form.deadline);
      const gameCount = Number(form.game_count);
      if (Number.isNaN(deadlineDate.getTime())) {
        throw new Error("Choose a valid gameweek deadline.");
      }
      if (!Number.isInteger(gameCount) || gameCount < 1) {
        throw new Error("Match count must be a whole number greater than zero.");
      }
      const deadline = deadlineDate.toISOString();
      await createGameweek.mutateAsync({
        id,
        profile_id: profileId,
        name: form.name,
        number: nextNumber,
        deadline,
        lock_time: deadline,
        game_count: gameCount,
        is_active: false,
        is_locked: false,
        is_complete: false,
      });
      setForm({
        name: `Gameweek ${nextNumber + 1}`,
        deadline: "",
        game_count: "1",
      });
      onClose();
      notify("Gameweek created.");
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="panel add-form" onSubmit={add}>
      <div className="form-head">
        <h3>Create gameweek</h3>
        <p className="muted">Define the week label, submission deadline, and fixture count.</p>
      </div>
      <label>
        Week name
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </label>
      <label>
        Deadline
        <input
          required
          type="datetime-local"
          value={form.deadline}
          onChange={(e) => setForm({ ...form, deadline: e.target.value })}
        />
      </label>
      <label>
        Match count
        <input
          required
          min="1"
          type="number"
          value={form.game_count}
          onChange={(e) => setForm({ ...form, game_count: e.target.value })}
        />
      </label>
      <div className="add-form-actions">
        <button type="submit" className="primary" disabled={saving}>
          {saving ? "Creating…" : "Create week"}
        </button>
        <button type="button" className="secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
