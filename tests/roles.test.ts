import { describe, expect, it } from 'vitest';
import { GET as agentsRoute } from '@/app/api/agents/route';
import { GET as rolesRoute } from '@/app/api/roles/route';
import { GET as roleRoute } from '@/app/api/roles/[slug]/route';
import { getAllCategories, getEveryAgent } from '@/lib/catalog';
import { getRole, getRoles, roleMatches, roleProblems, rolesForAgent } from '@/lib/roles';
import { browseMatches } from '@/lib/search';
import type { Agent } from '@/lib/types';

const req = (url: string, ip: string) => new Request(url, { headers: { 'x-forwarded-for': ip } });

describe('Agent Stack Roles (content/roles.json + lib/roles.ts)', () => {
  it('loads all 9 architectural roles cleanly with zero validation problems', async () => {
    const roles = getRoles();
    const agents = await getEveryAgent();
    const validCategories = new Set((await getAllCategories()).map((c) => c.slug));

    expect(roles).toHaveLength(9);
    expect(roles.map((r) => r.slug)).toEqual([
      'authorization',
      'testing',
      'guardrails',
      'sandboxes',
      'memory',
      'observability',
      'orchestration',
      'agents',
      'connectors',
    ]);
    expect(roleProblems(roles, agents, validCategories)).toEqual([]);
  });

  it('classifies real authorization and testing tools cleanly', async () => {
    const agents = await getEveryAgent();
    const authRole = getRole('authorization')!;
    const testingRole = getRole('testing')!;

    const authSlugs = new Set(roleMatches(agents, authRole).map((a) => a.slug));
    const testingSlugs = new Set(roleMatches(agents, testingRole).map((a) => a.slug));

    expect(authSlugs.has('auth0-token-vault') || authSlugs.has('descope')).toBe(true);
    expect(testingSlugs.has('promptfoo') || testingSlugs.has('microsoft-waza')).toBe(true);

    const promptfoo = agents.find((a) => a.slug === 'promptfoo');
    if (promptfoo) {
      expect(rolesForAgent(promptfoo).some((r) => r.slug === 'testing')).toBe(true);
    }
  });

  it('honors explicit agent.roles overrides over derived category/keyword rules', async () => {
    const roles = getRoles();
    const authRole = getRole('authorization')!;
    const testingRole = getRole('testing')!;

    const base: Agent = {
      id: 'synthetic-override',
      slug: 'synthetic-override',
      name: 'Synthetic Override Tool',
      description: 'An evaluation and benchmark suite for testing AI agent prompts and regressions.',
      providerName: 'Synthetic',
      providerUrl: 'https://example.com',
      agentUrl: 'https://example.com/tool',
      categories: [{ id: '1', slug: 'evaluation', name: 'Evaluation', sortOrder: 1 }],
      tags: ['evals', 'testing', 'benchmark'],
      skills: [{ id: 'run-evals', name: 'Run Evals', description: 'Run prompt evaluation benchmarks.' }],
      authType: 'apiKey',
      supportsStreaming: false,
      supportsPushNotifications: false,
      status: 'published',
      featured: false,
      verified: false,
      official: false,
      tier: 'free',
      discoveredBy: 'manual',
      accessMethods: ['api'],
      createdAt: '2026-12-16T00:00:00.000Z',
      updatedAt: '2026-12-16T00:00:00.000Z',
    };

    // Without override: derived rules classify it under testing, not authorization.
    expect(roleMatches([base], testingRole).map((a) => a.slug)).toEqual(['synthetic-override']);
    expect(roleMatches([base], authRole)).toEqual([]);

    // With explicit override: authorization wins and testing is excluded.
    const overridden: Agent = { ...base, roles: ['authorization'] };
    expect(roleMatches([overridden], authRole).map((a) => a.slug)).toEqual(['synthetic-override']);
    expect(roleMatches([overridden], testingRole)).toEqual([]);
    expect(rolesForAgent(overridden, roles).map((r) => r.slug)).toEqual(['authorization']);
  });

  it('promotes live Featured/Sponsored fits on website browseMatches while REST role endpoints stay 100% organic', async () => {
    const agents = await getEveryAgent();
    const authRole = getRole('authorization')!;
    const organic = roleMatches(agents, authRole);
    expect(organic.length).toBeGreaterThan(5);

    // Promote the last organic match and confirm browseMatches moves it to #1.
    const targetSlug = organic[organic.length - 1].slug;
    const mutated = agents.map((a) =>
      a.slug === targetSlug ? { ...a, sponsored: true, sponsoredUntil: '2099-12-31' } : { ...a, featured: false, sponsored: false }
    );
    const websiteMatches = browseMatches(mutated, {
      query: '',
      category: '',
      official: false,
      vendor: '',
      verified: false,
      auth: [],
      access: [],
      role: authRole,
    });
    expect(websiteMatches[0].slug).toBe(targetSlug);

    // REST /api/roles and /api/roles/{slug} must never carry placement fields.
    const listRes = await rolesRoute(req('http://localhost/api/roles', '198.51.103.1'));
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.total).toBe(9);
    expect(JSON.stringify(listBody)).not.toMatch(/"(featured|sponsored|tier)"/);

    const detailRes = await roleRoute(req('http://localhost/api/roles/authorization', '198.51.103.2'), {
      params: Promise.resolve({ slug: 'authorization' }),
    });
    expect(detailRes.status).toBe(200);
    const detailBody = await detailRes.json();
    expect(detailBody.slug).toBe('authorization');
    expect(detailBody.agents.length).toBe(detailBody.count);
    expect(JSON.stringify(detailBody)).not.toMatch(
      /"(featured|featuredUntil|sponsored|sponsoredUntil|sponsorLabel|tier)"/
    );

    const notFound = await roleRoute(req('http://localhost/api/roles/not-a-role', '198.51.103.3'), {
      params: Promise.resolve({ slug: 'not-a-role' }),
    });
    expect(notFound.status).toBe(404);
    expect((await notFound.json()).error).toBe('unknown_role');

    // REST /api/agents?role= filters cleanly and rejects unknown slugs with 400.
    const searchRes = await agentsRoute(req('http://localhost/api/agents?role=testing&limit=5', '198.51.103.4'));
    expect(searchRes.status).toBe(200);
    const searchBody = await searchRes.json();
    expect(searchBody.total).toBeGreaterThan(5);
    expect(searchBody.agents).toHaveLength(5);

    const badSearch = await agentsRoute(req('http://localhost/api/agents?role=does-not-exist', '198.51.103.5'));
    expect(badSearch.status).toBe(400);
    expect((await badSearch.json()).error).toBe('unknown_role');
  });
});
