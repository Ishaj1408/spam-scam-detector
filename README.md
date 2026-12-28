# Spam & Scam Detection System

Console-based backend application that checks emails, messages, phone numbers, URLs, and payment IDs for spam and scam risk.

This repository is built one feature at a time. The current branch is the rule engine: weighted scoring, verdicts, and explainable triggered rules.

## Requirements

- Node.js 20 or later
- npm

## Setup

```bash
npm install
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env` instead of `copy`.

API keys stay in `.env` and are never hard-coded.

On first start, the app creates a default admin from `.env`:

- Email: `admin@spamscam.local`
- Password: `Admin1234`

Change `ADMIN_EMAIL` and `ADMIN_PASSWORD` before sharing the database.

Rule weights, thresholds, and keywords live in `config/detection-rules.json`.

## Run

```bash
npm start
```

For TypeScript without a separate build step:

```bash
npm run dev
```

Main menu:

1. Login
2. Sign Up
3. Exit

After login, users and analysts can run checks. The rule engine prints a score, verdict, and triggered rules.

| Score | Verdict |
| --- | --- |
| 0 to 29 | SAFE |
| 30 to 69 | SUSPICIOUS |
| 70 to 84 | SPAM |
| 85 to 100 | SCAM |

## Test

```bash
npm test
```

## Project layout

```
src/ui              console menus and input
src/services        business logic
src/detection       rule engine
src/notifications   console inbox and file log
src/ai              Gemini and Groq adapters
src/repositories    SQLite data access
src/models          entities and enums
src/utils           validators and helpers
src/config          application configuration
tests/              unit tests
config/             detection defaults
data/               SQLite database and sample data
```

## Current status

The rule engine is complete. The next feature is Check Email.
