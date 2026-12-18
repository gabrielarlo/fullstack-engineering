import assert from "node:assert/strict";
import { askLayaReview, reviewAction, needsModelTriage } from "./index.js";

// 1. Deterministic pre-check: writes/tasks skip the model, shell/reads triage.
assert.equal(needsModelTriage(["read a", "shell git status"]), true);
assert.equal(needsModelTriage(["read a", "shell git commit"]), true); // shell may mutate -> triage
assert.equal(needsModelTriage(["edit x", "shell y"]), false);
assert.equal(needsModelTriage(["task subagent"]), false);
assert.equal(needsModelTriage([]), true);
console.log("PASS needsModelTriage: writes/tasks spawn, reads/shell triage");

// 2. reviewAction mapping: only clear "note" avoids the spawn.
assert.equal(reviewAction({ choice: "note", confidence: 0.9 }), "note");
assert.equal(reviewAction({ choice: "note", confidence: 0.29 }), "spawn");
assert.equal(reviewAction({ choice: "spawn", confidence: 0.9 }), "spawn");
assert.equal(reviewAction(null), "spawn");
assert.equal(reviewAction({ choice: "note" }), "spawn");
console.log("PASS reviewAction: note only on clear note answer, else spawn");

// 3. Real Laya transport on a shell-only session.
const ans = await askLayaReview("read rules/laya-first.md; shell git status");
assert.ok(ans && ["spawn", "note"].includes(ans.choice), `choice=${ans?.choice}`);
assert.equal(typeof ans.confidence, "number");
console.log(`PASS real Laya: choice=${ans.choice} confidence=${ans.confidence} -> ${reviewAction(ans)}`);
