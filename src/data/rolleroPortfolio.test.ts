import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_DAVI_SUBMODULES,
  INITIAL_ENTITIES,
  INITIAL_FINANCIAL_ENTRIES,
  INITIAL_RESOLUTIONS,
  INITIAL_STAGE_GATE_REQUESTS,
} from './rolleroPortfolio';

const VALID_STAGES = new Set([
  'Seed / Charter',
  'Alpha / Build',
  'Beta / Pilot',
  'Production',
  'Maintenance',
  'Cancelled / Archived',
]);
const VALID_STANDINGS = new Set(['Nominal', 'Review Due', 'Gate Blocked']);
const VALID_PARTNERS = new Set(['Pedro Guerrero-Davidson', 'Belinda Nanez']);
const VALID_PLATFORMS = new Set([
  'Web',
  'Web / iOS',
  'Web / iOS / Android',
  'Cloud API / SDK',
  'Desktop / Edge',
]);
const VALID_ENVS = new Set([
  'Local / Dev',
  'Preview / Staging',
  'Beta Channel',
  'Live Production',
]);
const VALID_OMNIFLOW_ROLES = new Set([
  'Orchestration Core',
  'Consumer',
  'Optional / Planned',
]);

test('all 4 INITIAL_ENTITIES satisfy firestore.rules constraints', () => {
  assert.equal(INITIAL_ENTITIES.length, 4);
  assert.deepEqual(
    INITIAL_ENTITIES.map((e) => e.id),
    ['ENT-001', 'ENT-002', 'ENT-003', 'ENT-004']
  );

  for (const entity of INITIAL_ENTITIES) {
    assert.match(entity.id, /^ENT-[0-9]{3}$/);
    assert.ok(entity.index >= 1 && entity.index <= 100);
    assert.ok(entity.name.length >= 1 && entity.name.length <= 120);
    assert.ok(entity.productDescription.length >= 1 && entity.productDescription.length <= 400);
    assert.ok(VALID_PLATFORMS.has(entity.platform));
    assert.ok(VALID_ENVS.has(entity.stagingEnvironment));
    assert.ok(entity.externalPlatforms.length <= 10);
    assert.ok(VALID_STAGES.has(entity.stage));
    assert.ok(VALID_STANDINGS.has(entity.standing));
    assert.ok(VALID_PARTNERS.has(entity.leadPartner));
    assert.ok(entity.monthlyBudgetUsd >= 0 && entity.monthlyBudgetUsd <= 10_000_000);
    assert.ok(VALID_OMNIFLOW_ROLES.has(entity.omniFlowRole));
    assert.ok(entity.sharedDependencies.length <= 10);
    assert.ok(entity.targetMilestone.length >= 1 && entity.targetMilestone.length <= 240);
    assert.ok(entity.blockerSummary === null || entity.blockerSummary.length <= 320);
    assert.ok(entity.lastReviewed.length >= 4 && entity.lastReviewed.length <= 32);
    assert.deepEqual(
      Object.keys(entity.gateCriteria).sort(),
      [
        'ipAssignmentSigned',
        'omniFlowAligned',
        'partnerSignOff',
        'releaseBuildVerified',
        'zephyrSecurityAudit',
      ].sort()
    );
  }
});

test('all 6 INITIAL_DAVI_SUBMODULES satisfy firestore.rules constraints', () => {
  assert.equal(INITIAL_DAVI_SUBMODULES.length, 6);
  for (const mod of INITIAL_DAVI_SUBMODULES) {
    assert.match(mod.id, /^DAVI-[0-9]{2}$/);
    assert.ok(mod.name.length >= 1 && mod.name.length <= 120);
    assert.ok(mod.scope.length >= 1 && mod.scope.length <= 400);
    assert.ok(VALID_STAGES.has(mod.stage));
    assert.ok(VALID_STANDINGS.has(mod.standing));
    assert.ok(VALID_PARTNERS.has(mod.ownerLead));
    assert.ok(mod.lastUpdated.length >= 4 && mod.lastUpdated.length <= 32);
  }
});

test('stage gate requests, resolutions, and financial entries reference canonical entities', () => {
  const canonicalIds = new Set(INITIAL_ENTITIES.map((e) => e.id));
  for (const req of INITIAL_STAGE_GATE_REQUESTS) {
    assert.ok(canonicalIds.has(req.entityId));
    assert.ok(req.rationale.length >= 1 && req.rationale.length <= 500);
  }
  for (const res of INITIAL_RESOLUTIONS) {
    assert.ok(res.title.length >= 1 && res.title.length <= 200);
    assert.ok(res.summary.length >= 1 && res.summary.length <= 600);
  }
  for (const fin of INITIAL_FINANCIAL_ENTRIES) {
    assert.ok(canonicalIds.has(fin.entityId));
    assert.match(fin.period, /^20[0-9]{2}-(0[1-9]|1[0-2])$/);
    assert.ok(fin.amountUsd > 0 && fin.amountUsd <= 100_000_000);
    assert.ok(fin.description.length >= 1 && fin.description.length <= 300);
  }
});
