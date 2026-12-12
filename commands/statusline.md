---
description: Show the next prayer, encouragement and your tasbih in your status line
allowed-tools: Bash(node:*), Read, Edit
---
!`node "${CLAUDE_PLUGIN_ROOT}/src/cli.js" setup`

Show the setup result above to the user exactly as printed, in a code block, leaving out any line that starts with `STATUSLINE_CONFLICT`. Add nothing else.

If there is a `STATUSLINE_CONFLICT` line, the user already has a different status line (the JSON after it). Below the code block, show that status line and ask whether to replace it with Sakinah's: `{"type": "command", "command": "node \"~/.sakinah/statusline.js\"", "refreshInterval": 1}`, with `~` written out as the user's home folder. Only if they say yes, put it in `~/.claude/settings.json`, keeping every other setting.
