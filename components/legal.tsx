import Link from "next/link";
import type { ReactNode } from "react";
import { CONSENT_VERSIONS, LEGAL_TEXTS_ARE_DRAFT } from "@/contracts";
import { Logo } from "@/components/common";
import { ThemeToggle } from "./theme";

/**
 * Terms of use and Privacy notice (public pages /terms and /privacy, the same text in the tenant and owner apps).
 *
 * DRAFT pending review by a qualified Indian lawyer: the wording comes from the "HomeLedger consent, KYC and policy
 * wording" draft. Fill the placeholders below once, here, and keep this file the same in both apps. When the reviewed
 * text goes live: set LEGAL_TEXTS_ARE_DRAFT to false and bump CONSENT_VERSIONS in the server's contracts/legal.ts
 * (users are then asked to consent again).
 */
export const LEGAL = {
  company: "[COMPANY LEGAL NAME]",
  cin: "[CIN / LLPIN]",
  address: "[REGISTERED ADDRESS]",
  grievanceOfficer: "[GRIEVANCE OFFICER NAME]",
  grievanceEmail: "[GRIEVANCE EMAIL]",
  grievancePhone: "[GRIEVANCE PHONE]",
  supportEmail: "[SUPPORT EMAIL]",
  domain: "[DOMAIN]",
  effectiveDate: "[EFFECTIVE DATE]",
  governingCity: "[GOVERNING CITY]",
  minimumAge: "18",
  hosting: "Render (database and servers in Singapore)",
  fileStorage: "[FILE STORAGE PROVIDER, REGION]",
  emailProvider: "[EMAIL PROVIDER]",
  accountRetention: "[ACCOUNT DATA RETENTION PERIOD]",
  kycRetention: "[KYC RETENTION PERIOD]",
};

function LegalShell({ title, version, children }: { title: string; version: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-[860px] items-center justify-between px-5 py-4">
          <Logo href="/" />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-[860px] px-5 py-10">
        {LEGAL_TEXTS_ARE_DRAFT && (
          <div role="note" className="mb-8 rounded-xl border border-warn-fg/30 bg-warn-bg px-4 py-3 text-sm text-warn-fg">
            <b>Draft, pending legal review.</b> This text has not yet been reviewed by a lawyer and may change before HomeLedger launches. Words in [square brackets] are still to be filled in.
          </div>
        )}
        <h1 className="font-display text-[34px] font-extrabold leading-tight tracking-[-.025em]">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Version {version} · Effective {LEGAL.effectiveDate}
        </p>
        <nav aria-label="Legal" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link href="/terms" className="font-semibold text-primary">Terms of use</Link>
          <Link href="/privacy" className="font-semibold text-primary">Privacy notice</Link>
          <Link href="/privacy#grievance" className="font-semibold text-primary">Grievance officer</Link>
        </nav>
        <div className="legal mt-8 flex flex-col gap-4 text-[15px] leading-[1.65] [&_h2]:mt-6 [&_h2]:scroll-mt-6 [&_h2]:font-display [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:tracking-[-.02em] [&_h3]:mt-2 [&_h3]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_td]:border-t [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:text-[13px] [&_th]:uppercase [&_th]:tracking-[.05em] [&_th]:text-muted-foreground">
          {children}
        </div>
      </main>
    </div>
  );
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PrivacyNotice() {
  const L = LEGAL;
  return (
    <LegalShell title="Privacy notice" version={CONSENT_VERSIONS.PRIVACY}>
      <p>
        {L.company} (&quot;HomeLedger&quot;, &quot;we&quot;) uses the details you give us, and the records you create on HomeLedger, to run your tenant or owner account: listings and enquiries, leases, rent invoices and payment records, maintenance and repairs, your HomeTrust score, reviews and optional verification. <b>We do not sell your data and we do not show it to lenders or advertisers.</b>
      </p>
      <p>
        You can withdraw consent, download a copy of your data, correct it, or close your account and erase it at any time from Settings → Privacy, or by writing to our Grievance Officer at {L.grievanceEmail}. This notice is what you consent to when you create an account.
      </p>

      <h2 id="who">1. Who we are</h2>
      <p>
        {L.company}, {L.address} ({L.cin}), is the Data Fiduciary for HomeLedger at {L.domain}, under the Digital Personal Data Protection Act, 2023.
      </p>

      <h2 id="collect">2. What we collect and why</h2>
      <Table
        head={["Data", "When", "Why we need it"]}
        rows={[
          ["Name, email address, password (stored only as a one-way hash), role (tenant or owner)", "Sign-up", "To create and secure your account and to contact you"],
          ["Phone number (optional)", "Profile, enquiries", "So the other party to an enquiry or lease can reach you"],
          ["Sign-in and consent records: time of last sign-in, device or browser name, IP address when you give consent, reset your password or change your email", "Each sign-in, consent or security request", "To keep your account secure, detect misuse, and prove what you consented to"],
          ["Owners: property addresses, photos, listing details, UPI ID (VPA) for rent", "When you add them", "To show listings, let tenants pay you, and issue rent receipts"],
          ["Tenants: enquiry messages, preferred move-in date, phone number, any guarantor or higher-deposit offer you make", "When you enquire", "To pass your enquiry to the owner"],
          ["Lease terms, rent invoices, payment records including the UPI reference (UTR) and the payment proof you upload (screenshot or PDF)", "During a lease", "To keep a rent ledger both sides can rely on, and to issue receipts"],
          ["Maintenance tickets, photos, repair bills, inspection and move-out records, deposit settlements, disputes", "During and at the end of a lease", "To handle repairs, deposits and disagreements"],
          ["HomeTrust score and the events behind it", "Calculated from your records", <a key="h" href="#hometrust" className="text-primary">See section 3</a>],
          ["Ratings and comments you give and receive", "After a lease or a confirmed repair", <a key="r" href="#reviews" className="text-primary">See section 4</a>],
          ["Verification (optional): ID documents, PAN, income proof, ownership proof, references", "Only if you choose to verify", "To award verification badges, see the Verification page"],
          ["Notification preferences and a record of emails sent to you", "Ongoing", "To send the notices you asked for, and to honour opt-outs"],
        ]}
      />
      <p>We do not collect data about you from credit bureaus, social networks or advertisers.</p>

      <h2 id="hometrust">3. HomeTrust score</h2>
      <p>
        We calculate a score between 300 and 900 from your activity on HomeLedger only: on-time rent, care of the property, how repairs and disputes were handled, verified documents and ratings. <b>Age, gender, religion, caste and neighbourhood are never used.</b> The score is an indicator, not a credit score, and it is never given to banks, lenders or advertisers.
      </p>
      <ul>
        <li><b>Owners:</b> your score is shown on your listings to signed-in tenants.</li>
        <li>
          <b>Tenants:</b> your score is shared with an owner only when you tick &quot;Share my HomeTrust score&quot; on an enquiry, and with the owner of your current lease. While you share, that owner sees your current score and band, your score in each category, and a summary of your rental history on HomeLedger. They do not see the individual events behind the score, your documents or your income figure. The owner keeps the score you had on the day you enquired, even if you stop sharing. You can stop sharing at any time from your dashboard.
        </li>
        <li>You can see every event behind your score on your HomeTrust page and appeal any of them.</li>
      </ul>

      <h2 id="reviews">4. Reviews</h2>
      <p>
        A tenant&apos;s rating of an owner and of the home is public, with the tenant&apos;s name. An owner&apos;s rating of a tenant is seen only by that tenant, owners who have leased to them, and owners they enquire with or sign a new lease with. Reviews stay sealed until both sides have rated, or the review window ends.
      </p>

      <h2 id="sharing">5. Who we share data with</h2>
      <ul>
        <li>The other party to your enquiry or lease sees what that enquiry or lease needs: name, email, phone if given, messages, lease and payment records, receipts and proofs you upload.</li>
        <li>HomeLedger staff, by role (support, trust and safety, finance, super admin), see what their role needs. Every admin action on your account is recorded in an audit log.</li>
        <li>Service providers who process data for us under contract: hosting and database ({L.hosting}), file storage ({L.fileStorage}) and email delivery ({L.emailProvider}).</li>
        <li>Government or law enforcement where the law requires it.</li>
      </ul>
      <p>
        <b>Rent is paid directly to the owner.</b> HomeLedger does not receive, hold or transfer rent, deposits or other money between users, and no payment company receives your data from us.
      </p>

      <h2 id="transfers">6. Where your data is stored</h2>
      <p>
        Our database and servers run in Singapore. Data may be stored or processed outside India by processors bound by contract, unless the Central Government restricts transfer to that country under section 16 of the DPDP Act.
      </p>

      <h2 id="retention">7. How long we keep it</h2>
      <p>
        We keep your data while your account is open. When you close your account we erase your name, contact details, password, UPI ID, verification documents and numbers, references, saved searches, notifications and enquiry messages straight away, and take down live listings. We keep leases, rent invoices, payments and their proofs, deposit settlements, repair and dispute records and the rent ledger, under &quot;Deleted user&quot;, for {L.accountRetention}, because the other party relies on them and tax and accounting laws may require it. HomeTrust score events can&apos;t be edited and stay with the closed account. Reviews you gave stay attached to the lease, shown with your name removed. Security logs and the record of your consents and their withdrawal are kept for at least one year.
      </p>

      <h2 id="security">8. Security</h2>
      <ul>
        <li>Passwords are stored only as one-way hashes; reset and confirmation links are stored only as hashes and expire.</li>
        <li>Sign-in sessions use secure, HTTP-only cookies; all traffic uses HTTPS.</li>
        <li>Private files (payment proofs, verification documents, agreements) are opened only through links that expire after 5 minutes.</li>
        <li>Personal data is removed from server logs; staff access is by role, with an audit log.</li>
      </ul>
      <p>If a personal data breach affects you, we will tell you and the Data Protection Board as the DPDP Rules require.</p>

      <h2 id="rights">9. Your rights</h2>
      <p>
        You can: download a copy of the data we hold (Settings → Privacy → Download my data) and ask who we shared it with; correct, complete or update it (most of it from Settings); erase it by closing your account (subject to section 7); withdraw consent; nominate someone to act for you if you die or become unable to; and complain to us and then to the Data Protection Board of India. We reply within 30 days. You must give true information and upload only documents and references you have the right to share.
      </p>

      <h2 id="withdraw">10. Withdrawing consent</h2>
      <p>
        Withdrawing is as easy as giving consent: Settings → Privacy → Withdraw consent and close account, or write to {L.grievanceEmail}. If you withdraw, we stop processing your data for these purposes and close your account, keeping only what section 7 lists. Things done before you withdrew stay valid. An open lease, unpaid invoice, payment waiting for confirmation, open dispute or unsettled deposit has to be finished first; the app lists anything outstanding.
      </p>

      <h2 id="cookies">11. Cookies</h2>
      <p>We use only what is needed to sign you in and remember your light or dark theme. No analytics or advertising cookies. We will update this notice and ask before adding any.</p>

      <h2 id="children">12. Children</h2>
      <p>HomeLedger is not for anyone under {L.minimumAge}. We delete accounts we learn belong to a child.</p>

      <h2 id="same-email">13. Tenant and owner accounts with the same email</h2>
      <p>They are separate records. A request about one does not cover the other unless you say so.</p>

      <h2 id="grievance">14. Grievance Officer</h2>
      <p>
        {L.grievanceOfficer}, {L.grievanceEmail}, {L.grievancePhone}, {L.address}. If you are not satisfied with our answer, you may complain to the Data Protection Board of India through its online portal.
      </p>

      <h2 id="changes">15. Changes</h2>
      <p>If we change this notice in a way that affects what we collect or why, we will tell you and ask for your consent again before you continue.</p>
    </LegalShell>
  );
}

export function TermsOfUse() {
  const L = LEGAL;
  return (
    <LegalShell title="Terms of use" version={CONSENT_VERSIONS.TERMS}>
      <h2 id="about">1. About HomeLedger and these terms</h2>
      <p>
        HomeLedger is run by {L.company}, {L.address} ({L.cin}). HomeLedger is a platform that connects owners and tenants and keeps records of their tenancy. It is not a party to any lease, not a broker, not a bank and not a payment service. By creating an account you accept these terms.
      </p>

      <h2 id="accounts">2. Eligibility and accounts</h2>
      <p>
        You must be at least {L.minimumAge} and able to contract under the Indian Contract Act, 1872. Give true and current details, keep your password secret, and tell us about misuse.
      </p>
      <p>
        You may hold a tenant account and an owner account with the same email address. They are separate accounts, each with its own password, verification, HomeTrust score and records, and each app signs in only to its own account. You may not use one of your accounts to enquire about, lease or rate a listing owned by your other account.
      </p>

      <h2 id="listings">3. Listings (owners)</h2>
      <p>
        You must own the property or be authorised to let it, and keep listing details, photos and rent accurate. Listings must not set discriminatory conditions. HomeLedger may review, refuse or take down listings and will tell you why.
      </p>

      <h2 id="hometrust">4. Enquiries and HomeTrust</h2>
      <p>
        The HomeTrust score is made only from activity on HomeLedger, never from protected attributes. Owners may set a minimum score; tenants choose to share their score per enquiry. The score is an indicator, not a guarantee and not a credit score; HomeLedger is not a credit information company. You may appeal any event behind your score.
      </p>

      <h2 id="leases">5. Leases and agreements</h2>
      <p>
        Leases are made between owner and tenant on the terms they set in HomeLedger. HomeLedger generates a rental agreement PDF from those terms and records each side&apos;s in-app acceptance; it is not e-signed or stamped. Stamp duty, registration and police verification under state law are the parties&apos; responsibility. While a lease runs, the owner can see the tenant&apos;s HomeTrust score and rental history summary.
      </p>

      <h2 id="rent">6. Rent is paid directly to the owner</h2>
      <p>
        Tenants pay rent directly to the owner&apos;s UPI ID shown in HomeLedger, using their own UPI app. <b>HomeLedger does not receive, hold or transfer rent, deposits or any other money between users</b>, and is not responsible for payments made to a wrong UPI ID or outside the app.
      </p>
      <p>
        After paying, the tenant records the payment with the UPI reference (UTR) and a receipt screenshot or PDF. The owner checks their bank account and confirms or rejects it. Only a confirmed payment marks an invoice paid and counts towards HomeTrust. Owners may also record cash or other payments they received. Owners must confirm or reject recorded payments promptly and honestly. Uploading a fake or altered receipt, or recording a false payment, breaks these terms and may lead to suspension.
      </p>

      <h2 id="late-fees">7. Late fees</h2>
      <p>
        The owner sets the late fee for each lease: a daily amount after a grace period, and optionally a cap. These terms are shown before the tenant accepts the lease and on every invoice. HomeLedger calculates late fees only as set in the lease and does not set or recommend them. The owner is responsible for late fees being reasonable and lawful.
      </p>

      <h2 id="repairs">8. Maintenance, repairs and rent credit</h2>
      <p>
        Tenant-paid repairs need the owner&apos;s approval; a bill the owner does not answer within 7 days is approved automatically. Approved amounts are credited against future rent up to a cap (default 30% of the month&apos;s rent, which an owner may change for their own property); anything over the cap carries forward and is settled with the deposit at move-out.
      </p>

      <h2 id="deposits">9. Deposits and move-out</h2>
      <p>The deposit is held by the owner, not HomeLedger. The refund is due within 30 days of move-out unless the lease says otherwise, less deductions agreed through the move-out process.</p>

      <h2 id="disputes">10. Disputes</h2>
      <p>
        You can open a dispute about a rent charge, repair bill or deposit. HomeLedger&apos;s team reviews the evidence and records a decision in the ledger and in both HomeTrust scores. This is a platform process, not arbitration or a court judgment, and does not stop either side going to court or a rent authority.
      </p>

      <h2 id="reviews">11. Reviews</h2>
      <p>
        Reviews must be honest and based on a real tenancy or repair. Who sees them is set out in the <Link href="/privacy#reviews" className="text-primary">Privacy notice</Link>. Our trust and safety team may hide comments that are abusive, false, irrelevant or reveal personal information; hiding removes the comment, not the star rating.
      </p>

      <h2 id="verification">12. Verification</h2>
      <p>Verification is optional and checked by hand by HomeLedger staff. Badges are based on documents checked at that time and are not a guarantee of identity, income or title.</p>

      <h2 id="emails">13. Emails and notifications</h2>
      <p>
        Emails about payments, leases, disputes and your account&apos;s security are always sent while your account is open. Rent reminders, maintenance and review emails are optional: turn them off in Settings or with the unsubscribe link in any such email. We do not send marketing emails without separate consent.
      </p>

      <h2 id="conduct">14. Prohibited conduct</h2>
      <p>No fake listings or accounts, harassment, discrimination, scraping, sharing others&apos; documents, manipulating scores or reviews, or using HomeLedger for money laundering.</p>

      <h2 id="suspension">15. Suspension and closure</h2>
      <p>HomeLedger may suspend or disable accounts that break these terms, with a reason and a way to appeal. You can close your account; the <Link href="/privacy#retention" className="text-primary">Privacy notice</Link> explains what is kept.</p>

      <h2 id="fees">16. Fees</h2>
      <p>HomeLedger is free for tenants and owners at launch. We will give 30 days&apos; notice before introducing any fee.</p>

      <h2 id="content">17. Your content</h2>
      <p>You keep ownership of your photos and text and give HomeLedger a licence to show them on the platform.</p>

      <h2 id="liability">18. Disclaimers and limitation of liability</h2>
      <p>HomeLedger is provided as is. HomeLedger is not liable for the acts of users, payments between users, the condition of a property, or how owners use scores, to the extent the law allows.</p>

      <h2 id="indemnity">19. Indemnity</h2>
      <p>You indemnify HomeLedger for claims arising from your listings, your conduct or your breach of these terms.</p>

      <h2 id="grievance">20. Grievances</h2>
      <p>
        Write to our Grievance Officer, {L.grievanceOfficer}, at {L.grievanceEmail}. We acknowledge complaints within 24 hours and resolve them within 15 days. General support: {L.supportEmail}.
      </p>

      <h2 id="changes">21. Changes to these terms</h2>
      <p>We will tell you about changes in the app and by email, and ask you to accept the new terms before you continue.</p>

      <h2 id="law">22. Governing law</h2>
      <p>These terms are governed by the laws of India; the courts at {L.governingCity} have jurisdiction.</p>
    </LegalShell>
  );
}
