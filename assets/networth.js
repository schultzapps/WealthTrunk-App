/* ============================================================
   WealthTrunk — Net Worth calculator + CSV export
   ------------------------------------------------------------
   Quick assets/liabilities entry that ends in a CSV the app's
   importer accepts as-is.

   The export mirrors Resources/import_accounts_template.csv and
   must satisfy Services/DataImportHelper.swift:
     - blank lines and '#' comments are skipped, so the
       instructional preamble is safe to include
     - columns are resolved BY HEADER NAME, not position
     - NO COMMAS in any field — older app versions split on
       every ',' even inside quotes
     - liabilities carry negative balances
     - every number must parse as a Double or the file is rejected
   ============================================================ */
(function () {
    'use strict';

    /* Account types, matched exactly against the app's
       Resources/Account Metadata JSON/account_metadata.json.
       A value the app doesn't recognize falls back to "Cash" on import,
       so these strings must stay in sync. */
    var ASSET_TYPES = [
        { group: 'Cash', types: ['Checking', 'Savings', 'High Yield Savings', 'Money Market', 'Cash'] },
        { group: 'Investments', types: ['Brokerage', 'Retirement', 'HSA', 'Crypto', 'Trust Account', 'ESPP', 'Private Equity', 'Precious Metals'] },
        { group: 'Property', types: ['Real Estate', 'Vehicle', 'Collectibles'] },
        { group: 'Education', types: ['529 Education', 'Coverdell ESA'] },
        { group: 'Custodial', types: ['UTMA/UGMA', 'Custodial Brokerage'] },
        { group: 'Future Income', types: ['Employer Pension', 'State Pension', 'Annuity'] },
        { group: 'Other Assets', types: ['Other Asset', 'Other Liquid Asset'] }
    ];
    var LIABILITY_TYPES = [
        { group: 'Credit Cards', types: ['Credit Card'] },
        { group: 'Mortgages', types: ['Mortgage'] },
        { group: 'Loans', types: ['Vehicle Loan', 'Personal Loan', 'Student Loan', 'HELOC', 'Business Loan'] },
        { group: 'Other Liabilities', types: ['Tax Liability', 'Medical Debt', 'Family Loan', 'Other Liability'] }
    ];

    /* No tax-status control on this page: it is a two-column net worth tally, and
       tax treatment is per-account detail the app asks for properly. Every row
       exports as "None", which the importer accepts as-is, so the user sets the
       real status once the accounts are in the app. Deliberately no local copy of
       the app's status list — an unused list here would drift from
       AccountTaxStatus without anything catching it. */

    /* Reverse of the two tables above: account type -> its group. Derived rather
       than written out again so the breakdown chart can never drift from the
       <optgroup> labels the picker shows. */
    var TYPE_GROUP = (function () {
        var map = {};
        ASSET_TYPES.concat(LIABILITY_TYPES).forEach(function (g) {
            g.types.forEach(function (t) { map[t] = g.group; });
        });
        return map;
    })();

    /* Group display order per kind, matching the app's AccountGroup enum so the
       web breakdown stacks in the same sequence the app's chart does. */
    var ASSET_GROUP_ORDER = ASSET_TYPES.map(function (g) { return g.group; });
    var LIABILITY_GROUP_ORDER = LIABILITY_TYPES.map(function (g) { return g.group; });

    /* Each side gets its own tonal ramp — assets teal, liabilities warm — so
       the family alone says which bar a swatch belongs to. These are CSS custom
       property numbers; the hexes (and their per-theme steps) live in
       calculator.css. Slots 1-7 are the teal ramp, 8-11 the warm one, dark to
       light, so no asset group can ever share a color with a liability group. */
    var ASSET_RAMP = [1, 2, 3, 4, 5, 6, 7];
    var LIABILITY_RAMP = [8, 9, 10, 11];

    function groupFor(row) {
        return TYPE_GROUP[row.type] ||
            (row.kind === 'asset' ? 'Other Assets' : 'Other Liabilities');
    }

    /* The app's accounts template header, in order. Position doesn't matter to
       the parser, but matching the template keeps the file recognizable. */
    var HEADER = [
        'ID', 'Nickname', 'BankName', 'AccountType', 'TaxStatus', 'IsClosed',
        'InProjection', 'MonthlyContribution', 'ContributionGrowthRate',
        'ReturnRate', 'LoanRate', 'MonthlyPayment', 'Note', 'CurrentBalance',
        'BalanceDate', 'AccountCurrency', 'LogoDomain', 'Owners'
    ];

    /* Seed rows so the page is useful before any typing. */
    var SEED_ASSETS = [
        { name: 'Primary', type: 'Checking', amount: 5000 },
        { name: 'Emergency Fund', type: 'Savings', amount: 15000 },
        { name: 'Investments', type: 'Brokerage', amount: 40000 },
        { name: '401(k)', type: 'Retirement', amount: 120000 },
        { name: 'Our House', type: 'Real Estate', amount: 450000 }
    ];
    var SEED_LIABILITIES = [
        { name: 'Home Mortgage', type: 'Mortgage', amount: 320000 },
        { name: 'Everyday Card', type: 'Credit Card', amount: 4000 }
    ];

    var STORE_KEY = 'wtnetworth_rows';

    /* This page doesn't load calculator.js, which defines its own copy for the
       other tools' animated values. */
    var reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Symbol and separators follow the browser locale (WTCurrency).
       Purely cosmetic — no conversion is applied to any amount. */
    var groupFmt = window.WTCurrency.group;
    function money(v) { return window.WTCurrency.format(Math.abs(v) < 0.5 ? 0 : v); }

    /* Older app versions split rows on ',' with no quote handling, so a
       comma in any field would shift every later column. Strip them (plus
       newlines) rather than quoting, so the file imports in every version. */
    function csvSafe(text) {
        return String(text == null ? '' : text)
            .replace(/[",\r\n]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function init() {
        var root = document.getElementById('networth-tool');
        if (!root) return;

        var assetsBody = document.getElementById('assets-rows');
        var liabilitiesBody = document.getElementById('liabilities-rows');
        var totalAssetsEl = document.getElementById('total-assets');
        var totalLiabilitiesEl = document.getElementById('total-liabilities');
        var netWorthEl = document.getElementById('net-worth-value');
        var stackAssets = document.getElementById('stack-assets');
        var stackLiabilities = document.getElementById('stack-liabilities');
        var stackLegend = document.getElementById('nw-stack-legend');
        var breakdownTable = document.getElementById('nw-breakdown-table');
        var rowCountEl = document.getElementById('row-count');

        var rows = load();

        function load() {
            try {
                var raw = localStorage.getItem(STORE_KEY);
                if (raw) {
                    var parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length) return parsed;
                }
            } catch (e) { /* fall through to seeds */ }
            return SEED_ASSETS.map(function (r) { return mk(r, 'asset'); })
                .concat(SEED_LIABILITIES.map(function (r) { return mk(r, 'liability'); }));
        }
        function mk(r, kind) {
            return { id: Math.random().toString(36).slice(2), kind: kind,
                     name: r.name, type: r.type, amount: r.amount };
        }
        function save() {
            try { localStorage.setItem(STORE_KEY, JSON.stringify(rows)); }
            catch (e) { /* private browsing */ }
        }

        function optionsFor(kind, selected) {
            var groups = kind === 'asset' ? ASSET_TYPES : LIABILITY_TYPES;
            return groups.map(function (g) {
                var opts = g.types.map(function (t) {
                    return '<option value="' + t + '"' +
                        (t === selected ? ' selected' : '') + '>' + t + '</option>';
                }).join('');
                return '<optgroup label="' + g.group + '">' + opts + '</optgroup>';
            }).join('');
        }

        function renderRows() {
            [['asset', assetsBody], ['liability', liabilitiesBody]].forEach(function (pair) {
                var kind = pair[0], body = pair[1];
                body.innerHTML = '';
                rows.filter(function (r) { return r.kind === kind; }).forEach(function (r) {
                    var div = document.createElement('div');
                    div.className = 'nw-row';
                    div.innerHTML =
                        '<input class="nw-name" type="text" value="' +
                            r.name.replace(/"/g, '&quot;') +
                            '" aria-label="Account name" placeholder="Account name">' +
                        '<span class="select-wrap nw-type-wrap">' +
                            '<select class="nw-type" aria-label="Account type">' +
                            optionsFor(kind, r.type) + '</select></span>' +
                        '<span class="currency-input nw-amount-wrap">' +
                            '<span class="prefix">' + window.WTCurrency.symbol + '</span>' +
                            '<input class="nw-amount" type="text" inputmode="numeric" ' +
                            'value="' + groupFmt.format(r.amount) + '" aria-label="Amount"></span>' +
                        '<button type="button" class="nw-remove" aria-label="Remove ' +
                            r.name.replace(/"/g, '&quot;') + '">' +
                            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
                            'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
                            'aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/>' +
                            '<line x1="6" y1="6" x2="18" y2="18"/></svg></button>';

                    div.querySelector('.nw-name').addEventListener('input', function (e) {
                        r.name = e.target.value; save(); recalc();
                    });
                    div.querySelector('.nw-type').addEventListener('change', function (e) {
                        r.type = e.target.value; save();
                    });
                    var amt = div.querySelector('.nw-amount');
                    amt.addEventListener('input', function (e) {
                        var digits = e.target.value.replace(/[^0-9]/g, '');
                        r.amount = digits === '' ? 0 : parseInt(digits, 10);
                        e.target.value = digits === '' ? '' : groupFmt.format(r.amount);
                        save(); recalc();
                    });
                    amt.addEventListener('blur', function (e) {
                        e.target.value = groupFmt.format(r.amount);
                    });
                    div.querySelector('.nw-remove').addEventListener('click', function () {
                        rows = rows.filter(function (x) { return x !== r; });
                        save(); renderRows(); recalc();
                    });
                    body.appendChild(div);
                });
            });
        }

        /* Totals per group for one kind, in the app's group order, each carrying
           the ramp step it should be painted with. Zero-value groups are dropped.

           Steps are spread evenly across the side's ramp rather than taken
           consecutively: three asset groups become the darkest, middle, and
           lightest teal instead of three neighbouring shades that look alike.
           Mirrors spacedIndices() in the app's ChartLegend. */
        function groupTotals(kind) {
            var order = kind === 'asset' ? ASSET_GROUP_ORDER : LIABILITY_GROUP_ORDER;
            var ramp = kind === 'asset' ? ASSET_RAMP : LIABILITY_RAMP;
            var sums = {};
            rows.forEach(function (r) {
                if (r.kind !== kind) return;
                var g = groupFor(r);
                sums[g] = (sums[g] || 0) + Math.abs(r.amount);
            });
            /* Largest first, as the app's chart does. Sorting by size also puts
               the ramp to work: step 0 (darkest, or lightest on the dark card)
               always lands on the biggest group, so weight reads left-to-right
               in both length and shade. Ties fall back to the app's group order,
               which `order` already establishes. */
            var present = order.filter(function (g) { return sums[g] > 0; })
                .sort(function (a, b) { return sums[b] - sums[a]; });
            return present.map(function (g, i) {
                var step = present.length === 1
                    ? Math.floor(ramp.length / 2)
                    : Math.round(i * (ramp.length - 1) / (present.length - 1));
                return { group: g, value: sums[g], slot: ramp[step] };
            });
        }

        function renderStack(el, data, kindTotal, scale) {
            el.innerHTML = '';
            if (!data.length || kindTotal <= 0) return;

            /* Both bars share one currency scale set by the larger side, so the
               assets and liabilities bars are directly comparable by length. */
            el.style.width = (scale > 0 ? kindTotal / scale * 100 : 0) + '%';

            data.forEach(function (d) {
                var share = d.value / kindTotal;              // within its own side
                var seg = document.createElement('div');
                seg.className = 'nw-stack-seg';
                seg.style.width = (share * 100) + '%';
                seg.style.setProperty('--seg-color', 'var(--series-' + d.slot + ')');

                // The bars carry shape only; every number lives in the row
                // total, the hover tooltip, and the table view.
                seg.title = d.group + ' — ' + money(d.value) +
                    ' (' + Math.round(share * 100) + '%)';

                el.appendChild(seg);
            });
        }

        function renderLegend(assetData, liabilityData) {
            var seen = {};
            var items = assetData.concat(liabilityData).filter(function (d) {
                if (seen[d.group]) return false;
                seen[d.group] = true;
                return true;
            });
            stackLegend.innerHTML = items.map(function (d) {
                return '<span class="legend-item">' +
                    '<span class="legend-swatch" style="--seg-color: var(--series-' +
                    d.slot + ')"></span>' + d.group + '</span>';
            }).join('');
        }

        function renderTable(assetData, liabilityData, assets, liabilities) {
            var body = breakdownTable.querySelector('tbody');
            var out = '';
            [['Assets', assetData, assets], ['Liabilities', liabilityData, liabilities]]
                .forEach(function (pair) {
                    var name = pair[0], data = pair[1], total = pair[2];
                    out += '<tr class="nw-table-kind"><th scope="rowgroup">' + name +
                        '</th><th scope="col">' + money(total) + '</th><th></th></tr>';
                    data.forEach(function (d) {
                        out += '<tr><td>' + d.group + '</td><td>' + money(d.value) +
                            '</td><td>' + Math.round(d.value / total * 100) + '%</td></tr>';
                    });
                });
            body.innerHTML = out;
        }

        function recalc() {
            var assets = 0, liabilities = 0;
            rows.forEach(function (r) {
                if (r.kind === 'asset') assets += r.amount;
                else liabilities += r.amount;
            });
            var net = assets - liabilities;
            totalAssetsEl.textContent = money(assets);
            totalLiabilitiesEl.textContent = money(liabilities);
            netWorthEl.textContent = money(net);
            netWorthEl.classList.toggle('is-negative', net < 0);

            var assetData = groupTotals('asset');
            var liabilityData = groupTotals('liability');
            var scale = Math.max(assets, liabilities, 1);

            renderStack(stackAssets, assetData, assets, scale);
            renderStack(stackLiabilities, liabilityData, liabilities, scale);
            renderLegend(assetData, liabilityData);
            renderTable(assetData, liabilityData, assets, liabilities);

            if (rowCountEl) {
                var n = rows.length;
                rowCountEl.textContent = n + (n === 1 ? ' account' : ' accounts');
            }
        }

        function addRow(kind) {
            rows.push(mk({
                name: '',
                type: kind === 'asset' ? 'Checking' : 'Credit Card',
                amount: 0
            }, kind));
            save(); renderRows(); recalc();
            // Focus the name field of the row just added.
            var body = kind === 'asset' ? assetsBody : liabilitiesBody;
            var inputs = body.querySelectorAll('.nw-name');
            if (inputs.length) inputs[inputs.length - 1].focus();
        }

        /* Segment widths are percentages and colors are custom properties, so
           resizing and theme flips are handled by CSS without a re-render. */

        document.getElementById('add-asset').addEventListener('click', function () { addRow('asset'); });
        document.getElementById('add-liability').addEventListener('click', function () { addRow('liability'); });

        var resetBtn = document.getElementById('reset-rows');
        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                rows = SEED_ASSETS.map(function (r) { return mk(r, 'asset'); })
                    .concat(SEED_LIABILITIES.map(function (r) { return mk(r, 'liability'); }));
                save(); renderRows(); recalc();
            });
        }

        /* Mobile "Calculate" button: scrolls the results into view. The totals
           are already live on every keystroke, so there's nothing to compute —
           this just delivers the payoff the button implies once the inputs
           stack above the result card. Mirrors the other calculators. */
        var jumpBtn = document.getElementById('calc-jump');
        if (jumpBtn) {
            jumpBtn.addEventListener('click', function () {
                var card = document.querySelector('.result-card');
                if (!card) return;
                // scrollIntoView ignores the fixed navbar, which would cover the
                // headline figure. Measure the bar and scroll manually so the
                // card clears it, with a little breathing room.
                var nav = document.querySelector('.navbar');
                var offset = (nav ? nav.getBoundingClientRect().height : 0) + 12;
                var top = card.getBoundingClientRect().top + window.pageYOffset - offset;
                window.scrollTo({
                    top: Math.max(top, 0),
                    behavior: reduceMotion ? 'auto' : 'smooth'
                });
                if (typeof gtag === 'function') {
                    gtag('event', 'calculator_calculate', {
                        calculator: 'networth', app: 'wealthtrunk'
                    });
                }
            });
        }

        /* ------------------------------------------------------------
           CSV export
           ------------------------------------------------------------ */
        function buildCSV() {
            // Local, not toISOString(): UTC is already tomorrow on a US evening.
            var now = new Date();
            var today = now.getFullYear() + '-' +
                String(now.getMonth() + 1).padStart(2, '0') + '-' +
                String(now.getDate()).padStart(2, '0');
            var lines = [
                '# WealthTrunk account import — generated ' + today +
                    ' by wealthtrunk.app/net-worth-calculator.html',
                HEADER.join(',')
            ];

            rows.forEach(function (r) {
                var amount = r.kind === 'liability' ? -Math.abs(r.amount) : Math.abs(r.amount);
                var name = csvSafe(r.name) || (r.kind === 'asset' ? 'Asset' : 'Liability');
                var record = {
                    ID: '',
                    Nickname: name,
                    BankName: '',
                    AccountType: csvSafe(r.type),
                    TaxStatus: 'None',
                    IsClosed: 'FALSE',
                    InProjection: 'TRUE',
                    MonthlyContribution: '0',
                    ContributionGrowthRate: '0',
                    ReturnRate: '0',
                    LoanRate: '0',
                    MonthlyPayment: '0',
                    Note: '',
                    CurrentBalance: String(amount),
                    BalanceDate: today,
                    AccountCurrency: '',
                    LogoDomain: '',
                    Owners: ''
                };
                lines.push(HEADER.map(function (col) { return record[col]; }).join(','));
            });

            return lines.join('\n') + '\n';
        }

        document.getElementById('export-csv').addEventListener('click', function () {
            var blob = new Blob([buildCSV()], { type: 'text/csv;charset=utf-8;' });
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = 'wealthtrunk-accounts.csv';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);

            var note = document.getElementById('export-done');
            if (note) note.hidden = false;

            if (typeof gtag === 'function') {
                gtag('event', 'networth_csv_export', {
                    accounts: rows.length, app: 'wealthtrunk'
                });
            }
        });

        renderRows();
        recalc();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
