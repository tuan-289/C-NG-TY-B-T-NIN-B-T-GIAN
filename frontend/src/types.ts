export type EmployeeStatus = 'Online' | 'Working' | 'Idle' | 'Meeting';

export interface EmployeeSkill {
  id: string;
  employeeId: string;
  skillOrder: number;
  skillCode: string;
  skillName: string;
  description: string;
  proficiency: number;
}

export interface Employee {
  id: string;
  code: string;
  name: string;
  role: string;
  departmentId: string;
  departmentName?: string;
  departmentCode?: string;
  roomId: string;
  roomName?: string;
  roomNumber?: number;
  floor?: number;
  roomX?: number;
  roomY?: number;
  roomZ?: number;
  status: EmployeeStatus;
  currentTask: string;
  taskProgress: number;
  avatarColor: string;
  suitColor: string;
  hairColor: string;
  gender: 'male' | 'female';
  animationMode: 'typing' | 'working' | 'walking' | 'meeting' | 'idle';
  performanceScore: number;
  tasksCompleted: number;
  posX: number;
  posY: number;
  posZ: number;
  skills: EmployeeSkill[];
}

export interface Room {
  id: string;
  roomNumber: number;
  name: string;
  departmentId: string;
  departmentName?: string;
  departmentCode?: string;
  floor: number;
  roomType: string;
  description: string;
  posX: number;
  posY: number;
  posZ: number;
  width: number;
  depth: number;
  accentColor: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  headEmployeeId: string;
  headName?: string;
  headRole?: string;
  floor: number;
  performanceScore: number;
  budgetVnd: number;
  employeeCount?: number;
  roomCount?: number;
  taskCount?: number;
}

export interface Task {
  id: string;
  parentTaskId: string | null;
  title: string;
  description: string;
  assignedBy: string;
  assigneeId: string;
  assigneeName?: string;
  assigneeRole?: string;
  departmentId: string;
  departmentName?: string;
  skillUsed: string;
  priority: string;
  status: 'pending' | 'in_progress' | 'completed';
  progress: number;
  resultSummary: string | null;
  resultData: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface TaskHistoryItem {
  id: number;
  taskId: string;
  taskTitle?: string;
  employeeId: string;
  employeeName?: string;
  action: string;
  detail: string;
  progress: number;
  createdAt: string;
}

export interface Car {
  id: string;
  brand: string;
  model: string;
  variant: string;
  category: string;
  year: number;
  fuelType: string;
  powerHp: number;
  seats: number;
  transmission: string;
  priceVnd: number;
  costVnd: number;
  color: string;
  hexColor: string;
  specs: string;
  featured: number;
  inventoryId?: string;
  vinPrefix?: string;
  warehouseZone?: string;
  quantity?: number;
  reserved?: number;
  stockStatus?: string;
  lastUpdated?: string;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  interestModel: string;
  budgetVnd: number;
  stage: string;
  assignedEmployeeId: string;
  assignedName?: string;
  satisfaction: number;
  notes: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderCode: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  carId: string;
  carName?: string;
  salesEmployeeId: string;
  salesName?: string;
  quantity: number;
  quotedPriceVnd: number;
  discountVnd: number;
  totalVnd: number;
  status: string;
  orderDate: string;
  deliveryDate: string | null;
}

export interface MaintenanceSchedule {
  id: string;
  customerId: string;
  customerName?: string;
  carModel: string;
  plateNumber: string;
  serviceType: string;
  scheduledDate: string;
  technicianId: string;
  technicianName?: string;
  status: string;
  diagnosticNote: string;
  estimatedCostVnd: number;
}

export interface MarketingCampaign {
  id: string;
  name: string;
  channel: string;
  targetModel: string;
  budgetVnd: number;
  spentVnd: number;
  leadsGenerated: number;
  conversions: number;
  status: string;
  ownerId: string;
  ownerName?: string;
  startDate: string;
  endDate: string;
}

export interface Report {
  id: string;
  title: string;
  reportType: string;
  departmentId: string;
  departmentName?: string;
  authorId: string;
  authorName?: string;
  authorRole?: string;
  summary: string;
  metricsJson: string;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  level: 'info' | 'warning' | 'success';
  title: string;
  message: string;
  source: string;
  isRead: number;
  createdAt: string;
}

export interface ActivityLog {
  id: number;
  actor: string;
  action: string;
  targetType: string;
  targetId: string | null;
  detail: string;
  createdAt: string;
}

export interface ChatMessage {
  id: number;
  channel: 'central' | 'employee';
  employeeId: string | null;
  sender: string;
  message: string;
  metadataJson: string | null;
  createdAt: string;
}

export interface DashboardData {
  company: {
    companyName: string;
    shortName: string;
    industry: string;
    slogan: string;
    autoExecuteTasks: number;
    simulationSpeed: string;
  };
  kpis: {
    totalEmployees: number;
    onlineEmployees: number;
    workingEmployees: number;
    totalDepartments: number;
    totalRooms: number;
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    pendingTasks: number;
    totalCarsInStock: number;
    reservedCars: number;
    totalOrders: number;
    simulatedRevenueVnd: number;
  };
  charts: {
    salesByBrand: Array<{ label: string; revenueVnd: number; orderCount: number }>;
    employeePerformance: Array<{
      id: string;
      name: string;
      role: string;
      status: EmployeeStatus;
      performanceScore: number;
      tasksCompleted: number;
      taskProgress: number;
    }>;
    departmentPerformance: Array<{
      id: string;
      name: string;
      code: string;
      performanceScore: number;
      floor: number;
      staffCount: number;
      taskCount: number;
    }>;
  };
  alerts: NotificationItem[];
  recentReports: Report[];
}

export type NavTab =
  | 'overview'
  | 'office3d'
  | 'employees'
  | 'departments'
  | 'ai-dispatch'
  | 'tasks'
  | 'cars'
  | 'inventory'
  | 'customers'
  | 'marketing'
  | 'reports'
  | 'logs'
  | 'settings';

export interface MeetingParticipant {
  id: number;
  meetingId: string;
  employeeId: string;
  employeeName: string;
  employeeRole: string;
  employeeCode: string;
  departmentName?: string;
  attendance: 'invited' | 'present' | 'absent';
  note: string;
}

export interface MeetingActionItem {
  id: string;
  meetingId: string;
  title: string;
  assigneeId: string;
  assigneeName: string;
  taskId: string | null;
  taskStatus?: string;
  taskProgress?: number;
  status: string;
  createdAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  meetingType: 'company' | 'department' | 'quick';
  departmentId: string | null;
  departmentName?: string;
  organizerId: string | null;
  organizerName?: string;
  scheduledAt: string;
  status: 'scheduled' | 'ongoing' | 'completed';
  agenda: string;
  notes: string;
  minutes: string;
  aiSummary: string;
  createdAt: string;
  participants: MeetingParticipant[];
  actionItems: MeetingActionItem[];
}

export type GarageStatus =
  | 'Chờ tiếp nhận'
  | 'Đang kiểm tra'
  | 'Chờ duyệt báo giá'
  | 'Đang sửa chữa'
  | 'Đang bảo dưỡng'
  | 'Đang chăm sóc xe'
  | 'Chờ kiểm tra cuối'
  | 'Hoàn thành'
  | 'Đã bàn giao';

export type GarageZoneType =
  | 'reception'
  | 'inspection'
  | 'repair'
  | 'maintenance'
  | 'detailing'
  | 'parts'
  | 'qc'
  | 'handover';

export interface GarageServiceOrder {
  id: string;
  orderCode: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  carModel: string;
  plateNumber: string;
  vin: string;
  bayName: string;
  zoneType: GarageZoneType;
  initialCondition: string;
  workItemsJson: string;
  technicianId: string;
  technicianName?: string;
  status: GarageStatus;
  progress: number;
  estimatedCostVnd: number;
  finalCostVnd: number;
  invoiceCreated: number;
  scheduledDate: string;
  updatedAt: string;
  createdAt: string;
}

export interface GaragePart {
  id: string;
  partCode: string;
  name: string;
  category: string;
  quantity: number;
  minStock: number;
  unitPriceVnd: number;
  supplier: string;
  updatedAt: string;
}

export interface FinanceTransaction {
  id: string;
  txCode: string;
  txType: 'income' | 'expense' | 'deposit' | 'payroll';
  category: string;
  departmentId: string | null;
  departmentName?: string;
  amountVnd: number;
  referenceType: string | null;
  referenceId: string | null;
  description: string;
  createdAt: string;
}

export interface FinanceSummary {
  income: number;
  deposit: number;
  expense: number;
  payroll: number;
  netProfit: number;
}

export interface DepartmentNote {
  id: string;
  roomId: string | null;
  departmentId: string | null;
  authorName: string;
  noteType: 'schedule' | 'note' | 'approval' | 'social' | 'ticket' | 'asset';
  title: string;
  content: string;
  status: string;
  metadataJson: string;
  createdAt: string;
}

export interface TestDriveBooking {
  id: string;
  customerName: string;
  phone: string;
  carId: string | null;
  carName: string;
  bookingType: 'test_drive' | 'consultation' | 'quote';
  preferredDate: string;
  assignedEmployeeId: string | null;
  assignedName?: string;
  status: string;
  notes: string;
  createdAt: string;
}

export interface RoomWorkspaceData {
  room: Room & {
    departmentDescription?: string;
    deptPerformance?: number;
    deptBudget?: number;
  };
  employees: Employee[];
  tasks: Task[];
  notes: DepartmentNote[];
  logs: ActivityLog[];
  finance: FinanceTransaction[];
  bookings: TestDriveBooking[];
  meetingsCount: number;
  garageCount: number;
}

export interface VoiceCommandResponse {
  intent: string;
  reply: string;
  navigateTo?: NavTab;
  openModal?: 'garage' | 'meeting';
  openRoomId?: string;
  cameraPreset?: 'overview' | 'cinematic' | 'building' | 'showroom' | 'garage' | 'street' | 'free';
  carId?: string;
  engine: string;
}
