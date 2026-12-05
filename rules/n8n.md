# n8n workflow conventions & placement

- Every **new** n8n workflow must end up inside the **Experiments** folder, never at the project root.
  - Folder ID: `0ZOgfjcgb56sJmh0` (project `VQFbb4SzX0ZZU5pS`). Re-resolve with `search_folders` if the ID stops resolving.
  - This is a global reminder of the rule already kept in `skills/n8n/SKILL.md`; follow the skill for full n8n conventions.
- On creation, pass `projectId` **and** `folderId` to `create_workflow_from_code`. Do not assume `folderId` took effect: this instance has been observed landing new workflows at Personal root (`parentFolderId: null`).
- **Mandatory after every `create_workflow_from_code`:** call `get_workflow_details({ workflowId })` and assert `parentFolderId === "0ZOgfjcgb56sJmh0"`. If it is `null` or a different folder, immediately call `move_workflows_to_folder({ workflowIds: [id], folderId: "0ZOgfjcgb56sJmh0" })` and re-verify. Never report a new workflow as done while it sits at root.
- Exception: the user explicitly names a different folder or project for that workflow. Follow their instruction and note the deviation.
- This rule governs **creation only**. Do not move or archive existing workflows to enforce it: relocating an existing workflow requires a separate explicit request.
- **One goal, one workflow.** Never create multiple different workflows to achieve the same goal. Before creating a new workflow, search existing workflows (`search_workflows`) and the `Components` folder for one that already does it: reuse, extend (via `update_workflow`), or compose from existing Components instead of duplicating. If two workflows overlap in purpose, consolidate into one rather than branching a second. Creating a near-duplicate "just in case" is not allowed. If it is unclear whether an existing workflow already covers the goal, ask the user before creating a new one.

## ntfy usage
- Whenever the user says to "use ntfy" / "send to ntfy", use the reusable **Ntfy** sub-workflow `zOqYidVocOlHKtao` (Components folder) via an Execute Sub-workflow node, passing inputs `{ channel, message, title, tags }`. Do NOT use the "Nod Schedules to Ntfy" workflow (`0wCMGu7y6roa3yLr`) or a raw HTTP POST to the ntfy webhook for plain ntfy sends; reserve `0wCMGu7y6roa3yLr` for the specific "Nod schedule summary" case in user preferences.

## Agent model & output conventions
- Default model for any n8n Agent (first-class or Chat Trigger + AI Agent workflow) is `lfm3-omni:latest`: the Ollama default here. Fallback: `orcarouter/LFM3-1.7B-abliterated:latest`. Override only when the user names a model.
- Constrain expected agent output to Markdown or JSON: state which in the prompt, no free-form prose; prefer JSON when feeding another node or subworkflow.
- Terminal output via the reusable `Ntfy` Component/subworkflow: set a clear `title` and use `tags` as icons (emoji shortcodes). Keep the body in Markdown/JSON. Do not edit the Component.
- Global reminder of the fuller conventions in `skills/n8n/SKILL.md`; follow the skill for detail.
