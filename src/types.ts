// Types for SuleimanMail System

export type UserRole = 'super_admin' | 'admin' | 'employee';

export interface User {
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  active: boolean;
  employeeCode?: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface Branch {
  branchId: string;
  branchCode?: string;
  branchNameAr: string;
  branchNameEn: string;
  branchEmail: string;
  alternativeEmails?: string[];
  alternateEmails?: string[];
  aliases?: string[];
  isWarehouse?: boolean;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ActionType {
  actionId: string;
  code?: string;
  nameAr: string;
  nameEn: string;
  active: boolean;
  order?: number;
  slaHours?: number;
  description?: string;
  createdAt?: string;
}

export type RequestStatus =
  | 'draft'
  | 'sent'
  | 'waiting_branch_reply'
  | 'new_reply'
  | 'under_processing'
  | 'replied_to_branch'
  | 'waiting_branch_again'
  | 'completed'
  | 'closed'
  | 'needs_review'
  | 'reopened';

export type PriorityLevel = 'normal' | 'important' | 'urgent';

export interface IPTRequest {
  requestId: string; // UUID
  reference: string; // SATxxxxxx

  ownerUserId: string;
  ownerName: string;
  ownerEmail: string;

  branchId: string;
  branchNameAr: string;
  branchNameEn: string;
  branchEmail: string;

  actionId: string;
  actionNameAr: string;
  actionNameEn: string;

  subject: string;
  notes: string;
  priority: PriorityLevel;

  createdAt: string;
  sentAt?: string;

  status: RequestStatus;

  outboundMessageId?: string;
  threadRootMessageId?: string;

  lastMessageAt?: string;
  lastIncomingAt?: string;
  lastOutgoingAt?: string;

  firstBranchReplyAt?: string;

  replyCount: number;
  messageCount: number;
  attachmentCount: number;

  completedAt?: string;
  completedByUserId?: string;
  completedByName?: string;

  closedAt?: string;
  closedByUserId?: string;
  closedByName?: string;

  reopenedAt?: string;
  reopenedByUserId?: string;
  reopenedByName?: string;
  reopenReason?: string;

  resolutionNotes?: string;
  broadcastId?: string;
}

export type MessageDirection = 'incoming' | 'outgoing';

export interface EmailAttachment {
  attachmentId: string;
  messageId: string;
  requestId: string;
  filename: string;
  contentType: string;
  size: number;
  storagePath: string;
  createdAt: string;
}

export interface IPTMessage {
  messageInternalId: string;
  requestId: string;
  internetMessageId: string;
  inReplyTo?: string;
  references?: string[];
  direction: MessageDirection;
  from: string;
  to: string[];
  cc?: string[];
  replyTo?: string;
  subject: string;
  textBody: string;
  htmlBody?: string;
  receivedAt?: string;
  sentAt?: string;
  hasAttachments: boolean;
  attachmentCount: number;
  attachments?: EmailAttachment[];
  senderName?: string;
}

export interface InternalNote {
  noteId: string;
  requestId: string;
  userId: string;
  userName: string;
  content: string;
  createdAt: string;
}

export interface AuditLog {
  auditId: string;
  requestId?: string;
  action: string;
  performedByUserId: string;
  performedByName: string;
  oldValue?: string;
  newValue?: string;
  details?: string;
  timestamp: string;
}

export type TaskFrequency = 'daily' | 'weekly' | 'monthly';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export interface OperationalTask {
  taskId: string;
  title: string;
  assignedUserId?: string;
  assignedUserName?: string;
  frequency: TaskFrequency;
  period?: string; // e.g. '2026-W35' or '2026-08'
  status?: TaskStatus;
  completed?: boolean;
  note?: string;
  description?: string;
  lastUpdate?: string;
  createdAt?: string;
}

export interface AdminInvitation {
  invitationId: string;
  email: string;
  fullName: string;
  role: UserRole;
  token: string;
  invitedByUserId: string;
  invitedByName: string;
  invitedAt: string;
  expiresAt: string;
  acceptedAt?: string;
  acceptedByUserId?: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
}

export interface EmailTemplate {
  templateId: string;
  name: string;
  nameAr?: string;
  templateKey?: string;
  description?: string;
  variables?: string[];
  language: 'ar' | 'en';
  subjectTemplate: string;
  bodyTemplate: string;
  updatedAt: string;
}

export interface EmailSyncState {
  mailbox: string;
  uidValidity: number;
  lastUid: number;
  lastSync: string;
  syncStatus: 'idle' | 'syncing' | 'error';
  lastError?: string;
  syncLog?: string[];
}

export interface SystemControls {
  create_request: boolean;
  send_email: boolean;
  reply_branch: boolean;
  close_request: boolean;
  reopen_request: boolean;
  file_upload: boolean;
  file_download: boolean;
  excel_import: boolean;
  excel_export: boolean;
  report_export: boolean;
  delete_files: boolean;
  delete_records: boolean;
  delete_conversations: boolean;
  archive: boolean;
  analytics: boolean;
  tasks: boolean;
  branch_management: boolean;
  user_management: boolean;
  admin_management: boolean;
  templates: boolean;
  audit_log: boolean;

  // Compatibility aliases
  upload_files?: boolean;
  download_files?: boolean;
  excel_upload?: boolean;
  excel_download?: boolean;
  export_reports?: boolean;
  view_archive?: boolean;
  view_analytics?: boolean;
  manage_branches?: boolean;
  manage_users?: boolean;
  manage_tasks?: boolean;
  view_audit_log?: boolean;
  edit_settings?: boolean;
  [key: string]: boolean | undefined;
}

export interface SystemSettings {
  centralEmail: string;
  centralEmailAddress?: string;
  centralDisplayName?: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass?: string;
  smtpPassConfigured: boolean;
  imapHost: string;
  imapPort: number;
  imapTls: boolean;
  imapUser: string;
  imapPass?: string;
  imapPassConfigured: boolean;
  slaHours: number;
  defaultSlaHours?: number;
  allowEmployeeDirectClose: boolean;
  autoSyncIntervalMinutes: number;
  controls?: SystemControls;
  updatedAt: string;
}

export interface UnmatchedEmail {
  id: string;
  internetMessageId: string;
  from: string;
  to: string[];
  subject: string;
  date: string;
  textBody: string;
  htmlBody?: string;
  inReplyTo?: string;
  references?: string[];
  suggestedRequestId?: string;
  suggestedConfidence?: number;
  reason?: string;
  attachments?: EmailAttachment[];
}

export interface BroadcastRequest {
  broadcastId: string;
  subject: string;
  actionId: string;
  notes: string;
  priority: PriorityLevel;
  totalBranches: number;
  createdAt: string;
  createdByName: string;
  requests: {
    requestId: string;
    branchId: string;
    branchName: string;
    status: RequestStatus;
    reference: string;
    hasReplied: boolean;
  }[];
}

export interface DashboardStats {
  totalRequests: number;
  openRequests: number;
  waitingBranch: number;
  newReplies: number;
  underProcessing: number;
  overdue: number;
  completed: number;
  closed: number;
  
  todayIncoming: number;
  todayOutgoing: number;
  todayRequests: number;
  todayReplies: number;
  todayCompleted: number;
  todayClosed: number;
  todayOverdue: number;
}

export interface BranchPerformanceMetric {
  branchId: string;
  branchNameAr: string;
  branchNameEn: string;
  totalRequests: number;
  pendingRequests: number;
  repliesReceived: number;
  noReplyCount: number;
  avgFirstReplyMinutes: number;
  avgResolutionHours: number;
  overduePercentage: number;
}

export interface EmployeePerformanceMetric {
  userId: string;
  fullName: string;
  email: string;
  totalRequests: number;
  completedRequests: number;
  pendingRequests: number;
  avgProcessingMinutes: number;
  avgResolutionHours: number;
  overdueCount: number;
  currentWorkload: number;
}
