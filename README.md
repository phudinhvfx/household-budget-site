# HomeLedger — Household Budget, Clearly

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/phudinhvfx/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/phudinhvfx/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A household budget site that runs offline in the browser: a monthly
overview, a 50/30/20 budget planner, an expense tracker, savings goals,
a debt payoff calculator, month-to-month comparison, and tips with
sourced benchmarks. Built for the [make.fun best household budget site
bounty](https://make.fun/bounty/best-household-budget-site-20261126-1457).

The demo household is a family of four in Hanoi (November 2026, amounts
in million VND). Every figure can be edited in the site — income, budgets,
transactions, goals and debts — and the site recalculates at once. Edits
are saved in the browser (localStorage), so a reload keeps them.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `app/` is plain static files.

## Pages

- **Overview** — income, spending and saving this month, spending by
  category, six months of history, budget alerts.
- **Budget Planner** — the 50/30/20 rule against this household's actual
  split, plus a what-if slider for moving money to saving.
- **Expense Tracker** — add, edit, delete and filter transactions;
  monthly totals by category for the last six months.
- **Savings Goals** — emergency fund, education fund and holiday, with
  progress bars and a "how much a month by this date" calculator.
- **Debt Payoff** — months to debt-free, total interest, and what an
  extra monthly payment saves.
- **Compare Months** — any two months side by side, category by category.
- **Tips & Benchmarks** — reference figures with their sources and years.

## Hand in

`main.ts` (Node 22) copies `app/` and `screenshots/` to `/output` and
writes `/output/dossier.json` with the vendored make.fun library, as the
kit requires:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
