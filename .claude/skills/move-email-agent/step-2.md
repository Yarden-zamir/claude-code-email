# Step 2. Receive through Cloudflare

Cloudflare gets every email first, delivers it to the new Gmail and rings the script. Claude then starts within seconds, and email no longer needs Google Workspace.

The domain must use Cloudflare DNS. If it does not, the human first [adds it to Cloudflare](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/). Compare every DNS record before the nameservers change.

## Prepare

Nothing here changes how email arrives.

1. Run `npx wrangler login` in `cloudflare/`. **Human:** approve it in the browser.
2. Run `npx wrangler email routing addresses create <new Gmail>`. **Human:** click the link that Cloudflare sends to the new Gmail.
3. **Human:** in the script, click **Deploy > New deployment > Web app**. Execute as **Me**, access **Anyone**. Give the agent the URL. Whoever knows it can only make the script look for new email.

   <img src="images/script-web-app.png" width="520" alt="New deployment as a web app, Execute as Me, access Anyone">
4. Run `npx wrangler deploy`. Then store two values with `npx wrangler secret put`: `FORWARD_TO` is the new Gmail, `SCRIPT_URL` is the URL. Check with `npx wrangler secret list` that both are there, because this Worker delivers the email.
5. If the domain has a record named `_mta-sts`, first follow [Cloudflare's note about it](https://developers.cloudflare.com/email-service/configuration/domains/#move-to-email-routing-from-another-provider).

## Switch

Do this in one go at a quiet hour, together with the human. In between, email can be delayed or bounce. The commands are new at Cloudflare. If one fails, the human does the same under **Email Service > Email Routing** in Cloudflare.

1. **Human:** in Cloudflare, under **DNS > Records**, delete the `MX` records of Google. They tell the world who receives your email.
2. Run `npx wrangler email routing enable <domain>`. Cloudflare adds its own `MX` records.
3. At once, send every address to the Worker, because an address without a rule bounces for good: `npx wrangler email routing rules update <domain> catch-all --enabled --action-type worker --action-value mail`
4. Keep exactly one SPF record. It lists who may send for the domain. Add `include:_spf.mx.cloudflare.net` to it and leave everything else in it. The entry `include:_spf.google.com` stays, because Gmail still sends.

**Test:** from another account, write to every business address. Each email must arrive in the new Gmail, and its chat must start within seconds.
- If email does not arrive, point the catch-all rule straight at the new Gmail: `--action-type forward --action-value <new Gmail>`. Then repair the Worker.
- If it arrives but the chat waits for the timer, look in the logs of the Worker with `npx wrangler tail mail` while you send another email.

Leave the old account and its forwarding on for 30 days, because some senders use the old route for a while.

## Undo

In this order. In another order, email bounces.
1. Unlock the Cloudflare mail records with `npx wrangler email routing dns unlock <domain>`. Add the saved Google `MX` records next to them.
2. Remove the Cloudflare `MX` records and wait 30 minutes.
3. Turn off Email Routing. Check that the SPF record is still there.

The old Gmail then receives everything again and forwards a copy, as after step 1.
