import express from 'express';
import cors from 'cors';
import { db, initSchema } from './db.js';
import { seedIfEmpty } from './seed.js';
import { executeEmployeeSkill, orchestrateVietnameseCommand } from './aiEngine.js';
import { registerEnterpriseRoutes } from './enterpriseRoutes.js';

initSchema();
seedIfEmpty();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

function logActivity(actor, action, targetType, targetId, detail) {
  db.prepare(`
    INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(actor, action, targetType, targetId || null, detail, new Date().toISOString());
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, brand: 'ANH TUẤN AUTO', shortName: 'AT AUTO' });
});

// Dashboard summary (100% from SQLite)
app.get('/api/dashboard', (_req, res) => {
  const empStats = db.prepare(`
    SELECT
      COUNT(*) AS totalEmployees,
      SUM(CASE WHEN status IN ('Online', 'Working', 'Meeting') THEN 1 ELSE 0 END) AS onlineEmployees,
      SUM(CASE WHEN status = 'Working' THEN 1 ELSE 0 END) AS workingEmployees
    FROM Employees
  `).get();

  const deptCount = db.prepare('SELECT COUNT(*) AS totalDepartments FROM Departments').get().totalDepartments;
  const roomCount = db.prepare('SELECT COUNT(*) AS totalRooms FROM Rooms').get().totalRooms;

  const taskStats = db.prepare(`
    SELECT
      COUNT(*) AS totalTasks,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedTasks,
      SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS inProgressTasks,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingTasks
    FROM Tasks
  `).get();

  const inventoryStats = db.prepare(`
    SELECT COALESCE(SUM(quantity), 0) AS totalCarsInStock, COALESCE(SUM(reserved), 0) AS reservedCars
    FROM CarInventory
  `).get();

  const salesStats = db.prepare(`
    SELECT COUNT(*) AS totalOrders, COALESCE(SUM(totalVnd), 0) AS simulatedRevenueVnd
    FROM Orders
  `).get();

  const salesByBrand = db.prepare(`
    SELECT c.brand || ' ' || c.model AS label, COALESCE(SUM(o.totalVnd), 0) AS revenueVnd, COUNT(o.id) AS orderCount
    FROM Cars c
    LEFT JOIN Orders o ON c.id = o.carId
    GROUP BY c.id
    ORDER BY revenueVnd DESC
  `).all();

  const employeePerformance = db.prepare(`
    SELECT id, name, role, status, performanceScore, tasksCompleted, taskProgress
    FROM Employees
    ORDER BY performanceScore DESC
  `).all();

  const departmentPerformance = db.prepare(`
    SELECT d.id, d.name, d.code, d.performanceScore, d.floor,
      COUNT(DISTINCT e.id) AS staffCount,
      COUNT(DISTINCT t.id) AS taskCount
    FROM Departments d
    LEFT JOIN Employees e ON d.id = e.departmentId
    LEFT JOIN Tasks t ON d.id = t.departmentId
    GROUP BY d.id
    ORDER BY d.performanceScore DESC
  `).all();

  const alerts = db.prepare('SELECT * FROM Notifications ORDER BY id DESC LIMIT 8').all();
  const recentReports = db.prepare(`
    SELECT r.*, e.name AS authorName, d.name AS departmentName
    FROM Reports r
    JOIN Employees e ON r.authorId = e.id
    JOIN Departments d ON r.departmentId = d.id
    ORDER BY r.createdAt DESC LIMIT 6
  `).all();

  res.json({
    company: db.prepare('SELECT * FROM CompanySettings WHERE id = 1').get(),
    kpis: {
      totalEmployees: empStats.totalEmployees || 0,
      onlineEmployees: empStats.onlineEmployees || 0,
      workingEmployees: empStats.workingEmployees || 0,
      totalDepartments: deptCount,
      totalRooms: roomCount,
      totalTasks: taskStats.totalTasks || 0,
      completedTasks: taskStats.completedTasks || 0,
      inProgressTasks: taskStats.inProgressTasks || 0,
      pendingTasks: taskStats.pendingTasks || 0,
      totalCarsInStock: inventoryStats.totalCarsInStock || 0,
      reservedCars: inventoryStats.reservedCars || 0,
      totalOrders: salesStats.totalOrders || 0,
      simulatedRevenueVnd: salesStats.simulatedRevenueVnd || 0
    },
    charts: {
      salesByBrand,
      employeePerformance,
      departmentPerformance
    },
    alerts,
    recentReports
  });
});

// Rooms & Departments
app.get('/api/rooms', (_req, res) => {
  const rooms = db.prepare(`
    SELECT r.*, d.name AS departmentName, d.code AS departmentCode
    FROM Rooms r
    LEFT JOIN Departments d ON r.departmentId = d.id
    ORDER BY r.roomNumber ASC
  `).all();
  res.json(rooms);
});

app.get('/api/departments', (_req, res) => {
  const depts = db.prepare(`
    SELECT d.*, e.name AS headName, e.role AS headRole,
      (SELECT COUNT(*) FROM Employees emp WHERE emp.departmentId = d.id) AS employeeCount,
      (SELECT COUNT(*) FROM Rooms rm WHERE rm.departmentId = d.id) AS roomCount,
      (SELECT COUNT(*) FROM Tasks tk WHERE tk.departmentId = d.id) AS taskCount
    FROM Departments d
    LEFT JOIN Employees e ON d.headEmployeeId = e.id
    ORDER BY d.floor DESC, d.name ASC
  `).all();
  res.json(depts);
});

// Employees + Skills + Room + History
app.get('/api/employees', (_req, res) => {
  const employees = db.prepare(`
    SELECT e.*, d.name AS departmentName, d.code AS departmentCode,
      r.name AS roomName, r.roomNumber, r.floor, r.posX AS roomX, r.posY AS roomY, r.posZ AS roomZ
    FROM Employees e
    JOIN Departments d ON e.departmentId = d.id
    JOIN Rooms r ON e.roomId = r.id
    ORDER BY e.code ASC
  `).all();

  const skills = db.prepare('SELECT * FROM EmployeeSkills ORDER BY employeeId, skillOrder').all();
  const skillMap = {};
  for (const s of skills) {
    if (!skillMap[s.employeeId]) skillMap[s.employeeId] = [];
    skillMap[s.employeeId].push(s);
  }

  const enriched = employees.map((emp) => ({
    ...emp,
    skills: skillMap[emp.id] || []
  }));
  res.json(enriched);
});

app.post('/api/employees', (req, res) => {
  const {
    name,
    role,
    departmentId,
    roomId,
    skill1Name = 'Tư vấn nghiệp vụ',
    skill1Desc = 'Xử lý nghiệp vụ chuyên môn theo dữ liệu ANH TUẤN AUTO.',
    skill2Name = 'Phân tích & Báo cáo',
    skill2Desc = 'Tổng hợp số liệu và đề xuất giải pháp tối ưu.',
    gender = 'male',
    avatarColor = '#D4AF37',
    suitColor = '#0F172A'
  } = req.body;

  if (!name?.trim() || !role?.trim()) {
    return res.status(400).json({ error: 'Vui lòng nhập tên và chức vụ nhân viên' });
  }

  const room = db.prepare('SELECT * FROM Rooms WHERE id = ?').get(roomId || 'room-04');
  if (!room) return res.status(400).json({ error: 'Phòng làm việc không tồn tại' });

  const deptId = departmentId || room.departmentId || 'dept-sales';
  const empCount = db.prepare('SELECT COUNT(*) AS cnt FROM Employees').get().cnt;
  const id = `emp-${Date.now()}`;
  const code = `AT-${String(empCount + 1).padStart(3, '0')}`;

  db.prepare(`
    INSERT INTO Employees (id, code, name, role, departmentId, roomId, status, currentTask, taskProgress, avatarColor, suitColor, hairColor, gender, animationMode, performanceScore, tasksCompleted, posX, posY, posZ)
    VALUES (?, ?, ?, ?, ?, ?, 'Online', ?, 0, ?, ?, '#1E1B18', ?, 'walking', 95.0, 0, ?, ?, ?)
  `).run(
    id,
    code,
    name.trim(),
    role.trim(),
    deptId,
    room.id,
    `Sẵn sàng nhận nhiệm vụ tại ${room.name}`,
    avatarColor,
    suitColor,
    gender,
    room.posX,
    room.posY,
    room.posZ
  );

  const insertSk = db.prepare(`
    INSERT INTO EmployeeSkills (id, employeeId, skillOrder, skillCode, skillName, description, proficiency)
    VALUES (?, ?, ?, ?, ?, ?, 95)
  `);
  insertSk.run(`sk-${id}-1`, id, 1, skill1Name.trim(), skill1Name.trim(), skill1Desc.trim());
  insertSk.run(`sk-${id}-2`, id, 2, skill2Name.trim(), skill2Name.trim(), skill2Desc.trim());

  logActivity('Quản trị viên', 'Thêm nhân viên AI mới', 'Employee', id, `${name.trim()} (${role.trim()}) tại ${room.name}`);
  const created = db.prepare('SELECT * FROM Employees WHERE id = ?').get(id);
  const skills = db.prepare('SELECT * FROM EmployeeSkills WHERE employeeId = ? ORDER BY skillOrder').all(id);
  res.status(201).json({ ...created, skills });
});

app.get('/api/employees/:id', (req, res) => {
  const emp = db.prepare(`
    SELECT e.*, d.name AS departmentName, r.name AS roomName, r.floor
    FROM Employees e
    JOIN Departments d ON e.departmentId = d.id
    JOIN Rooms r ON e.roomId = r.id
    WHERE e.id = ?
  `).get(req.params.id);
  if (!emp) return res.status(404).json({ error: 'Không tìm thấy nhân viên' });

  const skills = db.prepare('SELECT * FROM EmployeeSkills WHERE employeeId = ? ORDER BY skillOrder').all(emp.id);
  const tasks = db.prepare('SELECT * FROM Tasks WHERE assigneeId = ? ORDER BY createdAt DESC LIMIT 15').all(emp.id);
  const history = db.prepare(`
    SELECT th.*, t.title AS taskTitle
    FROM TaskHistory th
    JOIN Tasks t ON th.taskId = t.id
    WHERE th.employeeId = ?
    ORDER BY th.id DESC LIMIT 20
  `).all(emp.id);
  const chat = db.prepare(`
    SELECT * FROM ChatMessages WHERE channel = 'employee' AND employeeId = ? ORDER BY id ASC LIMIT 50
  `).all(emp.id);

  res.json({ ...emp, skills, tasks, history, chat });
});

app.patch('/api/employees/:id/status', (req, res) => {
  const { status, animationMode } = req.body;
  const allowed = ['Online', 'Working', 'Idle', 'Meeting'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Trạng thái không hợp lệ' });

  const mode = animationMode || (status === 'Working' ? 'typing' : status === 'Meeting' ? 'meeting' : status === 'Idle' ? 'idle' : 'walking');
  db.prepare('UPDATE Employees SET status = ?, animationMode = ? WHERE id = ?').run(status, mode, req.params.id);
  const emp = db.prepare('SELECT * FROM Employees WHERE id = ?').get(req.params.id);
  logActivity('Quản trị viên', 'Cập nhật trạng thái nhân viên', 'Employee', req.params.id, `${emp.name} chuyển sang ${status}`);
  res.json(emp);
});

// 1-on-1 Chat with an AI Employee
app.post('/api/employees/:id/chat', (req, res) => {
  const { message } = req.body;
  if (!message || !message.trim()) return res.status(400).json({ error: 'Nội dung chat không được trống' });

  const emp = db.prepare(`
    SELECT e.*, r.name AS roomName, d.name AS departmentName
    FROM Employees e
    JOIN Rooms r ON e.roomId = r.id
    JOIN Departments d ON e.departmentId = d.id
    WHERE e.id = ?
  `).get(req.params.id);
  if (!emp) return res.status(404).json({ error: 'Không tìm thấy nhân viên' });

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO ChatMessages (channel, employeeId, sender, message, metadataJson, createdAt)
    VALUES ('employee', ?, 'Người dùng', ?, ?, ?)
  `).run(emp.id, message.trim(), JSON.stringify({ role: 'user' }), now);

  // Execute real skill calculation based on database to provide factual response
  const skillOutcome = executeEmployeeSkill(emp.id, message.trim());
  const reply = `Xin chào! Tôi là ${emp.name} – ${emp.role} tại ${emp.roomName} (${emp.departmentName}).\n\nVề yêu cầu "${message.trim()}":\n${skillOutcome.summary}`;

  const replyTs = new Date().toISOString();
  db.prepare(`
    INSERT INTO ChatMessages (channel, employeeId, sender, message, metadataJson, createdAt)
    VALUES ('employee', ?, ?, ?, ?, ?)
  `).run(emp.id, `${emp.name} – ${emp.role}`, reply, JSON.stringify({ role: 'assistant', data: skillOutcome.data }), replyTs);

  logActivity(emp.name, 'Phản hồi chat trực tiếp', 'Employee', emp.id, `Trả lời yêu cầu: "${message.trim()}"`);

  const chat = db.prepare(`SELECT * FROM ChatMessages WHERE channel = 'employee' AND employeeId = ? ORDER BY id ASC LIMIT 50`).all(emp.id);
  res.json({ reply, data: skillOutcome.data, chat });
});

// Central AI Orchestration Chat & Task Dispatch
app.get('/api/ai/chat', (_req, res) => {
  const messages = db.prepare(`SELECT * FROM ChatMessages WHERE channel = 'central' ORDER BY id ASC LIMIT 80`).all();
  res.json(messages);
});

app.post('/api/ai/dispatch', (req, res) => {
  const { prompt } = req.body;
  if (!prompt || !prompt.trim()) return res.status(400).json({ error: 'Vui lòng nhập yêu cầu bằng tiếng Việt' });

  const result = orchestrateVietnameseCommand(prompt.trim());
  res.status(201).json(result);
});

// Tasks & TaskHistory
app.get('/api/tasks', (_req, res) => {
  const tasks = db.prepare(`
    SELECT t.*, e.name AS assigneeName, e.role AS assigneeRole, d.name AS departmentName
    FROM Tasks t
    JOIN Employees e ON t.assigneeId = e.id
    JOIN Departments d ON t.departmentId = d.id
    ORDER BY t.createdAt DESC
  `).all();
  res.json(tasks);
});

app.post('/api/tasks', (req, res) => {
  const { title, description, assigneeId, priority = 'medium' } = req.body;
  if (!title || !assigneeId) return res.status(400).json({ error: 'Thiếu tiêu đề hoặc nhân viên thực hiện' });

  const emp = db.prepare('SELECT * FROM Employees WHERE id = ?').get(assigneeId);
  if (!emp) return res.status(404).json({ error: 'Không tìm thấy nhân viên' });

  const skills = db.prepare('SELECT skillCode FROM EmployeeSkills WHERE employeeId = ? ORDER BY skillOrder').all(assigneeId);
  const skillLabel = skills.map((s) => s.skillCode).join(' + ');
  const now = new Date().toISOString();
  const id = `task-${Date.now()}`;

  db.prepare(`
    INSERT INTO Tasks (id, parentTaskId, title, description, assignedBy, assigneeId, departmentId, skillUsed, priority, status, progress, resultSummary, resultData, createdAt, updatedAt, completedAt)
    VALUES (?, NULL, ?, ?, 'Quản trị viên', ?, ?, ?, ?, 'pending', 0, NULL, NULL, ?, ?, NULL)
  `).run(id, title, description || title, assigneeId, emp.departmentId, skillLabel, priority, now, now);

  db.prepare(`
    INSERT INTO TaskHistory (taskId, employeeId, action, detail, progress, createdAt)
    VALUES (?, ?, 'Giao nhiệm vụ mới', ?, 0, ?)
  `).run(id, assigneeId, `Giao cho ${emp.name}: ${title}`, now);

  logActivity('Quản trị viên', 'Tạo nhiệm vụ thủ công', 'Task', id, title);
  res.status(201).json(db.prepare('SELECT * FROM Tasks WHERE id = ?').get(id));
});

app.post('/api/tasks/:id/execute', (req, res) => {
  const task = db.prepare('SELECT * FROM Tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Không tìm thấy nhiệm vụ' });

  const outcome = executeEmployeeSkill(task.assigneeId, task.description || task.title);
  const ts = new Date().toISOString();

  db.prepare(`
    UPDATE Tasks SET status = 'completed', progress = 100, resultSummary = ?, resultData = ?, updatedAt = ?, completedAt = ?
    WHERE id = ?
  `).run(outcome.summary, JSON.stringify(outcome.data), ts, ts, task.id);

  db.prepare(`UPDATE Employees SET status = 'Online', taskProgress = 100, tasksCompleted = tasksCompleted + 1 WHERE id = ?`).run(task.assigneeId);

  db.prepare(`
    INSERT INTO TaskHistory (taskId, employeeId, action, detail, progress, createdAt)
    VALUES (?, ?, 'Thực thi hoàn tất', ?, 100, ?)
  `).run(task.id, task.assigneeId, outcome.summary, ts);

  logActivity('Hệ thống AI', 'Thực thi nhiệm vụ', 'Task', task.id, outcome.summary);
  res.json(db.prepare('SELECT * FROM Tasks WHERE id = ?').get(task.id));
});

app.get('/api/tasks/:id/history', (req, res) => {
  const rows = db.prepare(`
    SELECT th.*, e.name AS employeeName
    FROM TaskHistory th
    JOIN Employees e ON th.employeeId = e.id
    WHERE th.taskId = ?
    ORDER BY th.id ASC
  `).all(req.params.id);
  res.json(rows);
});

// Cars & Inventory
app.get('/api/cars', (_req, res) => {
  const cars = db.prepare(`
    SELECT c.*, i.id AS inventoryId, i.vinPrefix, i.warehouseZone, i.quantity, i.reserved, i.status AS stockStatus, i.lastUpdated
    FROM Cars c
    LEFT JOIN CarInventory i ON c.id = i.carId
    ORDER BY c.featured DESC, c.priceVnd DESC
  `).all();
  res.json(cars);
});

app.post('/api/cars', (req, res) => {
  const { brand, model, variant, category, year = 2026, fuelType = 'Xăng', powerHp = 200, seats = 5, transmission = 'Tự động', priceVnd, costVnd, color = 'Đen', hexColor = '#111827', specs = '', quantity = 3, warehouseZone = 'Bãi B – Kho Trung Tâm' } = req.body;
  if (!brand || !model || !priceVnd) return res.status(400).json({ error: 'Thiếu thông tin hãng, dòng xe hoặc giá bán' });

  const id = `car-${Date.now()}`;
  const invId = `inv-${Date.now()}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO Cars (id, brand, model, variant, category, year, fuelType, powerHp, seats, transmission, priceVnd, costVnd, color, hexColor, specs, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `).run(id, brand, model, variant || 'Standard', category || 'SUV', Number(year), fuelType, Number(powerHp), Number(seats), transmission, Number(priceVnd), Number(costVnd || Math.round(priceVnd * 0.88)), color, hexColor, specs);

  db.prepare(`
    INSERT INTO CarInventory (id, carId, vinPrefix, warehouseZone, quantity, reserved, status, lastUpdated)
    VALUES (?, ?, ?, ?, ?, 0, ?, ?)
  `).run(invId, id, `HT-${model.toUpperCase().replace(/\s+/g, '').slice(0, 4)}-2026`, warehouseZone, Number(quantity), Number(quantity) <= 2 ? 'Sắp hết hàng' : 'Sẵn sàng giao', now);

  logActivity('Quản lý ô tô', 'Thêm mẫu xe mới', 'Car', id, `Thêm ${brand} ${model} (${quantity} xe vào kho)`);
  res.status(201).json({ id });
});

app.patch('/api/inventory/:id', (req, res) => {
  const { quantity, reserved, warehouseZone } = req.body;
  const current = db.prepare('SELECT * FROM CarInventory WHERE id = ?').get(req.params.id);
  if (!current) return res.status(404).json({ error: 'Không tìm thấy mục kho xe' });

  const newQty = quantity !== undefined ? Number(quantity) : current.quantity;
  const newRes = reserved !== undefined ? Number(reserved) : current.reserved;
  const newZone = warehouseZone || current.warehouseZone;
  const avail = newQty - newRes;
  const newStatus = avail <= 0 ? 'Hết hàng sẵn sàng' : avail <= 2 ? 'Sắp hết hàng' : 'Sẵn sàng giao';
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE CarInventory SET quantity = ?, reserved = ?, warehouseZone = ?, status = ?, lastUpdated = ? WHERE id = ?
  `).run(newQty, newRes, newZone, newStatus, now, req.params.id);

  logActivity('Ryan – Kho xe', 'Cập nhật tồn kho xe', 'CarInventory', req.params.id, `SL: ${newQty}, Giữ chỗ: ${newRes}, Trạng thái: ${newStatus}`);
  res.json(db.prepare('SELECT * FROM CarInventory WHERE id = ?').get(req.params.id));
});

// Customers & Simulated Orders & Maintenance
app.get('/api/customers', (_req, res) => {
  const rows = db.prepare(`
    SELECT c.*, e.name AS assignedName
    FROM Customers c
    LEFT JOIN Employees e ON c.assignedEmployeeId = e.id
    ORDER BY c.createdAt DESC
  `).all();
  res.json(rows);
});

app.post('/api/customers', (req, res) => {
  const { fullName, phone, email = '', city = 'Hà Nội', interestModel, budgetVnd = 1500000000, stage = 'Tư vấn', assignedEmployeeId = 'emp-david', notes = '' } = req.body;
  if (!fullName || !phone) return res.status(400).json({ error: 'Thiếu họ tên hoặc số điện thoại' });

  const id = `cus-${Date.now()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO Customers (id, fullName, phone, email, city, interestModel, budgetVnd, stage, assignedEmployeeId, satisfaction, notes, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 5, ?, ?)
  `).run(id, fullName, phone, email, city, interestModel || 'VinFast VF 8', Number(budgetVnd), stage, assignedEmployeeId, notes, now);

  logActivity('Phòng Tư Vấn', 'Tiếp nhận khách hàng mới', 'Customer', id, `${fullName} quan tâm ${interestModel || 'ô tô'}`);
  res.status(201).json(db.prepare('SELECT * FROM Customers WHERE id = ?').get(id));
});

app.get('/api/orders', (_req, res) => {
  const rows = db.prepare(`
    SELECT o.*, cu.fullName AS customerName, cu.phone AS customerPhone,
      ca.brand || ' ' || ca.model || ' ' || ca.variant AS carName,
      e.name AS salesName
    FROM Orders o
    JOIN Customers cu ON o.customerId = cu.id
    JOIN Cars ca ON o.carId = ca.id
    JOIN Employees e ON o.salesEmployeeId = e.id
    ORDER BY o.orderDate DESC
  `).all();
  res.json(rows);
});

app.post('/api/orders', (req, res) => {
  const { customerId, carId, salesEmployeeId = 'emp-anna', discountVnd = 0, status = 'Đã báo giá' } = req.body;
  const car = db.prepare('SELECT * FROM Cars WHERE id = ?').get(carId);
  const customer = db.prepare('SELECT * FROM Customers WHERE id = ?').get(customerId);
  if (!car || !customer) return res.status(400).json({ error: 'Khách hàng hoặc mẫu xe không tồn tại' });

  const id = `ord-${Date.now()}`;
  const orderCode = `HTA-2026-${String(Math.floor(100 + Math.random() * 899))}`;
  const totalVnd = Math.max(0, car.priceVnd - Number(discountVnd));
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO Orders (id, orderCode, customerId, carId, salesEmployeeId, quantity, quotedPriceVnd, discountVnd, totalVnd, status, orderDate, deliveryDate)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, NULL)
  `).run(id, orderCode, customerId, carId, salesEmployeeId, car.priceVnd, Number(discountVnd), totalVnd, status, now);

  logActivity('Phòng Kinh Doanh', 'Lập báo giá / đơn hàng mô phỏng', 'Order', id, `${orderCode} – ${customer.fullName} – ${car.brand} ${car.model}`);
  res.status(201).json(db.prepare('SELECT * FROM Orders WHERE id = ?').get(id));
});

app.get('/api/maintenance', (_req, res) => {
  const rows = db.prepare(`
    SELECT m.*, c.fullName AS customerName, e.name AS technicianName
    FROM MaintenanceSchedules m
    JOIN Customers c ON m.customerId = c.id
    JOIN Employees e ON m.technicianId = e.id
    ORDER BY m.scheduledDate ASC
  `).all();
  res.json(rows);
});

app.post('/api/maintenance', (req, res) => {
  const { customerId, carModel, plateNumber, serviceType, scheduledDate, technicianId = 'emp-alex', diagnosticNote = '', estimatedCostVnd = 1500000 } = req.body;
  if (!customerId || !carModel || !serviceType) return res.status(400).json({ error: 'Thiếu thông tin lịch bảo dưỡng' });

  const id = `mnt-${Date.now()}`;
  db.prepare(`
    INSERT INTO MaintenanceSchedules (id, customerId, carModel, plateNumber, serviceType, scheduledDate, technicianId, status, diagnosticNote, estimatedCostVnd)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'Đã đặt lịch', ?, ?)
  `).run(id, customerId, carModel, plateNumber || '30H-000.00', serviceType, scheduledDate || '2026-12-15 09:00', technicianId, diagnosticNote, Number(estimatedCostVnd));

  logActivity('Alex – Kỹ thuật', 'Tạo lịch bảo dưỡng', 'Maintenance', id, `${carModel} (${plateNumber}): ${serviceType}`);
  res.status(201).json(db.prepare('SELECT * FROM MaintenanceSchedules WHERE id = ?').get(id));
});

// Marketing, Reports, Logs, Notifications, Settings
app.get('/api/marketing', (_req, res) => {
  const rows = db.prepare(`
    SELECT m.*, e.name AS ownerName
    FROM MarketingCampaigns m
    JOIN Employees e ON m.ownerId = e.id
    ORDER BY m.startDate DESC
  `).all();
  res.json(rows);
});

app.post('/api/marketing', (req, res) => {
  const { name, channel, targetModel, budgetVnd = 100000000, ownerId = 'emp-emma' } = req.body;
  if (!name || !channel) return res.status(400).json({ error: 'Thiếu tên chiến dịch hoặc kênh triển khai' });

  const id = `cmp-${Date.now()}`;
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO MarketingCampaigns (id, name, channel, targetModel, budgetVnd, spentVnd, leadsGenerated, conversions, status, ownerId, startDate, endDate)
    VALUES (?, ?, ?, ?, ?, 0, 0, 0, 'Đang chạy', ?, ?, '2026-12-31')
  `).run(id, name, channel, targetModel || 'Tất cả dòng xe', Number(budgetVnd), ownerId, today);

  logActivity('Emma – Marketing', 'Khởi tạo chiến dịch mới', 'MarketingCampaign', id, `${name} (${channel})`);
  res.status(201).json(db.prepare('SELECT * FROM MarketingCampaigns WHERE id = ?').get(id));
});

app.get('/api/reports', (_req, res) => {
  const rows = db.prepare(`
    SELECT r.*, e.name AS authorName, e.role AS authorRole, d.name AS departmentName
    FROM Reports r
    JOIN Employees e ON r.authorId = e.id
    JOIN Departments d ON r.departmentId = d.id
    ORDER BY r.createdAt DESC
  `).all();
  res.json(rows);
});

app.get('/api/logs', (_req, res) => {
  const logs = db.prepare('SELECT * FROM ActivityLogs ORDER BY id DESC LIMIT 100').all();
  res.json(logs);
});

app.get('/api/notifications', (_req, res) => {
  const rows = db.prepare('SELECT * FROM Notifications ORDER BY id DESC LIMIT 30').all();
  res.json(rows);
});

app.patch('/api/notifications/read-all', (_req, res) => {
  db.prepare('UPDATE Notifications SET isRead = 1').run();
  res.json({ ok: true });
});

app.get('/api/settings', (_req, res) => {
  res.json(db.prepare('SELECT * FROM CompanySettings WHERE id = 1').get());
});

app.patch('/api/settings', (req, res) => {
  const { slogan, autoExecuteTasks, simulationSpeed } = req.body;
  const cur = db.prepare('SELECT * FROM CompanySettings WHERE id = 1').get();
  db.prepare(`
    UPDATE CompanySettings SET slogan = ?, autoExecuteTasks = ?, simulationSpeed = ?, updatedAt = ? WHERE id = 1
  `).run(
    slogan || cur.slogan,
    autoExecuteTasks !== undefined ? (autoExecuteTasks ? 1 : 0) : cur.autoExecuteTasks,
    simulationSpeed || cur.simulationSpeed,
    new Date().toISOString()
  );
  logActivity('Quản trị viên', 'Cập nhật cài đặt hệ thống', 'CompanySettings', '1', 'Cập nhật cấu hình ANH TUẤN AUTO');
  res.json(db.prepare('SELECT * FROM CompanySettings WHERE id = 1').get());
});

registerEnterpriseRoutes(app);

app.listen(PORT, () => {
  console.log(`[ANH TUẤN AUTO API] Listening on http://localhost:${PORT}`);
});
