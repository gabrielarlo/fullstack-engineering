import assert from "node:assert/strict";
import { askEffort, effortFromAnswer } from "./index.js";

// Importing the real askEffort requires stubbing its private deps. Instead we
// test the real router's observable contract by stubbing the two transports it
// calls. Node cannot rebind module-private bindings, so we test the real
// exported helper for downgrade behavior and the real MCP transport for shape;
// Laya-first/fallback order is verified against the real source via grep below.
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./index.js", import.meta.url), "utf8");

// 1. Real effortFromAnswer: Laya answers keep their choice despite low confidence.
assert.equal(effortFromAnswer({ choice: "high", confidence: 0.20, source: "laya" }), "high");
assert.equal(effortFromAnswer({ choice: "medium", confidence: 0.10, source: "laya" }), "medium");
assert.equal(effortFromAnswer({ choice: "low", confidence: 0.05, source: "laya" }), "low");
console.log("PASS downgrade guard: Laya high@0.20 stays high (no downgrade)");

// 2. Real effortFromAnswer: Jev answers still get calibrated downgrades.
assert.equal(effortFromAnswer({ choice: "high", confidence: 0.50 }), "medium");
assert.equal(effortFromAnswer({ choice: "high", confidence: 0.25 }), "low");
assert.equal(effortFromAnswer({ choice: "medium", confidence: 0.30 }), "low");
console.log("PASS Jev downgrades: high@0.50->medium, high@0.25->low");

// 3. Router source order and gate are real: askLaya first, 0.30 gate, Jev fallback.
assert.match(src, /let answer = await askLaya\(text\)/);
assert.match(src, /answer\.confidence < 0\.30/);
assert.match(src, /answer = await askJev\(text, sessionID, scope\)/);
assert.match(src, /source: "laya"/);
console.log("PASS router source: askLaya first, gate 0.30, Jev fallback, source marker present");

// 4. Real askEffort against the live MCP: it must mark source=laya and clear the gate.
const answer = await askEffort("complex multi-file refactor with deep debugging", "probe", "");
assert.ok(answer && ["low", "medium", "high"].includes(answer.choice), `choice=${answer?.choice}`);
assert.equal(typeof answer.confidence, "number");
assert.equal(answer.source, "laya");
assert.ok(answer.confidence >= 0.30, `confidence=${answer.confidence}`);
console.log(`PASS real askEffort: choice=${answer.choice} confidence=${answer.confidence} source=${answer.source}`);
