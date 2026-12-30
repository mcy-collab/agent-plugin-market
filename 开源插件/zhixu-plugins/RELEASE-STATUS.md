# Release candidate status / 发布候选说明

Host version: 1.2.0-C1. Stable plugin manifest identifiers and package version bytes are unchanged: 37 plugins, 75 versioned packages. This is not a declaration of production integration.

## Four limitations / 四项明确边界

1. Direct non-DOM runtime testing is complete; real browser interactions (including persisted localStorage, theme, expanded board, search, flashcard flip, and file import/export), real mobile/desktop integration, and Chrome extension remain unverified. The standalone UI is in Chinese.
2. Host activity is deliberately empty unless an actual trusted host supplies its current tasks. The standalone workshop does not connect to any personal agent account. Synthetic injected tasks do not establish production integration; the application adapter also remains single-active-session with revocation on switching.
3. Social-media reading works for locally supplied text and supported snapshots. The Python anonymous page parsers can parse synthetic responses; the actual local socket gateway and real public sites were not accepted in this test environment. Do not promise that arbitrary links will return complete article content, images, video or audio. Identified login, payment or challenge pages must stop; local text is the fallback.
4. The rights holder authorized MIT distribution under mcy-collab for this independent test release. Third-party MIT attribution is included and unchanged. No external upload was performed during validation; this is not proof of publication.

## Evidence boundary

- Original frozen 1.2.0 and C1: each separately 37/37 representative plugin-host tests using the actual embedded offline.html JavaScript and a file-backed storage test interface, plus approval/upgrade/rollback checks. These are host-function results, not full UI acceptance.
- C1 core tests: 95/95 (84 original plus 11 session-approval isolation regressions). The current-session application adapter intentionally retains its revocation contract.
- Standalone read.html embedded rules: local synthetic Chinese text for the three platforms, missing-body handling and metric aggregation passed. No real account or external platform was used.
- Python actual parsers: three test cases with synthetic HTTP responses passed. The loopback gateway case hit an operating-environment socket bind restriction; it was not retried. The browser/GUI attempts made during earlier independent validation were stopped after system restrictions, and no browser process was launched for this independent test release.
- No paid service, model, account, personal records or private browser profile used. No publication or external push performed as part of this validation.

Tests with real browsers/hosts and actual public pages, when authorized and available, must be reported separately. Weather, commute, parcel, finance, publication and performance functions use manual inputs; no live external data or action is implied.
