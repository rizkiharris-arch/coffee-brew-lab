# V1.2 — final visual refinement and controlled preview

Review date: 3 December 2026. Base commit: `222634f5a45cde940b9d9279c5c0f1dd8263b06a`. Scope: presentation, focus clearance, regression evidence and preview diagnosis on `feature/v1.2-brew-calculator`. Production remains NO-GO.

## Changes

- The selected mode's result appears first in both DOM and visual reading order: water, coffee dose or ratio. Supporting values retain labels and appear beside one another when there is enough space.
- Calculator inputs/actions wrap into responsive columns; smaller margins/padding reduce height. Planned and actual result panels remain separate. All seven presets and all optional Bean Intelligence/scientific content remain available.
- Tools focus rings use a visible 2 px espresso outline with 2 px offset. The earlier scroll-margin correction is retained so keyboard focus clears the fixed bottom navigation.
- A confirmed 320 px / 200% text overflow came from the header status text. A Tools-only wrapping rule fixes its measured 332 px scroll width to 320 px. Other screens' CSS is unchanged.
- No formulas, storage schema, recipe values, metadata persistence, scientific claims/limitations, dependencies or CSP changes.

Changed implementation files: `brew-tools.css`, `brew-tools-ui.js`. Regression addition: `tests/brew-tools-ui.test.js`. This report is the fourth changed file.

## Before / after measurements

Actual headless Chromium rendering, device scale factor 1, mobile/touch context, root font 16 px. The same state was measured before and after: Calculate Coffee mode, 15 g, ratio 1:17, target 255 ml, actual 150 ml, Bean Intelligence collapsed. Height is the entire `.bt-card` bounding rectangle, including controls, help, results and transfer actions; it excludes the page heading, optional Bean panel and navigation. CSS pixels, measured after finite animations and two animation frames completed.

| Viewport | Before calculator | After calculator | Reduction | Page height before → after |
| --- | ---: | ---: | ---: | ---: |
| 360 × 800 | 1734.72 px | 1348.55 px | 386.17 px / 22.26% | 2277 → 1891 px |
| 390 × 844 | 1570.38 px | 1304.06 px | 266.31 px / 16.96% | 2074 → 1807 px |

The calculator remains scrollable; scientific limitations were not removed to reduce page height. Text enlargement and long scientific content deliberately increase document height.

## Verification

- **116/116 automated tests PASS**, zero failures or skips: all existing 115 tests plus one test covering mode-dependent primary reading order and preservation of supporting/actual values across mode changes and reset.
- Syntax checks PASS for all application JavaScript, test files and `tests/fixtures/v1-core.cjs`; `git diff --check` PASS.
- Real Chromium viewport screenshots: top/middle/bottom, expanded Bean Intelligence, H001, experiments, scientific context, references, expanded KB-001 and expanded bottom at **360×800 and 390×844** (20 core captures). Extra captures show water/ratio modes and 200% text.
- All three modes checked at 320/360/390 px. Seven presets retained. Primary value is first and larger, supporting values remain present. No page JavaScript errors.
- Active rendered text contrast in collapsed/expanded Tools and navigation: minimum **5.18:1**, zero failures against 4.5:1 normal / 3:1 large-text thresholds. This is a computed-color check, not a complete WCAG conformance audit.
- At 360/390 px, 59 keyboard focus positions and 59 scroll-to-control checks per width (collapsed plus expanded): zero obscured/unreachable controls. Nav remains fixed at viewport bottom; body clearance follows measured nav height.
- Additional 320/360/390 checks: 16 collapsed controls at 100% text, 39 controls with Bean Intelligence/one reference expanded at 200% text, per width; zero focus obstructions or scroll reachability failures. Focus-visible outline computed as solid 2 px. Inputs stack when space is insufficient.
- No horizontal overflow at 320/360/390 px, including 200% root text. No physical Android, TalkBack, OS font setting or mobile virtual-keyboard UAT is claimed.

Commands:

```sh
node --test --test-isolation=none --test-reporter=tap tests/*.test.js
for file in ./*.js tests/*.test.js tests/fixtures/v1-core.cjs; do node --check "$file" || exit; done
git diff --check
```

Screenshot/measurement/test artifacts are provided separately with the final review report; they are not runtime assets or journal data. Only synthetic values were entered.

## Faded screenshot and bottom navigation

The earlier faded frame was captured during the 180 ms `enter-view` opacity animation. Settled Tools/body/root opacity is 1, filters are none and no overlay is open. Current captures wait for animation completion. No global-opacity application fix is warranted.

Fixed navigation is attached to the viewport; a full-document image can therefore place it partway through that image. Current evidence uses viewport screenshots. The actual keyboard obstruction was corrected with scroll margins, rather than moving navigation within the document.

## HTTPS preview status and boundary

Configured personal Cloud portal (availability **not verified end to end**):

`https://158ad555fa04819188a1444df23934ca--3000--preview.chatgpt.site/`

- The dedicated allowlist-only server listens on **0.0.0.0:3000**, serving app assets, synthetic fixtures and the UAT guide. Local HTML/CSS/JavaScript routes return 200 and match source bytes. Workspace/private routes return 404. No uploads, directory listing or request logging.
- The Cloud environment reports a current running HTTP portal for port 3000. Thus the app listener and portal registration exist.
- The worker's inherited outbound proxy rejects the HTTPS **CONNECT tunnel with 403 before TLS and before any application HTTP response**. Restricted network policy is enforced; the portal host is absent from the effective allowed-host list. This establishes an outbound verification blocker, not an app-generated 403 or proof that the owner's browser cannot access the portal.
- The personal preview is intended for the owner's authenticated Cloud session. Gateway authentication, Android session access and external asset delivery cannot be certified while this boundary is blocked. No proxy bypass, TLS disabling, new public tunnel or authentication weakening was used.
- A gateway 403 seen by the owner could have a separate session/access cause. From Android, open the configured preview through the same signed-in owner account. If it still fails, record the response/time; request Cloud support or an approved preview/network configuration correction. Do not paste session cookies, tokens or passwords into an issue/chat.

Until the external URL and its assets have been opened successfully, the report does **not** call the HTTPS preview functional or Android UAT passed. Localhost is browser automation evidence only; it is not an address for a phone.

### Next steps for access; alternative if Cloud remains blocked

The owner can use Cloud environment settings → network/HTTP access: keep Restricted mode and existing presets, add only `158ad555fa04819188a1444df23934ca--3000--preview.chatgpt.site`, then Apply to this chat. Verify the rule is enforced before one bounded retry. If the source configuration disallows that grant, its owner/admin must review it. A successful egress grant still requires a separate portal login/access check; it does not automatically prove authenticated HTTPS delivery. No additional settings changes were applied by this refinement.

If Cloud cannot be resolved, a practical alternative is a **separate Cloudflare Pages UAT Preview deployment in an existing approved account/project**. This is a proposal, not a deployment or a verified URL:

1. Obtain PO approval for the service/project and its access arrangement first. Do not create an account or accept a paid plan. If no UAT project exists, its creation needs approval; Cloudflare calls a project's initial deployment “production”, so do not perform that initial deployment under the present restriction without a further decision.
2. Use a ZIP with `index.html` at its root, the nine application assets and synthetic fixtures/UAT guide only. Exclude `.git`, personal backups, environment files and credentials. A prepared allowlist-only bundle is supplied with this review.
3. On Android Chrome, sign into the existing Cloudflare account; use Desktop site if needed. Navigate **Workers & Pages → existing UAT Direct Upload project → Create a new deployment → Preview → branch `v12-uat`**. Upload the ZIP through the file picker and choose **Save and Deploy**. Do not connect the production repository/Pages settings or select its production environment.
4. If Cloudflare Access is already approved/available for that account, open **Settings → General → Enable access policy** and permit only the owner. Preview protection does not automatically protect the primary `project.pages.dev` domain. If Access is unavailable, the preview URL is public: stop for the PO's access decision instead of claiming authentication. Check the current account plan before accepting any upgrade.
5. Verify the resulting HTTPS hostname differs from production, the expected HTML/CSS/JS and fixtures load, owner login works, and a signed-out session is denied when protection is enabled. Check secure context and Web Locks, then run Android UAT. Only then report that URL as functional.
6. After authorized cleanup, delete the UAT deployment (or the dedicated project if approved), check the URL no longer serves app assets, and clear only that preview origin's browser data. Deleting a deployment does not erase localStorage already stored on a device.

Official setup references: [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), [Preview deployments and Access](https://developers.cloudflare.com/pages/configuration/preview-deployments/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/). No external account, service authorization, charge or alternative deployment was created.

## Android UAT once HTTPS access is available

1. Open the isolated URL in Chrome Android using the owner account. Confirm the host is the preview host, not production. If authentication/403/assets fail, stop and mark access BLOCKED.
2. Use only the synthetic fixture downloads; never restore a personal backup on this site. The complete [controlled UAT checklist](controlled-preview-uat.md) covers journal, storage, migration, restore and multi-tab behavior.
3. In Brew Tools: 15 g and 1:17 → primary **255 ml**. Actual 150 ml → **1:10** and **−105 ml**. Change to Coffee and Ratio: the primary result should become **15 g** and **1:17**, with plan/actual panels still separate.
4. Try every preset, reset and both transfer buttons. Values remain editable in a new unsaved recipe; Back/Forward and discard protection remain intact.
5. Scroll top/middle/bottom, expand Bean Intelligence, H001 and a reference. Check that the nav remains at the screen bottom and every action can be scrolled above it. Test the virtual keyboard, portrait/landscape and 200% text/zoom; no side scrolling, clipped values or lost content is expected.
6. Record phone/Android/Chrome version, text setting, actual result and screenshots. Technical simulated checks do not complete this physical-device checklist.

## Release and cleanup

No PR, merge, production deployment, Pages setting, Supabase or production user data changes. Main and develop-v1.1 refs are checked separately before/after feature publication. Only reviewed source, tests and this report are committed; screenshot artifacts and the preview server live outside the repository.

Production blockers remain: physical Android/assistive-technology UAT; externally verified authenticated HTTPS access; real-target secure-context/Web Locks checks; old V1.1 tabs that do not cooperate with V1.2 locks; the standard 5 MiB backup limit; and pending full-text verification for KB-004/005/006 (current claims stay within reviewed evidence). See [pre-release review](pre-release-quality-review.md).

To remove the Cloud preview after authorized cleanup: stop only this dedicated preview server, remove/disable the port-3000 portal in Cloud settings, then verify the HTTPS route no longer serves assets. Clear site data for the **preview origin only** if desired; export any synthetic test results first. Do not reset the repository or clear production browser storage. Stopping a server alone does not erase browser localStorage.
