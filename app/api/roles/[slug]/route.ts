/**
 * One architectural role with all matching listings in 100% organic order
 * (no featured or sponsored flags or boosting). Read-only, no auth, open CORS.
 */

import { getOrganicAgents } from '@/lib/catalog';
import { logConsumer } from '@/lib/log';
import { corsPreflight, detailRole, jsonResponse, unknownRoleMessage } from '@/lib/public-api';
import { restRateLimit } from '@/lib/rest-rate-limit';
import { getRole, relatedStacksForRole, relatedTasksForRole, roleMatches } from '@/lib/roles';
import { getStacks, stacksInOrder } from '@/lib/stacks';
import { getTasks } from '@/lib/tasks';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
): Promise<Response> {
  const limited = restRateLimit('/api/roles/[slug]', req);
  if (limited) return limited;

  const { slug } = await params;
  const role = getRole(slug);
  logConsumer('/api/roles/[slug]', req, { slug });

  if (!role) {
    return jsonResponse({ error: 'unknown_role', message: unknownRoleMessage(slug) }, 404);
  }

  const catalog = await getOrganicAgents();
  const fits = roleMatches(catalog, role);
  const relatedTasks = relatedTasksForRole(fits, getTasks(), catalog).map((t) => t.task);
  const stacks = relatedStacksForRole(fits, stacksInOrder(getStacks())).map((s) => s.stack);

  return jsonResponse(detailRole(role, fits, relatedTasks, stacks));
}

export function OPTIONS(): Response {
  return corsPreflight();
}
