import { db } from './db.js';

function fmtVnd(val) {
  return new Intl.NumberFormat('vi-VN').format(Math.round(val || 0)) + ' VNĐ';
}

function normalizeText(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

/**
 * Real database-backed skill execution for AI employees of ANH TUẤN AUTO.
 */
export function executeEmployeeSkill(employeeId, promptText) {
  const emp = db.prepare('SELECT * FROM Employees WHERE id = ?').get(employeeId);
  const skills = db.prepare('SELECT * FROM EmployeeSkills WHERE employeeId = ? ORDER BY skillOrder').all(employeeId);
  const skill1 = skills[0]?.skillName || 'Kỹ năng 1';
  const skill2 = skills[1]?.skillName || 'Kỹ năng 2';

  switch (employeeId) {
    case 'emp-duy': {
      const cars = db.prepare('SELECT COUNT(*) AS models, COALESCE(SUM(quantity),0) AS stock FROM CarInventory').get();
      const orders = db.prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(totalVnd),0) AS rev FROM Orders').get();
      const emps = db.prepare('SELECT COUNT(*) AS cnt FROM Employees').get();
      const targetRevenue = Math.max(orders.rev * 2.5, 35000000000);
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Giám đốc Anh Tuấn đã áp dụng [${skill1}] và [${skill2}]: Đánh giá ${cars.stock} xe tồn kho trên ${cars.models} mẫu, doanh số hiện tại ${fmtVnd(orders.rev)} (${orders.cnt} đơn). Đề xuất mục tiêu tăng trưởng lên ${fmtVnd(targetRevenue)} với trọng tâm SUV Điện (VF 8/VF 9) và Xe Sang (GLC 300/BMW 530i), điều phối đồng bộ ${emps.cnt} nhân sự AI.`,
        data: { stock: cars.stock, currentRevenueVnd: orders.rev, targetRevenueVnd: targetRevenue, activeStaff: emps.cnt }
      };
    }

    case 'emp-chihieu': {
      const depts = db.prepare('SELECT COUNT(*) AS cnt, AVG(performanceScore) AS avgPerf FROM Departments').get();
      const tasks = db.prepare("SELECT COUNT(*) AS cnt, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS done FROM Tasks").get();
      const orders = db.prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(totalVnd),0) AS rev FROM Orders').get();
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Phó giám đốc Chí Hiếu đã áp dụng [${skill1}] & [${skill2}]: Rà soát ${depts.cnt} khối phòng ban (hiệu suất TB ${Number(depts.avgPerf || 0).toFixed(1)}%), ${tasks.done}/${tasks.cnt} nhiệm vụ đã hoàn tất và ${orders.cnt} hợp đồng/báo giá trị giá ${fmtVnd(orders.rev)}. Đề xuất đẩy nhanh tiến độ bàn giao xe VIP và mở rộng đối tác doanh nghiệp.`,
        data: { departments: depts.cnt, avgPerf: Number((depts.avgPerf || 0).toFixed(1)), completedTasks: tasks.done, totalRevenueVnd: orders.rev }
      };
    }

    case 'emp-quang': {
      const taskStats = db.prepare('SELECT status, COUNT(*) AS cnt FROM Tasks GROUP BY status').all();
      const empStatus = db.prepare('SELECT name, role, status, taskProgress, currentTask FROM Employees').all();
      const map = Object.fromEntries(taskStats.map((r) => [r.status, r.cnt]));
      const completed = map.completed || 0;
      const inProg = map.in_progress || 0;
      const pending = map.pending || 0;
      const avgProg = Math.round(empStatus.reduce((s, e) => s + e.taskProgress, 0) / (empStatus.length || 1));
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Quang đã thực thi [${skill1}] & [${skill2}]: Tổng hợp ${empStatus.length} nhân viên AI (tiến độ trung bình ${avgProg}%). Toàn công ty hiện có ${completed} nhiệm vụ hoàn thành, ${inProg} đang xử lý và ${pending} chờ thực hiện.`,
        data: { completed, inProgress: inProg, pending, avgProgress: avgProg, staffCount: empStatus.length }
      };
    }

    case 'emp-anna': {
      const orderRows = db.prepare(`
        SELECT o.orderCode, o.totalVnd, o.status, c.brand || ' ' || c.model AS carName
        FROM Orders o JOIN Cars c ON o.carId = c.id
      `).all();
      const totalRev = orderRows.reduce((s, r) => s + r.totalVnd, 0);
      const closed = orderRows.filter((r) => r.status.includes('Hoàn tất') || r.status.includes('đặt cọc')).length;
      const topOrder = [...orderRows].sort((a, b) => b.totalVnd - a.totalVnd)[0];
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Anna đã thực thi [${skill1}] & [${skill2}]: Tổng doanh số mô phỏng đạt ${fmtVnd(totalRev)} qua ${orderRows.length} đơn hàng (${closed} đơn đã chốt/cọc, tỷ lệ ${Math.round((closed / (orderRows.length || 1)) * 100)}%). Giá trị đơn cao nhất: ${topOrder ? `${topOrder.carName} (${fmtVnd(topOrder.totalVnd)})` : 'Chưa có'}.`,
        data: { totalRevenueVnd: totalRev, orderCount: orderRows.length, closedOrders: closed, topCar: topOrder?.carName }
      };
    }

    case 'emp-david': {
      const q = normalizeText(promptText);
      const cars = db.prepare(`
        SELECT c.*, i.quantity, i.reserved FROM Cars c LEFT JOIN CarInventory i ON c.id = i.carId
      `).all();
      let matched = cars.filter((c) => q.includes(normalizeText(c.brand)) || q.includes(normalizeText(c.model)) || (q.includes('dien') && c.fuelType.includes('Điện')) || (q.includes('7 cho') && c.seats >= 7));
      if (matched.length === 0) matched = cars.slice(0, 3);
      const cusCount = db.prepare('SELECT COUNT(*) AS cnt FROM Customers').get().cnt;
      const recommendations = matched.map((c) => `${c.brand} ${c.model} (${c.powerHp} HP, ${c.seats} chỗ, ${fmtVnd(c.priceVnd)}, còn ${Math.max(0, (c.quantity || 0) - (c.reserved || 0))} xe sẵn sàng)`).join('; ');
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `David đã thực thi [${skill1}] & [${skill2}] cho tệp ${cusCount} khách hàng: Đề xuất tối ưu gồm: ${recommendations}. Sẵn sàng lập báo giá chi tiết và đặt lịch lái thử.`,
        data: { customerCount: cusCount, recommendedModels: matched.map((m) => `${m.brand} ${m.model}`) }
      };
    }

    case 'emp-lisa': {
      const orders = db.prepare('SELECT orderCode, quotedPriceVnd, discountVnd, totalVnd, status FROM Orders').all();
      const gross = orders.reduce((s, o) => s + o.quotedPriceVnd, 0);
      const discount = orders.reduce((s, o) => s + o.discountVnd, 0);
      const net = orders.reduce((s, o) => s + o.totalVnd, 0);
      const vatEst = Math.round(net * 0.1);
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Lisa đã thực thi [${skill1}] & [${skill2}]: Đã kiểm tra ${orders.length} chứng từ hóa đơn. Tổng giá niêm yết ${fmtVnd(gross)}, tổng chiết khấu ${fmtVnd(discount)}, doanh thu ròng ${fmtVnd(net)}, thuế GTGT ước tính (10%) ${fmtVnd(vatEst)}.`,
        data: { invoiceCount: orders.length, grossVnd: gross, discountVnd: discount, netVnd: net, vatEstVnd: vatEst }
      };
    }

    case 'emp-michael': {
      const orders = db.prepare(`
        SELECT o.totalVnd, c.costVnd, o.quantity FROM Orders o JOIN Cars c ON o.carId = c.id
      `).all();
      const rev = orders.reduce((s, r) => s + r.totalVnd, 0);
      const cogs = orders.reduce((s, r) => s + r.costVnd * r.quantity, 0);
      const mkt = db.prepare('SELECT COALESCE(SUM(spentVnd),0) AS spent, COALESCE(SUM(budgetVnd),0) AS budget FROM MarketingCampaigns').get();
      const deptBudget = db.prepare('SELECT COALESCE(SUM(budgetVnd),0) AS total FROM Departments').get().total;
      const grossMargin = rev - cogs;
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Michael đã thực thi [${skill1}] & [${skill2}]: Giá vốn xe xuất bán ${fmtVnd(cogs)}, biên lợi nhuận gộp ước đạt ${fmtVnd(grossMargin)} (${rev ? ((grossMargin / rev) * 100).toFixed(1) : 0}%). Chi phí marketing đã dùng ${fmtVnd(mkt.spent)}/${fmtVnd(mkt.budget)}; tổng ngân sách toàn khối ${fmtVnd(deptBudget)}.`,
        data: { revenueVnd: rev, cogsVnd: cogs, grossMarginVnd: grossMargin, marketingSpentVnd: mkt.spent, totalDepartmentBudgetVnd: deptBudget }
      };
    }

    case 'emp-sophia': {
      const emps = db.prepare('SELECT name, role, status, performanceScore, tasksCompleted FROM Employees').all();
      const avgScore = (emps.reduce((s, e) => s + e.performanceScore, 0) / (emps.length || 1)).toFixed(1);
      const topEmp = [...emps].sort((a, b) => b.performanceScore - a.performanceScore)[0];
      const workingCnt = emps.filter((e) => e.status === 'Working').length;
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Sophia đã thực thi [${skill1}] & [${skill2}]: Đánh giá toàn bộ ${emps.length} nhân viên AI (${workingCnt} đang Working). Điểm hiệu suất KPI trung bình đạt ${avgScore}/100; dẫn đầu là ${topEmp?.name} (${topEmp?.performanceScore} điểm).`,
        data: { totalEmployees: emps.length, workingCount: workingCnt, averageScore: Number(avgScore), topPerformer: topEmp?.name }
      };
    }

    case 'emp-daniel': {
      const byCategory = db.prepare(`
        SELECT c.category, COUNT(o.id) AS orders, COALESCE(SUM(o.totalVnd),0) AS revenue
        FROM Cars c LEFT JOIN Orders o ON c.id = o.carId
        GROUP BY c.category
      `).all();
      const invTotal = db.prepare('SELECT COALESCE(SUM(quantity),0) AS qty, COALESCE(SUM(reserved),0) AS res FROM CarInventory').get();
      const activeCats = byCategory.filter((c) => c.orders > 0).map((c) => `${c.category}: ${c.orders} đơn (${fmtVnd(c.revenue)})`).join(' | ');
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Daniel đã thực thi [${skill1}] & [${skill2}]: Tỷ lệ giữ chỗ kho xe đạt ${invTotal.qty ? Math.round((invTotal.res / invTotal.qty) * 100) : 0}% (${invTotal.res}/${invTotal.qty} xe). Cơ cấu phân khúc phát sinh doanh thu: ${activeCats || 'Đang cập nhật'}.`,
        data: { inventoryTotal: invTotal.qty, reservedTotal: invTotal.res, categoryBreakdown: byCategory }
      };
    }

    case 'emp-emma': {
      const camps = db.prepare('SELECT * FROM MarketingCampaigns').all();
      const leads = camps.reduce((s, c) => s + c.leadsGenerated, 0);
      const conv = camps.reduce((s, c) => s + c.conversions, 0);
      const spent = camps.reduce((s, c) => s + c.spentVnd, 0);
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Emma đã thực thi [${skill1}] & [${skill2}]: Đánh giá ${camps.length} chiến dịch với ${leads} khách hàng tiềm năng (Leads), ${conv} chuyển đổi (${leads ? ((conv / leads) * 100).toFixed(1) : 0}%), ngân sách đã chi ${fmtVnd(spent)}. Thông điệp chiến dịch ANH TUẤN AUTO: "Dẫn đầu hành trình – Kiến tạo tương lai".`,
        data: { campaigns: camps.length, totalLeads: leads, totalConversions: conv, spentVnd: spent }
      };
    }

    case 'emp-ryan':
    case 'emp-trang': {
      const inv = db.prepare(`
        SELECT c.brand || ' ' || c.model AS carName, i.quantity, i.reserved, i.warehouseZone, i.status
        FROM CarInventory i JOIN Cars c ON i.carId = c.id
      `).all();
      const totalQty = inv.reduce((s, i) => s + i.quantity, 0);
      const totalRes = inv.reduce((s, i) => s + i.reserved, 0);
      const lowStock = inv.filter((i) => i.quantity - i.reserved <= 2).map((i) => `${i.carName} (còn ${i.quantity - i.reserved} sẵn sàng)`);
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `${emp?.name} đã thực thi [${skill1}] & [${skill2}]: Tổng tồn kho hiện tại là ${totalQty} xe (${totalRes} xe đã đặt giữ, ${totalQty - totalRes} xe sẵn sàng giao ngay). Cảnh báo sắp hết hàng: ${lowStock.length ? lowStock.join(', ') : 'Không có mẫu nào dưới ngưỡng'}.`,
        data: { totalQty, totalReserved: totalRes, availableQty: totalQty - totalRes, lowStockAlerts: lowStock }
      };
    }

    case 'emp-alex': {
      const mnt = db.prepare('SELECT * FROM MaintenanceSchedules').all();
      const cars = db.prepare('SELECT brand, model, powerHp, fuelType FROM Cars').all();
      const pendingMnt = mnt.filter((m) => m.status !== 'Hoàn thành');
      const totalEst = mnt.reduce((s, m) => s + m.estimatedCostVnd, 0);
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Alex đã thực thi [${skill1}] & [${skill2}]: Giám sát thông số kỹ thuật ${cars.length} dòng xe và ${mnt.length} hồ sơ bảo dưỡng (${pendingMnt.length} xe đang xử lý/đặt lịch: ${pendingMnt.map((m) => `${m.carModel} [${m.plateNumber}]`).join(', ') || 'Không có'}). Dự toán dịch vụ kỹ thuật: ${fmtVnd(totalEst)}.`,
        data: { totalSchedules: mnt.length, activeSchedules: pendingMnt.length, estimatedServiceVnd: totalEst }
      };
    }

    case 'emp-kevin':
    case 'emp-linh': {
      const customers = db.prepare('SELECT fullName, stage, satisfaction, interestModel FROM Customers').all();
      const avgSat = (customers.reduce((s, c) => s + c.satisfaction, 0) / (customers.length || 1)).toFixed(2);
      const followUps = customers.filter((c) => c.stage === 'Tư vấn' || c.stage === 'Báo giá').map((c) => c.fullName);
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `${emp?.name} đã thực thi [${skill1}] & [${skill2}]: Đang phục vụ ${customers.length} khách hàng tại showroom ANH TUẤN AUTO (chỉ số hài lòng ${avgSat}/5.0 sao). Danh sách khách cần ưu tiên đón tiếp & chốt lịch lái thử: ${followUps.join(', ') || 'Đã chăm sóc đủ'}.`,
        data: { totalCustomers: customers.length, avgSatisfaction: Number(avgSat), pendingFollowUps: followUps }
      };
    }

    case 'emp-minh': {
      const rooms = db.prepare('SELECT COUNT(*) AS cnt FROM Rooms').get().cnt;
      const emps = db.prepare('SELECT COUNT(*) AS cnt FROM Employees').get().cnt;
      const logs = db.prepare('SELECT COUNT(*) AS cnt FROM ActivityLogs').get().cnt;
      return {
        skillUsed: `${skills[0]?.skillCode} & ${skills[1]?.skillCode}`,
        summary: `Minh đã thực thi [${skill1}] & [${skill2}]: Hệ thống 3D ANH TUẤN AUTO vận hành ổn định trên ${rooms} khu vực và ${emps} nhân sự AI; đã ghi nhận ${logs} bản ghi nhật ký an toàn trong SQLite.`,
        data: { rooms, employees: emps, auditLogs: logs }
      };
    }

    default: {
      const deptTasks = db.prepare('SELECT COUNT(*) AS cnt FROM Tasks WHERE departmentId = ?').get(emp?.departmentId || 'dept-exec').cnt;
      const carsCount = db.prepare('SELECT COALESCE(SUM(quantity),0) AS qty FROM CarInventory').get().qty;
      return {
        skillUsed: `${skills[0]?.skillCode || emp?.role} & ${skills[1]?.skillCode || 'Nghiệp vụ'}`,
        summary: `${emp?.name || 'Nhân viên'} (${emp?.role || 'Chuyên viên'}) đã thực thi [${skill1}] & [${skill2}] cho yêu cầu "${promptText}" dựa trên dữ liệu phòng ban (${deptTasks} nhiệm vụ liên quan, ${carsCount} xe trong hệ thống ANH TUẤN AUTO).`,
        data: { departmentTasks: deptTasks, totalCarsInStock: carsCount }
      };
    }
  }
}

/**
 * Giám đốc Anh Tuấn analyzes the Vietnamese prompt and routes to 1 or more appropriate employees.
 */
export function analyzeCommandAndSelectAssignees(promptText) {
  const norm = normalizeText(promptText);

  const rules = [
    { id: 'emp-duy', names: ['anh tuan', 'tuan', 'giam doc', 'duy'], keywords: ['chien luoc', 'ke hoach kinh doanh', 'dinh huong', 'toan cong ty', 'tong the', 'muc tieu'] },
    { id: 'emp-chihieu', names: ['chi hieu', 'hieu', 'pho giam doc'], keywords: ['pho giam doc', 'doi tac', 'dieu hanh khoi', 'van hanh lien phong ban'] },
    { id: 'emp-quang', names: ['quang', 'tro ly'], keywords: ['tong hop cong viec', 'dieu phoi', 'tien do chung', 'hop', 'bao cao tong hop'] },
    { id: 'emp-anna', names: ['anna', 'truong phong kinh doanh'], keywords: ['doanh so', 'ban hang', 'chot don', 'don hang', 'doanh thu', 'chi tieu ban'] },
    { id: 'emp-david', names: ['david'], keywords: ['tu van khach', 'tu van mua xe', 'thong so xe', 'de xuat xe', 'chon xe', 'bao gia xe', 'khach hang mua'] },
    { id: 'emp-lisa', names: ['lisa'], keywords: ['ke toan', 'hoa don', 'chung tu', 'thue', 'gtgt', 'cong no'] },
    { id: 'emp-michael', names: ['michael'], keywords: ['tai chinh', 'chi phi', 'ngan sach', 'du toan', 'loi nhuan', 'gia von'] },
    { id: 'emp-sophia', names: ['sophia', 'nhan su'], keywords: ['nhan su', 'hieu suat nhan vien', 'kpi', 'danh gia nhan vien', 'doi ngu'] },
    { id: 'emp-daniel', names: ['daniel', 'du lieu'], keywords: ['phan tich du lieu', 'truc quan', 'bieu do', 'xu huong', 'data', 'thong ke'] },
    { id: 'emp-emma', names: ['emma', 'marketing'], keywords: ['marketing', 'quang cao', 'chien dich', 'noi dung', 'truyen thong', 'lai thu'] },
    { id: 'emp-ryan', names: ['ryan', 'van hanh'], keywords: ['kho xe', 'ton kho', 'giao nhan', 'nhap kho', 'van hanh'] },
    { id: 'emp-alex', names: ['alex', 'ky thuat'], keywords: ['bao duong', 'ky thuat', 'chan doan', 'sua chua', 'pdi', 'dong co', 'pin'] },
    { id: 'emp-kevin', names: ['kevin', 'cham soc'], keywords: ['cham soc khach hang', 'phan hoi', 'khieu nai', 'hau mai', 'hai long'] },
    { id: 'emp-linh', names: ['linh', 'le tan'], keywords: ['le tan', 'don tiep', 'sanh chinh', 'showroom'] },
    { id: 'emp-minh', names: ['minh', 'cong nghe thong tin'], keywords: ['may chu', 'bao mat', 'ha tang', 'cntt'] },
    { id: 'emp-trang', names: ['trang'], keywords: ['ma vin', 'so vin', 'bai xe'] }
  ];

  // Also allow matching any custom user-added employee by name
  const allEmps = db.prepare('SELECT id, name FROM Employees').all();
  const selected = new Set();

  for (const e of allEmps) {
    const nName = normalizeText(e.name);
    if (nName && new RegExp(`\\b${nName}\\b`, 'i').test(norm)) {
      selected.add(e.id);
    }
  }

  for (const r of rules) {
    if (r.names.some((n) => new RegExp(`\\b${n}\\b`, 'i').test(norm))) {
      selected.add(r.id);
    }
  }

  for (const r of rules) {
    if (r.keywords.some((kw) => norm.includes(kw))) {
      selected.add(r.id);
    }
  }

  if (selected.size === 0) {
    selected.add('emp-duy');
    selected.add('emp-chihieu');
  }

  return Array.from(selected);
}

/**
 * Full 9-step orchestration workflow led by Giám đốc Anh Tuấn.
 */
export function orchestrateVietnameseCommand(promptText) {
  const now = new Date().toISOString();
  const assigneeIds = analyzeCommandAndSelectAssignees(promptText);

  const allEmps = db.prepare('SELECT id, name, role, departmentId, roomId FROM Employees').all();
  const empMap = Object.fromEntries(allEmps.map((e) => [e.id, e]));

  const createdTasks = [];
  const parentTaskId = assigneeIds.length > 1 ? `task-grp-${Date.now()}` : null;

  db.prepare(`
    INSERT INTO ChatMessages (channel, employeeId, sender, message, metadataJson, createdAt)
    VALUES ('central', NULL, 'Người điều hành', ?, ?, ?)
  `).run(promptText, JSON.stringify({ role: 'user' }), now);

  const insertTask = db.prepare(`
    INSERT INTO Tasks (id, parentTaskId, title, description, assignedBy, assigneeId, departmentId, skillUsed, priority, status, progress, resultSummary, resultData, createdAt, updatedAt, completedAt)
    VALUES (?, ?, ?, ?, 'Anh Tuấn – Giám đốc điều hành AI', ?, ?, ?, 'high', 'pending', 10, NULL, NULL, ?, ?, NULL)
  `);
  const insertHist = db.prepare(`
    INSERT INTO TaskHistory (taskId, employeeId, action, detail, progress, createdAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const updateEmp = db.prepare(`
    UPDATE Employees SET status = 'Working', animationMode = 'typing', currentTask = ?, taskProgress = 10 WHERE id = ?
  `);

  for (let idx = 0; idx < assigneeIds.length; idx++) {
    const empId = assigneeIds[idx];
    const emp = empMap[empId];
    if (!emp) continue;
    const skills = db.prepare('SELECT skillCode FROM EmployeeSkills WHERE employeeId = ? ORDER BY skillOrder').all(empId);
    const skillLabel = skills.map((s) => s.skillCode).join(' + ') || emp.role;
    const taskId = `task-${Date.now()}-${idx + 1}`;
    const title = assigneeIds.length === 1
      ? promptText.trim()
      : `[Phối hợp] ${emp.name}: ${promptText.trim()}`;

    insertTask.run(taskId, parentTaskId, title, promptText.trim(), empId, emp.departmentId, skillLabel, now, now);
    insertHist.run(taskId, 'emp-duy', 'Anh Tuấn phân tích & giao việc', `Giám đốc Anh Tuấn xác định ${emp.name} (${emp.role}) phụ trách với kỹ năng ${skillLabel}.`, 10, now);
    updateEmp.run(title, empId);
    createdTasks.push({ taskId, empId, empName: emp.name, role: emp.role, departmentId: emp.departmentId, skillLabel, title });
  }

  const assignedNames = createdTasks.map((t) => `${t.empName} (${t.role})`).join(', ');
  const dispatchMsg = `Giám đốc Anh Tuấn đã tiếp nhận yêu cầu: "${promptText}". Sau khi phân tích nghiệp vụ, tôi đã tách thành ${createdTasks.length} nhiệm vụ và giao cho: ${assignedNames}. Các nhân viên đang xử lý dữ liệu trực tiếp.`;

  db.prepare(`
    INSERT INTO ChatMessages (channel, employeeId, sender, message, metadataJson, createdAt)
    VALUES ('central', 'emp-duy', 'Anh Tuấn – Giám đốc điều hành AI', ?, ?, ?)
  `).run(dispatchMsg, JSON.stringify({ role: 'assistant', phase: 'dispatch', taskIds: createdTasks.map((t) => t.taskId) }), now);

  db.prepare(`
    INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
    VALUES ('Anh Tuấn – Giám đốc điều hành AI', 'Phân công nhiệm vụ AI', 'Task', ?, ?, ?)
  `).run(createdTasks[0]?.taskId || null, dispatchMsg, now);

  scheduleTaskExecution(createdTasks, promptText);

  return {
    analysis: dispatchMsg,
    tasks: createdTasks
  };
}

function scheduleTaskExecution(createdTasks, promptText) {
  setTimeout(() => {
    const ts = new Date().toISOString();
    for (const t of createdTasks) {
      db.prepare(`UPDATE Tasks SET status = 'in_progress', progress = 45, updatedAt = ? WHERE id = ?`).run(ts, t.taskId);
      db.prepare(`UPDATE Employees SET status = 'Working', taskProgress = 45, animationMode = 'working' WHERE id = ?`).run(t.empId);
      db.prepare(`INSERT INTO TaskHistory (taskId, employeeId, action, detail, progress, createdAt) VALUES (?, ?, ?, ?, 45, ?)`).run(
        t.taskId, t.empId, 'Đang truy vấn & phân tích dữ liệu', `${t.empName} đang thực thi kỹ năng ${t.skillLabel} trên cơ sở dữ liệu ANH TUẤN AUTO.`, ts
      );
    }
  }, 900);

  setTimeout(() => {
    const ts = new Date().toISOString();
    const summaries = [];

    for (const t of createdTasks) {
      const outcome = executeEmployeeSkill(t.empId, promptText);
      db.prepare(`
        UPDATE Tasks
        SET status = 'completed', progress = 100, resultSummary = ?, resultData = ?, updatedAt = ?, completedAt = ?
        WHERE id = ?
      `).run(outcome.summary, JSON.stringify(outcome.data), ts, ts, t.taskId);

      db.prepare(`
        UPDATE Employees
        SET status = 'Online', taskProgress = 100, animationMode = 'idle', tasksCompleted = tasksCompleted + 1
        WHERE id = ?
      `).run(t.empId);

      db.prepare(`
        INSERT INTO TaskHistory (taskId, employeeId, action, detail, progress, createdAt)
        VALUES (?, ?, 'Hoàn thành nghiệp vụ', ?, 100, ?)
      `).run(t.taskId, t.empId, outcome.summary, ts);

      db.prepare(`
        INSERT INTO Reports (id, title, reportType, departmentId, authorId, summary, metricsJson, createdAt)
        VALUES (?, ?, 'task_output', ?, ?, ?, ?, ?)
      `).run(`rep-${Date.now()}-${t.empId}`, `Báo cáo: ${t.title}`, t.departmentId, t.empId, outcome.summary, JSON.stringify(outcome.data), ts);

      db.prepare(`
        INSERT INTO ChatMessages (channel, employeeId, sender, message, metadataJson, createdAt)
        VALUES ('employee', ?, ?, ?, ?, ?)
      `).run(t.empId, `${t.empName} – ${t.role}`, outcome.summary, JSON.stringify({ role: 'assistant', taskId: t.taskId }), ts);

      summaries.push(`• ${t.empName} (${t.role}): ${outcome.summary}`);
    }

    const finalMsg = `Báo cáo tổng hợp từ Giám đốc Anh Tuấn cho yêu cầu "${promptText}":\n\n${summaries.join('\n\n')}`;
    db.prepare(`
      INSERT INTO ChatMessages (channel, employeeId, sender, message, metadataJson, createdAt)
      VALUES ('central', 'emp-duy', 'Anh Tuấn – Giám đốc điều hành AI', ?, ?, ?)
    `).run(finalMsg, JSON.stringify({ role: 'assistant', phase: 'completed', taskIds: createdTasks.map((t) => t.taskId) }), ts);

    db.prepare(`
      INSERT INTO Notifications (level, title, message, source, isRead, createdAt)
      VALUES ('success', 'Hoàn thành nhiệm vụ AI', ?, 'Trung tâm Điều hành (Anh Tuấn)', 0, ?)
    `).run(`Đã hoàn tất ${createdTasks.length} nhiệm vụ cho yêu cầu: "${promptText}"`, ts);

    db.prepare(`
      INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
      VALUES ('Hệ thống AI AT AUTO', 'Hoàn thành nhiệm vụ', 'Task', ?, ?, ?)
    `).run(createdTasks[0]?.taskId || null, `Hoàn tất ${createdTasks.length} nhiệm vụ từ dữ liệu thực tế.`, ts);
  }, 2300);
}
