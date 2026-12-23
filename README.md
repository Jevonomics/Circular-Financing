# Circular Financing

DebtRank stress test of the AI circular-financing network, validated against the October–November 2026 market repricing. See [PLAN.md](PLAN.md).

## Setup

```
python3 -m venv .venv && source .venv/bin/activate
pip install -e '.[dev]'
cp .env.example .env   # then fill it in
pytest
```

Status: Milestone 0 (setup) done. Loss rates in `config.yaml` are unsourced placeholders.
