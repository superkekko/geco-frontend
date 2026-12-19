🇬🇧 English · [🇮🇹 Italiano](GUIDA-UTENTE.md)

# GECO — User guide

GECO is your company's management system: clients, quotations, projects, tasks,
issues, timesheets, resource scheduling and invoices, all in one place. This
guide explains how to use it day to day.

> **What you see depends on your role.** The left-hand menu only shows the
> sections you can access, and inside each section you only find the records
> that concern you. If an item you need is missing, ask your administrator.

## 1. First sign-in and password

### First sign-in
When an administrator creates your user you receive an **email with a link**.
Open it, choose your password and confirm. The link is valid for **24 hours**:
if it expires, use "Forgot your password?" on the sign-in page (see below).

### Signing in
Enter your **username** and **password** on the sign-in page and press *Sign in*.
The session stays open for a few days; if you are asked to sign in again, that
is normal.

> After **5 wrong passwords in a row** your account is deactivated for
> security. In that case ask an administrator to reactivate it.

### I forgot my password
1. On the sign-in page press **"Forgot your password?"**.
2. Enter your account email and press *Send the link*.
3. Open the email you receive (check spam too) and click the link.
4. Choose the new password, repeat it and press *Save password*.
5. You return to the sign-in page with a confirmation message: sign in with the
   new password.

For security GECO always replies the same way, even if the email is not
registered: if nothing arrives, check that you typed the right address or
contact an administrator.

### Password rules
At least **8 characters**, with an **uppercase** letter, a **lowercase** letter,
a **number** and a **special character** (for example `! ? # €`).

### Changing your password
From **My profile** (top right), *Change password* section: enter the current
password and the new one twice.

## 2. How the interface is laid out

- **Left menu** — the app's sections. On small screens it opens with the button
  at the top.
- **Bell** — your notifications. The number shows the unread ones; the
  *Notifications* page collects them all, grouped by date.
- **Lists** — every section starts with a table with:
  - a **search box**;
  - **filters** (for example by status);
  - **pagination** at the bottom.
  Click a row to open its **detail**.
- **Detail tabs** — inside a record you find tabs (*Information, Notes,
  Attachments…*). Fields marked with an asterisk **\*** are required in forms.
- **Notes** — every record can have text notes with author and date.
- **Attachments** — you can upload files on almost every record, download them
  and delete them. There is a size limit per file (normally 25 MB).
- **Language and numbers** — the interface is in the language chosen in your
  profile (Italian or English, see chapter 16). Dates, amounts and the decimal
  separator follow it: comma in Italian, dot in English.
- **Watchers** — on tasks and issues you can add people who want to stay
  updated: they will receive the notifications for that record.

## 3. Dashboard

The home page shows summary numbers and charts. If your role has more than one
(for example *Operations* and *Projects*), you find tabs to switch between
them. The available versions are: Operations, Projects, Sales, Human Resources,
Accounting, Administration and — for the platform operator — SuperAdmin.

## 4. Clients

*Who uses it: Admin, Accounting, Seller, Seller Supervisor.*

The client registry. The detail has the tabs **Company details, Contacts,
Notes, Attachments, Projects, Invoices**.

- **New client** — button at the top of the list (*+ New client*).
- **Contacts** — the client's reference people (*+ New contact*).
- The *Projects* and *Invoices* tabs show everything concerning that client.

## 5. Quotations

*Who uses it: Admin, Seller, Seller Supervisor.*

Every quotation has a **client**, an **amount**, a **likelihood (%)** and an
**expected closing date**. Its path is:

**Open → In negotiation → Won** or **Lost**.

- In the **Activities** tab you record the contacts and actions with the client.
- When a quotation becomes **Won** the **Create project** button appears: it
  takes you to create the project already linked to the quotation.

## 6. Projects

*Who uses it: Admin, Project Manager, Tech Leader, Project Supervisor, Seller,
Seller Supervisor.*

A project has a **code**, a **client**, a **type**, a **status** (*Open, In
progress, Suspended, Closed*), opening and closing dates, a **progress (%)**
and the revenue and cost **budget**. It also lists the people involved: Project
Manager, Supervisor, PMO, Sales rep and Technical team leader. **Everyone sees
the projects they are involved in** (the Admin sees them all).

The detail tabs:

- **Information** — the general data.
- **Economics** — project costs and revenue, both actual and **forecast**
  (future entries: *+ Add entry*). The costs of approved timesheets are
  recorded here automatically. Forecast entries for months that have already
  passed are cleaned up automatically every month, on the day the company has
  chosen.
- **Tasks**, **Issues** — those of the project.
- **Invoices** — the linked invoices.
- **Attachments**.

## 7. Tasks

*Who uses it: Admin, Project Manager, Tech Leader, Project Supervisor, Seller,
User.*

A task is an activity to carry out within a project.

- Main fields: **name, project, assignee**, start and end date, **progress
  (%)**, *milestone*, **parent task**, **predecessor**, details.
- Statuses: **To do → In progress → Completed**.
- You can create **child tasks** (*Child tasks* tab) to break the work down, and
  see the **linked issues**.
- Notes, attachments and watchers as in the other modules.

## 8. Issues

*Who uses it: same as tasks.*

Issues are reports (problems, requests, bugs) linked to a project.

- Fields: **name, project, assignee**, due date, **linked task**, **parent
  issue**, details.
- Statuses: **Open → In progress → Closed**.
- Like tasks, they can have child issues, notes, attachments and watchers.

## 9. Timesheets

*Who uses it: all the company's users.*

The timesheet is a person's monthly summary of hours and expenses.

### Filling it in
1. Press **+ Generate timesheet** and choose the **month**. (Users with the
   *Human Resource*, *Accounting* or *Admin* role can also generate it for
   another user.)
2. The days of the month appear in the detail. For each day enter the **hours**
   and, if needed, the **job order/project** you worked on and a note.
3. For annual leave, time off, sick leave, training and the like choose the
   matching **activity** instead of a project.
4. With **+ expense** add expense claims (meals, lodging, transport, fuel,
   other) with the amount and, if you wish, the receipt as an attachment.

Public holidays are recognised automatically, based on the user's **location**.
Enter the location followed by the country code in brackets, for example
`Trento (IT)` or `London (GB)`: the national holidays of that country are then
used. If no country is given, Italy is assumed.

### Statuses and approval
**open → sent → approved.**

- While it is *open* you can edit it. When you are done you move it to **sent**.
- Users with the *Accounting*, *Human Resource* or *Admin* role **approve** it:
  on approval the cost of the hours is recorded on the projects.
- If a correction is needed, an authorised user can **reopen** it: the costs
  already recorded are removed and then redone at the new approval.

### Leave and time off
The **Leave and time off** tab of the list shows, for each user, leave and time
off **available**, **used** and **total**.

## 10. Schedule

*Who uses it: Admin, Project Manager, Tech Leader, Project Supervisor.*

A bar calendar showing **who is working on which project and on what dates**,
over a three-month window you can scroll.

To assign a resource to a project create a new entry (*+ New schedule entry*)
specifying **resource, project, start date and end date**. You can edit or
delete existing entries.

## 11. Invoices

*Who uses it: Admin, Seller, Seller Supervisor, Accounting.*

The invoices issued to clients. Each invoice has the **general data** (document
type, client, rates, payment terms) and the **rows** (*+ New row*), with
taxable amount, VAT and totals calculated automatically.

- **Document type:** Invoice, Debit note or Credit note.
- **Statuses:** **draft → confirmed → sent → paid**. You can only move to the
  next step, with no skipping or going back, and you can **cancel** the invoice
  until it is paid.
- **PDF** and **XML** — from the detail you download the invoice as a PDF and
  the XML file for electronic invoicing (the XML exists only for companies with
  the Italian profile, see chapter 14).
- **Language and currency** — they depend on the company's profile (chapter 14).
  An invoice that has already been issued keeps the language and currency it
  was created with, even if the company's profile changes later.

> The XML generated by GECO must always be checked and sent through your usual
> channel (intermediary or SdI portal): GECO does not transmit it by itself.

## 12. Employees

*Who uses it: Admin, Human Resource.*

The staff registry, with the tabs **Information, Linked account, Education,
Certifications, Skills, Notes, Attachments**. Education, certifications and
skills are entered by the employee in *My profile*; HR sees them read-only.

## 13. Users

*Who uses it: Admin.*

This is where accounts are created and managed.

- **New user** — fill in name, email, role and location. If you leave the
  password empty, the user receives the **first sign-in** email.
- **Roles** — a user can have more than one. The main ones:
  - *Admin*: manages the whole company.
  - *Project Manager*, *Tech Leader*, *Project Supervisor*: work on projects,
    tasks and issues.
  - *Seller*, *Seller Supervisor*: clients, quotations, invoices.
  - *Accounting*: invoices, timesheets and accounting.
  - *Human Resource*: employees and timesheets.
  - *User*: their own tasks, issues and timesheets.
- **Active** — a deactivated user cannot sign in. It is also used to
  **reactivate** someone who was blocked after too many wrong attempts.
- **Seats** — the number of active users is limited by your company's
  subscription: if they have run out, you cannot create more until you free one
  or extend the subscription.

## 14. Company (company and subscription)

*Who uses it: Admin, Accounting; the platform operator for all companies.*

The company's tax data, the subscription **billing** (seats, storage, forecast
cleanup day) and the subscription invoices received.

**Language / profile and currency.** Only **Admin** and **SuperAdmin** can set,
in the company screen, the *Language / profile* and *Currency* fields:

- **Italiano — SDI electronic invoicing**: invoices with XML for the SDI and
  PDF, VAT number and PEC required, euro currency.
- **English — PDF only**: PDF only, in English, VAT number and PEC optional,
  euro or US dollar currency.

The company's language concerns invoicing and does not change the interface
language, which is personal.

**Sites and holidays.** In your own company, the **Sites** tab lets the Admin
define the company sites: each has a country (national holidays) and its own
holidays entered by hand (patron saint, company closures, regional holidays);
those marked *Every year* repeat annually. Link each user to a site in the user
profile (*Site* field): their timesheets will mark those days as holidays.
Without sites, the national holidays of the country in the user's *Site* field
are used, as before.

**Standalone installation.** If the application was installed in *standalone* mode
(a single company, no SuperAdmin), the Admin manages everything by themselves: in
the **Company** screen they edit the company data (name, VAT number, PEC, address),
language and currency; the **Cron** menu is also available to them. Subscription,
seats, subscription invoices and the creation of other companies do not exist in
this mode.

**Statuses (tasks and issues).** In your own company, the **Statuses** tab lets
the Admin customize the statuses of tasks and issues: rename, add, reorder or
delete them. Exactly one status is the **final** one: it closes the item
(completion date, task at 100%) and is hidden by "hide closed". Renaming a
status also updates the existing items; a status in use cannot be deleted.
New items start in the first status of the list. Default names are translated
into the interface language; custom names are shown as typed.

## 15. Tools (export and import)

*Who uses it: Admin.*

- **Export** — download in JSON format the data of one type at a time: users,
  employees, clients, quotations, invoices, timesheets, schedule, projects,
  tasks, issues. Useful for partial backups or to take the data elsewhere.
- **Import** — at the moment only **users** can be imported, from a JSON file.
  The import checks all the rows and shows you **all the errors together**, so
  you can fix them in one go.

## 16. My profile and notifications

From **My profile** you can:

- edit your details and your **photo** (it is cropped to a square);
- change your **password**;
- choose the **interface language** (*Language*: Italian or English; the
  default is Italian). It applies to your user, on other devices too, and also
  to the emails, notifications and error messages you receive;
- decide whether to receive **notifications by email**;
- if you are an employee, add **education, certifications and skills**.

Notifications concern what involves you (tasks, issues, quotations assigned to
you or that you are watching). They appear in the bell; if you have enabled
email you also receive a **digest** on weekday mornings.

## 17. Frequently asked questions

**I can't find a project / a client that should be there.**
You only see the records you are involved in (or that concern your role). Ask
the project manager or an administrator to add you.

**A menu item has disappeared or I never had it.**
It depends on the role. If you need it, ask an administrator to assign you an
additional one.

**I changed role but I don't see the changes yet.**
Sign out and back in: permissions are updated at the next sign-in.

**I can't send or approve a timesheet.**
Approval is reserved to Accounting, Human Resource and Admin. If the timesheet
is already *approved*, it must be reopened first.

**I can't create a new user.**
The subscription seats are probably used up.

**I want to use GECO in English.**
Go to **My profile**, choose *English* in *Language* and save the preferences.
The language of invoices, instead, depends on the company's profile.

**The emails don't arrive.**
Check spam. If not even the password recovery ones arrive, tell the
administrator: the email sending configuration may be missing.

**The link in the email says "Invalid or expired token".**
The link lasts 24 hours and can be used only once. Request another one with
"Forgot your password?".

**I have a problem that isn't described here.**
Write to your company's administrator stating the page, what you were doing and
any error message.
