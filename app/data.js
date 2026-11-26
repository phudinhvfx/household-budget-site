// HomeLedger sample data — a four-person household in Hanoi.
// Every amount is in million VND. The figures are illustrative sample data
// for the demo household; the user can edit every number in the site.
// Consistency rules this file follows (verified by a check script):
//   - each month's category values add up to that month's spending total;
//   - income minus spending equals that month's saving;
//   - November's transactions add up, per category, to November's category values.

export const CATEGORIES = [
  { id: 'housing', label: 'Housing & Rent', color: '#0f766e' },
  { id: 'food', label: 'Food & Groceries', color: '#b45309' },
  { id: 'transport', label: 'Transport', color: '#1d4ed8' },
  { id: 'education', label: 'Education', color: '#7c3aed' },
  { id: 'health', label: 'Healthcare', color: '#be185d' },
  { id: 'utilities', label: 'Utilities & Bills', color: '#475569' },
  { id: 'fun', label: 'Dining Out & Fun', color: '#ea580c' },
  { id: 'clothing', label: 'Clothing & Personal', color: '#059669' },
];

// Monthly budget limits per category (million VND). Two categories are
// deliberately over budget in November so the warning state is real:
// Dining Out & Fun 2.6 spent vs 2.5 planned, Clothing 1.5 vs 1.4 planned.
export const BUDGETS = {
  housing: 8.0,
  food: 7.5,
  transport: 3.0,
  education: 5.0,
  health: 2.0,
  utilities: 2.5,
  fun: 2.5,
  clothing: 1.4,
};

// Six months of history. "byCategory" must sum to "spent" for each month.
export const MONTHS = [
  {
    id: '2026-06', label: 'Jun 2026', income: 36.0, spent: 29.8,
    byCategory: { housing: 8.0, food: 6.9, transport: 2.6, education: 4.2, health: 1.3, utilities: 2.3, fun: 2.4, clothing: 2.1 },
  },
  {
    id: '2026-07', label: 'Jul 2026', income: 36.0, spent: 30.2,
    byCategory: { housing: 8.0, food: 7.0, transport: 2.7, education: 4.4, health: 1.4, utilities: 2.5, fun: 2.5, clothing: 1.7 },
  },
  {
    id: '2026-08', label: 'Aug 2026', income: 37.0, spent: 29.5,
    byCategory: { housing: 8.0, food: 6.8, transport: 2.5, education: 4.3, health: 1.2, utilities: 2.2, fun: 2.6, clothing: 1.9 },
  },
  {
    id: '2026-09', label: 'Sep 2026', income: 37.0, spent: 30.8,
    byCategory: { housing: 8.0, food: 7.4, transport: 2.9, education: 4.6, health: 1.6, utilities: 2.4, fun: 2.5, clothing: 1.4 },
  },
  {
    id: '2026-10', label: 'Oct 2026', income: 38.0, spent: 30.1,
    byCategory: { housing: 8.0, food: 7.1, transport: 2.7, education: 4.4, health: 1.4, utilities: 2.3, fun: 2.7, clothing: 1.5 },
  },
  {
    id: '2026-11', label: 'Nov 2026', income: 38.0, spent: 30.5,
    byCategory: { housing: 8.0, food: 7.2, transport: 2.8, education: 4.5, health: 1.5, utilities: 2.4, fun: 2.6, clothing: 1.5 },
  },
];

export const INCOME_SOURCES = [
  { label: "Parent A's salary", amount: 22.0 },
  { label: "Parent B's salary", amount: 14.0 },
  { label: 'Side income (weekend tutoring)', amount: 2.0 },
];

// November 2026 transactions. Per-category sums equal November's byCategory:
// housing 8.0, food 7.2, transport 2.8, education 4.5, health 1.5,
// utilities 2.4, fun 2.6, clothing 1.5 — total 30.5.
export const TRANSACTIONS = [
  { id: 't01', date: '2026-11-01', label: 'Monthly rent', category: 'housing', amount: 8.0 },
  { id: 't02', date: '2026-11-01', label: 'Streaming subscriptions', category: 'fun', amount: 0.5 },
  { id: 't03', date: '2026-11-02', label: 'Bus & metro passes', category: 'transport', amount: 0.8 },
  { id: 't04', date: '2026-11-03', label: 'Wet market groceries', category: 'food', amount: 2.4 },
  { id: 't05', date: '2026-11-05', label: 'Motorbike fuel', category: 'transport', amount: 1.2 },
  { id: 't06', date: '2026-11-06', label: "Children's school tuition", category: 'education', amount: 3.0 },
  { id: 't07', date: '2026-11-08', label: 'Pharmacy', category: 'health', amount: 0.9 },
  { id: 't08', date: '2026-11-09', label: 'Electricity bill', category: 'utilities', amount: 1.1 },
  { id: 't09', date: '2026-11-09', label: 'Water & internet', category: 'utilities', amount: 0.7 },
  { id: 't10', date: '2026-11-10', label: 'Supermarket groceries', category: 'food', amount: 1.8 },
  { id: 't11', date: '2026-11-12', label: 'English class fees', category: 'education', amount: 1.5 },
  { id: 't12', date: '2026-11-14', label: 'Family dinner out', category: 'fun', amount: 1.3 },
  { id: 't13', date: '2026-11-15', label: 'Mobile phone plans', category: 'utilities', amount: 0.6 },
  { id: 't14', date: '2026-11-16', label: "Winter jackets for the kids", category: 'clothing', amount: 1.5 },
  { id: 't15', date: '2026-11-17', label: 'Wet market groceries', category: 'food', amount: 1.6 },
  { id: 't16', date: '2026-11-19', label: 'Ride-hailing', category: 'transport', amount: 0.8 },
  { id: 't17', date: '2026-11-21', label: 'Dental check-up', category: 'health', amount: 0.6 },
  { id: 't18', date: '2026-11-22', label: 'Cinema — family movie night', category: 'fun', amount: 0.8 },
  { id: 't19', date: '2026-11-24', label: 'Supermarket groceries', category: 'food', amount: 1.4 },
];

export const GOALS = [
  { id: 'g1', name: 'Emergency fund', note: '3 months of spending, kept in a savings account', target: 90.0, saved: 54.0, monthly: 3.0 },
  { id: 'g2', name: "Children's education fund", note: 'For next school year fees and books', target: 60.0, saved: 18.0, monthly: 2.0 },
  { id: 'g3', name: 'Family holiday in Da Lat', note: 'Four days, train + guesthouse + meals', target: 15.0, saved: 9.0, monthly: 1.5 },
];

export const DEBTS = [
  { id: 'd1', name: 'Credit card', balance: 12.0, apr: 24, payment: 1.5 },
  { id: 'd2', name: 'Motorbike loan', balance: 24.0, apr: 12, payment: 2.2 },
];

// Reference figures shown on the Tips page. Each carries its source and year;
// nothing here is presented as personal financial advice.
export const BENCHMARKS = [
  {
    title: 'The 50/30/20 rule',
    text: 'Spend about 50% of after-tax income on needs, 30% on wants and 20% on saving and extra debt payments. A popular budgeting rule of thumb.',
    source: 'Elizabeth Warren & Amelia Warren Tyagi, "All Your Worth" (2005)',
  },
  {
    title: 'Housing under 30% of income',
    text: 'A household spending more than 30% of its income on housing is commonly described as cost-burdened. Ours is at 21% (8.0 of 38.0 million VND).',
    source: 'US Department of Housing and Urban Development (HUD), 30% rule',
  },
  {
    title: 'Emergency fund: 3–6 months of spending',
    text: 'Keep three to six months of essential spending in an account you can reach quickly. Our goal of 90 million VND is about three months of our spending.',
    source: 'US Consumer Financial Protection Bureau (CFPB) guidance',
  },
  {
    title: 'Prices in Vietnam rose 3.62% in 2024',
    text: 'Consumer prices (CPI) rose 3.62% in 2024. When a category grows faster than that for several months, it is worth a closer look rather than a one-off spike.',
    source: 'General Statistics Office of Vietnam (GSO), 2024',
  },
  {
    title: 'Rough conversion',
    text: 'About 25,000 VND per US dollar (late 2026, approximate). Our November income of 38 million VND is roughly $1,520.',
    source: 'Market rate, approximate — November 2026',
  },
];

export const HOUSEHOLD = {
  name: 'The Nguyen Family',
  place: 'Hanoi, Vietnam',
  members: '2 adults, 2 children (ages 9 and 6)',
  month: '2026-11',
};
