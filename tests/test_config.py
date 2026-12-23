from pathlib import Path

import yaml

CONFIG = yaml.safe_load((Path(__file__).parents[1] / "config.yaml").read_text())


def test_company_ids_unique_and_scenario_sources_exist():
    ids = [c["id"] for c in CONFIG["companies"]]
    assert len(ids) == len(set(ids))
    for group in CONFIG["scenarios"]["sources"]:
        assert set(group) <= set(ids)


def test_loss_rates_ordered():
    for r in CONFIG["loss_rates"].values():
        assert 0 <= r["low"] <= r["mid"] <= r["high"] <= 1
