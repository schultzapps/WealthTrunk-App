---
title: Import accounts from CSV
description: Bulk-create accounts or backfill balance history from a spreadsheet.
sidebar:
  order: 5
---
| Template | Use |
| --- | --- |
| [Accounts](https://wealthtrunk.app/downloads/wealthtrunk-accounts-template.csv) | Create accounts in bulk |
| [Balance history](https://wealthtrunk.app/downloads/wealthtrunk-balances-template.csv) | Add past balances to existing accounts |

Templates are also in the app's **Import Data (CSV)** screen.

:::caution
Balance history rows need account IDs. Get them by exporting your accounts first: **Settings → Import/Export Data → Export Data (CSV)**.
:::

## Importing

1. Fill in the template. Replace the sample rows and keep the header row; `#` lines are ignored. Use dates like `2026-01-31`. Save as CSV.
2. Put the file somewhere Files can reach (iCloud Drive, AirDrop, email).
3. **Settings → Import/Export Data → Import Data (CSV)** → **Accounts** or **Balance History** → **Import**.
4. Assign owners to the accounts under **Import Pending**. They aren't counted until you do.

You can import up to 20 accounts at a time. If a row can't be read, nothing is imported and the app tells you what to fix.

:::caution
Importing accounts always adds new ones. Importing a file of accounts you already have creates duplicates.
:::

:::tip
The [Net Worth Calculator](https://wealthtrunk.app/net-worth-calculator.html) can build an accounts file for you.
:::
