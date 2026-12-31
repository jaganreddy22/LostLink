export const ITEM_CATEGORIES = [
  'Electronics',
  'Wallets & IDs',
  'Keys',
  'Bags & Luggage',
  'Documents',
  'Jewelry & Watches',
  'Accessories',
  'Books & Stationery',
  'Clothing',
  'Sports & Gear',
  'Other',
];

export const ITEM_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'claimed', label: 'Claim In Progress' },
  { value: 'recovered', label: 'Recovered' },
];

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const ASSET_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');
