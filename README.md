# claude-code-email

Claude Code answers your business email, on your Claude subscription. It needs no server and no API key.

```
Email arrives at your address
  → Cloudflare delivers it to Gmail and rings a small script there
  → the script starts a fresh Claude chat for this email
  → Claude writes a draft and adds the label Claude-Done
  → the chat archives itself, and stays in your list only if it needs you
  → you check the draft and press Send
```

Each email gets its own chat, so customers never mix.

## Use it

Install [Claude Code](https://code.claude.com/docs/en/setup) on your computer and sign in with your Claude subscription. Then tell it:

> Clone https://github.com/Yarden-zamir/claude-code-email and follow the skill in `.claude/skills/move-email-agent/SKILL.md`. Start with step 1. Stop after each step and wait for my yes.

It moves an existing email agent here in three steps:
1. **Claude answers.** A new free Gmail gets a copy of every email, and Claude writes the drafts there. The API key and the server can go.
2. **Receive through Cloudflare.** Claude starts within seconds, and email no longer needs Google Workspace.
3. **Close the old accounts.**

## What starts Claude

Plain code does, so waiting costs nothing from your Claude plan.

- **After step 1,** the script looks for new email once a minute. Google still receives your email then, and nothing tells the script about it.
- **After step 2,** Cloudflare receives your email and rings the script each time, so Claude starts within seconds. The script still looks every minute, because Cloudflare does not know whether Claude finished the draft.

If an email has no label `Claude-Done` after 15 minutes, the script starts Claude again, and a third time an hour later. After 6 more hours it emails you.

## What is here

| Path | What it does |
|---|---|
| [`.claude/skills/move-email-agent`](.claude/skills/move-email-agent/SKILL.md) | The steps for your agent, with pictures of what you click yourself |
| [`gmail/Code.gs`](gmail/Code.gs) | The script in Gmail. It finds email without the label and starts Claude |
| [`mail-agent`](mail-agent) | The files for your own **private** repository: what Claude knows, what it must not do, and the prompt |
| [`cloudflare`](cloudflare) | Receives the email, delivers it to Gmail and rings the script |

## What is tested

In real accounts, on 31 December 2026, from start to end: a customer's email reached Gmail through Cloudflare and rang the script, and Claude saved a draft in the right conversation, 22 seconds after the email was sent. The draft came from the business address. It used only the facts it was given and marked what it did not know. Then Claude added the label and archived its chat.

Also tested:
- An answer sent as the business address through `smtp.gmail.com` arrived in a Microsoft 365 mailbox, not in spam.
- `setup` started the timer in a real Gmail, and the script ran every minute.
- The rules in `mail-agent/settings.json` stop Claude from sending email.

`npm test` runs the script against a pretend Gmail.

**Not tested yet:** a draft with the facts from the private repository (in the test they were in the prompt), email that an old Gmail forwards, the Cloudflare commands of step 2, and the paid way of sending. The skill tests each one before you depend on it.

## Good to know

- Claude never sends. Anyone can email you, and an email can try to trick Claude, so you read every draft first.
- If Claude or the script is down, your email still arrives in Gmail.
- Newsletters, automatic email and spam do not start Claude.
- Anthropic marks [starting a task from outside](https://platform.claude.com/docs/en/api/claude-code/routines-fire) as experimental. If it changes, only `startClaude` in the script changes.
