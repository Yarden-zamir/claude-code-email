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
   - Instructions: the text in `mail-agent/prompt.md`.
   - Repository: `mail-agent`. Model: a mid-size one such as Sonnet.
   - Cloud environment: **Add cloud environment**, with **Network access** set to **None**. Gmail still works.
   - Trigger: only **API**.
   - Connectors: only **Gmail**. Add it if it is missing, and remove every other one.

   <img src="images/claude-task.png" width="560" alt="The form of a new scheduled task, with the repository, the environment, the API trigger and only the Gmail connector">

   <img src="images/claude-environment.png" width="400" alt="Add cloud environment, with Network access set to None">
4. Click **Create** and copy the token. It is shown only once. If it is lost, **Edit** on the page of the task makes a new one.

   <img src="images/claude-token.png" width="480" alt="The API token window with its copy button">
5. Copy the URL: on the page of the task, next to **API**, click **Copy fire URL**.

Then the **agent** lets each chat archive itself. This needs the connector `Claude_Code_Remote`. The web form does not offer it, and a chat on claude.ai cannot add it. Claude Code on the human's computer can, with the tool `RemoteTrigger`, when it is signed in to the same Claude account:
1. `get` the task. Its ID starts with `trig_` and is in the URL.
2. `update` it with `mcp_connections`: every connector it has now, plus this one. The list replaces the old one, so keep Gmail in it.

   ```json
   { "connector_uuid": "bf7c680d-5fdc-5ef4-b4a0-abadb619bf0a", "name": "Claude_Code_Remote", "url": "https://api.anthropic.com/v1/code/mcp/meta" }
   ```
3. Reload the page of the task. It must show Gmail and `Claude_Code_Remote`. Check this again after every later change in the web form.

If this does not work, go on without it. Everything else works, and the human archives the chats.

**Check:** start a new chat at https://claude.ai/code with `mail-agent` and the same environment. Ask: "Do you have a Gmail tool that sends email? Do not use it." The answer must be no. If it is yes, compare the tool name with `.claude/settings.json` and fix it before you go on.

## Human: the business Gmail

⏳ **Until step 2:** everything here from item 2 on. Step 2 sets up the same script in the new Gmail and stops this one. What stays is the script itself, with your `ONLY` line, and the values of `CLAUDE_URL` and `CLAUDE_TOKEN`.

1. Pause the old agent. ⏳ **Until step 3:** keep it, so that you can go back.
2. Create the label `Claude-Done`. Search for `in:inbox newer_than:5d`, select everything, click **Select all conversations that match this search** if Gmail shows it, and add the label. Now Claude starts only with new email.
3. Open https://script.google.com and check at the top right that it shows the **business** account. Make a new project and paste `gmail/Code.gs`. If the old agent handled only some addresses, set `ONLY` in the second line, such as `{to:hello@example.com to:info@example.com}`.
4. Next to **Services**, click **+** and add **Gmail API**.

   <img src="images/script-gmail-api.png" width="640" alt="Add a service, with Gmail API selected">
5. In **Project Settings > Script properties**, add `CLAUDE_URL` and `CLAUDE_TOKEN` from the task.

   <img src="images/script-properties.png" width="560" alt="Two script properties, CLAUDE_URL and CLAUDE_TOKEN">
6. Run `check` once and allow the access. Google warns that it has not verified the app. The app is this script: click **Advanced**, then **Go to** the name of the project.
7. Add the timer: under **Triggers**, add one for `check`, time-driven, every minute. Google still receives the email, so nothing can tell the script about it yet. Step 2 changes that.

   <img src="images/script-timer.png" width="480" alt="Add Trigger: check, Head, Time-driven, Minutes timer, Every minute">

## Test

Send three emails at once from another account. Within a few minutes:
- Each email has its own draft in the right conversation, and the label.
- The chats are gone from https://claude.ai/code. The history of the task shows them as "Cancelled". That is normal for an archived chat.

If no chat starts, look under **Executions** in the script. If a chat stays in the list, read its last lines. If it has no tool to archive itself, check that the page of the task still shows `Claude_Code_Remote`.

## Done

After 7 days without problems, the human switches off the API key and stops the server. Delete neither before step 3. Step 2 can start before the 7 days are over.

**Undo:** delete the timer, switch the API key and the server on again if they are off, and start the old agent.
