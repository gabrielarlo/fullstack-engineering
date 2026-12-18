# Auto-fix stale state

When a periodic check finds provably dead state with exactly one safe repair, apply it automatically and record what was repaired.

- Dead means: a lock with no live holder past its stale threshold, a "working" badge with no lock, an orphaned queue flag from a crashed run.
- Safe means: non destructive, reversible by the next normal tick, and never bypassing a human gate (12/12 needs-human caps, delete/archive confirmations, destructive or externally visible actions).
- If the state could still be live, or more than one repair is plausible, leave it and surface it instead.
