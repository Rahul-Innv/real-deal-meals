# Roadmap

## What has been tested

| | Status |
|---|---|
| Skills in Claude Code, installed from GitHub | Tested with real menu prices and made-up health data |
| Paste-in version in Claude | Tested on four orders and checked by hand, including an offer that did not apply and a request to skip the tip |
| Picking the right skill | 12 of 12 everyday questions in Claude Code, including two that should not start any skill |
| Codex and Antigravity | The skills install from GitHub, and all four questions are right. Both ran the calculator |
| Gemini CLI | The skills install from GitHub. No answers tested, because Google no longer lets personal accounts use it |
| Cursor plugin files | Match Cursor's published format, and `npx skills` installs the skills for it. No answers tested |
| Price math and planner | Hand-worked examples and 600 random orders, added up separately, on every change |
| Paste-in version in ChatGPT, Gemini and Grok | All four questions in [TESTING.md](TESTING.md) answered right, after we changed the text so that the math comes before the verdict |
| Skills in the ChatGPT app | All five upload at once. The four questions are right in a normal chat when you name the skill with `@`. In a temporary chat the skill did not start |
| One-skill version in the Gemini app | Uploads, starts by itself, and all four questions are right. The five separate skills upload too, but Gemini's chat does not run skills that hold a script |
| One-skill version in Grok | Uploads, starts by itself, and all four questions are right |
| Version for Claude's plugin directory (`claude-directory/`) | Loaded in Claude Code: it starts by itself and all four questions are right. In the first try Claude added an example price of its own and got that sum wrong, so the text now forbids made-up examples |
| A real search with connected apps | One search in ChatGPT with Uber Eats and Grubhub. It took the restaurant's prices from the restaurant's own menu and ordered nothing. It could not see the fees without a cart, and said so |
| Pasted text and one-file version in the Claude app | All four questions are right with the one file, three of them asked in one message. The pasted text got the offer that did not apply right |
| Meal plan with the one-file version in Claude, ChatGPT, Gemini and Grok | Three dinners and one grocery list. Every sum is right in all four. Before a wording change, Gemini's list and its total did not match |
| Adding the plugin in the Claude app | Not tested yet |
| DoorDash and health accounts, signed in | Not tested yet |

## Next

- Test adding the plugin in the Claude app, and test the phone apps and free plans. [TESTING.md](TESTING.md) has the steps
- Test with a signed-in DoorDash account and a health app
- Test in Gemini's Task mode, which may be able to run the calculator
- More real tests in more cities and countries

## Later

- Apply to Claude's and ChatGPT's plugin directories, so people can add it without visiting GitHub
- More home meals from more cuisines
- The skills in more languages

## Not planned

- Accounts, ads, tracking or paid placement
- Ordering without a clear yes
- Medical advice
