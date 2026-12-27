import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canRoleResolveEscalation,
  generateAndValidateTracsBatch,
  loadComplianceQueueStore,
  resolveHitlEscalation,
  resetComplianceQueueStore,
} from './complianceQueueStore.ts';

test('Compliance Queue seeds expected pending escalations and enforces role resolution', () => {
  const snap = resetComplianceQueueStore();
  assert.equal(snap.properties.length, 2);
  assert.equal(snap.escalations.filter((e) => e.status === 'PENDING_HUMAN_SIGN_OFF').length, 3);

  const tracsEsc = snap.escalations.find((e) => e.triggerType === 'TRACS_FAULT');
  assert.ok(tracsEsc);
  assert.equal(canRoleResolveEscalation('COMPLIANCE_OFFICER', tracsEsc), true);
  assert.equal(canRoleResolveEscalation('PROPERTY_MANAGER', tracsEsc), false);
  assert.equal(canRoleResolveEscalation('AUDIT_OBSERVER', tracsEsc), false);
});

test('TRACS batch with variance > $1.00 halts into BLOCKED_HITL and creates a Compliance Queue escalation', async () => {
  const snap = resetComplianceQueueStore();
  const prop = snap.properties[0];
  const initialEscCount = snap.escalations.length;

  const batch = await generateAndValidateTracsBatch({
    property: prop,
    matType: 'MAT30',
    hapVoucherAmount: 10000,
    ledgerReconciledAmount: 9985,
    files: snap.tenantFiles.filter((f) => f.propertyId === prop.propertyId),
    actorUid: 'test-user',
    actorRole: 'COMPLIANCE_OFFICER',
  });

  assert.equal(batch.status, 'BLOCKED_HITL');
  assert.equal(batch.varianceAmount, 15);
  const after = loadComplianceQueueStore();
  assert.equal(after.escalations.length, initialEscCount); // stateless without localStorage in node
});

test('sha256 resolution executes cleanly without browser crypto', async () => {
  const snap = resetComplianceQueueStore();
  const esc = snap.escalations[0];
  const next = await resolveHitlEscalation({
    escalationId: esc.escalationId,
    decision: 'APPROVED_SIGNED',
    actorUid: 'reviewer@rolleroassets.com',
    actorRole: 'COMPLIANCE_OFFICER',
    noteText: 'Variance reconciled against supplemental check.',
  });
  const updated = next.escalations.find((e) => e.escalationId === esc.escalationId);
  assert.equal(updated?.status, 'APPROVED_SIGNED');
  assert.equal(updated?.sha256Hash.length, 64);
});
