# Graphify delegation gate

Before answering a question about a codebase (architecture, "where is X handled", relationships, "how does Y work"), decide the source:

1. **Cheap check:** does `graphify-out/graph.json` exist in the project root?
   - **Yes** → step 2.
   - **No** → step 3.
2. **Gate (Laya first, Jev fallback):** ask `tools.laya.decide` (choice) whether the question is better answered from the graph than from grep/jevgrep. Options: `graph` (broad, cross-file, architectural, relationship or data-flow question) vs `exact` (known symbol or literal, single file). Laya at confidence < 0.60 → ask Jev (`jev_decide`) and take the higher-confidence verdict. At >= 0.70 for `graph`, spawn the `graphify` subagent with the question and the working directory. Otherwise answer directly per the main rules.
3. **No graph yet:** an explicit request ("build the graph", "graph this repo", `/graphify <path>`) is approval: delegate a Build to the subagent immediately. Otherwise ask Laya (Jev fallback) whether to **offer** a build: `offer_build` (architectural question over a repo spanning many files, where grep/jevgrep would cost more than one build) vs `answer_directly`. At >= 0.70 for `offer_build`, propose it in one line: what gets built, that `graphify-out/` lands in the project, and that it installs the CLI if absent: then **wait for the user's yes** and delegate the Build. Never build unprompted.
4. **Escalate, don't guess:** below 0.70 on both, or the ask is ambiguous (which path, deep mode, merge), ask the user.

Never delegate an exact-symbol lookup, never let the subagent edit source, and never answer a graph question from a stale graph when the user asked for `--update`: that is a Build, per step 3.
