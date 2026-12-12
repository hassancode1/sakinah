---
description: Show the next prayer, encouragement and your tasbih in your status line
allowed-tools: Bash(node:*), Read, Edit
---
!`node "${CLAUDE_PLUGIN_ROOT}/src/cli.js" statusline-config`

Add the `statusLine` setting above to the user's `~/.claude/settings.json`, keeping every other setting. If a statusLine already exists, show it and ask before replacing it.
