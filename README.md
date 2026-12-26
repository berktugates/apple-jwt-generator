# Apple JWT Generator

A simple Node.js script that generates the Sign in with Apple client secret (JWT). The script reads the private key and all Apple Developer identifiers from environment variables.

## Requirements

- Node.js 18 or later. Use a supported LTS release for regular use; CI tests Node.js 22, 24, and 26.
- npm to install the locked dependencies
- Git (optional if you use the source ZIP)
- A p8 private key created in the Apple Developer portal

## Setup

```bash
git clone https://github.com/berktugates/apple-jwt-generator.git
cd apple-jwt-generator
npm ci
```

If Git is not installed, [download the source ZIP](https://codeload.github.com/berktugates/apple-jwt-generator/zip/refs/heads/main), extract it, and open a terminal in the `apple-jwt-generator-main` folder containing `package-lock.json`. Then run `npm ci` from that folder.

## Environment Variables

`jwt.js` expects the following variables:

| Variable | Description |
| --- | --- |
| `APPLE_PRIVATE_KEY` | Raw contents of the p8 key (single line with `\n` escapes). |
| `APPLE_KEY_PATH` | Path to the p8 key file, absolute or relative to the working directory. Used when `APPLE_PRIVATE_KEY` is not set. |
| `APPLE_TEAM_ID` | Apple Developer Team ID (`iss` claim). |
| `APPLE_KEY_ID` | Key ID of the p8 key (`kid` header). |
| `APPLE_SERVICE_ID` | Sign in with Apple Service ID (`sub` claim). |

Check `.env.example` for a filled template. Your actual `.env` file will be ignored by git thanks to `.gitignore`.

## Usage

Copy the example to `.env`, then fill in your Apple identifiers and set either `APPLE_KEY_PATH` or `APPLE_PRIVATE_KEY`. A non-empty inline key takes precedence.

```bash
cp .env.example .env
# Fill in .env before running the command below.
node jwt.js
```

The generated token can be used as the client secret when communicating with Apple. Treat the output as a secret: do not paste it into issue reports or commit it.

## Tests

Run `npm test` after installing dependencies. The tests generate a temporary key and use placeholder identifiers; they require no Apple account and make no requests to Apple.

## Security Notes

- Never commit the p8 key or your `.env` file; store secrets in environment variables or a secret manager.
- Prefer using separate keys for production and staging/test environments.
- The token expiration is set to Apple’s recommended maximum (~6 months). Adjust the `exp` value in `jwt.js` if you need a shorter lifetime.

