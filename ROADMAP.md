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
| Paste-in version in ChatGPT, Gemini and Grok | All four questions in [TESTING.md](TESTING.md) answered right, after we changed the text so that the math comes before the verdict |
| Skills in the ChatGPT app | All five upload at once. The four questions are right in a normal chat when you name the skill with `@`. In a temporary chat the skill did not start |
| One-skill version in the Gemini app | Uploads, starts by itself, and all four questions are right. The five separate skills upload too, but Gemini's chat does not run skills that hold a script |
| One-skill version in Grok | Uploads, starts by itself, and all four questions are right |
| Version for Claude's plugin directory (`claude-directory/`) | Loaded in Claude Code: it starts by itself and all four questions are right. In the first try Claude added an example price of its own and got that sum wrong, so the text now forbids made-up examples |
| A real search with connected apps | One search in ChatGPT with Uber Eats and Grubhub. It took the restaurant's prices from the restaurant's own menu and ordered nothing. It could not see the fees without a cart, and said so |
| Uploading to the Claude app | Not tested yet |
| DoorDash and health accounts, signed in | Not tested yet |

## Next

- Test in the Claude app and in the phone apps, and on free plans. [TESTING.md](TESTING.md) has the steps
- Test with a signed-in DoorDash account and a health app
- Test in Gemini's Task mode, which may be able to run the calculator
- Apply to Claude's and ChatGPT's plugin directories, so people can add it without visiting GitHub
- More real tests in more cities and countries

## Later

- More home meals from more cuisines
- The skills in more languages

## Not planned

- Accounts, ads, tracking or paid placement
- Ordering without a clear yes
- Medical advice
