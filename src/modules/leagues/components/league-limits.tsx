import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { leaguesApi } from "@/modules/leagues/api/leagues.api";
import type { LeagueProfile } from "@/modules/leagues/types/league.types";
import type { Row } from "@/shared/types/common.types";

const limitLabels: Record<string, string> = {
  overseas: "Overseas players",
  domestic: "Indian players",
  BAT: "Batters",
  BOWL: "Bowlers",
  AR: "All-rounders",
  WK: "Wicketkeepers",
};

const categories = Object.keys(limitLabels);

const nullableNumber = (value: FormDataEntryValue | null) => {
  if (value === "" || value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const parseLimits = (value: unknown): Partial<Record<string, number>> | null => {
  if (!value) return null;
  if (typeof value === "object") {
    return value as Partial<Record<string, number>>;
  }
  try {
    const parsed: unknown = JSON.parse(String(value));
    return parsed && typeof parsed === "object"
      ? (parsed as Partial<Record<string, number>>)
      : null;
  } catch {
    return null;
  }
};

export function LeagueLimits({
  profile,
  onSaved,
  onNotice,
}: {
  profile: LeagueProfile;
  onSaved: () => void;
  onNotice: (message: string) => void;
}) {
  const caps = parseLimits(profile.auction_limits);
  const [saving, setSaving] = useState(false);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await leaguesApi.update(String(profile.id), {
        trade_pair_limit: nullableNumber(data.get("trade_pair_limit")),
        auction_limits: Object.fromEntries(
          categories.map((key) => [key, nullableNumber(data.get(key))]),
        ),
      } as Row);
      onNotice("Trade and auction limits saved.");
      onSaved();
    } catch (error) {
      onNotice((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="mt-3 border-border/70 bg-card">
      <CardHeader>
        <div className="flex items-center gap-2 text-primary">
          <CardTitle className="text-base">Trade and purchase limits</CardTitle>
        </div>
        <CardDescription>
          Each pair of teams shares one trade limit across both directions. Leave a limit blank for
          unlimited, or enter zero to block it.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="trade_pair_limit" className="text-xs text-muted-foreground">
              Completed trades per team pair
            </Label>
            <Input
              id="trade_pair_limit"
              name="trade_pair_limit"
              type="number"
              min="0"
              max="10000"
              defaultValue={String(profile.trade_pair_limit ?? "")}
              className="bg-secondary/60 font-mono"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {categories.map((key) => (
              <div key={key} className="grid gap-2">
                <Label htmlFor={key} className="text-xs text-muted-foreground">
                  {limitLabels[key]} per squad
                </Label>
                <Input
                  id={key}
                  name={key}
                  type="number"
                  min="0"
                  max="18"
                  defaultValue={caps?.[key] ?? ""}
                  className="bg-secondary/60 font-mono"
                />
              </div>
            ))}
          </div>
          <CardFooter className="mt-4 flex justify-end border-t border-border/50 pt-4">
            <Button type="submit" disabled={saving} className="gap-2">
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              {saving ? "Saving…" : "Save limits"}
            </Button>
          </CardFooter>
        </form>
      </CardContent>
    </Card>
  );
}
