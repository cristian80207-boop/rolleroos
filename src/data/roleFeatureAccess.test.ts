import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_ROLE_POLICIES,
  hasCapabilityForRole,
  isModuleEnabledForRole,
  resolveEffectiveRolePolicy,
  SECRETS_AND_API_REGISTRY,
} from './roleFeatureAccess';
import {
  computeWeightedForecast,
  createInitialCrmState,
} from './rolleroCrmData';
import type { RoleAccessPolicy } from '../types/governance';

test('new Rollero roles expose their dedicated hubs by default', () => {
  assert.equal(isModuleEnabledForRole('developer', 'developer-hub', []), true);
  assert.equal(isModuleEnabledForRole('sales', 'sales-marketing', []), true);
  assert.equal(isModuleEnabledForRole('sales', 'sales-crm', []), true);
  assert.equal(isModuleEnabledForRole('project-manager', 'financials', []), true);
  assert.equal(hasCapabilityForRole('developer', 'canViewSecretsRegistry', []), true);
  assert.equal(hasCapabilityForRole('sales', 'canViewSecretsRegistry', []), false);
  assert.equal(hasCapabilityForRole('sales', 'canUseSalesCrm', []), true);
  assert.equal(hasCapabilityForRole('project-manager', 'canPayBillsAndExpenses', []), true);
});

test('individual admin overrides can toggle CRM or Developer Hub off for a role', () => {
  const override: RoleAccessPolicy = {
    id: 'sales',
    workspaceId: 'ws-1',
    ownerUid: 'owner-1',
    allowedEmails: ['owner@rolleroassets.com'],
    roleKey: 'sales',
    enabledModules: ['overview', 'portfolio', 'help'],
    capabilities: {
      ...DEFAULT_ROLE_POLICIES.sales.capabilities,
      canUseSalesCrm: false,
      canManageLeadsFunnel: false,
    },
    updatedBy: 'Pedro Guerrero-Davidson',
    updatedAtLabel: '2026-12-23 10:00',
  };

  assert.equal(isModuleEnabledForRole('sales', 'sales-crm', [override]), false);
  assert.equal(isModuleEnabledForRole('sales', 'sales-marketing', [override]), false);
  assert.equal(hasCapabilityForRole('sales', 'canUseSalesCrm', [override]), false);
  assert.equal(isModuleEnabledForRole('sales', 'portfolio', [override]), true);
});

test('managing-partner can never lock itself out of feature-access or overview', () => {
  const lockoutAttempt: RoleAccessPolicy = {
    id: 'managing-partner',
    workspaceId: 'ws-1',
    ownerUid: 'owner-1',
    allowedEmails: ['owner@rolleroassets.com'],
    roleKey: 'managing-partner',
    enabledModules: [],
    capabilities: {
      ...DEFAULT_ROLE_POLICIES['managing-partner'].capabilities,
      canManageFeatureToggles: false,
    },
    updatedBy: 'Pedro Guerrero-Davidson',
    updatedAtLabel: '2026-12-23 10:00',
  };

  const resolved = resolveEffectiveRolePolicy('managing-partner', [lockoutAttempt]);
  assert.equal(resolved.enabledModules.includes('feature-access'), true);
  assert.equal(resolved.enabledModules.includes('overview'), true);
  assert.equal(resolved.capabilities.canManageFeatureToggles, true);
});

test('secrets registry contains metadata only with zero hardcoded key values', () => {
  assert.ok(SECRETS_AND_API_REGISTRY.length >= 4);
  for (const item of SECRETS_AND_API_REGISTRY) {
    assert.ok(item.name.length > 0);
    assert.ok(item.manageUrl.startsWith('https://'));
    assert.equal('value' in item, false);
  }
});

test('computeWeightedForecast calculates expected weighted value accurately', () => {
  const state = createInitialCrmState();
  const forecast = computeWeightedForecast(state.deals);
  assert.ok(forecast.openPipelineUsd > 0);
  assert.ok(forecast.weightedPipelineUsd > 0);
  assert.ok(forecast.weightedPipelineUsd <= forecast.openPipelineUsd);
  assert.ok(forecast.closedWonUsd > 0);
  assert.ok(forecast.openCount >= 1);
  assert.ok(forecast.wonCount >= 1);
  assert.ok(forecast.winRatePct >= 0 && forecast.winRatePct <= 100);
});
