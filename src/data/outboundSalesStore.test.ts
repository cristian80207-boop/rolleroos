import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeIcpTier,
  createInitialOutboundState,
  enrichProspectRecord,
  parseProspectsCsv,
  renderSequenceTemplate,
} from './outboundSalesStore';

test('enrichProspectRecord infers domain, email pattern, employee band, and ICP tier', () => {
  const state = createInitialOutboundState();
  const raw = state.prospects.find((p) => p.id === 'ob-103');
  assert.ok(raw, 'Seed raw prospect ob-103 should exist');
  assert.equal(raw.enrichmentStatus, 'Raw');

  const enriched = enrichProspectRecord(raw);
  assert.equal(enriched.domain, 'fourcornersthc.org');
  assert.equal(enriched.email, 'lydia.begay@fourcornersthc.org');
  assert.equal(enriched.emailVerified, 'Unverified');
  assert.equal(enriched.enrichmentStatus, 'Enriched');
  assert.ok(enriched.employeeRange.length > 0);
  assert.ok(enriched.lastEnrichedAt);
  assert.ok(enriched.notes.includes('Spreadsheets'));
});

test('computeIcpTier ranks high-unit verified affordable housing prospects as Tier A', () => {
  const tier = computeIcpTier({
    estimatedUnits: 1200,
    emailVerified: 'Verified',
    programs: ['LIHTC / CHFA', 'HUD 4350.3'],
    buyingSignal: 'MOR audit scheduled next quarter',
    targetProduct: 'Davi Portfolio Ecosystem',
  });
  assert.equal(tier, 'Tier A');

  const lowTier = computeIcpTier({
    estimatedUnits: 20,
    emailVerified: 'Missing',
    programs: ['Conventional'],
    buyingSignal: '',
    targetProduct: 'Davi Portfolio Ecosystem',
  });
  assert.equal(lowTier, 'Tier C');
});

test('renderSequenceTemplate resolves merge variables cleanly', () => {
  const state = createInitialOutboundState();
  const prospect = state.prospects[0];
  const output = renderSequenceTemplate(
    'Hi {{FirstName}} at {{Company}} ({{Units}} units on {{TechStack}})',
    prospect,
    'Belinda N.'
  );
  assert.equal(
    output,
    'Hi Sandra at Mesa Verde Affordable Partners (1,450 units on Yardi Voyager)'
  );
});

test('parseProspectsCsv parses headers, quoted commas, and computes deal estimates', () => {
  const csv = [
    'Full Name,Title,Company,Domain,Email,Units,Tech Stack,State,Signal',
    '"Elena Alvarez","VP Ops","Canyon Vista, LLC",canyonvista.org,elena@canyonvista.org,800,Yardi Voyager,AZ,"Q2 renewal"',
  ].join('\n');

  const rows = parseProspectsCsv(csv, 'Pedro G.');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].fullName, 'Elena Alvarez');
  assert.equal(rows[0].company, 'Canyon Vista, LLC');
  assert.equal(rows[0].estimatedUnits, 800);
  assert.equal(rows[0].state, 'AZ');
  assert.equal(rows[0].emailVerified, 'Verified');
  assert.equal(rows[0].estimatedDealUsd, 25600);
});

test('mapInterestToCrmProduct and parseUnitsHint normalize inbound lead tunnel fields', async () => {
  const { mapInterestToCrmProduct, parseUnitsHint } = await import('./outboundSalesStore');
  assert.equal(mapInterestToCrmProduct('Davi Ecosystem'), 'Davi Portfolio Ecosystem');
  assert.equal(mapInterestToCrmProduct('OmniFlow AI Studio'), 'OmniFlow AI Studio');
  assert.equal(mapInterestToCrmProduct('Relay Studio'), 'Relay Studio');
  assert.equal(parseUnitsHint('751 – 2,500 units'), 1200);
  assert.equal(parseUnitsHint('2,500+ units (Enterprise / PHA / Tribal)'), 3000);
  assert.equal(parseUnitsHint('We manage 450 units in Denver'), 450);
});
