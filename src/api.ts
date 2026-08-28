// API Client for SuleimanMail Frontend

import {
  User,
  Branch,
  ActionType,
  IPTRequest,
  IPTMessage,
  InternalNote,
  AuditLog,
  OperationalTask,
  AdminInvitation,
  EmailTemplate,
  EmailSyncState,
  SystemSettings,
  SystemControls,
  UnmatchedEmail,
  BroadcastRequest,
  DashboardStats,
  BranchPerformanceMetric,
  EmployeePerformanceMetric,
  RequestStatus,
  PriorityLevel
} from './types.js';

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('suleimanmail_token');
  }

  public setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('suleimanmail_token', token);
    } else {
      localStorage.removeItem('suleimanmail_token');
    }
  }

  public getToken(): string | null {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    // Set JSON content-type if not multipart FormData
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const cleanPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const targetUrl = cleanPath.startsWith('/api/') || cleanPath === '/api'
      ? cleanPath
      : `/api${cleanPath}`;

    const response = await fetch(targetUrl, {
      ...options,
      headers
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      if (isJson) {
        try {
          const errorData = await response.json();
          if (errorData.error) {
            errorMessage = errorData.error;
          } else if (errorData.errorEn) {
            errorMessage = errorData.errorEn;
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch (e) {
          // Ignore JSON parse error in error handler
        }
      } else {
        const text = await response.text();
        if (text.startsWith('<!doctype') || text.startsWith('<html')) {
          errorMessage = `API [${options.method || 'GET'} ${targetUrl}] returned HTML instead of JSON (Status ${response.status})`;
        } else if (text) {
          errorMessage = text.slice(0, 200);
        }
      }
      throw new Error(errorMessage);
    }

    if (!isJson) {
      const text = await response.text();
      throw new Error(`API [${options.method || 'GET'} ${targetUrl}] returned non-JSON content [${contentType || 'text/html'}]: ${text.slice(0, 150)}`);
    }

    return response.json() as Promise<T>;
  }

  // --- AUTH ---
  public async login(emailOrUserId: string, password: string): Promise<{ success: boolean; token: string; user: User }> {
    const res = await this.request<{ success?: boolean; token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: emailOrUserId, password })
    });
    if (res.token) {
      this.setToken(res.token);
    }
    return {
      success: true,
      token: res.token,
      user: res.user
    };
  }

  // Backward-compatible direct delegates (no OTP required)
  public async loginInitiate(emailOrUserId: string, password: string): Promise<any> {
    const res = await this.login(emailOrUserId, password);
    return {
      success: true,
      requireOtp: false,
      token: res.token,
      user: res.user
    };
  }

  public async loginVerifyOtp(emailOrUserId: string, otp: string): Promise<any> {
    return this.request('/auth/login-verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email: emailOrUserId, otp })
    });
  }

  public async loginResendOtp(emailOrUserId: string): Promise<any> {
    return { success: true, message: 'OTP is not required' };
  }

  public async getMe(): Promise<{ user: User }> {
    return this.request<{ user: User }>('/auth/me');
  }

  public async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  }

  public async verifyInvite(token: string): Promise<{
    valid: boolean;
    invitation: {
      email: string;
      fullName: string;
      role: 'super_admin' | 'admin' | 'employee';
      invitedByName: string;
      expiresAt: string;
      status: string;
    };
  }> {
    return this.request(`/auth/verify-invite?token=${encodeURIComponent(token)}`);
  }

  public async acceptInvite(token: string, password: string, fullName?: string): Promise<{ success: boolean; token: string; user: User }> {
    const res = await this.request<{ success: boolean; token: string; user: User }>('/auth/accept-invite', {
      method: 'POST',
      body: JSON.stringify({ token, password, fullName })
    });
    this.setToken(res.token);
    return res;
  }

  // --- DASHBOARD ---
  public async getStats(): Promise<DashboardStats> {
    return this.request<DashboardStats>('/dashboard/stats');
  }

  public async getTodayStats(): Promise<any> {
    return this.request<any>('/dashboard/today');
  }

  // --- REQUESTS ---
  public async getRequests(params?: {
    search?: string;
    status?: RequestStatus;
    branchId?: string;
    actionId?: string;
    priority?: PriorityLevel;
    isClosed?: boolean;
    isOverdue?: boolean;
    myOnly?: boolean;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<IPTRequest[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          query.set(key, String(val));
        }
      });
    }
    const qStr = query.toString();
    return this.request<IPTRequest[]>(`/requests${qStr ? `?${qStr}` : ''}`);
  }

  public async getRequestDetails(requestId: string): Promise<{
    request: IPTRequest;
    messages: IPTMessage[];
    attachments: any[];
    internalNotes: InternalNote[];
    auditLogs: AuditLog[];
  }> {
    return this.request(`/requests/${requestId}`);
  }

  public async createRequest(data: {
    branchId: string;
    actionId: string;
    subject: string;
    notes: string;
    priority: PriorityLevel;
    attachments?: File[];
  }): Promise<{ success: boolean; request: IPTRequest; messageId: string }> {
    const formData = new FormData();
    formData.append('branchId', data.branchId);
    formData.append('actionId', data.actionId);
    formData.append('subject', data.subject);
    formData.append('notes', data.notes);
    formData.append('priority', data.priority);

    if (data.attachments && data.attachments.length > 0) {
      data.attachments.forEach(file => {
        formData.append('attachments', file);
      });
    }

    return this.request<{ success: boolean; request: IPTRequest; messageId: string }>('/requests', {
      method: 'POST',
      body: formData
    });
  }

  public async replyToRequest(requestId: string, replyText: string, attachments?: File[]): Promise<{ success: boolean; message: IPTMessage }> {
    const formData = new FormData();
    formData.append('replyText', replyText);

    if (attachments && attachments.length > 0) {
      attachments.forEach(file => {
        formData.append('attachments', file);
      });
    }

    return this.request<{ success: boolean; message: IPTMessage }>(`/requests/${requestId}/reply`, {
      method: 'POST',
      body: formData
    });
  }

  public async sendBranchReply(requestId: string, data: {
    replyText: string;
    senderName?: string;
    branchEmail?: string;
    attachments?: File[];
  }): Promise<{ success: boolean; message: IPTMessage; request: IPTRequest }> {
    const formData = new FormData();
    formData.append('replyText', data.replyText);
    if (data.senderName) formData.append('senderName', data.senderName);
    if (data.branchEmail) formData.append('branchEmail', data.branchEmail);

    if (data.attachments && data.attachments.length > 0) {
      data.attachments.forEach(file => {
        formData.append('attachments', file);
      });
    }

    return this.request<{ success: boolean; message: IPTMessage; request: IPTRequest }>(`/requests/${requestId}/branch-reply`, {
      method: 'POST',
      body: formData
    });
  }

  public async updateRequestStatus(requestId: string, data: { status: RequestStatus; reason?: string; resolutionNotes?: string }): Promise<{ success: boolean; request: IPTRequest }> {
    return this.request(`/requests/${requestId}/status`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  public async reassignOwner(requestId: string, newOwnerUserId: string): Promise<{ success: boolean; request: IPTRequest }> {
    return this.request(`/requests/${requestId}/reassign`, {
      method: 'POST',
      body: JSON.stringify({ newOwnerUserId })
    });
  }

  public async addInternalNote(requestId: string, content: string): Promise<{ success: boolean; note: InternalNote }> {
    return this.request(`/requests/${requestId}/notes`, {
      method: 'POST',
      body: JSON.stringify({ content })
    });
  }

  // --- BROADCAST ---
  public async sendBroadcast(data: {
    actionId: string;
    subject: string;
    notes: string;
    priority?: PriorityLevel;
    branchIds?: string[];
  }): Promise<{ success: boolean; broadcastId: string; totalDispatched: number; requests?: any[] }> {
    return this.request('/broadcast', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  public async getBroadcasts(): Promise<BroadcastRequest[]> {
    return this.request<BroadcastRequest[]>('/broadcasts');
  }

  // --- BRANCHES ---
  public async getBranches(): Promise<Branch[]> {
    return this.request<Branch[]>('/branches');
  }

  public async addBranch(branchData: Partial<Branch>): Promise<Branch> {
    return this.request<Branch>('/branches', {
      method: 'POST',
      body: JSON.stringify(branchData)
    });
  }

  public async updateBranch(branchId: string, updates: Partial<Branch>): Promise<Branch> {
    return this.request<Branch>(`/branches/${branchId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  public async deleteBranch(branchId: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/branches/${branchId}`, {
      method: 'DELETE'
    });
  }

  public async resetBranches(): Promise<{ success: boolean; branches: Branch[] }> {
    return this.request<{ success: boolean; branches: Branch[] }>('/branches/reset', {
      method: 'POST'
    });
  }

  // --- ACTION TYPES ---
  public async getActionTypes(): Promise<ActionType[]> {
    return this.request<ActionType[]>('/action-types');
  }

  public async addActionType(data: Partial<ActionType>): Promise<ActionType> {
    return this.request<ActionType>('/action-types', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  public async updateActionType(actionId: string, updates: Partial<ActionType>): Promise<ActionType> {
    return this.request<ActionType>(`/action-types/${actionId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  // --- USERS & ADMINS ---
  public async getUsers(): Promise<User[]> {
    return this.request<User[]>('/users');
  }

  public async createUser(data: any): Promise<User> {
    return this.request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  public async addUser(data: any): Promise<User> {
    return this.createUser(data);
  }

  public async updateUser(userId: string, updates: any): Promise<User> {
    return this.request<User>(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  public async resetUserPassword(userId: string, newPassword: string): Promise<{ success: boolean; message: string; user?: User }> {
    return this.request<{ success: boolean; message: string; user?: User }>(`/users/${userId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword })
    });
  }

  public async changeUserRole(userId: string, role: string): Promise<{ success: boolean; user: User; message: string }> {
    return this.request<{ success: boolean; user: User; message: string }>(`/users/${userId}/change-role`, {
      method: 'POST',
      body: JSON.stringify({ role })
    });
  }

  public async toggleUserStatus(userId: string, active?: boolean): Promise<{ success: boolean; user: User; active: boolean }> {
    return this.request<{ success: boolean; user: User; active: boolean }>(`/users/${userId}/toggle-status`, {
      method: 'POST',
      body: active !== undefined ? JSON.stringify({ active }) : undefined
    });
  }

  public async deleteUser(userId: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/users/${userId}`, {
      method: 'DELETE'
    });
  }

  public async deleteRequest(requestId: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/requests/${requestId}`, {
      method: 'DELETE'
    });
  }

  public async deleteMessage(messageId: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/messages/${messageId}`, {
      method: 'DELETE'
    });
  }

  public async deleteAttachment(attachmentId: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/attachments/${attachmentId}`, {
      method: 'DELETE'
    });
  }

  public async inviteAdmin(email: string, fullName: string, role: string = 'admin', expiresInDays: number = 7): Promise<{
    success: boolean;
    invitation: AdminInvitation;
    inviteLink: string;
    emailSent: boolean;
    emailError?: string;
  }> {
    return this.request('/invitations', {
      method: 'POST',
      body: JSON.stringify({ email, fullName, role, expiresInDays })
    });
  }

  public async sendInvitation(email: string, fullName: string, role: string = 'employee', expiresInDays: number = 7): Promise<{
    success: boolean;
    invitation: AdminInvitation;
    inviteLink: string;
    emailSent: boolean;
    emailError?: string;
  }> {
    return this.request('/invitations', {
      method: 'POST',
      body: JSON.stringify({ email, fullName, role, expiresInDays })
    });
  }

  public async getInvitations(): Promise<AdminInvitation[]> {
    return this.request<AdminInvitation[]>('/invitations');
  }

  public async resendInvitation(invitationId: string, expiresInDays: number = 7): Promise<{
    success: boolean;
    invitation: AdminInvitation;
    inviteLink: string;
  }> {
    return this.request(`/invitations/${invitationId}/resend`, {
      method: 'POST',
      body: JSON.stringify({ expiresInDays })
    });
  }

  public async revokeInvitation(invitationId: string): Promise<{ success: boolean; invitation: AdminInvitation }> {
    return this.request(`/invitations/${invitationId}/revoke`, {
      method: 'POST'
    });
  }

  public async deleteInvitation(invitationId: string): Promise<{ success: boolean }> {
    return this.request(`/invitations/${invitationId}`, {
      method: 'DELETE'
    });
  }

  // --- TASKS ---
  public async getTasks(): Promise<OperationalTask[]> {
    return this.request<OperationalTask[]>('/tasks');
  }

  public async addTask(task: Partial<OperationalTask>): Promise<OperationalTask> {
    return this.request<OperationalTask>('/tasks', {
      method: 'POST',
      body: JSON.stringify(task)
    });
  }

  public async updateTask(taskId: string, updates: Partial<OperationalTask>): Promise<OperationalTask> {
    return this.request<OperationalTask>(`/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  public async deleteTask(taskId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/tasks/${taskId}`, {
      method: 'DELETE'
    });
  }

  // --- EMAIL SYNC & UNMATCHED ---
  public async syncEmail(): Promise<{ success: boolean; syncedCount: number; unmatchedCount: number; logs: string[] }> {
    return this.request('/email/sync', { method: 'POST' });
  }

  public async getSyncState(): Promise<EmailSyncState> {
    return this.request<EmailSyncState>('/email/sync-state');
  }

  public async getUnmatchedEmails(): Promise<UnmatchedEmail[]> {
    return this.request<UnmatchedEmail[]>('/email/unmatched');
  }

  public async linkUnmatchedEmail(unmatchedId: string, targetRequestId: string): Promise<{ success: boolean }> {
    return this.request('/email/link-unmatched', {
      method: 'POST',
      body: JSON.stringify({ unmatchedId, targetRequestId })
    });
  }

  public async deleteUnmatchedEmail(unmatchedId: string): Promise<{ success: boolean }> {
    return this.request(`/email/unmatched/${unmatchedId}`, {
      method: 'DELETE'
    });
  }

  public async convertUnmatchedToRequest(data: {
    unmatchedId: string;
    branchId: string;
    actionId: string;
    priority?: string;
    additionalNotes?: string;
  }): Promise<{ success: boolean; request: IPTRequest; message: IPTMessage }> {
    return this.request('/email/convert-unmatched', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  public async testSmtp(testRecipient?: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return this.request('/email/test-smtp', {
      method: 'POST',
      body: JSON.stringify({ testRecipient })
    });
  }

  public async testImap(): Promise<{ success: boolean; syncedCount: number; logs: string[] }> {
    return this.request('/email/test-imap', { method: 'POST' });
  }

  // --- ANALYTICS ---
  public async getBranchAnalytics(): Promise<BranchPerformanceMetric[]> {
    return this.request<BranchPerformanceMetric[]>('/analytics/branches');
  }

  public async getEmployeeAnalytics(): Promise<EmployeePerformanceMetric[]> {
    return this.request<EmployeePerformanceMetric[]>('/analytics/employees');
  }

  // --- AUDIT LOGS ---
  public async getAuditLogs(limit: number = 500): Promise<AuditLog[]> {
    return this.request<AuditLog[]>(`/audit-logs?limit=${limit}`);
  }

  // --- SETTINGS & CONTROLS ---
  public async getSettings(): Promise<SystemSettings> {
    return this.request<SystemSettings>('/settings');
  }

  public async updateSettings(updates: Partial<SystemSettings>): Promise<SystemSettings> {
    return this.request<SystemSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  public async getSystemControls(): Promise<{ success: boolean; controls: SystemControls }> {
    const res = await this.request<{ success?: boolean; controls: SystemControls }>('/system-controls');
    return {
      success: true,
      controls: res.controls
    };
  }

  public async updateSystemControls(controls: Partial<SystemControls>): Promise<{ success: boolean; message: string; controls: SystemControls }> {
    return this.request<{ success: boolean; message: string; controls: SystemControls }>('/system-controls', {
      method: 'PUT',
      body: JSON.stringify({ controls })
    });
  }

  // --- TEMPLATES ---
  public async getTemplates(): Promise<EmailTemplate[]> {
    return this.request<EmailTemplate[]>('/templates');
  }

  public async updateTemplate(templateId: string, updates: Partial<EmailTemplate>): Promise<EmailTemplate> {
    return this.request<EmailTemplate>(`/templates/${templateId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  // --- EXCEL IMPORT / EXPORT ---
  public getExportUrl(type: 'requests' | 'closed' | 'branches' | 'employees' | 'audit'): string {
    return `/api/excel/export/${type}`;
  }

  public getTemplateUrl(type: 'branches' | 'employees' | 'historical_requests' | 'actions'): string {
    return `/api/excel/template/${type}`;
  }

  public async validateExcel(file: File, importType: string): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('importType', importType);

    return this.request('/excel/validate', {
      method: 'POST',
      body: formData
    });
  }

  public async commitExcelImport(validationResult: any): Promise<{ success: boolean; imported: number }> {
    return this.request('/excel/commit', {
      method: 'POST',
      body: JSON.stringify({ validationResult })
    });
  }
}

export const api = new ApiClient();
