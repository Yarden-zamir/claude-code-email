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

Each email gets its own chat, so customers never mix.

## What starts Claude

It depends on who receives your email, because only the receiver knows at once that an email arrived.

| | Who receives the email | What starts Claude | How fast |
|---|---|---|---|
| Step 1 | Google | The script looks for new email once a minute | About a minute |
| From step 2 on | Cloudflare | Cloudflare rings the script for each email | Seconds |

**Why not Cloudflare from the start?** You would have to move your email before you gain anything. Step 1 leaves your email where it is, and already replaces the server and the API key.

**Why is there still a timer after step 2?** Cloudflare knows that an email arrived, but not whether Claude finished the draft. So the script looks every 5 minutes for email without the label `Claude-Done`. This catches a lost ring and a chat that failed:

1. No label after 15 minutes: the script starts Claude again.
2. Still no label an hour later: it starts Claude a third time.
3. Still no label after 6 more hours: it emails you.

The timer is plain code. It starts Claude only when an email needs it, so looking costs nothing from your Claude plan.

## Use it

Give your agent the address of this repository and say:

> Read `.claude/skills/move-email-agent/SKILL.md` in this repository and start with step 1.

The skill moves an existing email agent here in three steps: Claude Code answers, move to a free Gmail, close the old accounts. Some work in steps 1 and 2 is temporary. The steps mark it with ⏳ and say when it ends.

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
- **Not tested:** a real draft from start to end, the ring from Cloudflare to the script, and sending from the new Gmail as the business address. The skill tests each one before you depend on them.

## Good to know

- Claude never sends. Anyone can email you, and an email can try to trick Claude, so you read every draft first.
- If Claude or the script is down, your email still arrives in Gmail.
- Newsletters, automatic email and spam do not start Claude.
- Anthropic marks [starting a task from outside](https://platform.claude.com/docs/en/api/claude-code/routines-fire) as experimental. If it changes, only `startClaude` in the script changes.
