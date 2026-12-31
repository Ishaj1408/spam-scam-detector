# Spam & Scam Detection System

Console-based backend application that checks emails, messages, phone numbers, URLs, and payment IDs for spam and scam risk.

This repository is built one feature at a time. The current branch is Admin configuration: admins can enable rules, change weights and thresholds, edit keywords, and select the AI provider.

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

When Gemini or Groq is configured, check text and report details are sent to that provider for an explanation. OTP-like codes in the message body are redacted before they are sent. If the provider is unavailable, the app keeps the rule-based result.

On first start, the app creates a default admin from `.env`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before the first run. Keep the real password in `.env` only.

Rule weights, thresholds, and keywords start in `config/detection-rules.json`. Admins can change them later from Admin Config. Saved values persist in SQLite. API keys stay in `.env`.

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

After login, a role-based dashboard is shown. Users see recent checks, submitted reports, unread alerts, and quick check actions. Analysts and admins see pending reports, overdue review reminders, high-risk detections from today, newly blacklisted sources, and top scam categories this week. Users and analysts can then check content and open Reports. Each check prints a score, verdict, triggered rules, and an AI explanation, and is saved without the message body. Users and analysts can view their own check history. Analysts can open Analytics from Reports. Admins use Analytics for verdict counts, scam categories, trends, top rules, reported sources, blacklist candidates, and CSV export. Admins can also open Audit Logs and Admin Config. Admin Config can enable or disable rules, change weights and thresholds, edit keyword lists, and select Gemini or Groq. Passwords and message bodies are not written to the audit log. If the AI provider is unavailable, the app keeps the rule-based result. Analysts and admins can confirm or reject pending reports after seeing AI review advice.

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

Admin configuration is complete. The next feature is README and tests.
