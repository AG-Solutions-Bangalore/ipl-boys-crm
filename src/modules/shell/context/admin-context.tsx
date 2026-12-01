import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/modules/auth/hooks/use-session";
import { useLeagueProfiles } from "@/modules/leagues/hooks/use-leagues";
import type { LeagueProfile } from "@/modules/leagues/types/league.types";

type AdminContextValue = {
  profiles: LeagueProfile[];
  profileId: string;
  setProfileId: (id: string) => void;
  selectedProfile?: LeagueProfile;
};

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { isAdmin } = useSession();
  const profilesQuery = useLeagueProfiles(isAdmin);
  const profiles = useMemo(() => profilesQuery.data ?? [], [profilesQuery.data]);
  const [profileId, setProfileIdState] = useState("");

  const setProfileId = (nextProfileId: string) => {
    if (!nextProfileId || nextProfileId === profileId) return;

    // Clear every cached table result before the new league is rendered. This prevents a
    // previously visited league from being shown while the new league's requests are pending.
    void queryClient.cancelQueries({
      predicate: ({ queryKey }) => queryKey[0] === "rows",
    });
    queryClient.setQueriesData<unknown[]>(
      {
        predicate: ({ queryKey }) => queryKey[0] === "rows",
      },
      [],
    );
    setProfileIdState(nextProfileId);
  };

  useEffect(() => {
    if (!profileId && profiles[0]?.id) setProfileIdState(String(profiles[0].id));
  }, [profileId, profiles]);

  useEffect(() => {
    if (!profileId) return;
    // Profile-independent queries (for example gameweeks used by the overview) are also
    // revalidated after a league switch. Profile-scoped queries have the new profile in their
    // query key and fetch automatically.
    void queryClient.invalidateQueries({
      predicate: ({ queryKey }) => queryKey[0] === "rows",
      refetchType: "active",
    });
  }, [profileId, queryClient]);

  const value = useMemo<AdminContextValue>(
    () => ({
      profiles,
      profileId,
      setProfileId,
      selectedProfile: profiles.find((profile) => String(profile.id) === profileId),
    }),
    [profiles, profileId],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdminContext() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdminContext must be used inside AdminProvider");
  return context;
}
