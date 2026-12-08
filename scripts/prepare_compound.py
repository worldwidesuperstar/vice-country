import csv
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
from statistics import mean

PROJECT_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = PROJECT_DIR / "public" / "data"
YEAR = 2020
INDICATORS = ("alcohol", "smoking", "gambling")


def percentile_ranks(values):
    if len(values) == 1:
        return {code: 50.0 for code in values}

    positions = defaultdict(list)
    for rank, value in enumerate(sorted(values.values())):
        positions[value].append(rank)

    # Tied values share their average rank, scaled from 0 to 100.
    return {
        code: 100 * mean(positions[value]) / (len(values) - 1)
        for code, value in values.items()
    }


def main():
    values = {indicator: {} for indicator in INDICATORS}
    with (DATA_DIR / "country-vices.csv").open(newline="", encoding="utf-8") as file:
        for row in csv.DictReader(file):
            indicator = row["indicator"]
            if int(row["year"]) != YEAR or indicator not in values or not row["value"]:
                continue
            value = Decimal(row["value"])
            if value.is_finite():
                code = row["iso3"]
                if code in values[indicator]:
                    raise ValueError(f"Duplicate {indicator} observation for {code}")
                values[indicator][code] = value

    countries = {
        code for code in set.union(*(set(values[indicator]) for indicator in INDICATORS))
        if sum(code in values[indicator] for indicator in INDICATORS) >= 2
    }
    if len(countries) < 2:
        raise ValueError("At least two countries with two or more metrics are required")

    ranks = {
        indicator: percentile_ranks({
            code: values[indicator][code] for code in countries if code in values[indicator]
        })
        for indicator in INDICATORS
    }

    output = DATA_DIR / "country-compound.csv"
    with output.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow([
            "iso3", "year", "alcohol_percentile", "smoking_percentile",
            "gambling_percentile", "compound_degeneracy", "metric_count",
        ])
        for code in sorted(countries):
            percentiles = [ranks[indicator].get(code) for indicator in INDICATORS]
            available = [p for p in percentiles if p is not None]
            writer.writerow([
                code, YEAR, *["" if p is None else f"{p:.4f}" for p in percentiles],
                f"{mean(available):.4f}", len(available),
            ])

    print(f"Wrote {len(countries)} countries to {output.relative_to(PROJECT_DIR)}")


if __name__ == "__main__":
    main()
