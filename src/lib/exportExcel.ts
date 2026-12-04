import * as XLSX from 'xlsx';
import type { Expense } from '../types';
import { sortByDateDesc } from './format';

type Row = {
  Date: string;
  Category: string;
  Amount: number;
  Note: string;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildSheet(expenses: Expense[]): XLSX.WorkSheet {
  const rows: Row[] = [...expenses].sort(sortByDateDesc).map((e) => ({
    Date: e.date,
    Category: e.category,
    Amount: e.amount,
    Note: e.note ?? '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: ['Date', 'Category', 'Amount', 'Note'],
  });

  const total = expenses.reduce((acc, e) => acc + e.amount, 0);
  XLSX.utils.sheet_add_aoa(worksheet, [['', 'Total', total, '']], { origin: -1 });

  worksheet['!cols'] = [{ wch: 12 }, { wch: 16 }, { wch: 12 }, { wch: 30 }];
  return worksheet;
}

// One tab per month (e.g. "Nov 2026", "Dec 2026"), in chronological order.
export function exportToExcel(expenses: Expense[], filename = 'expenses.xlsx') {
  const byMonth = new Map<string, Expense[]>();
  for (const e of expenses) {
    const key = e.date.slice(0, 7); // yyyy-mm
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key)!.push(e);
  }

  const workbook = XLSX.utils.book_new();
  const keys = [...byMonth.keys()].sort();

  if (keys.length === 0) {
    XLSX.utils.book_append_sheet(workbook, buildSheet([]), 'Expenses');
  }

  for (const key of keys) {
    const [year, month] = key.split('-');
    const name = `${MONTHS[Number(month) - 1]} ${year}`;
    XLSX.utils.book_append_sheet(workbook, buildSheet(byMonth.get(key)!), name);
  }

  XLSX.writeFile(workbook, filename);
}
