import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../data');
fs.mkdirSync(dataDir, { recursive: true });

export const DB_PATH = path.join(dataDir, 'ht_auto.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS CompanySettings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      companyName TEXT NOT NULL,
      shortName TEXT NOT NULL,
      industry TEXT NOT NULL,
      slogan TEXT NOT NULL,
      primaryColors TEXT NOT NULL,
      autoExecuteTasks INTEGER NOT NULL DEFAULT 1,
      simulationSpeed TEXT NOT NULL DEFAULT 'normal',
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      description TEXT NOT NULL,
      headEmployeeId TEXT,
      floor INTEGER NOT NULL,
      performanceScore REAL NOT NULL DEFAULT 90,
      budgetVnd INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS Rooms (
      id TEXT PRIMARY KEY,
      roomNumber INTEGER NOT NULL UNIQUE,
      name TEXT NOT NULL,
      departmentId TEXT,
      floor INTEGER NOT NULL,
      roomType TEXT NOT NULL,
      description TEXT NOT NULL,
      posX REAL NOT NULL,
      posY REAL NOT NULL,
      posZ REAL NOT NULL,
      width REAL NOT NULL,
      depth REAL NOT NULL,
      accentColor TEXT NOT NULL,
      FOREIGN KEY (departmentId) REFERENCES Departments(id)
    );

    CREATE TABLE IF NOT EXISTS Employees (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      roomId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Online',
      currentTask TEXT NOT NULL,
      taskProgress INTEGER NOT NULL DEFAULT 0,
      avatarColor TEXT NOT NULL,
      suitColor TEXT NOT NULL,
      hairColor TEXT NOT NULL,
      gender TEXT NOT NULL DEFAULT 'male',
      animationMode TEXT NOT NULL DEFAULT 'typing',
      performanceScore REAL NOT NULL DEFAULT 92,
      tasksCompleted INTEGER NOT NULL DEFAULT 0,
      posX REAL NOT NULL DEFAULT 0,
      posY REAL NOT NULL DEFAULT 0,
      posZ REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (departmentId) REFERENCES Departments(id),
      FOREIGN KEY (roomId) REFERENCES Rooms(id)
    );

    CREATE TABLE IF NOT EXISTS EmployeeSkills (
      id TEXT PRIMARY KEY,
      employeeId TEXT NOT NULL,
      skillOrder INTEGER NOT NULL,
      skillCode TEXT NOT NULL,
      skillName TEXT NOT NULL,
      description TEXT NOT NULL,
      proficiency INTEGER NOT NULL DEFAULT 95,
      FOREIGN KEY (employeeId) REFERENCES Employees(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Tasks (
      id TEXT PRIMARY KEY,
      parentTaskId TEXT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      assignedBy TEXT NOT NULL,
      assigneeId TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      skillUsed TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'high',
      status TEXT NOT NULL DEFAULT 'pending',
      progress INTEGER NOT NULL DEFAULT 0,
      resultSummary TEXT,
      resultData TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      completedAt TEXT,
      FOREIGN KEY (assigneeId) REFERENCES Employees(id),
      FOREIGN KEY (departmentId) REFERENCES Departments(id)
    );

    CREATE TABLE IF NOT EXISTS TaskHistory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      taskId TEXT NOT NULL,
      employeeId TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (taskId) REFERENCES Tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (employeeId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS Cars (
      id TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      variant TEXT NOT NULL,
      category TEXT NOT NULL,
      year INTEGER NOT NULL,
      fuelType TEXT NOT NULL,
      powerHp INTEGER NOT NULL,
      seats INTEGER NOT NULL,
      transmission TEXT NOT NULL,
      priceVnd INTEGER NOT NULL,
      costVnd INTEGER NOT NULL,
      color TEXT NOT NULL,
      hexColor TEXT NOT NULL,
      specs TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS CarInventory (
      id TEXT PRIMARY KEY,
      carId TEXT NOT NULL,
      vinPrefix TEXT NOT NULL,
      warehouseZone TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      reserved INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Sẵn sàng giao',
      lastUpdated TEXT NOT NULL,
      FOREIGN KEY (carId) REFERENCES Cars(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Customers (
      id TEXT PRIMARY KEY,
      fullName TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      city TEXT NOT NULL,
      interestModel TEXT NOT NULL,
      budgetVnd INTEGER NOT NULL,
      stage TEXT NOT NULL DEFAULT 'Tư vấn',
      assignedEmployeeId TEXT NOT NULL,
      satisfaction INTEGER NOT NULL DEFAULT 5,
      notes TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (assignedEmployeeId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS Orders (
      id TEXT PRIMARY KEY,
      orderCode TEXT NOT NULL UNIQUE,
      customerId TEXT NOT NULL,
      carId TEXT NOT NULL,
      salesEmployeeId TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      quotedPriceVnd INTEGER NOT NULL,
      discountVnd INTEGER NOT NULL DEFAULT 0,
      totalVnd INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Đã báo giá',
      orderDate TEXT NOT NULL,
      deliveryDate TEXT,
      FOREIGN KEY (customerId) REFERENCES Customers(id),
      FOREIGN KEY (carId) REFERENCES Cars(id),
      FOREIGN KEY (salesEmployeeId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS MaintenanceSchedules (
      id TEXT PRIMARY KEY,
      customerId TEXT NOT NULL,
      carModel TEXT NOT NULL,
      plateNumber TEXT NOT NULL,
      serviceType TEXT NOT NULL,
      scheduledDate TEXT NOT NULL,
      technicianId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Đã đặt lịch',
      diagnosticNote TEXT NOT NULL,
      estimatedCostVnd INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (customerId) REFERENCES Customers(id),
      FOREIGN KEY (technicianId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS MarketingCampaigns (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      channel TEXT NOT NULL,
      targetModel TEXT NOT NULL,
      budgetVnd INTEGER NOT NULL,
      spentVnd INTEGER NOT NULL,
      leadsGenerated INTEGER NOT NULL,
      conversions INTEGER NOT NULL,
      status TEXT NOT NULL,
      ownerId TEXT NOT NULL,
      startDate TEXT NOT NULL,
      endDate TEXT NOT NULL,
      FOREIGN KEY (ownerId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS Reports (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      reportType TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      authorId TEXT NOT NULL,
      summary TEXT NOT NULL,
      metricsJson TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (departmentId) REFERENCES Departments(id),
      FOREIGN KEY (authorId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS Notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level TEXT NOT NULL DEFAULT 'info',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      source TEXT NOT NULL,
      isRead INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ActivityLogs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      targetType TEXT NOT NULL,
      targetId TEXT,
      detail TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ChatMessages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      employeeId TEXT,
      sender TEXT NOT NULL,
      message TEXT NOT NULL,
      metadataJson TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Meetings (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      meetingType TEXT NOT NULL DEFAULT 'company',
      departmentId TEXT,
      organizerId TEXT,
      scheduledAt TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      agenda TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      minutes TEXT NOT NULL DEFAULT '',
      aiSummary TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS MeetingParticipants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      meetingId TEXT NOT NULL,
      employeeId TEXT NOT NULL,
      attendance TEXT NOT NULL DEFAULT 'invited',
      note TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (meetingId) REFERENCES Meetings(id) ON DELETE CASCADE,
      FOREIGN KEY (employeeId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS MeetingActionItems (
      id TEXT PRIMARY KEY,
      meetingId TEXT NOT NULL,
      title TEXT NOT NULL,
      assigneeId TEXT NOT NULL,
      taskId TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (meetingId) REFERENCES Meetings(id) ON DELETE CASCADE,
      FOREIGN KEY (assigneeId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS GarageServiceOrders (
      id TEXT PRIMARY KEY,
      orderCode TEXT NOT NULL UNIQUE,
      customerId TEXT NOT NULL,
      carModel TEXT NOT NULL,
      plateNumber TEXT NOT NULL,
      vin TEXT NOT NULL DEFAULT '',
      bayName TEXT NOT NULL DEFAULT 'Khoang tiếp nhận 1',
      zoneType TEXT NOT NULL DEFAULT 'reception',
      initialCondition TEXT NOT NULL DEFAULT '',
      workItemsJson TEXT NOT NULL DEFAULT '[]',
      technicianId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Chờ tiếp nhận',
      progress INTEGER NOT NULL DEFAULT 0,
      estimatedCostVnd INTEGER NOT NULL DEFAULT 0,
      finalCostVnd INTEGER NOT NULL DEFAULT 0,
      invoiceCreated INTEGER NOT NULL DEFAULT 0,
      scheduledDate TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (customerId) REFERENCES Customers(id),
      FOREIGN KEY (technicianId) REFERENCES Employees(id)
    );

    CREATE TABLE IF NOT EXISTS GarageParts (
      id TEXT PRIMARY KEY,
      partCode TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      minStock INTEGER NOT NULL DEFAULT 5,
      unitPriceVnd INTEGER NOT NULL DEFAULT 0,
      supplier TEXT NOT NULL DEFAULT '',
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS FinanceTransactions (
      id TEXT PRIMARY KEY,
      txCode TEXT NOT NULL UNIQUE,
      txType TEXT NOT NULL,
      category TEXT NOT NULL,
      departmentId TEXT,
      amountVnd INTEGER NOT NULL,
      referenceType TEXT,
      referenceId TEXT,
      description TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS DepartmentNotes (
      id TEXT PRIMARY KEY,
      roomId TEXT,
      departmentId TEXT,
      authorName TEXT NOT NULL,
      noteType TEXT NOT NULL DEFAULT 'note',
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      metadataJson TEXT NOT NULL DEFAULT '{}',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS TestDriveBookings (
      id TEXT PRIMARY KEY,
      customerName TEXT NOT NULL,
      phone TEXT NOT NULL,
      carId TEXT,
      carName TEXT NOT NULL,
      bookingType TEXT NOT NULL DEFAULT 'test_drive',
      preferredDate TEXT NOT NULL,
      assignedEmployeeId TEXT,
      status TEXT NOT NULL DEFAULT 'Chờ xác nhận',
      notes TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL
    );
  `);
}
