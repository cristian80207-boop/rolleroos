# OmniFlow Synthetic Test Client Files

All records in this folder are **100% synthetic/fictional test data** created for testing OmniFlow onboarding, file uploads, PII masking, workflow triage, and compliance RAG guardrails. No real clients, patients, MRNs, or tax IDs are included.

## Included Legacy Client Archives

1. **`alder-vance-law-15yr.csv` / `.json`** — **Alder & Vance LLP** (Est. 2011 · Denver, CO)
   - 120 legal matters spanning 2011–2026
   - Mixes TimeMatters 11, Clio Classic, SharePoint 2013, and Box PDF archives
   - Includes deliberate opposing-party conflicts, Attorney-Client privilege markers, urgent 48h deadlines, overdue WIP, COLTAF trust shortfalls, and blank legacy emails

2. **`front-range-hospital-20yr.csv` / `.json`** — **Front Range Community Medical Center** (Est. 2006 · Aurora/Denver, CO)
   - 150 clinical and billing records spanning 2006–2026
   - Mixes pre-October 2015 **ICD-9 Legacy** paper charts with modern **ICD-10** claims
   - Includes pending 72h prior authorizations, denied appeals, missing physician signatures, overdue discharges, flagged audits, and blank legacy emails

## How to Test Onboarding

1. Open **OmniFlow AI Studio** → **1. Connect & Analyze**.
2. Either click **Upload Client CSV or JSON** and pick one of the files above, **or** use the one-click **Load into OmniFlow** buttons directly inside the studio.
3. Toggle **PII Masking: ON / OFF** in the Mirrored GUI tab to confirm automatic redaction of MRNs, DOBs, emails, tax IDs, and privileged fields.
4. Click any suggested stress-test prompt to verify compliance RAG blocks/escalations in the **RAG & Compliance Vault** and inspect the timestamped trail under **Audit & Export**.
