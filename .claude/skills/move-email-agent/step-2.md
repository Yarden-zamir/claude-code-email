# Step 2. Move to a free Gmail

**Human:** open a new free Gmail account, only for the business. Turn on two-step verification and add a recovery phone, because nobody can reset this account. The Gmail app can switch between it and a personal account.

The domain must use Cloudflare DNS. If it does not, the human first [adds it to Cloudflare](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/). Compare every DNS record before the nameservers change.

There are three parts. Sending comes first, because it is the least certain. Receiving can wait for another day.

## Sending

Gmail can send as the business address through its own mail server, for free.

1. Save all DNS records of the domain in `MIGRATION.md`.
2. Read the record `_dmarc`. If it says `p=quarantine` or `p=reject`, use [the paid way](#the-paid-way), because Gmail does not sign these emails for the domain. If it says `p=none` or does not exist, go on.
3. **Human:** in the new Google account, make an [app password](https://support.google.com/accounts/answer/185833). It opens the whole mailbox, so use it only in the next step.
4. **Human:** in the new Gmail, open **Settings > Accounts and Import > Send mail as** and add every business address that sends answers. Server `smtp.gmail.com`, port `587`, TLS. The username is the new Gmail address, the password is the app password. Gmail sends a code to each address.
5. **Human:** make the main address the default, and choose **Reply from the same address the message was sent to**. At the end it looks like this:

   <img src="images/gmail-send-as.png" width="640" alt="Send mail as, with two business addresses that send through smtp.gmail.com, and the reply setting">

**Test:** send an email to a Gmail account and to an Outlook account. Both must show the business address, and neither may land in spam. If one does, use the paid way.

### The paid way

Cloudflare signs the emails for the domain. It costs $5 a month for the whole Cloudflare account. Nobody has tested it with Gmail for this guide yet.

1. If there is no record named `_dmarc`, add a TXT record `_dmarc` with the value `v=DMARC1; p=none;`. Otherwise Cloudflare adds a strict one, and other services that send from the domain can be rejected.
2. **Human:** in Cloudflare, get the plan Workers Paid, add the domain under **Email Service > Email Sending**, and create an API token with only **Email Sending: Edit**.
3. **Human:** under **Send mail as**, use the server `smtp.mx.cloudflare.net`, port `465`, SSL. The username is the word `api_token` itself, the password is the token.
4. Test again as above. Cloudflare [does not allow marketing email](https://developers.cloudflare.com/email-service/reference/faq/).

If both ways fail, stop here and tell the human. Step 1 keeps working.

## Claude

The new Gmail starts empty, so Claude cannot see older conversations there. If it needs them, copy the old email first with [GYB](https://github.com/GAM-team/got-your-back/wiki). ⏳ **Until step 3:** GYB needs its own free Google Cloud project. Note its name and account in `MIGRATION.md`.

Do these in one go. All are for the **human**:
1. In the new Gmail, create the label `Claude-Done`. Open https://script.google.com and check at the top right that it shows the **new** account. Make the script as in step 1, but do not run it and add no timer yet. Copy `CLAUDE_URL` and `CLAUDE_TOKEN` from the **Script properties** of the business script.
2. ⏳ **Until step 3:** in the business Gmail, [forward a copy](https://support.google.com/mail/answer/10957) of all email to the new one. When the first forwarded email arrives, add the label to everything in the new inbox. The business account still answers those.
3. Delete the timer in the business Gmail. Wait until no email chat is running at https://claude.ai/code. Then disconnect the business Gmail in Claude and connect the new one. Check that Gmail is still on in the task.
4. In the new Gmail, run `check` once to allow the access, then add the timer. ⏳ **Until Receiving is done:** every minute. After that, every 5 minutes.

**Test:** write to a business address from another account. The draft must appear in the new Gmail and come from the business address.

From now on the human works in the new Gmail. An email that arrived during the move can have a draft in both accounts. Send only one.

## Receiving

From here on, Cloudflare gets every email first. It delivers the email to Gmail and rings the script, so Claude starts within seconds.

1. **Human:** in Cloudflare, under **Email Service > Email Routing > Destination addresses**, add the new Gmail and confirm it.

   <img src="images/cloudflare-destination.png" width="640" alt="Destination addresses, with the new Gmail verified">
2. **Human:** in the script of the new Gmail, click **Deploy > New deployment > Web app**. Execute as **Me**, access **Anyone**. Keep the URL private. Whoever knows it can only make the script look for new email.

   <img src="images/script-web-app.png" width="520" alt="New deployment as a web app, Execute as Me, access Anyone">
3. Deploy the Worker in `cloudflare/`. **Human:** add two secrets to it: `FORWARD_TO` (the new Gmail) and `SCRIPT_URL` (the URL). They are under **Settings > Variables and secrets > Add variable**. Tick **Secret** for both. Check that both are there before the switch, because the Worker delivers the email.

   <img src="images/worker-secrets.png" width="440" alt="FORWARD_TO and SCRIPT_URL, both with Secret ticked">
4. If the domain has a record named `_mta-sts`, first follow [Cloudflare's note about it](https://developers.cloudflare.com/email-service/configuration/domains/#move-to-email-routing-from-another-provider).

Do the switch in one go at a quiet hour, together with the human. In between, email can be delayed or bounce:
1. Delete the Google `MX` records.
2. Turn on Email Routing. Cloudflare adds its own `MX` records.
3. At once, set the **catch-all** rule to send everything to the Worker `mail`. An address without a rule bounces for good.
4. Keep exactly one SPF record. Add `include:_spf.mx.cloudflare.net` to it and leave everything else in it. The entry `include:_spf.google.com` stays, because Gmail still sends.

**Test:** from another account, write to every business address. Each email must arrive in the new Gmail, and its chat must start within seconds.
- If email does not arrive, point the catch-all rule straight at the new Gmail. Then repair the Worker.
- If it arrives but the chat waits for the timer, look in the logs of the Worker.

When the test works, the **human** sets the timer of the script to every 5 minutes. It is now only the safety net, for a missed ring or a chat that failed.

For the first weeks, the human looks in the spam folder every day and marks good email as **Not spam**. ⏳ **Until step 3:** leave the business account and its forwarding on for 30 days, because some senders use the old route for a while.

## Undo

**Receiving, in this order:** unlock the Cloudflare mail records and add the saved Google `MX` records next to them. Remove the Cloudflare `MX` records. Wait 30 minutes. Only then turn off Email Routing, and check that the SPF record is still there. In another order, email bounces.

**Claude, after receiving is undone:** in the business Gmail, first label everything from `in:inbox newer_than:5d` as `Claude-Done`, or Claude answers it a second time. Then delete the timer in the new Gmail and wait until no email chat is running. Connect the business Gmail in Claude again, add the timer there and stop the forwarding.
