import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/app-name";
import { ThemeToggle } from "./theme";
import { LegalLinks } from "./Shell";
import { Gauge, Logo } from "@/components/common";

/** Midnight split layout for the signed-out screens (sign in, sign up, forgot and reset password): navy art panel + form column. */
export function AuthLayout({ children }: { children: ReactNode }) {
  const isOwner = APP_NAME === "owner";
  const art = isOwner
    ? { head: "Run your rentals like a finance team.", copy: "Rent paid by UPI straight to your bank, tenant scoring and a ledger that always balances." }
    : { head: "Your rent history, finally working for you.", copy: "UPI rent payments, repair credits and a live HomeTrust score in one dashboard." };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Navy art panel with violet and teal glows */}
      <aside className="relative hidden overflow-hidden bg-[#0d1230] text-white lg:block">
        <div aria-hidden="true" className="glow-violet absolute -left-[200px] -top-[300px] size-[900px]" />
        <div aria-hidden="true" className="glow-teal absolute -bottom-[300px] -right-[300px] size-[700px]" />
        <div className="relative flex h-full flex-col px-[52px] py-11">
          <Logo href="/" className="text-white" />
          <h2 className="mt-auto max-w-[520px] font-display text-[44px] font-extrabold leading-[1.1] tracking-[-.03em]">{art.head}</h2>
          <p className="mb-7 mt-3.5 max-w-[470px] text-[17px] text-white/85">{art.copy}</p>
          <div className="flex max-w-[470px] items-center gap-6 rounded-2xl bg-card px-6 py-5 text-foreground shadow-[0_20px_50px_rgba(0,0,0,.18)]">
            <Gauge score={782} width={170} />
            <div className="text-sm text-muted-foreground">
              <b className="block text-foreground">An example HomeTrust score</b>
              Yours starts from a neutral value and moves as you pay, repair and renew.
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-14 flex items-center justify-between">
            <Logo href="/" />
            <div className="flex items-center gap-2.5">
              <span className="rounded-full border border-input px-2.5 py-1 text-[11.5px] font-bold uppercase tracking-[.08em] text-muted-foreground">{isOwner ? "For owners" : "For tenants"}</span>
              <ThemeToggle />
            </div>
          </div>
          {children}
          <LegalLinks className="mt-10 justify-center text-[12.5px] text-muted-foreground" />
        </div>
      </div>
    </div>
  );
}
