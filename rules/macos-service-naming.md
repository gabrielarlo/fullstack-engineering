# macOS Background Service Naming

Applies whenever creating or modifying a background service on macOS: LaunchAgents/LaunchDaemons (plist `Label`, plist filename), login items, cron jobs, `sfltool`-visible background items, or any auto-started helper.

**Rule:**

- The service must carry a **descriptive name that identifies what it does**: in the plist `Label` (e.g. `com.user.port-watchdog`), the plist filename, the executable/script name, and any log or notification identity.
- **Never name it just `bash`, `sh`, `zsh`, or any bare interpreter.** Do not launch the interpreter as the plist `Program` with the script as an argument; make the script itself the executable (extensionless, shebang, `chmod +x`) so macOS Background Task Management (`sfltool dumpbtm`) and Login Items show the real name.
- Prefer `<purpose>-watchdog`, `<purpose>-sync`, `<purpose>-refresh` style names: `port-watchdog`, not `bash` or `script.sh`.
- Verify with `sfltool dumpbtm | grep -A5 <name>`: the registered `Name:` must read as the service's function. If it shows the interpreter, fix before reporting done.

**Why:** macOS shows background items to the user (Login Items & Extensions, notifications). A row reading `bash` tells the user nothing and erodes trust; a row reading `port-watchdog` is self-explanatory.

This is a global guideline; changing it requires syncing the governance canvas per `rules/guidelines-canvas-sync.md`.
