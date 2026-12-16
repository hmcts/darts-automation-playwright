import { test as base, type TestInfo } from '@playwright/test';
import { CaseSearchPage } from '../pages/cases/case-search.page';
import { CasePage } from '../pages/cases/case.page';
import { HearingPage } from '../pages/cases/hearing.page';
import { TranscriptRequestPage } from '../pages/transcripts/request.page';
import { TranscriptConfirmationPage } from '../pages/transcripts/confirm-request.page';
import { TranscriptSubmittedPage } from '../pages/transcripts/submitted-request.page';
import { TranscriptRequestFlow } from '../flows/transcript-request.flow';

/** Preserves IDs from completed submissions even if a later UI assertion fails. */
async function attachSubmittedRequests(
  flow: TranscriptRequestFlow,
  testInfo: TestInfo,
): Promise<void> {
  for (const request of flow.submittedRequests) {
    await testInfo.attach('created-transcript-request', {
      body: JSON.stringify(request),
      contentType: 'application/json',
    });
  }
}

/**
 * Supplies test-scoped page objects and UI flows on the test's browser page.
 * Fixtures are created on demand. The transcript flow records created request
 * identifiers as report attachments during teardown, including after a failure.
 * Specs import the composed test from support/test-context.ts rather than this module.
 */
export const test = base.extend<{
  /** Search screen and its fluent criteria component; does not navigate on creation. */
  caseSearch: CaseSearchPage;
  /** Case details and navigation to a hearing belonging to that case. */
  casePage: CasePage;
  /** Hearing details, events and transcript list/actions. */
  hearingPage: HearingPage;
  /** Transcript type/urgency selection and available-audio checks. */
  transcriptRequest: TranscriptRequestPage;
  /** Request summary, judge-authorisation confirmation and submission. */
  transcriptConfirmation: TranscriptConfirmationPage;
  /** Submission confirmation and navigation back to the hearing. */
  transcriptSubmitted: TranscriptSubmittedPage;
  /** Coordinates request screens and attaches submitted IDs during fixture teardown. */
  transcriptRequestFlow: TranscriptRequestFlow;
}>({
  caseSearch: async ({ page }, use) => {
    await use(new CaseSearchPage(page));
  },
  casePage: async ({ page }, use) => {
    await use(new CasePage(page));
  },
  hearingPage: async ({ page }, use) => {
    await use(new HearingPage(page));
  },
  transcriptRequest: async ({ page }, use) => {
    await use(new TranscriptRequestPage(page));
  },
  transcriptConfirmation: async ({ page }, use) => {
    await use(new TranscriptConfirmationPage(page));
  },
  transcriptSubmitted: async ({ page }, use) => {
    await use(new TranscriptSubmittedPage(page));
  },
  transcriptRequestFlow: async (
    { casePage, hearingPage, transcriptRequest, transcriptConfirmation, transcriptSubmitted },
    use,
    testInfo,
  ) => {
    const flow = new TranscriptRequestFlow(
      casePage,
      hearingPage,
      transcriptRequest,
      transcriptConfirmation,
      transcriptSubmitted,
    );
    try {
      await use(flow);
    } finally {
      // Keep created IDs even when a later UI check fails, without reporting code in the spec.
      await attachSubmittedRequests(flow, testInfo);
    }
  },
});
