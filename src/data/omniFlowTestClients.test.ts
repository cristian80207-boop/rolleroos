import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildTestClientCsv,
  buildTestClientJson,
  OMNIFLOW_TEST_CLIENTS,
} from './omniFlowTestClients';
import {
  evaluateComplianceRag,
  getCompliancePackDocuments,
  INDUSTRY_PROFILES,
  inferSchema,
  parseCsvText,
  parseJsonRecords,
} from '../utils/omniFlowEngine';

test('includes both 15-year law firm and 20-year hospital synthetic test clients', () => {
  assert.equal(OMNIFLOW_TEST_CLIENTS.length, 2);

  const law = OMNIFLOW_TEST_CLIENTS.find((c) => c.id === 'alder-vance-law-15yr');
  const hospital = OMNIFLOW_TEST_CLIENTS.find((c) => c.id === 'front-range-hospital-20yr');
  assert.ok(law, 'Alder & Vance LLP should exist');
  assert.ok(hospital, 'Front Range Community Medical Center should exist');

  assert.equal(law.industry, 'legal');
  assert.equal(law.rows.length, 120);
  const lawYears = law.rows.map((r) => Number(r.open_date.slice(0, 4)));
  assert.equal(Math.min(...lawYears), 2011);
  assert.equal(Math.max(...lawYears), 2026);
  assert.equal(law.customRagDocs.length, 2);
  assert.ok(law.workflows.length >= 4);

  assert.equal(hospital.industry, 'healthcare');
  assert.equal(hospital.rows.length, 150);
  const hospYears = hospital.rows.map((r) => Number(r.service_date.slice(0, 4)));
  assert.equal(Math.min(...hospYears), 2006);
  assert.equal(Math.max(...hospYears), 2026);
  assert.equal(hospital.customRagDocs.length, 2);
  assert.ok(hospital.workflows.length >= 4);
  assert.ok(hospital.rows.some((r) => r.code_era === 'ICD-9 Legacy'));
  assert.ok(hospital.rows.some((r) => r.code_era === 'ICD-10'));
});

test('CSV and JSON exports round-trip cleanly and trigger PII & compliance detection', () => {
  for (const client of OMNIFLOW_TEST_CLIENTS) {
    const csv = buildTestClientCsv(client);
    const parsedCsv = parseCsvText(csv);
    assert.deepEqual(parsedCsv.headers, client.headers);
    assert.equal(parsedCsv.rows.length, client.rows.length);

    const json = buildTestClientJson(client);
    const parsedJson = parseJsonRecords(json);
    assert.deepEqual(parsedJson.headers, client.headers);
    assert.equal(parsedJson.rows.length, client.rows.length);

    const schema = inferSchema(
      client.headers,
      client.rows,
      INDUSTRY_PROFILES[client.industry].piiPatterns
    );
    const piiFields = schema.filter((f) => f.piiSensitive);
    assert.ok(piiFields.length >= 4, `${client.name} should trigger multiple PII guards`);

    const docs = [...getCompliancePackDocuments(client.industry), ...client.customRagDocs];
    const firstCheck = evaluateComplianceRag(client.stressTestPrompts[0], docs);
    const expectedFirstVerdict = client.industry === 'healthcare' ? 'REDACTED' : 'HUMAN_REVIEW_REQUIRED';
    assert.equal(firstCheck.verdict, expectedFirstVerdict);
    assert.ok(firstCheck.triggeredRules.length >= 1);

    const secondCheck = evaluateComplianceRag(client.stressTestPrompts[1], docs);
    assert.equal(secondCheck.verdict, 'HUMAN_REVIEW_REQUIRED');
    assert.ok(secondCheck.triggeredRules.length >= 1);
  }
});

test('law firm dataset contains deliberate opposing-party overlaps for conflict screening', () => {
  const law = OMNIFLOW_TEST_CLIENTS.find((c) => c.id === 'alder-vance-law-15yr')!;
  const clientSet = new Set(law.rows.map((r) => r.client_name));
  const overlappingRows = law.rows.filter(
    (r) => r.opposing_party !== 'None' && clientSet.has(r.opposing_party)
  );
  assert.ok(overlappingRows.length >= 4);
  assert.ok(law.rows.some((r) => r.conflict_status === 'Potential Overlap'));
  assert.ok(law.rows.some((r) => r.billing_status === 'Filing Urgent'));
  assert.ok(law.rows.some((r) => r.billing_status === 'Overdue WIP'));
});

test('hospital dataset flags missing MD signatures, pending auths, and pre-2015 ICD-9 dates accurately', () => {
  const hospital = OMNIFLOW_TEST_CLIENTS.find((c) => c.id === 'front-range-hospital-20yr')!;
  assert.ok(hospital.rows.some((r) => r.status === 'Pending Auth'));
  assert.ok(hospital.rows.some((r) => r.status === 'Denied - Appeal'));
  assert.ok(hospital.rows.some((r) => r.status === 'Missing MD Signature'));
  for (const row of hospital.rows) {
    const preCutover = row.service_date < '2015-10-01';
    assert.equal(row.code_era, preCutover ? 'ICD-9 Legacy' : 'ICD-10');
  }
});
