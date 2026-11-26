// HomeLedger — the whole site's behaviour. Plain ES modules, no libraries,
// no network: every number comes from data.js or from the user's own edits,
// which are kept in this browser's localStorage.
import { CATEGORIES, BUDGETS, MONTHS, INCOME_SOURCES, TRANSACTIONS, GOALS, DEBTS, BENCHMARKS, HOUSEHOLD } from './data.js';
import { donutChart, barChart, escapeHtml } from './charts.js';

const STORE_KEY = 'homeledger-v1';
const CURRENT_MONTH = '2026-11';

// Needs / wants split used by the 50/30/20 planner. School fees, food,
// housing, transport, utilities and healthcare are needs for this family;
// dining out, fun and clothing are wants.
const NEEDS = ['housing', 'food', 'transport', 'utilities', 'education', 'health'];
const WANTS = ['fun', 'clothing'];

export function fmt(n) {
  return `${Number(n).toFixed(1)}M ₫`;
}

export function fmtFull(n) {
  return `${Math.round(n * 1000000).toLocaleString('en-US')} ₫`;
}

export function pct(part, whole) {
  return whole > 0 ? (part / whole) * 100 : 0;
}

// --- Pure calculators (no DOM) -------------------------------------------

// Months to clear a debt by simulating month by month. Interest is charged
// on the balance first, then the payment is applied; the last payment is
// smaller when it covers the rest. Returns months: Infinity when the
// payment does not even cover the interest.
export function payoffPlan(balance, apr, payment) {
  const monthlyRate = apr / 100 / 12;
  if (payment <= 0 || balance <= 0) return { months: 0, totalInterest: 0, totalPaid: 0 };
  if (payment <= balance * monthlyRate) return { months: Infinity, totalInterest: Infinity, totalPaid: Infinity };
  let left = balance;
  let interest = 0;
  let paid = 0;
  let months = 0;
  while (left > 0.005 && months < 600) {
    const thisInterest = left * monthlyRate;
    interest += thisInterest;
    const due = left + thisInterest;
    const pay = Math.min(payment, due);
    paid += pay;
    left = due - pay;
    months += 1;
  }
  return { months, totalInterest: Math.round(interest * 100) / 100, totalPaid: Math.round(paid * 100) / 100 };
}

// Whole months left to reach a savings goal at a fixed monthly amount.
export function monthsToGoal(target, saved, monthly) {
  if (saved >= target) return 0;
  if (monthly <= 0) return Infinity;
  return Math.ceil((target - saved) / monthly);
}

// Months between Nov 2026 (the ledger's current month) and a "YYYY-MM" deadline.
export function monthsUntil(deadlineYm) {
  const [y, m] = deadlineYm.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return null;
  return (y - 2026) * 12 + (m - 11);
}

// --- State (sample data, editable, saved in this browser) -----------------

function defaultState() {
  return {
    income: 38.0,
    transactions: TRANSACTIONS.map((t) => ({ ...t })),
    budgets: { ...BUDGETS },
    goals: GOALS.map((g) => ({ ...g })),
    debts: DEBTS.map((d) => ({ ...d })),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const saved = JSON.parse(raw);
    const base = defaultState();
    return {
      income: typeof saved.income === 'number' ? saved.income : base.income,
      transactions: Array.isArray(saved.transactions) ? saved.transactions : base.transactions,
      budgets: { ...base.budgets, ...(saved.budgets || {}) },
      goals: Array.isArray(saved.goals) ? saved.goals : base.goals,
      debts: Array.isArray(saved.debts) ? saved.debts : base.debts,
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable: the page still works for this visit.
  }
}

export function resetState() {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {
    // ignore
  }
  return defaultState();
}

let state = loadState();

export function currentMonth() {
  return MONTHS.find((m) => m.id === CURRENT_MONTH);
}

export function monthById(id) {
  return MONTHS.find((m) => m.id === id);
}

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || { id, label: id, color: '#475569' };
}

// Spending of the current month, from the (editable) transaction list.
export function spendingByCategory() {
  const out = {};
  for (const c of CATEGORIES) out[c.id] = 0;
  for (const t of state.transactions) {
    if (t.category in out) out[t.category] += Number(t.amount) || 0;
  }
  return out;
}

export function totalSpent() {
  return state.transactions.reduce((s, t) => s + (Number(t.amount) || 0), 0);
}

function navLink(href, label, current) {
  const active = current === href ? ' aria-current="page" class="active"' : '';
  return `<a href="${href}"${active}>${escapeHtml(label)}</a>`;
}

function pageHead(title, intro) {
  return `<h1>${escapeHtml(title)}</h1><p class="intro">${intro}</p>`;
}

function dataNote() {
  return `<p class="note">Sample household: ${escapeHtml(HOUSEHOLD.name)}, ${escapeHtml(HOUSEHOLD.place)} — ` +
    `${escapeHtml(HOUSEHOLD.members)}. Amounts in million VND (1M ₫ = 1,000,000 ₫). ` +
    `Figures are the demo household's own ledger for November 2026; edit any number and the site recalculates. ` +
    `This is a budgeting tool, not personal financial advice.</p>`;
}

// --- Overview ------------------------------------------------------------

function renderOverview() {
  const byCat = spendingByCategory();
  const spent = totalSpent();
  const income = state.income;
  const saved = income - spent;
  const rate = pct(saved, income);
  const segments = CATEGORIES.map((c) => ({ label: c.label, value: byCat[c.id], color: c.color }));
  const over = CATEGORIES.filter((c) => byCat[c.id] > state.budgets[c.id]);
  const onTrack = CATEGORIES.length - over.length;
  const bars = MONTHS.map((m) => ({ label: m.label.replace(' 2026', ''), value: m.spent }));
  const recent = [...state.transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
  const legend = CATEGORIES.map((c) => {
    const v = byCat[c.id];
    return `<li><span class="swatch" style="background:${c.color}"></span>${escapeHtml(c.label)} — <strong>${fmt(v)}</strong> (${pct(v, spent).toFixed(1)}%)</li>`;
  }).join('');
  const alerts = over.length === 0
    ? '<p class="ok">No category is over budget this month.</p>'
    : over.map((c) => {
      const v = byCat[c.id];
      const b = state.budgets[c.id];
      return `<li class="alert">⚠ ${escapeHtml(c.label)} is over budget: spent ${fmt(v)} of ${fmt(b)} planned (${pct(v, b).toFixed(0)}%, ${fmt(v - b)} over).</li>`;
    }).join('');
  const sources = INCOME_SOURCES.map((s) => `<li>${escapeHtml(s.label)} — <strong>${fmt(s.amount)}</strong></li>`).join('');
  const rows = recent.map((t) => `<tr><td>${escapeHtml(t.date.slice(5))}</td><td>${escapeHtml(t.label)}</td><td>${escapeHtml(categoryById(t.category).label)}</td><td class="num">${fmt(t.amount)}</td></tr>`).join('');
  return `
    ${pageHead('November at a glance', 'Income, spending and saving for the Nguyen family — November 2026. Every figure below comes from the ledger; change a transaction and this page updates.')}
    <section class="stats" aria-label="Monthly totals">
      <div class="stat"><span>Income</span><strong>${fmt(income)}</strong><em>${fmtFull(income)} a month</em></div>
      <div class="stat"><span>Spent</span><strong>${fmt(spent)}</strong><em>${state.transactions.length} transactions</em></div>
      <div class="stat"><span>Saved</span><strong>${fmt(saved)}</strong><em>${rate.toFixed(1)}% of income</em></div>
      <div class="stat"><span>Budget health</span><strong>${onTrack} of ${CATEGORIES.length} on track</strong><em>${over.length} over budget</em></div>
    </section>
    <div class="grid-2">
      <section class="card"><h2>Where the money went</h2>
        <div class="chart-wrap">${donutChart(segments)}</div>
        <ul class="legend">${legend}</ul>
      </section>
      <section class="card"><h2>Spending, last 6 months</h2>
        ${barChart(bars, { marker: income, markerLabel: 'income now' })}
        <p class="note">Bars are spending (million ₫). The dashed line is this month's income (${fmt(income)}). Spending stayed below income in all six months.</p>
        <h2>Budget alerts</h2>
        <ul class="alerts">${alerts}</ul>
        <h2>Income sources</h2>
        <ul class="plain">${sources}</ul>
      </section>
    </div>
    <section class="card"><h2>Latest transactions</h2>
      <table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table>
      <p><a href="#/expenses">See all transactions and add your own →</a></p>
    </section>
    ${dataNote()}`;
}

// --- Budget planner (50/30/20) -------------------------------------------

function splitGroups() {
  const byCat = spendingByCategory();
  const needs = NEEDS.reduce((s, id) => s + byCat[id], 0);
  const wants = WANTS.reduce((s, id) => s + byCat[id], 0);
  const saved = state.income - totalSpent();
  return { needs, wants, saved };
}

function renderPlanner() {
  const { needs, wants, saved } = splitGroups();
  const income = state.income;
  const target = { needs: income * 0.5, wants: income * 0.3, saved: income * 0.2 };
  const row = (label, actual, targetAmount) => {
    const aPct = pct(actual, income);
    const tPct = pct(targetAmount, income);
    const diff = actual - targetAmount;
    const note = diff > 0 ? `${fmt(diff)} over target` : `${fmt(-diff)} under target`;
    return `<tr><td>${label}</td><td class="num">${fmt(actual)}</td><td class="num">${aPct.toFixed(1)}%</td><td class="num">${fmt(targetAmount)}</td><td class="num">${tPct.toFixed(0)}%</td><td>${note}</td></tr>`;
  };
  const groupRows = CATEGORIES.map((c) => {
    const group = NEEDS.includes(c.id) ? 'Needs' : 'Wants';
    return `<tr><td>${escapeHtml(c.label)}</td><td>${group}</td><td class="num">${fmt(spendingByCategory()[c.id])}</td></tr>`;
  }).join('');
  return `
    ${pageHead('Budget planner — the 50/30/20 rule', 'Split after-tax income into needs (50%), wants (30%) and saving (20%). Type your own income and the targets move with it.')}
    <section class="card"><h2>Your income</h2>
      <label>Monthly income (million ₫)
        <input id="planner-income" type="number" min="0" step="0.5" value="${income}" />
      </label>
      <p class="note">Change the income and press “Recalculate” — every target below updates. The sample household earns ${fmt(38)} a month.</p>
      <button id="planner-recalc" type="button">Recalculate</button>
      <button id="planner-reset" type="button" class="secondary">Reset to the sample household</button>
      <p id="planner-msg" role="status"></p>
    </section>
    <section class="card"><h2>Target vs actual — November</h2>
      <table><thead><tr><th>Group</th><th class="num">Actual</th><th class="num">Share</th><th class="num">50/30/20 target</th><th class="num">Target share</th><th>Difference</th></tr></thead>
      <tbody>
        ${row('Needs', needs, target.needs)}
        ${row('Wants', wants, target.wants)}
        ${row('Saving', saved, target.saved)}
      </tbody></table>
      <p class="note">Our needs run at ${pct(needs, income).toFixed(1)}% — above the 50% guide — because rent in Hanoi (${fmt(8)}) and school fees (${fmt(4.5)}) are high. That is normal for a family with two school-age children; the rule is a compass, not a pass mark. Wants are low (${pct(wants, income).toFixed(1)}%), so saving still reaches ${pct(saved, income).toFixed(1)}%.</p>
    </section>
    <section class="card"><h2>What if I move money to saving?</h2>
      <label>Move from wants to saving (million ₫ per month)
        <input id="planner-move" type="range" min="0" max="4" step="0.5" value="1" />
        <output id="planner-move-out">1.0M ₫</output>
      </label>
      <p id="planner-move-result"></p>
      <p class="note">Moving 1.0M ₫ a month from wants to saving would lift the savings rate from ${pct(saved, income).toFixed(1)}% to ${pct(saved + 1, income).toFixed(1)}% and shorten the emergency-fund goal by ${monthsToGoal(90, 54, 3)} − ${monthsToGoal(90, 54, 4)} = ${monthsToGoal(90, 54, 3) - monthsToGoal(90, 54, 4)} months.</p>
    </section>
    <section class="card"><h2>Which category is which?</h2>
      <table><thead><tr><th>Category</th><th>Group</th><th class="num">November</th></tr></thead><tbody>${groupRows}</tbody></table>
    </section>
    ${dataNote()}`;
}

function bindPlanner() {
  const incomeInput = document.getElementById('planner-income');
  const msg = document.getElementById('planner-msg');
  document.getElementById('planner-recalc').addEventListener('click', () => {
    const v = Number(incomeInput.value);
    if (!(v > 0)) {
      msg.textContent = 'Enter an income above zero.';
      return;
    }
    state.income = Math.round(v * 10) / 10;
    saveState(state);
    msg.textContent = `Income set to ${fmt(state.income)}. Targets updated.`;
    render();
  });
  document.getElementById('planner-reset').addEventListener('click', () => {
    state = resetState();
    render();
  });
  const move = document.getElementById('planner-move');
  const out = document.getElementById('planner-move-out');
  const result = document.getElementById('planner-move-result');
  const updateMove = () => {
    const x = Number(move.value);
    out.textContent = `${x.toFixed(1)}M ₫`;
    const { saved } = splitGroups();
    const newRate = pct(saved + x, state.income);
    const before = monthsToGoal(90, 54, 3);
    const after = monthsToGoal(90, 54, 3 + x);
    result.textContent = `Saving would become ${fmt(saved + x)} a month (${newRate.toFixed(1)}% of income). The emergency fund would take ${after} months instead of ${before}.`;
  };
  move.addEventListener('input', updateMove);
  updateMove();
}

// --- Expense tracker ------------------------------------------------------

let expenseMonth = CURRENT_MONTH;
let expenseCategory = 'all';
let expenseQuery = '';
let editingId = null;

function renderExpenses() {
  const month = monthById(expenseMonth);
  const isCurrent = expenseMonth === CURRENT_MONTH;
  const cats = CATEGORIES.map((c) => `<option value="${c.id}"${expenseCategory === c.id ? ' selected' : ''}>${escapeHtml(c.label)}</option>`).join('');
  const months = MONTHS.map((m) => `<option value="${m.id}"${expenseMonth === m.id ? ' selected' : ''}>${escapeHtml(m.label)}</option>`).join('');
  let body;
  if (isCurrent) {
    const filtered = state.transactions
      .filter((t) => (expenseCategory === 'all' || t.category === expenseCategory))
      .filter((t) => !expenseQuery || t.label.toLowerCase().includes(expenseQuery.toLowerCase()))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    const total = filtered.reduce((s, t) => s + Number(t.amount), 0);
    const rows = filtered.map((t) => `<tr><td>${escapeHtml(t.date)}</td><td>${escapeHtml(t.label)}</td><td>${escapeHtml(categoryById(t.category).label)}</td><td class="num">${fmt(t.amount)}</td><td><button type="button" data-edit="${t.id}">Edit</button> <button type="button" data-del="${t.id}">Delete</button></td></tr>`).join('');
    body = `
      <p>Showing <strong>${filtered.length}</strong> of ${state.transactions.length} November transactions — total <strong>${fmt(total)}</strong>.</p>
      <table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th><th>Actions</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5">No transactions match this filter.</td></tr>'}</tbody></table>`;
  } else {
    const rows = CATEGORIES.map((c) => `<tr><td>${escapeHtml(c.label)}</td><td class="num">${fmt(month.byCategory[c.id])}</td><td class="num">${pct(month.byCategory[c.id], month.spent).toFixed(1)}%</td></tr>`).join('');
    body = `
      <p class="note">Individual receipts are kept for November only. ${escapeHtml(month.label)} is shown as the ledger's monthly totals by category — they add up to ${fmt(month.spent)}.</p>
      <table><thead><tr><th>Category</th><th class="num">Spent</th><th class="num">Share</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  return `
    ${pageHead('Expense tracker', 'Every receipt, in one list. Add, edit or delete — the totals and the Overview page update at once, and your changes stay saved in this browser.')}
    <section class="card"><h2>November transactions</h2>
      <div class="filters">
        <label>Month <select id="exp-month">${months}</select></label>
        <label>Category <select id="exp-cat"><option value="all">All categories</option>${cats}</select></label>
        <label>Search <input id="exp-q" type="search" value="${escapeHtml(expenseQuery)}" placeholder="e.g. market" /></label>
      </div>
      ${body}
    </section>
    <section class="card"><h2>${editingId ? 'Edit transaction' : 'Add a transaction'}</h2>
      <form id="exp-form">
        <label>Date <input id="exp-date" type="date" value="2026-11-26" required /></label>
        <label>What <input id="exp-label" type="text" maxlength="80" placeholder="e.g. Supermarket groceries" required /></label>
        <label>Category <select id="exp-category">${CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(c.label)}</option>`).join('')}</select></label>
        <label>Amount (million ₫) <input id="exp-amount" type="number" min="0.01" step="0.05" placeholder="1.5" required /></label>
        <button type="submit">${editingId ? 'Save changes' : 'Add transaction'}</button>
        ${editingId ? '<button type="button" id="exp-cancel" class="secondary">Cancel edit</button>' : ''}
      </form>
      <p id="exp-msg" role="status"></p>
      <p class="note">New transactions are added to November 2026 and saved in this browser (localStorage). Use “Reset to the sample household” on the Planner page to restore the original list.</p>
    </section>
    ${dataNote()}`;
}

function bindExpenses() {
  document.getElementById('exp-month').addEventListener('change', (e) => { expenseMonth = e.target.value; render(); });
  document.getElementById('exp-cat').addEventListener('change', (e) => { expenseCategory = e.target.value; render(); });
  document.getElementById('exp-q').addEventListener('input', (e) => { expenseQuery = e.target.value; render(); });
  document.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () => {
    const t = state.transactions.find((x) => x.id === btn.dataset.edit);
    if (!t) return;
    editingId = t.id;
    render();
    document.getElementById('exp-date').value = t.date;
    document.getElementById('exp-label').value = t.label;
    document.getElementById('exp-category').value = t.category;
    document.getElementById('exp-amount').value = t.amount;
  }));
  document.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', () => {
    state.transactions = state.transactions.filter((x) => x.id !== btn.dataset.del);
    saveState(state);
    render();
  }));
  const cancel = document.getElementById('exp-cancel');
  if (cancel) cancel.addEventListener('click', () => { editingId = null; render(); });
  document.getElementById('exp-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('exp-date').value;
    const label = document.getElementById('exp-label').value.trim();
    const category = document.getElementById('exp-category').value;
    const amount = Math.round(Number(document.getElementById('exp-amount').value) * 100) / 100;
    const msg = document.getElementById('exp-msg');
    if (!date || !label || !(amount > 0)) {
      msg.textContent = 'Fill in the date, what it was, and an amount above zero.';
      return;
    }
    if (editingId) {
      const t = state.transactions.find((x) => x.id === editingId);
      if (t) {
        t.date = date; t.label = label; t.category = category; t.amount = amount;
        msg.textContent = `Updated “${label}” (${fmt(amount)}).`;
      }
      editingId = null;
    } else {
      const id = `u${Date.now().toString(36)}`;
      state.transactions.push({ id, date, label, category, amount });
      msg.textContent = `Added “${label}” (${fmt(amount)}). November total is now ${fmt(totalSpent())}.`;
    }
    saveState(state);
    render();
    const after = document.getElementById('exp-msg');
    if (after) after.textContent = msg.textContent;
  });
}

// --- Savings goals ---------------------------------------------------------

function renderGoals() {
  const cards = state.goals.map((g) => {
    const left = Math.max(g.target - g.saved, 0);
    const months = monthsToGoal(g.target, g.saved, g.monthly);
    const done = g.saved >= g.target;
    return `<article class="goal card">
      <h2>${escapeHtml(g.name)}</h2>
      <p>${escapeHtml(g.note)}</p>
      <div class="progress" role="img" aria-label="${pct(g.saved, g.target).toFixed(0)}% saved"><div style="width:${Math.min(pct(g.saved, g.target), 100).toFixed(1)}%"></div></div>
      <p><strong>${fmt(g.saved)}</strong> saved of ${fmt(g.target)} (${pct(g.saved, g.target).toFixed(0)}%) — <strong>${fmt(left)}</strong> to go.</p>
      <p>${done ? 'Goal reached — well done.' : `At ${fmt(g.monthly)} a month: <strong>${months} month${months === 1 ? '' : 's'} to go</strong>.`}</p>
      <p><button type="button" data-add-save="${g.id}" data-amt="0.5">+ 0.5M ₫</button>
      <button type="button" data-add-save="${g.id}" data-amt="1">+ 1.0M ₫</button></p>
    </article>`;
  }).join('');
  const options = state.goals.map((g) => `<option value="${g.id}">${escapeHtml(g.name)}</option>`).join('');
  return `
    ${pageHead('Savings goals', 'Three goals, each with a monthly plan. Add to a goal when you save, and the finish line moves closer.')}
    <div class="grid-2">${cards}</div>
    <section class="card"><h2>How much must I save each month?</h2>
      <label>Goal <select id="goal-calc-select">${options}</select></label>
      <label>Deadline (month) <input id="goal-calc-date" type="month" value="2027-11" /></label>
      <button id="goal-calc-run" type="button">Calculate</button>
      <p id="goal-calc-out" role="status"></p>
      <p class="note">Counts whole months from November 2026. Saving a fixed amount every month is the plan; the calculator tells you how big that amount has to be.</p>
    </section>
    <section class="card"><h2>Add your own goal</h2>
      <form id="goal-form">
        <label>Name <input id="goal-name" type="text" maxlength="60" placeholder="e.g. New motorbike" required /></label>
        <label>Target (million ₫) <input id="goal-target" type="number" min="0.5" step="0.5" placeholder="20" required /></label>
        <label>Monthly saving (million ₫) <input id="goal-monthly" type="number" min="0.1" step="0.1" placeholder="1" required /></label>
        <button type="submit">Add goal</button>
      </form>
      <p id="goal-msg" role="status"></p>
    </section>
    ${dataNote()}`;
}

function bindGoals() {
  document.querySelectorAll('[data-add-save]').forEach((btn) => btn.addEventListener('click', () => {
    const g = state.goals.find((x) => x.id === btn.dataset.addSave);
    if (!g) return;
    g.saved = Math.round((g.saved + Number(btn.dataset.amt)) * 10) / 10;
    saveState(state);
    render();
  }));
  document.getElementById('goal-calc-run').addEventListener('click', () => {
    const g = state.goals.find((x) => x.id === document.getElementById('goal-calc-select').value);
    const date = document.getElementById('goal-calc-date').value;
    const out = document.getElementById('goal-calc-out');
    if (!g) return;
    const months = monthsUntil(date);
    if (months === null) {
      out.textContent = 'Pick a deadline month first.';
      return;
    }
    if (months <= 0) {
      out.textContent = 'That deadline has already passed — pick a month after November 2026.';
      return;
    }
    if (g.saved >= g.target) {
      out.textContent = `${g.name} is already fully saved.`;
      return;
    }
    const need = Math.ceil(((g.target - g.saved) / months) * 100) / 100;
    out.textContent = `To reach ${g.name} (${fmt(g.target)}) by ${date} — ${months} months from now — save ${fmt(need)} a month. At the current ${fmt(g.monthly)} a month it would take ${monthsToGoal(g.target, g.saved, g.monthly)} months.`;
  });
  document.getElementById('goal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('goal-name').value.trim();
    const target = Number(document.getElementById('goal-target').value);
    const monthly = Number(document.getElementById('goal-monthly').value);
    const msg = document.getElementById('goal-msg');
    if (!name || !(target > 0) || !(monthly > 0)) {
      msg.textContent = 'Give the goal a name, a target above zero and a monthly amount above zero.';
      return;
    }
    state.goals.push({ id: `g${Date.now().toString(36)}`, name, note: 'Added by the household.', target, saved: 0, monthly });
    saveState(state);
    render();
    const after = document.getElementById('goal-msg');
    if (after) after.textContent = `Added “${name}” — target ${fmt(target)}, ${fmt(monthly)} a month.`;
  });
}

// --- Debt payoff -----------------------------------------------------------

function renderDebt() {
  const blocks = state.debts.map((d, i) => {
    const plan = payoffPlan(d.balance, d.apr, d.payment);
    const verdict = plan.months === Infinity
      ? `<p class="alert">This payment never clears the debt: it does not cover the monthly interest of ${fmt(d.balance * d.apr / 100 / 12)}. Raise the payment above that.</p>`
      : `<p>Debt-free in <strong>${plan.months} months</strong>. Total interest <strong>${fmt(plan.totalInterest)}</strong>, total paid <strong>${fmt(plan.totalPaid)}</strong>.</p>`;
    return `<article class="card">
      <h2>${escapeHtml(d.name)}</h2>
      <label>Balance (million ₫) <input type="number" min="0" step="0.5" value="${d.balance}" data-debt="${i}" data-field="balance" /></label>
      <label>Annual interest (%) <input type="number" min="0" step="0.5" value="${d.apr}" data-debt="${i}" data-field="apr" /></label>
      <label>Monthly payment (million ₫) <input type="number" min="0" step="0.1" value="${d.payment}" data-debt="${i}" data-field="payment" /></label>
      ${verdict}
      <label>Extra payment each month (million ₫)
        <input type="number" min="0" step="0.5" value="0.5" id="debt-extra-${i}" />
      </label>
      <button type="button" data-debt-extra="${i}">Compare with extra payment</button>
      <p id="debt-extra-out-${i}" role="status"></p>
    </article>`;
  }).join('');
  return `
    ${pageHead('Debt payoff', 'Two debts, one plan each. Change the balance, rate or payment and the payoff time recalculates — interest is charged on the balance every month.')}
    <div class="grid-2">${blocks}</div>
    <section class="card"><h2>How the maths works</h2>
      <p>Each month the lender adds interest (balance × annual rate ÷ 12), then your payment comes off. Paying only the interest leaves the balance unchanged forever; paying more eats into the balance, so the interest — and the time left — shrinks every month.</p>
      <p class="note">Worked example: a 12M ₫ card at 24% a year, paying 1.5M ₫ a month, takes 9 months and costs about 1.2M ₫ in interest. The calculator above reproduces that exactly.</p>
    </section>
    ${dataNote()}`;
}

function bindDebt() {
  document.querySelectorAll('[data-debt]').forEach((input) => input.addEventListener('change', () => {
    const d = state.debts[Number(input.dataset.debt)];
    const v = Number(input.value);
    if (d && v >= 0) {
      d[input.dataset.field] = v;
      saveState(state);
      render();
    }
  }));
  document.querySelectorAll('[data-debt-extra]').forEach((btn) => btn.addEventListener('click', () => {
    const i = Number(btn.dataset.debtExtra);
    const d = state.debts[i];
    const extra = Number(document.getElementById(`debt-extra-${i}`).value) || 0;
    const out = document.getElementById(`debt-extra-out-${i}`);
    const base = payoffPlan(d.balance, d.apr, d.payment);
    const faster = payoffPlan(d.balance, d.apr, d.payment + extra);
    if (base.months === Infinity) {
      out.textContent = 'Raise the base payment above the monthly interest first.';
      return;
    }
    if (extra <= 0) {
      out.textContent = 'Enter an extra amount above zero to compare.';
      return;
    }
    out.textContent = `Paying ${fmt(d.payment + extra)} a month clears it in ${faster.months} months instead of ${base.months} — ${base.months - faster.months} months sooner — and saves ${fmt(base.totalInterest - faster.totalInterest)} of interest.`;
  }));
}

// --- Compare months --------------------------------------------------------

let compareA = '2026-10';
let compareB = '2026-11';

function renderCompare() {
  const a = monthById(compareA);
  const b = monthById(compareB);
  const opts = (sel) => MONTHS.map((m) => `<option value="${m.id}"${m.id === sel ? ' selected' : ''}>${escapeHtml(m.label)}</option>`).join('');
  const rows = CATEGORIES.map((c) => {
    const va = a.byCategory[c.id];
    const vb = b.byCategory[c.id];
    const diff = vb - va;
    const chg = va > 0 ? ((diff / va) * 100).toFixed(1) : '—';
    const arrow = diff > 0 ? '▲' : diff < 0 ? '▼' : '—';
    return `<tr><td>${escapeHtml(c.label)}</td><td class="num">${fmt(va)}</td><td class="num">${fmt(vb)}</td><td class="num">${diff > 0 ? '+' : ''}${diff.toFixed(1)}</td><td class="num">${arrow} ${chg}%</td></tr>`;
  }).join('');
  const diffs = CATEGORIES.map((c) => ({ c, diff: b.byCategory[c.id] - a.byCategory[c.id] }))
    .sort((x, y) => y.diff - x.diff);
  const up = diffs[0];
  const down = diffs[diffs.length - 1];
  const totalDiff = b.spent - a.spent;
  return `
    ${pageHead('Compare months', 'Pick any two months and see every category side by side — what went up, what went down, and by how much.')}
    <section class="card">
      <div class="filters">
        <label>First month <select id="cmp-a">${opts(compareA)}</select></label>
        <label>Second month <select id="cmp-b">${opts(compareB)}</select></label>
      </div>
      <table><thead><tr><th>Category</th><th class="num">${escapeHtml(a.label)}</th><th class="num">${escapeHtml(b.label)}</th><th class="num">Change</th><th class="num">% change</th></tr></thead>
      <tbody>${rows}
      <tr class="total-row"><td><strong>Total spending</strong></td><td class="num"><strong>${fmt(a.spent)}</strong></td><td class="num"><strong>${fmt(b.spent)}</strong></td><td class="num"><strong>${totalDiff > 0 ? '+' : ''}${totalDiff.toFixed(1)}</strong></td><td class="num"><strong>${((totalDiff / a.spent) * 100).toFixed(1)}%</strong></td></tr>
      </tbody></table>
      <p>Biggest rise: <strong>${escapeHtml(up.c.label)} (+${up.diff.toFixed(1)}M ₫)</strong>. Biggest fall: <strong>${escapeHtml(down.c.label)} (${down.diff.toFixed(1)}M ₫)</strong>. Income was ${fmt(a.income)} in ${escapeHtml(a.label)} and ${fmt(b.income)} in ${escapeHtml(b.label)}; saving was ${fmt(a.income - a.spent)} then ${fmt(b.income - b.spent)}.</p>
    </section>
    ${dataNote()}`;
}

function bindCompare() {
  document.getElementById('cmp-a').addEventListener('change', (e) => { compareA = e.target.value; render(); });
  document.getElementById('cmp-b').addEventListener('change', (e) => { compareB = e.target.value; render(); });
}

// --- Tips & benchmarks ------------------------------------------------------

function renderTips() {
  const cards = BENCHMARKS.map((b) => `<article class="card"><h2>${escapeHtml(b.title)}</h2><p>${escapeHtml(b.text)}</p><p class="source">Source: ${escapeHtml(b.source)}</p></article>`).join('');
  return `
    ${pageHead('Tips & benchmarks', "Reference figures for the household's own planning. They explain the rules the planner uses — they are not advice for anyone else's money.")}
    <div class="grid-2">${cards}</div>
    <section class="card"><h2>A note on the numbers</h2>
      <p>Every benchmark above names its source and year. The 50/30/20 split, the 30% housing guide and the 3–6 month emergency fund are rules of thumb used around the world; the CPI figure is Vietnam's own official statistic for 2024. Your household's numbers will differ — that is why every figure in this site can be edited.</p>
      <p class="note">This site is a budgeting tool for one household's planning. It is not personal financial advice.</p>
    </section>
    ${dataNote()}`;
}

// --- Router ------------------------------------------------------------------

const ROUTES = [
  { hash: '#/', title: 'Overview', render: renderOverview, bind: null },
  { hash: '#/planner', title: 'Budget Planner', render: renderPlanner, bind: bindPlanner },
  { hash: '#/expenses', title: 'Expense Tracker', render: renderExpenses, bind: bindExpenses },
  { hash: '#/goals', title: 'Savings Goals', render: renderGoals, bind: bindGoals },
  { hash: '#/debt', title: 'Debt Payoff', render: renderDebt, bind: bindDebt },
  { hash: '#/compare', title: 'Compare Months', render: renderCompare, bind: bindCompare },
  { hash: '#/tips', title: 'Tips & Benchmarks', render: renderTips, bind: null },
];

function currentRoute() {
  const hash = window.location.hash || '#/';
  return ROUTES.find((r) => r.hash === hash) || ROUTES[0];
}

function render() {
  const route = currentRoute();
  document.title = `HomeLedger — ${route.title}`;
  const nav = ROUTES.map((r) => navLink(r.hash, r.title, route.hash)).join('');
  document.getElementById('nav').innerHTML = nav;
  document.getElementById('view').innerHTML = route.render();
  if (route.bind) route.bind();
  window.scrollTo(0, 0);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('hashchange', render);
  render();
}
