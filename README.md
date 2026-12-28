# claude-code-email

Claude Code answers your business email, on your Claude subscription. It needs no server and no API key.

```
Email arrives in Gmail
  → a small script in Gmail starts a fresh Claude Code chat for it
  → Claude writes a draft and adds the label Claude-Done
  → the chat archives itself, and stays in your list only if it needs you
  → you check the draft and press Send
```

Each email gets its own chat, so customers never mix. The script looks once a minute. If the label is missing after 15 minutes, it starts Claude again, and once more an hour later. If that does not help, it emails you.

## Use it

Give your agent the address of this repository and say:

> Read `.claude/skills/move-email-agent/SKILL.md` in this repository and start with step 1.

The skill moves an existing email agent here in three steps: Claude Code answers, move to a free Gmail, close the old accounts. For a new setup, do only step 1.

## What is here

| Path | What it does |
|---|---|
| [`.claude/skills/move-email-agent`](.claude/skills/move-email-agent/SKILL.md) | The steps for your agent, with every click for you |
| [`gmail/Code.gs`](gmail/Code.gs) | The script in Gmail. It finds email without the label and starts Claude |
| [`mail-agent`](mail-agent) | The files for your own **private** repository: what Claude knows, what it must not do, and the prompt |
| [`cloudflare`](cloudflare) | Optional. Claude starts within seconds, not within a minute |

The parts share only the label `Claude-Done`. You can replace one without touching the others.

## What is tested

- **The script:** `npm test` runs it against a pretend Gmail. It has not run in a real Gmail account yet.
- **On a real Claude account, December 2026:** a chat that archives itself, a chat that finds Gmail through the connector, and the block on sending email.
- **Not tested:** a real draft from start to end, and Gmail sending through Cloudflare. The skill tests both before you depend on them.

## Good to know

- Claude never sends. Anyone can email you, and an email can try to trick Claude, so you read every draft first.
- If Claude or the script is down, your email still arrives in Gmail.
- Newsletters, automatic email and spam do not start Claude.
- Anthropic marks [starting a task from outside](https://platform.claude.com/docs/en/api/claude-code/routines-fire) as experimental. If it changes, only `startClaude` in the script changes.
