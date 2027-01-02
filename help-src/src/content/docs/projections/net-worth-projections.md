---
title: Net Worth forecasts
description: How your account forecasts add up to the Balance Forecast card on the Dashboard.
sidebar:
  order: 2
---
The **Balance Forecast** card on the Dashboard shows where your whole household is headed. It adds up every [account forecast](/help/projections/account-projections/) into one line, month by month.

## How it's calculated

1. Each account included in forecasts is calculated on its own: assets grow with their **Expected Return** and **Monthly Contribution**, and debts shrink with their **Loan Rate** and **Monthly Payment**.
2. Every month, those forecasts are converted to your [default currency](/help/accounts/currency/) and added together. Debts are subtracted.
3. A paid-off debt stays at zero, and an asset stops getting contributions at its owner's [Retirement Age](/help/family/family-profiles/#retirement-age-and-savings-age) but keeps growing.

Only accounts with **Include in Forecasts** on are counted, so excluded accounts like checking, closed accounts, and pensions are left out.

## How far it goes

The forecast runs to the end of the year the last primary profile reaches their **Retirement Age**.

For example, if you're 40 with a Retirement Age of 65, and your spouse is 35 with a Retirement Age of 62, you retire in 25 years and your spouse in 27. The forecast runs 27 years, to the end of the year your spouse turns 62.

## What the card shows

- **Title:** what's being forecast, like **Net Worth Forecast**. The big number is the value at the end of the forecast.
- **Net Worth, Assets, Liabilities, or Liquid Assets:** tap a card in **Net Worth Cards** at the top of the Dashboard to switch the forecast to match. If that card is hidden, tap the forecast's title to choose.
- **Scrub:** drag across the chart to see the forecasted value for any month.
- **Stats:** the number at the top right shows ages, contributions, and more. See [Forecast stats](/help/projections/projection-stats/).

The card follows your [profile selection](/help/getting-started/finding-your-way/#profile-selection). Select just you to see your own forecast, or you and your spouse for the household.

## Today's money

**Settings → Charts & Lists → Inflation Settings** → set **Inflation Rate** and turn on **Show in Today's Money**. Example: $1M in 30 years at 2.5% inflation shows as about $477k.

:::caution
Don't subtract inflation from **Expected Return**. It would be counted twice.
:::

## Retirement income

The forecast stops at retirement and doesn't subtract withdrawals. To estimate the income your forecasted balance could support, use the [Withdrawal stat](/help/projections/projection-stats/#withdrawal) or the FIRE card.

To see whether your money lasts through retirement, build a [scenario](/help/scenarios/). When your [primary scenario](/help/scenarios/#primary-scenario) is for the people selected, the Balance Forecast continues through retirement and spending to life expectancy.

## FIRE

- **FIRE number** = monthly spending × 12 ÷ withdrawal rate
- **Coast FIRE** = what you need invested today to reach your FIRE number by retirement with no more contributions
- Tap the card's title to switch; tap the **gear** to set **Monthly Spending** and withdrawal rate.

FIRE is a simplified estimate (one blended return, no taxes), so it won't exactly match other forecasts.

## Already retired?

Set a person's **Retirement Age** to **Retired** and, once everyone is, forecasts run 40 years with contributions continuing. A [scenario](/help/scenarios/) can also model spending in retirement. Hide the forecast cards if they don't apply.
