'use server';

import { requireOwner } from '../../../lib/session';
import { q } from '../../../lib/db';
import { actionKind, actionLabel, entityLabel } from '../../../lib/audit-labels';

export type AuditRow = {
  id: string;
  action: string;
  label: string;
  kind: string;
  entity: string | null;
  entity_label: string;
  entity_id: string | null;
  actor_name: string | null;
  actor_phone: string | null;
  ip: string | null;
  created_at: string;
  meta: Record<string, unknown> | null;
};

export type AuditFilters = {
  term?: string;
  kind?: string;
  actorId?: string;
  from?: string;
  to?: string;
};

const MAX_ROWS = 500;

/**
 * The log itself is read-only: this only decides which rows are shown. Filters
 * run in the database; the action family is applied after, because the Arabic
 * label and the family live in code, not in the table.
 */
export async function filterAuditAction(filters: AuditFilters): Promise<AuditRow[]> {
  await requireOwner();
  const term = String(filters.term ?? '').trim().slice(0, 80);
  const actorId = String(filters.actorId ?? '').trim();
  const kind = String(filters.kind ?? '').trim();
  const from = String(filters.from ?? '').trim();
  const to = String(filters.to ?? '').trim();

  const rows = await q<{
    id: string;
    action: string;
    entity: string | null;
    entity_id: string | null;
    actor_phone: string | null;
    ip: string | null;
    created_at: string;
    meta: Record<string, unknown> | null;
    actor_name: string | null;
  }>(
    `select a.id::text as id, a.action, a.entity, a.entity_id, a.actor_phone, a.ip,
            a.created_at::text as created_at, a.meta, u.full_name as actor_name
       from commerce.audit_log a
       left join commerce.users u on u.id = a.actor_id
      where ($1 = '' or a.action ilike '%' || $1 || '%'
             or coalesce(u.full_name, '') ilike '%' || $1 || '%'
             or coalesce(a.actor_phone, '') ilike '%' || $1 || '%'
             or coalesce(a.entity_id, '') ilike '%' || $1 || '%'
             or coalesce(a.meta::text, '') ilike '%' || $1 || '%')
        and ($2 = '' or a.actor_id::text = $2)
        and ($3 = '' or a.created_at >= $3::timestamptz)
        and ($4 = '' or a.created_at < ($4::date + interval '1 day'))
      order by a.created_at desc
      limit ${MAX_ROWS}`,
    [term, actorId, from, to],
  );

  const mapped: AuditRow[] = rows.map((r) => ({
    id: r.id,
    action: r.action,
    label: actionLabel(r.action),
    kind: actionKind(r.action),
    entity: r.entity,
    entity_label: entityLabel(r.entity),
    entity_id: r.entity_id,
    actor_name: r.actor_name,
    actor_phone: r.actor_phone,
    ip: r.ip,
    created_at: r.created_at,
    meta: r.meta,
  }));

  if (!kind) return mapped;
  return mapped.filter((r) => r.kind === kind);
}
