# STUD'RP Administration

The back office of STUD'RP, the company that sells a white-label ERP to student associations. It configures the associations and the people who manage them.

## Language

**Association**:
A student association that is a customer of STUD'RP.
_Avoid_: Club, organisation, tenant

**SIRET**:
The 14-digit identifier of the establishment of an **Association**, registered with INSEE. An Association may have none.
_Avoid_: SIREN, company number

**Bank Account**:
Where the STUD'RP MONEY team pays an **Association** its share of each transaction: the holder name, the IBAN and the BIC. An Association without one receives no payment.
_Avoid_: RIB, bank details

**User**:
A person who can sign in to this administration app. Students and members of an **Association** are not Users.
_Avoid_: Account, member, person

**Role**:
What a **User** may manage. Every User has exactly one Role, **Super Administrator** or **Association Administrator**.
_Avoid_: Permission, access right

**Super Administrator**:
A **User** who manages every User and every **Association**, without being assigned to any.
_Avoid_: SuperAdmin, admin

**Association Administrator**:
A **User** who manages the **Associations** assigned to them, and the other Association Administrators of those Associations. One with no Association assigned manages nothing.
_Avoid_: Admin, Admin of Association

**Invitation**:
The email a new **User** receives when a **Super Administrator** creates them. Its link lets them choose their first password.
_Avoid_: Sign up, registration, activation

**History**:
Who changed which field of an **Association** or a **User**, when, and from what to what. Whoever manages an Association reads its History, and the global History shows them every Association they manage. Only a **Super Administrator** reads the History of a User, as it names every Association they had.
_Avoid_: Log, audit trail, activity
