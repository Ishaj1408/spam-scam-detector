# Spam & Scam Detection System

Console-based backend application that checks emails, messages, phone numbers, URLs, and payment IDs for spam and scam risk. It combines a configurable rule engine with an optional AI assistant and stores users, checks, reports, lists, alerts, and audit logs in SQLite.

The system is defensive. It analyzes only the text and metadata you enter. It never sends messages, calls numbers, or visits links.

## Requirements

- Node.js 20 or later
- npm

## Setup

```bash
npm install
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env` instead of `copy`.

API keys stay in `.env` and are never hard-coded. When Gemini or Groq is configured, check text and report details are sent to that provider for an explanation. OTP-like codes in the message body are redacted before they are sent. If the provider is unavailable, the app falls back to the rule-based result and keeps running.

On first start, the app creates a default admin from `.env`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before the first run. Keep the real password in `.env` only.

Rule weights, thresholds, and keywords start in `config/detection-rules.json`. Admins can change them later from Admin Config. Saved values persist in SQLite. API keys stay in `.env`.

Sample messages for manual checks are in `data/sample-messages.txt`.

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

After login, a role-based dashboard is shown. Users see recent checks, submitted reports, unread alerts, and quick check actions. Analysts and admins see pending reports, overdue review reminders, high-risk detections from today, newly blacklisted sources, and top scam categories this week.

## Roles

**User** can check content, view check history, report scams, and see alerts.

**Analyst** can run checks, review reports, add blacklist entries, view analytics, and open check history.

**Admin** can manage users, lists, reports, analytics, audit logs, and detection settings.

User menu:

1. Check Email
2. Check Message
3. Check Number
4. Check URL
5. Check Payment ID
6. Reports
7. Check History
8. View Profile
9. Logout

Analyst menu:

1. Check Email
2. Check Message
3. Check Number
4. Check URL
5. Check Payment ID
6. Reports
7. Blacklist
8. View Profile
9. Logout
10. Check History

Admin menu:

1. Manage Users
2. Manage Blacklist
3. Manage Whitelist
4. Run Detection
5. Review Reports
6. Analytics
7. Audit Logs
8. Admin Config
9. View Profile
10. Logout

## Scoring

Each triggered rule adds weighted points. The score is capped at 100.

The table below shows the default thresholds from `config/detection-rules.json`. Admins can change them later from Admin Config.

| Score | Verdict |
| --- | --- |
| 0 to 29 | SAFE |
| 30 to 69 | SUSPICIOUS |
| 70 to 84 | SPAM |
| 85 to 100 | SCAM |

A whitelist match returns SAFE with score 0. A blacklist match adds the configured blacklist weight.

## Main flows

1. Register or log in.
2. Check an email, message, number, URL, or payment ID.
3. Review the score, verdict, triggered rules, and AI explanation.
4. Report a suspicious source. Analysts confirm or reject the report. Confirmed sources are added to the blacklist.
5. Admins can review analytics, export CSV reports, inspect audit logs, and change rules, thresholds, keywords, and the AI provider.

Checks are saved without the message body. Passwords are stored only as salted hashes. Notification logs keep metadata only. Passwords and message bodies are not written to the audit log.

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
tests/              unit and integration tests
config/             detection rules
data/               SQLite database and sample messages
```
