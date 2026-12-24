# Quote Builder

Two tools for the two moments money shows up on a job: quoting it, and getting paid for it.

**Live: https://iouattarabalde.github.io/quote-builder/**

## Quote tab

Runs the 9 item client intake first. The quote stays locked until all nine are answered,
because a quote given on an incomplete brief is a guess.

Then it assembles the line items: prep, grade, revisions, output, VFX by shot or by day, hard
costs, with a rush multiplier applied to the rate. Market of reference drives the rate, its unit
(hour or day), the currency, the sales tax and the floor together. Change the market and the
quantities already typed follow: 2 days become 16 hours. A rented grading room has its own line,
billed at cost.

**Nothing is dropped in silence.** Work with no rate on the card is named in gold, and the client
text stays hidden until it has one.

**The floor guard is the point.** If the effective rate falls below the floor for the
selected tier, it says so in gold and names the tier. Under floor the answer is reduced scope,
a decline, or a deliberately flagged test rate exception, never a quietly lowered rate.

Output is a plain text quote block, ready to paste, ending in the locked terms.

## Payment tab

Enter what landed. It splits three ways:

| Slice | What it is |
|---|---|
| Sales tax (GST and QST, or HST) | collected for the state, held for quarterly remittance, **not income** |
| Tax reserve | income tax plus both sides of RRQ, set aside on receipt |
| Spendable | what is actually yours |

The subtlety it exists to prevent: the reserve applies to the **fee**, not to the tax
inclusive total. On a $3,600 job invoiced at $4,139.10, reserving on the gross over reserves
by $199.47. The tool always shows which base it is applying to.

## Rate card tab

Your rate card lives on its own tab and feeds the other two. Market tiers on the left, VFX,
rush, tax and reserve on the right. A card saved before December 2026 opens with Quebec converted
from the day to the hour (divided by 8), and a notice stays up until you check it and save. Every tab fits one screen, so nothing here needs scrolling.

## Your rate card is not in this file

No figures ship in the source. The rate card lives in this browser's local storage, which is
why this repo can be public without publishing your rates, your floors, or your exception
policy.

First run opens on the rate card tab. Fill it in, save, and export a JSON backup. Import that
backup to set up another browser or to restore after clearing site data. Clearing browser
data clears the rate card, so keep the export somewhere.

**The figures are cached copies.** `IsmaelOS_FreelanceBusiness.md` owns the rates, floors
and terms. If this tool and that file disagree, the file wins and the tool is what needs
updating. Set the "rates last verified" date when you reconcile them, it shows in the footer
so a stale card is visible rather than silent.

## Notes

Single file HTML/JS, no build step, no dependencies, everything client side. Nothing is sent
anywhere. Google Fonts is the only external request, and it falls back to system fonts.

Open `index.html` in a browser to run it locally. `node --test` checks the calculations and the
terms printed on the quote.
