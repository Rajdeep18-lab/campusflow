import { CATEGORIES, PAYMENT_METHODS } from './categoryColors';

const CATEGORY_KEYWORDS = [
  { label: 'Canteen', keywords: ['canteen', 'cafeteria', 'chai', 'coffee', 'tea', 'snack', 'samosa', 'maggi'] },
  { label: 'Mess', keywords: ['mess', 'tiffin', 'thali', 'hostel meal', 'dining'] },
  { label: 'Groceries', keywords: ['groceries', 'grocery', 'mart', 'milk', 'fruit', 'fruits', 'vegetables', 'veggies', 'bread'] },
  { label: 'Food', keywords: ['food', 'lunch', 'dinner', 'breakfast', 'meal', 'biryani', 'pizza', 'burger', 'swiggy', 'zomato', 'eat'] },
  { label: 'Travel', keywords: ['travel', 'metro', 'bus', 'auto', 'cab', 'uber', 'ola', 'rapido', 'train', 'flight', 'petrol', 'fuel', 'commute', 'ride', 'ticket'] },
  { label: 'Books & Stationery', keywords: ['books', 'book', 'stationery', 'pen', 'notebook', 'notebooks', 'xerox', 'print', 'photocopy', 'notes'] },
  { label: 'Hostel Rent', keywords: ['hostel', 'rent', 'room', 'pg', 'deposit', 'electricity'] },
  { label: 'Shopping', keywords: ['shopping', 'shop', 'clothes', 'shirt', 'shoes', 'amazon', 'flipkart', 'myntra'] },
  { label: 'Entertainment', keywords: ['entertainment', 'movie', 'cinema', 'netflix', 'spotify', 'game', 'concert'] },
  { label: 'Health', keywords: ['health', 'medicine', 'pharmacy', 'doctor', 'clinic', 'meds', 'hospital'] },
  { label: 'Education', keywords: ['education', 'tuition', 'course', 'exam', 'fee', 'fees', 'lab', 'workshop'] },
  { label: 'Recharge & Internet', keywords: ['recharge', 'internet', 'wifi', 'jio', 'airtel', 'vi', 'data', 'broadband', 'mobile'] },
  { label: 'Personal Care', keywords: ['personal care', 'haircut', 'salon', 'soap', 'shampoo', 'laundry'] },
];

const PAYMENT_KEYWORDS = [
  { id: 'UPI', keywords: ['upi', 'gpay', 'phonepe', 'paytm', 'bhim'] },
  { id: 'Cash', keywords: ['cash'] },
  { id: 'Debit Card', keywords: ['debit', 'debit card', 'atm'] },
  { id: 'Credit Card', keywords: ['credit', 'credit card', 'cc'] },
  { id: 'Net Banking', keywords: ['netbanking', 'net banking', 'imps', 'neft'] },
];

const getOffsetDateStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/**
 * Parses natural command input like:
 *   "240 canteen upi lunch with Anika"
 *   "yesterday 120 metro card commute"
 * into structured editable fields.
 */
export const parseExpenseCommand = (rawInput, {
  customCategories = [],
  defaultCategory = 'Food',
  defaultPaymentMethod = 'UPI',
  todayStr = getOffsetDateStr(0),
} = {}) => {
  const input = (rawInput || '').trim();
  if (!input) {
    return {
      amount: '',
      category: defaultCategory,
      paymentMethod: defaultPaymentMethod,
      date: todayStr,
      title: '',
      notes: '',
      matchedAmount: false,
      matchedCategory: false,
      matchedMethod: false,
      matchedDate: false,
    };
  }

  let working = input;
  let amount = '';
  let matchedAmount = false;

  // Extract currency/amount token (e.g. "240", "₹240.50", "240rs")
  const amountMatch = working.match(/(?:^|\s)(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)(?:\s*(?:rs|inr))?(?=\s|$)/i);
  if (amountMatch) {
    amount = amountMatch[1];
    matchedAmount = true;
    working = working.replace(amountMatch[0], ' ').replace(/\s+/g, ' ').trim();
  }

  // Extract date tokens ("today", "yesterday", or YYYY-MM-DD)
  let date = todayStr;
  let matchedDate = false;
  const isoDateMatch = working.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoDateMatch) {
    date = isoDateMatch[1];
    matchedDate = true;
    working = working.replace(isoDateMatch[0], ' ').replace(/\s+/g, ' ').trim();
  } else if (/\byesterday\b/i.test(working)) {
    date = getOffsetDateStr(-1);
    matchedDate = true;
    working = working.replace(/\byesterday\b/i, ' ').replace(/\s+/g, ' ').trim();
  } else if (/\btoday\b/i.test(working)) {
    date = todayStr;
    matchedDate = true;
    working = working.replace(/\btoday\b/i, ' ').replace(/\s+/g, ' ').trim();
  }

  // Extract payment method
  let paymentMethod = defaultPaymentMethod;
  let matchedMethod = false;
  for (const pm of PAYMENT_KEYWORDS) {
    for (const kw of pm.keywords) {
      const rx = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i');
      if (rx.test(working)) {
        paymentMethod = pm.id;
        matchedMethod = true;
        working = working.replace(rx, ' ').replace(/\s+/g, ' ').trim();
        break;
      }
    }
    if (matchedMethod) break;
  }
  if (!matchedMethod) {
    for (const pm of PAYMENT_METHODS) {
      const rx = new RegExp(`\\b${pm.label.replace(/\s+/g, '\\s+')}\\b`, 'i');
      if (rx.test(working)) {
        paymentMethod = pm.id;
        matchedMethod = true;
        working = working.replace(rx, ' ').replace(/\s+/g, ' ').trim();
        break;
      }
    }
  }

  // Extract category (check custom categories first, then keyword dictionary)
  let category = defaultCategory;
  let matchedCategory = false;

  for (const custom of customCategories) {
    const label = (custom.label || '').trim();
    if (!label) continue;
    const rx = new RegExp(`\\b${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (rx.test(working)) {
      category = label;
      matchedCategory = true;
      working = working.replace(rx, ' ').replace(/\s+/g, ' ').trim();
      break;
    }
  }

  if (!matchedCategory) {
    for (const entry of CATEGORY_KEYWORDS) {
      for (const kw of entry.keywords) {
        const rx = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i');
        if (rx.test(working)) {
          category = entry.label;
          matchedCategory = true;
          // Only strip explicit category token if there are still words left, or keep descriptive words like "lunch" as title
          if (['canteen', 'mess', 'groceries', 'grocery', 'food', 'travel', 'books', 'book', 'stationery', 'hostel', 'rent', 'shopping', 'entertainment', 'health', 'education', 'recharge', 'internet', 'personal care'].includes(kw)) {
            const stripped = working.replace(rx, ' ').replace(/\s+/g, ' ').trim();
            if (stripped.length > 0) working = stripped;
          }
          break;
        }
      }
      if (matchedCategory) break;
    }
  }

  if (!matchedCategory) {
    for (const std of CATEGORIES) {
      const rx = new RegExp(`\\b${std.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (rx.test(working)) {
        category = std.label;
        matchedCategory = true;
        break;
      }
    }
  }

  // Remaining text becomes title (capitalized first letter), and if "with ..." or "-" exists, keep clean title + optional note
  let title = working;
  let notes = '';
  const dashSplit = working.split(/\s+[-—]\s+/);
  if (dashSplit.length > 1) {
    title = dashSplit[0].trim();
    notes = dashSplit.slice(1).join(' - ').trim();
  }

  if (!title && matchedCategory) {
    title = category;
  }

  if (title) {
    title = title.charAt(0).toUpperCase() + title.slice(1);
  }

  return {
    amount,
    category,
    paymentMethod,
    date,
    title,
    notes,
    matchedAmount,
    matchedCategory,
    matchedMethod,
    matchedDate,
  };
};

/**
 * Returns most frequent / recent unique expense templates for quick-add & repeat lists.
 */
export const getFrequentExpenseTemplates = (expenses = [], limit = 4) => {
  if (!Array.isArray(expenses) || expenses.length === 0) return [];
  const counts = new Map();

  for (const exp of expenses) {
    if (!exp?.title) continue;
    const key = `${exp.title.trim().toLowerCase()}::${(exp.category || '').toLowerCase()}`;
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, {
        id: exp.id,
        title: exp.title.trim(),
        amount: Number(exp.amount) || 0,
        category: exp.category || 'Food',
        paymentMethod: exp.paymentMethod || 'UPI',
        notes: exp.notes || '',
        count: 1,
        lastDate: exp.date || '',
      });
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate))
    .slice(0, limit);
};
