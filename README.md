# Spam & Scam Detection System

Console-based backend application that checks emails, messages, phone numbers, URLs, and payment IDs for spam and scam risk.

This repository is built one feature at a time. The current branch is project setup: TypeScript, SQLite, configuration, tests, and the layered folder structure.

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

## Run

```bash
npm start
```

For TypeScript without a separate build step:

```bash
npm run dev
```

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

Project setup is complete. The next feature is authentication.
