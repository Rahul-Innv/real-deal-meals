# Changelog

This file follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.4.0] - 2026-12-26

### Added

- A picture of the two bills, a logo and a table that shows which version to use in each assistant and what was tested
- Real answers from each assistant in [EXAMPLES.md](EXAMPLES.md)
- A help section for the problems we ran into
- Install steps for Antigravity
- A folder for Claude's plugin directory, `claude-directory/`. The directory takes scripts only from Verified organizations, so it holds one skill with no script. It does not use Claude's memory

### Changed

- Download links now point at the latest release

### Fixed

- In the versions without a calculator, the grocery list could add up to more than the plan said. The list and its subtotals now come before the plan's total
- When a restaurant price is missing, the skills no longer let an assistant make up an example price. One did in a test
- The Gemini CLI step now says that Google no longer lets personal accounts use it

## [1.3.0] - 2026-12-25

### Added

- A short version you can paste into any chat, with nothing to download
- One plugin folder that has the files Claude, ChatGPT, Codex and Cursor ask for
- Install steps for Codex and Gemini CLI, tested from GitHub
- One .zip that holds all five skills without a script, for Gemini, Grok and other assistants that refuse or skip skills with code
- A guide for testing in any assistant
- Privacy, security, conduct, roadmap and third-party notice files, and forms for issues and pull requests
- The license inside every skill
- Tests for licenses, file sizes, links and versions, and one that adds up 600 random orders separately

### Changed

- The skills moved from `skills/` to `plugin/skills/`, so installing the plugin no longer brings the whole project with it
- Every skill now shows the exact command for its price calculator. Before, assistants often skipped it and did the math themselves
- The paste-in and one-file versions now write out both bills before they give a verdict. In tests, an assistant that gave its verdict first got it wrong and then bent the math to fit
- When a price or fee is missing, the first reply now gives the break-even point instead of only asking for the number
- Install steps for ChatGPT, Gemini and Grok, corrected after trying them in each app
- The script in each skill is less than a third of its old size and holds only this project's own code

### Fixed

- Pickup orders left out the service fee and small order fee, which made some of them look cheaper than they were
- A misspelled field, such as `cap` for `max_discount`, was ignored without a word. It is now refused with a message that names it
- The script had included parts of zod, which is MIT licensed, without its license text. Those parts are gone

## 1.2.0 - 2026-12-25

- First public version: five skills, a one-file version and an optional connector

[Unreleased]: https://github.com/Rahul-Innv/real-deal-meals/compare/v1.4.0...main
[1.4.0]: https://github.com/Rahul-Innv/real-deal-meals/releases/tag/v1.4.0
[1.3.0]: https://github.com/Rahul-Innv/real-deal-meals/releases/tag/v1.3.0
