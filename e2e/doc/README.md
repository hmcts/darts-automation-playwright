# DARTS Playwright journeys

The current parallel-execution trial contains 50 copies of each of the two
business journeys below: `CS_001`–`CS_050` and `TR_001`–`TR_050` (100 tests).
Each copy receives independent fixture-generated data; repetitions add execution
volume, not new business coverage. The original journey definitions are:

| Scenario | Journey mapping | Cucumber reference |
| --- | --- | --- |
| `CS_001` — Find a case and open its hearing | MF02 / C-US007 | `features/portal/DARTS_Case_Search.feature`: “Simple and Advanced Case Search” and “Case details and Hearing details”. |
| `TR_001` — Submit a Sentencing Remarks transcript request | Submission part of MF04 / C-US014 | `features/endtoend/DARTS_End_to_End_Transcriber.feature`: “Transcriber - TranscriptionType - Sentencing Remarks - Audio requestType -Download”. |

Journey mappings identify the intended business segments. These tests do not
cover every variation in their source Cucumber scenarios. TR_001 stops at
submission and Awaiting Authorisation; it does not approve, claim, download audio
or fulfil the request. It selects Sentencing Remarks / Overnight, with no manual
time-interval selection. The GWT and screen routes live in the specs.

The legacy Cucumber suite under `features/` and `src/` is separate and unchanged.

## Design and folders

```text
e2e/
  setup/          user profiles, login, auth capture and API settings
  support/        shared test-context.ts entry point and INFO/DEBUG logging
  fixtures/       individual capabilities composed by the shared entry point
    auth.fixture.ts      worker/user authentication and storage-state selection
    services.fixture.ts  test-scoped API client and domain services
    pages.fixture.ts     test-scoped page objects and UI flows
    data.fixture.ts      test-scoped case/hearing/audio preparation
  data/
    models/       case/audio/search/request types and interfaces
    factories/    unique case data and audio metadata generation
  services/       case, courthouse and audio setup; authenticated API transport
  pages/
    cases/        search, case details and hearing details screens
    transcripts/  request options, confirmation and submitted screens
  components/     fluent case-search component and date picker
  flows/          UI journeys between screens and intermediate checks
  tests/
    cases/        cs_001-find-case-and-hearing.spec.ts
    transcripts/  tr_001-submit-transcript-request.spec.ts
  doc/            this guide and source journey PDF
  .auth/          ignored temporary storage states
```

`data/models/` defines data shapes without browser interactions or API calls.
Search criteria and returned results live together in `models/search.ts`.
`data/factories/` contains functions such as `newCaseData()` and `planAudio()`
that generate values using those models. Fixtures coordinate their use with
services to create the actual test data.

Keep one page object per screen. Initialise locator references in constructors,
place actions above grouped expectations, and put non-trivial dynamic row filtering
in named helpers. Components own forms and reusable controls. Flows coordinate
screens; specs call flows and assert final business outcomes. Keep the existing
composition pattern rather than introducing a base page for generic wrappers.

`CaseSearchPage.form` is a single `CaseSearchComponent` in
`components/case-search-component.ts`. It holds criteria, locator references and
form interactions together. `withCriteria(criteria)` only stores a copy of the
data object and returns the same instance. `build()` calls private `apply...()`
methods to reset and populate the relevant controls, then returns the component.
It does not submit the search.

`search()` submits, waits for the displayed results and returns a typed
`{ cases: CaseSearchResult[] }` object. Values reflect the visible table rows on
the current page, with courtrooms, judges and defendants kept as displayed text.
No matches returns an empty cases array. Search-result assertions belong in the
flow. Each new criteria object replaces the previous one; there is no separate
refine mode or builder-state flag. The date picker remains a reusable control.
Opening search waits for courthouse reference data before form interaction.

## Test entry point and fixture definitions

Every journey spec imports `test` (and `expect` when needed) from
`../../support/test-context`. This module composes authentication and the data fixture
bundle, which includes its service and page dependencies, and adds scenario logging.
The files under `fixtures/` define those individual capabilities. They are internal
building blocks; specs use the shared entry point rather than importing one bundle.

This separation describes organisation, not execution scope. Authentication is
worker-scoped and reused for that worker/user. Services, pages, flows and prepared
data are test-scoped and created only when requested directly or as a dependency.
Scenario logging is automatic for every test.

## Authentication and environment

Both specs explicitly select `AuthUser.AUTOMATION` for Requester actions. This is
the existing automation identity, not proof of least-privilege Requester access.
Other profiles remain defined in `setup/users.ts` but these tests do not need
their credentials.

Each worker logs in afresh once per selected user through a separate process,
without Playwright Test credential-entry recording. Storage state is saved with
owner-only permissions under ignored `.auth/`, reused within that worker and
removed on normal teardown. Each test receives a fresh browser context. Separate
contexts isolate cookies and local storage, not server-side account state.
Interactive MFA/security registration is unsupported for unattended runs.

Create ignored `e2e/.env` locally, or inject variables into the process in CI.
The config loads this file relative to itself; existing environment variables win.
A missing file is permitted, so Jenkins does not need one. Never commit populated
environment files or authentication state.

| Variable | Purpose / staging Key Vault secret |
| --- | --- |
| `DARTS_PORTAL` | Explicit deployed API-owned PR portal origin. |
| `DARTS_API` | Matching API-owned PR API origin. |
| `AUTOMATION_USERNAME` | `AutomationTestUserName` |
| `AUTOMATION_PASSWORD` | `AutomationTestPassword` |
| `AAD_B2C_ROPC_CLIENT_ID` | `AzureAdB2CFuncTestROPCClientId` |
| `AAD_B2C_ROPC_CLIENT_SECRET` | `AzureAdB2CFuncTestROPCClientSecret` |
| `AZURE_AD_FUNCTIONAL_TEST_GLOBAL_USERNAME` | `AzureAdB2CFuncTestROPCGlobalUsername` |
| `AZURE_AD_FUNCTIONAL_TEST_GLOBAL_PASSWORD` | `AzureAdB2CFuncTestROPCGlobalPassword` |
| `E2E_AUDIO_INBOUND_SAS_URL` | TR_001 only: target API inbound container SAS; `DartsInboundStorageSasUrl`. |
| `E2E_DATA_COURTHOUSE` | Optional API courthouse name; defaults to `HARROW CROWN COURT`. |
| `E2E_LOGIN_ROUTE` | Optional automation login route; defaults to `external`. |

The suite consumes environment variables; it does not retrieve secrets from Key
Vault itself. The API setup identity is separate from the UI identity and needs
the appropriate global MID_TIER and CPP or XHIBIT roles. The UI identity needs
request permissions and access to the chosen courthouse. VPN access is normally
required.

Case creation is restricted to matching API-owned dev PR targets:

```text
DARTS_PORTAL=https://darts-portal-api-pr-<PR-number>.dev.platform.hmcts.net
DARTS_API=https://darts-api-pr-<PR-number>.dev.platform.hmcts.net
```

Changing the API URL does not retarget storage. The inbound SAS must identify the
container used by that API environment. Credentials, tokens and SAS URLs must not
be printed or attached to reports.

## Data preparation and parallel execution

Typed fixtures supply the test data. Focused domain services implement create/get
operations; the shared API client handles transport and authentication. Keep API
calls, status checks and response validation in those setup layers.

CS_001 uses `caseWithInterpreter` to create a unique case and courtroom, a hearing
through a hearing-start event, and an interpreter-use event. The automation
account has Translation QA permissions, which filter case-search results to
interpreter-used cases. The UI field labelled Case ID contains the case number;
the numeric API ID is used to verify navigation to the correct record.

TR_001 uses its own `hearingWithAudio`. Setup uploads
`src/testdata/sample1.mp2` under a unique blob UUID, registers its size, checksum,
hearing association and metadata, then polls for the linked audio. The UI flow
checks the available audio and labelled summary, submits the request, reads its
reference from the visible success panel and returns to the hearing. Submission
checks use the UI rather than asserting its API response. The fixture attaches created request identifiers during teardown.
The hearing's pending transcript rows do not display request IDs or links (links
appear for completed requests only). The final status check therefore matches the
single expected type on the test's unique hearing; the ID read from submission
confirmation is retained for diagnostics, not matched against that pending row.

There is no database connection, fixed cron wait or automated-task trigger in
these journeys; they do not retrieve or process audio for download/playback.

Tests use separate case numbers, courtrooms, message IDs and blob names. They can
run concurrently with the configured workers or on separate shards. Records and blobs are
retained because scoped cleanup is unavailable. Report attachments retain
non-secret identifiers, including for partial setup failures. Never use
`/functional-tests/clean` for per-test teardown: it deletes other runs' data.

## Running and diagnostics

Use the Yarn version pinned in `package.json`, install dependencies with
`yarn install`, then install Chromium with `yarn playwright install chromium`.

```sh
yarn typecheck:e2e
yarn lint
yarn test:e2e --list
yarn test:e2e
yarn test:e2e --grep 'CS_001:'
yarn test:e2e --grep 'TR_001:'
```

The current configuration uses four workers with fully parallel execution. The Playwright editor
run button uses the same configuration. Browsers close when execution completes;
debug/inspector mode can pause execution.

For CI distribution checks without login or data creation:

```sh
yarn test:e2e --list --shard=1/2
yarn test:e2e --list --shard=2/2
```

For this 100-test trial, the two shard commands each select 50 tests. Worker
concurrency is controlled separately from shard distribution. The external
darts-api Jenkins runner must inject matching URLs and the required credentials/
storage SAS on each shard. Runners that discover all of `e2e/tests` execute all
100 copies unless they apply an explicit filter.
Jenkins orchestration and merged reports live in the API repository.

Terminal list and HTML reporters are enabled together. The HTML report does not
open automatically. Traces are retained on failure under `e2e/test-results`.
Open the HTML report with `yarn playwright show-report e2e/playwright-report`.
Authenticated traces can contain application data; treat them accordingly.

Set `metadata.logLevel` in `e2e/playwright.config.ts`:

| Level | Output |
| --- | --- |
| `INFO` | Scenario start/result/duration; ready case, hearing and audio IDs; submitted request ID. |
| `DEBUG` | INFO plus authentication lifecycle, setup operation timing/status and UI actions/checks. |

Logs include timestamps, scenario IDs, worker indexes and component names. Keep
logging in supporting layers through `support/logger.ts`. DEBUG means all
available safe logging, not raw protocol/payload logging. Do not log credentials,
SAS URLs, token responses, request bodies, environment dumps or raw errors.

## Agent instructions for E2E journey specs

These instructions apply to agents creating or updating the standalone tests in
`e2e/`. They are authoring guidance and must not be copied into test descriptions.

- Write Background and Given / When / Then descriptions for Business Analysts: describe business state, user actions, and observable outcomes without API, fixture, storage, or other implementation details.
- Give each scenario a unique business-area ID (`CS_001:`, `TR_001:`, etc.) in its title and filename; use the same ID in its Scenario description. Use concise AAA labels without explanatory commentary. Do not use `test.step` or add tags to these specs.
- A separate Arrange block is optional. If a fixture already establishes the Given state through API setup, use `// Arrange / Act` and start the UI journey.
- If a scenario needs its own Given-stage preparation, use a separate `// Arrange` block for scenario-specific values or UI actions that establish that state. Keep API calls and response validation in supporting fixtures/services.
- Keep intermediate navigation checks in flows/pages and final journey assertions in the spec. Keep report attachments in fixtures, not in business specs.
- Give each page object one screen. Use components for reusable forms, navigation and panels within a screen. Put journeys between screens in flows; do not combine a whole workflow into a page object.
- Initialise locator references in constructors, keep dynamic row filtering in named helpers, and place actions before grouped expectations. Avoid extracting every one-line assertion into its own method.
- Order builder-style component methods after the constructor as miscellaneous helpers, `with...`, private `apply...`, `build`, `search`/`searchNoResults` where needed, then grouped `expect...` methods.
- Put each screen in the Route description on a separate line. Do not add Coverage boundary blocks.
- Keep logs in supporting layers via the shared logger. Default to INFO and use DEBUG for detailed local diagnostics. Do not log secrets, payloads or raw errors.
- Keep agent instructions out of test comments and business scenario descriptions.
- Keep scenario-specific Background, Given / When / Then and Route descriptions in the spec, rather than duplicating them in this guide. Use `test.fixme` for scoped scenarios until their independent setup and UI assertions are implemented.

## Completed example

The example uses the existing case-search flow. Its intermediate results and case
checks belong in the flow; the spec asserts the final hearing outcome. Arrange is
optional when a fixture already supplies the Given state. Use a separate Arrange
block when the scenario itself establishes additional Given-stage data or actions.

```ts
import { test } from '../../support/test-context';
import { AuthUser } from '../../setup/users';
import { findCaseAndOpenHearing } from '../../flows/case-search.flow';

test.use({ authUser: AuthUser.AUTOMATION });

test('CS_001: The Requester can find a case and open its hearing', async ({
  caseSearch,
  casePage,
  hearingPage,
  caseWithInterpreter: createdCase,
}) => {
  /**
   * Scenario: CS_001: The Requester can find a case and open its hearing.
   *
   * Background
   * - The Requester is signed in and has access to the courthouse.
   *
   * Given
   * - A case with a hearing is available to the Requester.
   *
   * When
   * - The Requester searches for the exact case ID.
   * - The Requester opens the matching case and its hearing.
   *
   * Then
   * - The result shows the expected case ID, courthouse, courtroom and defendant.
   * - The case and hearing details match the selected case.
   * - The hearing shows the expected courthouse, courtroom and hearing-start event.
   *
   * Route
   *   Case search
   *   -> Case details
   *   -> Hearing details
   *
   * References: features/portal/DARTS_Case_Search.feature
   *             Scenario: Simple and Advanced Case Search
   *             Scenario: Case details and Hearing details
   *
   */

  // Arrange / Act
  await findCaseAndOpenHearing(caseSearch, casePage, createdCase);

  // Assert
  await hearingPage.expectHearing(createdCase.id, createdCase.hearingId);
  await hearingPage.expectDetails(createdCase);
  await hearingPage.expectEvent(`PW case-search setup ${createdCase.number}`);
});
```

## Naming and future changes

Use business-area IDs: `CS` for cases and `TR` for transcripts. Use the uppercase
ID in the title and Scenario comment, and lowercase in the filename. Each screen
in the Route goes on a separate line; source Cucumber feature/scenario references
go below the Route. Do not add tags or a second journey-label scheme.

Allocate the next unused ID within its area; do not renumber or reuse retired
scenario IDs. The removed trial scenarios retain their history in Git. Add new
coverage only when requested, using the same fixtures/services/pages/components/
flows design and reading the portal template for accessible locators or generic
HTML IDs. Keep selectors out of specs and avoid fixed sleeps or submission retries.

After a change, run typecheck, lint and test discovery. For live validation use an
explicit matching PR environment and record the target, commit and results.
Distinguish static checks, test-body timings, authentication/setup overhead,
parallel-worker results and sharded Jenkins execution when reporting evidence.
