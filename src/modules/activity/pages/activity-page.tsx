import { asText } from "@/lib/format";
import { useActivity } from "@/modules/activity/hooks/use-activity";
import { useAdminContext } from "@/modules/shell/context/admin-context";
import { DataTable } from "@/shared/components/data-table";
import { PanelTitle } from "@/shared/components/panel-title";

export function ActivityPage() {
  const { profileId } = useAdminContext();
  const activity = useActivity(profileId);
  const rows = activity.rows.map((entry) => ({
    ...entry,
    actor:
      asText(
        entry.actor_display_name ||
          entry.actor_name ||
          entry.display_name ||
          entry.actor_email ||
          entry.email,
      ) ||
      asText(entry.user_id) ||
      "—",
  }));

  return (
    <>
      <PanelTitle
        eyebrow="Audit trail"
        title="League activity"
        description="Recent changes recorded by the league API."
      />
      <div className="panel">
        <DataTable
          rows={rows}
          loading={activity.loading}
          columns={[
            { key: "created_at", label: "Time" },
            { key: "activity_type", label: "Type" },
            { key: "description", label: "Activity" },
            { key: "actor", label: "Actor" },
          ]}
        />
      </div>
    </>
  );
}
