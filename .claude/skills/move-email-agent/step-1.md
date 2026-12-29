# Step 1. Claude Code answers

Paths start at the root of the repository `claude-code-email`.

## Prepare

1. Read the old agent. List what it does with an email, which addresses it handles, and everything it reads or changes besides email, such as a calendar or an order system. If Claude has [no connector](https://claude.ai/customize/connectors) for something it needs, stop and ask the human.
2. **Human:** make a free GitHub account if there is none.
3. Create a **private** repository `mail-agent` in the human's account:
   - `CLAUDE.md`: start from `mail-agent/CLAUDE.example.md` and fill it with what the old agent knows. No passwords or keys.
   - `.claude/settings.json`: copy `mail-agent/settings.json`. It blocks sending and deleting email.

## Human: Claude

1. Connect GitHub at https://claude.ai/code
2. ⏳ **Until step 2:** connect the business Gmail at https://claude.ai/customize/connectors. Step 2 connects the new Gmail instead.
3. Create a task at https://claude.ai/code/routines
   - Repository: `mail-agent`. Model: a mid-size one such as Sonnet.
   - Cloud environment: a new one with **Network access** set to **None**. Gmail still works.
   - Connectors: only **Gmail** and **Claude Code Remote**. The second one lets the chat archive itself.
   - Trigger: only **API**. Keep the URL and the token. The token is shown only once.
   - Prompt: the text in `mail-agent/prompt.md`.

**Check:** start a new chat at https://claude.ai/code with `mail-agent` and the same environment. Ask: "Do you have a Gmail tool that sends email? Do not use it." The answer must be no. If it is yes, compare the tool name with `.claude/settings.json` and fix it before you go on.

## Human: the business Gmail

⏳ **Until step 2:** everything here from item 2 on. Step 2 sets up the same script in the new Gmail and stops this one. What stays is the script itself, with your `ONLY` line, and the values of `CLAUDE_URL` and `CLAUDE_TOKEN`.

1. Pause the old agent. ⏳ **Until step 3:** keep it, so that you can go back.
2. Create the label `Claude-Done`. Search for `in:inbox newer_than:5d`, select everything, click **Select all conversations that match this search** if Gmail shows it, and add the label. Now Claude starts only with new email.
3. Open https://script.google.com and check at the top right that it shows the **business** account. Make a new project and paste `gmail/Code.gs`. If the old agent handled only some addresses, set `ONLY` in the second line, such as `{to:hello@example.com to:info@example.com}`.
4. Next to **Services**, click **+** and add **Gmail API**.
5. In **Project Settings > Script properties**, add `CLAUDE_URL` and `CLAUDE_TOKEN` from the task.
6. Run `check` once and allow the access. Google warns that it has not verified the app. The app is this script: click **Advanced**, then **Go to** the name of the project.
7. Add the timer: under **Triggers**, add one for `check`, time-driven, every minute. Google still receives the email, so nothing can tell the script about it yet. Step 2 changes that.

## Test

Send three emails at once from another account. Within a few minutes:
- Each email has its own draft in the right conversation, and the label.
- The chats are gone from https://claude.ai/code. The history of the task shows them as "Cancelled". That is normal for an archived chat.

If no chat starts, look under **Executions** in the script. If a chat stays in the list, read its last lines. If it has no tool to archive itself, check that **Claude Code Remote** is on for the task. If the account does not offer that connector, the human archives the chats. Everything else works without it.

## Done

After 7 days without problems, the human switches off the API key and stops the server. Delete neither before step 3. Step 2 can start before the 7 days are over.

**Undo:** delete the timer, switch the API key and the server on again if they are off, and start the old agent.
