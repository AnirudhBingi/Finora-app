// Debug utility to verify balance calculations
import { Expense } from '../types';

export function debugBalanceCalculation(expense: Expense) {
  const { paidBy, splitBetween, amount, title } = expense;
  const splitAmount = amount / splitBetween.length;
  
  console.log(`\n=== BALANCE DEBUG: ${title} ===`);
  console.log(`Total Amount: $${amount}`);
  console.log(`Split Between: ${splitBetween.length} people`);
  console.log(`Each Person's Share: $${splitAmount.toFixed(2)}`);
  console.log(`Paid By: ${paidBy}`);
  
  console.log(`\nBalance Changes:`);
  splitBetween.forEach(userId => {
    if (userId === paidBy) {
      console.log(`${userId} (payer): Paid $${amount}, owes $${splitAmount.toFixed(2)} = Net: +$${(amount - splitAmount).toFixed(2)} (others owe them)`);
    } else {
      console.log(`${userId}: Owes $${splitAmount.toFixed(2)} to ${paidBy}`);
    }
  });
  
  return {
    totalPaid: amount,
    splitAmount,
    payerNet: amount - splitAmount,
    othersOwe: splitAmount
  };
}

// Example: $150 expense split among 5 people, you paid
// You paid: $150
// Your share: $150 ÷ 5 = $30
// Others owe you: $150 - $30 = $120 total ($30 each from 4 people)
// Your net balance: +$120 (you're owed $120)