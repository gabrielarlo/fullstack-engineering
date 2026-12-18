import { Plugin } from "@coding-agent/plugin/tui"
import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { createSignal } from "solid-js"

const STATE_PATH = join(homedir(), ".config", "coding-agent", "jev-effort-state.json")

type Entry = { effort?: string; rawEffort?: string; ts?: number; sessionID?: string; model?: string }

function readSessions(): Record<string, Entry> {
  try {
    const state = JSON.parse(readFileSync(STATE_PATH, "utf8"))
    if (state && typeof state === "object" && state.sessions && typeof state.sessions === "object") {
      return state.sessions
    }
    // Migrate the old single-entry state file.
    if (state && typeof state === "object" && state.effort) {
      return { [state.sessionID || ""]: state }
    }
  } catch {}
  return {}
}

export default Plugin.define({
  id: "jev-effort-tui",
  setup(context) {
    const [sessions, setSessions] = createSignal<Record<string, Entry>>({})
    const lastToasted = new Map<string, string>()

    const currentSessionID = () => {
      const route = context.ui.router.current()
      return route && route.type === "session" ? route.sessionID : null
    }

    const poll = () => {
      const map = readSessions()
      setSessions(map)
      const sessionID = currentSessionID()
      if (!sessionID) return
      const current = map[sessionID]?.effort
      if (current && lastToasted.get(sessionID) !== current) {
        lastToasted.set(sessionID, current)
        context.ui.toast.show({
          title: "jev-effort",
          message: `Using ${current} effort`,
          variant: "info",
        })
      }
    }

    poll()
    const timer = setInterval(poll, 1000)

    context.ui.slot({
      append: "prompt.footer.status",
      render: () => {
        const sessionID = currentSessionID()
        const effort = sessionID ? sessions()[sessionID]?.effort : null
        return effort ? <text fg={context.theme.text.muted}>effort: {effort}</text> : null
      },
    })

    return () => clearInterval(timer)
  },
})
