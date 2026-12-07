import { HomeIcon, SearchIcon } from "lucide-react";
import { BuildingArt, ButtonLink, Logo } from "@/components/common";
import { APP_NAME } from "@/lib/app-name";

/** Midnight 404: navy bar, gradient number, two ways back. */
export default function NotFound() {
  const owner = APP_NAME === "owner";
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[#1c2347] bg-[#0d1230] dark:bg-[#070a1e]">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between px-4 py-3.5 sm:px-8">
          <Logo className="text-white" />
          <ButtonLink href="/login" size="sm" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white dark:bg-transparent">Sign in</ButtonLink>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-[1280px] flex-1 items-center gap-14 px-4 py-16 sm:px-8 md:grid-cols-2">
        <div>
          <div className="bg-gradient-to-r from-[#7c6bff] to-[#5eead4] bg-clip-text font-display text-[clamp(96px,14vw,160px)] font-extrabold leading-none tracking-[-.05em] text-transparent">404</div>
          <h1 className="my-3 font-display text-[42px] font-bold leading-tight tracking-[-.025em]">{owner ? "This page isn't in your workspace" : "This home isn't on the market"}</h1>
          <p className="text-muted-foreground">{owner ? "The link may be old, or the item was removed." : "The page may have moved, or the listing was let. Try a fresh search."}</p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <ButtonLink href="/dashboard"><HomeIcon /> Go to dashboard</ButtonLink>
            {owner ? (
              <ButtonLink href="/properties" variant="outline">Your properties</ButtonLink>
            ) : (
              <ButtonLink href="/search" variant="outline"><SearchIcon /> Find a home</ButtonLink>
            )}
          </div>
        </div>
        <BuildingArt seed="not-found-5" className="hidden aspect-square rounded-2xl md:block" />
      </main>
    </div>
  );
}
