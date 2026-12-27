import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createBundledMasterRagDocuments,
  createPlaceholderRagDocuments,
  evaluateComplianceGateSubmission,
  GATE_RULE_DEFINITIONS,
} from './masterRagLibrary.ts';

test('Master RAG placeholder seed covers all 7 compliance gate rule codes', () => {
  const docs = createPlaceholderRagDocuments();
  const seededCodes = new Set(docs.flatMap((d) => d.ruleCodes));
  for (const def of GATE_RULE_DEFINITIONS) {
    assert.ok(seededCodes.has(def.code), `Missing placeholder RAG doc for rule ${def.code}`);
  }
  assert.equal(docs.length, 7);
});

test('Compliance Gate flags missing docs, missing signatures, overdue date, income mismatch, and low AI confidence', () => {
  const docs = createPlaceholderRagDocuments();
  const result = evaluateComplianceGateSubmission(
    {
      fileId: 'FILE-TEST-01',
      program: 'Section 8 (S8)',
      certification: 'annual',
      dueDate: '2026-12-01',
      submittedDate: '2026-12-10',
      documentsPresent: {
        paystub: true,
        consent: true,
        application: false,
        tic: false,
        vawa_5380: false,
        vawa_5382: false,
        lease: false,
        bank_statement: false,
      },
      signatures: {
        head_of_household: false,
        manager: true,
        co_applicant: false,
        dates_present: true,
      },
      householdSize: 2,
      enteredIncome: 42000,
      sourceDocIncome: 43200,
      extractionConfidence: 68,
      formVersion: 'HUD-50059 (Rev. 2021)',
    },
    docs
  );

  const byCode = new Map(result.results.map((r) => [r.code, r]));
  assert.equal(result.overallStatus, 'FAIL');
  assert.equal(byCode.get('DOCS-REQ')?.status, 'FAIL');
  assert.equal(byCode.get('SIG-REQ')?.status, 'FAIL');
  assert.equal(byCode.get('FORM-VER')?.status, 'FAIL');
  assert.equal(byCode.get('TIMELY')?.status, 'FAIL');
  assert.equal(byCode.get('INC-MATCH')?.status, 'FAIL');
  assert.equal(byCode.get('AI-CONF')?.status, 'FAIL');
});

test('Compliance Gate passes cleanly once source docs are verified and submission meets all rules', () => {
  const docs = createPlaceholderRagDocuments().map((d) => ({
    ...d,
    status: 'verified' as const,
    fileName: `${d.id}.md`,
  }));

  const result = evaluateComplianceGateSubmission(
    {
      fileId: 'FILE-PASS-01',
      program: 'Section 8 (S8)',
      certification: 'annual',
      dueDate: '2027-02-20',
      submittedDate: '2027-01-15',
      documentsPresent: {
        paystub: true,
        consent: true,
        application: true,
        tic: true,
        vawa_5380: true,
        vawa_5382: true,
        lease: true,
        bank_statement: true,
      },
      signatures: {
        head_of_household: true,
        manager: true,
        co_applicant: false,
        dates_present: true,
      },
      householdSize: 2,
      enteredIncome: 42000,
      sourceDocIncome: 42050,
      extractionConfidence: 96,
      formVersion: 'HUD-50059 (Rev. 2025)',
    },
    docs
  );

  assert.equal(result.overallStatus, 'PASS');
  assert.equal(result.failCount, 0);
  assert.equal(result.warningCount, 0);
  assert.equal(result.passCount, 7);
});

test('Bundled Master RAG Library stores all 5 uploaded authoritative files plus CHFA & HUD.gov guidance as verified sources', () => {
  const bundled = createBundledMasterRagDocuments();
  assert.equal(bundled.length, 9);
  for (const doc of bundled) {
    assert.equal(doc.status, 'verified');
    assert.equal(doc.active, true);
    assert.equal(doc.isBundledMaster, true);
    assert.ok(doc.assetPath || doc.externalUrl, `Expected assetPath or externalUrl on ${doc.id}`);
  }

  const withAssets = bundled.filter((d) => Boolean(d.assetPath));
  assert.equal(withAssets.length, 5);
  for (const doc of withAssets) {
    assert.ok(doc.assetPath?.startsWith('/assets/aistudio/'));
    assert.ok(doc.sizeBytes > 0);
  }

  const chfa = bundled.find((d) => d.id === 'RAG-CHFA-PREHOTMA');
  assert.ok(chfa);
  assert.equal(chfa.program, 'CHFA');
  assert.equal(
    chfa.externalUrl,
    'https://www.chfainfo.com/rental-housing/asset-management/pre-hotma-documents'
  );
  assert.ok(bundled.some((d) => d.id === 'RAG-HUD-PBRA-HOTMA'));
  assert.ok(bundled.some((d) => d.id === 'RAG-HUD-PUBLIC-HOUSING'));
  assert.ok(bundled.some((d) => d.id === 'RAG-HUD-INDIAN-HOUSING'));
});
