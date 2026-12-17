# DARTS Automation Playwright

DARTS automation written using Playwright with TypeScript.

This framework supersedes the old Selenium/Java framework as of 21/02/2025.
Old framework to be archived: https://github.com/hmcts/darts-automation

To use this repo you will need Node.js 20 or 22 and the Yarn version pinned in
`package.json` (currently Yarn 4.18.0). Use `.nvmrc` for the recommended Node version.

I recommend using a version manager such as [NVM](https://github.com/nvm-sh/nvm?tab=readme-ov-file#installing-and-updating) to manage node.js versions.

```
# using nvm
nvm install
nvm use
# check node version
node -v
```

To install `yarn`

```
# using corepack
corepack enable
# Corepack selects the Yarn version pinned in package.json
yarn install
# check yarn version
yarn --version
```

## Developing and running tests locally

### Standalone Playwright tests

The current parallel-execution trial has **100 tests**: 50 copies of each journey,
numbered `CS_001`–`CS_050` and `TR_001`–`TR_050`. Each copy uses independent
fixture-generated data; these repetitions do not add business coverage.

The standalone suite contains exactly two UI journeys:

| Scenario | Behaviour |
| --- | --- |
| `CS_001` | Create an independent case/hearing through API setup, find the case through the UI and open its hearing. |
| `TR_001` | Prepare a separate hearing with sample audio, submit a Sentencing Remarks / Overnight transcript request through the UI, and verify Awaiting Authorisation. |

Both use the existing `AUTOMATION` account; the current configuration allows four parallel workers.
The legacy Cucumber tests under `features/` and `src/` remain separate.

```sh
yarn playwright install chromium
yarn typecheck:e2e
yarn test:e2e --list
yarn test:e2e
yarn test:e2e --grep 'CS_001:'
yarn test:e2e --grep 'TR_001:'
```

Use the Playwright editor run button or these Yarn commands. The configuration is
`e2e/playwright.config.ts`. It loads ignored `e2e/.env` if present and preserves
injected environment variables, so Jenkins does not require a local env file.

Supply matching API-owned dev PR portal/API URLs, automation browser credentials,
the four API authentication variables and, for TR_001, the inbound audio container
SAS. The account needs courthouse access and request permissions. See the
[E2E guide](e2e/doc/README.md#authentication-and-environment) for the complete
variable/Key Vault mapping, target restrictions and authentication lifecycle.

Tests retain independent data; scoped cleanup is unavailable. Do not use shared
bulk cleanup. Credential entry is excluded from traces, temporary auth states are
removed on normal teardown, and failure traces are retained in `e2e/test-results`.
The terminal and HTML reporters run together. View the report with
`yarn playwright show-report e2e/playwright-report`. Set `metadata.logLevel` to
`DEBUG` in the config for detailed logging; the default is `INFO`.

Specs import the composed `test` and `expect` from `e2e/support/test-context.ts`;
`e2e/fixtures/` contains the individual authentication, services, pages/flows and
data-preparation definitions. This organisation does not change fixture lifetimes.

The [E2E guide](e2e/doc/README.md) describes the existing fixtures, domain services,
flows, pages/components, data isolation, two-shard commands and agent authoring
instructions. Business GWT and source Cucumber references are recorded in each spec.

### Prereqs

To develop tests locally, first you need to ensure the following

- you are connected to [HMCTS VPN](https://portal.platform.hmcts.net/)
- you have the Azure CLI and `jq` installed
  - [install Azure CLI with homebrew](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli-macos#install-with-homebrew)
  - `brew install jq`
- you have set the required secrets in your terminal by running `source ./bin/secrets-stg.sh`
- run `yarn install`

### Commands

After that there are various `yarn` commands and combinations that can be used to run the tests.

- `yarn test <options>` - headless browser, no debugging
- `yarn browser <options>` - same as yarn test, but shows the browser
- `yarn debug <options>` - runs playwright debugging, allowing you to step through the code
- `yarn video <options>` - same as yarn test with video recoding of the tests

You can set the `<options>` for the command depending on what you want to run.

- `features/portal/DARTS_Portal.feature` - specify single feature file
- `features/portal/*.feature` - specify multiple feature files using wildcards
- `-- --tags @smoketest` - specify a tag to run, uses [Cucumber Tag expressions](https://cucumber.io/docs/cucumber/api/#tag-expressions)

Note, that Cucumber is configured with the following tag expression by default, meaning that no features/scenarios with those tags will be run.

```
(not @broken and not @obsolete and not @TODO and not @review)
```

## Debugging Features

There are various way to debug features, firstly using the `yarn debug` command above which will enable you to step through the code and see what playwright is doing within the browser.

### Traces

Playwright can record and view traces and includes a [Trace viewer](https://playwright.dev/docs/trace-viewer) tool.

Traces are automatically recorded for all scenarios which failed and the generated ZIP files can be found in the `traces` directory.

You can view a trace (ZIP) in the Trace viewer using the following command, which shows every step through the tests and the locators/actions used.

```
yarn playwright show-trace traces/<trace_name>.zip
```

Note: the `traces` directory can safely be deleted and it will be re-created when the next trace is generated.

### Generating locators

[Locators](https://playwright.dev/docs/locators) represent a way to find an element on the page and are a Playwright fundamental.

If you would like to generate locators you can do so by [running Codegen](https://playwright.dev/docs/codegen#running-codegen), which brings up the playwright debugger and lets you browse any website and generate locators for use in tests.

### Database

Some steps run queries against the staging database, these can be debugged by setting the `DEBUG_DATABASE` environment variable to `true`, for example. This will output to the console showing the queries and inputs.

```
DEBUG_DATABASE=true yarn test -- --tags @tag-with-db-steps
```

### Jenkins

If tests fail on Jenkins runs then traces and videos will be recorded and saved as artifacts on the build. Generally, I would recommend the following when assessing a failing test.

1. Check the "Cucumber Test Report" for the build, filtering to failed.
1. See the step that failed and determine if it could have been related to a known issue.
1. If the failure is within a portal/admin portal feature:
   1. Download the trace ZIP and use the Trace viewer to assess the failure.
1. If the failure is a SOAP/JSON API step:
   1. View the console log to see the error.
   1. Crosscheck app insights for staging for any related errors.
1. Run the feature locally, if it passes then it could be some flakiness on Jenkins, this is expected to some degree.
   1. Assess if the flakiness could be improved.
1. If the feature fails locally, make any changes required to fix it and create a PR.
1. Once the PR is merged run the tests on Jenkins and cross your fingers.

## Which tests run when

[Nightly](https://sds-build.hmcts.net/job/HMCTS_Nightly/job/darts-automation-playwright/job/master/)

- configured by `Jenkinsfile_nightly`
- `@smoketest`, `@regression` and `@end2end` tags are run
- daily first thing in the morning
- tests against the staging environments
- can be triggered to run anytime within Jenkins

[PR / master branch](https://sds-build.hmcts.net/job/HMCTS/job/darts-automation-playwright/job/master/)

- configured by `Jenkinsfile_CNP`
- `@smoketest` tag is run
- tests against the staging environments
- can be triggered to run anytime within Jenkins

### INCLUDE_TAGS parameter

To run the build with specific tags, choose the "Build with parameters" option and specify the tag expression to use.

## Browser selection

By default we will use chromium. You can define an environment variable called BROWSER and
set the name of the browser. Available options: chromium, firefox, webkit

On Linux and Mac you can write:

`BROWSER=firefox yarn test` runs all tests using Firefox

On Windows you need to write (this is untested)

```
set BROWSER=firefox
yarn test
```
