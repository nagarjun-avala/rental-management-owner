/**
 * Sample data for owner screens whose features arrive in later phases
 * (Phase 4 HomeTrust scores). Rent collection is real since Phase 2, maintenance since Phase 3.
 * Every screen that uses it shows a "Sample data" tag.
 */

export const DEMO_OWNER_SCORE = 731;
export const OWNER_CATEGORIES = [
  { name: "Maintenance response", weight: "25%", val: 78 },
  { name: "Expense reimbursement", weight: "15%", val: 70 },
  { name: "Listing honesty", weight: "15%", val: 92 },
  { name: "Deposit return", weight: "15%", val: 85 },
  { name: "Tenant ratings", weight: "15%", val: 80 },
  { name: "Compliance and KYC", weight: "10%", val: 96 },
  { name: "Tenant retention", weight: "5%", val: 62 },
];
export const TENANT_CATEGORIES = [
  { name: "Payment reliability", val: 96 },
  { name: "Property care", val: 88 },
  { name: "Tenancy stability", val: 74 },
  { name: "Conduct and disputes", val: 91 },
  { name: "Affordability", val: 72 },
  { name: "Verification", val: 100 },
  { name: "Owner ratings", val: 84 },
];
