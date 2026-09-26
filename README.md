# Rook

Rook is a desktop chess analysis app built with Tauri 2, React, TypeScript, and Rust.
It combines local Stockfish analysis with optional Lc0 and optional AI coaching to
help review positions and completed games.

## Capabilities

- Play through a game on the board, import a FEN or PGN, and navigate its moves.
- See continuous local Stockfish evaluation, candidate lines, best-move arrows, and
  an orientation-aware evaluation bar.
- Ask the Coach tab for a concise explanation of the current position and engine line.
- Generate a post-game report with engine-detected critical moments, board navigation,
  saved reports, and optional natural-language explanations and summary.
- Choose report perspective, analysis depth, opportunities, and moves played well.
- Optionally add Lc0 analysis for a neural-network perspective on critical positions.

## Requirements

- Node.js, with a version supported by Vite: `^20.19.0 || >=22.12.0`.
- Rust stable and the platform-specific [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).
- [Stockfish](https://stockfishchess.org/download/) installed separately.

Rook finds Stockfish through `STOCKFISH_PATH`, common install locations, or `PATH`.
Set `STOCKFISH_PATH` to the executable if it is not discoverable normally.

```bash
export STOCKFISH_PATH=/path/to/stockfish
```

On Linux, the included Nix development shell is scoped to `x86_64-linux`. It supplies
the native GTK/WebKit dependencies used for development; enter it before running Cargo
or Tauri commands:

```bash
nix develop
```

## First run and setup

Install dependencies, make Stockfish available, then start the desktop app:

```bash
npm ci
npm run tauri dev
```

The first-run setup offers Stockfish-only analysis or an optional hybrid Lc0 setup.
Stockfish-only mode needs no Lc0 download. If Lc0 setup is unavailable or cancelled,
Rook remains usable with Stockfish.

## Quick usage

1. Start a new game, move pieces on the board, or import a FEN or PGN.
2. Read the live Stockfish evaluation and candidate lines in the Explorer.
3. Open **Coach** and use **Strategize** after configuring an AI provider if desired.
4. With a game containing moves, choose **Generate Report**, select report options,
   and analyze the game.
5. Open a critical moment in the report to inspect its board position, line, and any
   available explanation. Generated reports are available from saved reports.

## Report analysis

Report generation evaluates game positions with Stockfish, identifies critical moments,
and can include the optional Lc0 pass. It then requests AI explanations for report
moments and a thematic summary when a configured key is available. Progress is shown
while the report runs. Report options control the player perspective, engine depth, and
whether to include opportunities, moves played well, and Lc0 analysis.

## Optional AI configuration

AI coaching and report prose use the selected remote model provider. In **Settings**,
select a model from Anthropic (Claude), Gemini, or OpenAI, then add a key for that
provider. A selected provider is used only with its own key; Rook does not silently
fall back to another provider.

Keys can be supplied in Settings or through these environment variables:

```bash
export ANTHROPIC_API_KEY=...
export GEMINI_API_KEY=...
export OPENAI_API_KEY=...
```

A key saved in Settings takes precedence over that provider's environment variable.
The selected model is saved as part of the local key configuration. Selecting a model
whose provider has no key produces a provider-key error rather than using another key.

No API key is required for the board or Stockfish analysis. A report can still complete
its local engine analysis and be saved without a key; its requested AI explanations and
thematic summary are recorded as unavailable. The Coach instead explains how to add a
key when no keys are configured.

## Optional Lc0 configuration

Lc0 is optional. It contributes an additional neural-network pass only when enabled
for report analysis, and Stockfish remains the core local engine.

- Set `LC0_PATH` to use a specific Lc0 executable.
- On Windows, Rook can download and manage an Lc0 binary during setup.
- On Linux and macOS, install the Lc0 binary yourself and expose it through `LC0_PATH`,
  `PATH`, or a standard installation location.
- Rook downloads Lc0 weights on all platforms when setup needs them.
- If the binary or weights cannot be prepared, Lc0 is gracefully unavailable; use
  Stockfish-only mode or retry after installing/configuring Lc0.

```bash
export LC0_PATH=/path/to/lc0
```

## Privacy and storage

Stockfish and Lc0 run as local engine processes. AI prompts are sent to the selected
remote Anthropic, Gemini, or OpenAI provider only when AI features are used. Lc0 setup
can make download requests for the Windows managed binary and for weights on every
platform; it does not require Lc0 for Stockfish analysis.

Settings keys are stored locally in plaintext in `api_keys.json`; on Unix, Rook attempts
to set that file to owner read/write permissions (`0600`). Treat local device access
accordingly. Configuration, keys, reports, and any managed Lc0 files live in the app's
data directory. On Linux this is:

```text
~/.local/share/com.jbgreene.chess-coach/
```

Typical contents include `config.json`, `api_keys.json`, `reports/`, and `lc0/`.
Reports are stored locally as JSON under `reports/`.

## Development reference

| Purpose | Command |
| --- | --- |
| Install locked JavaScript dependencies | `npm ci` |
| Run the desktop app | `npm run tauri dev` |
| Build a desktop bundle | `npm run tauri build` |
| Build and type-check the frontend | `npm run build` |
| Frontend type check | `npx tsc --noEmit` |
| Rust lint gate | `cd src-tauri && cargo clippy` |

Run the commands from the repository root unless the command changes directory. On
Linux, run them inside `nix develop` when native Tauri dependencies are needed.

## Architecture at a glance

- **Frontend:** React 19, TypeScript, Vite, chess.js, and react-chessboard.
- **Desktop/backend:** Tauri 2 with Rust and Tokio.
- **Engines:** local UCI Stockfish for live and report analysis; optional local Lc0.
- **AI:** selected Anthropic, Gemini, or OpenAI model for coach and report prose.
- **Persistence:** local Tauri application-data files for settings and reports.
