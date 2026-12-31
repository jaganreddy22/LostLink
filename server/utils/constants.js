const ITEM_CATEGORIES = [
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

const RELATED_CATEGORY_GROUPS = [
  ['Wallets & IDs', 'Documents'],
  ['Bags & Luggage', 'Accessories'],
  ['Electronics', 'Accessories'],
  ['Jewelry & Watches', 'Accessories'],
  ['Books & Stationery', 'Documents'],
];

const ITEM_TYPES = ['lost', 'found'];

const ITEM_STATUSES = ['active', 'claimed', 'recovered', 'removed'];

const CLAIM_STATUSES = ['pending', 'approved', 'rejected', 'recovered'];

const NOTIFICATION_TYPES = [
  'claim_submitted',
  'claim_approved',
  'claim_rejected',
  'item_recovered',
  'match_found',
  'message_received',
  'report_moderated',
  'system',
];

module.exports = {
  ITEM_CATEGORIES,
  RELATED_CATEGORY_GROUPS,
  ITEM_TYPES,
  ITEM_STATUSES,
  CLAIM_STATUSES,
  NOTIFICATION_TYPES,
};
