import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import {
  User,
  Branch,
  ActionType,
  IPTRequest,
  IPTMessage,
  EmailAttachment,
  InternalNote,
  AuditLog,
  OperationalTask,
  AdminInvitation,
  EmailTemplate,
  EmailSyncState,
  SystemSettings,
  UnmatchedEmail,
  BroadcastRequest,
  DashboardStats,
  BranchPerformanceMetric,
  EmployeePerformanceMetric,
  RequestStatus,
  PriorityLevel,
  UserRole,
  SystemControls
} from '../src/types.js';

export const DEFAULT_SYSTEM_CONTROLS: SystemControls = {
  create_request: true,
  send_email: true,
  reply_branch: true,
  close_request: true,
  reopen_request: true,
  file_upload: true,
  file_download: true,
  excel_import: true,
  excel_export: true,
  report_export: true,
  delete_files: true,
  delete_records: true,
  delete_conversations: true,
  archive: true,
  analytics: true,
  tasks: true,
  branch_management: true,
  user_management: true,
  admin_management: true,
  templates: true,
  audit_log: true,

  // Compatibility aliases
  upload_files: true,
  download_files: true,
  excel_upload: true,
  excel_download: true,
  export_reports: true,
  view_archive: true,
  view_analytics: true,
  manage_branches: true,
  manage_users: true,
  manage_tasks: true,
  view_audit_log: true,
  edit_settings: true
};

interface DatabaseSchema {
  users: (User & { passwordHash: string })[];
  branches: Branch[];
  actionTypes: ActionType[];
  requests: IPTRequest[];
  messages: IPTMessage[];
  attachments: EmailAttachment[];
  internalNotes: InternalNote[];
  auditLogs: AuditLog[];
  tasks: OperationalTask[];
  invitations: AdminInvitation[];
  templates: EmailTemplate[];
  settings: SystemSettings;
  syncState: EmailSyncState;
  unmatchedEmails: UnmatchedEmail[];
  broadcasts: BroadcastRequest[];
  messageIndex: Record<string, string>; // internetMessageId -> requestId
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'suleimanmail_db.json');
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Initial 21 Branches as strictly mandated
const INITIAL_BRANCHES: Omit<Branch, 'createdAt' | 'updatedAt'>[] = [
  { branchId: 'BR-01', branchCode: 'BR-01', branchNameAr: 'الهايبر / مستودع الهايبر', branchNameEn: 'Hyper / Hyper Warehouse', branchEmail: 'dab.branch@shatialwasl.com.sa', alternativeEmails: ['dab.branch@shatialwasl.com.sa'], alternateEmails: ['dab.branch@shatialwasl.com.sa'], aliases: ['الهايبر', 'Hyper', 'مستودع الهايبر', 'dab'], isWarehouse: true, active: true },
  { branchId: 'BR-02', branchCode: 'BR-02', branchNameAr: 'الفاخرية / مستودع الفاخرية', branchNameEn: 'Fakhreah / Fakhreah Warehouse', branchEmail: 'fakhreah.branch@shatialwasl.com.sa', alternativeEmails: ['fakhreah.branch@shatialwasl.com.sa'], alternateEmails: ['fakhreah.branch@shatialwasl.com.sa'], aliases: ['الفاخرية', 'Fakhreah', 'Fakhriyah', 'مستودع الفاخرية'], isWarehouse: true, active: true },
  { branchId: 'BR-03', branchCode: 'BR-03', branchNameAr: 'الشاطئ / مستودع الشاطئ', branchNameEn: 'Shati / Shati Warehouse', branchEmail: 'shati.branch@shatialwasl.com.sa', alternativeEmails: ['shati.branch@shatialwasl.com.sa'], alternateEmails: ['shati.branch@shatialwasl.com.sa'], aliases: ['الشاطئ', 'Shati', 'مستودع الشاطئ'], isWarehouse: true, active: true },
  { branchId: 'BR-04', branchCode: 'BR-04', branchNameAr: 'المنتزه / مستودع الظهران المنتزه', branchNameEn: 'Montazah / Dammam Montazah Warehouse', branchEmail: 'montazah.branch@shatialwasl.com.sa', alternativeEmails: ['montazah.branch@shatialwasl.com.sa'], alternateEmails: ['montazah.branch@shatialwasl.com.sa'], aliases: ['المنتزه', 'الظهران المنتزه', 'Montazah', 'Dammam Montazah', 'مستودع المنتزه'], isWarehouse: true, active: true },
  { branchId: 'BR-05', branchCode: 'BR-05', branchNameAr: 'الضاحية / مستودع الضاحية', branchNameEn: 'Dahiyah / Dahiyah Warehouse', branchEmail: 'kingfahd.branch@shatialwasl.com.sa', alternativeEmails: ['kingfahd.branch@shatialwasl.com.sa'], alternateEmails: ['kingfahd.branch@shatialwasl.com.sa'], aliases: ['الضاحية', 'Dahiyah', 'kingfahd', 'مستودع الضاحية'], isWarehouse: true, active: true },
  { branchId: 'BR-06', branchCode: 'BR-06', branchNameAr: 'تاروت / مستودع تاروت', branchNameEn: 'Taroot / Taroot Warehouse', branchEmail: 'taroot.branch@shatialwasl.com.sa', alternativeEmails: ['taroot.branch@shatialwasl.com.sa'], alternateEmails: ['taroot.branch@shatialwasl.com.sa'], aliases: ['تاروت', 'Taroot', 'Tarut', 'مستودع تاروت'], isWarehouse: true, active: true },
  { branchId: 'BR-07', branchCode: 'BR-07', branchNameAr: 'سيهات / مستودع سيهات', branchNameEn: 'Sehat / Sehat Warehouse', branchEmail: 'sehat.branch@shatialwasl.com.sa', alternativeEmails: ['sehat.branch@shatialwasl.com.sa'], alternateEmails: ['sehat.branch@shatialwasl.com.sa'], aliases: ['سيهات', 'Sehat', 'Saihat', 'مستودع سيهات'], isWarehouse: true, active: true },
  { branchId: 'BR-08', branchCode: 'BR-08', branchNameAr: 'العزيزية / مستودع العزيزية', branchNameEn: 'Aziziyah / Aziziyah Warehouse', branchEmail: 'azizieyh.branch@shatialwasl.com.sa', alternativeEmails: ['azizieyh.branch@shatialwasl.com.sa'], alternateEmails: ['azizieyh.branch@shatialwasl.com.sa'], aliases: ['العزيزية', 'Aziziyah', 'Azizieyh', 'مستودع العزيزية'], isWarehouse: true, active: true },
  { branchId: 'BR-09', branchCode: 'BR-09', branchNameAr: 'العليا / مستودع العليا', branchNameEn: 'Olaya / Olaya Warehouse', branchEmail: 'olaya.branch@shatialwasl.com.sa', alternativeEmails: ['olaya.branch@shatialwasl.com.sa'], alternateEmails: ['olaya.branch@shatialwasl.com.sa'], aliases: ['العليا', 'Olaya', 'مستودع العليا'], isWarehouse: true, active: true },
  { branchId: 'BR-10', branchCode: 'BR-10', branchNameAr: 'بستان / مستودع البستان', branchNameEn: 'Bustan / Bustan Warehouse', branchEmail: 'bustan.branch@shatialwasl.com.sa', alternativeEmails: ['bustan.branch@shatialwasl.com.sa'], alternateEmails: ['bustan.branch@shatialwasl.com.sa'], aliases: ['بستان', 'البستان', 'Bustan', 'مستودع البستان'], isWarehouse: true, active: true },
  { branchId: 'BR-11', branchCode: 'BR-11', branchNameAr: 'الجبيل / مستودع الجبيل', branchNameEn: 'Jubail / Jubail Warehouse', branchEmail: 'merqab.branch@shatialwasl.com.sa', alternativeEmails: ['merqab.branch@shatialwasl.com.sa'], alternateEmails: ['merqab.branch@shatialwasl.com.sa'], aliases: ['الجبيل', 'Jubail', 'merqab', 'المرقاب', 'مستودع الجبيل'], isWarehouse: true, active: true },
  { branchId: 'BR-12', branchCode: 'BR-12', branchNameAr: 'الحفر / مستودع حفر الباطن', branchNameEn: 'Hafar / Hafar Al-Batin Warehouse', branchEmail: 'masyaf.branch@shatialwasl.com.sa', alternativeEmails: ['masyaf.branch@shatialwasl.com.sa'], alternateEmails: ['masyaf.branch@shatialwasl.com.sa'], aliases: ['الحفر', 'حفر الباطن', 'Hafar', 'masyaf', 'المصيف', 'مستودع الحفر'], isWarehouse: true, active: true },
  { branchId: 'BR-13', branchCode: 'BR-13', branchNameAr: 'المبرز / مستودع المبرز', branchNameEn: 'Mubarraz / Mubarraz Warehouse', branchEmail: 'mubarraz.branch@shatialwasl.com.sa', alternativeEmails: ['mubarraz.branch@shatialwasl.com.sa'], alternateEmails: ['mubarraz.branch@shatialwasl.com.sa'], aliases: ['المبرز', 'Mubarraz', 'مستودع المبرز'], isWarehouse: true, active: true },
  { branchId: 'BR-14', branchCode: 'BR-14', branchNameAr: 'الهفوف / مستودع فرع السلمانية', branchNameEn: 'Hofuf / Salmanyeh Branch Warehouse', branchEmail: 'salmanyeh.branch@shatialwasl.com.sa', alternativeEmails: ['salmanyeh.branch@shatialwasl.com.sa'], alternateEmails: ['salmanyeh.branch@shatialwasl.com.sa'], aliases: ['الهفوف', 'السلمانية', 'Hofuf', 'Salmanyeh', 'مستودع الهفوف'], isWarehouse: true, active: true },
  { branchId: 'BR-15', branchCode: 'BR-15', branchNameAr: 'شهابي / مستودع الشهابي', branchNameEn: 'Shehabi / Shehabi Warehouse', branchEmail: 'shehab.branch@shatialwasl.com.sa', alternativeEmails: ['shehab.branch@shatialwasl.com.sa'], alternateEmails: ['shehab.branch@shatialwasl.com.sa'], aliases: ['شهابي', 'الشهابي', 'Shehabi', 'shehab', 'مستودع الشهابي'], isWarehouse: true, active: true },
  { branchId: 'BR-16', branchCode: 'BR-16', branchNameAr: 'الخفجي / مستودع الخفجي', branchNameEn: 'Khafji / Khafji Warehouse', branchEmail: 'jawhara.branch@shatialwasl.com.sa', alternativeEmails: ['jawhara.branch@shatialwasl.com.sa'], alternateEmails: ['jawhara.branch@shatialwasl.com.sa'], aliases: ['الخفجي', 'Khafji', 'jawhara', 'الجوهرة', 'مستودع الخفجي'], isWarehouse: true, active: true },
  { branchId: 'BR-17', branchCode: 'BR-17', branchNameAr: 'مستودع الفرسان / الفرسان', branchNameEn: 'Fursan Warehouse / Fursan', branchEmail: 'for.branch@shatialwasl.com.sa', alternativeEmails: ['for.branch@shatialwasl.com.sa'], alternateEmails: ['for.branch@shatialwasl.com.sa'], aliases: ['الفرسان', 'مستودع الفرسان', 'Fursan', 'for'], isWarehouse: true, active: true },
  { branchId: 'BR-18', branchCode: 'BR-18', branchNameAr: 'الاونلاين / مستودع اونلاين', branchNameEn: 'Online / Online Warehouse', branchEmail: 'onlineinventory@shatialwasl.com.sa', alternativeEmails: ['onlineinventory@shatialwasl.com.sa'], alternateEmails: ['onlineinventory@shatialwasl.com.sa'], aliases: ['الاونلاين', 'اونلاين', 'Online', 'onlineinventory', 'مستودع اونلاين'], isWarehouse: true, active: true },
  { branchId: 'BR-19', branchCode: 'BR-19', branchNameAr: 'الرياض نرجس / فرع النرجس', branchNameEn: 'Riyadh Narjis / Narjis Branch', branchEmail: 'riyadh@shatialwasl.com.sa', alternativeEmails: ['riyadh@shatialwasl.com.sa'], alternateEmails: ['riyadh@shatialwasl.com.sa'], aliases: ['نرجس', 'النرجس', 'الرياض نرجس', 'Narjis', 'Riyadh', 'فرع النرجس'], isWarehouse: false, active: true },
  { branchId: 'BR-20', branchCode: 'BR-20', branchNameAr: 'الرئيسي الفرسان', branchNameEn: 'Main Al Fursan', branchEmail: 'main.fursan@shatialwasl.com.sa', alternativeEmails: ['main.fursan@shatialwasl.com.sa'], alternateEmails: ['main.fursan@shatialwasl.com.sa'], aliases: ['الرئيسي الفرسان', 'Main Fursan', 'فرع الفرسان الرئيسي'], isWarehouse: false, active: true },
  { branchId: 'BR-21', branchCode: 'BR-21', branchNameAr: 'الرئيسي الخالدية', branchNameEn: 'Main Al Khalidiyah', branchEmail: 'main.khalidiyah@shatialwasl.com.sa', alternativeEmails: ['main.khalidiyah@shatialwasl.com.sa'], alternateEmails: ['main.khalidiyah@shatialwasl.com.sa'], aliases: ['الرئيسي الخالدية', 'Main Khalidiyah', 'فرع الخالدية الرئيسي'], isWarehouse: false, active: true },
];

const INITIAL_ACTION_TYPES: Omit<ActionType, 'createdAt'>[] = [
  { actionId: 'ACT-01', nameAr: 'جرد سوالب', nameEn: 'Negative Stock Discrepancy Audit', active: true, order: 1 },
  { actionId: 'ACT-02', nameAr: 'طلب نواقص من المستودعات إلى الفروع', nameEn: 'Warehouse to Branch Shortage Request', active: true, order: 2 },
  { actionId: 'ACT-03', nameAr: 'طلب تحويل من فرع إلى فرع', nameEn: 'Branch to Branch Transfer Request', active: true, order: 3 },
  { actionId: 'ACT-04', nameAr: 'جرد تحت المعالجة', nameEn: 'Inventory Under Processing', active: true, order: 4 },
  { actionId: 'ACT-05', nameAr: 'التحقق من المنتجات المتوقفة عن البيع آخر 15 يومًا', nameEn: 'Discontinued Sales Verification (Last 15 Days)', active: true, order: 5 },
  { actionId: 'ACT-06', nameAr: 'التحقق من المنتجات الراكدة', nameEn: 'Dead Stock Verification', active: true, order: 6 },
  { actionId: 'ACT-07', nameAr: 'التحويلات الدورية بين الفروع', nameEn: 'Periodic Branch Transfers', active: true, order: 7 },
  { actionId: 'ACT-08', nameAr: 'تقرير المنتجات التي لا توجد عليها مبيعات خلال 30 يومًا', nameEn: 'Zero Sales Report (Last 30 Days)', active: true, order: 8 },
];

class Database {
  private data: DatabaseSchema;
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor() {
    this.data = this.load();
    this.ensureInitialData();
  }

  private load(): DatabaseSchema {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(raw);
      } catch (err) {
        console.error('Error reading database file, initializing defaults:', err);
      }
    }
    return this.getDefaultData();
  }

  private getDefaultData(): DatabaseSchema {
    const now = new Date().toISOString();
    // Default password for everyone is 'Admin@2025'
    const defaultPasswordHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'Admin@2025', 10);
    const employeePasswordHash = bcrypt.hashSync('Admin@2025', 10);

    return {
      users: [
        {
          userId: 'USR-SUPERADMIN',
          fullName: 'Suleiman Abdo - مدير النظام العام (Super Admin)',
          email: 'suleimanabdo@shatialwasl.com.sa',
          role: 'super_admin',
          active: true,
          createdAt: now,
          updatedAt: now,
          passwordHash: defaultPasswordHash,
        },
        {
          userId: 'USR-ADMIN-INFIMART',
          fullName: 'Infimart BD - مسؤول العمليات (Admin)',
          email: 'infimartbd@gmail.com',
          role: 'admin',
          active: true,
          createdAt: now,
          updatedAt: now,
          passwordHash: defaultPasswordHash,
        },
        {
          userId: 'USR-YASER',
          fullName: 'ياسر محمد - Yaser Mohammed',
          email: 'yaser@suleiman.com',
          role: 'employee',
          active: true,
          createdAt: now,
          updatedAt: now,
          passwordHash: employeePasswordHash,
        }
      ],
      branches: INITIAL_BRANCHES.map(b => ({
        ...b,
        createdAt: now,
        updatedAt: now
      })),
      actionTypes: INITIAL_ACTION_TYPES.map(a => ({
        ...a,
        createdAt: now
      })),
      requests: [],
      messages: [],
      attachments: [],
      internalNotes: [],
      auditLogs: [
        {
          auditId: 'AUD-' + Date.now(),
          action: 'SYSTEM_INITIALIZED',
          performedByUserId: 'USR-SUPERADMIN',
          performedByName: 'Suleiman Abdo (Super Admin)',
          timestamp: now,
          details: 'SuleimanMail production database initialized with 21 branch records.'
        }
      ],
      tasks: [],
      invitations: [],
      templates: [
        {
          templateId: 'TPL-AR-01',
          name: 'القالب الرسمي لطلب فرع (عربي)',
          language: 'ar',
          subjectTemplate: 'طلب: {{actionName}} | المرجع: {{reference}}',
          bodyTemplate: `إدارة الـ IPT - SuleimanMail
المرجع: {{reference}}
الفرع: {{branchName}}
نوع الإجراء: {{actionName}}
الموظف المسؤول: {{ownerName}}

نص الطلب والتفاصيل:
{{notes}}

--------------------------------------------------
تنبيه هام للفرع:
يرجى الرد على نفس هذا الإيميل للحفاظ على رقم المرجع واستمرار المحادثة وسرعة المعالجة.`,
          updatedAt: now
        },
        {
          templateId: 'TPL-EN-01',
          name: 'Official Branch Request Template (English)',
          language: 'en',
          subjectTemplate: 'Request: {{actionName}} | Ref: {{reference}}',
          bodyTemplate: `IPT Management - SuleimanMail
Reference: {{reference}}
Branch: {{branchName}}
Action: {{actionName}}
Assigned Owner: {{ownerName}}

Directives & Details:
{{notes}}

--------------------------------------------------
Important Notice for Branch:
Please click Reply on this exact email to maintain the reference thread and SLA tracking.`,
          updatedAt: now
        }
      ],
      settings: {
        centralEmail: process.env.CENTRAL_EMAIL || 'suleimanabdo@shatialwasl.com.sa',
        centralEmailAddress: process.env.CENTRAL_EMAIL || 'suleimanabdo@shatialwasl.com.sa',
        centralDisplayName: 'IPT Central - SuleimanMail',
        smtpHost: process.env.EMAIL_SMTP_HOST || 'smtp.gmail.com',
        smtpPort: parseInt(process.env.EMAIL_SMTP_PORT || '587', 10),
        smtpSecure: false,
        smtpUser: process.env.EMAIL_SMTP_USER || 'suleimanabdo@shatialwasl.com.sa',
        smtpPassConfigured: Boolean(process.env.EMAIL_SMTP_PASS),
        imapHost: process.env.EMAIL_IMAP_HOST || 'imap.gmail.com',
        imapPort: parseInt(process.env.EMAIL_IMAP_PORT || '993', 10),
        imapTls: true,
        imapUser: process.env.EMAIL_IMAP_USER || 'suleimanabdo@shatialwasl.com.sa',
        imapPassConfigured: Boolean(process.env.EMAIL_IMAP_PASS),
        slaHours: 10,
        allowEmployeeDirectClose: true,
        autoSyncIntervalMinutes: 5,
        controls: { ...DEFAULT_SYSTEM_CONTROLS },
        updatedAt: now,
      },
      syncState: {
        mailbox: 'INBOX',
        uidValidity: 0,
        lastUid: 0,
        lastSync: now,
        syncStatus: 'idle',
        syncLog: ['System ready for mail synchronization.']
      },
      unmatchedEmails: [],
      broadcasts: [],
      messageIndex: {}
    };
  }

  private ensureInitialData() {
    let modified = false;
    const now = new Date().toISOString();

    // Ensure system controls and central mailbox are initialized in settings
    if (!this.data.settings) {
      this.data.settings = this.getDefaultData().settings;
      modified = true;
    } else {
      // Enforce the real central mailbox is suleimanabdo@shatialwasl.com.sa, NOT infimartbd@gmail.com
      if (!this.data.settings.centralEmail || this.data.settings.centralEmail.toLowerCase().includes('infimartbd@gmail.com')) {
        this.data.settings.centralEmail = 'suleimanabdo@shatialwasl.com.sa';
        this.data.settings.centralEmailAddress = 'suleimanabdo@shatialwasl.com.sa';
        modified = true;
      }
      if (this.data.settings.smtpUser && this.data.settings.smtpUser.toLowerCase().includes('infimartbd@gmail.com')) {
        this.data.settings.smtpUser = 'suleimanabdo@shatialwasl.com.sa';
        modified = true;
      }
      if (this.data.settings.imapUser && this.data.settings.imapUser.toLowerCase().includes('infimartbd@gmail.com')) {
        this.data.settings.imapUser = 'suleimanabdo@shatialwasl.com.sa';
        modified = true;
      }
      if (!this.data.settings.controls) {
        this.data.settings.controls = { ...DEFAULT_SYSTEM_CONTROLS };
        modified = true;
      } else {
        // Backfill any missing controls
        for (const [k, v] of Object.entries(DEFAULT_SYSTEM_CONTROLS)) {
          if ((this.data.settings.controls as any)[k] === undefined) {
            (this.data.settings.controls as any)[k] = v;
            modified = true;
          }
        }
      }
    }

    // Ensure default admin/user accounts
    this.createDefaultAccount();

    // Ensure all 21 branches exist and backfill codes/aliases/warehouse flags
    for (const initB of INITIAL_BRANCHES) {
      const existing = this.data.branches.find(b => b.branchId === initB.branchId);
      if (!existing) {
        this.data.branches.push({
          ...initB,
          createdAt: now,
          updatedAt: now
        });
        modified = true;
      } else {
        // Sync or backfill official email and names
        if (!existing.branchCode) {
          existing.branchCode = initB.branchCode || initB.branchId;
          modified = true;
        }
        if (existing.isWarehouse === undefined) {
          existing.isWarehouse = initB.isWarehouse;
          modified = true;
        }
        if (existing.branchEmail !== initB.branchEmail) {
          existing.branchEmail = initB.branchEmail;
          modified = true;
        }
        if (existing.branchNameAr !== initB.branchNameAr) {
          existing.branchNameAr = initB.branchNameAr;
          modified = true;
        }
        if (existing.branchNameEn !== initB.branchNameEn) {
          existing.branchNameEn = initB.branchNameEn;
          modified = true;
        }
        if (initB.aliases && (!existing.aliases || existing.aliases.length === 0)) {
          existing.aliases = initB.aliases;
          modified = true;
        }
        if (initB.alternateEmails) {
          existing.alternateEmails = initB.alternateEmails;
          existing.alternativeEmails = initB.alternateEmails;
          modified = true;
        }
      }
    }

    // Ensure action types exist
    for (const initA of INITIAL_ACTION_TYPES) {
      const exists = this.data.actionTypes.some(a => a.actionId === initA.actionId);
      if (!exists) {
        this.data.actionTypes.push({
          ...initA,
          createdAt: now
        });
        modified = true;
      }
    }

    if (modified) {
      this.persist();
    }
  }

  // Automatic default admin accounts creator function
  public createDefaultAccount() {
    const superAdminEmail = 'suleimanabdo@shatialwasl.com.sa';
    const secondAdminEmail = 'infimartbd@gmail.com';
    const defaultPass = process.env.ADMIN_PASSWORD || 'Admin@2025';
    const now = new Date().toISOString();

    // 1. Super Admin Account: suleimanabdo@shatialwasl.com.sa
    const superAdminUser = this.getUserByEmail(superAdminEmail);
    if (!superAdminUser) {
      const hashedPassword = bcrypt.hashSync(defaultPass, 10);
      this.data.users.unshift({
        userId: 'USR-SUPERADMIN',
        fullName: 'Suleiman Abdo - مدير النظام العام (Super Admin)',
        email: superAdminEmail.toLowerCase().trim(),
        role: 'super_admin',
        active: true,
        createdAt: now,
        updatedAt: now,
        passwordHash: hashedPassword
      });
      this.save();
      console.log(`[SuleimanMail] Super Admin account created for ${superAdminEmail}`);
    } else {
      let updated = false;
      if (!superAdminUser.active) {
        superAdminUser.active = true;
        updated = true;
      }
      if (superAdminUser.role !== 'super_admin') {
        superAdminUser.role = 'super_admin';
        updated = true;
      }
      // If user has no passwordHash set at all, seed it once
      if (!superAdminUser.passwordHash) {
        superAdminUser.passwordHash = bcrypt.hashSync(defaultPass, 10);
        updated = true;
      }
      if (updated) {
        superAdminUser.updatedAt = now;
        this.save();
      }
    }

    // 2. Second Admin Account: infimartbd@gmail.com
    const secondAdminUser = this.getUserByEmail(secondAdminEmail);
    if (!secondAdminUser) {
      const hashedPassword = bcrypt.hashSync(defaultPass, 10);
      this.data.users.push({
        userId: 'USR-ADMIN-INFIMART',
        fullName: 'Infimart BD - مسؤول العمليات (Admin)',
        email: secondAdminEmail.toLowerCase().trim(),
        role: 'admin',
        active: true,
        createdAt: now,
        updatedAt: now,
        passwordHash: hashedPassword
      });
      this.save();
      console.log(`[SuleimanMail] Second Admin account created for ${secondAdminEmail}`);
    } else {
      let updated = false;
      if (!secondAdminUser.active) {
        secondAdminUser.active = true;
        updated = true;
      }
      // Guarantee it is at least an admin
      if (secondAdminUser.role !== 'admin' && secondAdminUser.role !== 'super_admin') {
        secondAdminUser.role = 'admin';
        updated = true;
      }
      // If user has no passwordHash set at all, seed it once
      if (!secondAdminUser.passwordHash) {
        secondAdminUser.passwordHash = bcrypt.hashSync(defaultPass, 10);
        updated = true;
      }
      if (updated) {
        secondAdminUser.updatedAt = now;
        this.save();
      }
    }
  }

  private persist() {
    try {
      const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
      fs.writeFileSync(tempFile, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempFile, DB_FILE);
    } catch (err) {
      console.error('Failed to write database file:', err);
    }
  }

  public save() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => {
      this.persist();
    }, 100);
  }

  // --- USERS & AUTH ---
  public getUsers(): User[] {
    return this.data.users.map(({ passwordHash, ...user }) => user);
  }

  public getUserById(userId: string): (User & { passwordHash: string }) | undefined {
    return this.data.users.find(u => u.userId === userId);
  }

  public getUserByEmail(email: string): (User & { passwordHash: string }) | undefined {
    const clean = email.trim().toLowerCase();
    return this.data.users.find(u => u.email.trim().toLowerCase() === clean);
  }

  public getUserByEmailOrId(identifier: string): (User & { passwordHash: string }) | undefined {
    const clean = identifier.trim().toLowerCase();
    return this.data.users.find(u => 
      u.email.trim().toLowerCase() === clean || 
      u.userId.trim().toLowerCase() === clean ||
      u.userId.trim() === identifier.trim()
    );
  }

  public createUser(user: Omit<User, 'createdAt' | 'updatedAt'> & { password: string }): User {
    const now = new Date().toISOString();
    const passwordHash = bcrypt.hashSync(user.password, 10);
    const newUser = {
      userId: user.userId,
      fullName: user.fullName,
      email: user.email.toLowerCase().trim(),
      role: user.role,
      active: user.active ?? true,
      createdAt: now,
      updatedAt: now,
      passwordHash,
    };
    this.data.users.push(newUser);
    this.save();
    const { passwordHash: _, ...result } = newUser;
    return result;
  }

  public updateUser(userId: string, updates: Partial<User> & { password?: string }): User | null {
    const userIndex = this.data.users.findIndex(u => u.userId === userId);
    if (userIndex === -1) return null;

    const existing = this.data.users[userIndex];
    const isPrimarySuperAdmin = existing.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || existing.userId === 'USR-SUPERADMIN';

    if (updates.fullName) existing.fullName = updates.fullName.trim();
    if (updates.email) existing.email = updates.email.toLowerCase().trim();
    
    // Protect primary super admin from role demotion or suspension
    if (updates.role) {
      if (isPrimarySuperAdmin && updates.role !== 'super_admin') {
        // Keep permanent super_admin
        existing.role = 'super_admin';
      } else {
        existing.role = updates.role;
      }
    }

    if (typeof updates.active === 'boolean') {
      if (isPrimarySuperAdmin) {
        existing.active = true; // Super admin cannot be deactivated
      } else {
        existing.active = updates.active;
      }
    }

    if (updates.employeeCode !== undefined) existing.employeeCode = updates.employeeCode;
    if (updates.phone !== undefined) existing.phone = updates.phone;
    if (updates.lastLoginAt) existing.lastLoginAt = updates.lastLoginAt;
    if (updates.password) {
      existing.passwordHash = bcrypt.hashSync(updates.password, 10);
    }
    existing.updatedAt = new Date().toISOString();
    this.save();

    const { passwordHash: _, ...result } = existing;
    return result;
  }

  public deleteUser(userId: string): boolean {
    const userIndex = this.data.users.findIndex(u => u.userId === userId);
    if (userIndex === -1) return false;

    const user = this.data.users[userIndex];
    // Protection: Permanent Super Admin or any super_admin cannot be deleted
    if (user.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || user.userId === 'USR-SUPERADMIN' || user.role === 'super_admin') {
      return false;
    }

    this.data.users.splice(userIndex, 1);
    this.save();
    return true;
  }

  // --- OTP & AUTHENTICATION FLOW ---
  private otpMap: Map<string, { code: string; email: string; userId: string; expiresAt: number; attempts: number }> = new Map();

  public createLoginOtp(emailOrId: string): { success: boolean; user?: User; otp?: string; expiresInSeconds?: number; error?: string; errorEn?: string } {
    const user = this.getUserByEmailOrId(emailOrId);
    if (!user) {
      return {
        success: false,
        error: `الحساب (${emailOrId}) غير مسجل في النظام.`,
        errorEn: `User identifier (${emailOrId}) is not registered in the system.`
      };
    }
    if (!user.active) {
      return {
        success: false,
        error: 'الحساب معطل حالياً من قبل مدير النظام. يرجى التواصل مع المسؤول.',
        errorEn: 'User account is currently deactivated. Please contact the administrator.'
      };
    }

    // Generate clean 6-digit random code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const normalizedEmail = user.email.toLowerCase().trim();
    const expiresInSeconds = 600; // 10 minutes

    this.otpMap.set(normalizedEmail, {
      code,
      email: normalizedEmail,
      userId: user.userId,
      expiresAt: Date.now() + expiresInSeconds * 1000,
      attempts: 0
    });

    const { passwordHash: _, ...safeUser } = user;
    return {
      success: true,
      user: safeUser,
      otp: code,
      expiresInSeconds
    };
  }

  public verifyLoginOtp(emailOrId: string, code: string): { success: boolean; user?: User; error?: string; errorEn?: string } {
    const user = this.getUserByEmailOrId(emailOrId);
    if (!user) {
      return {
        success: false,
        error: 'المستخدم غير موجود',
        errorEn: 'User not found'
      };
    }

    const normalizedEmail = user.email.toLowerCase().trim();
    const record = this.otpMap.get(normalizedEmail);

    if (!record) {
      return {
        success: false,
        error: 'رمز التحقق غير موجود أو انتهت صلاحيته. يرجى طلب رمز جديد.',
        errorEn: 'Verification code not found or expired. Please request a new OTP code.'
      };
    }

    if (Date.now() > record.expiresAt) {
      this.otpMap.delete(normalizedEmail);
      return {
        success: false,
        error: 'انتهت صلاحية رمز التحقق. يرجى طلب رمز جديد.',
        errorEn: 'Verification code has expired. Please request a new OTP code.'
      };
    }

    record.attempts++;
    if (record.attempts > 5) {
      this.otpMap.delete(normalizedEmail);
      return {
        success: false,
        error: 'تم تجاوز الحد الأقصى للمحاولات الخاطئة. يرجى طلب رمز جديد.',
        errorEn: 'Maximum verification attempts exceeded. Please request a new OTP code.'
      };
    }

    const cleanCode = String(code).trim();
    if (cleanCode !== record.code) {
      return {
        success: false,
        error: 'رمز التحقق غير صحيح. يرجى التأكد من الرمز المدخل.',
        errorEn: 'Incorrect verification code. Please check and try again.'
      };
    }

    // Single use verification success
    this.otpMap.delete(normalizedEmail);
    const { passwordHash: _, ...safeUser } = user;
    return {
      success: true,
      user: safeUser
    };
  }

  // --- BRANCHES ---
  public getBranches(): Branch[] {
    return this.data.branches.map(b => ({
      ...b,
      branchCode: b.branchCode || b.branchId,
      isWarehouse: b.isWarehouse ?? (b.branchNameAr ? b.branchNameAr.includes('مستودع') : false),
      alternateEmails: b.alternateEmails || b.alternativeEmails || [],
      alternativeEmails: b.alternativeEmails || b.alternateEmails || []
    }));
  }

  public getBranchById(branchId: string): Branch | undefined {
    const b = this.data.branches.find(item => item.branchId === branchId);
    if (!b) return undefined;
    return {
      ...b,
      branchCode: b.branchCode || b.branchId,
      isWarehouse: b.isWarehouse ?? (b.branchNameAr ? b.branchNameAr.includes('مستودع') : false),
      alternateEmails: b.alternateEmails || b.alternativeEmails || [],
      alternativeEmails: b.alternativeEmails || b.alternateEmails || []
    };
  }

  public findBranchByEmail(email: string): Branch | undefined {
    const clean = email.trim().toLowerCase();
    return this.getBranches().find(b => {
      if (b.branchEmail && b.branchEmail.trim().toLowerCase() === clean) return true;
      if (b.alternateEmails && b.alternateEmails.some(ae => ae.trim().toLowerCase() === clean)) return true;
      if (b.alternativeEmails && b.alternativeEmails.some(ae => ae.trim().toLowerCase() === clean)) return true;
      return false;
    });
  }

  public findBranchByNameOrAlias(name: string): Branch | undefined {
    const lower = name.trim().toLowerCase();
    return this.getBranches().find(b => {
      if (b.branchNameAr.toLowerCase().includes(lower) || lower.includes(b.branchNameAr.toLowerCase())) return true;
      if (b.branchNameEn.toLowerCase().includes(lower) || lower.includes(b.branchNameEn.toLowerCase())) return true;
      if (b.branchCode && (b.branchCode.toLowerCase() === lower || lower.includes(b.branchCode.toLowerCase()))) return true;
      if (b.aliases && b.aliases.some(a => a.toLowerCase().includes(lower) || lower.includes(a.toLowerCase()))) return true;
      return false;
    });
  }

  public updateBranch(branchId: string, updates: Partial<Branch>): Branch | null {
    const b = this.data.branches.find(item => item.branchId === branchId);
    if (!b) return null;

    if (updates.branchCode !== undefined) b.branchCode = updates.branchCode;
    if (updates.branchNameAr !== undefined) b.branchNameAr = updates.branchNameAr;
    if (updates.branchNameEn !== undefined) b.branchNameEn = updates.branchNameEn;
    if (updates.branchEmail !== undefined) b.branchEmail = updates.branchEmail.trim();
    if (updates.alternateEmails !== undefined) {
      b.alternateEmails = updates.alternateEmails;
      b.alternativeEmails = updates.alternateEmails;
    } else if (updates.alternativeEmails !== undefined) {
      b.alternateEmails = updates.alternativeEmails;
      b.alternativeEmails = updates.alternativeEmails;
    }
    if (updates.aliases !== undefined) b.aliases = updates.aliases;
    if (updates.isWarehouse !== undefined) b.isWarehouse = updates.isWarehouse;
    if (typeof updates.active === 'boolean') b.active = updates.active;
    b.updatedAt = new Date().toISOString();
    this.save();
    return b;
  }

  public addBranch(branch: Omit<Branch, 'createdAt' | 'updatedAt'>): Branch {
    const now = new Date().toISOString();
    const altEmails = branch.alternateEmails || branch.alternativeEmails || [];
    const newBranch: Branch = {
      ...branch,
      branchCode: branch.branchCode || branch.branchId,
      branchEmail: branch.branchEmail?.trim() || '',
      alternateEmails: altEmails,
      alternativeEmails: altEmails,
      aliases: branch.aliases || [],
      isWarehouse: branch.isWarehouse ?? false,
      active: branch.active ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.data.branches.push(newBranch);
    this.save();
    return newBranch;
  }

  public deleteBranch(branchId: string): boolean {
    const idx = this.data.branches.findIndex(b => b.branchId === branchId);
    if (idx === -1) return false;
    this.data.branches.splice(idx, 1);
    this.save();
    return true;
  }

  public resetToDefaultBranches(): Branch[] {
    const now = new Date().toISOString();
    this.data.branches = INITIAL_BRANCHES.map(b => ({
      ...b,
      createdAt: now,
      updatedAt: now
    }));
    this.save();
    return this.getBranches();
  }

  // --- ACTION TYPES ---
  public getActionTypes(): ActionType[] {
    return [...this.data.actionTypes].sort((a, b) => a.order - b.order);
  }

  public getActionTypeById(actionId: string): ActionType | undefined {
    return this.data.actionTypes.find(a => a.actionId === actionId);
  }

  public addActionType(act: Omit<ActionType, 'createdAt'>): ActionType {
    const newAct: ActionType = {
      ...act,
      createdAt: new Date().toISOString()
    };
    this.data.actionTypes.push(newAct);
    this.save();
    return newAct;
  }

  public updateActionType(actionId: string, updates: Partial<ActionType>): ActionType | null {
    const act = this.data.actionTypes.find(a => a.actionId === actionId);
    if (!act) return null;
    if (updates.nameAr) act.nameAr = updates.nameAr;
    if (updates.nameEn) act.nameEn = updates.nameEn;
    if (typeof updates.active === 'boolean') act.active = updates.active;
    if (typeof updates.order === 'number') act.order = updates.order;
    this.save();
    return act;
  }

  // --- REQUESTS ---
  public getNextReference(): string {
    // Generates SAT109301 sequence or SAT + incremental number
    const maxNum = this.data.requests.reduce((max, r) => {
      const match = r.reference.match(/^SAT(\d+)$/i);
      if (match) {
        const num = parseInt(match[1], 10);
        return num > max ? num : max;
      }
      return max;
    }, 109300);
    return `SAT${maxNum + 1}`;
  }

  public createRequest(reqData: {
    ownerUserId: string;
    branchId: string;
    actionId: string;
    subject: string;
    notes: string;
    priority: PriorityLevel;
    broadcastId?: string;
  }): IPTRequest {
    const user = this.getUserById(reqData.ownerUserId);
    const branch = this.getBranchById(reqData.branchId);
    const action = this.getActionTypeById(reqData.actionId);

    if (!user || !branch || !action) {
      throw new Error('Invalid user, branch or action type');
    }

    const now = new Date().toISOString();
    const requestId = crypto.randomUUID();
    const reference = this.getNextReference();

    const newReq: IPTRequest = {
      requestId,
      reference,
      ownerUserId: user.userId,
      ownerName: user.fullName,
      ownerEmail: user.email,
      branchId: branch.branchId,
      branchNameAr: branch.branchNameAr,
      branchNameEn: branch.branchNameEn,
      branchEmail: branch.branchEmail || '',
      actionId: action.actionId,
      actionNameAr: action.nameAr,
      actionNameEn: action.nameEn,
      subject: reqData.subject,
      notes: reqData.notes,
      priority: reqData.priority || 'normal',
      createdAt: now,
      status: 'draft',
      replyCount: 0,
      messageCount: 0,
      attachmentCount: 0,
      broadcastId: reqData.broadcastId
    };

    this.data.requests.unshift(newReq);
    this.save();
    return newReq;
  }

  public getRequests(filters?: {
    ownerUserId?: string;
    branchId?: string;
    actionId?: string;
    status?: RequestStatus;
    priority?: PriorityLevel;
    search?: string;
    isClosed?: boolean;
    isOverdue?: boolean;
    dateFrom?: string;
    dateTo?: string;
  }): IPTRequest[] {
    let list = [...this.data.requests];
    const slaMs = (this.data.settings.slaHours || 10) * 3600 * 1000;
    const nowMs = Date.now();

    if (filters) {
      if (filters.ownerUserId) {
        list = list.filter(r => r.ownerUserId === filters.ownerUserId);
      }
      if (filters.branchId) {
        list = list.filter(r => r.branchId === filters.branchId);
      }
      if (filters.actionId) {
        list = list.filter(r => r.actionId === filters.actionId);
      }
      if (filters.status) {
        list = list.filter(r => r.status === filters.status);
      }
      if (filters.priority) {
        list = list.filter(r => r.priority === filters.priority);
      }
      if (typeof filters.isClosed === 'boolean') {
        if (filters.isClosed) {
          list = list.filter(r => r.status === 'closed');
        } else {
          list = list.filter(r => r.status !== 'closed');
        }
      }
      if (filters.isOverdue) {
        list = list.filter(r => {
          if (r.status === 'closed' || r.status === 'completed') return false;
          const sent = r.sentAt ? new Date(r.sentAt).getTime() : new Date(r.createdAt).getTime();
          return (nowMs - sent) > slaMs;
        });
      }
      if (filters.dateFrom) {
        const from = new Date(filters.dateFrom).getTime();
        list = list.filter(r => new Date(r.createdAt).getTime() >= from);
      }
      if (filters.dateTo) {
        const to = new Date(filters.dateTo).getTime();
        list = list.filter(r => new Date(r.createdAt).getTime() <= to);
      }
      if (filters.search) {
        const s = filters.search.trim().toLowerCase();
        list = list.filter(r =>
          r.reference.toLowerCase().includes(s) ||
          r.subject.toLowerCase().includes(s) ||
          r.branchNameAr.toLowerCase().includes(s) ||
          r.branchNameEn.toLowerCase().includes(s) ||
          r.ownerName.toLowerCase().includes(s) ||
          r.actionNameAr.toLowerCase().includes(s) ||
          r.notes.toLowerCase().includes(s)
        );
      }
    }

    return list;
  }

  public getRequestById(requestId: string): IPTRequest | undefined {
    return this.data.requests.find(r => r.requestId === requestId);
  }

  public getRequestByReference(reference: string): IPTRequest | undefined {
    const clean = reference.trim().toUpperCase();
    return this.data.requests.find(r => r.reference.toUpperCase() === clean);
  }

  public updateRequest(requestId: string, updates: Partial<IPTRequest>): IPTRequest | null {
    const req = this.data.requests.find(r => r.requestId === requestId);
    if (!req) return null;

    Object.assign(req, updates);
    this.save();
    return req;
  }

  public deleteRequest(requestId: string): boolean {
    const idx = this.data.requests.findIndex(r => r.requestId === requestId);
    if (idx === -1) return false;

    this.data.requests.splice(idx, 1);
    // Also remove associated messages, attachments, internal notes
    this.data.messages = this.data.messages.filter(m => m.requestId !== requestId);
    this.data.attachments = this.data.attachments.filter(a => a.requestId !== requestId);
    this.data.internalNotes = this.data.internalNotes.filter(n => n.requestId !== requestId);
    this.save();
    return true;
  }

  public deleteMessage(messageId: string): boolean {
    const idx = this.data.messages.findIndex(m => m.messageInternalId === messageId || m.internetMessageId === messageId);
    if (idx === -1) return false;

    const msg = this.data.messages[idx];
    this.data.messages.splice(idx, 1);
    // Remove attachments for this message
    this.data.attachments = this.data.attachments.filter(a => a.messageId !== msg.messageInternalId);

    // Update request stats
    const req = this.getRequestById(msg.requestId);
    if (req) {
      req.messageCount = Math.max(0, (req.messageCount || 1) - 1);
      if (msg.direction === 'incoming') {
        req.replyCount = Math.max(0, (req.replyCount || 1) - 1);
      }
    }

    this.save();
    return true;
  }

  public deleteAttachment(attachmentId: string): boolean {
    const idx = this.data.attachments.findIndex(a => a.attachmentId === attachmentId);
    if (idx === -1) return false;

    const att = this.data.attachments[idx];
    this.data.attachments.splice(idx, 1);

    const req = this.getRequestById(att.requestId);
    if (req) {
      req.attachmentCount = Math.max(0, (req.attachmentCount || 1) - 1);
    }

    this.save();
    return true;
  }

  // --- MESSAGES ---
  public getMessagesByRequestId(requestId: string): IPTMessage[] {
    const allAttachments = this.data.attachments || [];
    return this.data.messages
      .filter(m => m.requestId === requestId)
      .map(m => ({
        ...m,
        attachments: allAttachments.filter(a => a.messageId === m.messageInternalId || (!a.messageId && a.requestId === requestId))
      }))
      .sort((a, b) => {
        const timeA = new Date(a.sentAt || a.receivedAt || 0).getTime();
        const timeB = new Date(b.sentAt || b.receivedAt || 0).getTime();
        return timeA - timeB;
      });
  }

  public addMessage(msg: Omit<IPTMessage, 'messageInternalId'>): IPTMessage {
    const messageInternalId = 'MSG-' + crypto.randomUUID();
    const newMsg: IPTMessage = {
      ...msg,
      messageInternalId
    };

    this.data.messages.push(newMsg);

    // Update message index for instant thread lookup with normalized formats
    if (newMsg.internetMessageId) {
      const raw = newMsg.internetMessageId.trim();
      const stripped = raw.replace(/^<|>$/g, '');
      this.data.messageIndex[raw] = newMsg.requestId;
      this.data.messageIndex[stripped] = newMsg.requestId;
      this.data.messageIndex[`<${stripped}>`] = newMsg.requestId;
    }

    // Update request stats
    const req = this.getRequestById(msg.requestId);
    if (req) {
      req.messageCount = (req.messageCount || 0) + 1;
      const now = new Date().toISOString();
      req.lastMessageAt = now;

      if (msg.direction === 'incoming') {
        req.lastIncomingAt = now;
        req.replyCount = (req.replyCount || 0) + 1;
        if (!req.firstBranchReplyAt) {
          req.firstBranchReplyAt = now;
        }
      } else {
        req.lastOutgoingAt = now;
      }
    }

    this.save();
    return newMsg;
  }

  public getRequestIdByMessageId(messageId: string): string | undefined {
    if (!messageId) return undefined;
    const clean = messageId.trim();
    const stripped = clean.replace(/^<|>$/g, '');
    
    // 1. Direct index check
    if (this.data.messageIndex[clean]) return this.data.messageIndex[clean];
    if (this.data.messageIndex[stripped]) return this.data.messageIndex[stripped];
    if (this.data.messageIndex[`<${stripped}>`]) return this.data.messageIndex[`<${stripped}>`];

    // 2. Outbound/Root message ID on requests
    const req = this.data.requests.find(r => 
      (r.outboundMessageId && (r.outboundMessageId === clean || r.outboundMessageId.replace(/^<|>$/g, '') === stripped)) ||
      (r.threadRootMessageId && (r.threadRootMessageId === clean || r.threadRootMessageId.replace(/^<|>$/g, '') === stripped))
    );
    if (req) return req.requestId;

    // 3. Search in stored messages
    const foundMsg = this.data.messages.find(m => 
      m.internetMessageId && (m.internetMessageId === clean || m.internetMessageId.replace(/^<|>$/g, '') === stripped)
    );
    if (foundMsg) return foundMsg.requestId;

    return undefined;
  }

  // --- ATTACHMENTS ---
  public getAttachmentsByRequestId(requestId: string): EmailAttachment[] {
    return this.data.attachments.filter(a => a.requestId === requestId);
  }

  public addAttachment(att: Omit<EmailAttachment, 'attachmentId' | 'createdAt'>): EmailAttachment {
    const attachmentId = 'ATT-' + crypto.randomUUID();
    const newAtt: EmailAttachment = {
      ...att,
      attachmentId,
      createdAt: new Date().toISOString()
    };
    this.data.attachments.push(newAtt);

    const req = this.getRequestById(att.requestId);
    if (req) {
      req.attachmentCount = (req.attachmentCount || 0) + 1;
    }

    this.save();
    return newAtt;
  }

  // --- INTERNAL NOTES ---
  public getInternalNotes(requestId: string): InternalNote[] {
    return this.data.internalNotes
      .filter(n => n.requestId === requestId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  public addInternalNote(note: { requestId: string; userId: string; content: string }): InternalNote {
    const user = this.getUserById(note.userId);
    const newNote: InternalNote = {
      noteId: 'NOTE-' + crypto.randomUUID(),
      requestId: note.requestId,
      userId: note.userId,
      userName: user ? user.fullName : 'IPT Staff',
      content: note.content,
      createdAt: new Date().toISOString()
    };
    this.data.internalNotes.push(newNote);
    this.save();
    return newNote;
  }

  // --- AUDIT LOGS ---
  public logAudit(entry: {
    requestId?: string;
    action: string;
    performedByUserId: string;
    performedByName?: string;
    oldValue?: string;
    newValue?: string;
    details?: string;
  }): AuditLog {
    let name = entry.performedByName;
    if (!name) {
      const u = this.getUserById(entry.performedByUserId);
      name = u ? u.fullName : 'System';
    }
    const log: AuditLog = {
      auditId: 'AUD-' + crypto.randomUUID(),
      requestId: entry.requestId,
      action: entry.action,
      performedByUserId: entry.performedByUserId,
      performedByName: name,
      oldValue: entry.oldValue,
      newValue: entry.newValue,
      details: entry.details,
      timestamp: new Date().toISOString()
    };
    this.data.auditLogs.unshift(log);
    this.save();
    return log;
  }

  public getAuditLogs(filters?: { requestId?: string; limit?: number }): AuditLog[] {
    let list = [...this.data.auditLogs];
    if (filters?.requestId) {
      list = list.filter(l => l.requestId === filters.requestId);
    }
    if (filters?.limit) {
      list = list.slice(0, filters.limit);
    }
    return list;
  }

  // --- TASKS ---
  public getTasks(filters?: { assignedUserId?: string; status?: string }): OperationalTask[] {
    let list = [...this.data.tasks];
    if (filters?.assignedUserId) {
      list = list.filter(t => t.assignedUserId === filters.assignedUserId);
    }
    if (filters?.status) {
      list = list.filter(t => t.status === filters.status);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public addTask(task: Omit<OperationalTask, 'taskId' | 'createdAt' | 'lastUpdate'>): OperationalTask {
    const user = this.getUserById(task.assignedUserId);
    const now = new Date().toISOString();
    const newTask: OperationalTask = {
      ...task,
      assignedUserName: user ? user.fullName : 'Assigned Staff',
      taskId: 'TSK-' + crypto.randomUUID(),
      createdAt: now,
      lastUpdate: now
    };
    this.data.tasks.unshift(newTask);
    this.save();
    return newTask;
  }

  public updateTask(taskId: string, updates: Partial<OperationalTask>): OperationalTask | null {
    const t = this.data.tasks.find(item => item.taskId === taskId);
    if (!t) return null;
    Object.assign(t, updates, { lastUpdate: new Date().toISOString() });
    this.save();
    return t;
  }

  public deleteTask(taskId: string): boolean {
    const idx = this.data.tasks.findIndex(t => t.taskId === taskId);
    if (idx === -1) return false;
    this.data.tasks.splice(idx, 1);
    this.save();
    return true;
  }

  // --- ADMIN & USER INVITATIONS ---
  public getInvitations(): AdminInvitation[] {
    // Auto-update expired invitations on read
    const now = Date.now();
    let updated = false;
    for (const inv of this.data.invitations) {
      if (inv.status === 'pending' && new Date(inv.expiresAt).getTime() < now) {
        inv.status = 'expired';
        updated = true;
      }
    }
    if (updated) this.save();
    return this.data.invitations;
  }

  public getInvitationById(invitationId: string): AdminInvitation | undefined {
    return this.data.invitations.find(i => i.invitationId === invitationId);
  }

  public getInvitationByToken(token: string): AdminInvitation | undefined {
    const inv = this.data.invitations.find(i => i.token === token);
    if (inv && inv.status === 'pending' && new Date(inv.expiresAt).getTime() < Date.now()) {
      inv.status = 'expired';
      this.save();
    }
    return inv;
  }

  public getInvitationByEmail(email: string): AdminInvitation | undefined {
    const norm = email.toLowerCase().trim();
    return this.data.invitations.find(i => i.email.toLowerCase().trim() === norm);
  }

  public createInvitation(inv: {
    email: string;
    fullName: string;
    role: UserRole;
    invitedByUserId: string;
    expiresInDays?: number;
  }): AdminInvitation {
    const user = this.getUserById(inv.invitedByUserId);
    const now = new Date();
    const days = inv.expiresInDays && inv.expiresInDays > 0 ? inv.expiresInDays : 7;
    const expires = new Date(now.getTime() + days * 24 * 3600 * 1000);
    const cleanEmail = inv.email.toLowerCase().trim();

    // Check if there is an existing pending invite for this email, revoke old one
    const existingInv = this.data.invitations.find(i => i.email.toLowerCase().trim() === cleanEmail && i.status === 'pending');
    if (existingInv) {
      existingInv.status = 'revoked';
    }

    const newInv: AdminInvitation = {
      invitationId: 'INV-' + crypto.randomUUID(),
      email: cleanEmail,
      fullName: inv.fullName.trim(),
      role: inv.role,
      token: crypto.randomBytes(28).toString('hex'),
      invitedByUserId: inv.invitedByUserId,
      invitedByName: user ? user.fullName : (inv.invitedByUserId === 'USR-SUPERADMIN' ? 'Super Admin' : 'Admin'),
      invitedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      status: 'pending'
    };

    this.data.invitations.unshift(newInv);
    this.save();
    return newInv;
  }

  public resendInvitation(invitationId: string, expiresInDays: number = 7): AdminInvitation | null {
    const inv = this.getInvitationById(invitationId);
    if (!inv) return null;

    const now = new Date();
    const expires = new Date(now.getTime() + expiresInDays * 24 * 3600 * 1000);
    inv.token = crypto.randomBytes(28).toString('hex');
    inv.invitedAt = now.toISOString();
    inv.expiresAt = expires.toISOString();
    inv.status = 'pending';

    this.save();
    return inv;
  }

  public revokeInvitation(invitationId: string): AdminInvitation | null {
    const inv = this.getInvitationById(invitationId);
    if (!inv) return null;

    inv.status = 'revoked';
    this.save();
    return inv;
  }

  public deleteInvitation(invitationId: string): boolean {
    const idx = this.data.invitations.findIndex(i => i.invitationId === invitationId);
    if (idx === -1) return false;
    this.data.invitations.splice(idx, 1);
    this.save();
    return true;
  }

  public acceptInvitation(token: string, password: string, customFullName?: string): User | null {
    const inv = this.getInvitationByToken(token);
    if (!inv || inv.status !== 'pending') return null;
    if (new Date(inv.expiresAt).getTime() < Date.now()) {
      inv.status = 'expired';
      this.save();
      return null;
    }

    const resolvedName = customFullName && customFullName.trim() ? customFullName.trim() : inv.fullName;
    const existingUser = this.getUserByEmail(inv.email);

    if (existingUser) {
      existingUser.role = inv.role;
      existingUser.fullName = resolvedName;
      existingUser.passwordHash = bcrypt.hashSync(password, 10);
      existingUser.active = true;
      existingUser.updatedAt = new Date().toISOString();
      inv.status = 'accepted';
      inv.acceptedAt = new Date().toISOString();
      inv.acceptedByUserId = existingUser.userId;
      this.save();
      const { passwordHash: _, ...res } = existingUser;
      return res;
    }

    const newUser = this.createUser({
      userId: 'USR-' + crypto.randomUUID().slice(0, 8),
      fullName: resolvedName,
      email: inv.email,
      role: inv.role,
      active: true,
      password
    });

    inv.status = 'accepted';
    inv.acceptedAt = new Date().toISOString();
    inv.acceptedByUserId = newUser.userId;
    this.save();
    return newUser;
  }

  // --- TEMPLATES ---
  public getTemplates(): EmailTemplate[] {
    return this.data.templates;
  }

  public updateTemplate(templateId: string, updates: Partial<EmailTemplate>): EmailTemplate | null {
    const t = this.data.templates.find(item => item.templateId === templateId);
    if (!t) return null;
    if (updates.subjectTemplate) t.subjectTemplate = updates.subjectTemplate;
    if (updates.bodyTemplate) t.bodyTemplate = updates.bodyTemplate;
    if (updates.name) t.name = updates.name;
    t.updatedAt = new Date().toISOString();
    this.save();
    return t;
  }

  // --- SYSTEM SETTINGS ---
  public getSettings(): SystemSettings {
    return this.data.settings;
  }

  public updateSettings(updates: Partial<SystemSettings>): SystemSettings {
    Object.assign(this.data.settings, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return this.data.settings;
  }

  // --- SYSTEM CONTROLS & SECURITY ENFORCEMENT ---
  public getSystemControls(): SystemControls {
    if (!this.data.settings.controls) {
      this.data.settings.controls = { ...DEFAULT_SYSTEM_CONTROLS };
      this.save();
    }
    return this.data.settings.controls;
  }

  public updateSystemControls(controls: Partial<SystemControls>, auditActor?: { userId: string; fullName: string }): SystemControls {
    if (!this.data.settings.controls) {
      this.data.settings.controls = { ...DEFAULT_SYSTEM_CONTROLS };
    }

    Object.assign(this.data.settings.controls, controls);
    this.data.settings.updatedAt = new Date().toISOString();
    this.save();

    if (auditActor) {
      this.logAudit({
        action: 'SYSTEM_CONTROLS_UPDATED',
        performedByUserId: auditActor.userId,
        performedByName: auditActor.fullName,
        details: `Super Admin updated system controls: ${JSON.stringify(controls)}`
      });
    }

    return this.data.settings.controls;
  }

  public isControlEnabled(controlKey: keyof SystemControls | string): boolean {
    const controls = this.getSystemControls();
    if ((controls as any)[controlKey] === false) return false;

    const aliasMap: Record<string, string> = {
      file_upload: 'upload_files',
      upload_files: 'file_upload',
      file_download: 'download_files',
      download_files: 'file_download',
      excel_import: 'excel_upload',
      excel_upload: 'excel_import',
      excel_export: 'excel_download',
      excel_download: 'excel_export',
      report_export: 'export_reports',
      export_reports: 'report_export',
      archive: 'view_archive',
      view_archive: 'archive',
      analytics: 'view_analytics',
      view_analytics: 'analytics',
      tasks: 'manage_tasks',
      manage_tasks: 'tasks',
      branch_management: 'manage_branches',
      manage_branches: 'branch_management',
      user_management: 'manage_users',
      manage_users: 'user_management',
      admin_management: 'manage_admins',
      manage_admins: 'admin_management',
      templates: 'edit_templates',
      edit_templates: 'templates',
      audit_log: 'view_audit_log',
      view_audit_log: 'audit_log'
    };

    const alias = aliasMap[controlKey as string];
    if (alias && (controls as any)[alias] === false) return false;

    return true;
  }

  // --- SYNC STATE & UNMATCHED EMAILS ---
  public getSyncState(): EmailSyncState {
    return this.data.syncState;
  }

  public updateSyncState(updates: Partial<EmailSyncState>): EmailSyncState {
    Object.assign(this.data.syncState, updates);
    this.save();
    return this.data.syncState;
  }

  public getUnmatchedEmails(): UnmatchedEmail[] {
    return this.data.unmatchedEmails;
  }

  public addUnmatchedEmail(email: Omit<UnmatchedEmail, 'id'>): UnmatchedEmail {
    const newUnmatched: UnmatchedEmail = {
      ...email,
      id: 'UNM-' + crypto.randomUUID()
    };
    this.data.unmatchedEmails.unshift(newUnmatched);
    this.save();
    return newUnmatched;
  }

  public removeUnmatchedEmail(id: string): boolean {
    const idx = this.data.unmatchedEmails.findIndex(e => e.id === id);
    if (idx === -1) return false;
    this.data.unmatchedEmails.splice(idx, 1);
    this.save();
    return true;
  }

  // --- BROADCASTS ---
  public getBroadcasts(): BroadcastRequest[] {
    return this.data.broadcasts;
  }

  public addBroadcast(bcast: BroadcastRequest) {
    this.data.broadcasts.unshift(bcast);
    this.save();
  }

  // --- ANALYTICS & DASHBOARD METRICS ---
  public getDashboardStats(userId?: string, isEmployee: boolean = false): DashboardStats {
    let requests = this.data.requests;
    if (isEmployee && userId) {
      requests = requests.filter(r => r.ownerUserId === userId);
    }

    const slaMs = (this.data.settings.slaHours || 10) * 3600 * 1000;
    const now = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStartMs = todayStart.getTime();

    let openRequests = 0;
    let waitingBranch = 0;
    let newReplies = 0;
    let underProcessing = 0;
    let overdue = 0;
    let completed = 0;
    let closed = 0;

    let todayRequests = 0;
    let todayCompleted = 0;
    let todayClosed = 0;
    let todayOverdue = 0;

    for (const r of requests) {
      const createdMs = new Date(r.createdAt).getTime();
      const isTodayCreated = createdMs >= todayStartMs;
      if (isTodayCreated) todayRequests++;

      if (r.status === 'closed') {
        closed++;
        if (r.closedAt && new Date(r.closedAt).getTime() >= todayStartMs) {
          todayClosed++;
        }
      } else {
        openRequests++;

        if (r.status === 'waiting_branch_reply' || r.status === 'waiting_branch_again') {
          waitingBranch++;
        } else if (r.status === 'new_reply') {
          newReplies++;
        } else if (r.status === 'under_processing') {
          underProcessing++;
        } else if (r.status === 'completed') {
          completed++;
          if (r.completedAt && new Date(r.completedAt).getTime() >= todayStartMs) {
            todayCompleted++;
          }
        }

        const sentTime = r.sentAt ? new Date(r.sentAt).getTime() : createdMs;
        if (now - sentTime > slaMs) {
          overdue++;
          if (isTodayCreated || (now - sentTime) < slaMs + 24 * 3600 * 1000) {
            todayOverdue++;
          }
        }
      }
    }

    // Calculate today's messages
    let todayIncoming = 0;
    let todayOutgoing = 0;
    let todayReplies = 0;

    for (const m of this.data.messages) {
      const timeMs = new Date(m.sentAt || m.receivedAt || 0).getTime();
      if (timeMs >= todayStartMs) {
        if (m.direction === 'incoming') {
          todayIncoming++;
          todayReplies++;
        } else {
          todayOutgoing++;
        }
      }
    }

    return {
      totalRequests: requests.length,
      openRequests,
      waitingBranch,
      newReplies,
      underProcessing,
      overdue,
      completed,
      closed,
      todayIncoming,
      todayOutgoing,
      todayRequests,
      todayReplies,
      todayCompleted,
      todayClosed,
      todayOverdue
    };
  }

  public getBranchPerformance(): BranchPerformanceMetric[] {
    const slaMs = (this.data.settings.slaHours || 10) * 3600 * 1000;
    const now = Date.now();

    return this.data.branches.map(b => {
      const branchRequests = this.data.requests.filter(r => r.branchId === b.branchId);
      const totalRequests = branchRequests.length;
      const pendingRequests = branchRequests.filter(r => r.status !== 'closed' && r.status !== 'completed').length;
      const repliesReceived = branchRequests.filter(r => r.firstBranchReplyAt).length;
      const noReplyCount = branchRequests.filter(r => !r.firstBranchReplyAt && r.status !== 'closed' && r.status !== 'draft').length;

      let totalReplyMinutes = 0;
      let replyCountWithTiming = 0;

      let totalResolutionHours = 0;
      let closedCountWithTiming = 0;

      let overdueCount = 0;

      for (const r of branchRequests) {
        if (r.sentAt && r.firstBranchReplyAt) {
          const start = new Date(r.sentAt).getTime();
          const end = new Date(r.firstBranchReplyAt).getTime();
          const diffMins = Math.max(0, Math.round((end - start) / (1000 * 60)));
          totalReplyMinutes += diffMins;
          replyCountWithTiming++;
        }

        if (r.createdAt && r.closedAt) {
          const start = new Date(r.createdAt).getTime();
          const end = new Date(r.closedAt).getTime();
          const diffHrs = Math.max(0, (end - start) / (1000 * 3600));
          totalResolutionHours += diffHrs;
          closedCountWithTiming++;
        }

        const sent = r.sentAt ? new Date(r.sentAt).getTime() : new Date(r.createdAt).getTime();
        if (r.status !== 'closed' && (now - sent) > slaMs) {
          overdueCount++;
        }
      }

      return {
        branchId: b.branchId,
        branchNameAr: b.branchNameAr,
        branchNameEn: b.branchNameEn,
        totalRequests,
        pendingRequests,
        repliesReceived,
        noReplyCount,
        avgFirstReplyMinutes: replyCountWithTiming > 0 ? Math.round(totalReplyMinutes / replyCountWithTiming) : 0,
        avgResolutionHours: closedCountWithTiming > 0 ? parseFloat((totalResolutionHours / closedCountWithTiming).toFixed(1)) : 0,
        overduePercentage: totalRequests > 0 ? Math.round((overdueCount / totalRequests) * 100) : 0
      };
    });
  }

  public getEmployeePerformance(): EmployeePerformanceMetric[] {
    const slaMs = (this.data.settings.slaHours || 10) * 3600 * 1000;
    const now = Date.now();

    return this.data.users.map(u => {
      const empRequests = this.data.requests.filter(r => r.ownerUserId === u.userId);
      const totalRequests = empRequests.length;
      const completedRequests = empRequests.filter(r => r.status === 'completed' || r.status === 'closed').length;
      const pendingRequests = empRequests.filter(r => r.status !== 'closed' && r.status !== 'completed').length;

      let totalProcessingMinutes = 0;
      let processedCount = 0;
      let totalResolutionHours = 0;
      let resolvedCount = 0;
      let overdueCount = 0;

      for (const r of empRequests) {
        if (r.firstBranchReplyAt && r.completedAt) {
          const replyTime = new Date(r.firstBranchReplyAt).getTime();
          const completeTime = new Date(r.completedAt).getTime();
          const mins = Math.max(0, Math.round((completeTime - replyTime) / (1000 * 60)));
          totalProcessingMinutes += mins;
          processedCount++;
        }

        if (r.createdAt && r.closedAt) {
          const createTime = new Date(r.createdAt).getTime();
          const closeTime = new Date(r.closedAt).getTime();
          const hrs = Math.max(0, (closeTime - createTime) / (1000 * 3600));
          totalResolutionHours += hrs;
          resolvedCount++;
        }

        const sent = r.sentAt ? new Date(r.sentAt).getTime() : new Date(r.createdAt).getTime();
        if (r.status !== 'closed' && (now - sent) > slaMs) {
          overdueCount++;
        }
      }

      return {
        userId: u.userId,
        fullName: u.fullName,
        email: u.email,
        totalRequests,
        completedRequests,
        pendingRequests,
        avgProcessingMinutes: processedCount > 0 ? Math.round(totalProcessingMinutes / processedCount) : 0,
        avgResolutionHours: resolvedCount > 0 ? parseFloat((totalResolutionHours / resolvedCount).toFixed(1)) : 0,
        overdueCount,
        currentWorkload: pendingRequests
      };
    });
  }
}

export const db = new Database();
