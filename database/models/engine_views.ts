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
    `SELECT * FROM tenant_mou_stats WHERE tenant_id = $1`,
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
