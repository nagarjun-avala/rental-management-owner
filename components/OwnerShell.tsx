"use client";
import { BuildingIcon, FileTextIcon, HomeIcon, IndianRupeeIcon, ListIcon, ShieldCheckIcon, UsersIcon, WrenchIcon } from "lucide-react";
import { scoreBand } from "./common";
import { DEMO_OWNER_SCORE } from "@/lib/demo";
import { SideCard, Sidebar, Topbar, type NavItem } from "./Shell";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <HomeIcon /> },
  { href: "/properties", label: "Properties", icon: <BuildingIcon /> },
  { href: "/listings", label: "Listings", icon: <ListIcon /> },
  { href: "/tenants", label: "Tenants", icon: <UsersIcon />, match: ["/enquiries"] },
  { href: "/rent", label: "Rent", icon: <IndianRupeeIcon /> },
  { href: "/maintenance", label: "Maintenance", icon: <WrenchIcon /> },
  { href: "/leases", label: "Leases", icon: <FileTextIcon /> },
];

// The owner HomeTrust score is sample data until Phase 4; the card says so.
const scoreCard = <SideCard href="/dashboard#hometrust" icon={<ShieldCheckIcon />} title={`HomeTrust ${DEMO_OWNER_SCORE}`} sub={`${scoreBand(DEMO_OWNER_SCORE)} · sample until Phase 4`} />;

export function OwnerSidebar() {
  return <Sidebar nav={NAV} role="Owner" logoHref="/dashboard" card={scoreCard} />;
}

export function OwnerTopbar() {
  return <Topbar nav={NAV} role="Owner" logoHref="/dashboard" card={scoreCard} />;
}
