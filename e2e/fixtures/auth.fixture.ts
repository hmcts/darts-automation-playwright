import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test as base } from '@playwright/test';
import { AuthUser, type AuthOptions, readBrowserAccount } from '../setup/users';
import { createLogger } from '../support/logger';

const execFileAsync = promisify(execFile);
const log = createLogger('auth');

/** Creates a worker/user/run-specific path so concurrent sessions cannot overwrite it. */
function storageStatePath(user: AuthUser, workerIndex: number): string {
  return fileURLToPath(
    new URL(`../.auth/${user}-${workerIndex}-${randomUUID()}.json`, import.meta.url),
  );
}

/**
 * Converts the login runner's safe sentinel into an actionable error.
 * Never propagate raw child-process output, which may contain transport details.
 */
function authenticationFailure(error: unknown, user: AuthUser): Error {
  const stderr =
    typeof error === 'object' &&
    error !== null &&
    'stderr' in error &&
    typeof error.stderr === 'string'
      ? error.stderr
      : '';
  // Node warnings may precede the runner's safe sentinel on stderr.
  const codes = stderr.trim().split(/\r?\n/);
  if (codes.includes('DARTS_AUTH_ACCOUNT_ACTION_REQUIRED')) {
    return new Error(
      `The ${user} account requires security registration or MFA. Ask the account owner for an account suitable for unattended testing.`,
    );
  }
  if (codes.includes('DARTS_AUTH_REJECTED')) {
    return new Error(
      `The identity provider rejected the ${user} account. Check its credentials and identity configuration.`,
    );
  }
  return new Error(
    `Authentication failed for ${user}. Check portal connectivity, account access and login route.`,
  );
}

/**
 * Captures fresh login state in a separate process without Playwright Test recording.
 * The runner writes the state file and closes its browser; the worker owns removal.
 * Credentials are inherited through the environment, never passed as CLI arguments.
 */
async function captureAuthentication(
  user: AuthUser,
  storageState: string,
  browserName: string,
): Promise<string> {
  log.debug(`Starting fresh ${user} authentication in a separate process`);
  try {
    await execFileAsync(
      process.execPath,
      [
        '--import',
        'tsx',
        fileURLToPath(new URL('../setup/auth-runner.ts', import.meta.url)),
        user,
        storageState,
        browserName,
      ],
      { timeout: 55_000 },
    );
  } catch (error: unknown) {
    throw authenticationFailure(error, user);
  }
  log.debug('Fresh authentication completed; storage state ready');
  return storageState;
}

interface AuthWorkerFixtures extends AuthOptions {
  /** Storage-state path for the account selected by this worker's authUser option. */
  authenticatedStorageState: string;
  /** Caches one login promise per user and removes all worker-owned files on teardown. */
  authStateFor: (user: AuthUser) => Promise<string>;
}

/**
 * Supplies worker-scoped authentication and test-scoped storage-state selection.
 * Each worker/user signs in once through an untraced child process; temporary
 * state files are removed on normal worker teardown. Browser contexts stay
 * isolated per test. Specs consume this through the shared support/test-context.ts entry.
 */
export const test = base.extend<{ storageState: string }, AuthWorkerFixtures>({
  authUser: [AuthUser.AUTOMATION, { scope: 'worker', option: true }],
  authStateFor: [
    async ({ browserName }, use, workerInfo) => {
      // Cache in-flight logins too, so concurrent requests share one capture.
      const states = new Map<AuthUser, Promise<string>>();
      const paths: string[] = [];
      const capture = async (user: AuthUser): Promise<string> => {
        readBrowserAccount(user);
        const path = storageStatePath(user, workerInfo.workerIndex);
        // Track the file before login so failed/partial captures are also cleaned up.
        paths.push(path);
        return captureAuthentication(user, path, browserName);
      };
      try {
        await use((user) => {
          let state = states.get(user);
          if (!state) {
            state = capture(user);
            states.set(user, state);
          }
          return state;
        });
      } finally {
        // Let pending captures finish before deleting any files they might create.
        await Promise.allSettled(states.values());
        await Promise.all(paths.map((path) => rm(path, { force: true })));
        log.debug('Temporary storage states removed');
      }
    },
    { scope: 'worker', timeout: 60_000 },
  ],
  authenticatedStorageState: [
    async ({ authStateFor, authUser }, use) => {
      await use(await authStateFor(authUser));
    },
    { scope: 'worker', timeout: 60_000 },
  ],
  storageState: async ({ authenticatedStorageState }, use) => {
    await use(authenticatedStorageState);
  },
});
