/**
 * Sample data for owner screens whose features arrive in later phases
 * (Phase 2 rent collection, Phase 3 maintenance, Phase 4 HomeTrust scores).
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
export const DEMO_COLLECTION = [["Jun", 100], ["Jul", 100], ["Aug", 100], ["Sep", 95], ["Oct", 98], ["Nov", 100], ["Dec", 54]] as const;

export const DEMO_INVOICES: { no: string; prop: string; tenant: string; due: string; amount: string; note: string; status: string; tone: Tone }[] = [
  { no: "INV-1204", prop: "Lakeview Residency 304", tenant: "Aarav Mehta", due: "5 Dec", amount: "₹28,500", note: "₹30,000 less ₹1,500 repair credit", status: "Due in 2 days", tone: "info" },
  { no: "INV-1203", prop: "Palm Court B-12", tenant: "Nisha Rao", due: "1 Dec", amount: "₹34,000", note: "Paid 1 Dec by UPI", status: "Paid", tone: "good" },
  { no: "INV-1202", prop: "Green Arcade 2C", tenant: "Karthik S", due: "1 Dec", amount: "₹22,500", note: "Paid 2 Dec by UPI", status: "Paid", tone: "good" },
  { no: "INV-1201", prop: "Sunrise Villas 7", tenant: "Farhan Ali", due: "1 Dec", amount: "₹48,000", note: "Reminder sent 3 Dec", status: "Overdue 2 days", tone: "bad" },
  { no: "INV-1200", prop: "Orchid Towers 1105", tenant: "Priya N", due: "1 Dec", amount: "₹36,500", note: "Paid 1 Dec by card", status: "Paid", tone: "good" },
];

export const DEMO_RENT_RULES = [
  ["Invoices are created", "25th of each month"],
  ["Reminder before due date", "3 days"],
  ["Late fee", "2% from the 8th"],
  ["Repair credit limit", "30% of one month"],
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

/** Months of the current lease with sample on-time status, for the tenant detail panel. */
export function demoRentMonths(startISO: string, endISO: string) {
  const out: { label: string; note: string; tone: "good" | "warn" | "muted" }[] = [];
  const start = new Date(startISO);
  const now = new Date();
  const end = new Date(Math.min(new Date(endISO).getTime(), now.getTime()));
  const d = new Date(start.getFullYear(), start.getMonth(), 1);
  let i = 0;
  while (d <= end && out.length < 12) {
    const current = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    out.push({ label: d.toLocaleDateString("en-IN", { month: "short" }), note: current ? "Due" : i === 6 ? "1 day late" : "On time", tone: current ? "muted" : i === 6 ? "warn" : "good" });
    d.setMonth(d.getMonth() + 1);
    i += 1;
  }
  return out;
}
