/* Comparison tables (.tool-table--compare) on narrow screens.

   Below the stacking breakpoint in calculator.css each row is already a
   card; this turns the row heading into a toggle so the cards start closed,
   like the FAQ list. The `is-collapsible` class is only added here, so
   without JavaScript every row stays open. On wider screens the table is a
   normal table and the headings are plain row headers again. */
(function () {
    var STACKED = window.matchMedia('(max-width: 760px)');

    function setOpen(row, open) {
        row.classList.toggle('is-open', open);
        var th = row.querySelector('th');
        if (th && STACKED.matches) {
            th.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
    }

    function syncMode(table) {
        var headings = table.querySelectorAll('tbody th');
        for (var i = 0; i < headings.length; i++) {
            var th = headings[i];
            if (STACKED.matches) {
                th.setAttribute('role', 'button');
                th.setAttribute('tabindex', '0');
                th.setAttribute('aria-expanded', th.parentNode.classList.contains('is-open') ? 'true' : 'false');
            } else {
                th.removeAttribute('role');
                th.removeAttribute('tabindex');
                th.removeAttribute('aria-expanded');
            }
        }
    }

    function init() {
        var tables = document.querySelectorAll('.tool-table--compare');
        Array.prototype.forEach.call(tables, function (table) {
            table.classList.add('is-collapsible');
            syncMode(table);

            function toggleFrom(target) {
                if (!STACKED.matches) { return; }
                var th = target.closest('tbody th');
                if (!th || !table.contains(th)) { return; }
                setOpen(th.parentNode, !th.parentNode.classList.contains('is-open'));
            }

            table.addEventListener('click', function (e) {
                toggleFrom(e.target);
            });

            table.addEventListener('keydown', function (e) {
                if (e.key !== 'Enter' && e.key !== ' ') { return; }
                if (!e.target.closest('tbody th')) { return; }
                e.preventDefault();
                toggleFrom(e.target);
            });

            var onChange = function () { syncMode(table); };
            if (STACKED.addEventListener) {
                STACKED.addEventListener('change', onChange);
            } else if (STACKED.addListener) {
                STACKED.addListener(onChange);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
