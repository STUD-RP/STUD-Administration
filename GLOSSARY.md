# STUD'RP Administration

The back office of STUD'RP, the company that sells a white-label ERP to student associations. It configures the associations and the people who manage them.

## Language

**Association**:
A student association that is a customer of STUD'RP.
_Avoid_: Club, organisation, tenant

**Slug**:
The identifier of an **Association** in every other service of STUD'RP, for example `cnamus`. A **Super Administrator** chooses it at the creation, and it never changes afterwards. The interface calls it "Identifiant".
_Avoid_: Key, code, tenant

**SIRET**:
The 14-digit identifier of the establishment of an **Association**, registered with INSEE. An Association may have none.
_Avoid_: SIREN, company number

**Membership Fee**:
What a student pays an **Association** each year to be a member. Zero when membership is free.
_Avoid_: Subscription, dues

**Overdraft Limit**:
How far below zero the balance of a student may go in an **Association**. Zero forbids any negative balance.
_Avoid_: Credit, debt

**Subscription**:
The terms STUD'RP sells its service to an **Association** under: its **Status**, its **Commission Rate** and its **Hosting Fee**. Only a **Super Administrator** changes them.
_Avoid_: Plan, membership, contract

**Status**:
Whether an **Association** is active or suspended.
_Avoid_: Enabled, disabled, archived

**Commission Rate**:
The share of each **Payment** of an **Association** that STUD'RP keeps.
_Avoid_: Margin, tax

**Payment**:
What a student paid an **Association** online, collected by MONEY. It counts in the month and the year it was paid in, in the timezone of the Associations. The interface calls it "Transaction".
_Avoid_: Sale, order

**Refund**:
The return of a whole **Payment** to the student. A refunded Payment counts in no total, not even in the month it was paid in.
_Avoid_: Cancellation, chargeback

**Commission**:
What STUD'RP kept of a **Payment**, as MONEY split it with the **Commission Rate** of that moment. A later change of the rate never changes it.
_Avoid_: Fee, margin

**Hosting Fee**:
What an **Association** pays STUD'RP each year. STUD'RP waives it once the **Commissions** of the year reach it. Until then, the whole fee is due.
_Avoid_: Subscription fee, licence

**Bank Settings**:
The **Bank Account** and the **SumUp Account** of an **Association**. Only a **Super Administrator** reads and changes them.
_Avoid_: Payment settings

**Bank Account**:
Where the STUD'RP MONEY team pays an **Association** its share of each transaction: the IBAN, and optionally the BIC and the holder name. An Association without one receives no payment.
_Avoid_: RIB, bank details

**SumUp Account**:
Where an **Association** collects its card payments: a merchant code and an API key. Nobody reads the API key once it is stored.
_Avoid_: Terminal, merchant

**Accounting Entry**:
A line of the accounts of an **Association**, written by BACK in one **Journal**. This app only keeps its day and its total debit.
_Avoid_: Transaction, record

**Journal**:
The book an **Accounting Entry** belongs to: purchases, supplier payments, sales, customer payments or miscellaneous.
_Avoid_: Category, ledger, log

**User**:
A person who can sign in to this administration app. Their account, with its name, email and password, lives in Keycloak, shared with the other services of STUD'RP. Students and members of an **Association** are not Users.
_Avoid_: Account, member, person

**Role**:
What a **User** may manage. Every User has exactly one Role, **Super Administrator** or **Association Administrator**. It comes from their account at each sign-in, and is read again while they use the app.
_Avoid_: Permission, access right

**Super Administrator**:
A **User** who manages every User and every **Association**, without being assigned to any. Only the operator of Keycloak names one, and they join the Users at their first sign-in.
_Avoid_: SuperAdmin, admin

**Association Administrator**:
A **User** who manages the **Associations** assigned to them, and the other Association Administrators of those Associations. One with no Association assigned can no longer sign in.
_Avoid_: Admin, Admin of Association

**Invitation**:
The email a person without an account receives when a **Super Administrator** creates their **User**. Its link lets them choose their first password.
_Avoid_: Sign up, registration, activation

**Service**:
Another application of STUD'RP, such as STUD, BACK, RMS or MONEY, that calls this one or listens to its **Events**.
_Avoid_: Module, team, client

**Gateway**:
The only way between two **Services**. It verifies who calls, forwards their request, and delivers the **Events**.
_Avoid_: Proxy, router

**Event**:
A business fact that a **Service** publishes once, such as the update of an **Association**, and that the **Gateway** delivers to the Services subscribed to it. An event organised by an Association is not an Event.
_Avoid_: Message, notification

**Ticket**:
A problem an **Association** reports to STUD'RP, from this application or from BACK. It has a subject, a category, a priority and a **Ticket Status**. Whoever manages the Association reads its Tickets and answers them, and a **Super Administrator** handles every Ticket.
_Avoid_: Request, issue, incident

**Ticket Status**:
Where a **Ticket** stands: open, in progress, waiting for the **Association**, or resolved. Only a **Super Administrator** changes it. An answer never changes it.
_Avoid_: State, step

**Ticket Message**:
What a person writes in a **Ticket**. The first one describes the problem, and the next ones are the answers. Nobody edits or removes one.
_Avoid_: Comment, note

**Ticket Author**:
Who opened a **Ticket** or wrote a **Ticket Message**. A board member who writes from another **Service** without being a **User** is a Ticket Author this application cannot name.
_Avoid_: Requester, reporter

**History**:
Who changed which field of an **Association**, a **User** or a **Ticket**, when, and from what to what. Whoever manages an Association reads its History and the one of its Tickets, and the global History shows them every Association they manage. Only a **Super Administrator** reads the History of a User, as it names every Association they had, and the changes to the **Bank Settings**. The History keeps a masked IBAN and never the SumUp API key.
_Avoid_: Log, audit trail, activity
