# Changelog

This file follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.3.0] - 2026-12-25

### Added

- A short version you can paste into any chat, with nothing to download
- One plugin folder that has the files both Claude and ChatGPT ask for
- Privacy, security, conduct, roadmap and third-party notice files, and forms for issues and pull requests
- The license inside every skill
- Tests for licenses, file sizes, links and versions

### Changed

- The skills moved from `skills/` to `plugin/skills/`, so installing the plugin no longer brings the whole project with it
- The script in each skill is less than a third of its old size and holds only this project's own code

### Fixed

- The script had included parts of zod, which is MIT licensed, without its license text. Those parts are gone

## 1.2.0 - 2026-12-25

- First public version: five skills, a one-file version and an optional connector

[Unreleased]: https://github.com/Rahul-Innv/real-deal-meals/commits/main
[1.3.0]: https://github.com/Rahul-Innv/real-deal-meals/tree/main
