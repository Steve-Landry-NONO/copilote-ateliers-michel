# Ateliers Michel: from handwritten site notes to a signed quote

**Team SIJM · HETIC "AI Agents for Founders" hackathon · Client: Bruno, Les Ateliers Michel (joinery, Angers, France)**

## The founder's problem
Bruno's sales reps visit customers and take measurements by hand. Back at the office, they re-read their notes, look up references and prices in supplier price lists, work out installation time, travel and surcharges, retype everything into their quoting software, then email the quote. By the team's estimate, that is about **75 minutes per quote**. Follow-up calls live in paper notes and personal calendars.

## What we built
A single web platform that covers the whole sales flow, with no extra tools to subscribe to:

1. **Site survey**: the rep photographs the handwritten notes. **Gemini** (free tier) reads the windows, doors and shutters, their dimensions and the site context. Every item comes with the excerpt that justifies it. An unreadable dimension stays empty: the AI never guesses.
2. **Costing sheet**: a deterministic calculation engine (integer cents, no AI) prices the job from the workshop's catalogue and settings. It uses real travel time from the French national address API and OSRM, and it flags anything that needs judgement. The rep corrects, **validates or rejects** the sheet.
3. **Quote**: a 3-page PDF and an email draft. **Nothing is sent automatically**: the rep sends it from their own mailbox and clicks "I've sent it".
4. **Follow-up and steering**: automatic follow-up dates, AI-suggested call scripts, a weekly calendar, pending supplier prices, and performance stats (conversion rate, signed revenue, time to signature).
5. **Settings**: supplier preferences, calculation parameters, team portfolios with dated cover during absences, and **AI import of supplier price lists** (Excel, CSV or PDF), validated line by line.

## Where humans stay in control
Dimensions are checked before any calculation. The costing sheet is validated or corrected by the rep. Quotes are sent by a human. Price-list imports are reviewed line by line. **The AI never produces an amount**: AI-written text that mentions any figure other than the quote total is rejected.

## Results
- End-to-end demo on fictional data. The engine reproduces the specification's reference scenario, adjusted for the pricing corrections the specification asked for (EUR 2,110.49 excl. VAT).
- 98 automated tests: calculation engine, AI guardrails with a fake model, access rules and business services.
- Target after: 10 to 15 minutes per quote, mostly spent on human review. Measurement protocol in the Time-Saved Report.

## Stack and responsible use
Next.js 16, React 19, Prisma + SQLite, Tailwind CSS. Gemini and Groq on their free tiers only, keys kept out of the repository. **Fictional data only**, because the free Gemini tier may use inputs to improve Google's models. The code was written with the help of Claude (Anthropic), as declared in the AI Disclosure Statement.
