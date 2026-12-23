import { useQueryClient } from "@tanstack/react-query";
import { Gavel, Play, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { asText } from "@/lib/format";
import { auctionApi } from "@/modules/auction/api/auction.api";
import type { AuctionState } from "@/modules/auction/types/auction.types";
import type { Row } from "@/shared/types/common.types";

const ROLE_LABELS = {
  BAT: "Batters",
  BOWL: "Bowlers",
  AR: "All-rounders",
  WK: "Wicketkeepers",
} as const;

type RoleKey = keyof typeof ROLE_LABELS;

export function LiveAuctionControls({ profileId }: { profileId: string }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuctionState | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [role, setRole] = useState("");
  const [franchise, setFranchise] = useState("");
  const [team, setTeam] = useState("");
  const [retry, setRetry] = useState(false);
  const [customBidOpen, setCustomBidOpen] = useState(false);
  const [customBidValue, setCustomBidValue] = useState("");

  const running = useRef(false);
  const actionRunning = useRef(false);
  const actionVersion = useRef(0);
  const clock = useRef(0);
  const prevLotId = useRef<unknown>(null);

  const lot = state?.lot ?? null;

  const load = useCallback(
    async (action?: Row) => {
      if (!profileId || (action ? actionRunning.current : running.current || actionRunning.current))
        return;
      if (action) {
        actionVersion.current += 1;
        actionRunning.current = true;
        setBusy(true);
        setError("");
      } else {
        running.current = true;
      }
      const requestedVersion = actionVersion.current;
      try {
        const snapshot = await auctionApi.auctionState(profileId, action);
        if (requestedVersion === actionVersion.current) {
          clock.current = Date.now() - snapshot.server_time * 1000;
          const nextLotId = snapshot.lot?.id ?? null;
          if (prevLotId.current && prevLotId.current !== nextLotId) {
            void queryClient.invalidateQueries({ queryKey: ["player_assignments"] });
            void queryClient.invalidateQueries({ queryKey: ["fpl_teams"] });
          }
          prevLotId.current = nextLotId;
          setState(snapshot);
          setRemaining(Math.max(0, Number(snapshot.lot?.deadline ?? 0) - snapshot.server_time));
          setError("");
        }
      } catch (failure) {
        if (requestedVersion === actionVersion.current) {
          setError((failure as Error).message);
        }
      } finally {
        if (action) {
          actionRunning.current = false;
          setBusy(false);
        } else {
          running.current = false;
        }
      }
    },
    [profileId, queryClient],
  );

  useEffect(() => {
    setState(null);
    setError("");
    prevLotId.current = null;
    void load();
    const poll = window.setInterval(() => void load(), 1500);
    return () => window.clearInterval(poll);
  }, [load]);

  useEffect(() => {
    if (!Number(lot?.deadline)) return;
    const timer = window.setInterval(() => {
      setRemaining(
        Math.max(0, Math.ceil((Number(lot?.deadline) * 1000 - Date.now() + clock.current) / 1000)),
      );
    }, 250);
    return () => window.clearInterval(timer);
  }, [lot?.deadline]);

  if (!profileId) return null;

  const biddingTeams = state?.teams.filter((item) => item.can_bid === true) ?? [];
  const biddingTeam = biddingTeams.some((item) => String(item.id) === team)
    ? team
    : biddingTeams[0]?.id
      ? String(biddingTeams[0].id)
      : "";
  const bid = lot?.bid == null ? null : Number(lot.bid);
  const bidBase = bid === null ? Number(lot?.opening_price ?? 0) : bid;
  const minNextBid = bidBase + (bid === null ? 0 : 10);
  const bidOptions = Array.from({ length: 6 }, (_, index) => bidBase + index * 10).filter(
    (_, index) => bid === null || index > 0,
  );
  const countdown = Number(lot?.deadline ?? 0) > 0;

  const submitCustomBid = () => {
    const amount = Number(customBidValue);
    if (!Number.isInteger(amount) || amount < minNextBid) {
      setError(`Custom bid must be a whole number of at least ${minNextBid}U.`);
      return;
    }
    setCustomBidOpen(false);
    setCustomBidValue("");
    void load({ action: "bid", lot_id: lot?.id, team_id: biddingTeam, amount });
  };

  return (
    <section className="panel settings-form mb-6">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Live room</p>
          <h3>Live auction room</h3>
        </div>
        <Gavel size={18} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
      </div>

      {error && (
        <p className="error-banner mb-4" role="alert">
          {error}
        </p>
      )}

      {lot ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-[var(--surface2)] p-4">
            <p className="text-base font-semibold text-[var(--text-primary)]">
              {asText(lot.player_name)}
              <span className="ml-2 font-normal text-[var(--text-secondary)]">
                · {bid === null ? "No bids" : `${asText(lot.team_name)} leads at ${bid}L`}
              </span>
            </p>
            <p
              className="mt-1 flex items-center gap-1.5 text-sm text-[var(--muted-ink)]"
              role="status"
            >
              <Timer size={15} />
              {countdown
                ? `${remaining}s remaining`
                : "Waiting for the lead to start the countdown"}
            </p>
          </div>

          {state?.can_spin && !countdown && (
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() =>
                void load({ action: "start_countdown", lot_id: lot.id, expected_bid: bid })
              }
            >
              <Play size={14} strokeWidth={1.75} />
              Start 10-second countdown
            </button>
          )}

          {biddingTeam && (
            <div className="space-y-3">
              <div className="field-grid">
                <label>
                  Bid as
                  <select value={biddingTeam} onChange={(e) => setTeam(e.target.value)}>
                    {biddingTeams.map((item) => (
                      <option key={String(item.id)} value={String(item.id)}>
                        {asText(item.name)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {bidOptions.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    className="secondary"
                    disabled={
                      busy || String(lot.team_id) === biddingTeam || (countdown && remaining === 0)
                    }
                    onClick={() =>
                      void load({ action: "bid", lot_id: lot.id, team_id: biddingTeam, amount })
                    }
                  >
                    Bid {amount}U
                  </button>
                ))}
                <button
                  type="button"
                  className="secondary"
                  disabled={
                    busy || String(lot.team_id) === biddingTeam || (countdown && remaining === 0)
                  }
                  onClick={() => {
                    setCustomBidValue(String(minNextBid));
                    setCustomBidOpen((open) => !open);
                  }}
                >
                  Custom bid
                </button>
              </div>
              {customBidOpen && (
                <div className="flex flex-wrap items-end gap-2 pt-1">
                  <label className="max-w-xs">
                    Custom bid amount (min {minNextBid}U)
                    <input
                      type="number"
                      min={minNextBid}
                      step="1"
                      value={customBidValue}
                      onChange={(e) => setCustomBidValue(e.target.value)}
                    />
                  </label>
                  <button type="button" className="primary" disabled={busy} onClick={submitCustomBid}>
                    Place bid
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setCustomBidOpen(false)}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : state?.can_spin ? (
        <div className="field-grid items-end">
          <label>
            Player role
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="">Any role</option>
              <option value="TEAM">IPL franchise asset</option>
              {(Object.keys(ROLE_LABELS) as RoleKey[]).map((key) => (
                <option key={key} value={key}>
                  {ROLE_LABELS[key]}
                </option>
              ))}
            </select>
          </label>
          <label>
            IPL franchise
            <select value={franchise} onChange={(e) => setFranchise(e.target.value)}>
              <option value="">Any franchise</option>
              {state.franchises.map((item) => (
                <option key={String(item.id)} value={String(item.id)}>
                  {asText(item.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="toggle-row">
            <span>Retry unsold assets</span>
            <input
              type="checkbox"
              checked={retry}
              onChange={(e) => setRetry(e.target.checked)}
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              className="primary w-full"
              disabled={busy}
              onClick={() =>
                void load({
                  action: "spin",
                  ...(role && { role }),
                  ...(franchise && { franchise }),
                  retry,
                })
              }
            >
              {busy ? "Spinning…" : "Spin for next asset"}
            </button>
          </div>
        </div>
      ) : (
        <p className="muted text-sm">{state ? "No open lot." : "Loading auction…"}</p>
      )}

      {state?.last_result && (
        <p className="muted mt-4 border-t border-border pt-3 text-xs">
          Last result · {asText(state.last_result.player_name)} ·{" "}
          {asText(state.last_result.status)}
        </p>
      )}
    </section>
  );
}
