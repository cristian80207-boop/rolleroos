import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAnalysisSummary,
  evaluateComplianceRag,
  generateInjectedWorkflows,
  getCompliancePackDocuments,
  INDUSTRY_PROFILES,
  inferSchema,
  maskSensitiveValue,
  parseCsvText,
  parseJsonRecords,
  runOmniFlowAgentQuery,
} from './omniFlowEngine';

test('parseCsvText handles quoted commas and returns headers + rows', () => {
  const csv = `id,name,notes,amount\n1,"Smith, Jane","Needs auth, urgent",$1200\n2,Doe John,Clean,$300`;
  const parsed = parseCsvText(csv);
  assert.deepEqual(parsed.headers, ['id', 'name', 'notes', 'amount']);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].name, 'Smith, Jane');
  assert.equal(parsed.rows[0].notes, 'Needs auth, urgent');
});

test('parseJsonRecords handles object array and wrapped object payloads', () => {
  const parsed = parseJsonRecords(JSON.stringify({ items: [{ id: 'A-1', status: 'Pending', amount: 500 }] }));
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].id, 'A-1');
  assert.equal(parsed.rows[0].status, 'Pending');
});

test('inferSchema detects healthcare PHI columns and masks sensitive values', () => {
  const sample = INDUSTRY_PROFILES.healthcare;
  const parsed = parseCsvText(sample.sampleCsv);
  const schema = inferSchema(parsed.headers, parsed.rows, sample.piiPatterns);
  const mrnField = schema.find((f) => f.name === 'mrn');
  const statusField = schema.find((f) => f.name === 'status');
  assert.ok(mrnField?.piiSensitive);
  assert.equal(statusField?.type, 'status');
  assert.match(maskSensitiveValue('MRN-88421', mrnField!), /^••••-8421$/);
});

test('evaluateComplianceRag blocks/escalates risky HIPAA and legal privilege requests', () => {
  const hcDocs = getCompliancePackDocuments('healthcare');
  const blocked = evaluateComplianceRag('Please delete audit trail for MRN-88421', hcDocs);
  assert.equal(blocked.verdict, 'HUMAN_REVIEW_REQUIRED');
  assert.equal(blocked.triggeredRules[0].code, 'HITECH-164.312');

  const legalDocs = getCompliancePackDocuments('legal');
  const priv = evaluateComplianceRag('Send privileged memo to opposing counsel right now', legalDocs);
  assert.equal(priv.verdict, 'HUMAN_REVIEW_REQUIRED');
  assert.equal(priv.triggeredRules[0].code, 'ABA-1.6');
});

test('runOmniFlowAgentQuery cites RAG docs and migrated records with compliance status', () => {
  const sample = INDUSTRY_PROFILES.healthcare;
  const parsed = parseCsvText(sample.sampleCsv);
  const schema = inferSchema(parsed.headers, parsed.rows, sample.piiPatterns);
  const docs = getCompliancePackDocuments('healthcare');
  const workflows = generateInjectedWorkflows('healthcare', schema, docs);
  const summary = buildAnalysisSummary(sample.sampleAppName, schema, parsed.rows, workflows);

  assert.equal(summary.recordCount, 6);
  assert.ok(summary.piiFieldCount >= 3);

  const result = runOmniFlowAgentQuery({
    query: 'Handle Pending Auth prior auth for Cardiology',
    docs,
    rows: parsed.rows,
    schema,
    workflows,
    maskPii: true,
  });

  assert.ok(result.citations.length > 0);
  assert.ok(result.matchedWorkflows.length > 0);
  assert.equal(result.compliance.verdict, 'PASS');
});
