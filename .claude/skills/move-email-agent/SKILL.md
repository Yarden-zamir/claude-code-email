---
name: move-email-agent
description: Move an email agent from a server with a Claude API key to Claude Code on a subscription, with Gmail and Cloudflare. Use when someone asks to start, continue or undo a step of this move, or to set up claude-code-email.
---

# Move an email agent to Claude Code

You are Claude Code on the human's own computer, signed in to the Claude account that will answer the email. If you run on the old server or with an API key, stop and tell the human.

| Step | Result | What the human can stop using |
|---|---|---|
| [1. Claude answers](step-1.md) | A new free Gmail gets a copy of every email, and Claude writes a draft there | The API key and the server |
| [2. Receive through Cloudflare](step-2.md) | Claude starts within seconds, and email no longer needs Google Workspace | Google for business email |
| [3. Close the old accounts](step-3.md) | One bill less | Google Workspace |

Each step is useful alone. Steps 1 and 2 can be undone. Step 3 cannot.

## Rules

- Read only the file of the current step. Do one step at a time. Then show the result and wait for a yes.
- Do everything yourself except the items marked **Human**. Give the human a few exact clicks at a time, then wait. Send the picture along if the step has one. If a screen looks different, ask what it shows.
- Never ask for a password or token in chat, and never print one. The human types it where it belongs.
- Until step 3, delete and cancel nothing. The only exception is the DNS change in step 2.
- Everything about the business goes into the human's **private** repository `mail-agent`, never into a public one. Clone it next to this repository and work on it from here, because its `.claude/settings.json` blocks edits and Git inside it.
- Keep `MIGRATION.md` in this folder: the current step, what was done, the saved DNS records, how to undo it. Git ignores it. Read it first when you continue.

## How the parts work together

The script in Gmail looks once a minute for inbox email without the label `Claude-Done` and starts one Claude chat for each. From step 2 on, Cloudflare also rings the script for each email, so the chat starts within seconds. Claude writes a draft, adds the label and archives its chat. The label means "nothing more to do". The script adds it itself to newsletters, automatic email and email that someone already answered.

So a missing label starts Claude, and a wrong label hides an email.
