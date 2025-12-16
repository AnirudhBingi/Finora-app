# Use Case Analysis - Complete Financial Scenario

## User Scenario Breakdown

### Income
- **Local Income**: $4,000 this month

### Local Expenses
- Groceries: $250
- Rent: $400
- Car EMI: $120
- Car Insurance: $120
- **Total Local Expenses**: $890

### Goals
- **Goal Savings**: $500 (allocated this month)

### Budgets
- **Groceries Budget**: $200/month
- **Daily Expenses Budget**: $400/month (assuming this covers misc daily expenses)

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
- Need to clarify what categories this covers
- If it covers misc expenses: $120 (car EMI) + $120 (car insurance) = $240
- Usage: ($240 / $400) × 100 = **60%** (Under budget)

### Home Country Context

**Expenses**: 90,000 INR
- Loan Payment: 40,000 INR
- Family Expenses: 50,000 INR

**Conversion** (assuming 1 USD = 83 INR):
- 90,000 INR ≈ $1,084.34 USD

---

## Current Implementation Status

### ✅ Working Correctly

1. **Savings Calculation**: 
   - ✅ Income: $4,000
   - ✅ Expenses: $890
   - ✅ Savings: $3,110
   - ✅ Savings Rate: 77.75%

2. **Goal Tracking**:
   - ✅ Goals are tracked separately (not as income)
   - ✅ Goal contributions don't inflate income
   - ✅ Goal completion is automatically tracked

3. **Budget Tracking**:
   - ✅ Budgets filter by `isHomeCountry`
   - ✅ Budget usage calculated from expenses
   - ✅ Budget compliance shows exceeded status

4. **Home vs Local**:
   - ✅ All calculations filter by `isHomeCountry`
   - ✅ Home expenses converted to local currency

### ⚠️ Potential Issues

1. **Available Balance**:
   - ❓ Does balance show $2,610 (after goal contributions)?
   - ❓ Or does it show $3,110 (before goal contributions)?
   - **Current**: Balance shows income - expenses, but goal contributions are tracked separately
   - **Issue**: Goal contributions should reduce available balance conceptually

2. **Budget Category Mapping**:
   - ❓ "Daily expenses budget" - what categories does it cover?
   - ❓ Need to ensure expenses are mapped to correct budget categories

3. **Forecast Accuracy**:
   - ❓ Does forecast account for goal contributions?
   - ❓ Does forecast include home country expenses?

---

## What Should Be Displayed

### Financial Health Screen - Local Tab

**Overview:**
- Income: $4,000
- Expenses: $890
- Savings: $3,110
- Savings Rate: 77.75%
- Goal Contributions: $500 (shown separately)
- Available Balance: $2,610 (if goals reduce balance) or $3,110 (if goals are separate)

**Budget Compliance:**
- Groceries: 125% (Exceeded by $50) ❌
- Daily Expenses: 60% (if applicable) ✅

**Spending Trend:**
- Compare to previous month

**Top Category:**
- Rent: $400 (45% of expenses)

### Financial Health Screen - Home Tab

**Expenses**: 90,000 INR (or converted to USD)
- Loan Payment: 40,000 INR
- Family Expenses: 50,000 INR

**Note**: If no home income, savings would be negative

### Analytics Screen

**Overview:**
- Total Income: $4,000
- Total Expenses: $890
- Net Flow: $3,110
- Goal Contributions: $500
- Available Balance: $2,610 (if goals reduce balance)

**Insights:**
- Budget Exceeded: Groceries budget exceeded by $50
- Savings Rate: Excellent (77.75%)
- Top Spending Category: Rent ($400, 45%)

**Forecast:**
- Next month predicted spending based on current patterns
- Goal achievement timeline

---

## Issues to Fix

### Issue 1: Available Balance Should Account for Goals

**Problem**: Currently, balance = income - expenses, but goal contributions are tracked separately. Conceptually, if you've allocated $500 to a goal, that money is "locked" and shouldn't be available for spending.

**Solution Options**:
1. **Show both balances**:
   - Total Savings: $3,110
   - Available Balance (after goals): $2,610
   - Goal Contributions: $500

2. **Make it configurable**:
   - User preference: "Include goals in available balance" or "Goals are separate"

3. **Current approach (keep as is)**:
   - Balance = Income - Expenses
   - Goals shown separately
   - User understands goals are separate savings

**Recommendation**: Show both - "Total Savings" and "Available Balance (after goals)"

### Issue 2: Budget Category Clarification

**Problem**: "Daily expenses budget" is ambiguous - what categories does it cover?

**Solution**: 
- When creating budget, user selects specific categories
- Budget usage only counts expenses in those categories
- If "daily expenses" budget doesn't match any category, it won't track correctly

### Issue 3: Forecast Should Include Goals

**Problem**: Forecast might not account for goal contributions when predicting future spending.

**Solution**: 
- Include goal contributions in forecast calculations
- Show projected goal achievement dates
- Account for goal contributions in spending predictions

---

## Testing Checklist

- [ ] Add $4,000 income (local)
- [ ] Add $250 groceries expense (local, category: groceries)
- [ ] Add $400 rent expense (local, category: rent)
- [ ] Add $120 car EMI expense (local, category: transportation)
- [ ] Add $120 car insurance expense (local, category: insurance)
- [ ] Create $200 groceries budget (local, category: groceries)
- [ ] Create $400 daily expenses budget (local, categories: transportation, insurance)
- [ ] Create goal with $500 target
- [ ] Add $500 to goal
- [ ] Add 40,000 INR loan payment (home, category: loan)
- [ ] Add 50,000 INR family expenses (home, category: family)
- [ ] Verify balance shows correctly
- [ ] Verify savings rate shows 77.75%
- [ ] Verify budget compliance shows groceries exceeded
- [ ] Verify home expenses show correctly
- [ ] Verify forecast accounts for all expenses
- [ ] Verify analytics show correct insights

---

## Expected Results Summary

### Local Context
- **Income**: $4,000 ✅
- **Expenses**: $890 ✅
- **Savings**: $3,110 ✅
- **Savings Rate**: 77.75% ✅
- **Goal Contributions**: $500 ✅
- **Available Balance**: $2,610 (if goals reduce balance) or $3,110 (if separate) ⚠️

### Budgets
- **Groceries**: 125% exceeded ❌
- **Daily Expenses**: 60% (if applicable) ✅

### Home Context
- **Expenses**: 90,000 INR ✅
- **Converted**: ~$1,084 USD ✅

### Analytics
- **Top Category**: Rent ($400, 45%) ✅
- **Budget Alert**: Groceries exceeded ✅
- **Savings Rate**: Excellent ✅

---

## Conclusion

Most features are working correctly. The main question is whether goal contributions should reduce the available balance. Currently, they're tracked separately, which is fine, but we should clarify this to users by showing both "Total Savings" and "Available Balance (after goals)".

