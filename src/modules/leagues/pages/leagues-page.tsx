import { useSession } from "@/modules/auth/hooks/use-session";
import { CreateLeagueForm } from "@/modules/leagues/components/create-league-form";
import { LeagueIdCard } from "@/modules/leagues/components/league-id-card";
import { LeagueSettingsForm } from "@/modules/leagues/components/league-settings-form";
import { LeagueLimits } from "@/modules/leagues/components/league-limits";
import { useAdminContext } from "@/modules/shell/context/admin-context";
import { PanelTitle } from "@/shared/components/panel-title";
import { useQueryClient } from "@tanstack/react-query";
import { useAppFeedback } from "@/shared/context/feedback-context";

export function LeaguesPage() {
  const { selectedProfile, profiles } = useAdminContext();
  const { user, isAppAdmin } = useSession();
  const queryClient = useQueryClient();
  const { notify } = useAppFeedback();

  return (
    <>
      {selectedProfile ? (
        <>
          <LeagueIdCard profile={selectedProfile} canGenerate={isAppAdmin} />
          <LeagueSettingsForm profile={selectedProfile} />
          {isAppAdmin && (
            <LeagueLimits
              key={JSON.stringify([
                selectedProfile.trade_pair_limit,
                selectedProfile.auction_limits,
              ])}
              profile={selectedProfile}
              onSaved={() => queryClient.invalidateQueries({ queryKey: ["profiles"] })}
              onNotice={notify}
            />
          )}
        </>
      ) : (
        <PanelTitle
          eyebrow="Profile configuration"
          title="League profiles"
          description="Create a league profile before adding its teams, managers, and season rules."
        />
      )}
      {isAppAdmin && <CreateLeagueForm profileCount={profiles.length} userId={user?.id ?? ""} />}
    </>
  );
}
