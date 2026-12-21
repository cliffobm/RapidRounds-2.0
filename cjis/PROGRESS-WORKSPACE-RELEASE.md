# Progress workspace review release

The Progress overview shows one next action, up to three topic-pattern previews and up to three recent dated results. It does not contain filters, the full review catalog or import/export controls.

## Destinations

- `/progress`: Overview. A due recheck takes precedence; otherwise recent unfinished work, saved-review recovery, an eligible focused review or a five-question mixed round is offered. Existing evidence and scoring rules are retained.
- `/progress/topics`: detailed topic/NCJMM patterns and their evidence. Insufficient evidence remains explicit; no blended competency score is introduced.
- `/progress/history`: complete loaded result cards, comparisons, filters and unfinished activities. Older patient encounters retain their saved identifiers and have correctly labelled links to `/case-room/encounters`.
- `/practice/review`: focused review plans, existing saved reviews and delayed rechecks. Linked from Practice and the overview.
- `/settings/data`: saving/recovery controls, explicit ownership confirmation before importing unassigned browser history, and the existing complete progress export. Linked from Settings.

Compact saving status remains on the learning pages. Offline, device-only and conflicting-work states retain a visible explanation or action link. Full resolution and backup controls are available in Your data; choosing a copy remains an explicit user action.

## Records and boundaries

A lazily loaded, owner-keyed records provider is shared while navigating between these related destinations. Loading earlier account history in one view keeps the same loaded record set in the others. Leaving this workspace releases its subscriptions; returning refreshes the existing recent-cache view. The prior 200-attempt browser cache, optional account-history pagination, export format, immutable attempts and cloud/recovery fields are unchanged.

Progress workspace links load their destination on selection rather than background prefetch. Client navigation still retains the shared record set. Repeated page switches assert both the destination URL and the rendered page.

Owner checks, request cancellation and final pre-download owner assertions remain in the extracted paging/export logic. Late responses for a previous account cannot enter the next account's view. No database migration, auth-provider change or storage-format rewrite is required.

Publish only to the existing shared review Preview. Keep main and production unchanged, both challenge-storage flags false, and the established invitation/cloud-learning configuration intact.

## Executed verification

67 focused unit/component checks passed, including export recovery, account isolation, shared history across destinations, compact saving warnings, bounded previews and recheck priority/timing. No-emit TypeScript and a local Next build passed. Four complete browser journeys passed at 320px, 390px light/dark and desktop widths, including all new destinations, accessibility, a real export download and unchanged saved history. Screenshots were inspected. Complete CI and hosted publication evidence must be recorded in the release PR after execution.
