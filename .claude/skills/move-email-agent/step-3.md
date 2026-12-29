# Step 3. Close the old accounts

Wait until 30 days after the receiving part of step 2. **Nothing here can be undone.** The human does every deletion.

## Save first

1. **Human:** download everything from the business account at https://takeout.google.com and open some files to check them. Download old invoices too.
2. Search the last 12 months of email in the old business account for services that use the business Google account to sign in, such as Ads or Analytics. **Human:** move each one to another sign-in and test it.
3. Find where the domain is registered. If that is Google or a reseller of Google Workspace, move it to Cloudflare first. Otherwise the domain can be lost.
4. Copy the data that exists only on the server.

Show the human a list of what is saved and what is not. Go on only after a yes.

## Then close, in this order

This also removes what is left of the work marked ⏳.

1. **Human:** delete the Google Cloud projects, with the old agent in them, and close the billing account. If GYB was used, delete its project too. It can belong to another Google account.
2. **Human:** cancel Google Workspace. Read [what each choice does to the data](https://knowledge.workspace.google.com/admin/billing/cancel-google-workspace) first. The forwarding and the old script stop with it.
3. Leave the SPF record as it is. Only if sending goes through Cloudflare, remove `include:_spf.google.com` from it.
4. **Human:** delete the Claude API key and turn off automatic top-up.

**Done when:** a new email still gets a draft, and an answer still goes out from the business address.
