/**
 * Sample data for owner screens whose features arrive in later phases
 * (Phase 3 maintenance, Phase 4 HomeTrust scores). Rent collection is real since Phase 2.
 * Every screen that uses it shows a "Sample data" tag.
 */
import type { Tone } from "@/components/common";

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
type Card = { tag: string; tone: Tone; title: string; meta: string; foot: string; action: string; primary?: boolean };
export const DEMO_BOARD: { title: string; cards: Card[] }[] = [
  { title: "New", cards: [
    { tag: "Urgent", tone: "bad", title: "Power backup tripping", meta: "Palm Court B-12 · Nisha Rao", foot: "Raised today 9:40 am · answer by 1:40 pm", action: "Assign vendor", primary: true },
    { tag: "Normal", tone: "muted", title: "Window seal coming off", meta: "Orchid Towers 1105 · Priya N", foot: "Raised yesterday · answer by 4 Dec", action: "Reply" },
  ] },
  { title: "In progress", cards: [
    { tag: "Vendor booked", tone: "info", title: "Kitchen tap leaking", meta: "Lakeview Residency 304 · Aarav Mehta", foot: "Ravi Plumbing visits Fri 4 Dec", action: "View ticket" },
  ] },
  { title: "Needs your approval", cards: [
    { tag: "Repair bill", tone: "warn", title: "Drain pipe, paid by tenant", meta: "Green Arcade 2C · Karthik S · ₹850", foot: "Sent 30 Nov · reply by 7 Dec", action: "Review bill", primary: true },
  ] },
  { title: "Done this month", cards: [
    { tag: "Resolved", tone: "good", title: "Bedroom window latch", meta: "Lakeview Residency 304", foot: "Closed 18 Nov · rated 5 of 5", action: "View ticket" },
    { tag: "Credit applied", tone: "good", title: "Geyser repair, ₹1,500", meta: "Lakeview Residency 304", foot: "Approved 24 Nov · on December rent", action: "View ticket" },
  ] },
];

export const DEMO_VENDORS = [
  { name: "Ravi Plumbing", trade: "Plumber", jobs: "6 jobs this year" },
  { name: "Sai Electricals", trade: "Electrician", jobs: "4 jobs this year" },
  { name: "CoolAir Services", trade: "AC and appliances", jobs: "3 jobs this year" },
];
