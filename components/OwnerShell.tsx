"use client";
import { BuildingIcon, FileTextIcon, HomeIcon, IndianRupeeIcon, ListIcon, ShieldCheckIcon, UsersIcon, WrenchIcon } from "lucide-react";
import { useMyScore } from "@/lib/scores";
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
