"use client";
import { BadgeCheckIcon, BarChart3Icon, ReceiptIcon, BuildingIcon, FileTextIcon, HomeIcon, IndianRupeeIcon, ListIcon, MessageSquareIcon, ShieldCheckIcon, StarIcon, UsersIcon, WrenchIcon } from "lucide-react";
import { useMyScore } from "@/lib/scores";
import { UnreadBadge } from "./messages";
import { SideCard, Sidebar, Topbar, type NavItem } from "./Shell";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <HomeIcon /> },
  { href: "/properties", label: "Properties", icon: <BuildingIcon /> },
  { href: "/listings", label: "Listings", icon: <ListIcon /> },
  { href: "/tenants", label: "Tenants", icon: <UsersIcon />, match: ["/enquiries"] },
  { href: "/messages", label: "Messages", icon: <MessageSquareIcon />, badge: <UnreadBadge /> },
  { href: "/rent", label: "Rent", icon: <IndianRupeeIcon /> },
  { href: "/maintenance", label: "Maintenance", icon: <WrenchIcon /> },
  { href: "/expenses", label: "Expenses", icon: <ReceiptIcon /> },
  { href: "/leases", label: "Leases", icon: <FileTextIcon /> },
  { href: "/reviews", label: "Reviews", icon: <StarIcon /> },
  { href: "/reports", label: "Reports", icon: <BarChart3Icon /> },
  { href: "/verification", label: "Verification", icon: <BadgeCheckIcon /> },
];

/** The sidebar's HomeTrust card: the owner's live score and band. */
function ScoreCard() {
  const s = useMyScore().data;
  return <SideCard href="/dashboard#hometrust" icon={<ShieldCheckIcon />} title={s ? `HomeTrust ${s.score}` : "HomeTrust"} sub={s ? `${s.band}${s.lowConfidence ? " · building history" : ""}` : "Your owner score"} />;
}
const scoreCard = <ScoreCard />;

export function OwnerSidebar() {
  return <Sidebar nav={NAV} role="Owner" logoHref="/dashboard" card={scoreCard} />;
}

export function OwnerTopbar() {
  return <Topbar nav={NAV} role="Owner" logoHref="/dashboard" card={scoreCard} />;
}
