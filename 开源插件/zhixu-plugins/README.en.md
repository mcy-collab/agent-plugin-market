# Zhixu Plugin Workshop · 1.2.0-C1 independent test release

[中文说明](README.md) · [Integration contract](INTEGRATION.md) · [Notices](NOTICE.md) · [Verification and limits](RELEASE-STATUS.md)

A local-first collection of 37 declarative plugins (75 approved versioned packages). The bundled runtime performs the computation locally; the packages contain configuration, not executable code. No account, model subscription, API key, background data collection, or payment is required for the standalone offline features.

## Start from zero

1. Download and fully extract this archive into one stable folder. Do not open an HTML file from inside the archive or a repository source preview.
2. Open `00-从这里开始.html` in a modern browser. Choose `offline.html` (plugin workshop) or `read.html` (standalone reader). Internet access is unnecessary for these two documents.
3. In the workshop, search for a plugin, for example “待办” (todo). Click 查看 (view), read its permissions, click 同意并安装 (agree and install) or 拒绝 (decline). The default is not installed.
4. For Todo, enter a fictional task and save it; click 完成 (done). To update, choose the available version and approve. To uninstall, choose 卸载并保留资料 (uninstall and retain records). Reinstalling in the same storage restores those records.
5. Use the same browser profile and absolute extraction folder thereafter. File-based local storage varies between browsers. Clearing site data or moving folders may make earlier records unavailable. Export the plugin's own plaintext JSON backup first; store it privately, and restore only into an empty installation of that same plugin.

The application UI and sample text are currently Chinese. These instructions are bilingual; the UI is not translated.

## Optional social-media reading

- `read.html` analyzes manually supplied text, local TXT/Markdown, or deliberately exported compatible Douyin snapshots without networking. It extracts sentences and source positions, keywords, numerical claims and prompts for verification. It does not fact-check, infer revenue, analyze images, audio or video.
- The optional Chrome extension in `extension/` uses active-tab access only after the person clicks it; it attempts to read supported visible public content (Xiaohongshu, WeChat public articles, Douyin, Bilibili and Zhihu columns). It is not a curated store release, and actual browser/website behavior still needs testing. Open `chrome://extensions`, enable developer mode yourself, choose Load unpacked, select the `extension` directory. Grant platform access individually; revoke it when no longer needed.
- The optional local link reader uses Python 3.11+ and the standard library. On Mac double-click `启动社媒阅读.command`, on Windows double-click `启动社媒阅读.cmd` (requires Python launcher), or manually run `python3 -ISB reader/service.py` / `py -3 -ISB reader/service.py` from the extracted directory. Open the printed loopback URL locally only. Never share that temporary URL. Stop with Ctrl+C. Only anonymously accessible public links are attempted for the three listed platforms. If a page requires login, payment, verification, or has no readable text, the reader stops; paste text you already have permission to use instead. It never promises unrestricted access or full media extraction.

## Feature catalog (37)

| Group | Plugins |
|---|---|
| Essentials (11) | Todo, schedule, progress, daily brief, weather log, memo, focus timer, habit, countdown, study log, commute estimate |
| Household (8) | Pantry, random menu, parcel log, pet care, shopping list, chores rotation, borrowing log, warranty record |
| Finance (2) | Household accounts, subscription planner |
| Learning (5) | Bookshelf, knowledge cards, weekly timetable, grade estimator, flashcards |
| Travel (3) | Itinerary planner, packing list, world clock |
| Creation (4) | Social reading and analysis, content calendar, post-performance log, speech duration estimator |
| Interface and helper (4) | Collection draft, host activity, night theme, expanded board |

Manual logs do not fetch live weather, traffic, banking, shipping, publication or performance data. No system notification, charging, posting, real conversation retrieval or delivery is implemented.

## Build and verification

Node.js 24; Python 3.11+; no package download for build or the primary local tests.

```sh
node build.cjs
node --test test.cjs daily.test.cjs social.test.cjs approval-isolation.test.cjs
node examples/quickstart.mjs
python3 -ISB reader/test_service.py Cases.test_real_parsers Cases.test_denial_is_final Cases.test_no_wrong_platform_or_credentials
```

The optional `Cases.test_gateway_from_client` uses a loopback socket and synthetic pages. Browser tests require an independently installed Playwright/Chromium. They were not executed in this release environment; neither were real public platform requests. Details and known blockers are in RELEASE-STATUS.md. Do not equate a successful local runtime test to a production or browser acceptance result.

## Permission and privacy

Installing a plugin is explicit. The owner and model interfaces are separate; the latter may search the trusted catalog or request an approval, not access arbitrary data or execute code. Approval is tied to its session and one-time token, expires within 60 seconds, and is invalidated by changes or revocation. The application adapter remains single-active-session and revokes on switching sessions. A second write after a successful write requires a fresh request and confirmation. This is a standalone reference runtime, not a secure multi-tenant service.

Data stays in the configured local storage; exports are plaintext and should not be published. The optional link reader makes anonymous GET requests only after the user provides a link, and has separate local permission. See NOTICE.md and the unchanged embedded third-party license. The root source and documentation are licensed under MIT, copyright mcy-collab. Embedded component copyright and license remain preserved.
