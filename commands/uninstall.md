---
description: Remove Sakinah completely — status line, saved data and the plugin · إزالة
allowed-tools: Bash(node:*), Bash(claude plugin uninstall:*)
---
!`node "${CLAUDE_PLUGIN_ROOT}/src/cli.js" uninstall`

Show the result above to the user exactly as printed, in a code block.

Then run `claude plugin uninstall sakinah@sakinah` with Bash to remove the plugin itself. If it fails, tell the user to run `/plugin uninstall sakinah@sakinah` instead. Finish with one line: Sakinah is removed; restart Claude Code to finish. Add nothing else.
