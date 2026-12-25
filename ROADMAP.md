# Roadmap

## What has been tested

| | Status |
|---|---|
| Skills in Claude Code, installed from GitHub | Tested with real menu prices and made-up health data |
| Paste-in version in Claude | Tested on four orders and checked by hand, including an offer that did not apply and a request to skip the tip |
| Picking the right skill | 12 of 12 everyday questions in Claude Code, including two that should not start any skill |
| Installing in Codex, Gemini CLI and with `npx skills` | All five skills install from GitHub. Not yet tried with a question there |
| Cursor plugin files | Match Cursor's published format. Not yet tried in Cursor |
| Price math and planner | Hand-worked examples and 600 random orders, added up separately, on every change |
| Uploading to the Claude app, ChatGPT, Gemini and Grok | Not tested yet |
| Signed-in food and health accounts | Not tested yet |

## Next

- Test in ChatGPT, Gemini, Grok and the Claude app, and fix the install steps to match. [TESTING.md](TESTING.md) has the steps
- Apply to Claude's and ChatGPT's plugin directories, so people can add it without visiting GitHub
- More real tests in more cities and countries

## Later

- More home meals from more cuisines
- The skills in more languages

## Not planned

- Accounts, ads, tracking or paid placement
- Ordering without a clear yes
- Medical advice
