/**
 * ✅ CONVERTED: From services/dataExportService.ts
 * Data export utility functions
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { format } from 'date-fns';
import { PersonalExpense, Budget, FinancialGoal } from '../types';
import { personalFinanceService } from '../services/facade/personalFinanceService';

export interface ExportOptions {
  type: 'expenses' | 'budgets' | 'goals' | 'analytics' | 'summary';
  format: 'CSV' | 'Excel' | 'PDF';
  dateRange?: {
    start: Date;
    end: Date;
  };
  includeCategories?: boolean;
  includeNotes?: boolean;
  mode?: 'local' | 'home';
}

export interface ExportResult {
  success: boolean;
  filePath?: string;
  error?: string;
}

interface AnalyticsPayload {
  expenses: PersonalExpense[];
  budgets?: Budget[];
  goals?: FinancialGoal[];
  currency?: string;
  reportTitle?: string;
}

async function loadFinancialSnapshot(userId: string): Promise<AnalyticsPayload> {
  const [expenses, budgets, goals] = await Promise.all([
    personalFinanceService.getPersonalExpenses(userId),
    personalFinanceService.getBudgets(userId),
    personalFinanceService.getFinancialGoals(userId),
  ]);

  const currency =
    expenses.find((expense) => expense.currency)?.currency ||
    budgets.find((budget) => budget.currency)?.currency ||
    goals.find((goal) => goal.currency)?.currency ||
    'USD';

  return {
    expenses,
    budgets,
    goals,
    currency,
  };
}

function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

/**
 * Export transaction history
 */
export async function exportExpenses(
  expenses: PersonalExpense[],
  formatType: 'CSV' | 'Excel' | 'PDF',
  options?: ExportOptions
): Promise<ExportResult> {
  try {
    const fileName = `transactions_${formatType === 'PDF' ? 'pdf' : 'csv'}_${Date.now()}`;
    
    if (formatType === 'PDF') {
      return await exportExpensesAsPDF(expenses, fileName, options);
    } else {
      return await exportExpensesAsCSV(expenses, fileName, formatType === 'Excel');
    }
  } catch (error) {
    console.error('[DataExport] Failed to export expenses:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed'
    };
  }
}

/**
 * Export as CSV
 */
async function exportExpensesAsCSV(
  expenses: PersonalExpense[],
  fileName: string,
  asExcel: boolean
): Promise<ExportResult> {
  try {
    const headers = ['Date', 'Type', 'Title', 'Category', 'Amount', 'Currency', 'Description', 'Recurring'];
    
    const rows = expenses.map(expense => [
      format(new Date(expense.date), 'yyyy-MM-dd'),
      expense.type === 'income' ? 'Income' : 'Expense',
      `"${expense.title.replace(/"/g, '""')}"`,
      expense.category,
      expense.amount.toFixed(2),
      expense.currency,
      expense.description ? `"${expense.description.replace(/"/g, '""')}"` : '',
      expense.isRecurring ? 'Yes' : 'No'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const extension = asExcel ? 'xlsx' : 'csv';
    const documentDir = (FileSystem as any).documentDirectory || '';
    const filePath = `${documentDir}${fileName}.${extension}`;
    await FileSystem.writeAsStringAsync(filePath, csvContent, {
      encoding: ((FileSystem as any).EncodingType?.UTF8 || 'utf8') as any
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(filePath, {
        mimeType: asExcel ? 'application/vnd.ms-excel' : 'text/csv',
        dialogTitle: `Export Transactions (${asExcel ? 'Excel' : 'CSV'})`
      });
    }

    return {
      success: true,
      filePath
    };
  } catch (error) {
    console.error('[DataExport] CSV export failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'CSV export failed'
    };
  }
}

/**
 * Export as PDF
 */
async function exportExpensesAsPDF(
  expenses: PersonalExpense[],
  fileName: string,
  options?: ExportOptions
): Promise<ExportResult> {
  try {
    const totalIncome = expenses
      .filter(e => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    
    const totalExpenses = expenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
    
    const netBalance = totalIncome - totalExpenses;

    const categoryTotals: Record<string, number> = {};
    expenses
      .filter(e => e.type === 'expense')
      .forEach(expense => {
        if (!categoryTotals[expense.category]) {
          categoryTotals[expense.category] = 0;
        }
        categoryTotals[expense.category] += expense.amount;
      });

    const html = generateExpensesPDFHTML(expenses, totalIncome, totalExpenses, netBalance, categoryTotals);

    const { uri } = await Print.printToFileAsync({ html });
    
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Export Transaction Report (PDF)'
      });
    }

    return {
      success: true,
      filePath: uri
    };
  } catch (error) {
    console.error('[DataExport] PDF export failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'PDF export failed'
    };
  }
}

function generateExpensesPDFHTML(
  expenses: PersonalExpense[],
  totalIncome: number,
  totalExpenses: number,
  netBalance: number,
  categoryTotals: Record<string, number>
): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
      <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 12px; padding: 20px; color: #333; }
        h1 { color: #3B82F6; font-size: 24px; margin-bottom: 10px; border-bottom: 2px solid #3B82F6; padding-bottom: 10px; }
        h2 { color: #6B7280; font-size: 18px; margin-top: 20px; margin-bottom: 10px; }
        .summary { background-color: #F3F4F6; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
        .summary-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
        .summary-label { font-weight: bold; color: #6B7280; }
        .summary-value { font-weight: bold; }
        .income { color: #10B981; }
        .expense { color: #EF4444; }
        .balance { color: ${netBalance >= 0 ? '#10B981' : '#EF4444'}; font-size: 16px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th { background-color: #3B82F6; color: white; padding: 10px; text-align: left; font-weight: bold; }
        td { padding: 8px; border-bottom: 1px solid #E5E7EB; }
        tr:nth-child(even) { background-color: #F9FAFB; }
        .footer { margin-top: 30px; padding-top: 15px; border-top: 1px solid #E5E7EB; text-align: center; color: #9CA3AF; font-size: 10px; }
        .category-section { margin-top: 20px; }
        .category-item { display: flex; justify-content: space-between; padding: 8px; background-color: #F9FAFB; margin-bottom: 5px; border-radius: 4px; }
      </style>
    </head>
    <body>
      <h1>💰 Transaction History Report</h1>
      <p><strong>Generated:</strong> ${format(new Date(), 'MMMM d, yyyy h:mm a')}</p>
      <p><strong>Total Transactions:</strong> ${expenses.length}</p>

      <div class="summary">
        <h2>Financial Summary</h2>
        <div class="summary-row">
          <span class="summary-label">Total Income:</span>
          <span class="summary-value income">$${totalIncome.toFixed(2)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Total Expenses:</span>
          <span class="summary-value expense">$${totalExpenses.toFixed(2)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Net Balance:</span>
          <span class="summary-value balance">${netBalance >= 0 ? '+' : ''}$${netBalance.toFixed(2)}</span>
        </div>
      </div>

      ${Object.keys(categoryTotals).length > 0 ? `
      <div class="category-section">
        <h2>Expenses by Category</h2>
        ${Object.entries(categoryTotals)
          .sort(([, a], [, b]) => b - a)
          .map(([category, amount]) => `
            <div class="category-item">
              <span>${category.charAt(0).toUpperCase() + category.slice(1)}</span>
              <span class="expense">$${amount.toFixed(2)}</span>
            </div>
          `).join('')}
      </div>
      ` : ''}

      <h2>All Transactions</h2>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Title</th>
            <th>Category</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${expenses.map(expense => `
            <tr>
              <td>${format(new Date(expense.date), 'MMM d, yyyy')}</td>
              <td>${expense.type === 'income' ? '💰 Income' : '💸 Expense'}</td>
              <td>${expense.title}</td>
              <td>${expense.category}</td>
              <td class="${expense.type === 'income' ? 'income' : 'expense'}">
                ${expense.type === 'income' ? '+' : '-'}$${expense.amount.toFixed(2)}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        <p>Generated by Finora - Personal Finance Manager</p>
        <p>This report is for your records only. Keep it secure.</p>
      </div>
    </body>
    </html>
  `;
}

/**
 * Export budgets
 */
export async function exportBudgets(
  budgets: Budget[],
  expenses: PersonalExpense[],
  formatType: 'PDF' | 'Excel'
): Promise<ExportResult> {
  try {
    if (formatType === 'Excel') {
      return await exportBudgetsAsCSV(budgets, expenses);
    } else {
      return await exportBudgetsAsPDF(budgets, expenses);
    }
  } catch (error) {
    console.error('[DataExport] Failed to export budgets:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed'
    };
  }
}

async function exportBudgetsAsCSV(budgets: Budget[], expenses: PersonalExpense[]): Promise<ExportResult> {
  try {
    const headers = ['Category', 'Budget Limit', 'Spent', 'Remaining', 'Percentage', 'Period', 'Status'];
    
    const rows = budgets.map(budget => {
      const spent = expenses
        .filter(e => e.type === 'expense' && e.category === budget.category)
        .reduce((sum, e) => sum + e.amount, 0);
      
      const remaining = budget.limit - spent;
      const percentage = (spent / budget.limit) * 100;
      const status = percentage > 100 ? 'Over Budget' : percentage > 80 ? 'Warning' : 'On Track';

      return [
        budget.category,
        budget.limit.toFixed(2),
        spent.toFixed(2),
        remaining.toFixed(2),
        percentage.toFixed(1) + '%',
        budget.period,
        status
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const documentDir = (FileSystem as any).documentDirectory || '';
    const filePath = `${documentDir}budgets_${Date.now()}.xlsx`;
    
    await FileSystem.writeAsStringAsync(filePath, csvContent, {
      encoding: ((FileSystem as any).EncodingType?.UTF8 || 'utf8') as any
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(filePath, {
        mimeType: 'application/vnd.ms-excel',
        dialogTitle: 'Export Budget Report (Excel)'
      });
    }

    return { success: true, filePath };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'CSV export failed'
    };
  }
}

async function exportBudgetsAsPDF(budgets: Budget[], expenses: PersonalExpense[]): Promise<ExportResult> {
  try {
    const budgetRows = budgets.map(budget => {
      const spent = expenses
        .filter(e => e.type === 'expense' && e.category === budget.category)
        .reduce((sum, e) => sum + e.amount, 0);
      
      const remaining = budget.limit - spent;
      const percentage = (spent / budget.limit) * 100;
      const status = percentage > 100 ? 'Over Budget' : percentage > 80 ? 'Warning' : 'On Track';
      const statusColor = percentage > 100 ? '#EF4444' : percentage > 80 ? '#F59E0B' : '#10B981';

      return `
        <tr>
          <td>${budget.category}</td>
          <td>$${budget.limit.toFixed(2)}</td>
          <td>$${spent.toFixed(2)}</td>
          <td>$${remaining.toFixed(2)}</td>
          <td>${percentage.toFixed(1)}%</td>
          <td style="color: ${statusColor}; font-weight: bold;">${status}</td>
        </tr>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { color: #3B82F6; border-bottom: 2px solid #3B82F6; padding-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #3B82F6; color: white; padding: 10px; text-align: left; }
          td { padding: 8px; border-bottom: 1px solid #E5E7EB; }
          tr:nth-child(even) { background-color: #F9FAFB; }
        </style>
      </head>
      <body>
        <h1>📊 Budget Report</h1>
        <p><strong>Generated:</strong> ${format(new Date(), 'MMMM d, yyyy')}</p>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Budget</th>
              <th>Spent</th>
              <th>Remaining</th>
              <th>%</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${budgetRows}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({ html });
    
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Export Budget Report (PDF)'
      });
    }

    return { success: true, filePath: uri };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'PDF export failed'
    };
  }
}

/**
 * Export finances + budgets + goals into a single analytics summary (PDF only)
 */
export async function exportAnalyticsSummary(
  dataOrUserId: string | Partial<AnalyticsPayload>,
  options?: ExportOptions
): Promise<ExportResult> {
  try {
    const payload: AnalyticsPayload =
      typeof dataOrUserId === 'string'
        ? await loadFinancialSnapshot(dataOrUserId)
        : {
            expenses: dataOrUserId.expenses ?? [],
            budgets: dataOrUserId.budgets ?? [],
            goals: dataOrUserId.goals ?? [],
            currency: dataOrUserId.currency,
            reportTitle: dataOrUserId.reportTitle,
          };

    const html = generateAnalyticsSummaryHTML(payload, options);
    const { uri } = await Print.printToFileAsync({ html });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: payload.reportTitle || 'Export Analytics Summary (PDF)',
      });
    }

    return { success: true, filePath: uri };
  } catch (error) {
    console.error('[DataExport] Analytics summary export failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Analytics summary export failed',
    };
  }
}

export async function exportFinancialReport(
  dataOrUserId: string | Partial<AnalyticsPayload>,
  options?: ExportOptions
): Promise<ExportResult> {
  return exportAnalyticsSummary(dataOrUserId, { ...options, type: 'analytics', format: 'PDF' });
}

export async function exportSummary(
  dataOrUserId: string | Partial<AnalyticsPayload>,
  options?: ExportOptions
): Promise<ExportResult> {
  return exportAnalyticsSummary(dataOrUserId, { ...options, type: 'summary', format: 'PDF' });
}

function generateAnalyticsSummaryHTML(payload: AnalyticsPayload, options?: ExportOptions): string {
  const expenses = payload.expenses || [];
  const budgets = payload.budgets || [];
  const goals = payload.goals || [];
  const currency =
    payload.currency ||
    expenses.find((expense) => expense.currency)?.currency ||
    budgets.find((budget) => budget.currency)?.currency ||
    goals.find((goal) => goal.currency)?.currency ||
    'USD';

  const incomeTotal = expenses
    .filter((expense) => expense.type === 'income')
    .reduce((sum, expense) => sum + expense.amount, 0);
  const expenseTotal = expenses
    .filter((expense) => expense.type !== 'income')
    .reduce((sum, expense) => sum + expense.amount, 0);
  const net = incomeTotal - expenseTotal;

  const categoryTotals = expenses
    .filter((expense) => expense.type === 'expense')
    .reduce<Record<string, number>>((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {});

  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const budgetRows = budgets
    .map((budget) => {
      const spent = expenses
        .filter((expense) => expense.category === budget.category && expense.type === 'expense')
        .reduce((sum, expense) => sum + expense.amount, 0);
      const remaining = Math.max(budget.limit - spent, 0);
      const pct = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
      let status = 'On Track';
      if (pct >= 100) status = 'Over Budget';
      else if (pct >= 80) status = 'Warning';
      return `
        <tr>
          <td>${budget.category}</td>
          <td>${formatCurrency(budget.limit, currency)}</td>
          <td>${formatCurrency(spent, currency)}</td>
          <td>${formatCurrency(remaining, currency)}</td>
          <td>${pct.toFixed(1)}%</td>
          <td>${budget.period}</td>
          <td>${status}</td>
        </tr>
      `;
    })
    .join('');

  const goalRows = goals
    .map((goal) => {
      const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
      return `
        <tr>
          <td>${goal.title}</td>
          <td>${formatCurrency(goal.targetAmount, currency)}</td>
          <td>${formatCurrency(goal.currentAmount ?? 0, currency)}</td>
          <td>${progress.toFixed(1)}%</td>
          <td>${goal.targetDate ? format(new Date(goal.targetDate), 'MMM d, yyyy') : '—'}</td>
          <td>${goal.status ?? (progress >= 100 ? 'Completed' : 'In Progress')}</td>
        </tr>
      `;
    })
    .join('');

  const reportTitle =
    payload.reportTitle ||
    (options?.type === 'summary' ? '📦 Complete Financial Summary' : '📊 Analytics Summary Report');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
      <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; padding: 24px; color: #1f2937; }
        h1 { color: #2563eb; font-size: 24px; margin-bottom: 4px; }
        h2 { color: #374151; font-size: 18px; margin-top: 28px; margin-bottom: 10px; }
        p { margin: 4px 0; }
        .section { margin-top: 24px; }
        .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        .card { background: #f3f4f6; border-radius: 12px; padding: 16px; }
        .label { text-transform: uppercase; font-size: 11px; color: #6b7280; letter-spacing: 0.05em; }
        .value { font-size: 20px; font-weight: 600; margin-top: 6px; }
        .positive { color: #10b981; }
        .negative { color: #ef4444; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
        th { background: #1f2937; color: #fff; padding: 10px; text-align: left; }
        td { padding: 8px; border-bottom: 1px solid #e5e7eb; }
        tr:nth-child(even) { background: #f9fafb; }
        .pill { display: inline-flex; padding: 2px 8px; border-radius: 9999px; font-size: 11px; background: #e5e7eb; color: #374151; }
      </style>
    </head>
    <body>
      <h1>${reportTitle}</h1>
      <p><strong>Generated:</strong> ${format(new Date(), 'MMMM d, yyyy h:mm a')}</p>
      <p><strong>Total Records:</strong> 📒 ${expenses.length} transactions • 🎯 ${budgets.length} budgets • 🚀 ${goals.length} goals</p>

      <div class="section">
        <h2>Key Metrics</h2>
        <div class="summary-grid">
          <div class="card">
            <div class="label">Total Income</div>
            <div class="value positive">${formatCurrency(incomeTotal, currency)}</div>
          </div>
          <div class="card">
            <div class="label">Total Expenses</div>
            <div class="value negative">${formatCurrency(expenseTotal, currency)}</div>
          </div>
          <div class="card">
            <div class="label">Net Balance</div>
            <div class="value ${net >= 0 ? 'positive' : 'negative'}">${net >= 0 ? '+' : ''}${formatCurrency(net, currency)}</div>
          </div>
        </div>
      </div>

      ${
        topCategories.length
          ? `
      <div class="section">
        <h2>Top Spending Categories</h2>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Amount</th>
              <th>Share</th>
            </tr>
          </thead>
          <tbody>
            ${topCategories
              .map(
                ([category, amount]) => `
              <tr>
                <td>${category}</td>
                <td>${formatCurrency(amount, currency)}</td>
                <td>${expenseTotal > 0 ? ((amount / expenseTotal) * 100).toFixed(1) : '0.0'}%</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>`
          : ''
      }

      ${
        budgets.length
          ? `
      <div class="section">
        <h2>Budget Health</h2>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Limit</th>
              <th>Spent</th>
              <th>Remaining</th>
              <th>Usage</th>
              <th>Period</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${budgetRows}</tbody>
        </table>
      </div>`
          : ''
      }

      ${
        goals.length
          ? `
      <div class="section">
        <h2>Goal Progress</h2>
        <table>
          <thead>
            <tr>
              <th>Goal</th>
              <th>Target</th>
              <th>Current</th>
              <th>Progress</th>
              <th>Target Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${goalRows}</tbody>
        </table>
      </div>`
          : ''
      }

      <div class="section">
        <h2>Activity Notes</h2>
        <p>This report consolidates the financial signals currently stored in Finora. Use it to collaborate with roommates, accountants, or keep offline backups. Regenerate the summary whenever new activity is logged.</p>
      </div>
    </body>
    </html>
  `;
}
/**
 * Export financial goals
 */
export async function exportGoals(
  goals: FinancialGoal[],
  formatType: 'PDF' | 'Excel'
): Promise<ExportResult> {
  try {
    if (formatType === 'Excel') {
      return await exportGoalsAsCSV(goals);
    } else {
      return await exportGoalsAsPDF(goals);
    }
  } catch (error) {
    console.error('[DataExport] Failed to export goals:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed'
    };
  }
}

async function exportGoalsAsCSV(goals: FinancialGoal[]): Promise<ExportResult> {
  try {
    const headers = ['Title', 'Target Amount', 'Current Amount', 'Progress %', 'Target Date', 'Status', 'Priority'];
    
    const rows = goals.map(goal => [
      `"${goal.title.replace(/"/g, '""')}"`,
      goal.targetAmount.toFixed(2),
      goal.currentAmount.toFixed(2),
      ((goal.currentAmount / goal.targetAmount) * 100).toFixed(1) + '%',
      format(new Date(goal.targetDate), 'yyyy-MM-dd'),
      goal.status,
      goal.priority
    ]);

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const documentDir = (FileSystem as any).documentDirectory || '';
    const filePath = `${documentDir}goals_${Date.now()}.xlsx`;
    
    await FileSystem.writeAsStringAsync(filePath, csvContent, {
      encoding: ((FileSystem as any).EncodingType?.UTF8 || 'utf8') as any
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(filePath, {
        mimeType: 'application/vnd.ms-excel',
        dialogTitle: 'Export Goals Report (Excel)'
      });
    }

    return { success: true, filePath };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'CSV export failed'
    };
  }
}

async function exportGoalsAsPDF(goals: FinancialGoal[]): Promise<ExportResult> {
  try {
    const goalRows = goals.map(goal => {
      const progress = (goal.currentAmount / goal.targetAmount) * 100;
      const progressColor = progress >= 100 ? '#10B981' : progress >= 50 ? '#F59E0B' : '#6B7280';

      return `
        <tr>
          <td>${goal.title}</td>
          <td>$${goal.targetAmount.toFixed(2)}</td>
          <td>$${goal.currentAmount.toFixed(2)}</td>
          <td style="color: ${progressColor}; font-weight: bold;">${progress.toFixed(1)}%</td>
          <td>${format(new Date(goal.targetDate), 'MMM d, yyyy')}</td>
          <td>${goal.status}</td>
        </tr>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { color: #3B82F6; border-bottom: 2px solid #3B82F6; padding-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #3B82F6; color: white; padding: 10px; text-align: left; }
          td { padding: 8px; border-bottom: 1px solid #E5E7EB; }
          tr:nth-child(even) { background-color: #F9FAFB; }
        </style>
      </head>
      <body>
        <h1>🎯 Financial Goals Report</h1>
        <p><strong>Generated:</strong> ${format(new Date(), 'MMMM d, yyyy')}</p>
        <table>
          <thead>
            <tr>
              <th>Goal</th>
              <th>Target</th>
              <th>Current</th>
              <th>Progress</th>
              <th>Target Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${goalRows}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({ html });
    
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Export Goals Report (PDF)'
      });
    }

    return { success: true, filePath: uri };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'PDF export failed'
    };
  }
}

export const dataExportService = {
  exportExpenses,
  exportBudgets,
  exportGoals,
  exportAnalyticsSummary,
  exportSummary,
  exportFinancialReport,
};

export default dataExportService;

