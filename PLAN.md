# PLAN: How circular is AI financing? One chart

*Replaces the DebtRank stress-test plan, which is still in the first commit (`8195a5c`).*

## Goal
One clear chart showing, for each major pair of AI companies, **money in** (what the investor put into its customer) next to **money promised back** (what that customer committed to spend with the investor).

## Steps
1. **Pick the pairs.** Take the 8-10 largest from the public deal database at github.com/Navid-A-08/Circular-AI-Deals (CC BY 4.0, credit it).
2. **Check the numbers.** Confirm each amount against an SEC filing or company announcement. Save them in `data/deals.csv` with a source link, date, and label: firm, "up to", or undisclosed.
3. **Draw the chart.** Two hub-and-spoke graphics, with OpenAI and Anthropic at the centres and a loop of two arrows for each investor.
4. **Write a short note** explaining what it shows and what it leaves out.

## Rules
- Never guess an amount. If it isn't disclosed, the chart says so.
- Show firm and "up to" amounts differently.
- Leave guarantees out of the arrows and mention them in the note: no money has moved.
- Count each dollar once. Follow-on deals often restate earlier ones.
- Say on the chart that purchase commitments run over many years, while investments are mostly up front.

## Not doing
Stress tests, market validation, automated filing extraction, or claims that this is new research.
