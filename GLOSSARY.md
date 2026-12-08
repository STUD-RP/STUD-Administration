# STUD'RP Administration

The back office of STUD'RP, the company that sells a white-label ERP to student associations. It configures the associations and the people who manage them.

## Language

**Association**:
A student association that is a customer of STUD'RP.
_Avoid_: Club, organisation, tenant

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
