# Step 1. Claude answers in a new free Gmail

The old Gmail keeps receiving everything and sends a copy to the new one. Claude works only in the new one, so the old account stays as it was.

## Prepare

1. Read the old agent. Ask the human how you can reach its server or files. List what it does with an email, which addresses it handles, and everything it reads or changes besides email, such as a calendar or an order system. If Claude has [no connector](https://claude.ai/customize/connectors) for something it needs, stop and ask the human.
2. Save all DNS records of the domain in `MIGRATION.md`.
3. Look at the record `_dmarc`. If it says `p=quarantine` or `p=reject`, use [the paid way](#the-paid-way) of sending, because Gmail does not sign these emails for the domain. The SPF record must contain `include:_spf.google.com`.
4. Create a **private** GitHub repository `mail-agent`. If the human has no GitHub account, they make a free one first.
   - `CLAUDE.md`: start from `mail-agent/CLAUDE.example.md` and fill it with what the old agent knows. No passwords or keys.
   - `.claude/settings.json`: copy `mail-agent/settings.json`. It blocks sending and deleting email.

## Human: the new Gmail

1. Open a new free Gmail account, only for the business. Turn on two-step verification and add a recovery phone, because nobody can reset this account. The Gmail app can switch between it and other accounts.
2. Make an [app password](https://support.google.com/accounts/answer/185833). It opens the whole mailbox, so use it only in the next item.
3. In the new Gmail, open **Settings > Accounts and Import > Send mail as** and add every business address that sends answers. Google sends a code to each address, so look in the old Gmail.

   | Field | Value |
   |---|---|
   | SMTP server | `smtp.gmail.com` |
   | Port | `587`, with TLS |
   | Username | the new Gmail address |
   | Password | the app password |
4. Make the main address the default, and choose **Reply from the same address the message was sent to**. At the end it looks like this:

   <img src="images/gmail-send-as.png" width="640" alt="Send mail as, with two business addresses that send through smtp.gmail.com, and the reply setting">
5. **Test:** send an email to a Gmail account and to an Outlook account. Both must show the business address, and neither may land in spam. If one does, use [the paid way](#the-paid-way).
6. In the old Gmail, [forward a copy](https://support.google.com/mail/answer/10957) of all email to the new one, and keep the copy in the old inbox. Google sends a code to the new Gmail.
7. **Test:** write to a business address from another account. The email must arrive in the new Gmail and still show who wrote it.

## Claude

1. **Human:** connect the new Gmail, and only this one, at https://claude.ai/customize/connectors. Connect GitHub at https://claude.ai/connect-github and allow `mail-agent`.
2. **Human:** open https://claude.ai/code/routines/new, click the cloud under the instructions, then **Add cloud environment**. Name it `email` and set **Network access** to **None**. Gmail still works. Leave the form after that. You do not need to save it.

   <img src="images/claude-environment.png" width="400" alt="Add cloud environment, with Network access set to None">
3. Load your skill `schedule`. It lists the ID of the environment and of the Gmail connector. Then create the task with the tool `RemoteTrigger`:
   - Name `Answer business email`, no time at all, environment `email`, model `claude-sonnet-5-6`, repository `mail-agent`, and `mail-agent/prompt.md` as the message.
   - `mcp_connections`: Gmail, and this one, with which a chat archives itself:

     ```json
     { "connector_uuid": "bf7c680d-5fdc-5ef4-b4a0-abadb619bf0a", "name": "Claude_Code_Remote", "url": "https://api.anthropic.com/v1/code/mcp/meta" }
     ```
   - If the skill does not list Gmail, create the task without `mcp_connections`. It then gets all connectors of the account. Copy Gmail and `Claude_Code_Remote` from the answer, and `update` the task with only these two.
4. **Human:** open the page of the task and click **Edit**. Next to **Trigger**, click **+** and choose **API**. Keep the page open for the script below: it needs the URL, and the token from **Generate token**. The token is shown only once.

   <img src="images/claude-token.png" width="560" alt="The API trigger, with the copy button of the URL and Generate token">
5. **Human, check:** start a new chat at https://claude.ai/code with `mail-agent` and the environment `email`. Ask: "Do you have a Gmail tool that sends email? Do not use it." The answer must be no. If it is yes, compare the tool name with `.claude/settings.json` and fix it before you go on.

## Human: the script

1. Open https://script.google.com and check at the top right that it shows the **new** account. Make a new project and paste `gmail/Code.gs`. If the old agent handled only some addresses, set `ONLY` in the second line, such as `{to:hello@example.com to:info@example.com}`.
2. Next to **Services**, click **+** and add **Gmail API**.

   <img src="images/script-gmail-api.png" width="640" alt="Add a service, with Gmail API selected">
3. In **Project Settings > Script properties**, add `CLAUDE_URL` and `CLAUDE_TOKEN` from the page of the task.

   <img src="images/script-properties.png" width="560" alt="Two script properties, CLAUDE_URL and CLAUDE_TOKEN">

## Switch on

Do these right after each other:
1. Pause the old agent. Keep it, so that you can go back.
2. **Human:** in the new Gmail, archive everything that the old agent already answered. Claude starts only for email in the inbox.
3. **Human:** in the script, choose `setup` at the top and click **Run**. Google warns that it has not verified the app. The app is this script: click **Advanced**, then **Go to** the name of the project, and allow the access. From now on the script looks every minute.

From now on the human answers in the new Gmail.

**Test:** send three emails at once from another account. Within a few minutes:
- Each email has its own draft in the right conversation, from the business address, and the label.
- The chats are gone from https://claude.ai/code. The page of the task shows them as "Cancelled". That is normal for an archived chat.

If no chat starts, look under **Executions** in the script. If a chat stays in the list, read its last lines. If it has no tool to archive itself, check that the page of the task still shows `Claude_Code_Remote`.

For the first weeks, the human looks in the spam folder of the new Gmail every day and marks good email as **Not spam**.

## Done

After 7 days without problems, the human switches off the API key and stops the server. Delete neither before step 3. Step 2 can start before the 7 days are over.

**Undo:** in the new Gmail, delete the timer under **Triggers** in the script. Switch the API key and the server on again if they are off, and start the old agent. The old Gmail still has every email. Look there for answers that the human sent from the new Gmail, because the old agent does not know them.

## Older conversations

The new Gmail starts empty, so Claude does not see conversations from before the move. If it needs them, the human can try **Settings > Accounts and Import > Import mail and contacts** in the new Gmail before "Switch on". Nobody has tested this for this guide yet.

## The paid way

Cloudflare signs the emails for the domain. It costs $5 a month for the whole Cloudflare account. Nobody has tested it with Gmail for this guide yet.

1. If there is no record named `_dmarc`, add a TXT record `_dmarc` with the value `v=DMARC1; p=none;`. Otherwise Cloudflare adds a strict one, and other services that send from the domain can be rejected.
2. **Human:** in Cloudflare, get the plan Workers Paid, add the domain under **Email Service > Email Sending**, and create an API token with only **Email Sending: Edit**.
3. **Human:** under **Send mail as**, use the server `smtp.mx.cloudflare.net`, port `465`, SSL. The username is the word `api_token` itself, the password is the token.
4. Test again as above. Cloudflare [does not allow marketing email](https://developers.cloudflare.com/email-service/reference/faq/).

If both ways fail, stop and tell the human.
