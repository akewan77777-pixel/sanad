import { exec } from './db';

export async function logAudit(input: {
  actorId?: string | null;
  actorPhone?: string | null;
  action: string;
  entity?: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
  ip?: string | null;
}) {
  try {
    await exec(
      `insert into commerce.audit_log (actor_id, actor_phone, action, entity, entity_id, meta, ip)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [
        input.actorId ?? null,
        input.actorPhone ?? null,
        input.action,
        input.entity ?? null,
        input.entityId ?? null,
        input.meta ? JSON.stringify(input.meta) : null,
        input.ip ?? null,
      ],
    );
  } catch {
    // auditing must never break the request
  }
}
