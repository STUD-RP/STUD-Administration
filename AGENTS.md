# Agents

STUD'RP is an ERP to manage student associations, sold under the name of each association (white label). See [docs/sujet.md](./docs/sujet.md).

## Monorepo

```text
apps/api/          - @repo/api (oRPC + OpenAPI, Kysely, Node.js HTTP server)
apps/web/          - @repo/web (React + TanStack + Radix UI + Tailwind CSS + i18n use-intl)
shared/api-client/ - @repo/api-client (typed oRPC fetch client)
shared/models/     - @repo/models (Zod schemas + pure domain types and functions logic for entities)
shared/utils/      - @repo/utils (pure utilities, agnostic of project and dependencies)
```

## During Implementation

```bash
bun run fmt
bun run lint
bun run build
```

`bun run lint` also type-checks the whole monorepo. Never run `tsc` or `bun check`, because `bun run lint` already covers them.

## Prose/Documentation/i18n

- No em dashes (`—`) or en dashes (`–`). Use a comma, parentheses, or split the sentence in two.
- No semicolons. Two independent clauses are two sentences.
- No "smart" quotes or ellipsis characters (`“ ” ‘ ’ …`). Plain `"`, `'` and `...`.
- Active voice, present tense. "The router validates the input", not "the input is validated by the router". In UI copy, passive is fine when the system acts automatically and naming an actor would be forced: "The order is declined automatically".

## General Conventions

- Complexity belongs at the adapter boundary. Orchestration stays pure, UI stays dumb.
- A function earns its name through what it adds. Do not write a function that only forwards what its caller already has, renames another function, or binds one constant argument. Export the constant and call the function directly. When you touch code that calls such a wrapper, inline it. A function stays when it names a concept the caller should not know how to build, even when its body is one call: a domain rule, a unit conversion, a test helper speaking the domain's vocabulary, the shape of a library kept out of its callers, a type guard, a hook, or a secret kept private. A function passed as a value (a callback, a comparator) stays too.
- Code self-explanatory. When tempted to explain code with a comment, rewrite the code so the comment is unnecessary (extract a named function, name an intermediate variable, or narrow a type).
- Naming: no abbreviations or acronyms (`user` not `usr`, `configuration` not `cfg`, `expression` not `eb`).
- Related fields share a prefix: `reviewAverageRating`, `reviewCount`, not `averageRating`, `count`.
- Write a value the way existing code already writes it. Before inserting into a column, find another writer of that column (route, seed) and match its types and helpers.
- State is explicit. A value whose states change what the code does is one status (`z.enum`) or one discriminated union, never several booleans or nullable fields that can disagree. A boolean stays fine for two states that really are independent (`useBoolean`).
- Every invariant has an enforcer: a guard in the `where`, a row lock or a type. A rule that only holds because every caller remembers it is a bug waiting for its next caller.
- No compatibility code. A refactor reads as if the code had always been written that way: no fallbacks for old keys or data shapes, no deprecated aliases, no comments about what the code used to do. Migrate the data once (a database migration is fine) and change every reader at once. The exception is a value an external service already holds, which keeps its exact form.
- Error messages put every referenced identifier and interpolated value in double quotes, and use a single-quoted string when the message contains double quotes: `'"BunSQLDialect" does not stream queries.'`, `` `User "${userId}" does not exist.` ``. This covers `new Error`, `ORPCError` messages and `console.error` text.
- Performance by default:
    - Run independent async work in parallel with `Promise.all` (or `Promise.allSettled`).
    - Batch I/O: one query for many rows, not one query per item in a loop (see Database).
    - Stream bytes, never load a whole file in memory when a stream does.
    - Mutate in place, arguments included. The caller copies when it still needs the original, and the mutated field's JSDoc says so (`CalculateDateInput.date`). Never mutate data that something else holds on to (React state, props, caches, module constants).

### Simplicity

Prefer the shortest code that is still obvious to read: fewer lines, fewer concepts, fewer layers. Deleting code is a win. Channel "yagni" unless told otherwise: no options, flags or config nobody asked for, and no defensive code for cases that cannot happen. Don't trade readability for brevity: no clever one-liners.

### Type References

Reference other entity types. Relationships stay explicit and survive refactors.

```typescript
interface BarInput {
    entranceDate: Person["entranceDate"] // not Date | null
}
```

### Zod Schemas (`@repo/models`)

Three-step pattern: plain object → Zod object → inferred type.

```typescript
export const FooZod = { id: EntityZod.id, name: z.string().trim().min(2).max(50) }
export const FooZodObject = z.object(FooZod)
export type Foo = z.infer<typeof FooZodObject>
```

URL search params: every field is `getDefaultCatchZod(schema, defaultValue)`, so invalid values fall back silently.

### Shared Utils (`@repo/utils`)

Prefer existing helpers over ad-hoc logic: `array`, `configuration`, `crypto`, `date`, `function`, `math`, `object`, `string`, `url`.

Derive constants from utils rather than writing magic numbers, so the constant carries its unit:

```typescript
// BAD
const DELIVERY_TIME_MAX_DAYS = 90
const DURATION = 60 * 60 * 1_000

// GOOD
const DELIVERY_TIME_MAX_DURATION = {
    amount: 90,
    unit: "day",
} as const satisfies Duration
const DURATION = calculateMillisecondsFromDuration({ duration: { amount: 1, unit: "hour" } })
```

Name a value that is a decision someone tunes (a limit, a duration, a quality, a number of attempts) or that a test needs. Write a literal inline when its context already says what it is: a labelled field, a path segment, a file name.

### Testing (General)

Arrange-Act-Assert with these exact comments. Input, output and expected are always named variables, even when the expected value is a constant.

```typescript
it("should reject a callback path that leaves the origin", () => {
    // Arrange - Given
    const input = "//evil.example"

    // Act - When
    const output = CallbackZodBasic.safeParse(input).success

    // Assert - Then
    const expected = false
    assert.strictEqual(output, expected)
})
```

Test names and test helpers speak the domain's vocabulary: "the invitation", not "the PUT request to the vendor". The third-party service stays an implementation detail of its wrapper in `tools/`, so a vendor swap leaves test names true.

Tests verify behavior through public interfaces, not implementation details. The code can change entirely. The tests should not. A good test reads like a specification: "should never revoke a session of another user" tells exactly what capability exists, and it survives refactors because it does not care about the internal structure.

A rule's value lives in its constant, and tests derive from it, so changing the constant breaks no test. Build values from the constant (`NAME_MIN_LENGTH - 1`, `NAME_MAX_LENGTH + 1`) and name the rule in the test name ("shorter than the minimum length", not "shorter than 8 characters"). Literals stay fine for a test's own inputs and for what follows from them.

## Frontend Conventions (`apps/web`)

### React Components

- Components are `React.FC`. Destructure `props` in the body.
- Empty props interface is fine. It makes adding props later a non-change.
- Container/UI split: `Foo.tsx` fetches, `FooUI.tsx` is pure presentational.
- A `FooUI.tsx` never renders a component that fetches, directly or through a render prop. The container calls the hooks and passes data and callbacks down, even through several UI layers. Stories then need no query client. Design primitives keep item renderers (`renderValue`, `renderCard`) that turn their own data into markup.

### File Structure

A component lives where its consumers are.

- `Design/` and `Hook/`: UI primitives and hooks with no business entity. Lint lists the `@repo/models` files they may import.
- `Layout/`: the app shell. `i18n/`: locale, price and timezone UI.
- `DataDisplay/<Entity>/`: domain components used by 2 or more feature areas, grouped by the `@repo/models` file of the type they render.
- `DataDisplay/Search/`: the search framework of every list page (table, columns, filters, pagination, selection). `routes/user/users/-components/UserSearch.tsx` is the reference page.
- `routes/**/-components/`: components used by one feature area, a page and its child routes (`routes/auth/`). The `-` prefix keeps them out of the route tree.

A component moves up when a second feature area uses it, moves down when one is left, and is deleted when none are. It lives in its own folder next to its stories (a single file if it has none), and its sub-components live inside that folder.

### Routing

- `beforeLoad` for data fetching via `context.queryClient.query(...)`.
- `head` returns `{ meta: seo({...}) }`.
- `validateSearch` with Zod + `stripSearchParams`.

### Tailwind CSS

`classNames(...)` for every conditional or merged class list.

Colors come from design tokens only, declared in `apps/web/src/styles.css`. A token that has a different value in the dark theme overrides it in the dark block of the same file, so components never choose a color per theme.

### i18n

`fr-FR` is the source of truth and the default locale, `en-GB` is the other supported locale. All user-facing strings go through `useTranslations()`. Never hardcode copy in components. `useFormatter()` for numbers and dates.

Update both `fr-FR` and `en-GB`.

### Prices

A price is integer cents next to its currency (`Price` of `@repo/models/I18n`), stored as two columns (`priceCents` + `priceCurrency`, the `Currency` database enum). Display it with `PriceDisplay`.

### Data Fetching

`apiClientQuery` for oRPC + React Query. `createServerFn` for server-only logic (auth/i18n/theme preferences cookies).

The web app forwards every `/api/**` request to `apps/api`. Its own server endpoints live under `/server/`.

Every page lives under `/user` and is private: `routes/user/route.tsx` redirects to `/auth/sign-in` when signed out, and exposes `auth` in the route context.

### Testing (Frontend)

Vitest + `@testing-library/react` (Playwright, Chromium headless). Storybook tests via `@storybook/addon-vitest`, stories alongside components.

```bash
cd apps/web && bun run test
```

Query by role and accessible name. Same Arrange-Act-Assert comments as everywhere else.

```typescript
Foo.test("should do something", async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const button = await canvas.findByRole("button")

    // Act - When
    await userEvent.click(button)

    // Assert - Then
    await expect(args.onAction).toHaveBeenCalledWith("expected-value")
})
```

## Backend Conventions (`apps/api`)

### Endpoint Structure

Each endpoint is 3 files in `src/routes/<domain>/<domain.action>/`: `*.contract.ts` (HTTP contract), `*.router.ts` (handler), `*.test.ts`.

The contract `description` is one short sentence in domain words: what the route does, and for whom. The schemas document the shape, and the tests document the errors and rules. So the description leaves out:

- Fields, formats and values: field names, `null` results, date formats, pagination, sorting and filters.
- Errors and rules: error codes, who may call it beyond "for whom", edge cases.
- How it works: third-party services, protocols, caching, randomness, side effects.

The caller is "the authenticated user", never "the current user" or "the signed-in user".

### File Structure

Code lives where its consumers are.

- `routes/<area>/`: endpoints, and the helpers only that route area uses (`routes/auth/`).
- `domain/<Entity>/`: queries and transitions used by 2 or more route areas, or by `_test/` or `tools/`, grouped by the `@repo/models` file of the entity they act on.
- `_test/`: test helpers used by 2 or more route areas.

A helper moves up to `domain/` when a second route area uses it, and moves down when one is left. Lint enforces the directions: a route area never imports another route area, and code outside `routes/` imports only the API router and contracts.

### Two surfaces: the administration app and the other services

The API answers two kinds of callers, which share no authentication and no route:

- The administration app calls the routes of `routes/router.ts`, with the session of a **User**.
- The other services call the routes of `routes/v1/`, under `/v1`, through their gateway. `X-Gateway-Secret` proves that a request comes from the gateway, which has already verified the caller and describes them in `X-User-Id`, `X-User-Roles` and `X-Association`. The web app never forwards `/v1`.

The [contract between the services](https://github.com/STUD-RP/api-gateway/blob/main/contracts/admin.openapi.yaml) belongs to another team, and is the only truth of `/v1`: paths, statuses, field names, and the errors as `application/problem+json`. A change of it starts with a pull request there.

- A route is named after its operation in the contract, and declares who may call it first: `v1Procedure.use(requireAccess("BUREAU", "STUDRP_ADMIN"))`.
- Its schemas and their mapping to the domain types live in the `*V1.ts` files of `@repo/models`. No V1 type reaches `domain/`.
- A write used by both surfaces has one implementation, in `domain/<Entity>/`. `modifiedBy` is `null` when the caller is not a User.

### Events

The services tell each other what happened with events, that the gateway delivers at least once and in any order.

- Published: the write in `domain/` calls `publishEvent` in its transaction. `PublishEventJob` sends it until the gateway accepts it, always with the same `id`.
- Received: `POST /v1/webhooks/events` verifies the signature, records the `id` in `EventReceived` to recognise a duplicate, and dispatches `HandleEventJob`. To handle a type, add its handler to `EVENT_HANDLERS` (`domain/Event/eventHandlers.ts`). The handler writes in the transaction it receives, so an event is handled once. An event may identify a student, so never store or log its data as a whole.

### Database (Kysely)

Types are generated (`bun run database:codegen`).

Schema changes go through a migration (`bun run database:migrate:make -- migration_name`, which also lists it in `migrations/_migrations.ts`). The API runs the pending ones when it starts, before it listens.

A migration stays compatible with the previously released version: a release that fails is rolled back to it, on the migrated database. Add tables, and columns that are nullable or have a default. Remove or rename in a later release, once no released version reads or writes the old name.

- Avoid raw SQL. Use the expression builder, which stays type-checked against the schema:

    ```ts
    // BAD
    .select(sql<number>`coalesce(max("Package"."position"), -1)`.as("maxPosition"))

    // GOOD
    .select((expression) => {
      return expression.fn
        .coalesce(expression.fn.max("Package.position"), expression.val(-1))
        .as("maxPosition")
    })
    ```

- `jsonArrayFrom(...)` / `jsonObjectFrom(...)` for nested data: one query, never N+1.
- No aliases with acronyms or abbreviations, use full table names.
- Performance-first: prefer one statement over multiple round-trips (batch inserts, parallel data + count queries).
- Read the outcome of a write from the rows it returns, never from a caught database error. An insert uses `onConflict(...).doNothing()` with `returning`. An update puts its guard in the `where` (a `not exists` on the conflicting row) with `returning`. No row back means the write was refused, and the handler throws the `ORPCError`.
- Row locks, from the default to the special cases:
    - `.forNoKeyUpdate()`: the default, to update a row.
    - `.forUpdate()`: only to delete a row or change a unique column. It also blocks inserts that reference the row.
    - `.forKeyShare()`: to read a row that must not be deleted before the commit.
    - `.forShare()`: to read a row that must not change before the commit.
- Kysely docs: <https://kysely.dev/llms-full.txt>

### Entity History

Every mutation of an entity that has a history records who changed which field, and from what to what.

- The mutation and its history share one transaction, so neither exists without the other.
- Read the old values in that transaction, under the row lock of the update.
- The recorded fields are one typed list, and a new column joins it with its label and its display. Never record a secret.
- Renaming or removing a recorded field migrates its history rows too.

### Errors

Throw `ORPCError` with a semantic code, never return an error-shaped success. Handlers use `UNAUTHORIZED`, `FORBIDDEN`, `BAD_REQUEST`, `NOT_FOUND`, `CONFLICT`.

API messages are for developers, never for users. The frontend discriminates on the code and machine-readable `data`, then renders its own translated copy.

Messages and `data` never carry stack traces, SQL, third-party responses or secrets. Unexpected errors are logged server-side and reach the client as a bare `INTERNAL_SERVER_ERROR`.

### External Services

Third-party SDKs are wrapped behind a client in `tools/`. Do not import the vendor SDK from routers. Wrapper has a matching fake used by tests.

### Queue

Class-based jobs in `src/jobs/`, listed in `_jobs.ts`, dispatched with `Job.dispatch(payload)`, saved in PostgreSQL. Anything slow, retryable, or third-party belongs in a job, not in a request handler.

```typescript
export class ExampleJob extends Job<ExampleJobPayload> {
    static override options = { name: "ExampleJob", maxRetries: 3 } satisfies JobOptions
    async execute(): Promise<void> {}
}
```

A failed or timed-out job runs again, so `execute` is idempotent: a retry after a partial run ends in the same state, and a third-party call carries an idempotency key.

A job that follows from a write is dispatched in the transaction of that write, so a rollback drops the job, and a commit never loses it:

```typescript
await ExampleJob.dispatch(payload).with(queueAdapter(transaction))
```

Tests assert on the dispatched jobs with `QueueManager.fake()` (`fake.assertPushed(ExampleJob, ...)`). It does not see a job dispatched in a transaction. Those tests run the saved jobs with `runQueuedJobsTest()`, then assert on what the fake of the third-party service recorded.

### Testing (Backend)

`bun:test` + `node:assert/strict`. Real PostgreSQL via testcontainers.

```bash
cd apps/api && bun run test
```

```typescript
it('should return "UNAUTHORIZED" when no authorization header', async () => {
    // Arrange - Given
    const input: ApiInputs["auth"]["get"] = { headers: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.auth.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
})
```

#### Key Rules

- Drive tests through the public API (`call(apiRouter.x.y, ...)`). Use `_test/` helpers only when no route exists.
- Verify mutations by reading them back through a get route, not from the mutation's return value.
- Multi-user tests for anything authorization-related (alice/bob pattern).
- Assert on the calls a fake recorded, including that nothing was called when it shouldn't be.

### Commands

`src/main.ts` is the one entry point of the API, and lists every command. The production image holds only the compiled executable, so nothing is found on disk at runtime: import every module by a constant path, and list what a folder holds in a module (`_jobs.ts`, `_migrations.ts`).

## Accounts

Nobody signs up on their own. The accounts live in Keycloak, which owns the passwords and sends the invitations. `User` is the local profile of an account, with the same `id`. Each sign-in and each refresh of a session copies its name, email, role and associations from Keycloak, so a right given only in the local database does not last.

A super administrator invites the administrators of associations. Only the operator of Keycloak names a super administrator. The users of the seed (`bun run database:seed`) have no account in Keycloak, so nobody signs in as one of them.

## Not yet in place

Cron, rate limiting and telemetry follow the structure of Fusey (`cron/`, `tools/rateLimiter/`, `tools/telemetry/`) when added. Rate limiting plugs into `publicProcedure` and `authenticatedProcedure` of `apps/api/src/oRPC.ts`.

`cron/_cron.ts` lists every cron once, with its schedule, and a test fails when a file of `cron/` is missing from it. A `cron <name>` command of `apps/api/src/main.ts` runs one by hand (`commands/cron.ts`).
