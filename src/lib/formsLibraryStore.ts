import type {
  FormCategory,
  FormDispatchTrigger,
  FormsLibrarySnapshot,
  FormTemplate,
  TenantFormPacket,
} from '../types/formsLibrary';
import { sha256Hex } from './complianceQueueStore';

export const FORMS_LIBRARY_STORAGE_KEY = 'rollero_housing_forms_library_v1';

export const FORM_CATEGORIES: FormCategory[] = [
  'Recertification',
  'Leasing & Intake',
  'HUD / TRACS',
  'LIHTC / CHFA',
  'Public Housing / HCV',
  'Indian Housing (ONAP)',
  'VAWA & Fair Housing',
  'Legal & Statutory Notices',
  'Maintenance & Vendor',
];

export const TRIGGER_LABELS: Record<FormDispatchTrigger, string> = {
  annual_recert: 'Annual Recertification',
  interim_recert: 'Interim Recertification',
  move_in: 'Move-In Leasing Packet',
  unit_transfer: 'Unit Transfer TIC',
  move_out: 'Move-Out Notice',
  notice: 'Statutory Notice / Demand',
  manual: 'Manual Staff Send',
};

export function createInitialFormTemplates(): FormTemplate[] {
  return [
    {
      id: 'FORM-RECERT',
      code: 'RECERT',
      title: 'Recert (Annual & Interim Recertification Application)',
      category: 'Recertification',
      sourceModule: 'Recertification & TRACS',
      programs: ['Section 8 (S8)', 'LIHTC', 'HOME', 'CHFA', 'HUD 4350.3'],
      description:
        'Full application refill titled "Recert" that tenants must complete and electronically sign for every annual and interim recertification.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['annual_recert', 'interim_recert'],
      status: 'PLACEHOLDER_MONDAY',
      versionTag: 'Pending Upload (Monday)',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'PLACEHOLDER — OFFICIAL "RECERT" APPLICATION PENDING UPLOAD ON MONDAY.\n\nWhen you upload the official Recert file (PDF, Word, or text) inside the Forms Library, it will replace this placeholder and automatically deliver to tenants for Annual and Interim Recertifications via the Tenant Portal.',
      notes:
        'User will provide the official Recert application on Monday. Tenants currently see structured placeholder fields so end-to-end e-signature testing works immediately.',
      fields: [
        {
          key: 'householdMembers',
          label: 'Current household members (names & ages)',
          type: 'textarea',
          required: true,
          placeholder: 'List all current occupants living in the unit',
        },
        {
          key: 'grossAnnualIncome',
          label: 'Total expected annual gross income ($)',
          type: 'number',
          required: true,
          placeholder: 'e.g. 42000',
        },
        {
          key: 'incomeSources',
          label: 'Employment or benefit sources',
          type: 'text',
          required: true,
          placeholder: 'e.g. Employer wages, Social Security, SSI',
        },
        {
          key: 'assetsTotal',
          label: 'Combined household assets ($)',
          type: 'number',
          required: true,
          placeholder: 'Checking, savings, cash, investments',
        },
        {
          key: 'studentStatusChanged',
          label: 'Has any adult become a full-time student?',
          type: 'select',
          required: true,
          options: ['No', 'Yes — please verify exemption'],
        },
        {
          key: 'recertChangeReason',
          label: 'Reason for Recert (Annual or Interim change)',
          type: 'textarea',
          required: true,
          placeholder: 'Annual renewal or describe income/household change',
        },
      ],
    },
    {
      id: 'FORM-HUD-50059',
      code: 'HUD-50059',
      title: 'HUD Form 50059 — Owner’s Certification of Compliance',
      category: 'HUD / TRACS',
      sourceModule: 'HUD 50059 & TRACS',
      programs: ['Section 8 (S8)', 'HUD 4350.3'],
      description:
        'Official certification transmitting tenant rent, HAP subsidy, utility allowance, and household income to TRACS.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['annual_recert', 'interim_recert', 'move_in', 'unit_transfer'],
      status: 'ACTIVE',
      versionTag: 'Rev. 2025',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'HUD Form 50059 Owner’s Certification of Compliance with HUD’s Tenant Eligibility and Rent Procedures. Requires Head of Household and Management signatures with execution dates.',
      fields: [
        { key: 'effectiveDate', label: 'Certification effective date', type: 'date', required: true },
        { key: 'reportedIncome', label: 'Confirmed annual gross income ($)', type: 'number', required: true },
        { key: 'phoneNumber', label: 'Daytime phone number', type: 'text', required: true, placeholder: '(303) 555-0100' },
      ],
    },
    {
      id: 'FORM-HUD-9887',
      code: 'HUD-9887 / 9887-A',
      title: 'Notice & Consent for Release of Information',
      category: 'HUD / TRACS',
      sourceModule: 'Compliance Gate & HUD TRACS',
      programs: ['Section 8 (S8)', 'HUD 4350.3'],
      description:
        'Mandatory authorization allowing HUD, contract administrators, and management to verify income and benefits (EIV & third-party).',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['annual_recert', 'move_in'],
      status: 'ACTIVE',
      versionTag: 'OMB 2502-0204',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'HUD-9887 / 9887-A Notice and Consent for the Release of Information to HUD and to a PHA / Owner-Agent for income verification.',
      fields: [
        {
          key: 'adultMembers',
          label: 'All adult household members consenting (18+)',
          type: 'text',
          required: true,
          placeholder: 'Full legal names of all adults',
        },
        {
          key: 'releaseAck',
          label: 'I authorize income verification with employers & benefit agencies',
          type: 'checkbox',
          required: true,
        },
      ],
    },
    {
      id: 'FORM-TIC',
      code: 'TIC',
      title: 'Tenant Income Certification (TIC)',
      category: 'LIHTC / CHFA',
      sourceModule: 'Leasing & Recertification',
      programs: ['LIHTC', 'HOME', 'CHFA'],
      description:
        'IRS §42 / state HFA certification verifying household size, income limit tier (AMI), utility allowance, and student eligibility.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['annual_recert', 'move_in', 'unit_transfer'],
      status: 'ACTIVE',
      versionTag: 'CHFA / IRS §42',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Tenant Income Certification (TIC) for Move-In, Annual Recertification, and Unit Transfer under IRS Section 42 LIHTC / CHFA compliance.',
      fields: [
        { key: 'householdSize', label: 'Total household size', type: 'number', required: true },
        { key: 'totalIncome', label: 'Gross annual income ($)', type: 'number', required: true },
        { key: 'amiTier', label: 'Program AMI Tier', type: 'select', required: true, options: ['30% AMI', '50% AMI', '60% AMI', '80% AMI'] },
      ],
    },
    {
      id: 'FORM-APP-MOVEIN',
      code: 'APP-MI',
      title: 'Initial Housing Application (Move-In Packet)',
      category: 'Leasing & Intake',
      sourceModule: 'Leasing & Move-In / Screening',
      programs: ['Section 8 (S8)', 'LIHTC', 'HOME', 'CHFA'],
      description:
        'Standard move-in rental application capturing household roster, income, assets, rental history, and Fair Housing acknowledgment.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in'],
      status: 'ACTIVE',
      versionTag: 'v2.4',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Initial Housing Application used for new move-in applicants and waitlist intake across Davi Portfolio Ecosystem.',
      fields: [
        { key: 'desiredUnitType', label: 'Desired bedroom size', type: 'select', required: true, options: ['Studio', '1 BR', '2 BR', '3 BR'] },
        { key: 'monthlyIncome', label: 'Monthly gross income ($)', type: 'number', required: true },
        { key: 'moveInDate', label: 'Requested move-in date', type: 'date', required: true },
      ],
    },
    {
      id: 'FORM-PAYSTUB-VER',
      code: 'INC-VER',
      title: 'Income & Paystub Verification Authorization',
      category: 'Recertification',
      sourceModule: 'Compliance Gate',
      programs: ['Section 8 (S8)', 'LIHTC', 'HOME', 'CHFA'],
      description:
        'Authorizes verification of paystubs, zero-income affidavit, or employer wage statements during move-in or interim changes.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['interim_recert', 'move_in'],
      status: 'ACTIVE',
      versionTag: 'HOTMA 2025',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Authorization for Third-Party Verification of Employment, Paystubs, and Benefit Income.',
      fields: [
        { key: 'employerName', label: 'Employer / benefit agency name', type: 'text', required: true },
        { key: 'payFrequency', label: 'Pay frequency', type: 'select', required: true, options: ['Weekly', 'Bi-Weekly', 'Semi-Monthly', 'Monthly', 'No Income'] },
      ],
    },
    {
      id: 'FORM-ASSET-CERT',
      code: 'HOTMA-AST',
      title: 'HOTMA Under-$50,000 Asset Self-Certification',
      category: 'LIHTC / CHFA',
      sourceModule: 'Compliance Rulebook',
      programs: ['Section 8 (S8)', 'LIHTC', 'HOME', 'CHFA'],
      description:
        'Sworn household declaration certifying net family assets below the HOTMA self-certification threshold.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['annual_recert', 'move_in'],
      status: 'ACTIVE',
      versionTag: 'HOTMA 2025',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'HOTMA Under-$50,000 Net Family Asset Self-Certification Declaration.',
      fields: [
        { key: 'netAssets', label: 'Estimated total net family assets ($)', type: 'number', required: true },
        { key: 'assetIncome', label: 'Annual imputed/actual asset income ($)', type: 'number', required: true },
      ],
    },
    {
      id: 'FORM-STUDENT-CERT',
      code: 'STU-CERT',
      title: 'Full-Time Student Status Certification (IRC §42)',
      category: 'LIHTC / CHFA',
      sourceModule: 'HUD 50059 & Leasing',
      programs: ['LIHTC', 'CHFA'],
      description:
        'Required annual declaration confirming whether all household members are full-time students and documenting statutory exemptions.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['annual_recert', 'move_in'],
      status: 'ACTIVE',
      versionTag: 'IRC §42(i)(3)(D)',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Annual Student Status Certification under IRC Section 42(i)(3)(D) for Tax Credit properties.',
      fields: [
        { key: 'studentStatus', label: 'Household student status', type: 'select', required: true, options: ['No full-time students', 'Part-time / mixed household', 'All full-time (exemption attached)'] },
      ],
    },
    {
      id: 'FORM-VAWA-5380',
      code: 'HUD-5380',
      title: 'HUD-5380 Notice of Occupancy Rights (VAWA)',
      category: 'VAWA & Fair Housing',
      sourceModule: 'Leasing & Move-In',
      programs: ['Section 8 (S8)', 'LIHTC', 'HOME', 'HUD 4350.3', 'VAWA'],
      description:
        'Mandatory Violence Against Women Act notice of occupancy rights provided at move-in, denial, eviction notice, and recertification.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert', 'notice'],
      status: 'ACTIVE',
      versionTag: 'OMB 2577-0286',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'HUD Form 5380 — Notice of Occupancy Rights Under the Violence Against Women Act (VAWA).',
      fields: [
        { key: 'receiptAck', label: 'I acknowledge receipt of HUD-5380 Notice of Occupancy Rights', type: 'checkbox', required: true },
      ],
    },
    {
      id: 'FORM-VAWA-5382',
      code: 'HUD-5382',
      title: 'HUD-5382 Certification Form (VAWA)',
      category: 'VAWA & Fair Housing',
      sourceModule: 'Leasing & Move-In',
      programs: ['Section 8 (S8)', 'LIHTC', 'HOME', 'HUD 4350.3', 'VAWA'],
      description:
        'Optional self-certification packet distributed alongside HUD-5380 to protect confidentiality of survivors.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert', 'notice'],
      status: 'ACTIVE',
      versionTag: 'OMB 2577-0286',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'HUD Form 5382 — Certification of Domestic Violence, Dating Violence, Sexual Assault, or Stalking (Optional Tenant Filing).',
      fields: [
        { key: 'receiptAck', label: 'I acknowledge receiving a blank copy of HUD-5382', type: 'checkbox', required: true },
      ],
    },
    {
      id: 'FORM-EPA-LBP',
      code: 'EPA-LBP',
      title: 'EPA Lead-Based Paint Disclosure (Pre-1978)',
      category: 'VAWA & Fair Housing',
      sourceModule: 'Screening & Tours',
      programs: ['All Programs'],
      description:
        'Federal disclosure required for residential properties constructed prior to 1978.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in'],
      status: 'ACTIVE',
      versionTag: 'EPA/HUD 40 CFR 745',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Disclosure of Information on Lead-Based Paint and/or Lead-Based Paint Hazards (Pre-1978 Housing).',
      fields: [
        { key: 'pamphletAck', label: 'Received "Protect Your Family from Lead in Your Home"', type: 'checkbox', required: true },
      ],
    },
    {
      id: 'FORM-LEASE-RES',
      code: 'LEASE',
      title: 'Residential Lease Agreement & Electronic Addendum',
      category: 'Leasing & Intake',
      sourceModule: 'Screening & Tours',
      programs: ['Section 8 (S8)', 'LIHTC', 'HOME', 'CHFA'],
      description:
        'Executed residential lease agreement binding rent amount, unit assignment, lease term, and house rules.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in', 'unit_transfer'],
      status: 'ACTIVE',
      versionTag: '2026 Std',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Davi Portfolio Ecosystem Residential Lease Agreement & Electronic Signature Addendum.',
      fields: [
        { key: 'moveInCondition', label: 'Unit inspection & key receipt notes', type: 'text', required: false, placeholder: 'Optional move-in condition note' },
      ],
    },
    {
      id: 'FORM-FCRA-ADV',
      code: 'FCRA-ADV',
      title: 'FCRA Adverse Action Notice',
      category: 'Legal & Statutory Notices',
      sourceModule: 'Screening & Tours',
      programs: ['All Programs'],
      description:
        'Required notice when an application is conditionally approved or denied based on screening criteria (Human sign-off required).',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['notice'],
      status: 'ACTIVE',
      versionTag: 'FCRA §615',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Fair Credit Reporting Act (FCRA) Adverse Action Notice — requires Human Leasing Manager signature prior to delivery.',
      fields: [],
    },
    {
      id: 'FORM-CO-10DAY',
      code: 'CO-10DAY',
      title: 'Colorado 10-Day Residential Demand for Compliance',
      category: 'Legal & Statutory Notices',
      sourceModule: 'Compliance Queue',
      programs: ['Section 8 (S8)', 'LIHTC', 'HUD 4350.3'],
      description:
        'Statutory notice under C.R.S. § 13-40-104(1)(d) held in the Compliance Queue until human sign-off.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['notice'],
      status: 'ACTIVE',
      versionTag: 'C.R.S. §13-40-104',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Demand for Compliance or Possession (10-Day Residential Statutory Notice — Colorado).',
      fields: [],
    },
    {
      id: 'FORM-CO-3DAY',
      code: 'CO-3DAY',
      title: 'Colorado 3-Day Commercial / Exempt Demand',
      category: 'Legal & Statutory Notices',
      sourceModule: 'Compliance Queue',
      programs: ['All Programs'],
      description: '3-day statutory demand template for exempt/commercial leases.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['notice'],
      status: 'ACTIVE',
      versionTag: 'CO Statutory',
      fileName: null,
      sizeBytes: 0,
      contentPreview: '3-Day Statutory Demand for Compliance or Possession (Commercial / Exempt).',
      fields: [],
    },
    {
      id: 'FORM-RECERT-NOTICE',
      code: 'RECERT-NTC',
      title: '120 / 90 / 60-Day Recertification Reminder Notice',
      category: 'Recertification',
      sourceModule: 'Recertification & TRACS',
      programs: ['Section 8 (S8)', 'HUD 4350.3', 'LIHTC'],
      description:
        'Automated tenant reminder sent ahead of annual recertification effective date requesting updated Recert packet.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['annual_recert'],
      status: 'ACTIVE',
      versionTag: 'HUD 4350.3 Ch. 7',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Reminder Notice: Your annual recertification is approaching. Please complete and sign your Recert application in the Tenant Portal.',
      fields: [
        { key: 'appointmentPref', label: 'Preferred review method', type: 'select', required: true, options: ['Online Tenant Portal only', 'Phone call follow-up', 'In-person office appointment'] },
      ],
    },
    {
      id: 'FORM-VENDOR-COI',
      code: 'VND-COI/W9',
      title: 'Vendor W-9 & COI Compliance Onboarding Packet',
      category: 'Maintenance & Vendor',
      sourceModule: 'Maintenance & SLA',
      programs: ['All Programs'],
      description:
        'Required contractor tax (W-9) and Certificate of Insurance (COI) packet before work-order dispatch is unlocked.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'Ops Std',
      fileName: null,
      sizeBytes: 0,
      contentPreview: 'Vendor W-9, License, and Certificate of Insurance (COI) Verification Form.',
      fields: [],
    },
    {
      id: 'FORM-NSPIRE-CHK',
      code: 'NSPIRE-CHK',
      title: 'REAC / NSPIRE Pre-Audit Inspection Checklist',
      category: 'Maintenance & Vendor',
      sourceModule: 'Maintenance & SLA',
      programs: ['Section 8 (S8)', 'HUD 4350.3', 'LIHTC'],
      description:
        'Life-safety (LT) and severe non-life-threatening (SNLT) pre-inspection checklist used by field technicians.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'HUD NSPIRE',
      fileName: null,
      sizeBytes: 0,
      contentPreview: 'HUD NSPIRE / REAC Unit & Mechanical Readiness Inspection Checklist.',
      fields: [],
    },
    {
      id: 'FORM-HUD-50059A',
      code: 'HUD-50059-A',
      title: 'HUD Form 50059-A — Gross Rent Change / Utility Reimbursement',
      category: 'HUD / TRACS',
      sourceModule: 'HUD 4350.3 Ch. 7-17 & 9-8.C',
      programs: ['Section 8 (S8)', 'HUD 4350.3'],
      description:
        'Owner’s Certification used for gross rent changes, contract rent adjustments, and utility allowance updates. Tenant signature required within 60 calendar days of implementation when tenant rent or UA reimbursement changes.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['notice', 'manual'],
      status: 'ACTIVE',
      versionTag: 'HUD 4350.3 REV-1 CHG-4',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'HUD Form 50059-A serves as an addendum to the lease identifying revised gross rent, tenant rent, and utility reimbursement. Obtain signatures within 60 days per Paragraph 9-8.C.',
      fields: [
        { key: 'effectiveDate', label: 'Gross rent change effective date', type: 'date', required: true },
        { key: 'revisedTenantRent', label: 'Revised tenant rent ($)', type: 'number', required: true },
        { key: 'revisedUtilityAllowance', label: 'Revised utility allowance ($)', type: 'number', required: true },
      ],
    },
    {
      id: 'FORM-CHFA-PREHOTMA-ASSET',
      code: 'CHFA-AST-PH',
      title: 'Pre-HOTMA: Asset Certification (formerly Resident Statement of Assets)',
      category: 'LIHTC / CHFA',
      sourceModule: 'CHFA Pre-HOTMA Documents',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'CHFA Pre-HOTMA sworn declaration of household net assets and actual/imputed income (used for Pre-HOTMA certifications under the $5,000 self-certification threshold and legacy 0.06% passbook rule).',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert'],
      status: 'ACTIVE',
      versionTag: 'CHFA Pre-HOTMA',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Source: https://www.chfainfo.com/rental-housing/asset-management/pre-hotma-documents\n\nCHFA Pre-HOTMA Asset Certification. Declares checking/savings, CDs, cash on hand, real estate, and assets disposed of for less than fair market value within the past 2 years.',
      notes: 'Referenced from CHFA Pre-HOTMA Asset Management Documents. Upload official CHFA PDF to replace template preview.',
      fields: [
        { key: 'totalCashValue', label: 'Total cash value of all household assets ($)', type: 'number', required: true },
        { key: 'totalAnnualAssetIncome', label: 'Total actual annual income from assets ($)', type: 'number', required: true },
        { key: 'disposedAssetsPast2Yrs', label: 'Assets disposed of for less than FMV in past 2 years?', type: 'select', required: true, options: ['No', 'Yes — list amount and date'] },
      ],
    },
    {
      id: 'FORM-CHFA-PREHOTMA-CERTQ',
      code: 'CHFA-CQ-PH',
      title: 'Pre-HOTMA: Certification Questionnaire (Household & Student)',
      category: 'LIHTC / CHFA',
      sourceModule: 'CHFA Pre-HOTMA Documents',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'CHFA Pre-HOTMA Certification Questionnaire capturing household composition, income sources, regular gifts/contributions, alimony, child support, assets, and IRC §42 student status (also available in Large Font).',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in', 'annual_recert'],
      status: 'ACTIVE',
      versionTag: 'CHFA Pre-HOTMA',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Source: https://www.chfainfo.com/rental-housing/asset-management/pre-hotma-documents\n\nCHFA Pre-HOTMA Certification Questionnaire (Standard & Large Font). Completed by each adult household member at move-in and annual recertification.',
      notes: 'Covers employment, self-employment, unearned benefits, recurring gifts, child support, alimony, and full-time student checks.',
      fields: [
        { key: 'allIncomeDisclosed', label: 'Have all earned, unearned & recurring gift sources been listed?', type: 'checkbox', required: true },
        { key: 'fullTimeStudent', label: 'Are you currently or expecting to be a full-time student?', type: 'select', required: true, options: ['No', 'Yes — attach exemption proof'] },
      ],
    },
    {
      id: 'FORM-CHFA-PREHOTMA-CS',
      code: 'CHFA-CS-PH',
      title: 'Pre-HOTMA: Child Support / Alimony Affidavit',
      category: 'LIHTC / CHFA',
      sourceModule: 'CHFA Pre-HOTMA Documents',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'CHFA Pre-HOTMA sworn affidavit documenting court-ordered entitlement and actual received amounts for child support and alimony (note: combined into Child Support & Alimony Affidavit under HOTMA).',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert', 'interim_recert'],
      status: 'ACTIVE',
      versionTag: 'CHFA Pre-HOTMA',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Source: https://www.chfainfo.com/rental-housing/asset-management/pre-hotma-documents\n\nCHFA Pre-HOTMA Child Support Affidavit documenting entitlement status, agency enforcement, and actual monthly payments received.',
      fields: [
        { key: 'courtOrderedMonthly', label: 'Court-ordered monthly amount ($)', type: 'number', required: true },
        { key: 'actualReceivedMonthly', label: 'Actual monthly amount received ($)', type: 'number', required: true },
        { key: 'paymentMethod', label: 'Payment status / enforcement', type: 'select', required: true, options: ['Receiving full amount', 'Partial / irregular (attach printout)', 'None received — pursuing collection', 'No court order'] },
      ],
    },
    {
      id: 'FORM-CHFA-PREHOTMA-APP',
      code: 'CHFA-APP-PH',
      title: 'Pre-HOTMA: Move-in Application (LIHTC / CHFA Loan)',
      category: 'Leasing & Intake',
      sourceModule: 'CHFA Pre-HOTMA Documents',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'CHFA Pre-HOTMA Move-In Rental Application capturing household members, anticipated annual income, assets, prior rental history, and program disclosures.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in'],
      status: 'ACTIVE',
      versionTag: 'CHFA Pre-HOTMA',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Source: https://www.chfainfo.com/rental-housing/asset-management/pre-hotma-documents\n\nCHFA Pre-HOTMA Move-in Application for Housing Tax Credit (HTC) and Multifamily Loan Program developments.',
      fields: [
        { key: 'applicantHouseholdSize', label: 'Total household size', type: 'number', required: true },
        { key: 'anticipatedIncome', label: 'Anticipated annual gross income ($)', type: 'number', required: true },
        { key: 'requestedMoveInDate', label: 'Requested move-in date', type: 'date', required: true },
      ],
    },
    {
      id: 'FORM-CHFA-PREHOTMA-CHK',
      code: 'CHFA-CHK-PH',
      title: 'Pre-HOTMA: LIHTC & Multifamily Loan File Requirements Checklist',
      category: 'LIHTC / CHFA',
      sourceModule: 'CHFA Pre-HOTMA Documents',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'Official CHFA Pre-HOTMA file audit checklist verifying application, questionnaires, third-party verifications (≤ 120 days), TIC, student certification, lease, and required addenda.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'CHFA Pre-HOTMA',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Source: https://www.chfainfo.com/rental-housing/asset-management/pre-hotma-documents\n\nCHFA Pre-HOTMA File Requirements Checklist for Housing Tax Credit (IRS §42) and Multifamily Loan Program compliance audits.',
      fields: [],
    },
    {
      id: 'FORM-CHFA-VOE',
      code: 'CHFA-VOE',
      title: 'CHFA Verification of Employment (VOE)',
      category: 'LIHTC / CHFA',
      sourceModule: 'CHFA Asset Management',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'Standardized third-party employer verification capturing base pay, frequency, overtime, bonuses, tips, commissions, and anticipated raises.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert', 'interim_recert'],
      status: 'ACTIVE',
      versionTag: 'CHFA Pre-HOTMA / HOTMA',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'CHFA Verification of Employment (VOE). Authorized by employee for direct third-party verification by management. Valid for 120 calendar days from effective date.',
      fields: [
        { key: 'employerContact', label: 'Employer name & payroll contact', type: 'text', required: true },
        { key: 'releaseAuthorized', label: 'I authorize release of employment and wage information', type: 'checkbox', required: true },
      ],
    },
    {
      id: 'FORM-CHFA-VOA',
      code: 'CHFA-VOA',
      title: 'CHFA Verification of Assets (VOA)',
      category: 'LIHTC / CHFA',
      sourceModule: 'CHFA Asset Management',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'Direct third-party financial institution verification confirming account balances, 6-month average checking balance (Pre-HOTMA), open dates, and interest/dividend rates.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert'],
      status: 'ACTIVE',
      versionTag: 'CHFA Pre-HOTMA / HOTMA',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'CHFA Verification of Assets (VOA). Required when net family assets exceed the self-certification threshold ($5,000 Pre-HOTMA; $52,787 CY2026 / $54,898 CY2027 HOTMA).',
      fields: [
        { key: 'institutionName', label: 'Bank / financial institution name', type: 'text', required: true },
        { key: 'releaseAuthorized', label: 'I authorize release of account balance and interest rate details', type: 'checkbox', required: true },
      ],
    },
    {
      id: 'FORM-CHFA-SELFEMP',
      code: 'CHFA-SE-PL',
      title: 'Certification of Income for Self-Employed Persons & P&L Statement',
      category: 'LIHTC / CHFA',
      sourceModule: 'CHFA Pre-HOTMA Documents',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'Self-employment income certification and current Profit & Loss statement paired with prior-year federal income tax return (Schedule C).',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert', 'interim_recert'],
      status: 'ACTIVE',
      versionTag: 'CHFA Pre-HOTMA / HOTMA',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'CHFA Certification of Income for Self-Employed Persons and Profit & Loss Statement. Attach most recent IRS Form 1040 / Schedule C and year-to-date P&L.',
      fields: [
        { key: 'businessName', label: 'Business / trade name', type: 'text', required: true },
        { key: 'estimatedNetAnnual', label: 'Anticipated annual net business income ($)', type: 'number', required: true },
      ],
    },
    {
      id: 'FORM-CHFA-ZEROINC',
      code: 'CHFA-ZERO',
      title: 'CHFA Zero- / Extremely Low-Income Household Questionnaire',
      category: 'LIHTC / CHFA',
      sourceModule: 'CHFA Asset Management',
      programs: ['LIHTC', 'CHFA', 'HOME'],
      description:
        'Sworn household questionnaire completed when an adult reports zero or extremely low income, documenting how basic living expenses and recurring gifts are paid.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert', 'interim_recert'],
      status: 'ACTIVE',
      versionTag: 'CHFA Std',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'CHFA Zero-/Extremely Low-Income Household Questionnaire. Discloses rent, utilities, food, phone, transportation, and any informal recurring support from family, friends, or agencies.',
      fields: [
        { key: 'livingExpenseMethod', label: 'How are basic monthly living expenses paid?', type: 'textarea', required: true, placeholder: 'Explain savings, assistance programs, family/friends support, etc.' },
        { key: 'recurringSupportMonthly', label: 'Total recurring monthly cash/bill gifts ($)', type: 'number', required: true },
      ],
    },
    {
      id: 'FORM-HUD-90105A',
      code: 'HUD-90105a',
      title: 'Model Lease for Subsidized Programs (PBRA / HOTMA)',
      category: 'HUD / TRACS',
      sourceModule: 'HUD.gov Multifamily & PBRA',
      programs: ['Section 8 (S8)', 'HUD 4350.3'],
      description:
        'Official HUD Model Lease for Subsidized Programs (202/8, PBRA, PAC). Updated for HOTMA alignment with full transition deadline January 1, 2028.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in', 'unit_transfer'],
      status: 'ACTIVE',
      versionTag: 'HUD.gov · HOTMA Transition',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'HUD Form 90105a — Model Lease for Subsidized Programs. Includes rent determination, recertification duties, termination clauses, and lease attachments (HUD-50059 / 50059-A, House Rules, VAWA).',
      fields: [
        { key: 'leaseStartDate', label: 'Lease effective date', type: 'date', required: true },
        { key: 'monthlyTenantRent', label: 'Initial monthly tenant rent ($)', type: 'number', required: true },
      ],
    },
    {
      id: 'FORM-HUD-9834',
      code: 'HUD-9834',
      title: 'Management and Occupancy Review (MOR) Checklist',
      category: 'HUD / TRACS',
      sourceModule: 'HUD.gov Multifamily & PBRA',
      programs: ['Section 8 (S8)', 'HUD 4350.3'],
      description:
        'Official HUD/PBCA review checklist evaluating leasing, tenant files (50059 / 9887), maintenance, NSPIRE, financial controls, and fair housing marketing.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'HUD.gov MOR',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-9834 — Management Review for Multifamily Housing Projects used by HUD and Performance-Based Contract Administrators (PBCAs).',
      fields: [],
    },
    {
      id: 'FORM-HUD-52670',
      code: 'HUD-52670',
      title: 'Housing Owner’s Certification & HAP Voucher Application',
      category: 'HUD / TRACS',
      sourceModule: 'HUD.gov Project-Based Section 8',
      programs: ['Section 8 (S8)', 'HUD 4350.3'],
      description:
        'Monthly Project-Based Section 8 owner certification submitted with TRACS MAT30 voucher batches to request HAP subsidy disbursements.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'OMB 2502-0182',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-52670 — Housing Owner’s Certification and Application for Housing Assistance Payments (PBRA monthly voucher transmittal).',
      fields: [],
    },
    {
      id: 'FORM-HUD-52670A',
      code: 'HUD-52670-A',
      title: 'Schedule of Tenant Assistance Payments Due',
      category: 'HUD / TRACS',
      sourceModule: 'HUD.gov Project-Based Section 8',
      programs: ['Section 8 (S8)', 'HUD 4350.3'],
      description:
        'Line-item tenant subsidy schedule accompanying Form HUD-52670; copies of signed HUD-50059 must reconcile to every unit claimed (4350.3 ¶9-12.B.3).',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'HUD.gov TRACS',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-52670-A — Schedule of Tenant Assistance Payments Due. Supports special claims, vacancy loss, and regular monthly HAP adjustments.',
      fields: [],
    },
    {
      id: 'FORM-HUD-935-2A',
      code: 'HUD-935.2A',
      title: 'Affirmative Fair Housing Marketing Plan (AFHMP) — Multifamily',
      category: 'VAWA & Fair Housing',
      sourceModule: 'HUD.gov Multifamily Housing',
      programs: ['Section 8 (S8)', 'LIHTC', 'HOME', 'HUD 4350.3'],
      description:
        'Required marketing plan documenting outreach to demographic groups least likely to apply (reviewed every 5 years per HUD 4350.3 Ch. 4).',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'OMB 2529-0013',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-935.2A — Affirmative Fair Housing Marketing Plan (AFHMP) for Multifamily Housing.',
      fields: [],
    },
    {
      id: 'FORM-HUD-50058',
      code: 'HUD-50058',
      title: 'Family Report (Public Housing & HCV)',
      category: 'Public Housing / HCV',
      sourceModule: 'HUD.gov PIH (24 CFR 960 / 982)',
      programs: ['Public Housing (PIH)'],
      description:
        'Core PIH family data, income, and rent calculation report transmitted electronically by PHAs to IMS-PIC / PIC-NG.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in', 'annual_recert', 'interim_recert'],
      status: 'ACTIVE',
      versionTag: 'HUD.gov PIH',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-50058 — Family Report for Public Housing and Housing Choice Voucher (Section 8) programs.',
      fields: [
        { key: 'effectiveDate', label: 'Action effective date', type: 'date', required: true },
        { key: 'actionType', label: 'HUD-50058 Action Type', type: 'select', required: true, options: ['1 - New Admission', '2 - Annual Reexamination', '3 - Interim Reexamination', '4 - Portability Move-in', '6 - End Participation'] },
      ],
    },
    {
      id: 'FORM-HUD-9886A',
      code: 'HUD-9886-A',
      title: 'Authorization for Release of Information / Privacy Act Notice (PIH)',
      category: 'Public Housing / HCV',
      sourceModule: 'HUD.gov PIH (24 CFR 960 / 982)',
      programs: ['Public Housing (PIH)'],
      description:
        'Required release authorization signed by adult Public Housing & HCV household members permitting income/benefit verification.',
      requiresTenantSignature: true,
      requiresManagerSignature: false,
      triggers: ['move_in', 'annual_recert'],
      status: 'ACTIVE',
      versionTag: 'HUD.gov HOTMA PIH',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-9886-A — Authorization for the Release of Information / Privacy Act Notice (Public Housing & HCV).',
      fields: [
        { key: 'adultMembers', label: 'Adult household members consenting (18+)', type: 'text', required: true },
        { key: 'consentAck', label: 'I authorize PHA/HUD income and benefit verification', type: 'checkbox', required: true },
      ],
    },
    {
      id: 'FORM-HUD-52641',
      code: 'HUD-52641',
      title: 'HCV HAP Contract & Tenancy Addendum',
      category: 'Public Housing / HCV',
      sourceModule: 'HUD.gov PIH (24 CFR 982)',
      programs: ['Public Housing (PIH)'],
      description:
        'Housing Assistance Payments contract executed between the PHA and landlord with mandatory Part C Tenancy Addendum.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in'],
      status: 'ACTIVE',
      versionTag: 'OMB 2577-0169',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-52641 — Housing Assistance Payments Contract (Section 8 Tenant-Based Assistance HCV Program) & Tenancy Addendum.',
      fields: [
        { key: 'contractRent', label: 'Approved contract rent ($)', type: 'number', required: true },
      ],
    },
    {
      id: 'FORM-HUD-52646',
      code: 'HUD-52646',
      title: 'Housing Choice Voucher (Section 8 Tenant-Based)',
      category: 'Public Housing / HCV',
      sourceModule: 'HUD.gov PIH (24 CFR 982)',
      programs: ['Public Housing (PIH)'],
      description:
        'Official voucher authorizing an eligible household to locate qualifying rental housing and detailing voucher term and family obligations.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in'],
      status: 'ACTIVE',
      versionTag: 'OMB 2577-0169',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-52646 — Housing Choice Voucher Program Voucher & Statement of Family Obligations.',
      fields: [
        { key: 'voucherBedrooms', label: 'Voucher bedroom size', type: 'select', required: true, options: ['0 BR', '1 BR', '2 BR', '3 BR', '4 BR'] },
        { key: 'expirationDate', label: 'Voucher expiration date', type: 'date', required: true },
      ],
    },
    {
      id: 'FORM-HUD-52517',
      code: 'HUD-52517',
      title: 'Request for Tenancy Approval (RTA — HCV)',
      category: 'Public Housing / HCV',
      sourceModule: 'HUD.gov PIH (24 CFR 982)',
      programs: ['Public Housing (PIH)'],
      description:
        'Joint landlord/tenant submission initiating rent reasonableness review and NSPIRE unit inspection for a prospective HCV unit.',
      requiresTenantSignature: true,
      requiresManagerSignature: true,
      triggers: ['move_in'],
      status: 'ACTIVE',
      versionTag: 'OMB 2577-0169',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-52517 — Request for Tenancy Approval (RTA), Housing Choice Voucher Program.',
      fields: [
        { key: 'proposedUnitAddress', label: 'Proposed unit street address & apt #', type: 'text', required: true },
        { key: 'proposedRent', label: 'Proposed monthly rent ($)', type: 'number', required: true },
      ],
    },
    {
      id: 'FORM-HUD-52737',
      code: 'HUD-52737',
      title: 'Indian Housing Plan / Annual Performance Report (IHP/APR)',
      category: 'Indian Housing (ONAP)',
      sourceModule: 'HUD.gov ONAP / NAHASDA (24 CFR 1000)',
      programs: ['Indian Housing (ONAP)'],
      description:
        'Combined NAHASDA / IHBG planning and performance report submitted by Tribes and TDHEs (replaced legacy HUD-52735 and HUD-52735-AS).',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'OMB 2577-0218 · GEMS',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-52737 — Indian Housing Plan / Annual Performance Report (IHP/APR) under NAHASDA / 24 CFR Part 1000.',
      fields: [],
    },
    {
      id: 'FORM-HUD-52736A',
      code: 'HUD-52736-A',
      title: 'Depository Agreement — Accounts (IHBG / Title VI)',
      category: 'Indian Housing (ONAP)',
      sourceModule: 'HUD.gov ONAP / NAHASDA (24 CFR 1000)',
      programs: ['Indian Housing (ONAP)'],
      description:
        'Standard HUD depository agreement governing bank custody of Indian Housing Block Grant (IHBG) and Title VI loan guarantee funds.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'ONAP 24 CFR 1000',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-52736-A — Depository Agreement (Accounts) for NAHASDA / IHBG recipients.',
      fields: [],
    },
    {
      id: 'FORM-HUD-52736B',
      code: 'HUD-52736-B',
      title: 'Depository Agreement — Broker / Dealers (IHBG)',
      category: 'Indian Housing (ONAP)',
      sourceModule: 'HUD.gov ONAP / NAHASDA (24 CFR 1000)',
      programs: ['Indian Housing (ONAP)'],
      description:
        'Standard HUD broker/dealer agreement for investment accounts holding authorized IHBG funds under 24 CFR Part 1000.',
      requiresTenantSignature: false,
      requiresManagerSignature: true,
      triggers: ['manual'],
      status: 'ACTIVE',
      versionTag: 'ONAP 24 CFR 1000',
      fileName: null,
      sizeBytes: 0,
      contentPreview:
        'Form HUD-52736-B — Depository Agreement (Broker/Dealers) for NAHASDA / IHBG investment accounts.',
      fields: [],
    },
  ];
}

function createInitialPackets(): TenantFormPacket[] {
  const now = new Date().toISOString();
  return [
    {
      packetId: 'PKT-RECERT-2027-01',
      formId: 'FORM-RECERT',
      formCode: 'RECERT',
      formTitle: 'Recert (Annual & Interim Recertification Application)',
      category: 'Recertification',
      trigger: 'annual_recert',
      tenantEmail: 'hustonpedro76@gmail.com',
      tenantName: 'Pedro Guerrero',
      unitNumber: '204B',
      propertyName: 'Harborview Apartments',
      dueDate: '2027-01-25',
      sentByAgent: 'Davi Recertification Agent',
      agentReason:
        'Annual recertification cycle opened (due 01/25/2027). Please refill and electronically sign your Recert application.',
      sentAt: now,
      status: 'SENT_TO_TENANT',
      fieldValues: {},
      tenantConsentAccepted: false,
      sha256Hash: '8a1c3f49d20e56b7a4c189f032b6e1d74a98c0f2e3b16d4a7c89e01234f56789',
    },
    {
      packetId: 'PKT-9887-2027-01',
      formId: 'FORM-HUD-9887',
      formCode: 'HUD-9887 / 9887-A',
      formTitle: 'Notice & Consent for Release of Information',
      category: 'HUD / TRACS',
      trigger: 'annual_recert',
      tenantEmail: 'hustonpedro76@gmail.com',
      tenantName: 'Pedro Guerrero',
      unitNumber: '204B',
      propertyName: 'Harborview Apartments',
      dueDate: '2027-01-25',
      sentByAgent: 'Davi Compliance Agent',
      agentReason:
        'Required authorization accompanying your annual Recert packet for income verification.',
      sentAt: now,
      status: 'SENT_TO_TENANT',
      fieldValues: {},
      tenantConsentAccepted: false,
      sha256Hash: '4b9f21d0c38a7e65f1290b4c8d3e2a7f90c1b5d4e6f7a8b9c0d1e2f3a4b5c6d7',
    },
  ];
}

function createInitialSnapshot(): FormsLibrarySnapshot {
  return {
    templates: createInitialFormTemplates(),
    packets: createInitialPackets(),
    updatedAt: new Date().toISOString(),
  };
}

const listeners = new Set<(snap: FormsLibrarySnapshot) => void>();

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function mergeInitialFormTemplates(existing: FormTemplate[]): FormTemplate[] {
  const existingIds = new Set(existing.map((t) => t.id));
  const missing = createInitialFormTemplates().filter((t) => !existingIds.has(t.id));
  if (missing.length === 0) return existing;
  return [...existing, ...missing];
}

export function loadFormsLibraryStore(): FormsLibrarySnapshot {
  if (!canUseStorage()) return createInitialSnapshot();
  try {
    const raw = window.localStorage.getItem(FORMS_LIBRARY_STORAGE_KEY);
    if (!raw) return createInitialSnapshot();
    const parsed = JSON.parse(raw) as Partial<FormsLibrarySnapshot>;
    if (!Array.isArray(parsed.templates)) return createInitialSnapshot();
    return {
      templates: mergeInitialFormTemplates(parsed.templates),
      packets: Array.isArray(parsed.packets) ? parsed.packets : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createInitialSnapshot();
  }
}

function persistFormsLibraryStore(snapshot: FormsLibrarySnapshot): void {
  const next: FormsLibrarySnapshot = {
    ...snapshot,
    updatedAt: new Date().toISOString(),
  };
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(FORMS_LIBRARY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  listeners.forEach((cb) => cb(next));
}

export function subscribeFormsLibraryStore(
  listener: (snap: FormsLibrarySnapshot) => void
): () => void {
  listeners.add(listener);
  listener(loadFormsLibraryStore());
  return () => {
    listeners.delete(listener);
  };
}

export function selectFormsForTrigger(
  trigger: FormDispatchTrigger,
  templates: FormTemplate[]
): FormTemplate[] {
  return templates.filter(
    (t) => t.requiresTenantSignature && t.triggers.includes(trigger)
  );
}

export async function dispatchFormsPacketToTenant(params: {
  formIds: string[];
  trigger: FormDispatchTrigger;
  tenantEmail: string;
  tenantName: string;
  unitNumber: string;
  propertyName: string;
  dueDate: string;
  sentByAgent: string;
  agentReason: string;
}): Promise<TenantFormPacket[]> {
  const current = loadFormsLibraryStore();
  const now = new Date().toISOString();
  const created: TenantFormPacket[] = [];

  for (const formId of params.formIds) {
    const tpl = current.templates.find((t) => t.id === formId);
    if (!tpl) continue;
    const base = {
      packetId: `PKT-${tpl.code.replace(/[^A-Z0-9]/gi, '').slice(0, 6)}-${Date.now().toString(36).toUpperCase().slice(-4)}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`,
      formId: tpl.id,
      formCode: tpl.code,
      formTitle: tpl.title,
      category: tpl.category,
      trigger: params.trigger,
      tenantEmail: params.tenantEmail.trim().toLowerCase(),
      tenantName: params.tenantName.trim(),
      unitNumber: params.unitNumber.trim(),
      propertyName: params.propertyName.trim(),
      dueDate: params.dueDate,
      sentByAgent: params.sentByAgent,
      agentReason: params.agentReason.trim(),
      sentAt: now,
      status: 'SENT_TO_TENANT' as const,
      fieldValues: {},
      tenantConsentAccepted: false,
    };
    const sha256Hash = await sha256Hex(base);
    created.push({ ...base, sha256Hash });
  }

  if (created.length > 0) {
    persistFormsLibraryStore({
      ...current,
      packets: [...created, ...current.packets],
    });
  }
  return created;
}

export async function submitTenantFormSignature(params: {
  packetId: string;
  fieldValues: Record<string, string>;
  signatureName: string;
  consentAccepted: boolean;
}): Promise<TenantFormPacket | null> {
  if (!params.consentAccepted || !params.signatureName.trim()) {
    return null;
  }
  const current = loadFormsLibraryStore();
  const target = current.packets.find((p) => p.packetId === params.packetId);
  if (!target) return null;
  const now = new Date().toISOString();
  const nextHash = await sha256Hex({
    packetId: target.packetId,
    fieldValues: params.fieldValues,
    signatureName: params.signatureName.trim(),
    signedAt: now,
  });

  const updated: TenantFormPacket = {
    ...target,
    fieldValues: { ...params.fieldValues },
    tenantSignatureName: params.signatureName.trim(),
    tenantSignedAt: now,
    tenantConsentAccepted: true,
    status: 'TENANT_SIGNED',
    sha256Hash: nextHash,
  };

  persistFormsLibraryStore({
    ...current,
    packets: current.packets.map((p) => (p.packetId === params.packetId ? updated : p)),
  });
  return updated;
}

export async function countersignFormPacket(params: {
  packetId: string;
  managerName: string;
}): Promise<TenantFormPacket | null> {
  const current = loadFormsLibraryStore();
  const target = current.packets.find((p) => p.packetId === params.packetId);
  if (!target) return null;
  const now = new Date().toISOString();
  const nextHash = await sha256Hex({
    ...target,
    managerName: params.managerName.trim(),
    countersignedAt: now,
  });

  const updated: TenantFormPacket = {
    ...target,
    managerSignatureName: params.managerName.trim(),
    managerCountersignedAt: now,
    status: 'COUNTERSIGNED',
    sha256Hash: nextHash,
  };

  persistFormsLibraryStore({
    ...current,
    packets: current.packets.map((p) => (p.packetId === params.packetId ? updated : p)),
  });
  return updated;
}

export function attachTemplateSourceFile(params: {
  formId: string;
  fileName: string;
  sizeBytes: number;
  contentPreview: string;
  versionTag?: string;
}): FormsLibrarySnapshot {
  const current = loadFormsLibraryStore();
  const now = new Date().toISOString();
  const next: FormsLibrarySnapshot = {
    ...current,
    templates: current.templates.map((t) =>
      t.id === params.formId
        ? {
            ...t,
            fileName: params.fileName,
            sizeBytes: params.sizeBytes,
            contentPreview: params.contentPreview,
            uploadedAt: now,
            versionTag: params.versionTag || `Uploaded ${now.slice(0, 10)}`,
            status: 'ACTIVE',
          }
        : t
    ),
  };
  persistFormsLibraryStore(next);
  return next;
}

export function resetFormsLibraryStore(): FormsLibrarySnapshot {
  const snap = createInitialSnapshot();
  persistFormsLibraryStore(snap);
  return snap;
}
