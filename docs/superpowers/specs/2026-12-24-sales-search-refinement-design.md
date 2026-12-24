# Sales search refinement: design

**Why.** A visitor should reach a useful answer without learning how to phrase a search. Today "3 bedroom houses in
Bethesda" ends at zero sales (Maryland records have no room counts), and changing any filter means retyping the question.

**What the visitor gets on `/sales`**

1. Each removable filter in the read-back has a ×.
2. One-tap time windows (6 months, 1 year, 2 years) and, when a price is set, one step lower or higher.
3. When fewer than 5 sales match, up to three changes that find more, each with its actual count.
4. Rows in the price, month, bedroom, record-set and ZIP breakdowns narrow the search to that group.

**Rules.** No filter changes without a tap. Counts shown equal the count on the page they open. Every state is a plain
link (shareable, no JavaScript needed) that keeps the dataset and sort. Maryland results without a room filter say they
include homes of every size. Estimates and published studies are untouched. Not included: neighborhood names, which the
records do not contain.

**Approaches**

- **Rewrite the question (chosen).** Filters become a short English query, and the existing parser must read it back to
  exactly the same filters or the link is not offered. The search box always shows what was searched.
- Extra URL parameters over the question: simpler to write, but the box and the results could disagree.
- Client-side filter form: faster updates, but ships state to the browser and fails without JavaScript.
