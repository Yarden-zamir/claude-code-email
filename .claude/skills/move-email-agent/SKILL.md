---
name: move-email-agent
description: Move an email agent from a server with a Claude API key to Claude Code on a subscription, with Gmail and Cloudflare. Use when someone asks to start, continue or undo a step of this move, or to set up claude-code-email.
---

# Move an email agent to Claude Code

| Step | Result | What the human can stop using |
|---|---|---|
| [1. Claude Code answers](step-1.md) | Every email gets a draft from its own chat | The API key and the server |
| [2. Move to a free Gmail](step-2.md) | The business address works without Google Workspace | Google for business email |
| [3. Close the old accounts](step-3.md) | One bill less | Google Workspace |

Each step is useful alone. Steps 1 and 2 can be undone. Step 3 cannot.

## Temporary work

⏳ marks work that a later step replaces or removes, and says which one. Everything without the mark stays. Tell the human before they do marked work, and do not polish it.

## Rules

- Read only the file of the current step. Do one step at a time. Then show the result and wait for a yes.
- Items marked **Human** happen in an account that belongs to the human. Give a few exact clicks at a time, then wait. If a screen looks different, ask what it shows.
- Never ask for a password or token in chat, and never print one. The human types it where it belongs.
- Until step 3, delete and cancel nothing. The only exceptions are timers and the DNS change that the steps name.
- Everything about the business goes into the human's **private** repository `mail-agent`, never into a public one.
- Keep `MIGRATION.md` in `mail-agent`: the current step, what was done, the saved DNS records, how to undo it. Read it first when you continue. Work on `mail-agent` from another folder, because its `.claude/settings.json` blocks edits and Git in Claude Code.

## How the parts work together

The Gmail script looks for inbox email without the label `Claude-Done` and starts one Claude Code task run per email. In step 1 it looks once a minute, because Google still receives the email. After step 2, Cloudflare receives it and rings the script for each email. Claude writes a draft, adds the label and archives its chat. The label means "nothing more to do". The script adds it itself to newsletters, automatic email and email that someone already answered.

So a missing label starts Claude, and a wrong label hides an email. Before a timer starts on an account, label the email that is already there.
