---
name: openspec-runner
description: Validates and enforces OpenSpec API contract boundaries from the root openspec/ directory before generating code.
compatibility: coding-agent
---

## Objective
Use this skill when implementing or refactoring features governed by OpenSpec specifications.

## Execution Pattern
1. Locate specs inside the root `openspec/` directory (e.g., `openspec/changes/`, `openspec/specs/`, or `openspec/config.json`).
2. Read the active spec requirements, schemas, and public signatures.
3. Reject or flag any edits that break the declared public contract.
