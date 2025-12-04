/**
 * Data Export Service
 * 
 * Handles exporting user financial data in multiple formats:
 * - CSV: Comma-separated values for spreadsheet apps
 * - Excel: CSV with .xlsx extension (compatible with Excel)
 * - PDF: Formatted PDF documents
 * 
 * Exports include:
 * - Transaction history
 * - Budget reports
 * - Financial goals
 * - Analytics and insights
 * - Complete summaries
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { PersonalExpense, Budget, FinancialGoal } from '../types';
import { format } from 'date-fns';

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

class DataExportService {
  private static instance: DataExportService;

  private constructor() {}

  public static getInstance(): DataExportService {
    if (!DataExportService.instance) {
      DataExportService.instance = new DataExportService();
    }
    return DataExportService.instance;
  }

  /**
   * Export transaction history
   */
  public async exportExpenses(
    expenses: PersonalExpense[],
    format: 'CSV' | 'Excel' | 'PDF',
    options?: ExportOptions
  ): Promise<ExportResult> {
    try {
      const fileName = `transactions_${format === 'PDF' ? 'pdf' : 'csv'}_${Date.now()}`;
      
      if (format === 'PDF') {
        return await this.exportExpensesAsPDF(expenses, fileName, options);
      } else {
        return await this.exportExpensesAsCSV(expenses, fileName, format === 'Excel');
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
  private async exportExpensesAsCSV(
    expenses: PersonalExpense[],
    fileName: string,
    asExcel: boolean
  ): Promise<ExportResult> {
    try {
      // CSV Header
      const headers = ['Date', 'Type', 'Title', 'Category', 'Amount', 'Currency', 'Description', 'Recurring'];
      
      // CSV Rows
      const rows = expenses.map(expense => [
        format(new Date(expense.date), 'yyyy-MM-dd'),
        expense.type === 'income' ? 'Income' : 'Expense',
        `"${expense.title.replace(/"/g, '""')}"`, // Escape quotes
        expense.category,
        expense.amount.toFixed(2),
        expense.currency,
        expense.description ? `"${expense.description.replace(/"/g, '""')}"` : '',
        expense.isRecurring ? 'Yes' : 'No'
      ]);

      // Combine into CSV string
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      // Save to file
      const extension = asExcel ? 'xlsx' : 'csv';
      const filePath = `${FileSystem.documentDirectory}${fileName}.${extension}`;
      await FileSystem.writeAsStringAsync(filePath, csvContent, {
        encoding: FileSystem.EncodingType.UTF8
      });

      // Share the file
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
  private async exportExpensesAsPDF(
    expenses: PersonalExpense[],
    fileName: string,
    options?: ExportOptions
  ): Promise<ExportResult> {
    try {
      // Calculate totals
      const totalIncome = expenses
        .filter(e => e.type === 'income')
        .reduce((sum, e) => sum + e.amount, 0);
      
      const totalExpenses = expenses
        .filter(e => e.type === 'expense')
        .reduce((sum, e) => sum + e.amount, 0);
      
      const netBalance = totalIncome - totalExpenses;

      // Group by category
      const categoryTotals: Record<string, number> = {};
      expenses
        .filter(e => e.type === 'expense')
        .forEach(expense => {
          if (!categoryTotals[expense.category]) {
            categoryTotals[expense.category] = 0;
          }
          categoryTotals[expense.category] += expense.amount;
        });

      // Generate HTML for PDF
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
          <style>
            body {
              font-family: 'Helvetica', 'Arial', sans-serif;
              font-size: 12px;
              padding: 20px;
              color: #333;
            }
            h1 {
              color: #3B82F6;
              font-size: 24px;
              margin-bottom: 10px;
              border-bottom: 2px solid #3B82F6;
              padding-bottom: 10px;
            }
            h2 {
              color: #6B7280;
              font-size: 18px;
              margin-top: 20px;
              margin-bottom: 10px;
            }
            .summary {
              background-color: #F3F4F6;
              padding: 15px;
              border-radius: 8px;
              margin-bottom: 20px;
            }
            .summary-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 8px;
            }
            .summary-label {
              font-weight: bold;
              color: #6B7280;
            }
            .summary-value {
              font-weight: bold;
            }
            .income {
              color: #10B981;
            }
            .expense {
              color: #EF4444;
            }
            .balance {
              color: ${netBalance >= 0 ? '#10B981' : '#EF4444'};
              font-size: 16px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
            }
            th {
              background-color: #3B82F6;
              color: white;
              padding: 10px;
              text-align: left;
              font-weight: bold;
            }
            td {
              padding: 8px;
              border-bottom: 1px solid #E5E7EB;
            }
            tr:nth-child(even) {
              background-color: #F9FAFB;
            }
            .footer {
              margin-top: 30px;
              padding-top: 15px;
              border-top: 1px solid #E5E7EB;
              text-align: center;
              color: #9CA3AF;
              font-size: 10px;
            }
            .category-section {
              margin-top: 20px;
            }
            .category-item {
              display: flex;
              justify-content: space-between;
              padding: 8px;
              background-color: #F9FAFB;
              margin-bottom: 5px;
              border-radius: 4px;
            }
          </style>
        </head>
        <body>
          <h1>💰 Transaction History Report</h1>
          <p><strong>Generated:</strong> ${format(new Date(), 'MMMM d, yyyy h:mm a')}</p>
          <p><strong>Period:</strong> ${format(new Date(expenses[expenses.length - 1]?.date || new Date()), 'MMM d, yyyy')} - ${format(new Date(expenses[0]?.date || new Date()), 'MMM d, yyyy')}</p>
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

      // Generate PDF
      const { uri } = await Print.printToFileAsync({ html });
      
      // Share the PDF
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

  /**
   * Export budgets as PDF
   */
  public async exportBudgets(
    budgets: Budget[],
    expenses: PersonalExpense[],
    format: 'PDF' | 'Excel'
  ): Promise<ExportResult> {
    try {
      if (format === 'Excel') {
        return await this.exportBudgetsAsCSV(budgets, expenses);
      } else {
        return await this.exportBudgetsAsPDF(budgets, expenses);
      }
    } catch (error) {
      console.error('[DataExport] Failed to export budgets:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Export failed'
      };
    }
  }

  private async exportBudgetsAsCSV(budgets: Budget[], expenses: PersonalExpense[]): Promise<ExportResult> {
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
      const filePath = `${FileSystem.documentDirectory}budgets_${Date.now()}.xlsx`;
      
      await FileSystem.writeAsStringAsync(filePath, csvContent, {
        encoding: FileSystem.EncodingType.UTF8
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

  private async exportBudgetsAsPDF(budgets: Budget[], expenses: PersonalExpense[]): Promise<ExportResult> {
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
   * Export financial goals
   */
  public async exportGoals(
    goals: FinancialGoal[],
    format: 'PDF' | 'Excel'
  ): Promise<ExportResult> {
    try {
      if (format === 'Excel') {
        return await this.exportGoalsAsCSV(goals);
      } else {
        return await this.exportGoalsAsPDF(goals);
      }
    } catch (error) {
      console.error('[DataExport] Failed to export goals:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Export failed'
      };
    }
  }

  private async exportGoalsAsCSV(goals: FinancialGoal[]): Promise<ExportResult> {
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
      const filePath = `${FileSystem.documentDirectory}goals_${Date.now()}.xlsx`;
      
      await FileSystem.writeAsStringAsync(filePath, csvContent, {
        encoding: FileSystem.EncodingType.UTF8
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

  private async exportGoalsAsPDF(goals: FinancialGoal[]): Promise<ExportResult> {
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
}

export const dataExportService = DataExportService.getInstance();
export default dataExportService;
