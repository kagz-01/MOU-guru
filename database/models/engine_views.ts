import { execute, queryObject } from "../connection.ts";

export interface DashboardStats {
  tenant_id: string;
  total_mous: number;
  active_mous: number;
  expired_mous: number;
  expiring_soon: number;
  draft_mous: number;
  pending_signatures: number;
  pending_approvals: number;
  pending_reminders: number;
  overdue_obligations: number;
  finalization_rate: number;
  mous_this_month: number;
  mous_last_month: number;
  obligations_due_14d: number;
  total_obligations: number;
  completed_obligations: number;
}

export interface Notification {
  notification_id: string;
  user_id: string;
  title: string;
  body: string;
  type: "info" | "warning" | "critical" | "success";
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ProposedAmendment {
  amendment_id: string;
  mou_id: string;
  mou_title: string;
  mou_reference_no: string;
  amendment_no: number;
  title: string;
  description: string;
  status: string;
  changes_json: Record<string, unknown>;
  created_at: string;
}

export interface DisputeSimulation {
  simulation_id: string;
  mou_id: string;
  mou_title: string;
  scenario_title: string;
  ai_analysis: string;
  recommended_remedies: string;
  legal_risk_level: "low" | "medium" | "high" | "critical";
  estimated_impact_financial: number;
  created_at: string;
}

/**
 * Gets high-level stats for the Command Center headers
 */
export async function getTenantStats(
  tenantId: string,
): Promise<DashboardStats | null> {
  const stats = await queryObject<DashboardStats>(
    `WITH mou_stats AS (
       SELECT
         tenant_id,
         COUNT(*) as total_mous,
         COUNT(*) FILTER (WHERE status = 'Active') as active_mous,
         COUNT(*) FILTER (WHERE status = 'Expired') as expired_mous,
         COUNT(*) FILTER (WHERE end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days') as expiring_soon,
         COUNT(*) FILTER (WHERE status = 'Draft') as draft_mous,
         COUNT(*) FILTER (WHERE is_finalized = false) as pending_signatures,
         COUNT(*) FILTER (WHERE status = 'Pending Approval') as pending_approvals,
         COUNT(*) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)) as mous_this_month,
         COUNT(*) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND created_at < DATE_TRUNC('month', CURRENT_DATE)) as mous_last_month,
         CASE
           WHEN COUNT(*) FILTER (WHERE status != 'Draft') = 0 THEN 0
           ELSE ROUND(
             COUNT(*) FILTER (WHERE is_finalized = true) * 100.0
             / NULLIF(COUNT(*) FILTER (WHERE status != 'Draft'), 0),
             2
           )
         END as finalization_rate
       FROM mous
       WHERE tenant_id = $1
       GROUP BY tenant_id
     ),
     oblg_stats AS (
       SELECT
         COUNT(*) as total_obligations,
         COUNT(*) FILTER (WHERE status = 'Completed') as completed_obligations,
         COUNT(*) FILTER (WHERE status = 'Overdue') as overdue_obligations,
         COUNT(*) FILTER (WHERE due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '14 days' AND status != 'Completed') as obligations_due_14d
       FROM obligations o
       JOIN mous m ON o.mou_id = m.mou_id
       WHERE m.tenant_id = $1
     ),
     reminder_stats AS (
       SELECT
         COUNT(*) FILTER (WHERE status = 'Pending') as pending_reminders
       FROM reminders r
       JOIN obligations o ON r.obligation_id = o.obligation_id
       JOIN mous m ON o.mou_id = m.mou_id
       WHERE m.tenant_id = $1
     )
     SELECT
       ms.*,
       COALESCE(os.total_obligations, 0) as total_obligations,
       COALESCE(os.completed_obligations, 0) as completed_obligations,
       COALESCE(os.overdue_obligations, 0) as overdue_obligations,
       COALESCE(os.obligations_due_14d, 0) as obligations_due_14d,
       COALESCE(rs.pending_reminders, 0) as pending_reminders
     FROM mou_stats ms
     CROSS JOIN oblg_stats os
     CROSS JOIN reminder_stats rs`,
    [tenantId],
  );
  return stats[0] || null;
}

/**
 * Gets unread notifications for a specific user
 */
export async function getUnreadNotifications(
  userId: string,
  limit: number = 10,
): Promise<Notification[]> {
  return await queryObject<Notification>(
    `SELECT * FROM notifications 
     WHERE user_id = $1 AND is_read = false 
     ORDER BY created_at DESC LIMIT $2`,
    [userId, limit],
  );
}

/**
 * Gets all Proposed (drafted) amendments for the tenant's MOUs
 */
export async function getPendingDrafts(
  tenantId: string,
): Promise<ProposedAmendment[]> {
  return await queryObject<ProposedAmendment>(
    `SELECT 
      a.amendment_id, a.mou_id, a.amendment_no, a.title, a.description, a.status, a.changes_json, a.created_at,
      m.title as mou_title, m.reference_no as mou_reference_no
     FROM amendments a
     JOIN mous m ON a.mou_id = m.mou_id
     WHERE m.tenant_id = $1 AND a.status = 'Proposed'
     ORDER BY a.created_at DESC`,
    [tenantId],
  );
}

/**
 * Gets recent high-risk dispute simulations for the tenant's MOUs
 */
export async function getRecentSimulations(
  tenantId: string,
  limit: number = 5,
): Promise<DisputeSimulation[]> {
  return await queryObject<DisputeSimulation>(
    `SELECT 
      s.simulation_id, s.mou_id, s.scenario_title, s.ai_analysis, s.recommended_remedies, s.legal_risk_level, s.estimated_impact_financial, s.created_at,
      m.title as mou_title
     FROM dispute_simulations s
     JOIN mous m ON s.mou_id = m.mou_id
     WHERE m.tenant_id = $1
     ORDER BY s.created_at DESC LIMIT $2`,
    [tenantId, limit],
  );
}

/**
 * Marks a notification as read
 */
export async function markNotificationRead(
  notificationId: string,
  userId: string,
): Promise<void> {
  await execute(
    `UPDATE notifications SET is_read = true WHERE notification_id = $1 AND user_id = $2`,
    [notificationId, userId],
  );
}

export async function clearNotifications(userId: string): Promise<void> {
  await execute(
    `UPDATE notifications SET is_read = true WHERE user_id = $1`,
    [userId],
  );
}

export async function deleteNotification(
  notificationId: string,
  userId: string,
): Promise<void> {
  await execute(
    `DELETE FROM notifications WHERE notification_id = $1 AND user_id = $2`,
    [notificationId, userId],
  );
}

export async function deleteAllNotifications(userId: string): Promise<void> {
  await execute(
    `DELETE FROM notifications WHERE user_id = $1`,
    [userId],
  );
}

export interface WorkQueueItem {
  item_type: "signature" | "obligation" | "draft";
  mou_id: string;
  mou_title: string;
  mou_reference_no: string;
  mou_status: string;
  item_title: string;
  due_date: string | null;
  priority: "urgent" | "high" | "normal";
  action_label: string;
  action_url: string;
}

/**
 * Gets the current user's personal work queue:
 * - Agreements awaiting their signature
 * - Obligations assigned to them due within 14 days
 * - Drafts they created that need completion
 */
export async function getUserWorkQueue(
  tenantId: string,
  userId: string,
): Promise<WorkQueueItem[]> {
  // Get agreements where user's signature is pending
  const signatureItems = await queryObject<WorkQueueItem>(
    `SELECT
       'signature' as item_type,
       m.mou_id,
       m.title as mou_title,
       m.reference_no as mou_reference_no,
       m.status as mou_status,
       COALESCE(mp.signer_name, p.name) as item_title,
       NULL::text as due_date,
       CASE
         WHEN m.end_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'urgent'::text
         ELSE 'high'::text
       END as priority,
       'Sign Now' as action_label,
       '/mou/' || m.mou_id as action_url
     FROM mou_parties mp
     JOIN parties p ON mp.party_id = p.party_id
     JOIN mous m ON mp.mou_id = m.mou_id
     WHERE m.tenant_id = $1
       AND mp.status = 'Pending'
       AND (p.user_id = $2 OR mp.signer_name = (SELECT full_name FROM app_users WHERE user_id = $2))
     ORDER BY m.end_date ASC
     LIMIT 5`,
    [tenantId, userId],
  );

  // Get obligations due soon assigned to user's party
  const obligationItems = await queryObject<WorkQueueItem>(
    `SELECT
       'obligation' as item_type,
       m.mou_id,
       m.title as mou_title,
       m.reference_no as mou_reference_no,
       m.status as mou_status,
       o.title as item_title,
       o.due_date::text,
       CASE
         WHEN o.due_date <= CURRENT_DATE THEN 'urgent'::text
         WHEN o.due_date <= CURRENT_DATE + INTERVAL '3 days' THEN 'urgent'::text
         WHEN o.due_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'high'::text
         ELSE 'normal'::text
       END as priority,
       'Mark Complete' as action_label,
       '/mou/' || m.mou_id as action_url
     FROM obligations o
     JOIN mous m ON o.mou_id = m.mou_id
     JOIN parties p ON o.responsible_party_id = p.party_id
     WHERE m.tenant_id = $1
       AND p.user_id = $2
       AND o.status IN ('Pending', 'In Progress')
       AND o.due_date <= CURRENT_DATE + INTERVAL '14 days'
     ORDER BY o.due_date ASC
     LIMIT 5`,
    [tenantId, userId],
  );

  // Get drafts created by user
  const draftItems = await queryObject<WorkQueueItem>(
    `SELECT
       'draft' as item_type,
       m.mou_id,
       m.title as mou_title,
       m.reference_no as mou_reference_no,
       m.status as mou_status,
       m.title as item_title,
       NULL::text as due_date,
       'normal' as priority,
       'Open Editor' as action_label,
       '/mou/' || m.mou_id || '/edit' as action_url
     FROM mous m
     WHERE m.tenant_id = $1
       AND m.created_by = $2
       AND m.status = 'Draft'
     ORDER BY m.updated_at DESC
     LIMIT 3`,
    [tenantId, userId],
  );

  // Combine and sort by priority
  const allItems = [...signatureItems, ...obligationItems, ...draftItems];
  const priorityOrder = { urgent: 0, high: 1, normal: 2 };
  allItems.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
  );

  return allItems.slice(0, 10);
}
