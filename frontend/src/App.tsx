import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Box,
  Users,
  Building2,
  Bot,
  ClipboardList,
  Car as CarIcon,
  Warehouse,
  UserCheck,
  Megaphone,
  FileBarChart,
  ScrollText,
  Settings,
  Bell,
  Menu,
  X,
  Wrench,
  Monitor,
  Mic
} from 'lucide-react';
import { api } from './api';
import {
  ActivityLog,
  Car,
  Customer,
  DashboardData,
  Department,
  Employee,
  GarageServiceOrder,
  MaintenanceSchedule,
  MarketingCampaign,
  Meeting,
  NavTab,
  Order,
  Report,
  Room,
  Task,
  VoiceCommandResponse
} from './types';
import { BrandLogo } from './components/BrandLogo';
import { EmployeeDrawer } from './components/EmployeeDrawer';
import { VoiceAssistantWidget } from './components/VoiceAssistantWidget';
import { CompanyMeetingPanel } from './components/CompanyMeetingPanel';
import { DepartmentWorkspaceModal } from './components/modals/DepartmentWorkspaceModal';
import { MeetingRoomModal } from './components/modals/MeetingRoomModal';
import { GarageModal } from './components/modals/GarageModal';
import { ShowroomCarModal } from './components/modals/ShowroomCarModal';
import { CampusCarInfo } from './components/three/CampusCars';
import { CameraPreset } from './components/three/campusLayout';
import { EmployeeNavState, MeetingPhase } from './components/three/EmployeeNavigation';
import {
  exitBrowserFullscreen,
  onBrowserFullscreenChange,
  requestBrowserFullscreen
} from './utils/FullscreenController';
import { OverviewView } from './components/views/OverviewView';
import { Office3DView } from './components/views/Office3DView';
import { EmployeesView } from './components/views/EmployeesView';
import { DepartmentsView } from './components/views/DepartmentsView';
import { AiDispatchView } from './components/views/AiDispatchView';
import { TasksView } from './components/views/TasksView';
import { CarsView } from './components/views/CarsView';
import { InventoryView } from './components/views/InventoryView';
import { CustomersView } from './components/views/CustomersView';
import { MarketingView } from './components/views/MarketingView';
import { ReportsView } from './components/views/ReportsView';
import { LogsView } from './components/views/LogsView';
import { SettingsView } from './components/views/SettingsView';

const SIDEBAR_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'office3d', label: 'Văn phòng 3D', icon: Box },
  { id: 'employees', label: 'Nhân viên AI', icon: Users },
  { id: 'departments', label: 'Phòng ban', icon: Building2 },
  { id: 'ai-dispatch', label: 'Giao việc AI', icon: Bot },
  { id: 'tasks', label: 'Quản lý nhiệm vụ', icon: ClipboardList },
  { id: 'cars', label: 'Quản lý ô tô', icon: CarIcon },
  { id: 'inventory', label: 'Quản lý kho xe', icon: Warehouse },
  { id: 'customers', label: 'Khách hàng', icon: UserCheck },
  { id: 'marketing', label: 'Marketing', icon: Megaphone },
  { id: 'reports', label: 'Báo cáo', icon: FileBarChart },
  { id: 'logs', label: 'Lịch sử hoạt động', icon: ScrollText },
  { id: 'settings', label: 'Cài đặt', icon: Settings }
];

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [cars, setCars] = useState<Car[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceSchedule[]>([]);
  const [garageOrders, setGarageOrders] = useState<GarageServiceOrder[]>([]);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [focusRoomId, setFocusRoomId] = useState<string | null>(null);
  const [focusEmployeeId, setFocusEmployeeId] = useState<string | null>(null);
  const [externalPreset, setExternalPreset] = useState<CameraPreset | null>(null);
  const [showNotif, setShowNotif] = useState(false);

  // Smart Enterprise interactive modals
  const [workspaceRoom, setWorkspaceRoom] = useState<Room | null>(null);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [garageFocusOrderId, setGarageFocusOrderId] = useState<string | null>(null);
  const [inspectCar, setInspectCar] = useState<CampusCarInfo | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);

  // All-Hands Company Meeting live 3D simulation state
  const [companyMeeting, setCompanyMeeting] = useState<Meeting | null>(null);
  const [meetingPanelOpen, setMeetingPanelOpen] = useState(false);
  const [meetingPhase, setMeetingPhase] = useState<MeetingPhase>('idle');
  const [navStates, setNavStates] = useState<Record<string, EmployeeNavState>>({});
  const [speakingEmployeeId, setSpeakingEmployeeId] = useState<string | null>(null);
  const [chairmanSpeaking, setChairmanSpeaking] = useState(false);

  // Fullscreen Panorama state
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const offFs = onBrowserFullscreenChange((fs) => {
      if (!fs) setIsFullscreen(false);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        exitBrowserFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      offFs();
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  const handleToggleFullscreen = async () => {
    if (!isFullscreen) {
      setActiveTab('office3d');
      setExternalPreset('citywide');
      setIsFullscreen(true);
      await requestBrowserFullscreen(document.documentElement);
    } else {
      setIsFullscreen(false);
      await exitBrowserFullscreen();
    }
  };

  const handleNavStateChange = useCallback((empId: string, state: EmployeeNavState) => {
    setNavStates((prev) => (prev[empId] === state ? prev : { ...prev, [empId]: state }));
  }, []);

  const handleStartCompanyMeeting = async () => {
    try {
      const res = await api.startCompanyMeeting();
      setCompanyMeeting(res.meeting);
      setMeetingPanelOpen(true);
      setSpeakingEmployeeId(null);
      setActiveTab('office3d');
      setExternalPreset('boardroom');
      setMeetingPhase('summoning');
      refreshAll();
    } catch (err) {
      console.error('Lỗi triệu tập họp toàn công ty:', err);
    }
  };

  const handleEndCompanyMeeting = async (notes: string, minutes: string) => {
    if (companyMeeting?.id) {
      await api.endCompanyMeeting(companyMeeting.id, notes, minutes);
    }
    setSpeakingEmployeeId(null);
    setChairmanSpeaking(false);
    setMeetingPhase('returning');
    setTimeout(() => {
      setMeetingPhase('idle');
      setCompanyMeeting(null);
      refreshAll();
    }, 11000);
    refreshAll();
  };

  const refreshAll = useCallback(async () => {
    try {
      const [d, r, dp, e, t, c, cu, o, m, go, mk, rep, lg] = await Promise.all([
        api.getDashboard(),
        api.getRooms(),
        api.getDepartments(),
        api.getEmployees(),
        api.getTasks(),
        api.getCars(),
        api.getCustomers(),
        api.getOrders(),
        api.getMaintenance(),
        api.getGarageOrders(),
        api.getMarketing(),
        api.getReports(),
        api.getLogs()
      ]);
      setDashboard(d);
      setRooms(r);
      setDepartments(dp);
      setEmployees(e);
      setTasks(t);
      setCars(c);
      setCustomers(cu);
      setOrders(o);
      setMaintenance(m);
      setGarageOrders(go);
      setCampaigns(mk);
      setReports(rep);
      setLogs(lg);
      setSelectedEmployee((prev) => (prev ? e.find((x) => x.id === prev.id) || prev : null));
    } catch (err) {
      console.error('Lỗi tải dữ liệu:', err);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const id = setInterval(refreshAll, 5000);
    return () => clearInterval(id);
  }, [refreshAll]);

  const unreadCount = (dashboard?.alerts || []).filter((a) => !a.isRead).length;

  const handleGoToRoom3D = (roomId: string) => {
    setFocusRoomId(roomId);
    setFocusEmployeeId(null);
    setActiveTab('office3d');
  };

  const handleLocateEmployee3D = (emp: Employee) => {
    setFocusEmployeeId(emp.id);
    setFocusRoomId(emp.roomId);
    setSelectedEmployee(emp);
    setActiveTab('office3d');
  };

  const handleOpenRoomWorkspace = (room: Room) => {
    if (room.roomType === 'boardroom') {
      setMeetingOpen(true);
    } else if (room.roomType === 'service') {
      setGarageFocusOrderId(null);
      setGarageOpen(true);
    } else {
      setWorkspaceRoom(room);
    }
  };

  const handleVoiceAction = (res: VoiceCommandResponse) => {
    if (res.openModal === 'meeting') setMeetingOpen(true);
    if (res.openModal === 'garage') { setGarageFocusOrderId(null); setGarageOpen(true); }
    if (res.openRoomId) {
      const rm = rooms.find((r) => r.id === res.openRoomId);
      if (rm) handleOpenRoomWorkspace(rm);
    }
    if (res.navigateTo) setActiveTab(res.navigateTo);
    if (res.cameraPreset) {
      setActiveTab('office3d');
      setExternalPreset(res.cameraPreset);
    }
    refreshAll();
  };

  return (
    <div className="dark-enterprise flex h-screen w-screen overflow-hidden bg-[#07111F] text-slate-100">
      {/* Dark Luxury Navy Sidebar with Cyan Glow */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#07111F] border-r border-cyan-500/25 shadow-2xl flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-cyan-500/20 flex items-center justify-between">
          <BrandLogo />
          <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden text-slate-400 hover:text-cyan-300">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#102542] to-[#0E354A] text-white font-bold border border-cyan-400/70 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                    : 'text-slate-300 border border-transparent hover:bg-cyan-500/10 hover:text-cyan-200'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#22D3EE]' : 'text-[#D4AF37]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-cyan-500/20 bg-[#0A182B] text-[11px] text-slate-400">
          <div className="font-bold text-[#FDE68A]">AT AUTO · Manhattan 3D</div>
          <div>10 tầng HQ · {employees.length} AI · {cars.length} dòng xe</div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#07111F]">
        {/* Top Frosted Dark Luxury Header */}
        <header className="h-14 shrink-0 border-b border-cyan-500/25 bg-[#0A1628]/90 backdrop-blur-md px-4 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-[#101E32] border border-cyan-500/30 text-cyan-300"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
              <span className="text-[#FDE68A] font-extrabold tracking-wide">ANH TUẤN AUTO</span>
              <span className="hidden sm:inline text-cyan-500/50">·</span>
              <span className="hidden sm:inline text-cyan-200 font-medium">
                {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <button
              onClick={handleStartCompanyMeeting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-md hover:brightness-110 transition"
            >
              <Mic className="h-3.5 w-3.5" />
              HỌP TOÀN CÔNG TY
            </button>
            <button
              onClick={() => setMeetingOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-bold text-indigo-800 transition"
            >
              <Monitor className="h-3.5 w-3.5" />
              Phòng họp
            </button>
            <button
              onClick={() => { setGarageFocusOrderId(null); setGarageOpen(true); }}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 text-xs font-bold text-orange-800 transition"
            >
              <Wrench className="h-3.5 w-3.5" />
              Gara ({garageOrders.length})
            </button>
            <button
              onClick={() => setActiveTab('office3d')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0B1730] hover:bg-[#132548] border border-[#D4AF37]/60 px-3.5 py-1.5 text-xs font-bold text-[#F3D46B] shadow-sm transition"
            >
              <Box className="h-3.5 w-3.5" />
              Không gian 3D
            </button>
            <button
              onClick={async () => {
                setShowNotif((v) => !v);
                if (unreadCount > 0) {
                  await api.markNotificationsRead();
                  refreshAll();
                }
              }}
              className="relative p-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:border-[#D4AF37]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#D4AF37] text-[#070B14] text-[10px] font-extrabold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotif && (
              <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl bg-white border border-slate-200 shadow-2xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#0B1730]">
                  <span>Thông báo Hệ thống</span>
                  <button onClick={() => setShowNotif(false)} className="text-slate-400 hover:text-[#0B1730]">
                    Đóng
                  </button>
                </div>
                {(dashboard?.alerts || []).map((a) => (
                  <div key={a.id} className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-[11px]">
                    <div className="font-bold text-[#0B1730]">{a.title}</div>
                    <div className="text-slate-600 mt-0.5">{a.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Active View Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'overview' && <OverviewView data={dashboard} onNavigate={setActiveTab} />}
          {activeTab === 'office3d' && (
            <Office3DView
              rooms={rooms}
              employees={employees}
              cars={cars}
              garageOrders={garageOrders}
              initialRoomId={focusRoomId}
              initialEmployeeId={focusEmployeeId}
              externalPreset={externalPreset}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
              meetingPhase={meetingPhase}
              speakingEmployeeId={speakingEmployeeId}
              chairmanSpeaking={chairmanSpeaking}
              onStartCompanyMeeting={handleStartCompanyMeeting}
              onNavStateChange={handleNavStateChange}
              onClearExternalPreset={() => setExternalPreset(null)}
              selectedEmployee={selectedEmployee}
              onSelectEmployee={setSelectedEmployee}
              onOpenRoomWorkspace={handleOpenRoomWorkspace}
              onOpenMeeting={() => setMeetingOpen(true)}
              onOpenGarage={(orderId) => {
                setGarageFocusOrderId(orderId || null);
                setGarageOpen(true);
              }}
              onInspectCar={(car) => setInspectCar(car)}
            />
          )}
          {activeTab === 'employees' && (
            <EmployeesView
              employees={employees}
              rooms={rooms}
              departments={departments}
              onSelectEmployee={setSelectedEmployee}
              onLocateIn3D={handleLocateEmployee3D}
              onRefresh={refreshAll}
            />
          )}
          {activeTab === 'departments' && (
            <DepartmentsView
              departments={departments}
              rooms={rooms}
              employees={employees}
              onGoToRoom3D={handleGoToRoom3D}
              onOpenRoomWorkspace={handleOpenRoomWorkspace}
            />
          )}
          {activeTab === 'ai-dispatch' && <AiDispatchView tasks={tasks} onRefresh={refreshAll} />}
          {activeTab === 'tasks' && <TasksView tasks={tasks} employees={employees} onRefresh={refreshAll} />}
          {activeTab === 'cars' && <CarsView cars={cars} onRefresh={refreshAll} />}
          {activeTab === 'inventory' && <InventoryView cars={cars} onRefresh={refreshAll} />}
          {activeTab === 'customers' && (
            <CustomersView
              customers={customers}
              orders={orders}
              maintenance={maintenance}
              cars={cars}
              employees={employees}
              onRefresh={refreshAll}
            />
          )}
          {activeTab === 'marketing' && <MarketingView campaigns={campaigns} onRefresh={refreshAll} />}
          {activeTab === 'reports' && <ReportsView reports={reports} />}
          {activeTab === 'logs' && <LogsView logs={logs} />}
          {activeTab === 'settings' && (
            <SettingsView slogan={dashboard?.company?.slogan || ''} onRefresh={refreshAll} />
          )}
        </main>
      </div>

      <EmployeeDrawer
        employee={selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
        onUpdated={refreshAll}
      />

      <DepartmentWorkspaceModal
        room={workspaceRoom}
        employees={employees}
        cars={cars}
        customers={customers}
        orders={orders}
        campaigns={campaigns}
        onClose={() => setWorkspaceRoom(null)}
        onRefresh={refreshAll}
        onOpenMeeting={() => setMeetingOpen(true)}
        onOpenGarage={() => { setGarageFocusOrderId(null); setGarageOpen(true); }}
        onOpenVoice={() => setVoiceOpen(true)}
        onSelectEmployee={setSelectedEmployee}
      />

      <MeetingRoomModal
        open={meetingOpen}
        employees={employees}
        departments={departments}
        onClose={() => setMeetingOpen(false)}
        onRefresh={refreshAll}
      />

      <GarageModal
        open={garageOpen}
        initialOrderId={garageFocusOrderId}
        customers={customers}
        employees={employees}
        onClose={() => setGarageOpen(false)}
        onRefresh={refreshAll}
      />

      <ShowroomCarModal
        car={inspectCar}
        dbCar={inspectCar ? cars.find((c) => c.id === inspectCar.id) || null : null}
        onClose={() => setInspectCar(null)}
        onRefresh={refreshAll}
      />

      <VoiceAssistantWidget
        open={voiceOpen}
        onToggle={setVoiceOpen}
        onAction={handleVoiceAction}
      />

      <CompanyMeetingPanel
        open={meetingPanelOpen}
        meeting={companyMeeting}
        employees={employees}
        phase={meetingPhase}
        navStates={navStates}
        speakingEmployeeId={speakingEmployeeId}
        onSetPhase={setMeetingPhase}
        onSetSpeakingEmployee={setSpeakingEmployeeId}
        onSetChairmanSpeaking={setChairmanSpeaking}
        onEndMeeting={handleEndCompanyMeeting}
        onClose={() => setMeetingPanelOpen(false)}
        onRefresh={refreshAll}
      />
    </div>
  );
}

export default App;
