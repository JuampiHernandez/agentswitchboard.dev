/**
 * Public REST list of architectural roles — the 9 layers of a production
 * AI agent stack (Authorization, Testing & Evals, Guardrails, Sandboxes,
 * Memory, Observability, Orchestration, Autonomous & Coding Agents, and
 * Connectors). 100% organic, read-only, no auth, open CORS.
 */

import { getOrganicAgents } from '@/lib/catalog';
import { logConsumer } from '@/lib/log';
import { corsPreflight, jsonResponse, summarizeRole } from '@/lib/public-api';
import { restRateLimit } from '@/lib/rest-rate-limit';
import { getRoles, roleMatches } from '@/lib/roles';

export const dynamic = 'force-dynamic';

export async function GET(req: Request): Promise<Response> {
  const limited = restRateLimit('/api/roles', req);
  if (limited) return limited;

  logConsumer('/api/roles', req);
  const catalog = await getOrganicAgents();
  const roles = getRoles().map((role) => summarizeRole(role, roleMatches(catalog, role)));

  return jsonResponse({ total: roles.length, roles });
}

export function OPTIONS(): Response {
  return corsPreflight();
}
