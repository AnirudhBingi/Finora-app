# Use Case Validation - Comprehensive Financial Scenario

## User Scenario

### Income
- **Local Income**: $4,000 this month

### Local Expenses
- Groceries: $250
- Rent: $400
- Car EMI: $120
- Car Insurance: $120
- **Total Local Expenses**: $890

### Goals
- **Goal Savings**: $500 (wants to save this month)

### Budgets
- **Groceries Budget**: $200/month (assuming "expenses budget" means groceries)
- **Daily Expenses Budget**: $400/month

### Home Country Expenses
- Loan Payment: 40,000 INR
- Family Expenses: 50,000 INR
- **Total Home Expenses**: 90,000 INR

---

## Expected Calculations

### Local Context

**Income**: $4,000
**Expenses**: $890
**Savings (before goals)**: $4,000 - $890 = **$3,110**
**Goal Contributions**: $500
**Available Balance**: $3,110 - $500 = **$2,610**

**Savings Rate**: ($3,110 / $4,000) × 100 = **77.75%**

### Budget Compliance

**Groceries Budget** ($200/month):
- Spent: $250
- Usage: ($250 / $200) × 100 = **125%** (Exceeded by $50)
- Status: ❌ Over Budget

**Daily Expenses Budget** ($400/month):
- Spent: $250 (groceries) + $120 (car EMI) + $120 (car insurance) = $490
- Wait, this doesn't make sense. Let me reconsider...

Actually, the user said:
- "expenses budget is 200$ per month" - This might be groceries
- "daily expenses budget is 400$ per month" - This might be for daily/misc expenses

If we assume:
- Groceries budget: $200 (spent $250 = 125% exceeded)
- Daily/Misc budget: $400 (for other daily expenses)

But we need to clarify what categories these budgets cover.

### Home Country Context

**Expenses**: 90,000 INR
- Loan Payment: 40,000 INR
- Family Expenses: 50,000 INR

**Conversion** (assuming 1 USD = 83 INR):
- 90,000 INR ≈ $1,084.34 USD

---

## What Should Be Displayed

### Financial Health Screen

**Local Tab:**
- Income: $4,000
- Expenses: $890
- Savings: $3,110
- Savings Rate: 77.75%
- Budget Compliance: Based on groceries budget (125% - exceeded)
- Spending Trend: Compare to previous month
- Top Category: Rent ($400) - 45% of expenses

**Home Tab:**
- Expenses: 90,000 INR (or converted to USD)
- No income shown (if no home income)
- Savings: Negative (if no home income) or calculated from home income

### Analytics Screen

**Overview:**
- Total Income: $4,000
- Total Expenses: $890
- Net Flow: $3,110
- Goal Contributions: $500
- Available Balance: $2,610

**Insights:**
- Budget Exceeded: Groceries budget exceeded by $50
- Savings Rate: Excellent (77.75%)
- Top Spending Category: Rent

**Forecast:**
- Next month predicted spending based on current patterns
- Goal achievement timeline

---

## Issues to Verify

1. ✅ **Balance Calculation**: Does it show $2,610 as available balance?
2. ✅ **Goal Contributions**: Are they deducted from available balance or tracked separately?
3. ✅ **Budget Tracking**: Are budgets properly tracking expenses by category?
4. ✅ **Home Country**: Are home expenses properly converted and shown?
5. ✅ **Savings Rate**: Is it calculated correctly (77.75%)?
6. ✅ **Budget Compliance**: Does it show groceries budget as exceeded?
7. ✅ **Forecast**: Does it account for all expenses including goals?

---

## Testing Checklist

- [ ] Add $4,000 income (local)
- [ ] Add $250 groceries expense (local)
- [ ] Add $400 rent expense (local)
- [ ] Add $120 car EMI expense (local)
- [ ] Add $120 car insurance expense (local)
- [ ] Create $200 groceries budget (local)
- [ ] Create $400 daily expenses budget (local)
- [ ] Create goal with $500 target
- [ ] Add $500 to goal
- [ ] Add 40,000 INR loan payment (home)
- [ ] Add 50,000 INR family expenses (home)
- [ ] Verify balance shows $2,610
- [ ] Verify savings rate shows 77.75%
- [ ] Verify budget compliance shows groceries exceeded
- [ ] Verify home expenses show correctly
- [ ] Verify forecast accounts for all expenses

