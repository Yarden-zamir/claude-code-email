# Optional: start within seconds

The script looks once a minute. With this part, Cloudflare tells it about each email right away. Do it after the receiving part of step 2. It can be removed at any time.

1. **Human:** in the script, click **Deploy > New deployment > Web app**. Execute as **Me**, access **Anyone**. Keep the URL private. Whoever knows it can only make the script look for new email.
2. Deploy the Worker in `cloudflare/`.
3. **Human:** add two secrets to it: `FORWARD_TO` (the new Gmail) and `SCRIPT_URL` (the URL).
4. Point the **catch-all** rule of Email Routing at the Worker `mail`. Do this only after both secrets are there, because the Worker delivers the email.
5. **Human:** set the timer of the script to every 5 minutes. It is now only the safety net.

**Test:** send an email from another account. It must arrive in Gmail, and the chat must start within seconds. If it arrives but the chat waits for the timer, look in the logs of the Worker.

**Undo:** point the catch-all rule at the new Gmail again, and set the timer to every minute.
