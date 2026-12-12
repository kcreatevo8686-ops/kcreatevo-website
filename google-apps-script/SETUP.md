# Connect the website form to Google Sheets (Apps Script)

About 10 minutes, done once. Use the Google account that should own the lead data
(for launch: **kcreatevo8686@gmail.com**).

## 1. Create the private Google Sheet
1. Go to <https://sheets.new> and name it **Kcreatevo – Website Leads**.
2. Keep it private. Share it only with the people who follow up on leads.

## 2. Add the script
1. In the Sheet, open **Extensions → Apps Script**.
2. Delete the sample code in `Code.gs` and paste in everything from
   [`Code.gs`](Code.gs) in this folder.
3. Click **Save** and name the project **Kcreatevo Enquiries**.

## 3. Run `setup()` once
1. In the function drop-down at the top, choose **setup** and click **Run**.
2. Approve the permissions when Google asks: *Review permissions → choose your account →
   Advanced → Go to Kcreatevo Enquiries → Allow*. The script needs access to this
   spreadsheet, to send email as you and to run a trigger.
3. `setup()` creates:
   - a **Leads** sheet with the columns
     `Submission ID | Timestamp | Name | Business Name | Phone | Email | Service Needed | Message | Source Page | Lead Status | Follow-up Date`
   - a Lead Status drop-down (New, Contacted, Qualified, Proposal sent, Won, Lost, Spam) and a date picker for Follow-up Date
   - an hourly trigger that retries any failed email notifications (logged in a **Sync Log** sheet)

## 4. Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Click the gear ⚙ next to "Select type" and choose **Web app**.
3. Settings:
   - **Description:** Website enquiry form
   - **Execute as:** *Me*
   - **Who has access:** *Anyone* (this lets the public website submit the form. The Sheet itself stays private.)
4. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).

## 5. Put the URL in the website
Open `assets/js/config.js` and replace the placeholder:

```js
APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfy..../exec",
```

Commit and push. GitHub Pages republishes in a minute or two.

## 6. Test it
- Optional: in the Apps Script editor, run **testSubmission**. A "Test Lead" row should appear and an email should arrive.
- On the live site, submit the form on **Contact**. Check that:
  - the success message shows,
  - a new row appears in **Leads** with Status **New**,
  - the notification email reaches kcreatevo8686@gmail.com.
- Test a bad phone number (for example `123`). The form should show an error and save nothing.

## Updating the script later
If you edit `Code.gs`, use **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**.
That keeps the same `/exec` URL. Choosing *New deployment* creates a new URL, which you would then have to put in `config.js` again.

## What the script does on every submission
| Step | Detail |
|---|---|
| Spam checks | A hidden honeypot field and a minimum fill time. Bots get a fake "OK" and nothing is stored. |
| Validation | Required fields, the allowed service list, length limits, a link-count limit, phone normalisation to `+<country><number>` and email format. |
| Rate limiting | At most 3 enquiries per phone number and 40 site-wide every 10 minutes. |
| De-duplication | Each form fill has a unique **Submission ID**. A retry with the same ID never creates a second row. |
| Safe storage | Cells are written as plain text, and values starting with `= + - @` are escaped (stops formula injection). |
| Notification | An HTML email with Call and WhatsApp buttons. If sending fails, the failure is logged and retried hourly. The lead is never lost. |

Gmail accounts can send about 100 emails a day from Apps Script, which is plenty for enquiry alerts.
When you move to a domain mailbox, change `NOTIFY_EMAIL` at the top of `Code.gs` and deploy a new version.
