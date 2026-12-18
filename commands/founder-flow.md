---
description: Run the 11-skills founder pack end to end; each idea gets its own folder, scoped to a named city or municipality
---

Run the full founder pack on this idea: $ARGUMENTS

1. Idea and locality. Treat the entire argument string as the business idea. If it names a city, municipality, town or barangay (for example "locally in davao city", "in Cebu City"), record `Scope: local - <place>`. Otherwise record `Scope: online / not specified`.

2. Pick a unique idea folder directly in the project root. Never use a single shared `founder/` folder for different ideas.
   - Slug: lowercase kebab-case from locality plus subject (e.g. `davao-matcha-cafe`, `handmade-jewelry`), at most five words, non-alphanumerics become hyphens. This folder is the organization unit for one idea.
   - Collision: if `<slug>/` already exists in the project root, do NOT reopen or overwrite it. Try `<slug>-v2`, `<slug>-v3`, and so on until a free name is found. Use that and tell the user which folder was created.
   - Let `IDEA_DIR` be the absolute path to `<slug>` in the project root.

3. Write `IDEA_DIR/founder/idea.md` with: working name, target customer, what it sells and at what price, where and how it operates (include the `Scope:` line), budget or constraints, and `Idea directory: <IDEA_DIR>`. If name, customer, product or price are missing, ask at most three questions in one message, then write the file. Never invent numbers, market size or competitors.

4. Path rule for every stage below. The skills name paths such as `founder/idea.md`, `founder/board/<lens>.md`, `founder/numbers.json` and `founder/panel/`. Resolve every one of them to the absolute `IDEA_DIR/founder/...` before reading or writing. Never create or use a bare `founder/` at the project root during this flow. Restate this rule when you build each subagent prompt and each shell command.

5. Load each skill with the `skill` tool and finish it before loading the next. When a skill calls a Python tool, use absolute paths for every `founder/...` argument:
   - panel.py: put `--dir "<IDEA_DIR>/founder/panel"` BEFORE the subcommand, e.g. `python3 "$HOME/.config/coding-agent/skills/founder-consumer/panel.py" --dir "<IDEA_DIR>/founder/panel" init ...`. Buyer briefs then carry absolute answer paths, so buyer subagents only need "read the brief and follow it".
   - board subagents: rewrite their prompts to use absolute `IDEA_DIR/founder/board/brief.md` and `IDEA_DIR/founder/board/<lens>.md` paths, never relative ones.
   - cfo, pricing and plan tools: rewrite `founder/numbers.json`, `founder/panel/answers` and `founder/` to `IDEA_DIR/founder/...`.
   With local scope, research competitors, prices, suppliers, permits, channels and buyers within the named locality using local public sources with links. Do not skip a stage; if one cannot run, write why under `IDEA_DIR/founder/` and continue.

   Order: founder-board -> founder-competitors -> founder-consumer -> founder-pricing -> founder-offer -> founder-cfo -> founder-marketing -> founder-brand -> founder-ops -> founder-launch -> founder-plan

6. Subagents run in the background. Do not read memos or tally the panel until all completion notifications for a wave have arrived and the expected files exist under `IDEA_DIR/founder/`.

7. Finish by confirming no bare `founder/` was created at the project root. Then give the verdict from `IDEA_DIR/founder/business-plan.md` in one line, the biggest risk, the one thing to do this week, and the idea folder path. The panel is simulated and the numbers are projections; confirm the big calls with real buyers and real quotes.
