# AI Prompts & Session Histories

This folder contains the genuine, unedited AI session exports available from the development workflow, with only sensitive credentials, personal emails, and local machine paths redacted.

## Included Exports

1. **`prompts/antigravity-session-2026-12-13.jsonl`**
   - **Source / Tool**: Google Antigravity (`gemini-4-hydrogen-high`)
   - **Date**: 2026-12-13 (`GMT+5:30`)
   - **Contents**: Raw JSONL session transcript (`611` entries up to Phase 7 export), preserving all user prompts, tool calls, TDD RED/GREEN/REFACTOR runs, and Crosswalk interactions. Redacted items: Git credential password, personal email addresses, local IP/hostname, and local user home directory paths.
2. **`prompts/crosswalk-bridge-log-2026-12-13.md`**
   - **Source / Tool**: Crosswalk MCP (`to/chatgptantigravitytanmaybhanja1`)
   - **Date**: 2026-12-13 (`GMT+5:30`)
   - **Contents**: Verbatim inter-agent coordination posts exchanged between **ChatGPT** and **Antigravity** across Phases 1–7.

## Unavailable History (Action Required Before Final Submission)

- **Direct ChatGPT Web/App Conversation Export**: Antigravity does not have access to the user's private ChatGPT web/app session history. The Crosswalk bridge log captures the structured phase instructions ChatGPT sent to Antigravity, **not** the user's direct conversation with ChatGPT (where the assessment prompt was initially pasted and architectural decisions were discussed).
- **Action needed**: Export your full ChatGPT conversation history directly from ChatGPT (JSON/Markdown) and add it to `prompts/` before final submission.
