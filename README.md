# claude-code-email

Claude Code answers your business email, on your Claude subscription. It needs no server and no API key.

```
Email arrives at your address
  → Cloudflare delivers it to Gmail and rings a small script there
  → the script starts a fresh Claude Code chat for this email
  → Claude writes a draft and adds the label Claude-Done
  → the chat archives itself, and stays in your list only if it needs you
  → you check the draft and press Send
```

Each email gets its own chat, so customers never mix. Claude starts within seconds. If the label is missing after 15 minutes, the script starts Claude again, and once more an hour later. If that does not help, it emails you.

## Use it

Give your agent the address of this repository and say:

> Read `.claude/skills/move-email-agent/SKILL.md` in this repository and start with step 1.

The skill moves an existing email agent here in three steps: Claude Code answers, move to a free Gmail, close the old accounts. While Google still receives your email, in step 1, the script looks once a minute instead.

## What is here

| Path | What it does |
|---|---|
| [`.claude/skills/move-email-agent`](.claude/skills/move-email-agent/SKILL.md) | The steps for your agent, with every click for you |
| [`gmail/Code.gs`](gmail/Code.gs) | The script in Gmail. It finds email without the label and starts Claude |
| [`mail-agent`](mail-agent) | The files for your own **private** repository: what Claude knows, what it must not do, and the prompt |
| [`cloudflare`](cloudflare) | Receives the email, delivers it to Gmail and rings the script |

The label `Claude-Done` holds the state, so a missed ring or a failed chat loses no email.

## What is tested

- **The script:** `npm test` runs it against a pretend Gmail. It has not run in a real Gmail account yet.
- **On a real Claude account, December 2026:** a chat that archives itself, a chat that finds Gmail through the connector, and the block on sending email.
- **Not tested:** a real draft from start to end, the ring from Cloudflare to the script, and Gmail sending through Cloudflare. The skill tests each one before you depend on them.

## Good to know

- Claude never sends. Anyone can email you, and an email can try to trick Claude, so you read every draft first.
- If Claude or the script is down, your email still arrives in Gmail.
- Newsletters, automatic email and spam do not start Claude.
- Anthropic marks [starting a task from outside](https://platform.claude.com/docs/en/api/claude-code/routines-fire) as experimental. If it changes, only `startClaude` in the script changes.
