# MACM Tech Portal

Internal web app for Marine A/C & Moore technicians: job paperwork, the Training Rig, the 12-month Apprentice Program, truck and shop inventory, boat photos, troubleshooting guides, fault codes and the shop rules. Not for customers.

## Run it on a new machine

Needs Node 20 or newer and pnpm. Install pnpm once with `npm install -g pnpm` if it is missing.

```bash
git clone https://github.com/marine-ac-moore/Mac-training-ring.git
cd Mac-training-ring
pnpm install
pnpm build
pnpm start
```

Open http://localhost:3000. Use a production build (`pnpm build` then `pnpm start`), never `next dev`, when techs will reach it over Tailscale.

The footer shows the build marker (`build LIVE-nn`) so you can tell which version is running.

## What works anywhere, what needs the shop Mac

Everything in the portal runs from the repo alone: all pages, the Training Rig and its simulators, the Apprentice Program, troubleshooting, fault codes, inventory.

Three features depend on the shop Mac and degrade cleanly elsewhere:

| Feature | Needs | Elsewhere |
|---|---|---|
| Tech Assistant and Ask AI | the `claude` CLI signed in on the machine (`CLAUDE_BIN` env var overrides the binary path) | Replies with an error message |
| Paperwork filing to the calendar | Boogie-Bot's Google token at `~/Boogie-Bot/data/gcal_token.json` | Filing fails with a clear error; the form still works |
| Boat photos and the manual knowledge base | the `MarineAC Team` NAS share mounted under `/Volumes` | NAS actions report "unmounted" and stop |

## Runtime data

Training-rig scores and apprentice worksheets save to `data/training-log.json` and `data/apprentice.json`. Both are git-ignored and created on first write, so each machine keeps its own. Copy those two files if you move the server.

## Layout

- `app/` routes. Customer-facing URLs (`/`, `/safety`, `/troubleshooting`, `/fault-codes`) are tech pages now; `/tech/*` is the portal.
- `components/tech/training/` the Training Rig shell and keypads; `lib/training/` the simulation engines, unit catalog, faults and quizzes.
- `lib/apprentice/` the Apprentice Program: `program.ts` outlines all 12 months, `month-NN.ts` holds a written month.
- `data/` troubleshooting guides, fault codes, inventory. English is the source; the other language files are stale copies and not wired up.
- `public/training/` unit photos and manual pages used by the rig.

## On the shop Mac

The live copy runs as the launchd service `com.marineac.guide-app` from `~/marineac-guide`. After pulling:

```bash
pnpm install && pnpm build && launchctl kickstart -k gui/$UID/com.marineac.guide-app
```
