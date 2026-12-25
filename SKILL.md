---
name: spam-scam-detector
description: Implements and reviews the console Spam and Scam Detection System one feature at a time using Clean Code, layered TypeScript architecture, SQLite repositories, and the project spec. Use when creating, editing, testing, or reviewing code in this repository.
---

# Spam and Scam Detection System

Build this console app one feature at a time. Finish the current branch before starting the next feature.

## Workflow

1. Work on one branch only: `chore/project-setup`, then `feature/auth`, then the next feature in the agreed order.
2. Keep the change focused on that feature.
3. Follow the layered flow: Console UI → Services → Rule Engine → Repositories → SQLite.
4. Add or update Jest tests for the changed behavior.
5. Run `npm test` and `npm start` before calling the feature done.
6. Stop after the current feature and report what changed.

## Stack

- TypeScript on Node.js, object-oriented
- Console input with `readline`
- SQLite through `better-sqlite3`
- Repository pattern with parameterized SQL and no ORM
- Jest with `ts-jest`
- Configuration from `.env` and `AppConfig`
- Gemini or Groq, one active provider at a time

## Architecture rules

- Business services depend on abstractions such as `IDetectionRule`, `IAIService`, `IAlertService`, and repositories.
- Use Strategy for rules, Factory for detectors, Observer for alerts, and Repository for data access.
- Keep source files under 200 lines where practical. Split a file when it takes on a second responsibility.
- Put UI in `src/ui`, business logic in `src/services`, rules in `src/detection`, alerts in `src/notifications`, AI in `src/ai`, SQL in `src/repositories`, and shared types in `src/models`.

## Clean Code

Apply the user's Clean Code notes on every change.

### Names, functions, comments, formatting

- Use intention-revealing names. Prefer `pendingReports` over `data`.
- Give each function one responsibility. Keep parameter lists short.
- Prefer early returns over deep nesting.
- Comment why, constraints, or business rules. Do not comment what the code already says.
- Follow the existing formatter and project layout. Do not reformat unrelated files.

### Objects, errors, boundaries, tests, classes

- Objects hide storage and expose behavior. Data structures may expose fields when they only carry values.
- Do not reach through one object to a collaborator's collaborator.
- Throw exceptions with context. Wrap third-party errors at the boundary.
- Do not return or pass `null`. Use empty lists or explicit result objects.
- Wrap libraries such as `better-sqlite3`, Gemini, and Groq behind project types.
- Write readable tests: one concept per test, Fast, Independent, Repeatable, Self-validating, Timely.
- Keep classes small and cohesive. A class should have one reason to change.

## Product constraints

- The system is defensive. Analyze only user-supplied text and metadata. Never send messages, call numbers, or visit suspicious links.
- Never crash on invalid menu input. Validate and re-prompt.
- Persist data between runs.
- Store passwords only as salted hashes.
- Load Gemini and Groq keys from environment variables.
- Keep full message bodies out of plain logs unless the user consents.
- Keep rule weights, thresholds, and keyword lists configurable without code changes.
- If AI fails, fall back to the rule-based result and keep running.

## Feature order

1. `chore/project-setup`
2. `feature/auth`
3. `feature/blacklist-whitelist`
4. `feature/rule-engine`
5. `feature/check-email`
6. `feature/check-message`
7. `feature/check-number`
8. `feature/check-url`
9. `feature/check-payment-id`
10. `feature/reporting`
11. `feature/notifications`
12. `feature/ai-assistant`
13. `feature/analytics`
14. `feature/audit-logs`
15. `feature/dashboards`
16. `feature/admin-config`
17. `chore/readme-and-tests`
