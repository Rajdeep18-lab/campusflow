import { CATEGORIES, PAYMENT_METHODS } from './categoryColors';
import { getLocalDateStr } from '../context/AppContext';

const CATEGORY_KEYWORDS = [
  { cat: 'Mess',                terms: ['mess', 'tiffin', 'thali', 'dining'] },
  { cat: 'Canteen',             terms: ['canteen', 'chai', 'coffee', 'tea', 'samosa', 'maggi', 'cafe', 'snack'] },
  { cat: 'Food',                terms: ['food', 'lunch', 'dinner', 'breakfast', 'biryani', 'pizza', 'burger', 'meal', 'zomato', 'swiggy'] },
  { cat: 'Groceries',           terms: ['groceries', 'grocery', 'milk', 'fruit', 'fruits', 'veg', 'vegetables', 'bread', 'blinkit', 'zepto'] },
  { cat: 'Travel',              terms: ['travel', 'metro', 'bus', 'auto', 'rickshaw', 'uber', 'ola', 'rapido', 'cab', 'train', 'ticket', 'fuel', 'petrol'] },
  { cat: 'Books & Stationery',  terms: ['books', 'book', 'stationery', 'pen', 'notebook', 'notes', 'print', 'photocopy', 'xerox'] },
  { cat: 'Hostel Rent',         terms: ['hostel', 'rent', 'room', 'pg', 'electricity', 'laundry'] },
  { cat: 'Shopping',            terms: ['shopping', 'clothes', 'shirt', 'shoes', 'amazon', 'flipkart', 'myntra'] },
  { cat: 'Entertainment',       terms: ['entertainment', 'movie', 'cinema', 'netflix', 'spotify', 'game', 'concert'] },
  { cat: 'Health',              terms: ['health', 'medicine', 'pharmacy', 'doctor', 'clinic', 'meds'] },
  { cat: 'Education',           terms: ['education', 'tuition', 'course', 'exam', 'fee', 'lab', 'workshop'] },
  { cat: 'Recharge & Internet', terms: ['recharge', 'internet', 'wifi', 'jio', 'airtel', 'data', 'mobile', 'broadband'] },
  { cat: 'Personal Care',       terms: ['haircut', 'salon', 'grooming', 'soap', 'shampoo', 'skincare'] },
];

const METHOD_KEYWORDS = [
  { method: 'UPI',         terms: ['upi', 'gpay', 'phonepe', 'paytm', 'bhim'] },
  { method: 'Cash',        terms: ['cash'] },
  { method: 'Debit Card',  terms: ['debit', 'dc'] },
  { method: 'Credit Card', terms: ['credit', 'cc'] },
  { method: 'Net Banking', terms: ['netbanking', 'net banking', 'neft', 'imps'] },
];

/**
 * Parses a command string like "240 canteen upi lunch with Anika"
 * into structured editable expense chips.
 */
export const parseExpenseCommand = (
  rawInput,
  { customCategories = [], defaultCategory = 'Food', defaultPaymentMethod = 'UPI' } = {}
) => {
  const input = (rawInput || '').trim();
  const todayStr = getLocalDateStr();

  if (!input) {
    return {
      amount: '',
      category: defaultCategory,
      categoryMatched: false,
      paymentMethod: defaultPaymentMethod,
      methodMatched: false,
      date: todayStr,
      title: '',
      notes: '',
      isComplete: false,
    };
  }

  let working = input;

  // 1. Extract amount (first standalone or ₹-prefixed number)
  let amount = '';
  const amtMatch = working.match(/(?:^|\s)[₹$]?\s*(\d+(?:\.\d{1,2})?)(?=\s|$)/);
  if (amtMatch) {
    amount = amtMatch[1];
    working = (working.slice(0, amtMatch.index) + working.slice(amtMatch.index + amtMatch[0].length)).trim();
  }

  // 2. Check relative dates ("today", "yesterday")
  let date = todayStr;
  if (/\byesterday\b/i.test(working)) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    date = getLocalDateStr(d);
    working = working.replace(/\byesterday\b/gi, '').trim();
  } else if (/\btoday\b/i.test(working)) {
    working = working.replace(/\btoday\b/gi, '').trim();
  }

  // 3. Extract payment method keyword
  let paymentMethod = defaultPaymentMethod;
  let methodMatched = false;
  for (const group of METHOD_KEYWORDS) {
    for (const term of group.terms) {
      const rx = new RegExp(`\\b${term}\\b`, 'i');
      if (rx.test(working)) {
        paymentMethod = group.method;
        methodMatched = true;
        working = working.replace(rx, '').trim();
        break;
      }
    }
    if (methodMatched) break;
  }

  // 4. Extract category from standard, custom categories, or keyword synonyms
  let category = defaultCategory;
  let categoryMatched = false;

  // Check custom categories first
  for (const cc of customCategories) {
    const label = (cc.label || '').trim();
    if (!label) continue;
    const rx = new RegExp(`\\b${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (rx.test(working)) {
      category = label;
      categoryMatched = true;
      working = working.replace(rx, '').trim();
      break;
    }
  }

  if (!categoryMatched) {
    // Check explicit category names first
    for (const std of CATEGORIES) {
      const rx = new RegExp(`\\b${std.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (rx.test(working)) {
        category = std.label;
        categoryMatched = true;
        working = working.replace(rx, '').trim();
        break;
      }
    }
  }

  if (!categoryMatched) {
    // Check semantic keyword synonyms (do NOT strip generic food words if they form title like "lunch with Anika" unless standalone)
    for (const group of CATEGORY_KEYWORDS) {
      for (const term of group.terms) {
        const rx = new RegExp(`\\b${term}\\b`, 'i');
        if (rx.test(working)) {
          category = group.cat;
          categoryMatched = true;
          // Only strip exact category-tag tokens like 'canteen', 'mess', 'groceries', 'travel', 'books' if remaining words exist
          const withoutToken = working.replace(rx, '').replace(/\s+/g, ' ').trim();
          if (withoutToken.length >= 2 && ['mess', 'canteen', 'groceries', 'travel', 'books', 'hostel', 'shopping', 'entertainment', 'health', 'education', 'recharge', 'food'].includes(term)) {
            working = withoutToken;
          }
          break;
        }
      }
      if (categoryMatched) break;
    }
  }

  // Clean up whitespace & punctuation
  working = working.replace(/\s+/g, ' ').replace(/^[\s\-·,]+|[\s\-·,]+$/g, '').trim();

  // If user typed something like "240 canteen upi lunch with Anika", working is "lunch with Anika"
  // Split optional "note:" or trailing parentheses if present
  let title = working;
  let notes = '';
  const noteMatch = working.match(/\(([^)]+)\)$/);
  if (noteMatch) {
    notes = noteMatch[1].trim();
    title = working.slice(0, noteMatch.index).trim();
  }

  if (!title && categoryMatched) {
    title = category;
  }
  if (title) {
    title = title.charAt(0).toUpperCase() + title.slice(1);
  }

  const parsedNum = parseFloat(amount);
  const isComplete = !isNaN(parsedNum) && parsedNum > 0 && Boolean(title);

  return {
    amount,
    category,
    categoryMatched,
    paymentMethod,
    methodMatched,
    date,
    title,
    notes,
    isComplete,
    validPaymentMethods: PAYMENT_METHODS,
  };
};
