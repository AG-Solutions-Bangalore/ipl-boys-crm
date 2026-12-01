import { Check, ClipboardCopy, KeyRound, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { asText } from "@/lib/format";
import { useUpdateLeague } from "@/modules/leagues/hooks/use-leagues";
import type { LeagueProfile } from "@/modules/leagues/types/league.types";
import { useAppFeedback } from "@/shared/context/feedback-context";

const createJoinCode = () => crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();

export function LeagueIdCard({
  profile,
  canGenerate,
}: {
  profile: LeagueProfile;
  canGenerate: boolean;
}) {
  const updateLeague = useUpdateLeague();
  const { notify, showError } = useAppFeedback();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const joinCode = asText(profile.join_code).trim();

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      notify("League ID copied.");
    } catch {
      showError("Could not copy the League ID. Copy it manually.");
    }
  };

  const generate = async () => {
    if (!profile.id) return;
    setBusy(true);
    try {
      await updateLeague.mutateAsync({
        id: String(profile.id),
        row: { join_code: createJoinCode() },
      });
      notify("League ID generated. Share it with the league lead.");
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async () => {
    if (!profile.id) return;
    setBusy(true);
    try {
      await updateLeague.mutateAsync({
        id: String(profile.id),
        row: { join_code: createJoinCode() },
      });
      notify("League ID regenerated. The previous code stops working.");
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-border/70 bg-card">
      <CardHeader>
        <div className="flex items-center gap-2 text-primary">
          <KeyRound className="size-5" />
          <CardTitle className="text-base">League ID</CardTitle>
        </div>
        <CardDescription>
          The League ID lets managers join this league from the mobile app. Treat it like an invite
          code and share it privately.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/50 px-4 py-3">
          <div>
            <p className="text-xs text-muted-foreground">Current code</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tracking-[0.14em] text-foreground">
              {joinCode || "Not generated"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {joinCode && (
              <Button type="button" variant="outline" onClick={() => void copy(joinCode)}>
                {copied ? (
                  <Check className="size-4" strokeWidth={2} />
                ) : (
                  <ClipboardCopy className="size-4" strokeWidth={1.75} />
                )}
                {copied ? "Copied" : "Copy League ID"}
              </Button>
            )}
            {canGenerate && !joinCode && (
              <Button type="button" disabled={busy} onClick={() => void generate()}>
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <KeyRound className="size-4" strokeWidth={1.75} />
                )}
                {busy ? "Generating…" : "Generate League ID"}
              </Button>
            )}
            {canGenerate && joinCode && (
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => void regenerate()}
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" strokeWidth={1.75} />
                )}
                Regenerate
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Regenerating invalidates the old code immediately. Existing members keep their access.
        </p>
      </CardContent>
    </Card>
  );
}
