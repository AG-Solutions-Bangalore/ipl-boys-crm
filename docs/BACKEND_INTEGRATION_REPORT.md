# IPL Boys CRM — Remaining Backend Changes

Items removed from the CRM as requested: live auction, league member onboarding, and CRM trade proposal creation. This report includes only the remaining new fields and modified payloads.

## 1. `game_profiles` fields

Existing APIs:

```text
POST  /data/game_profiles
PATCH /data/game_profiles?eq[id]={id}
```

The CRM now sends and reads these fields:

```text
join_code
trade_pair_limit
auction_limits
enabled_chips
release_cycles
```

`auction_limits` format:

```json
{
  "overseas": 0,
  "domestic": 0,
  "BAT": 0,
  "BOWL": 0,
  "AR": 0,
  "WK": 0
}
```

Backend requirements:

- Store and return all fields.
- Keep `join_code` unique.
- Validate all numeric limits as non-negative values.
- Validate `auction_limits` as a JSON object with the required keys.

## 2. `fpl_teams.budget` field

Existing API:

```text
PATCH /data/fpl_teams?eq[id]={id}
```

New field:

```json
{
  "budget": 1000
}
```

Backend must store and return `budget`, validate it as numeric and non-negative, and authorize the update for the correct admin role.

## 3. `players.is_overseas` field

Existing API:

```text
PATCH /data/players?eq[id]={id}
```

New field:

```json
{
  "is_overseas": true
}
```

Backend must:

- Add/expose `is_overseas` in the database and GET response.
- Accept it as a boolean in PATCH.
- Use it for player category and auction-limit calculations.

Current API check: `GET /data/players` does not yet return `is_overseas`.

## 4. Gameweek timestamp payload

Existing gameweek create/update payload now sends:

```text
deadline: ISO timestamp
lock_time: ISO timestamp
```

Backend must accept, store, and return these timestamps consistently.

Current API check: `GET /data/gameweeks?profile_id={id}` returns `500`; the profile-scoped gameweek filter must be fixed.

## Backend developer action

Please implement/verify only the fields and timestamp behavior listed above. Do not add live auction APIs, league member onboarding APIs, or the CRM trade proposal/`create_trade` API.
