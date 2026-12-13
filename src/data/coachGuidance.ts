import {
  STEPS,
  getApplicableSteps,
  getStepStatus,
} from './roadmapGraph';
import type { ApplicantMode, Step } from '../types/dataContract';

export type VerifiedPortalId =
  | 'hoco-mihu-portal'
  | 'hoco-sdlp-portal'
  | 'md-mmp-education-lenders'
  | 'irs-credit-records';

export interface VerifiedPortalCard {
  id: VerifiedPortalId;
  title: string;
  agency: string;
  highlightRule: string;
  contactEmail?: string;
  contactPhone?: string;
  links: ReadonlyArray<{
    label: string;
    url: string;
  }>;
}

export interface StepCoachBlueprint {
  stepId: string;
  /** Shown on high-friction steps as a calm Implementation-Intention ("Trap to avoid" / "If-Then") callout. */
  calloutBadge?: string;
  calloutText?: string;
  /** Path 1: Paperwork & Portal Rescue */
  primaryPortalIds: readonly VerifiedPortalId[];
  missingDocSolutions: ReadonlyArray<{
    missingItem: string;
    exactFix: string;
  }>;
  /** Path 2: Waiting on External Partner Script */
  partnerRoleLabel: string;
  partnerContactHint: string;
  followUpSubject: string;
  followUpScript: string;
  /** Path 3: 5-Minute Tiny-Habit Micro-Step */
  fiveMinuteHeadline: string;
  fiveMinuteAction: string;
}

export const VERIFIED_PORTAL_DIRECTORY: ReadonlyArray<VerifiedPortalCard> = [
  {
    id: 'hoco-mihu-portal',
    title: 'Howard County MIHU Portal & Workshop',
    agency: 'Howard County DHCD · Moderate Income Housing Unit Program',
    highlightRule:
      'Quarterly open enrollment runs in Jan, Apr, Jul, and Oct — incomplete packets are returned uncertified until the next quarter (submit complete packet by Friday, Jan 29, 2027 at 4:00 PM EST ahead of Sunday, Jan 31).',
    contactEmail: 'moderateincomehousing@howardcountymd.gov',
    contactPhone: '410-313-6318',
    links: [
      {
        label: 'Howard County MIHU Program & Workshop Info',
        url: 'https://www.howardcountymd.gov/DHCD-MIHU-Program',
      },
      {
        label: 'MIHU Online Application Portal',
        url: 'https://apps.howardcountymd.gov/MIHU/',
      },
    ],
  },
  {
    id: 'hoco-sdlp-portal',
    title: 'Howard County SDLP Packet & Rules',
    agency: 'Howard County DHCD · Settlement Downpayment Loan Program (Up to $40k)',
    highlightRule:
      'Requires at least $1,000 minimum personal borrower contribution + 1 month estimated PITI reserve left in savings after closing, plus an 8-hour HUD counseling certificate; funds are reserved by an SDLP-approved primary lender.',
    contactPhone: '410-313-6318',
    links: [
      {
        label: 'Howard County SDLP Guidelines & Lender List',
        url: 'https://www.howardcountymd.gov/DHCD-SDLP',
      },
    ],
  },
  {
    id: 'md-mmp-education-lenders',
    title: 'Maryland MMP Lenders & Homebuyer Education',
    agency: 'Maryland DHCD · Maryland Mortgage Program (MMP)',
    highlightRule:
      'Accepts HUD-approved homebuyer classes (HOPE, Framework, HomeView, eHome America — pair with 1-on-1 HUD agency counseling via MakingChange or CCCSMD when stacking HoCo SDLP) with a 12-month certificate validity window.',
    contactPhone: '1-800-638-7781',
    links: [
      {
        label: 'MMP Homebuying & Approved Lenders Guide',
        url: 'https://mmp.maryland.gov/learn-about-buying-home',
      },
      {
        label: 'MMP Homebuyer Education Providers (HOPE / Framework / HomeView)',
        url: 'https://mmp.maryland.gov/learn-about-buying-home/homebuyer-education',
      },
    ],
  },
  {
    id: 'irs-credit-records',
    title: 'Missing Tax/Wage & Free Weekly Credit Records',
    agency: 'IRS Get Transcript Online & Federally Authorized AnnualCreditReport.com',
    highlightRule:
      'Download free instant IRS Form 1040 Return & W-2 Wage Transcripts if past tax files are missing, and pull free weekly Equifax, Experian, and TransUnion PDFs ($0, soft inquiry).',
    links: [
      {
        label: 'IRS Get Transcript Online (Free 1040 & W-2 Transcripts)',
        url: 'https://www.irs.gov/individuals/get-transcript',
      },
      {
        label: 'AnnualCreditReport.com (Free Weekly Tri-Bureau PDFs)',
        url: 'https://www.annualcreditreport.com',
      },
    ],
  },
];

export const STEP_COACH_BLUEPRINTS: Readonly<
  Record<string, StepCoachBlueprint>
> = {
  'step-pull-credit-reports': {
    stepId: 'step-pull-credit-reports',
    calloutBadge: 'Trap to avoid',
    calloutText:
      'Do not enter a credit card on look-alike commercial credit sites or wait until bill due dates — use only AnnualCreditReport.com ($0) and pay card balances below 10%–30% before each card’s statement closing date.',
    primaryPortalIds: ['irs-credit-records', 'md-mmp-education-lenders'],
    missingDocSolutions: [
      {
        missingItem: 'Online identity quiz failed on AnnualCreditReport.com',
        exactFix:
          'If one bureau cannot verify your identity online, download the other two bureaus right away and request the third via the official PDF mail/phone form on AnnualCreditReport.com (or pull via your HUD counselor soft pull).',
      },
      {
        missingItem: 'Spouse isn’t sitting next to you right now',
        exactFix:
          'Pull Adult 1’s three PDFs today and text the AnnualCreditReport.com link to Adult 2 so you finish half the task immediately.',
      },
    ],
    partnerRoleLabel: 'Credit Bureau Dispute / Creditor Billing Desk',
    partnerContactHint: 'AnnualCreditReport.com bureau dispute portal or card issuer number on back of card',
    followUpSubject: 'Request for Updated Balance / Dispute Confirmation — January Mortgage Pre-Approval',
    followUpScript:
      'Hello, I am preparing for a Howard County first-time homebuyer program application closing at the end of January. Could you please send me a PDF confirmation letter or updated statement showing my current $0 / paid-down balance (or resolved dispute status) so I can provide it to my HUD counselor and mortgage lender?',
    fiveMinuteHeadline: 'Download just ONE bureau PDF right now',
    fiveMinuteAction:
      'Just create a folder named `HoCo-Home-Docs` on your computer or phone, open AnnualCreditReport.com, and save Adult 1’s Equifax PDF — leave the rest for later.',
  },

  'step-check-mortgage-fico': {
    stepId: 'step-check-mortgage-fico',
    calloutBadge: 'Trap to avoid',
    calloutText:
      'Do not rely on Credit Karma or banking-app VantageScores — mortgage lenders strictly evaluate Classic FICO Scores 2, 4, and 5 (and use the LOWER of both spouses’ middle scores on a joint loan).',
    primaryPortalIds: ['irs-credit-records', 'md-mmp-education-lenders'],
    missingDocSolutions: [
      {
        missingItem: 'Don’t want to pay for a FICO score report',
        exactFix:
          'Ask your HUD-approved housing counselor (MakingChange: 443-518-7647 or CCCSMD: 800-642-2227) during intake — HUD counseling agencies pull soft-inquiry tri-merge scores at $0 cost to you.',
      },
      {
        missingItem: 'Only 2 credit bureaus show a FICO score',
        exactFix:
          'Under standard mortgage underwriting rules, if an applicant has only 2 scores instead of 3, lenders use the LOWER of those 2 scores as that person’s qualifying score.',
      },
    ],
    partnerRoleLabel: 'HUD Counselor Soft-Pull Intake Desk',
    partnerContactHint: 'MakingChange (443-518-7647) or CCCSMD (800-642-2227)',
    followUpSubject: 'Soft-Pull Tri-Merge FICO Review Request — Howard County Q1 Homebuyer',
    followUpScript:
      'Hi, we are a Howard County family preparing for the January 31 MIHU & SDLP window. Could we schedule a pre-purchase intake soft credit review so we can verify both adults’ middle mortgage FICO scores before a lender runs a hard inquiry?',
    fiveMinuteHeadline: 'Write down your 3 score slots on one note',
    fiveMinuteAction:
      'Open a single note titled `Mortgage FICO Check` with two lines — `Adult 1 (FICO 2 / 4 / 5):` and `Adult 2 (FICO 2 / 4 / 5):` — and check whether your HUD counselor or myFICO will supply the numbers.',
  },

  'step-build-income-tax-vault': {
    stepId: 'step-build-income-tax-vault',
    calloutBadge: 'If-Then Coach Plan',
    calloutText:
      'If one spouse plans to stay OFF the mortgage loan (Single Applicant mode), STILL gather their W-2s, 1040s, and 60 days of pay stubs — Howard County MIHU, SDLP, and Maryland MMP verify income for ALL household adults 18+.',
    primaryPortalIds: ['irs-credit-records', 'hoco-mihu-portal', 'hoco-sdlp-portal'],
    missingDocSolutions: [
      {
        missingItem: 'Cannot find signed 2024 or 2025 IRS Form 1040 tax returns',
        exactFix:
          'Log into IRS Get Transcript Online (https://www.irs.gov/individuals/get-transcript) with ID.me and download your free "Return Transcript" and "Wage and Income Transcript" PDFs in 5 minutes — lenders and DHCD accept official IRS transcripts.',
      },
      {
        missingItem: 'Missing old W-2 or recent pay stubs',
        exactFix:
          'Log into your employer payroll portal (ADP, Workday, Paychex, Gusto) -> Pay / Tax Statements, and export the last 60 days of pay stub PDFs showing Year-To-Date (YTD) gross earnings.',
      },
    ],
    partnerRoleLabel: 'Employer HR / Payroll or Tax Preparer',
    partnerContactHint: 'Your HR payroll desk or CPA / tax software portal',
    followUpSubject: 'Urgent Payroll / W-2 PDF Request for County Housing Application',
    followUpScript:
      'Hi [HR / Payroll Team], I am submitting a Howard County first-time homebuyer housing packet before the January 31 deadline. Could you please send PDF copies of my most recent 60 days of pay stubs (showing YTD gross pay) and my prior W-2 statements at your earliest convenience? Thank you!',
    fiveMinuteHeadline: 'Create your folder & grab 2 pay stubs',
    fiveMinuteAction:
      'Just create a folder named `HoCo-Home-Docs` and download your last 2 pay stubs into it — nothing else required right now.',
  },

  'step-verify-savings-reserves': {
    stepId: 'step-verify-savings-reserves',
    calloutBadge: 'Trap to avoid',
    calloutText:
      'Do not upload mobile app screenshots or deposit unsourced cash/Venmo transfers — Howard County SDLP ($40k) requires all-page PDF monthly bank statements showing $1,000 closing funds + 1 month estimated PITI left in reserve.',
    primaryPortalIds: ['hoco-sdlp-portal', 'md-mmp-education-lenders'],
    missingDocSolutions: [
      {
        missingItem: 'Only see a transaction list in your mobile banking app',
        exactFix:
          'Sign in through a web browser (or tap "Statements & Documents -> eStatements PDF"), and save the full multi-page monthly statement PDF — including blank or disclosure pages ("Page 4 of 4").',
      },
      {
        missingItem: 'Have a non-payroll transfer > $500 on a recent statement',
        exactFix:
          'Write a 2-sentence signed "Letter of Explanation" stating the exact date, dollar amount, and source (e.g., tax refund or transfer from your own savings account #XXXX) and save the matching receipt.',
      },
    ],
    partnerRoleLabel: 'Bank / Credit Union Statement Support',
    partnerContactHint: 'Customer service number on the back of your debit card',
    followUpSubject: 'Official All-Page Monthly PDF Statements Request',
    followUpScript:
      'Hello, I am applying for a first-time homebuyer mortgage program that requires official all-page monthly statements (showing my full name, account number, and all numbered pages) for the past 3 months. Could you guide me to download or generate official statement PDFs for my checking and savings accounts?',
    fiveMinuteHeadline: 'Save just last month’s checking statement PDF',
    fiveMinuteAction:
      'Log into your primary bank in a browser, download just the single most recent monthly eStatement PDF (all pages), and drop it into `HoCo-Home-Docs`.',
  },

  'step-gather-hoco-priority-docs': {
    stepId: 'step-gather-hoco-priority-docs',
    calloutBadge: 'If-Then Coach Plan',
    calloutText:
      'If your employer’s W-2 lists an out-of-county corporate headquarters even though you physically work in Howard County, get a 1-page HR work-site letter so you don’t lose MIHU lottery priority points.',
    primaryPortalIds: ['hoco-mihu-portal'],
    missingDocSolutions: [
      {
        missingItem: 'Month-to-month lease or misplaced original apartment lease',
        exactFix:
          'Ask your landlord or leasing office for a 1-page current residency & rent-ledger printout, and pair it with a current Howard County BGE, water, or internet bill showing your name and street address.',
      },
      {
        missingItem: 'Pay stub shows corporate HQ outside Howard County',
        exactFix:
          'Ask HR for a brief signed verification letter on company letterhead stating your physical work location street address inside Howard County, MD.',
      },
    ],
    partnerRoleLabel: 'Landlord / Leasing Office or HR Verification Desk',
    partnerContactHint: 'Your property manager email or HR service center',
    followUpSubject: '1-Page Residency / Howard County Work-Location Verification Request',
    followUpScript:
      'Hi [Name], I am applying for Howard County’s Moderate Income Housing Unit (MIHU) homeownership program before the January 31 deadline. Could you please email me a brief PDF [12-month rent payment ledger & current lease copy / verification letter confirming my physical workplace address in Howard County, MD]? Thank you so much!',
    fiveMinuteHeadline: 'Download one recent utility bill PDF',
    fiveMinuteAction:
      'Log into BGE or your internet provider, download your latest monthly bill PDF showing your address, and save it into `HoCo-Home-Docs`.',
  },

  'step-enroll-hud-course': {
    stepId: 'step-enroll-hud-course',
    calloutBadge: 'Trap to avoid',
    calloutText:
      'Do not take a standalone online quiz without a HUD counseling agency — while Maryland MMP accepts HOPE, Framework, HomeView, and eHome America (12-month validity), Howard County’s $40,000 SDLP loan requires an 8-hour HUD class + 1-on-1 counselor session.',
    primaryPortalIds: ['md-mmp-education-lenders', 'hoco-sdlp-portal'],
    missingDocSolutions: [
      {
        missingItem: 'Free Saturday Howard County / MakingChange workshop is full',
        exactFix:
          'Enroll in the self-paced online eHome America course selecting MakingChange (Columbia, MD) or CCCSMD (Columbia, MD) as your local HUD agency — you can finish the 6-hour modules over two evenings and still qualify for both HoCo SDLP ($40k) and Maryland MMP.',
      },
    ],
    partnerRoleLabel: 'HUD-Approved Homebuyer Education Coordinator',
    partnerContactHint: 'Howard County DHCD (410-313-6318) · MakingChange (443-518-7647) · CCCSMD (800-642-2227)',
    followUpSubject: 'January Homebuyer Education Workshop & 1-on-1 Counseling Registration',
    followUpScript:
      'Hello, my family is preparing for Howard County’s MIHU/SDLP and Maryland Mortgage Program before the January 31 Q1 deadline. Could you confirm the fastest available 8-hour HUD homebuyer education track (live workshop or online + 1-on-1 counseling) so we receive our signed certificate by mid-January?',
    fiveMinuteHeadline: 'Open the education page & pick your class date',
    fiveMinuteAction:
      'Open the Maryland MMP / Howard County Homebuyer Education link and either bookmark or submit your name for ONE upcoming class cohort — takes under 5 minutes.',
  },

  'step-attend-mihu-orientation': {
    stepId: 'step-attend-mihu-orientation',
    calloutBadge: 'Trap to avoid',
    calloutText:
      'Do not confuse Howard County DHCD (410-313-6318, runs MIHU & SDLP) with the Howard County Housing Commission (rental vouchers) — download your Q1 packet directly from Howard County DHCD’s MIHU portal.',
    primaryPortalIds: ['hoco-mihu-portal'],
    missingDocSolutions: [
      {
        missingItem: 'No live MIHU workshop date posted yet this week',
        exactFix:
          'Visit https://www.howardcountymd.gov/DHCD-MIHU-Program and https://apps.howardcountymd.gov/MIHU/ to review the current orientation materials/application portal and email moderateincomehousing@howardcountymd.gov to get on the January Q1 orientation RSVP list.',
      },
    ],
    partnerRoleLabel: 'Howard County DHCD MIHU Program Specialist',
    partnerContactHint: 'moderateincomehousing@howardcountymd.gov · 410-313-6318',
    followUpSubject: 'January Q1 MIHU Homeownership Orientation RSVP & Packet Question',
    followUpScript:
      'Hello Howard County MIHU Team, we are a 4-person first-time homebuyer household preparing our January Q1 MIHU Homeownership enrollment packet. Could you please share the next MIHU Orientation Workshop RSVP link and confirm any updated checklist items for the January open enrollment window? Thank you!',
    fiveMinuteHeadline: 'Send a 3-line RSVP email or open the MIHU portal',
    fiveMinuteAction:
      'Open https://www.howardcountymd.gov/DHCD-MIHU-Program, bookmark https://apps.howardcountymd.gov/MIHU/, and save the January checklist PDF to `HoCo-Home-Docs`.',
  },

  'step-complete-hud-counseling': {
    stepId: 'step-complete-hud-counseling',
    calloutBadge: 'Trap to avoid',
    calloutText:
      'Do not wait until the last week of January to book your 2-hour 1-on-1 counselor session — counselor calendars take 7–10 business days, and your lender needs the signed 8-hour HUD certificate (valid for 12 months) for SDLP/MMP.',
    primaryPortalIds: ['md-mmp-education-lenders', 'hoco-sdlp-portal'],
    missingDocSolutions: [
      {
        missingItem: 'Counselor asks for a monthly household budget worksheet',
        exactFix:
          'List your current monthly rent, utilities, groceries, childcare, car/insurance, and minimum debt payments on a 1-page sheet alongside your 60 days of pay stubs and 3 months of bank statements from your vault.',
      },
    ],
    partnerRoleLabel: 'HUD Housing Counselor (MakingChange / CCCSMD)',
    partnerContactHint: 'MakingChange (443-518-7647) · CCCSMD (800-642-2227)',
    followUpSubject: '1-on-1 HUD Counseling Appointment & Signed Certificate — Jan 31 MIHU Cutoff',
    followUpScript:
      'Hi [Counselor Name / Intake Team], I have completed my 6-hour homebuyer education coursework and attached our household pay stubs, tax returns, and bank statements. Because we are targeting Howard County’s January 31 Q1 enrollment cutoff, could we book the earliest available 1-on-1 counseling slot to finalize our 8-hour HUD certificate?',
    fiveMinuteHeadline: 'Send your intake email to book your 1-on-1 slot',
    fiveMinuteAction:
      'Call or email your HUD counseling agency right now just to claim an appointment date on the calendar — you can upload any remaining budget pages tonight.',
  },

  'step-select-applicant-mode': {
    stepId: 'step-select-applicant-mode',
    calloutBadge: 'If-Then Coach Plan',
    calloutText:
      'If one spouse is below 640 FICO (or solo borrower income is <= $67,000 for an MIHU unit, unlocking the extra $2,500 free VLIP grant), tell your loan officer to run Single Applicant BEFORE pulling both credit reports.',
    primaryPortalIds: ['hoco-sdlp-portal', 'md-mmp-education-lenders'],
    missingDocSolutions: [
      {
        missingItem: 'Unsure whether dropping one income reduces buying power too much',
        exactFix:
          'Tap "What-If" in the top bar and flip the iOS toggle between Joint, Primary (Adult 1), and Secondary (Adult 2) — compare max buying power (~$406k Joint vs. ~$286k Single Adult 1 with $40k SDLP + $2,500 VLIP grant).',
      },
    ],
    partnerRoleLabel: 'HUD Counselor / Dual-Approved Loan Officer',
    partnerContactHint: 'Your HUD counselor or MMP + SDLP loan officer',
    followUpSubject: 'Pre-Application Question: Joint vs. Single Borrower Structure for HoCo MIHU + SDLP',
    followUpScript:
      'Hi [Name], before authorizing a hard credit pull, could we spend 5 minutes reviewing whether applying Jointly ($95k combined) or as a Single Borrower (while still disclosing full household income for HoCo MIHU/SDLP and MMP compliance) gives us the strongest monthly payment and grant stack?',
    fiveMinuteHeadline: 'Flip the What-If toggle once & lock your choice',
    fiveMinuteAction:
      'Open `What-If` in the top navigation bar, compare `Joint` vs. `Primary` for 60 seconds, and click `Apply` on the mode that fits your FICO scores and target price.',
  },

  'step-collect-january-w2-update': {
    stepId: 'step-collect-january-w2-update',
    calloutBadge: 'If-Then Coach Plan',
    calloutText:
      'If your employer posts 2026 W-2s in the final week of January, download your final December 2026 year-end pay stub + first January 2027 pay stub today so lender pre-approval is never delayed.',
    primaryPortalIds: ['hoco-mihu-portal', 'irs-credit-records'],
    missingDocSolutions: [
      {
        missingItem: 'Employer hasn’t issued the 2026 W-2 yet in mid-January',
        exactFix:
          'Download your final December 2026 pay stub (which shows full-year 2026 YTD gross wages) plus your most recent January 2027 pay stub — lenders use the year-end YTD stub for mid-January pre-approval and add the W-2 as soon as posted.',
      },
    ],
    partnerRoleLabel: 'Employer Payroll Portal / HR Desk',
    partnerContactHint: 'Employer self-service payroll portal (ADP / Workday / Gusto)',
    followUpSubject: '2026 W-2 Electronic Posting Date Inquiry',
    followUpScript:
      'Hi Payroll Team, I am finalizing a county first-time homebuyer application due January 29. Could you let me know the expected date electronic 2026 W-2 PDFs will post in our payroll portal? In the meantime I have downloaded my final Dec 2026 YTD and Jan 2027 pay stubs. Thank you!',
    fiveMinuteHeadline: 'Grab your first January 2027 pay stub PDF',
    fiveMinuteAction:
      'Log into your payroll portal, save your newest January 2027 pay stub PDF into `HoCo-Home-Docs`, and check that annualized household pay stays under $106,800.',
  },

  'step-get-dual-lender-preapproval': {
    stepId: 'step-get-dual-lender-preapproval',
    calloutBadge: 'Trap to avoid',
    calloutText:
      'Do not let a non-MMP lender pull your credit first — verify they are on BOTH the Maryland MMP and Howard County SDLP approved lender lists before applying, and batch any lender quotes within 14 days.',
    primaryPortalIds: ['md-mmp-education-lenders', 'hoco-sdlp-portal'],
    missingDocSolutions: [
      {
        missingItem: 'Don’t know which loan officer actually closes HoCo MIHU + $40k SDLP deals',
        exactFix:
          'Open the Howard County SDLP lender list (https://www.howardcountymd.gov/DHCD-SDLP) and cross-check against Maryland MMP lenders (https://mmp.maryland.gov/learn-about-buying-home), then ask: "Have you closed a Howard County SDLP + MMP/HomeReady loan in the last 12 months?"',
      },
    ],
    partnerRoleLabel: 'Dual MMP + Howard County SDLP Loan Officer',
    partnerContactHint: 'Participating lender from mmp.maryland.gov & howardcountymd.gov/DHCD-SDLP',
    followUpSubject: 'Fixed-Rate Pre-Approval Request (MMP + Howard County SDLP Approved) — Jan 29 MIHU Cutoff',
    followUpScript:
      'Hi [Loan Officer Name], I verified you are an approved lender for both the Maryland Mortgage Program and Howard County’s SDLP program. We have our 8-hour HUD certificate and complete 2-year tax/paystub/bank vault ready. Could you issue our fixed-rate pre-approval letter by Jan 21 so we can submit our Q1 Howard County MIHU packet before Friday, Jan 29?',
    fiveMinuteHeadline: 'Pick 2 dual-approved lenders from the official lists',
    fiveMinuteAction:
      'Open the Howard County SDLP page and Maryland MMP lender page side by side and write down 2 loan officers whose company appears on BOTH lists.',
  },

  'step-confirm-mmp-dpa-stack': {
    stepId: 'step-confirm-mmp-dpa-stack',
    calloutBadge: 'If-Then Coach Plan',
    calloutText:
      'If Howard County SDLP ($40k) funds are active, compare MMP 1st Time Advantage Direct (lowest bond rate + $40k SDLP) against HomeReady + $2,500 free VLIP grant (if Single borrower <= $67k) — and keep MMP 3%–5% DPA as your instant backup.',
    primaryPortalIds: ['hoco-sdlp-portal', 'md-mmp-education-lenders'],
    missingDocSolutions: [
      {
        missingItem: 'Lender only sent one generic conventional loan worksheet',
        exactFix:
          'Ask your dual-approved loan officer for two side-by-side Loan Estimate worksheets showing cash-to-close ($1,000 min contribution) and total monthly PITI + HOA with Howard County SDLP ($40,000 HomeStarter) layered in.',
      },
    ],
    partnerRoleLabel: 'Dual MMP + Howard County SDLP Loan Officer',
    partnerContactHint: 'Your pre-approving MMP/SDLP loan officer',
    followUpSubject: 'Side-by-Side Payment & Cash-to-Close Worksheet: HoCo SDLP ($40k) + MMP / HomeReady',
    followUpScript:
      'Hi [Loan Officer Name], thank you for our pre-approval! Could you send a quick side-by-side payment & cash-to-close worksheet comparing (1) MMP 1st Time Advantage Direct + $40,000 HoCo SDLP HomeStarter vs. (2) MMP $6,000 (+ Partner Match if eligible) / HomeReady + SDLP so we lock our primary and backup stacks?',
    fiveMinuteHeadline: 'Check if your employer offers MMP Partner Match',
    fiveMinuteAction:
      'Send a 1-line message to HR or ask your loan officer to check whether your employer is registered in Maryland’s House Keys 4 Employees ($2,500 MMP Partner Match).',
  },

  'step-submit-mihu-january-packet': {
    stepId: 'step-submit-mihu-january-packet',
    calloutBadge: 'Trap to avoid',
    calloutText:
      'Do not wait until Sunday, Jan 31 or omit any adult’s income pages — quarterly MIHU open enrollment runs only in Jan, Apr, Jul, and Oct, and incomplete packets are returned uncertified until April. Submit by Friday, Jan 29 at 4:00 PM EST.',
    primaryPortalIds: ['hoco-mihu-portal', 'hoco-sdlp-portal'],
    missingDocSolutions: [
      {
        missingItem: 'Worried a page or signature might be missing from your MIHU packet',
        exactFix:
          'Submit via https://apps.howardcountymd.gov/MIHU/ (or in person at 9820 Patuxent Woods Dr, Suite 224, Columbia, MD 21046) at least 2–3 business days before Friday, Jan 29 and confirm receipt with moderateincomehousing@howardcountymd.gov so you have time to supply any missing page before the window closes.',
      },
    ],
    partnerRoleLabel: 'Howard County DHCD MIHU Intake Desk',
    partnerContactHint: 'moderateincomehousing@howardcountymd.gov · 410-313-6318',
    followUpSubject: 'Confirmation of Complete Q1 January MIHU Homeownership Application Packet',
    followUpScript:
      'Hello Howard County DHCD MIHU Team, I submitted our 4-person household Q1 January MIHU Homeownership Application Packet (including tax returns, W-2s, 60-day pay stubs for all adults 18+, bank statements, live/work proofs, HUD certificate, and fixed-rate pre-approval). Could you please confirm our packet is received and complete before the January window closes? Thank you!',
    fiveMinuteHeadline: 'Audit every signature line on your MIHU packet',
    fiveMinuteAction:
      'Open your MIHU application PDF or https://apps.howardcountymd.gov/MIHU/ and do a 5-minute check that every adult age 18+ signed and every attachment PDF opens cleanly.',
  },

  'step-activate-lottery-sdlp-reservation': {
    stepId: 'step-activate-lottery-sdlp-reservation',
    calloutBadge: 'If-Then Coach Plan',
    calloutText:
      'When writing a purchase contract (MIHU lottery unit or HoCo resale), request a 45-to-60 day settlement date and notify your lender the SAME DAY so rolling $40,000 HoCo SDLP and MMP funds are reserved immediately.',
    primaryPortalIds: ['hoco-mihu-portal', 'hoco-sdlp-portal', 'md-mmp-education-lenders'],
    missingDocSolutions: [
      {
        missingItem: 'Don’t have a buyer’s agent familiar with MIHU & SDLP timelines yet',
        exactFix:
          'Ask your dual-approved HoCo SDLP loan officer or MakingChange / CCCSMD HUD counselor for 2 local buyer’s agents who have closed Howard County SDLP + MMP contracts (note: new-construction MIHU developer lotteries are entered directly through DHCD!).',
      },
    ],
    partnerRoleLabel: 'Dual-Approved Lender & Buyer’s Agent',
    partnerContactHint: 'Your pre-approving loan officer & Howard County buyer’s agent',
    followUpSubject: 'Same-Day Action Plan Ready for Howard County SDLP ($40k) & MMP Fund Reservation',
    followUpScript:
      'Hi [Loan Officer & Agent], our Q1 January Howard County MIHU application, 8-hour HUD certificate, and dual pre-approval are 100% complete! Please confirm our contract checklist (including a 45–60 day settlement window and SDLP/MMP financing addenda) so the day we win an MIHU lottery or ratify a contract, we reserve SDLP and MMP funds immediately.',
    fiveMinuteHeadline: 'Bundle your 3 golden PDFs into one Ready folder',
    fiveMinuteAction:
      'Create a subfolder named `Ready-For-Contract` inside `HoCo-Home-Docs` containing your (1) MIHU submission receipt, (2) 8-hour HUD Certificate, and (3) Dual Pre-Approval Letter.',
  },
};

export function getCoachBlueprintForStep(stepId: string): StepCoachBlueprint {
  return (
    STEP_COACH_BLUEPRINTS[stepId] ??
    STEP_COACH_BLUEPRINTS[STEPS[0]!.step_id]!
  );
}

/**
 * Finds the best immediately actionable parallel `'unlocked'` step (excluding `currentStepId`
 * and preferring unlocked steps that are not themselves flagged as waiting on an external partner)
 * so momentum never stalls when waiting on a lender, counselor, or county office.
 */
export function findParallelMomentumStep(
  currentStepId: string,
  completedStepIds: ReadonlyArray<string>,
  waitingStepIds: ReadonlyArray<string>,
  applicantMode: ApplicantMode = 'joint_both_adults'
): Step | null {
  const completedSet = new Set(completedStepIds);
  const waitingSet = new Set(waitingStepIds);

  const unlockedPeers = getApplicableSteps(applicantMode).filter(
    (step) =>
      step.step_id !== currentStepId &&
      !completedSet.has(step.step_id) &&
      getStepStatus(step.step_id, completedSet, applicantMode) === 'unlocked'
  );

  if (unlockedPeers.length === 0) {
    return null;
  }

  // Prefer an unlocked task that is NOT currently waiting on an external partner
  const nonWaitingPeer = unlockedPeers.find((s) => !waitingSet.has(s.step_id));
  return nonWaitingPeer ?? unlockedPeers[0] ?? null;
}
