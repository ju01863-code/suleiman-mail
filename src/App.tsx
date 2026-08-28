import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { Navbar } from './components/Navbar.js';
import { Sidebar, ActiveTab } from './components/Sidebar.js';
import { DashboardView } from './components/DashboardView.js';
import { TodayView } from './components/TodayView.js';
import { RequestsListView } from './components/RequestsListView.js';
import { ConversationView } from './components/ConversationView.js';
import { BranchInboxView } from './components/BranchInboxView.js';
import { OtherInboxView } from './components/OtherInboxView.js';
import { SentMailView } from './components/SentMailView.js';
import { ComposeModal } from './components/ComposeModal.js';
import { BroadcastModal } from './components/BroadcastModal.js';
import { TasksView } from './components/TasksView.js';
import { EmployeesView } from './components/EmployeesView.js';
import { AdminsView } from './components/AdminsView.js';
import { BranchesView } from './components/BranchesView.js';
import { ActionTypesView } from './components/ActionTypesView.js';
import { TemplatesView } from './components/TemplatesView.js';
import { AnalyticsView } from './components/AnalyticsView.js';
import { ExcelImportExportView } from './components/ExcelImportExportView.js';
import { AuditLogsView } from './components/AuditLogsView.js';
import { SettingsView } from './components/SettingsView.js';
import { LoginView } from './components/LoginView.js';
import {
  DashboardStats,
  Branch,
  ActionType,
  User,
  IPTRequest
} from './types.js';
import { api } from './api.js';

const MainAppContent: React.FC = () => {
  const { isAuthenticated, user, isEmployee, t } = useAuth();

  const [currentTab, setCurrentTab] = useState<ActiveTab>('dashboard');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  // Global app data
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [todayStats, setTodayStats] = useState<any | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [actionTypes, setActionTypes] = useState<ActionType[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [requests, setRequests] = useState<IPTRequest[]>([]);

  // Modals
  const [showCompose, setShowCompose] = useState(false);
  const [showBroadcast, setShowBroadcast] = useState(false);

  const loadData = useCallback(async () => {
    if (!api.getToken()) return;
    try {
      const [
        statsData,
        todayData,
        branchesData,
        actionsData,
        usersData,
        requestsData
      ] = await Promise.all([
        api.getStats().catch(() => null),
        api.getTodayStats().catch(() => null),
        api.getBranches().catch(() => []),
        api.getActionTypes().catch(() => []),
        api.getUsers().catch(() => []),
        api.getRequests().catch(() => [])
      ]);

      if (statsData) setStats(statsData);
      if (todayData) setTodayStats(todayData);
      setBranches(branchesData);
      setActionTypes(actionsData);
      setUsers(usersData);
      setRequests(requestsData);
    } catch (err) {
      console.error('App data load error:', err);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
      const interval = setInterval(loadData, 20000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, loadData]);

  if (!isAuthenticated) {
    return <LoginView />;
  }

  const handleOpenRequest = (reqId: string) => {
    setSelectedRequestId(reqId);
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setSelectedRequestId(null);
    if (tab === 'broadcast') {
      setShowBroadcast(true);
    } else {
      setCurrentTab(tab);
    }
  };

  const myRequests = requests.filter(r => r.ownerUserId === user?.userId && r.status !== 'closed');
  const openRequests = requests.filter(r => r.status !== 'closed');
  const closedRequests = requests.filter(r => r.status === 'closed');
  const todayDateStr = new Date().toISOString().slice(0, 10);
  const todayRequests = requests.filter(r => r.createdAt && r.createdAt.startsWith(todayDateStr));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased">
      {/* Top Navbar */}
      <Navbar onOpenCompose={() => setShowCompose(true)} />

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={handleSelectTab}
          stats={stats}
        />

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto">
          {selectedRequestId ? (
            <ConversationView
              requestId={selectedRequestId}
              onBack={() => setSelectedRequestId(null)}
              users={users}
              onRefreshList={loadData}
            />
          ) : (
            <>
              {currentTab === 'dashboard' && (
                <DashboardView
                  stats={stats}
                  recentRequests={requests}
                  onOpenRequest={handleOpenRequest}
                  onCompose={() => setShowCompose(true)}
                  onOpenAdminCenter={() => setCurrentTab('admins')}
                />
              )}

              {currentTab === 'today' && (
                <TodayView
                  todayStats={todayStats}
                  todayRequests={todayRequests}
                  onOpenRequest={handleOpenRequest}
                  onCompose={() => setShowCompose(true)}
                />
              )}

              {currentTab === 'my_requests' && (
                <RequestsListView
                  requests={myRequests}
                  branches={branches}
                  actionTypes={actionTypes}
                  title={t.nav.myRequests}
                  subtitle="الطلبات والمراسلات المعينة لك للمتابعة والإنجاز"
                  onOpenRequest={handleOpenRequest}
                  onCompose={() => setShowCompose(true)}
                  onRefresh={loadData}
                />
              )}

              {currentTab === 'all_requests' && (
                <RequestsListView
                  requests={openRequests}
                  branches={branches}
                  actionTypes={actionTypes}
                  title={t.nav.allRequests}
                  subtitle="جميع الطلبات النشطة الجارية عبر الفروع الـ 21"
                  onOpenRequest={handleOpenRequest}
                  onCompose={() => setShowCompose(true)}
                  onRefresh={loadData}
                />
              )}

              {currentTab === 'branch_inbox' && (
                <BranchInboxView
                  requests={requests}
                  onOpenRequest={handleOpenRequest}
                />
              )}

              {currentTab === 'other_inbox' && (
                <OtherInboxView
                  requests={requests}
                  onRefreshRequests={loadData}
                />
              )}

              {currentTab === 'needs_review' && (
                <OtherInboxView
                  requests={requests}
                  onRefreshRequests={loadData}
                />
              )}

              {currentTab === 'sent_mail' && (
                <SentMailView
                  requests={requests}
                  onOpenRequest={handleOpenRequest}
                />
              )}

              {currentTab === 'closed_archive' && (
                <RequestsListView
                  requests={closedRequests}
                  branches={branches}
                  actionTypes={actionTypes}
                  title={t.nav.closedRequests}
                  subtitle="الأرشيف التاريخي للطلبات المنجزة والمغلقة"
                  onOpenRequest={handleOpenRequest}
                  onCompose={() => setShowCompose(true)}
                  onRefresh={loadData}
                />
              )}

              {currentTab === 'tasks' && <TasksView />}

              {currentTab === 'employees' && (
                <EmployeesView users={users} onRefresh={loadData} />
              )}

              {currentTab === 'admins' && (
                <AdminsView users={users} branches={branches} onRefresh={loadData} />
              )}

              {currentTab === 'branches' && (
                <BranchesView branches={branches} onRefresh={loadData} />
              )}

              {currentTab === 'action_types' && (
                <ActionTypesView actionTypes={actionTypes} onRefresh={loadData} />
              )}

              {currentTab === 'email_templates' && <TemplatesView />}

              {currentTab === 'analytics' && <AnalyticsView />}

              {currentTab === 'excel_center' && <ExcelImportExportView />}

              {currentTab === 'audit_logs' && <AuditLogsView />}

              {currentTab === 'email_settings' && <SettingsView />}
            </>
          )}
        </main>
      </div>

      {/* Compose Request Modal */}
      <ComposeModal
        isOpen={showCompose}
        onClose={() => setShowCompose(false)}
        branches={branches}
        actionTypes={actionTypes}
        onSuccess={(newReq) => {
          loadData();
          setSelectedRequestId(newReq.requestId);
        }}
      />

      {/* Broadcast Modal */}
      <BroadcastModal
        isOpen={showBroadcast}
        onClose={() => setShowBroadcast(false)}
        branches={branches}
        actionTypes={actionTypes}
        onSuccess={() => {
          loadData();
          setCurrentTab('all_requests');
        }}
      />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}

export default App;
