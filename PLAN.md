# PLAN: AI Circular-Financing Network: DebtRank Stress Test & Market Validation (v3)

## Goal
Quantify how distress at one AI company (e.g. OpenAI) **propagates** through the disclosed web of commitments, equity stakes and guarantees, and **test whether that model explains** how credit and equity markets actually repriced AI names since October 2026.

This is one exhibit in a broader 2027 recession argument. Results are **scenario ranges**, never one dramatic number.

## What already exists (don't rebuild it)
*Figures in this section are unchecked until confirmed against the original source (Milestones 1 and 9).*

Deal *maps* are well covered. Treat them as inputs:
- **IMF GFSR Oct 2026, Fig. 1.2**: 14 circular deals, ~$300bn equity + $650bn debt vs $1.4tn revenue commitments; macro "AI unwinding" scenario (global GDP −0.4% by 2028; Reuters reported a steeper −1.1% variant).
- **Fed FSR Nov 2026**, box "Leverage in the Data Center Buildout": >$3tn of off-balance-sheet commitments (uncommenced leases, take-or-pay, residual value guarantees) across seven large tech firms.
- **ECB (May 2026)**: private-credit cascade scenario.
- **The Research Note "AI money map"** (theresearchnote.com/ai-money-map): 111 relationships, 23 companies, each tagged filing-backed vs. reported.
- **compute-deal-map-data** (github.com/jstwng/compute-deal-map-data): open, CC BY 4.0, `deals.json` + `companies.json` + schema.
- **ai-circular-economy.com**: live sourced map with deal status tags.
- **SSRN papers**: Han (graph circularity, 90 deals); Lim (10-node multilayer network + event studies); Ledesma Padilla (leverage stack + transmission scenario); Breydo, "Closed Circles" (novel mapping dataset + a second empirical analysis).

**Our contribution (to be confirmed in Milestone 1):**
1. DebtRank-style propagation on a filing-verified, dollar-weighted graph.
2. A scenario grid with explicit sensitivity to undisclosed deals.
3. Breaking-point tables.
4. **Validation against real market repricing** since October 2026.

## Ground rules for Claude Code
- Work milestone by milestone and **stop at each ⏸ checkpoint**.
- Every edge carries a source URL and, where it comes from a filing, a verbatim evidence snippet. Seeded edges keep their original source plus a `verified` flag.
- Letters of intent and "up to" amounts are never treated as definitive contracts. `status` is a first-class field.
- Every figure gets an `as_of` date. Cache all downloads. Model names live in `.env`, not in code.
- **Two snapshots, never mixed.** `pre_selloff` (information public by 2026-09-30) feeds the market validation only. `current` feeds the stress test. Filter on `filed_date`, not on the period a filing covers.
- **Count each dollar once.** Customer-concentration disclosures are evidence for a commitment edge, never an additional edge.
- Never fabricate market data. If a series can't be obtained, say so and leave it out.

## Stack
Python 3.11+, `httpx`, `pandas`, `pydantic`, `networkx`, `numpy`, `scipy`, `anthropic` SDK, `matplotlib`/`plotly`, `pyvis`, `pytest`, `yfinance` (equity prices).

## Repo layout
```
data/raw/            # filings, seed datasets, papers (gitignored)
data/seed/           # imported third-party deal data, untouched
data/interim/        # extractions, verification logs
data/processed/      # edges.csv, nodes.csv, financials.csv, market.csv
data/gold/           # hand-labeled deals
src/seed.py          # import + normalize seed datasets
src/fetch.py         # EDGAR fetchers
src/extract.py       # LLM extraction (new deals + verification)
src/verify.py        # evidence-snippet checks
src/reconcile.py     # merge seed + extracted, dedupe
src/graph.py         # build weighted network
src/debtrank.py      # propagation engine
src/scenarios.py     # scenario grid runner
src/validate.py      # model vs. market tests
src/report.py        # charts + findings.md
config.yaml          # companies, buffers, scenarios
.env                 # ANTHROPIC_API_KEY, EXTRACT_MODEL, RECONCILE_MODEL, SEC_USER_AGENT
```

---

## Milestone 0: Setup
- Scaffold the repo, `pyproject.toml`, `.gitignore` (data/raw, .env).
- Defaults: `EXTRACT_MODEL=claude-haiku-5-5`, `RECONCILE_MODEL=claude-sonnet-5-5`.
- Company universe in `config.yaml`: Nvidia, Oracle, Microsoft, Amazon, Alphabet, Meta, CoreWeave, AMD, Broadcom, Nebius, SoftBank, plus private hubs OpenAI, Anthropic, xAI/SpaceX, and one aggregate node, `DC_FINANCE` (data-center landlords, SPVs and private credit). Check each hub's current SEC filing status rather than assuming it is private.

## Milestone 1: Prior-art gate (novelty check)
SSRN often blocks automated downloads, so **ask the user to place the PDFs in `data/raw/papers/`**: Breydo "Closed Circles" (SSRN 6979299), Ledesma Padilla (7191798), Han (6539418), Lim (6743559).
For each paper, write a half-page summary to `docs/prior_art.md`: data, method, whether it propagates shocks through a network, whether it validates against market data, and its headline results.
Also check the IMF, Fed and ECB figures quoted above against the originals and correct any that are wrong.
Then update the "Our contribution" list above. If a paper already does DebtRank-style propagation with market validation, **stop and tell the user** before going further.

⏸ **Checkpoint 1:** prior_art.md + a revised contribution statement.

## Milestone 2: Seed the graph
- Download the latest compute-deal-map-data release (`deals.json`, `companies.json`) into `data/seed/`.
- Ask the user to save the Research Note money-map page (HTML) to `data/seed/` if it can't be fetched; parse its table.
- Normalize both to our edge schema (below). Keep `seed_source` and the original source URL. Mark everything `verified=false`.
- Extend the company universe in `config.yaml` with any node that appears in ≥2 seed edges.

**Edge schema:**
```
edge_id, payer, payee, channel: commitment | equity_stake | guarantee | vendor_financing | lease,
amount_usd, amount_qualifier: exact | up_to | approx | range | undisclosed,
term_start, term_end, status: announced_LOI | definitive | in_progress | completed | amended | terminated,
source_url, source_type: filing | press_release | press_report, evidence_quote,
filed_date, as_of_date, seed_source, verified, confidence,
asset_state: built | under_construction | not_started | not_applicable,
concentration_evidence   # supporting customer-concentration disclosure, if any
```

## Milestone 3: Verify and extend with filings
- **Fetch:** use the EDGAR submissions API (descriptive `User-Agent`, <10 req/s) for 10-K, 10-Q, 8-K (exhibits 10.x and 99.x), S-1/424B and 20-F/6-K filed since 2024-01-01 for the public nodes. Also run EDGAR full-text search for counterparty names plus "remaining performance obligations", "purchase obligations", "residual value guarantee", "capacity agreement".
- **Verify seeded edges:** for each filing-sourced seed edge, find the passage in the cached filing and have the LLM confirm the amount, status and term. Set `verified=true` or record the discrepancy.
- **Extend:** run LLM extraction (Message Batches API) over keyword-filtered sections (commitments & contingencies, revenue/RPO, investments, related parties, concentration, 8-K Items 1.01 and 2.03) to find deals that are new since the seeds, especially anything after August 2026.
- **Verify the evidence:** every `evidence_quote` must appear in its source (normalized fuzzy ratio ≥ 0.95), or the edge is dropped and logged.
- **Gold set:** hand-label ~30 deals found independently of the seed datasets (otherwise the score is inflated). Report precision and recall for the extension step.

⏸ **Checkpoint 2:** a verification table (confirmed / changed / unverifiable seed edges), the new edges found, and precision/recall.

## Milestone 4: Reconcile
Merge the seeds and extractions into canonical edges. Match deterministically first (party pair + channel + amount ±10% + overlapping dates) and send only ambiguous pairs to `RECONCILE_MODEL`. Keep the latest status, and flag conflicting amounts rather than silently picking one. Output `edges.csv`, with a filter for each snapshot.

## Milestone 5: Financials (buffers)
Pull from XBRL company facts (`data.sec.gov/api/xbrl/companyfacts/`), using the latest four quarters: revenue, operating cash flow, capex, free cash flow, cash, total debt, RPO, and disclosed customer concentration. Output `financials.csv` with `as_of` and `filed_date`, one set per snapshot.

**Companies without XBRL data** (private hubs, SoftBank, `DC_FINANCE`): estimate buffers by hand from reported funding, cash burn or home-market filings. Record low/mid/high values, a source and a date for each, and run them as a range. Stakes in private companies need a stated valuation basis (cost or latest round).

**Buffer definition (configurable):** `buffer_i = cash_i + max(FCF_i, 0)`. Alternatives to test: equity book value, or cash + undrawn revolver.

## Milestone 6: Graph
- Annualize commitments evenly over their term unless the source gives a schedule.
- Certainty weights: definitive 1.0, in_progress 0.9, announced_LOI 0.4, completed or terminated 0 for future revenue (completed equity stakes stay at 1.0). Amended deals take the weight of their amended terms. The LOI weight is the single setting for LOI treatment: 0, 0.4 or 1.0.
- Export GraphML, `nodes.csv`, `edges.csv`, and an interactive HTML view.

⏸ **Checkpoint 3:** a network picture, the largest edges, and each node's largest single-counterparty dependence.

## Milestone 7: DebtRank stress test
Implement DebtRank (Battiston et al. 2012) and the version with repeated propagation (Bardoscia et al. 2015). Run both and report both.
- Distress `h_i ∈ [0,1]` = the share of node i's buffer that has been lost.
- **Impact matrix:** `W_ij = min(1, Σ_c LGD_c · certainty · exposure_ij,c / buffer_i)`, summed over channels c. Exposure is annualized revenue i receives from j (commitments, leases), outstanding balance (vendor financing), guaranteed amount (guarantees), or stake value (equity).
- **Loss rates (`LGD_c`, low/mid/high in `config.yaml`):** a lost contract is not a full cash loss. Product sales lose about the gross margin; capacity already built loses the idle-asset cost plus the debt against it; equity loses up to its full value. The starting values are placeholders until sourced.
- **Shock:** set `h_S = s` for the source node(s). Propagate `Δh_i = Σ_j W_ij · Δh_j` until it converges, capping at 1.
- **Output:** each node's final `h_i`, the system-wide loss (buffer-weighted), the contribution by round, and the **amplification ratio** (total loss / first-round loss). Flag any scenario where most nodes saturate at `h = 1`.

**Scenario grid (config.yaml):**
- Source: OpenAI; OpenAI + Anthropic; CoreWeave; Oracle.
- Shock `s`: 0.1, 0.3, 0.5, 1.0.
- **Undisclosed-edge multiplier** on the private hubs' edges: 1.0, 1.5, 2.0. Calibrate from evidence about the private hubs themselves (e.g. total reported commitments vs. the part visible in counterparties' filings). The Fed's >$3tn figure measures big tech's own obligations, so it sizes the `DC_FINANCE` edges instead.
- LOI weight: 0, 0.4, 1.0.
- Loss rates: low / mid / high.
- Private-hub buffers: low / mid / high.
- Buffer definition: the three variants from Milestone 5.

**Outputs:** per-node distress ranges, a tornado chart of which assumption matters most, and a **breaking-point table** showing the smallest shock at which each node's `h_i ≥ 0.5` and `≥ 1.0`.

**Tests:** a 4-node toy graph with hand-computed answers for both variants, plus a cycle test to confirm the non-revisiting variant doesn't double count.

## Milestone 8: Validation against the market
The October–November 2026 repricing is a natural experiment. Use the `pre_selloff` snapshot only.
- **Equity:** `yfinance` daily closes for the public nodes from 2026-09-01 to the present. Compute drawdowns and beta-adjusted abnormal returns against an equal-weighted or non-AI benchmark (not the Nasdaq-100, which these companies dominate). Estimate betas on data before 2026-09-01. Convert SoftBank's Tokyo prices to USD.
- **Credit:** five-year CDS levels for Oracle, CoreWeave and peers *as publicly reported* (e.g. Reuters, Bloomberg via press, dated). Ask the user whether they have Bloomberg/ICE access. Never invent values.
- **Test:** Spearman rank correlation between the model's vulnerability (DebtRank `h_i` under the OpenAI shock) and (a) equity drawdown and (b) CDS widening. Compare against simple baselines: leverage, FCF/capex, RPO concentration alone, and **first-round direct exposure to the shocked company** (no propagation). The question is whether propagation adds explanatory power beyond direct exposure.
- **Be honest about power:** with about 10 public nodes, report the results as suggestive, show the scatter plots, and avoid significance theater.

⏸ **Checkpoint 4:** validation results with plots, whatever they show.

## Milestone 9: Macro context (cite, don't build)
Put the network results next to the IMF AI-unwinding scenario, the ECB private-credit scenario and the Fed FSR exposure figures. At most, translate the aggregate spending cut implied by the stress test into a rough GDP impact, using an import-leakage share taken from a cited source, and label it as back-of-envelope.

## Milestone 10: Report
`findings.md`:
- **Prior art and what's new:** from Milestone 1.
- **Coverage:** edge counts by source and status, the share verified from filings, and how much of each private hub's network is visible.
- **Method:** a summary of the build and propagation steps.
- **Results:** the network chart, the scenario ranges and the breaking-point table.
- **Validation and sensitivity:** the market validation results and the tornado chart.
- **Context:** how the results compare with the IMF/ECB/Fed scenarios.
- **Limitations:** private hubs, materiality thresholds, LOIs, annualization, buffer choice, loss-rate assumptions, hand-estimated private buffers, a static snapshot, a small sample for validation, and no feedback from market prices into the model.

Every number must trace back to rows in `edges.csv` / `financials.csv` and their sources.

⏸ **Checkpoint 5:** draft findings for review.

---

## Definition of done
- One command rebuilds everything from cache.
- Tests pass: schema, evidence verification, reconciliation fixtures, and both DebtRank variants on toy graphs.
- Every edge used in the headline scenario is either filing-verified or explicitly flagged as reported-only.
- Validation is reported as found, including null results.

## First instruction to give Claude Code
> Read PLAN.md. Do Milestone 0, then Milestone 1. I've put the four SSRN PDFs in data/raw/papers/. Stop at Checkpoint 1.
