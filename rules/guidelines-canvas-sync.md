# Rule: keep the governance canvas in sync

Scope: global guidelines in `~/.config/coding-agent/AGENTS.md`, `rules/**/*.md`, `skills/**/SKILL.md`, and `commands/**/*.md`.

Whenever any of those change (create, edit, delete, rename), refresh `<storage>/Obsidian/Memory/global-guidelines-governance.canvas` **in the same turn**:

1. Laya-first: decide whether the change alters what the map depicts (entry flow, gates, rules, skills, sub-agents, commands, verification). If not, say so and stop.
2. Edit only the affected node/edge: keep ids unique, edge references valid, children inside their group.
3. Scrub em dashes automatically: no node or edge text on the canvas may contain U+2014. Replace each with a comma, colon, or hyphen as the sentence needs, in the same edit.
4. Write the `.canvas` directly with a JSON serializer (never `obsidian create content=`, which breaks JSON newlines).
5. Verify: JSON parses, ids unique, edges resolve, and Obsidian REST GET returns the **new content** (not just status 200).

This rule is itself a global guideline change: update the canvas when it changes.

Advisory only: the reminder is loaded in coding-agent sessions; edits made outside a session are not auto-detected. The obligation is also recorded in scoped memory `guidelines-canvas-sync`.
