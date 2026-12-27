import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DAVI_ALANI_PM_EMAIL,
  DAVI_ANNUAL_HISTORY,
  DAVI_COMPLIANCE_HISTORY,
  DAVI_DEMO_HISTORY_EMAIL,
  DAVI_LEASING_AGENT_EMAIL,
  DAVI_LEASE_HISTORY,
  DAVI_MAINTENANCE_HISTORY,
  DAVI_MAINTENANCE_SUPERVISOR_EMAIL,
  DAVI_PROPERTIES,
  DAVI_PROPERTY_MANAGER_EMAIL,
  DAVI_TENANT_DEMO_EMAIL,
  DAVI_TENANT_DEMO_LEASE_ID,
  isAlaniPropertyManagerEmail,
  isDaviDemoHistoryEmail,
  isDaviLeasingAgentEmail,
  isDaviMaintenanceSupervisorEmail,
  isDaviPropertyManagerEmail,
  isDaviTenantDemoEmail,
  PEDRO_GUERRERO_HISTORICAL_PAYMENTS,
  rowsToCsv,
} from './daviHistoricalData';

test('Harborview Davi Portfolio Ecosystem role email helpers match exact configured addresses', () => {
  assert.equal(DAVI_DEMO_HISTORY_EMAIL, 'bmn2179@gmail.com');
  assert.equal(isDaviDemoHistoryEmail('  BMN2179@GMAIL.COM '), true);
  assert.equal(isDaviDemoHistoryEmail('other@example.com'), false);

  assert.equal(DAVI_TENANT_DEMO_EMAIL, 'hustonpedro76@gmail.com');
  assert.equal(isDaviTenantDemoEmail('HUSTONPEDRO76@GMAIL.COM'), true);

  assert.equal(DAVI_MAINTENANCE_SUPERVISOR_EMAIL, 'crisis80215@gmail.com');
  assert.equal(isDaviMaintenanceSupervisorEmail('CRISIS80215@GMAIL.COM'), true);

  assert.equal(DAVI_LEASING_AGENT_EMAIL, 'cristiandavidson76@gmail.com');
  assert.equal(isDaviLeasingAgentEmail('CristianDavidson76@gmail.com'), true);

  assert.equal(DAVI_PROPERTY_MANAGER_EMAIL, 'bmn1190dl@gmail.com');
  assert.equal(isDaviPropertyManagerEmail('BMN1190DL@GMAIL.COM'), true);

  assert.equal(DAVI_ALANI_PM_EMAIL, 'alani@rolleroassets.com');
  assert.equal(isAlaniPropertyManagerEmail('ALANI@ROLLEROASSETS.COM'), true);
  assert.equal(isDaviPropertyManagerEmail('ALANI@ROLLEROASSETS.COM'), true);
});

test('DAVI_ANNUAL_HISTORY covers 2006 through 2026 with exact NOI reconciliation', () => {
  assert.equal(DAVI_ANNUAL_HISTORY.length, 21);
  assert.equal(DAVI_ANNUAL_HISTORY[0].year, 2006);
  assert.equal(DAVI_ANNUAL_HISTORY[DAVI_ANNUAL_HISTORY.length - 1].year, 2026);
  for (const row of DAVI_ANNUAL_HISTORY) {
    assert.equal(
      row.noiUsd,
      row.grossRentUsd + row.otherIncomeUsd - row.operatingExpensesUsd,
      `NOI mismatch in ${row.year}`
    );
    assert.ok(row.occupancyPct >= 85 && row.occupancyPct <= 100);
    assert.ok(row.activeUnits > 0);
  }
  assert.equal(DAVI_ANNUAL_HISTORY[DAVI_ANNUAL_HISTORY.length - 1].activeUnits, 240);
});

test('DAVI properties, leases (including Mr. Pedro Guerrero), maintenance, and compliance are populated', () => {
  assert.equal(DAVI_PROPERTIES.length, 4);
  assert.equal(
    DAVI_PROPERTIES.reduce((sum, p) => sum + p.units, 0),
    240
  );
  assert.equal(DAVI_LEASE_HISTORY.length, 48);
  assert.equal(DAVI_LEASE_HISTORY[0].id, DAVI_TENANT_DEMO_LEASE_ID);
  assert.equal(DAVI_LEASE_HISTORY[0].tenantName, 'Mr. Pedro Guerrero');
  const activeCount = DAVI_LEASE_HISTORY.filter((l) => l.status !== 'Moved Out').length;
  const movedOut = DAVI_LEASE_HISTORY.filter((l) => l.status === 'Moved Out');
  assert.ok(activeCount >= 40, `Expected at least 40 active residents, got ${activeCount}`);
  assert.ok(movedOut.length >= 1, 'Expected historical moved-out archives for testing retention');
  for (const lease of DAVI_LEASE_HISTORY) {
    assert.ok(
      lease.fileEvents.some((e) => e.type === 'Move-In Certification'),
      `Missing Move-In Certification for ${lease.id}`
    );
    assert.ok(
      lease.fileEvents.some((e) => e.type === 'Annual Recertification'),
      `Missing Annual Recertification for ${lease.id}`
    );
  }
  for (const archived of movedOut) {
    assert.ok(
      archived.fileEvents.some((e) => e.type === 'Move-Out Reconciliation'),
      `Missing Move-Out Reconciliation for ${archived.id}`
    );
  }
  assert.equal(PEDRO_GUERRERO_HISTORICAL_PAYMENTS.length, 12);
  assert.equal(DAVI_MAINTENANCE_HISTORY.length, 40);
  assert.equal(DAVI_COMPLIANCE_HISTORY.length, 32);
});

test('rowsToCsv escapes commas and quotes properly', () => {
  const csv = rowsToCsv(
    [{ id: '1', note: 'Hello, "world"' }],
    [
      { key: 'id', label: 'ID' },
      { key: 'note', label: 'Note' },
    ]
  );
  assert.equal(csv, 'ID,Note\n1,"Hello, ""world"""');
});
