# Security

## Report a problem privately

Please do not open a public issue for a security problem.

Go to the **Security** tab and choose **Report a vulnerability**. If you do not see that button, open an issue that says only that you need a private contact, with no details.

Say what the problem is, how to repeat it and what could go wrong. Leave out real orders, addresses, health data and passwords. This is a small volunteer project, so replies are best effort, and security comes before new features.

## What matters most here

- Anything that could make an assistant place an order, change a cart it did not make, or cut a driver's tip without a clear yes
- Text in a menu, review or web page that gets an assistant to follow it as an instruction
- Health details reaching a food app
- A price check that calls a losing order a deal
- The script or the connector doing anything besides math on the numbers it is given

## Supported versions

Only the newest version on the `main` branch gets fixes.

## How the project is kept safe

- The installed skills hold only this project's own code. A test fails if outside code gets in.
- The script reads numbers and prints text. It uses no network and writes no files.
- Nothing here needs a key or a password. `.env` files and key files are ignored by git.
- Every change is built and tested on GitHub. The steps it uses are pinned to exact versions, and the packages are checked for known problems.
