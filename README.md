# How circular is AI financing?

![Money invested in OpenAI and Anthropic, and what each lab has committed to spend with the investor](chart.png)

Big tech and chip companies invest in AI labs, and those labs then commit to buying computing power from the same companies. Each loop in the chart is one of those relationships: green is money invested, red is money promised back, and wider means more.

## What it shows
- **The loop is real, but lopsided.** Counting firm amounts only (paid or contractually committed), seven investors put in or committed $193B, and the labs committed to spend $828B with them. The two totals don't cover the same deals: SoftBank, Nvidia, and AMD have invested, but have no firm dollar figure coming back. For the six pairs with firm numbers on both sides, it is about $7 back for every $1 in ($828B against $116B), or about $4.40 if "up to" investments are counted.
- **The largest loop may be SoftBank's.** It has paid $64.6B into OpenAI, and OpenAI has signed 15- and 20-year data center leases with SB Energy, which SoftBank controls. SB Energy's own estimate of that rent is about $427B. It is shown pale and left out of the totals because rent is due only once each site is ready, and most sites are not yet under construction or financed.
- **So investment covers only a small part of the spending.** The labs need revenue or other funding for the rest. That is a bigger question than the loop itself.
- **The mix varies.** Amazon has put $50B into OpenAI against $138B promised back. Broadcom has put $1B into Anthropic against $161B of chip leases, plus up to $42B of loans to help pay those leases.
- **Nvidia is the blind spot.** It is one of the biggest investors in both labs, but what they will spend on its chips isn't disclosed.

## What to be careful about
- Investments are mostly paid up front, while the spending runs for years: about 5–10 where disclosed, and 15–20 for the SoftBank leases. The two sides are not like for like.
- Promises are counted as signed, without subtracting what has already been spent.
- The totals undercount. Nvidia and Microsoft have paid part of their "up to" amounts for Anthropic, but how much is not disclosed.
- A deal in both directions doesn't prove that one paid for the other, or that anything improper happened.
- Guarantees are left out because no money has moved. The largest found is Nvidia's, for up to $105B of data-centre leases used by OpenAI.
- It covers only OpenAI and Anthropic. It leaves out suppliers where no investment was found (Oracle–OpenAI), deals paid in a supplier's own shares (AMD, Cerebras, and CoreWeave with OpenAI), and investors with no direct sales deal found (Micron and TSMC with Anthropic).
- Microsoft's $250B is the amount signed in October 2025. The partnership was amended in April 2026 and no filing restates the figure. Microsoft's July 2026 results (commercial backlog of $678B, up 84%, or up 25% without OpenAI) imply that at least $217B was still under contract.

## The wider map
The chart above covers seven investors in two labs. The rest of the project maps 87 deals across 61 companies, up to 23 December 2026: 74 two-way deals and 13 one-way contracts that are part of longer loops. Its totals are larger because it covers more deals.

- **Interactive map:** [AI money loops](https://claude.ai/artifact/NtZ8gyHztAa71dWhwShC3q), built from [data/loops.csv](data/loops.csv) by `python site/build.py`
- **Still images:** [the full landscape](article/landscape.png), [OpenAI and Anthropic](article/labs.png), and [who gives stock and who gets it](article/stock.png), drawn by `python article_charts.py`, plus [a comparison of suppliers](article/table.png), drawn by `python article_table.py`
- **Film:** the code for an animated version, a stone fountain, is in [film/](film)

## Data for the chart above
Every amount, with its source and caveats, is in [data/deals.csv](data/deals.csv). Amounts come from SEC filings, SoftBank reports, and company announcements up to 16 December 2026. The pairs were first picked from Navid Abdollahzadeh's [Circular AI Deals](https://github.com/Navid-A-08/Circular-AI-Deals) database (CC BY 4.0).

To redraw: `python chart.py` (uses Google Chrome to save the PNG). Logos are from [Simple Icons](https://simpleicons.org), except Google's (from Wikimedia Commons, recolored) and simple drawings of Microsoft's and SoftBank's, and are trademarks of their owners. The font is Instrument Sans (Open Font License).
