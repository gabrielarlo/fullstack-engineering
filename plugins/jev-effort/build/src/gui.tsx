import { Plugin, Ipc, Slot } from "@coding-agent/plugin/gui"
import { Schema } from "effect"
import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { createSignal } from "solid-js"

// Ipc id must start with the plugin id ("jev-effort").
// Keep the original method name: a running desktop main process can keep the
// old Ipc provider alive across GUI reloads, so renaming it breaks the call.
export const Effort = Ipc.define({
  id: "jev-effort.effort",
  methods: {
    getEffort: {
      output: Schema.Unknown,
    },
  },
})

type Entry = { sessionID: string; effort: string; ts: number }
const STATE_PATH = join(homedir(), ".config", "coding-agent", "jev-effort-state.json")

export default Plugin.define({
  setup(ctx) {
    const [efforts, setEfforts] = createSignal<Record<string, Entry>>({})
    const lastTs = new Map<string, number>()
    const client = ctx.main(Effort)
    const poll = () => {
      // Window code: node:fs is an inert placeholder here, so read via main.
      // Accept both the all-sessions array and the old single-entry shape.
      void client
        .getEffort()
        .then((value) => {
          const entries: Entry[] = Array.isArray(value)
            ? value
            : value && typeof value === "object" && typeof (value as Entry).effort === "string"
              ? [value as Entry]
              : []
          const map: Record<string, Entry> = {}
          for (const entry of entries) {
            if (entry && entry.sessionID && typeof entry.effort === "string" && typeof entry.ts === "number") {
              map[entry.sessionID] = entry
            }
          }
          setEfforts(map)
          const current = ctx.sessions.current()
          const entry = current && map[current.id]
          if (entry && lastTs.get(current.id) !== entry.ts) {
            lastTs.set(current.id, entry.ts)
            ctx.toast.show({
              title: "jev-effort",
              description: `Using ${entry.effort} effort`,
            })
          }
        })
        .catch(() => {})
    }
    poll()
    const timer = setInterval(poll, 1000)

    ctx.add(Slot, {
      at: "session.header",
      render: (input) => {
        // Bind via a function: an inline conditional compiles to insert(el, accessor, el) and throws in Solid.
        const text = () => {
          const entry = efforts()[input.session.id]
          if (!entry) return ""
          return input.compact ? entry.effort : `effort: ${entry.effort}`
        }
        return (
          <span style={{ "font-size": "11px", opacity: "0.7", "white-space": "nowrap" }}>
            {text()}
          </span>
        )
      },
    })

    return () => clearInterval(timer)
  },
  main(ctx) {
    // Main-process code: node:fs is real here.
    ctx.provide(Effort, {
      getEffort: () => {
        try {
          const parsed = JSON.parse(readFileSync(STATE_PATH, "utf8"))
          const out: Entry[] = []
          const sessions = parsed && parsed.sessions
          if (sessions && typeof sessions === "object") {
            for (const [sessionID, value] of Object.entries(sessions)) {
              const entry = value as { effort?: unknown; ts?: unknown }
              if (entry && typeof entry.effort === "string" && typeof entry.ts === "number") {
                out.push({ sessionID, effort: entry.effort, ts: entry.ts })
              }
            }
          }
          return out
        } catch {
          return []
        }
      },
    })
  },
})
