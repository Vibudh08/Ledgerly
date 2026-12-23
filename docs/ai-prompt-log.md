# Chronological AI Prompt Log

This log preserves the project instructions available in the conversation. The `.txt` files linked below contain full prompt bodies: the six pasted files were copied as provided, and the Phase 1 and Phase 2 verification messages were transcribed from their chat text. The original PDF assignment was supplied as a reference document and reviewed separately; it is not an AI prompt. Message timestamps were not available, so the order below is chronological without invented dates.

## Prompts and follow-ups

1. **Phase 1 setup request** — full prompt: [01-phase-1-project-setup.txt](ai-prompts/01-phase-1-project-setup.txt). It set the required stack, monorepo structure, initial four-entity Prisma schema, documentation, no-CRUD restrictions, and Phase 1 verification.
2. **Master project brief** — full pasted prompt: [02-master-project-brief.txt](ai-prompts/02-master-project-brief.txt).
3. **Assignment review request:** “abhi ye poora project samajh lo ek baar poora saath me assignment bhi hai bo bhi nread karlo uske baad ham phase 2 pe work shuru karenge”. The message also supplied `Junior Full-Stack TypeScript Developer - Assignment.pdf` and asked to distinguish assignment-document instructions from the user's own request.
4. **Database planning question:** “db kaise add karna hai kyoki ise ham live bhi chalaenge”.
5. **Phase 2 start request:** “chalo db kal add akrunga abhi phase 2 kar lete hai”.
6. **Phase 2 implementation request** — full pasted prompt: [06-phase-2-database-backend.txt](ai-prompts/06-phase-2-database-backend.txt).
7. **Phase 2 report request:** “make report for phase 2”.
8. **Phase 2 verification correction:** “Phase 3 shuru nahi karna hai. Pehle Phase 2 ko properly verify karenge.” Full verification prompt: [08-phase-2-final-verification.txt](ai-prompts/08-phase-2-final-verification.txt).
9. **Continue request:** “continue”.
10. **Phase 3 frontend request** — full pasted prompt: [10-phase-3-frontend-crud.txt](ai-prompts/10-phase-3-frontend-crud.txt).
11. **Live database connection request:** “chalo ab db connect karte hai kyoki hame ye live pe bhi chalana hai app”.
12. **Provider recommendation reply:** “tum batao kya best rahega jaise mongodb ke liye atlas hai baise hi postgres ke liye kiske kare?”
13. **Neon setup request** — full prompt: [13-neon-setup.txt](ai-prompts/13-neon-setup.txt).
14. **Run-command request:** “abhi setup hogya commands do app run karne ke liye”.
15. **Phase 4 database request** — full pasted prompt: [15-phase-4-postgresql.txt](ai-prompts/15-phase-4-postgresql.txt).
16. **Phase 5 dashboard request** — full pasted prompt: [16-phase-5-dashboard-analytics.txt](ai-prompts/16-phase-5-dashboard-analytics.txt).
17. **Combined report request:** “ab phase 4 aur phase 5 ki report bana ke do”.
18. **Phase 6 final review request** — full pasted prompt: [18-phase-6-final-testing.txt](ai-prompts/18-phase-6-final-testing.txt). It explicitly authorized isolated integration-test rows in Neon and requested cleanup only of rows created by those tests.
19. **Latency and page-loading follow-up:** “expense 1rst time me add nhi ho rha server error aata hai 2nd time me add hota hai aur same jab edit karke save kar rhe hai isme bhi aur same delete me bhi same issue purchases me same issue transaction me bhi api timeout bhi ho rha aur saari api bahut time le rhi hai load hone me aur records load karte time dashboard aur baki page me loader nhi skeleton lagao aur bo same rahe page me jaisa data ho uski tarah ek hi cheez har page me na chipka dena ye karo sab cheeze pehle phir aur dekh rha”. Full message: [19-latency-loading-fix.txt](ai-prompts/19-latency-loading-fix.txt).
20. **Whole-project report request:** “make a report of whole”. Full message: [20-whole-project-report.txt](ai-prompts/20-whole-project-report.txt).
21. **Final remediation request** — full prompt: [21-final-remediation.txt](ai-prompts/21-final-remediation.txt). It explicitly prohibited Phase 7/features and required a read-only Neon marker audit, conditional live suite, genuine browser screenshots or precise blocker, and accurate submission documentation.
22. **Runtime connection clarification:** “ho rha hai save delete bhi ho rha hai”. This reports that save and delete operations through the running app are working; it clarifies that the DNS failure observed by the Codex verification environment does not establish a global Neon outage. Full message: [22-save-delete-working.txt](ai-prompts/22-save-delete-working.txt).

## AI tools and significant assisted changes

- **AI tool:** OpenAI Codex in the Codex desktop environment.
- **Development and verification tools used across the project:** PowerShell, Node.js, npm workspaces, TypeScript compiler, Prisma CLI, Prisma Client, Neon CLI, PostgreSQL/Neon, and the Node test runner. Final remediation attempted the documented marker audit in read-only mode; it failed with Prisma `P2010` / “Can't reach database server.” Browser inventory reported that local browser access was unavailable, so no application screenshot was produced.
- **Phase 6 corrections and additions:** added an isolated live API/database integration script with unique markers and exact-record cleanup; added zero-data dashboard unit coverage; made Vite port and API proxy targets configurable and documented alternate ports; removed the unused `@neon/env` dependency; diagnosed and removed one stale Vite lock file after confirming its recorded process was absent; added a read-only Neon preflight to the integration script so a failed connection exits before writing test records; added health endpoint verification to the integration suite.
- **Manual user code changes:** the available conversation does not show which source changes, if any, were edited manually by the user. This is recorded as unknown rather than inferred.
- **Historical limitations:** exact prompt timestamps and any unrecorded manual edits cannot be recovered from the available chat history. No timestamps or edits have been invented.
