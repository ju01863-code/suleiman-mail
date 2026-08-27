import * as XLSX from 'xlsx';
import { db } from './db.js';
import { IPTRequest, Branch, User, ActionType, AuditLog } from '../src/types.js';

export interface ImportValidationResult {
  importType: 'branches' | 'employees' | 'historical_requests' | 'actions';
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  rowsToImport: any[];
  errors: { row: number; field: string; message: string }[];
}

export class ExcelService {
  // --- REAL EXPORT GENERATORS ---

  public exportRequests(requests: IPTRequest[]): Buffer {
    const data = requests.map(r => ({
      'المرجع / Reference': r.reference,
      'الحالة / Status': r.status,
      'الأولوية / Priority': r.priority,
      'الفرع (عربي) / Branch (Ar)': r.branchNameAr,
      'الفرع (إنجليزي) / Branch (En)': r.branchNameEn,
      'بريد الفرع / Branch Email': r.branchEmail || 'N/A',
      'نوع الإجراء / Action': r.actionNameAr,
      'الموضوع / Subject': r.subject,
      'المسؤول / Owner': r.ownerName,
      'بريد المسؤول / Owner Email': r.ownerEmail,
      'تاريخ الإنشاء / Created At': r.createdAt,
      'تاريخ الإرسال / Sent At': r.sentAt || '',
      'أول رد للفرع / First Branch Reply': r.firstBranchReplyAt || '',
      'تاريخ الانتهاء / Completed At': r.completedAt || '',
      'تاريخ الإغلاق / Closed At': r.closedAt || '',
      'عدد الرسائل / Messages Count': r.messageCount || 0,
      'عدد الردود / Replies Count': r.replyCount || 0,
      'عدد المرفقات / Attachments': r.attachmentCount || 0,
      'ملاحظات الطلب / Notes': r.notes
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Requests_طلبات');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  public exportBranchPerformance(): Buffer {
    const metrics = db.getBranchPerformance();
    const data = metrics.map(m => ({
      'رمز الفرع / Branch ID': m.branchId,
      'اسم الفرع (عربي) / Branch Name (Ar)': m.branchNameAr,
      'اسم الفرع (إنجليزي) / Branch Name (En)': m.branchNameEn,
      'إجمالي الطلبات / Total Requests': m.totalRequests,
      'الطلبات المعلقة / Pending': m.pendingRequests,
      'الردود المستلمة / Replies Received': m.repliesReceived,
      'بدون رد / No Reply': m.noReplyCount,
      'متوسط زمن أول رد (دقيقة) / Avg First Reply (mins)': m.avgFirstReplyMinutes,
      'متوسط زمن الحل (ساعة) / Avg Resolution (hrs)': m.avgResolutionHours,
      'نسبة التأخير عن SLA % / Overdue Rate': `${m.overduePercentage}%`
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Branch_Performance');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  public exportEmployeePerformance(): Buffer {
    const metrics = db.getEmployeePerformance();
    const data = metrics.map(m => ({
      'رمز الموظف / User ID': m.userId,
      'اسم الموظف / Staff Name': m.fullName,
      'البريد / Email': m.email,
      'إجمالي الطلبات / Total Assigned': m.totalRequests,
      'المنجزة / Completed': m.completedRequests,
      'قيد المعالجة / Pending': m.pendingRequests,
      'متوسط المعالجة (دقيقة) / Avg Processing (mins)': m.avgProcessingMinutes,
      'متوسط الحل (ساعة) / Avg Resolution (hrs)': m.avgResolutionHours,
      'الطلبات المتأخرة / Overdue Count': m.overdueCount,
      'عبء العمل الحالي / Current Workload': m.currentWorkload
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Employee_Performance');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  public exportAuditLogs(): Buffer {
    const logs = db.getAuditLogs({ limit: 5000 });
    const data = logs.map(l => ({
      'رمز العملية / Audit ID': l.auditId,
      'المرجع / Request Ref': l.requestId ? (db.getRequestById(l.requestId)?.reference || l.requestId) : 'N/A',
      'نوع الإجراء / Action': l.action,
      'المنفذ / Performed By': l.performedByName,
      'القيمة السابقة / Old Value': l.oldValue || '',
      'القيمة الجديدة / New Value': l.newValue || '',
      'التفاصيل / Details': l.details || '',
      'التاريخ والوقت / Timestamp': l.timestamp
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Audit_Trail');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  // --- DOWNLOADABLE SAMPLE TEMPLATES ---

  public getSampleTemplate(type: 'branches' | 'employees' | 'historical_requests' | 'actions'): Buffer {
    const wb = XLSX.utils.book_new();

    if (type === 'branches') {
      const sample = [
        {
          'Branch ID (e.g. BR-22)': 'BR-22',
          'Branch Name Arabic': 'فرع الدمام الجديد',
          'Branch Name English': 'New Dammam Branch',
          'Primary Email': 'dammam@example.com',
          'Alternative Emails (comma separated)': 'dammam.ops@example.com, dammam.store@example.com',
          'Aliases (comma separated)': 'الدمام, Dammam',
          'Active (true/false)': 'true'
        }
      ];
      const ws = XLSX.utils.json_to_sheet(sample);
      XLSX.utils.book_append_sheet(wb, ws, 'Branches_Template');
    } else if (type === 'employees') {
      const sample = [
        {
          'Full Name': 'أحمد السليمان',
          'Email': 'ahmed@suleiman.com',
          'Role (employee/admin)': 'employee',
          'Default Password': 'Password@123',
          'Active (true/false)': 'true'
        }
      ];
      const ws = XLSX.utils.json_to_sheet(sample);
      XLSX.utils.book_append_sheet(wb, ws, 'Employees_Template');
    } else if (type === 'historical_requests') {
      const sample = [
        {
          'Reference (e.g. SAT108001)': 'SAT108001',
          'Branch Name Or ID': 'سيهات',
          'Action Name Or ID': 'جرد سوالب',
          'Subject': 'جرد الفروقات القديم لشهر يونيو',
          'Notes': 'تم التدقيق اليدوي من الشيتات السابقة',
          'Owner Email': 'yaser@suleiman.com',
          'Status (completed/closed/sent)': 'closed',
          'Priority (normal/important/urgent)': 'normal',
          'Created Date (YYYY-MM-DD)': '2026-06-15'
        }
      ];
      const ws = XLSX.utils.json_to_sheet(sample);
      XLSX.utils.book_append_sheet(wb, ws, 'Historical_Requests_Template');
    } else {
      const sample = [
        {
          'Action ID (e.g. ACT-09)': 'ACT-09',
          'Name Arabic': 'طلب تسوية أصناف تالفة',
          'Name English': 'Damaged Goods Settlement Request',
          'Order': 9,
          'Active (true/false)': 'true'
        }
      ];
      const ws = XLSX.utils.json_to_sheet(sample);
      XLSX.utils.book_append_sheet(wb, ws, 'Actions_Template');
    }

    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  // --- PRE-IMPORT VALIDATION & VERIFICATION ENGINE ---

  public validateImport(buffer: Buffer, type: 'branches' | 'employees' | 'historical_requests' | 'actions'): ImportValidationResult {
    const wb = XLSX.read(buffer, { type: 'buffer' });
    const firstSheetName = wb.SheetNames[0];
    const ws = wb.Sheets[firstSheetName];
    const rawRows: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

    const result: ImportValidationResult = {
      importType: type,
      totalRows: rawRows.length,
      validCount: 0,
      invalidCount: 0,
      duplicateCount: 0,
      rowsToImport: [],
      errors: []
    };

    if (rawRows.length === 0) {
      result.errors.push({ row: 0, field: 'file', message: 'The uploaded file contains no data rows.' });
      return result;
    }

    if (type === 'branches') {
      const existingBranches = db.getBranches();
      rawRows.forEach((row, index) => {
        const rowNum = index + 2;
        const branchId = String(row['Branch ID (e.g. BR-22)'] || row['branchId'] || '').trim();
        const nameAr = String(row['Branch Name Arabic'] || row['branchNameAr'] || '').trim();
        const nameEn = String(row['Branch Name English'] || row['branchNameEn'] || '').trim();
        const email = String(row['Primary Email'] || row['branchEmail'] || '').trim();
        const altEmailsRaw = String(row['Alternative Emails (comma separated)'] || row['alternativeEmails'] || '').trim();
        const aliasesRaw = String(row['Aliases (comma separated)'] || row['aliases'] || '').trim();
        const activeStr = String(row['Active (true/false)'] || row['active'] || 'true').trim().toLowerCase();

        if (!nameAr) {
          result.invalidCount++;
          result.errors.push({ row: rowNum, field: 'nameAr', message: 'Arabic Branch Name is required.' });
          return;
        }

        const isDuplicate = existingBranches.some(b => b.branchId === branchId || (branchId === '' && b.branchNameAr === nameAr));
        if (isDuplicate) {
          result.duplicateCount++;
        }

        const validBranch: Partial<Branch> = {
          branchId: branchId || `BR-${existingBranches.length + index + 1}`,
          branchNameAr: nameAr,
          branchNameEn: nameEn || nameAr,
          branchEmail: email,
          alternativeEmails: altEmailsRaw ? altEmailsRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
          aliases: aliasesRaw ? aliasesRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
          active: activeStr === 'true' || activeStr === '1' || activeStr === 'yes'
        };

        result.validCount++;
        result.rowsToImport.push(validBranch);
      });
    } else if (type === 'employees') {
      const existingUsers = db.getUsers();
      rawRows.forEach((row, index) => {
        const rowNum = index + 2;
        const fullName = String(row['Full Name'] || row['fullName'] || '').trim();
        const email = String(row['Email'] || row['email'] || '').trim().toLowerCase();
        const role = String(row['Role (employee/admin)'] || row['role'] || 'employee').trim().toLowerCase();
        const password = String(row['Default Password'] || row['password'] || 'Employee@123456').trim();

        if (!fullName) {
          result.invalidCount++;
          result.errors.push({ row: rowNum, field: 'fullName', message: 'Full name is required.' });
          return;
        }
        if (!email || !email.includes('@')) {
          result.invalidCount++;
          result.errors.push({ row: rowNum, field: 'email', message: 'Valid email address is required.' });
          return;
        }

        const isDuplicate = existingUsers.some(u => u.email.toLowerCase() === email);
        if (isDuplicate) {
          result.duplicateCount++;
        }

        result.validCount++;
        result.rowsToImport.push({
          userId: 'USR-' + (existingUsers.length + index + 1),
          fullName,
          email,
          role: role === 'admin' ? 'admin' : 'employee',
          password,
          active: true
        });
      });
    } else if (type === 'historical_requests') {
      const existingRequests = db.getRequests();
      const branches = db.getBranches();
      const actions = db.getActionTypes();
      const users = db.getUsers();

      rawRows.forEach((row, index) => {
        const rowNum = index + 2;
        const ref = String(row['Reference (e.g. SAT108001)'] || row['reference'] || '').trim().toUpperCase();
        const branchInput = String(row['Branch Name Or ID'] || row['branch'] || '').trim();
        const actionInput = String(row['Action Name Or ID'] || row['action'] || '').trim();
        const subject = String(row['Subject'] || row['subject'] || 'طلب تاريخي مستورد').trim();
        const notes = String(row['Notes'] || row['notes'] || '').trim();
        const ownerEmail = String(row['Owner Email'] || row['ownerEmail'] || '').trim().toLowerCase();
        const status = String(row['Status (completed/closed/sent)'] || row['status'] || 'closed').trim().toLowerCase();
        const createdDate = String(row['Created Date (YYYY-MM-DD)'] || row['createdAt'] || new Date().toISOString()).trim();

        if (!ref) {
          result.invalidCount++;
          result.errors.push({ row: rowNum, field: 'reference', message: 'Reference number (e.g. SAT108001) is required.' });
          return;
        }

        const branch = branches.find(b => b.branchId === branchInput || b.branchNameAr.includes(branchInput) || branchInput.includes(b.branchNameAr)) || branches[0];
        const action = actions.find(a => a.actionId === actionInput || a.nameAr.includes(actionInput)) || actions[0];
        const owner = users.find(u => u.email.toLowerCase() === ownerEmail) || users[0];

        const isDuplicate = existingRequests.some(r => r.reference.toUpperCase() === ref);
        if (isDuplicate) {
          result.duplicateCount++;
          result.errors.push({ row: rowNum, field: 'reference', message: `Reference ${ref} already exists in database.` });
          return;
        }

        result.validCount++;
        result.rowsToImport.push({
          reference: ref,
          branchId: branch.branchId,
          actionId: action.actionId,
          ownerUserId: owner.userId,
          subject,
          notes,
          status,
          createdAt: createdDate
        });
      });
    }

    return result;
  }

  public commitImport(validation: ImportValidationResult, userId: string): { imported: number } {
    let imported = 0;

    if (validation.importType === 'branches') {
      for (const b of validation.rowsToImport) {
        const existing = db.getBranchById(b.branchId);
        if (existing) {
          db.updateBranch(b.branchId, b);
        } else {
          db.addBranch(b);
        }
        imported++;
      }
      db.logAudit({
        action: 'EXCEL_IMPORT_BRANCHES',
        performedByUserId: userId,
        details: `Imported/Updated ${imported} branches from Excel.`
      });
    } else if (validation.importType === 'employees') {
      for (const emp of validation.rowsToImport) {
        const existing = db.getUserByEmail(emp.email);
        if (!existing) {
          db.createUser(emp);
          imported++;
        }
      }
      db.logAudit({
        action: 'EXCEL_IMPORT_EMPLOYEES',
        performedByUserId: userId,
        details: `Imported ${imported} employees from Excel.`
      });
    } else if (validation.importType === 'historical_requests') {
      for (const r of validation.rowsToImport) {
        try {
          const newReq = db.createRequest({
            ownerUserId: r.ownerUserId,
            branchId: r.branchId,
            actionId: r.actionId,
            subject: r.subject,
            notes: r.notes,
            priority: 'normal'
          });
          // Preserve exact historical reference and creation date
          db.updateRequest(newReq.requestId, {
            reference: r.reference,
            status: r.status,
            createdAt: r.createdAt,
            closedAt: r.status === 'closed' ? r.createdAt : undefined
          });
          imported++;
        } catch (err) {
          console.error('Failed importing historical row:', err);
        }
      }
      db.logAudit({
        action: 'EXCEL_IMPORT_HISTORICAL_REQUESTS',
        performedByUserId: userId,
        details: `Imported ${imported} historical requests from Excel.`
      });
    }

    return { imported };
  }
}

export const excelService = new ExcelService();
