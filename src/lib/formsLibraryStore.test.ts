import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialFormTemplates,
  dispatchFormsPacketToTenant,
  selectFormsForTrigger,
  submitTenantFormSignature,
} from './formsLibraryStore.ts';

test('Forms Library includes all 41 gathered forms (Recert, CHFA Pre-HOTMA, HUD PBRA, Public Housing & Indian Housing)', () => {
  const templates = createInitialFormTemplates();
  assert.equal(templates.length, 41);
  assert.ok(templates.some((t) => t.id === 'FORM-HUD-50059A'));
  assert.ok(templates.some((t) => t.id === 'FORM-CHFA-PREHOTMA-ASSET'));
  assert.ok(templates.some((t) => t.id === 'FORM-CHFA-PREHOTMA-CERTQ'));
  assert.ok(templates.some((t) => t.id === 'FORM-CHFA-PREHOTMA-CS'));
  assert.ok(templates.some((t) => t.id === 'FORM-CHFA-PREHOTMA-APP'));
  assert.ok(templates.some((t) => t.id === 'FORM-CHFA-PREHOTMA-CHK'));
  assert.ok(templates.some((t) => t.id === 'FORM-HUD-90105A'));
  assert.ok(templates.some((t) => t.id === 'FORM-HUD-9834'));
  assert.ok(templates.some((t) => t.id === 'FORM-HUD-52670'));
  assert.ok(templates.some((t) => t.id === 'FORM-HUD-50058'));
  assert.ok(templates.some((t) => t.id === 'FORM-HUD-9886A'));
  assert.ok(templates.some((t) => t.id === 'FORM-HUD-52737'));
  assert.ok(templates.some((t) => t.id === 'FORM-HUD-52736A'));

  const recert = templates.find((t) => t.id === 'FORM-RECERT');
  assert.ok(recert);
  assert.equal(recert.code, 'RECERT');
  assert.equal(recert.status, 'PLACEHOLDER_MONDAY');
  assert.ok(recert.triggers.includes('annual_recert'));
  assert.ok(recert.triggers.includes('interim_recert'));
  assert.ok(recert.requiresTenantSignature);
});

test('AI agent trigger selection includes Recert for both annual and interim recertifications', () => {
  const templates = createInitialFormTemplates();
  const annual = selectFormsForTrigger('annual_recert', templates);
  const interim = selectFormsForTrigger('interim_recert', templates);
  const moveIn = selectFormsForTrigger('move_in', templates);

  assert.ok(annual.some((t) => t.id === 'FORM-RECERT'));
  assert.ok(annual.some((t) => t.id === 'FORM-HUD-9887'));
  assert.ok(interim.some((t) => t.id === 'FORM-RECERT'));
  assert.ok(moveIn.some((t) => t.id === 'FORM-VAWA-5380'));
  assert.ok(moveIn.some((t) => t.id === 'FORM-LEASE-RES'));
});

test('dispatchFormsPacketToTenant creates e-signature packets with SHA-256 hashes', async () => {
  const created = await dispatchFormsPacketToTenant({
    formIds: ['FORM-RECERT', 'FORM-HUD-9887'],
    trigger: 'annual_recert',
    tenantEmail: 'hustonpedro76@gmail.com',
    tenantName: 'Pedro Guerrero',
    unitNumber: '204B',
    propertyName: 'Harborview Apartments',
    dueDate: '2027-01-25',
    sentByAgent: 'Davi Portfolio Ecosystem AI',
    agentReason: 'Annual recert due.',
  });

  assert.equal(created.length, 2);
  assert.equal(created[0].status, 'SENT_TO_TENANT');
  assert.equal(created[0].sha256Hash.length, 64);

  const rejected = await submitTenantFormSignature({
    packetId: created[0].packetId,
    fieldValues: {},
    signatureName: 'Pedro Guerrero',
    consentAccepted: false,
  });
  assert.equal(rejected, null);
});
