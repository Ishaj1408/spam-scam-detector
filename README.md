# Spam & Scam Detection System

Console-based backend application that checks emails, messages, phone numbers, URLs, and payment IDs for spam and scam risk.

This repository is built one feature at a time. The current branch is Check URL: structure validation, shorteners, IP-based hosts, look-alike domains, suspicious TLDs, insecure HTTP, and excessive subdomains.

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

On first start, the app creates a default admin from `.env`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before the first run. Keep the real password in `.env` only.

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

After login, users and analysts can choose Check Email, Check Message, Check Number, or Check URL. Each check prints a score, verdict, and triggered rules.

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
data/               SQLite database and sample data
```

## Current status

Check URL is complete. The next feature is Check Payment ID.
