# QuickFix frontend refresh

## Baseline and scope

- [x] Inspect public routes, role layouts, API and session boundaries, forms, styles and build tooling. Keep the React, Router, Vite and TypeScript stack. Keep existing local photo and component stylesheet edits separate from booking draft work.
- [x] Build main at 3fc889a separately and capture nine routes at 1440 and 390 CSS pixels. The original phone header consumes 252–297 px, important actions sit low, and sample ratings and counts resemble live data. Desktop has unused space alongside text.
- [x] Review the local immersive study interface for type rhythm, lighting and mobile composition. Use home repair as the interaction model.
- [x] Compare working immersive, editorial and precision studies independently of production.
- [x] Implement the selected landing, shared navigation, marketplace, account and role workflows.
- [x] Check art direction, task completion and engineering quality. Repeat affected browser checks after fixes.
- [x] Build and test the isolated review gallery and proposed branch. Publish through a PR against main.

Local evidence lives under `.taste-skill/review`. Browser fixtures belong only to the review harness. Live backend writes and production deployment are outside scope.

## Direction review

All three isolated studies selected plumbing by pointer or keyboard at 1440 and 390 pixels. The following judgments compare prototypes, including expected production costs.

| Criterion | Immersive | Editorial | Precision |
| --- | --- | --- | --- |
| Originality | Navigable cutaway | Familiar trade index | Familiar search palette |
| Visual impact | Strongest focal point | Strong typography | Quiet |
| Product fit | Room to repair | Trade to service | Known job to provider |
| Usability | Direct exploration | Read then choose | Fast for repeat users |
| Accessibility | Needs equivalent text links | Strong reading order | Keyboard advantage |
| Responsive fit | Needs separate phone sizing | Easy stack | Compact at all widths |
| Implementation | Anchors on one image | Photo switching | Search and focus handling |
| Performance | Largest single image | Multiple photos | Lightest |
| Maintenance | Stable room coordinates | Ongoing photo curation | Uses catalog data |

Select Immersive for discovery with text alternatives, Editorial for type and process, Precision for search and booking lists. Use one responsive image, no canvas loop. Keep the comparison in the local gallery.

## Refinement log

1. Art direction. The initial light header overrode the night palette. Increase the header selector specificity, align its color with the house and make pin labels persistent on touch screens.
2. Product experience. Narrow review columns broke words and made typing difficult. Stack them, prevent split statuses, give the inbox Escape and focus return, keep drafts within an account and expose retries. Fix pending and admin text contrast.
3. Engineering. Measure the load transition and keep space for incoming rows to reduce movement. Validate the staged change separately from local photo customization.


## Validation

- The proposed tree passed npm run lint, npm run typecheck, npm run build and git diff --cached --check. This project has no separate automated test scripts.
- Chrome under Playwright checked nine routes across 11 viewports, including landscape, with no horizontal overflow, console errors or failed requests in the fixture survey. Axe reported no violations in the selected WCAG A/AA rules across 18 renders. The largest observed layout shift score in this survey was 0.074.
- The interaction checks covered navigation, focus, mobile reflow, reduced motion, all three room links, long content, filters, empty and retry states, auth validation, logout, favorites, messaging controls, booking and provider service creation, including draft restoration and clearing. Mutations used disposable responses. Public catalog reads against the local API confirmed 6 Electrical, 2 Plumbing and 3 Home Care results. The original Home Care query missed specific trades, so it now includes handyman work, painting, cleaning and gardening.
- Median largest contentful paint across five alternating cold local loads changed from 324 to 272 ms at 1440 and from 308 to 260 ms at 390. Resource bytes increased from 105,498 to 306,185 with responsive artwork, fonts and photography. Homepage shift increased from zero to 0.009 desktop and 0.047 mobile. These local measurements do not predict slow-network performance.
- The design-taste checker exhausted three rounds with 33 open findings and no waivers. They include fixed screen heights, alignment, copy, button styles, house label placement and a stricter contrast target. The labels intentionally extend beyond the pin circles. The gallery preserves the full report. The standalone performance checker also flagged its connectivity probe. The browser using the configured local API returned HTTP 200.
- Scope limits include other browser engines, manual screen reader use, live account changes, real AI responses, real-time message delivery and end-to-end verification of every admin operation. Drafts are in-memory for the current session and do not survive reload.
