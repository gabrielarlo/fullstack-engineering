---
description: Update an existing founder-flow idea by slug; a decision model routes the change to an in-place refresh or a fresh independent version
---

Update an existing idea with this input: $ARGUMENTS

1. Parse the arguments. The first whitespace-delimited token is the idea slug (for example `davao-matcha-cafe` or `davao-matcha-cafe-v2`). Everything after it is the update text. If a `---` separator is present, take the slug from before it and the update text from after it, trimming the separator and whitespace. Both forms are accepted:

   ```
   /founder-flow-update <idea-slug> --- user input for update
   /founder-flow-update <idea-slug>
   user input for update
   ```

   If there is no update text, ask the user what should change before doing anything.

2. Find the idea. Look for `<slug>/founder/idea.md` directly in the project root. If it does not exist, do NOT create a new idea or a versioned folder: list the sibling folders that contain `founder/idea.md` and ask which one to update.

3. Load context. Set `IDEA_DIR` to the absolute path of `<slug>` in the project root. Read `IDEA_DIR/founder/idea.md` and every existing artifact under `IDEA_DIR/founder/` (board, competitors, panel results, pricing, offer, cfo numbers and cfo.md, marketing, brand, ops, launch, business-plan.md, summary and one-pager). Treat these as the current state of the idea.

4. Decide the route BEFORE changing anything. From a short state made of the existing `idea.md` summary plus the update text, ask a decision model to choose `small` or `full`:
   - `small`: the customer, product category, price band and primary market stay the same; the change is a name, copy, positioning, minor offer or bonus, hours, or another small tweak. Result: refresh the existing idea in place.
   - `full`: the change alters the target customer or segment, the core product or business model, the city/country/market, the price band, or a major cost, fulfilment or revenue structure. Result: start a fresh independent version.

   Call `tools.laya.decide` inside `execute` with a `choice` question keyed `route` and the two criteria above. Laya is primary: accept its answer when its confidence is at least 0.60. If Laya is unavailable or its confidence is under 0.60, call `tools.jev.jev_classify` with the same choices and criteria and take the higher-confidence verdict. If both are under 0.60, ask the user to choose. Do not write or modify any file until the route is decided.

5. If the route is `small`:
   - Merge the update into `IDEA_DIR/founder/idea.md`, keeping `Idea directory:` and `Scope:` accurate (update Scope if the locality changed). Keep established facts unless the update contradicts them; say what changed and why. Never invent numbers, market size or competitors.
   - Make the panel deterministic. Read `IDEA_DIR/founder/panel/panel.json`; if it exists, take its `seed` and `n`. Before re-running the panel, remove every file under `IDEA_DIR/founder/panel/answers/` and `IDEA_DIR/founder/panel/briefs/` (keep the directories). `panel.py init` only creates those directories, and `write_briefs` skips any buyer that already has a valid answer, so without this clear step the same seeded card IDs would be skipped and the old answers would be tallied against the old pitch. Then run the panel as `python3 "$HOME/.config/coding-agent/skills/founder-consumer/panel.py" --dir "<IDEA_DIR>/founder/panel" init --customer ... --pitch ... --n <n> --seed <seed>`, followed by the normal `prompts` / `check` / `tally` commands with the same `--dir` (always before the subcommand). If `panel.json` is missing or unreadable, let `panel.py` pick a fresh seed.
   - Re-run all 11 skills IN PLACE under `IDEA_DIR/founder/`, overwriting the existing artifacts. Resolve every `founder/...` path the skills name to the absolute `IDEA_DIR/founder/...`; rewrite board subagent prompts to absolute paths; rewrite cfo, pricing and plan tool arguments to absolute paths. Subagents run in the background: wait for all completion notifications of a wave and verify the output files exist before reading memos or tallying.
   - Order: founder-board -> founder-competitors -> founder-consumer -> founder-pricing -> founder-offer -> founder-cfo -> founder-marketing -> founder-brand -> founder-ops -> founder-launch -> founder-plan

6. If the route is `full`:
   - Do NOT modify or overwrite the existing slug. Find the next free version name `<slug>-v2`, `<slug>-v3`, and so on in the project root.
   - Create that folder and write a fresh `founder/idea.md` in it from the existing idea description merged with the user's update. Set `Idea directory:` to the NEW `<slug>-vN` absolute path and recompute `Scope:` from the update rather than copying the old values. Carry over NO other old artifacts, no old panel state and no old numbers.
   - Run all 11 skills there from scratch with the same absolute-path rules as above, a fresh panel seed, and fresh public-source research. The new result must not depend on the old idea's files.
   - Order: founder-board -> founder-competitors -> founder-consumer -> founder-pricing -> founder-offer -> founder-cfo -> founder-marketing -> founder-brand -> founder-ops -> founder-launch -> founder-plan

7. Finish by naming the route that was chosen (`small` or `full`), what changed, the new verdict from the active `founder/business-plan.md`, the biggest risk, the one thing to do this week, and the idea folder path. For `small`, say that buyer cards were regenerated from the recorded seed (identical cards when the customer profile is unchanged), not that old answer files were reused. For `full`, confirm the old folder was left untouched. Also confirm that no bare `founder/` was created at the project root. The panel is simulated and the numbers are projections; confirm the big calls with real buyers and real quotes.
