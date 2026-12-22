# User timezones are stored under their listed name

A timezone can have several names. `America/Indianapolis` and `America/Indiana/Indianapolis` are the same zone, and some browsers still report the first one. The API runtime resolves both. The database only knows the names in its own copy of the timezone data, and rejects the others (`time zone "America/Indianapolis" not recognized`). A query that hands a stored name to the database, to find the start of a day for a User, fails for every User stored under such a name.

The API stores the listed name of the zone, the one its runtime returns in its list of supported timezones. The API converts a timezone when it parses the request that carries it (`TimezoneListedZod`), so `America/Indianapolis` is stored as `America/Indiana/Indianapolis`. A query can then hand the stored name to the database as it is.

## Considered Options

- **A database image that knows the legacy names**, built from the stock image or extended with a system package. It is one more image to build and keep up to date, and a name the database lacks would still crash the queries.
- **A constraint on the column.** It refuses a valid name instead of converting it.
- **Converting inside the queries**, with a second column or a table of names passed to each query. Every query that reads a timezone would have to remember it. Converting on write keeps the queries unaware.

## Consequences

- The column only accepts a converted name: its write type is the output of `TimezoneListedZod`, so a write that skips the conversion does not compile. An offset such as `+01:00` has no listed name, so it is not a valid timezone, and every valid timezone converts.
- The conversion only runs on a server, never in a browser, because a browser does not list the same names as the API. A browser keeps reporting its own name, so the web server, which runs the same Bun build as the API, tells the page whether the browser's zone is the one the User already has.
- Two copies of the timezone data remain, the database's and the API runtime's. The API can list a name the database does not know. The names test (`apps/api/src/tools/database/timezones.test.ts`) fails first.
- Each copy changes with a version:
    - The database's with the digest of its image, pinned in `compose.dev.yaml` and `apps/api/src/_test/global-setup.ts`. The infrastructure team chooses the image of the production database, so the names test does not cover it.
    - The runtime's with the Bun build: the image digest in `apps/api/Dockerfile` and `apps/web/Dockerfile`, `packageManager` in `package.json`, and `bun-version` in the GitHub workflows.

## When the names test fails

- **After a Bun bump.** Bun lists a name the database lacks. Bump the database digest too, or hold the Bun bump.
- **After a database bump.** The database dropped a name Bun still lists. Bump Bun too, or hold the database bump.
- **After a joint bump that renames a zone.** The stored names keep the old name. Write a migration that converts each one with `getTimezoneListed`, and that logs a name with no successor and leaves its row.
