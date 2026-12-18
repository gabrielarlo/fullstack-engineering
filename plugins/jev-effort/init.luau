--!strict
-- Rune (Luau) half of jev-effort. The server part (index.js) persists the
-- Jev-selected effort onto the session via switchModel, so the variant is
-- already on the session; this only draws it in the session header, before
-- the usage numbers (e.g. 295k), mirroring gui-experimental's session.header
-- slot on old Desktop and tui.tsx's prompt.footer.status on TUI.
local plugin = require("@coding-agent/plugin")
local ui = require("@coding-agent/ui")

return plugin.defineWindow(function(ctx)
	local Sessions = ctx:GetService("Sessions")
	local changed = ctx:CreateSignal()

	Sessions.Changed:Connect(function(_session)
		changed:Fire()
	end)
	Sessions.RoutedChanged:Connect(function(_session)
		changed:Fire()
	end)

	ctx:AddSlot({
		id = "effort",
		at = "session.header",
		render = function(view, props)
		local sessionId = props.sessionId
		if sessionId == nil then
			return nil
		end
		local session = Sessions:Get(sessionId)
		local variant = if session ~= nil then session.variant else nil
		if variant == nil or variant == "" or variant == "default" then
			return nil
		end
		local label = if props.compact then variant else `effort: {variant}`
		return view:Memo("jev-effort-header", `{sessionId}:{label}:{changed:Version()}`, function()
			return ui.text(label, { size = 11, color = "text-weak" })
		end)
		end,
	})
end)
