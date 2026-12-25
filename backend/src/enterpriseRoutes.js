import { db } from './db.js';
import { orchestrateVietnameseCommand } from './aiEngine.js';

function logActivity(actor, action, targetType, targetId, detail) {
  db.prepare(`
    INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(actor, action, targetType, targetId || null, detail, new Date().toISOString());
}

function addNotification(level, title, message, source) {
  db.prepare(`
    INSERT INTO Notifications (level, title, message, source, isRead, createdAt)
    VALUES (?, ?, ?, ?, 0, ?)
  `).run(level, title, message, source, new Date().toISOString());
}

const formatVnd = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + ' ₫';

function getEnrichedMeetings() {
  const meetings = db.prepare(`
    SELECT m.*, d.name AS departmentName, e.name AS organizerName
    FROM Meetings m
    LEFT JOIN Departments d ON m.departmentId = d.id
    LEFT JOIN Employees e ON m.organizerId = e.id
    ORDER BY m.createdAt DESC
  `).all();

  const participants = db.prepare(`
    SELECT mp.*, e.name AS employeeName, e.role AS employeeRole, e.code AS employeeCode, d.name AS departmentName
    FROM MeetingParticipants mp
    JOIN Employees e ON mp.employeeId = e.id
    LEFT JOIN Departments d ON e.departmentId = d.id
    ORDER BY e.code ASC
  `).all();

  const actionItems = db.prepare(`
    SELECT ai.*, e.name AS assigneeName, t.status AS taskStatus, t.progress AS taskProgress
    FROM MeetingActionItems ai
    JOIN Employees e ON ai.assigneeId = e.id
    LEFT JOIN Tasks t ON ai.taskId = t.id
    ORDER BY ai.createdAt DESC
  `).all();

  const partMap = {};
  for (const p of participants) {
    (partMap[p.meetingId] ||= []).push(p);
  }
  const actMap = {};
  for (const a of actionItems) {
    (actMap[a.meetingId] ||= []).push(a);
  }

  return meetings.map((m) => ({
    ...m,
    participants: partMap[m.id] || [],
    actionItems: actMap[m.id] || []
  }));
}

export function registerEnterpriseRoutes(app) {
  // === 1. SMART ROOM / DEPARTMENT WORKSPACE ===
  app.get('/api/rooms/:id/workspace', (req, res) => {
    const room = db.prepare(`
      SELECT r.*, d.name AS departmentName, d.code AS departmentCode,
        d.description AS departmentDescription, d.performanceScore AS deptPerformance, d.budgetVnd AS deptBudget
      FROM Rooms r
      LEFT JOIN Departments d ON r.departmentId = d.id
      WHERE r.id = ?
    `).get(req.params.id);

    if (!room) return res.status(404).json({ error: 'Không tìm thấy phòng ban' });

    const deptId = room.departmentId;
    const employees = db.prepare(`
      SELECT e.*, r.name AS roomName, r.floor
      FROM Employees e
      JOIN Rooms r ON e.roomId = r.id
      WHERE e.roomId = ? OR e.departmentId = ?
      ORDER BY CASE WHEN e.roomId = ? THEN 0 ELSE 1 END, e.code ASC
    `).all(room.id, deptId, room.id);

    const tasks = db.prepare(`
      SELECT t.*, e.name AS assigneeName, e.role AS assigneeRole
      FROM Tasks t
      JOIN Employees e ON t.assigneeId = e.id
      WHERE t.departmentId = ?
      ORDER BY t.createdAt DESC LIMIT 30
    `).all(deptId);

    const notes = db.prepare(`
      SELECT * FROM DepartmentNotes
      WHERE roomId = ? OR departmentId = ?
      ORDER BY createdAt DESC LIMIT 40
    `).all(room.id, deptId);

    const logs = db.prepare(`
      SELECT * FROM ActivityLogs
      ORDER BY id DESC LIMIT 20
    `).all();

    const finance = db.prepare(`
      SELECT * FROM FinanceTransactions
      ORDER BY createdAt DESC LIMIT 25
    `).all();

    const bookings = db.prepare(`
      SELECT b.*, e.name AS assignedName
      FROM TestDriveBookings b
      LEFT JOIN Employees e ON b.assignedEmployeeId = e.id
      ORDER BY b.createdAt DESC LIMIT 20
    `).all();

    res.json({
      room,
      employees,
      tasks,
      notes,
      logs,
      finance,
      bookings,
      meetingsCount: db.prepare('SELECT COUNT(*) AS cnt FROM Meetings').get().cnt,
      garageCount: db.prepare('SELECT COUNT(*) AS cnt FROM GarageServiceOrders').get().cnt
    });
  });

  // === 2. DEPARTMENT NOTES / SCHEDULES / APPROVALS / TICKETS / SOCIAL POSTS ===
  app.get('/api/department-notes', (req, res) => {
    const { roomId, departmentId, noteType } = req.query;
    let sql = 'SELECT * FROM DepartmentNotes WHERE 1=1';
    const params = [];
    if (roomId) { sql += ' AND roomId = ?'; params.push(roomId); }
    if (departmentId) { sql += ' AND departmentId = ?'; params.push(departmentId); }
    if (noteType) { sql += ' AND noteType = ?'; params.push(noteType); }
    sql += ' ORDER BY createdAt DESC LIMIT 60';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/department-notes', (req, res) => {
    const { roomId = null, departmentId = null, authorName = 'Quản trị viên', noteType = 'note', title, content = '', status = 'active', metadataJson = '{}' } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: 'Vui lòng nhập tiêu đề' });
    const id = `dn-${Date.now()}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO DepartmentNotes (id, roomId, departmentId, authorName, noteType, title, content, status, metadataJson, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, roomId, departmentId, authorName, noteType, title.trim(), content, status, typeof metadataJson === 'string' ? metadataJson : JSON.stringify(metadataJson), now);

    logActivity(authorName, `Thêm mục (${noteType})`, 'DepartmentNote', id, title.trim());
    res.status(201).json(db.prepare('SELECT * FROM DepartmentNotes WHERE id = ?').get(id));
  });

  app.patch('/api/department-notes/:id', (req, res) => {
    const existing = db.prepare('SELECT * FROM DepartmentNotes WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy mục' });
    const { status, title, content } = req.body;
    db.prepare(`
      UPDATE DepartmentNotes SET status = ?, title = ?, content = ? WHERE id = ?
    `).run(status ?? existing.status, title ?? existing.title, content ?? existing.content, req.params.id);
    logActivity('Quản trị viên', 'Cập nhật mục phòng ban', 'DepartmentNote', req.params.id, `${existing.title} -> ${status ?? existing.status}`);
    res.json(db.prepare('SELECT * FROM DepartmentNotes WHERE id = ?').get(req.params.id));
  });

  app.delete('/api/department-notes/:id', (req, res) => {
    db.prepare('DELETE FROM DepartmentNotes WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // === 3. SMART MEETING ROOM ===
  app.get('/api/meetings', (_req, res) => {
    res.json(getEnrichedMeetings());
  });

  app.post('/api/meetings', (req, res) => {
    const { title, meetingType = 'company', departmentId = 'dept-exec', organizerId = 'emp-duy', scheduledAt, agenda = '', participantIds = [] } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: 'Vui lòng nhập tiêu đề cuộc họp' });

    const id = `mtg-${Date.now()}`;
    const now = new Date().toISOString();
    const when = scheduledAt || new Date(Date.now() + 3600_000).toISOString().slice(0, 16).replace('T', ' ');

    db.prepare(`
      INSERT INTO Meetings (id, title, meetingType, departmentId, organizerId, scheduledAt, status, agenda, notes, minutes, aiSummary, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, 'scheduled', ?, '', '', '', ?)
    `).run(id, title.trim(), meetingType, departmentId, organizerId, when, agenda, now);

    // Determine invited participants
    let invitees = Array.isArray(participantIds) ? participantIds.filter(Boolean) : [];
    if (invitees.length === 0) {
      if (meetingType === 'company') {
        invitees = db.prepare('SELECT id FROM Employees').all().map((e) => e.id);
      } else {
        invitees = db.prepare('SELECT id FROM Employees WHERE departmentId = ?').all(departmentId).map((e) => e.id);
      }
    }
    const insPart = db.prepare(`INSERT INTO MeetingParticipants (meetingId, employeeId, attendance, note) VALUES (?, ?, 'invited', '')`);
    for (const empId of invitees) insPart.run(id, empId);

    addNotification('info', 'Lịch họp mới', `Cuộc họp "${title.trim()}" (${when}) đã được lên lịch với ${invitees.length} thành viên.`, 'Phòng họp HĐQT');
    logActivity('Ban Giám Đốc', 'Tạo cuộc họp mới', 'Meeting', id, `${title.trim()} (${meetingType})`);

    const all = getEnrichedMeetings();
    res.status(201).json(all.find((m) => m.id === id));
  });

  app.patch('/api/meetings/:id', (req, res) => {
    const existing = db.prepare('SELECT * FROM Meetings WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy cuộc họp' });
    const { status, agenda, notes, minutes, aiSummary, scheduledAt } = req.body;
    db.prepare(`
      UPDATE Meetings SET status = ?, agenda = ?, notes = ?, minutes = ?, aiSummary = ?, scheduledAt = ? WHERE id = ?
    `).run(
      status ?? existing.status,
      agenda ?? existing.agenda,
      notes ?? existing.notes,
      minutes ?? existing.minutes,
      aiSummary ?? existing.aiSummary,
      scheduledAt ?? existing.scheduledAt,
      req.params.id
    );
    logActivity('Phòng họp', 'Cập nhật nội dung / biên bản họp', 'Meeting', req.params.id, existing.title);
    res.json(getEnrichedMeetings().find((m) => m.id === req.params.id));
  });

  app.patch('/api/meetings/:id/attendance', (req, res) => {
    const { employeeId, attendance } = req.body;
    if (!employeeId || !['invited', 'present', 'absent'].includes(attendance)) {
      return res.status(400).json({ error: 'Thông tin điểm danh không hợp lệ' });
    }
    db.prepare(`
      UPDATE MeetingParticipants SET attendance = ? WHERE meetingId = ? AND employeeId = ?
    `).run(attendance, req.params.id, employeeId);
    res.json(getEnrichedMeetings().find((m) => m.id === req.params.id));
  });

  app.post('/api/meetings/:id/action-items', (req, res) => {
    const meeting = db.prepare('SELECT * FROM Meetings WHERE id = ?').get(req.params.id);
    if (!meeting) return res.status(404).json({ error: 'Không tìm thấy cuộc họp' });
    const { title, assigneeId } = req.body;
    if (!title?.trim() || !assigneeId) return res.status(400).json({ error: 'Thiếu nội dung hoặc người phụ trách' });

    const emp = db.prepare('SELECT * FROM Employees WHERE id = ?').get(assigneeId);
    if (!emp) return res.status(404).json({ error: 'Không tìm thấy nhân viên' });

    const now = new Date().toISOString();
    const taskId = `task-mtg-${Date.now()}`;
    const actId = `act-${Date.now()}`;
    const skills = db.prepare('SELECT skillCode FROM EmployeeSkills WHERE employeeId = ? ORDER BY skillOrder').all(assigneeId);
    const skillLabel = skills.map((s) => s.skillCode).join(' + ') || 'Execution';

    db.prepare(`
      INSERT INTO Tasks (id, parentTaskId, title, description, assignedBy, assigneeId, departmentId, skillUsed, priority, status, progress, resultSummary, resultData, createdAt, updatedAt, completedAt)
      VALUES (?, NULL, ?, ?, ?, ?, ?, ?, 'high', 'pending', 0, NULL, NULL, ?, ?, NULL)
    `).run(taskId, title.trim(), `Nhiệm vụ giao từ cuộc họp: ${meeting.title}`, 'Ban Giám Đốc (Phòng họp)', assigneeId, emp.departmentId, skillLabel, now, now);

    db.prepare(`
      INSERT INTO MeetingActionItems (id, meetingId, title, assigneeId, taskId, status, createdAt)
      VALUES (?, ?, ?, ?, ?, 'pending', ?)
    `).run(actId, meeting.id, title.trim(), assigneeId, taskId, now);

    db.prepare(`
      INSERT INTO TaskHistory (taskId, employeeId, action, detail, progress, createdAt)
      VALUES (?, ?, 'Giao từ phòng họp', ?, 0, ?)
    `).run(taskId, assigneeId, `Từ cuộc họp "${meeting.title}"`, now);

    logActivity('Phòng họp thông minh', 'Chuyển biên bản thành nhiệm vụ', 'Task', taskId, `${emp.name}: ${title.trim()}`);
    res.status(201).json(getEnrichedMeetings().find((m) => m.id === req.params.id));
  });

  app.post('/api/meetings/:id/ai-summarize', (req, res) => {
    const meeting = getEnrichedMeetings().find((m) => m.id === req.params.id);
    if (!meeting) return res.status(404).json({ error: 'Không tìm thấy cuộc họp' });
    const presentCount = meeting.participants.filter((p) => p.attendance === 'present').length;
    const totalCount = meeting.participants.length;
    const notePreview = (meeting.notes || meeting.agenda || '').replace(/\n+/g, ' · ').slice(0, 220);
    const summary = `[Tóm tắt nội bộ AT AUTO — kết nối LLM mở rộng khi có API key]\n• Cuộc họp: ${meeting.title}\n• Chuyên cần: ${presentCount}/${totalCount} nhân sự có mặt\n• Trọng tâm: ${notePreview || 'Chưa có ghi chú chi tiết'}\n• Đầu việc phát sinh: ${meeting.actionItems.length} nhiệm vụ đã đồng bộ vào hệ thống Tasks.`;

    db.prepare('UPDATE Meetings SET aiSummary = ? WHERE id = ?').run(summary, meeting.id);
    res.json({ aiSummary: summary, meeting: getEnrichedMeetings().find((m) => m.id === req.params.id) });
  });

  // === 3B. ALL-HANDS COMPANY MEETING LIVE ORCHESTRATION ===
  app.post('/api/meetings/company/start', (_req, res) => {
    const id = `mtg-all-${Date.now()}`;
    const now = new Date().toISOString();
    const when = now.slice(0, 16).replace('T', ' ');
    const emps = db.prepare('SELECT id, name FROM Employees ORDER BY code ASC').all();

    db.prepare(`
      INSERT INTO Meetings (id, title, meetingType, departmentId, organizerId, scheduledAt, status, agenda, notes, minutes, aiSummary, createdAt)
      VALUES (?, 'Họp toàn thể nhân viên ANH TUẤN AUTO', 'company', 'dept-exec', 'emp-duy', ?, 'ongoing', 'Họp toàn công ty do Chủ tịch trực tiếp triệu tập và điều hành bằng giọng nói tiếng Việt.', '', '', '', ?)
    `).run(id, when, now);

    const insP = db.prepare(`INSERT INTO MeetingParticipants (meetingId, employeeId, attendance, note) VALUES (?, ?, 'present', '')`);
    const setStatus = db.prepare(`UPDATE Employees SET status = 'Meeting', animationMode = 'walking' WHERE id = ?`);
    for (const e of emps) {
      insP.run(id, e.id);
      setStatus.run(e.id);
    }

    addNotification(
      'info',
      'Triệu tập họp toàn công ty',
      `Chủ tịch đã triệu tập ${emps.length} nhân viên về Phòng họp HĐQT (Tầng 4).`,
      'Ban Lãnh Đạo'
    );
    logActivity('Chủ tịch', 'Triệu tập họp toàn công ty', 'Meeting', id, `Triệu tập ${emps.length} nhân viên`);

    res.status(201).json({
      meeting: getEnrichedMeetings().find((m) => m.id === id),
      summonedCount: emps.length
    });
  });

  app.post('/api/meetings/:id/end', (req, res) => {
    const meeting = db.prepare('SELECT * FROM Meetings WHERE id = ?').get(req.params.id);
    if (!meeting) return res.status(404).json({ error: 'Không tìm thấy cuộc họp' });
    const { notes, minutes } = req.body || {};
    const endTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const finalMinutes = `${minutes ?? meeting.minutes ?? ''}${minutes || meeting.minutes ? '\n' : ''}[Kết thúc cuộc họp lúc ${endTime}]`;

    db.prepare(`UPDATE Meetings SET status = 'completed', notes = ?, minutes = ? WHERE id = ?`)
      .run(notes ?? meeting.notes ?? '', finalMinutes, meeting.id);
    db.prepare(`UPDATE Employees SET status = 'Online', animationMode = 'typing' WHERE status = 'Meeting'`).run();

    addNotification('success', 'Kết thúc cuộc họp toàn công ty', `"${meeting.title}" đã kết thúc. Nhân viên đang quay lại vị trí làm việc.`, 'Phòng họp HĐQT');
    logActivity('Chủ tịch', 'Kết thúc cuộc họp', 'Meeting', meeting.id, `Lưu biên bản và hoàn trả trạng thái nhân viên`);

    res.json({ ok: true, meeting: getEnrichedMeetings().find((m) => m.id === meeting.id) });
  });

  app.post('/api/meetings/:id/department-report', (req, res) => {
    const { employeeId, deptKey } = req.body || {};
    const emp = employeeId
      ? db.prepare('SELECT e.*, d.name AS deptName, d.code AS deptCode FROM Employees e JOIN Departments d ON e.departmentId = d.id WHERE e.id = ?').get(employeeId)
      : null;

    const code = (emp?.deptCode || deptKey || 'EXEC').toUpperCase();
    let reportText = '';

    if (code === 'EXEC') {
      const ord = db.prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(totalVnd),0) AS rev FROM Orders').get();
      const inv = db.prepare('SELECT COALESCE(SUM(quantity),0) AS qty FROM CarInventory').get();
      reportText = `Báo cáo Chủ tịch! Tôi là ${emp?.name || 'Anh Tuấn'}. Hiện toàn công ty có ${ord.cnt} đơn hàng tổng giá trị ${formatVnd(ord.rev)}, và ${inv.qty} xe đang nằm trong kho sẵn sàng phân phối.`;
    } else if (code === 'SALES') {
      const ord = db.prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(totalVnd),0) AS rev FROM Orders').get();
      const bk = db.prepare('SELECT COUNT(*) AS cnt FROM TestDriveBookings').get().cnt;
      reportText = `Thưa Chủ tịch, khối Kinh doanh báo cáo: hiện có ${ord.cnt} đơn hàng đạt ${formatVnd(ord.rev)}, cùng ${bk} lịch hẹn lái thử và tư vấn từ Showroom.`;
    } else if (code === 'MKT') {
      const mkt = db.prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(leadsGenerated),0) AS leads, COALESCE(SUM(conversions),0) AS conv FROM MarketingCampaigns').get();
      reportText = `Báo cáo phòng Marketing: đang triển khai ${mkt.cnt} chiến dịch, thu về ${mkt.leads} khách hàng tiềm năng và ${mkt.conv} lượt chuyển đổi.`;
    } else if (code === 'FIN') {
      const rows = db.prepare('SELECT txType, COALESCE(SUM(amountVnd),0) AS total FROM FinanceTransactions GROUP BY txType').all();
      const m = { income: 0, deposit: 0, expense: 0, payroll: 0 };
      for (const r of rows) m[r.txType] = r.total;
      reportText = `Báo cáo phòng Tài chính kế toán: tổng thu bán hàng và đặt cọc là ${formatVnd(m.income + m.deposit)}, tổng chi phí và lương ${formatVnd(m.expense + m.payroll)}, lợi nhuận ròng đạt ${formatVnd(m.income + m.deposit - m.expense - m.payroll)}.`;
    } else if (code === 'HR') {
      const emps = db.prepare('SELECT COUNT(*) AS cnt FROM Employees').get().cnt;
      const tasks = db.prepare("SELECT COUNT(*) AS cnt FROM Tasks WHERE status = 'completed'").get().cnt;
      reportText = `Báo cáo phòng Nhân sự: toàn công ty hiện có ${emps} nhân viên AI đang trực tuyến, đã hoàn thành tổng cộng ${tasks} nhiệm vụ trên hệ thống.`;
    } else if (code === 'TECH') {
      const gr = db.prepare('SELECT COUNT(*) AS cnt FROM GarageServiceOrders').get().cnt;
      const low = db.prepare('SELECT COUNT(*) AS cnt FROM GarageParts WHERE quantity <= minStock').get().cnt;
      reportText = `Báo cáo phòng Kỹ thuật và Gara: trung tâm Service Center đang xử lý ${gr} xe, và có ${low} mã phụ tùng cần bổ sung tồn kho.`;
    } else if (code === 'CS') {
      const cus = db.prepare('SELECT COUNT(*) AS cnt FROM Customers').get().cnt;
      const tk = db.prepare("SELECT COUNT(*) AS cnt FROM DepartmentNotes WHERE noteType = 'ticket'").get().cnt;
      reportText = `Báo cáo phòng Chăm sóc khách hàng: đang quản lý hồ sơ của ${cus} khách hàng và ${tk} yêu cầu hỗ trợ bảo dưỡng định kỳ.`;
    } else {
      reportText = `Báo cáo Chủ tịch, ${emp?.name || 'đại diện phòng ban'} đã sẵn sàng tiếp nhận chỉ đạo mới cho ${emp?.deptName || 'phòng ban'}.`;
    }

    if (req.params.id && req.params.id !== 'live') {
      const cur = db.prepare('SELECT notes FROM Meetings WHERE id = ?').get(req.params.id);
      if (cur) {
        const updatedNotes = `${cur.notes ? cur.notes + '\n' : ''}[${emp?.name || code} báo cáo]: ${reportText}`;
        db.prepare('UPDATE Meetings SET notes = ? WHERE id = ?').run(updatedNotes, req.params.id);
      }
    }

    res.json({ employee: emp, code, report: reportText });
  });

  // === 4. SEPARATE GARAGE / SERVICE CENTER ===
  app.get('/api/garage/orders', (_req, res) => {
    const rows = db.prepare(`
      SELECT g.*, c.fullName AS customerName, c.phone AS customerPhone, e.name AS technicianName
      FROM GarageServiceOrders g
      LEFT JOIN Customers c ON g.customerId = c.id
      LEFT JOIN Employees e ON g.technicianId = e.id
      ORDER BY g.updatedAt DESC
    `).all();
    res.json(rows);
  });

  app.post('/api/garage/orders', (req, res) => {
    const {
      customerId = 'cus-01',
      carModel,
      plateNumber,
      vin = '',
      bayName = 'Khoang tiếp nhận 1',
      zoneType = 'reception',
      initialCondition = '',
      workItems = [],
      technicianId = 'emp-alex',
      estimatedCostVnd = 2500000,
      scheduledDate
    } = req.body;
    if (!carModel?.trim()) return res.status(400).json({ error: 'Vui lòng nhập dòng xe' });

    const id = `srv-${Date.now()}`;
    const orderCode = `GR-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    const now = new Date().toISOString();
    const sched = scheduledDate || now.slice(0, 16).replace('T', ' ');
    const items = Array.isArray(workItems) ? workItems : String(workItems).split('\n').map((s) => s.trim()).filter(Boolean);

    db.prepare(`
      INSERT INTO GarageServiceOrders (id, orderCode, customerId, carModel, plateNumber, vin, bayName, zoneType, initialCondition, workItemsJson, technicianId, status, progress, estimatedCostVnd, finalCostVnd, invoiceCreated, scheduledDate, updatedAt, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Chờ tiếp nhận', 10, ?, 0, 0, ?, ?, ?)
    `).run(id, orderCode, customerId, carModel.trim(), plateNumber || '30K-000.00', vin, bayName, zoneType, initialCondition, JSON.stringify(items), technicianId, Number(estimatedCostVnd), sched, now, now);

    // Sync into legacy MaintenanceSchedules for backwards compatibility
    db.prepare(`
      INSERT INTO MaintenanceSchedules (id, customerId, carModel, plateNumber, serviceType, scheduledDate, technicianId, status, diagnosticNote, estimatedCostVnd)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Đã đặt lịch', ?, ?)
    `).run(`mnt-${Date.now()}`, customerId, carModel.trim(), plateNumber || '30K-000.00', items[0] || 'Kiểm tra tổng quát', sched, technicianId, initialCondition || 'Tiếp nhận tại Gara riêng biệt', Number(estimatedCostVnd));

    addNotification('info', 'Phiếu tiếp nhận Gara mới', `${orderCode}: ${carModel.trim()} (${plateNumber || 'N/A'}) tại ${bayName}`, 'Service Center');
    logActivity('Gara Service Center', 'Tạo phiếu tiếp nhận xe', 'GarageServiceOrder', id, `${orderCode} – ${carModel.trim()}`);
    res.status(201).json(db.prepare(`
      SELECT g.*, c.fullName AS customerName, e.name AS technicianName
      FROM GarageServiceOrders g
      LEFT JOIN Customers c ON g.customerId = c.id
      LEFT JOIN Employees e ON g.technicianId = e.id
      WHERE g.id = ?
    `).get(id));
  });

  app.patch('/api/garage/orders/:id', (req, res) => {
    const existing = db.prepare('SELECT * FROM GarageServiceOrders WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy phiếu dịch vụ' });

    const statusProgressMap = {
      'Chờ tiếp nhận': 10,
      'Đang kiểm tra': 25,
      'Chờ duyệt báo giá': 35,
      'Đang sửa chữa': 55,
      'Đang bảo dưỡng': 70,
      'Đang chăm sóc xe': 80,
      'Chờ kiểm tra cuối': 90,
      'Hoàn thành': 100,
      'Đã bàn giao': 100
    };

    const nextStatus = req.body.status ?? existing.status;
    const nextProgress = req.body.progress ?? statusProgressMap[nextStatus] ?? existing.progress;
    const nextZone = req.body.zoneType ?? existing.zoneType;
    const nextBay = req.body.bayName ?? existing.bayName;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE GarageServiceOrders
      SET status = ?, progress = ?, zoneType = ?, bayName = ?, technicianId = ?, finalCostVnd = ?, updatedAt = ?
      WHERE id = ?
    `).run(
      nextStatus,
      Number(nextProgress),
      nextZone,
      nextBay,
      req.body.technicianId ?? existing.technicianId,
      req.body.finalCostVnd !== undefined ? Number(req.body.finalCostVnd) : existing.finalCostVnd,
      now,
      existing.id
    );

    if (nextStatus === 'Hoàn thành') {
      addNotification('success', 'Xe đã hoàn thành dịch vụ', `${existing.carModel} (${existing.plateNumber}) đã sẵn sàng bàn giao cho khách.`, 'Service Center');
    }
    logActivity('Gara Service Center', 'Cập nhật trạng thái xe', 'GarageServiceOrder', existing.id, `${existing.orderCode} -> ${nextStatus} (${nextProgress}%)`);

    res.json(db.prepare(`
      SELECT g.*, c.fullName AS customerName, e.name AS technicianName
      FROM GarageServiceOrders g
      LEFT JOIN Customers c ON g.customerId = c.id
      LEFT JOIN Employees e ON g.technicianId = e.id
      WHERE g.id = ?
    `).get(existing.id));
  });

  app.post('/api/garage/orders/:id/invoice', (req, res) => {
    const order = db.prepare('SELECT * FROM GarageServiceOrders WHERE id = ?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Không tìm thấy phiếu dịch vụ' });
    if (order.invoiceCreated) return res.status(400).json({ error: 'Phiếu này đã xuất hóa đơn dịch vụ' });

    const amount = Number(req.body.finalCostVnd || order.finalCostVnd || order.estimatedCostVnd || 0);
    const txId = `tx-gr-${Date.now()}`;
    const txCode = `DV-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    const now = new Date().toISOString();

    db.prepare(`UPDATE GarageServiceOrders SET invoiceCreated = 1, finalCostVnd = ?, status = 'Đã bàn giao', progress = 100, updatedAt = ? WHERE id = ?`)
      .run(amount, now, order.id);

    db.prepare(`
      INSERT INTO FinanceTransactions (id, txCode, txType, category, departmentId, amountVnd, referenceType, referenceId, description, createdAt)
      VALUES (?, ?, 'income', 'Doanh thu dịch vụ Gara', 'dept-tech', ?, 'GarageOrder', ?, ?, ?)
    `).run(txId, txCode, amount, order.id, `Hóa đơn dịch vụ ${order.orderCode} – ${order.carModel} (${order.plateNumber})`, now);

    addNotification('success', 'Đã xuất hóa đơn Gara', `${txCode}: Thu ${formatVnd(amount)} từ ${order.carModel}.`, 'Kế toán & Gara');
    logActivity('Gara & Kế toán', 'Xuất hóa đơn dịch vụ', 'FinanceTransaction', txId, `${order.orderCode} – ${formatVnd(amount)}`);
    res.status(201).json({ ok: true, txCode, amount });
  });

  app.get('/api/garage/parts', (_req, res) => {
    res.json(db.prepare('SELECT * FROM GarageParts ORDER BY category ASC, name ASC').all());
  });

  app.post('/api/garage/parts', (req, res) => {
    const { partCode, name, category = 'Phụ tùng', quantity = 10, minStock = 5, unitPriceVnd = 500000, supplier = 'Chính hãng' } = req.body;
    if (!partCode?.trim() || !name?.trim()) return res.status(400).json({ error: 'Thiếu mã hoặc tên phụ tùng' });
    const id = `pt-${Date.now()}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO GarageParts (id, partCode, name, category, quantity, minStock, unitPriceVnd, supplier, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, partCode.trim().toUpperCase(), name.trim(), category, Number(quantity), Number(minStock), Number(unitPriceVnd), supplier, now);
    logActivity('Kho phụ tùng', 'Thêm phụ tùng mới', 'GaragePart', id, `${partCode} – ${name}`);
    res.status(201).json(db.prepare('SELECT * FROM GarageParts WHERE id = ?').get(id));
  });

  app.patch('/api/garage/parts/:id', (req, res) => {
    const cur = db.prepare('SELECT * FROM GarageParts WHERE id = ?').get(req.params.id);
    if (!cur) return res.status(404).json({ error: 'Không tìm thấy phụ tùng' });
    const qty = req.body.quantity !== undefined ? Math.max(0, Number(req.body.quantity)) : cur.quantity;
    db.prepare('UPDATE GarageParts SET quantity = ?, updatedAt = ? WHERE id = ?').run(qty, new Date().toISOString(), cur.id);
    res.json(db.prepare('SELECT * FROM GarageParts WHERE id = ?').get(cur.id));
  });

  // === 5. FINANCE & ACCOUNTING ===
  app.get('/api/finance/transactions', (_req, res) => {
    const rows = db.prepare(`
      SELECT f.*, d.name AS departmentName
      FROM FinanceTransactions f
      LEFT JOIN Departments d ON f.departmentId = d.id
      ORDER BY f.createdAt DESC LIMIT 100
    `).all();
    res.json(rows);
  });

  app.get('/api/finance/summary', (_req, res) => {
    const rows = db.prepare(`
      SELECT txType, COALESCE(SUM(amountVnd), 0) AS total
      FROM FinanceTransactions
      GROUP BY txType
    `).all();
    const map = { income: 0, deposit: 0, expense: 0, payroll: 0 };
    for (const r of rows) map[r.txType] = r.total;
    res.json({
      ...map,
      netProfit: map.income + map.deposit - map.expense - map.payroll
    });
  });

  app.post('/api/finance/transactions', (req, res) => {
    const { txType = 'income', category, departmentId = 'dept-fin', amountVnd, description } = req.body;
    if (!category?.trim() || !amountVnd) return res.status(400).json({ error: 'Thiếu danh mục hoặc số tiền' });
    const id = `tx-${Date.now()}`;
    const txCode = `TC-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO FinanceTransactions (id, txCode, txType, category, departmentId, amountVnd, referenceType, referenceId, description, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, 'Manual', NULL, ?, ?)
    `).run(id, txCode, txType, category.trim(), departmentId, Number(amountVnd), description || category.trim(), now);
    logActivity('Kế toán & Tài chính', 'Ghi nhận giao dịch tài chính', 'FinanceTransaction', id, `${txCode}: ${formatVnd(amountVnd)}`);
    res.status(201).json(db.prepare('SELECT * FROM FinanceTransactions WHERE id = ?').get(id));
  });

  // === 6. ENHANCED ORDER STATUS (linked to Inventory & Finance) ===
  app.patch('/api/orders/:id', (req, res) => {
    const order = db.prepare('SELECT * FROM Orders WHERE id = ?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
    const nextStatus = req.body.status;
    if (!nextStatus) return res.status(400).json({ error: 'Thiếu trạng thái mới' });

    const now = new Date().toISOString();
    const deliveryDate = nextStatus === 'Hoàn tất giao xe' ? now : order.deliveryDate;
    db.prepare('UPDATE Orders SET status = ?, deliveryDate = ? WHERE id = ?').run(nextStatus, deliveryDate, order.id);

    if (order.status !== nextStatus && nextStatus === 'Hoàn tất giao xe') {
      db.prepare('UPDATE CarInventory SET quantity = MAX(0, quantity - 1), reserved = MAX(0, reserved - 1), lastUpdated = ? WHERE carId = ?').run(now, order.carId);
      const txId = `tx-ord-${Date.now()}`;
      db.prepare(`
        INSERT INTO FinanceTransactions (id, txCode, txType, category, departmentId, amountVnd, referenceType, referenceId, description, createdAt)
        VALUES (?, ?, 'income', 'Doanh thu bán xe', 'dept-sales', ?, 'Order', ?, ?, ?)
      `).run(txId, `HD-${Date.now().toString().slice(-5)}`, order.totalVnd, order.id, `Quyết toán đơn hàng ${order.orderCode}`, now);
      addNotification('success', 'Đã bàn giao xe mới', `Đơn ${order.orderCode} hoàn tất giao xe & cập nhật kho/doanh thu.`, 'Kinh doanh & Kho xe');
    } else if (order.status !== nextStatus && nextStatus === 'Đã đặt cọc') {
      db.prepare('UPDATE CarInventory SET reserved = reserved + 1, lastUpdated = ? WHERE carId = ?').run(now, order.carId);
    }

    logActivity('Phòng Kinh Doanh', 'Cập nhật trạng thái đơn hàng', 'Order', order.id, `${order.orderCode} -> ${nextStatus}`);
    res.json(db.prepare('SELECT * FROM Orders WHERE id = ?').get(order.id));
  });

  // === 7. TEST DRIVE / CONSULTATION / QUOTE BOOKINGS ===
  app.get('/api/bookings', (_req, res) => {
    const rows = db.prepare(`
      SELECT b.*, e.name AS assignedName
      FROM TestDriveBookings b
      LEFT JOIN Employees e ON b.assignedEmployeeId = e.id
      ORDER BY b.createdAt DESC
    `).all();
    res.json(rows);
  });

  app.post('/api/bookings', (req, res) => {
    const { customerName, phone, carId = null, carName, bookingType = 'test_drive', preferredDate, assignedEmployeeId = 'emp-david', notes = '' } = req.body;
    if (!customerName?.trim() || !phone?.trim() || !carName?.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập họ tên, số điện thoại và mẫu xe' });
    }
    const id = `bk-${Date.now()}`;
    const now = new Date().toISOString();
    const when = preferredDate || now.slice(0, 16).replace('T', ' ');
    db.prepare(`
      INSERT INTO TestDriveBookings (id, customerName, phone, carId, carName, bookingType, preferredDate, assignedEmployeeId, status, notes, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Đã xác nhận', ?, ?)
    `).run(id, customerName.trim(), phone.trim(), carId, carName.trim(), bookingType, when, assignedEmployeeId, notes, now);

    // Also ensure customer record exists or log activity
    addNotification('info', bookingType === 'test_drive' ? 'Đặt lịch lái thử mới' : 'Yêu cầu tư vấn / báo giá xe', `${customerName.trim()} (${phone.trim()}) – ${carName.trim()}`, 'Showroom');
    logActivity('Showroom', `Tạo lịch ${bookingType}`, 'Booking', id, `${customerName.trim()} – ${carName.trim()}`);
    res.status(201).json(db.prepare('SELECT * FROM TestDriveBookings WHERE id = ?').get(id));
  });

  app.patch('/api/bookings/:id', (req, res) => {
    const cur = db.prepare('SELECT * FROM TestDriveBookings WHERE id = ?').get(req.params.id);
    if (!cur) return res.status(404).json({ error: 'Không tìm thấy lịch hẹn' });
    db.prepare('UPDATE TestDriveBookings SET status = ? WHERE id = ?').run(req.body.status || cur.status, cur.id);
    res.json(db.prepare('SELECT * FROM TestDriveBookings WHERE id = ?').get(cur.id));
  });

  // === 8. VOICE AI COMMAND ENGINE (real SQLite queries + real actions!) ===
  app.post('/api/voice/command', (req, res) => {
    const raw = (req.body?.transcript || '').trim();
    if (!raw) return res.status(400).json({ error: 'Không nhận được nội dung giọng nói' });
    const q = raw.toLowerCase();

    // 1. Revenue query
    if (q.includes('doanh thu') || q.includes('tiền')) {
      const orderRev = db.prepare('SELECT COALESCE(SUM(totalVnd),0) AS rev, COUNT(*) AS cnt FROM Orders').get();
      const tx = db.prepare(`SELECT COALESCE(SUM(amountVnd),0) AS rev FROM FinanceTransactions WHERE txType IN ('income','deposit')`).get();
      const reply = `Hiện tại hệ thống ghi nhận ${orderRev.cnt} đơn hàng với tổng giá trị ${formatVnd(orderRev.rev)}. Dòng tiền thu thực tế trong sổ kế toán là ${formatVnd(tx.rev)}.`;
      return res.json({ intent: 'revenue', reply, navigateTo: 'overview', engine: 'local-sql' });
    }

    // 2. Inventory / stock query
    if (q.includes('bao nhiêu xe') || q.includes('kho xe') || q.includes('tồn kho')) {
      const inv = db.prepare('SELECT COALESCE(SUM(quantity),0) AS qty, COALESCE(SUM(reserved),0) AS resv FROM CarInventory').get();
      const models = db.prepare('SELECT COUNT(*) AS cnt FROM Cars').get().cnt;
      const reply = `Kho xe ANH TUẤN AUTO hiện có ${inv.qty} chiếc thuộc ${models} dòng xe, trong đó ${inv.resv} chiếc đã được khách đặt giữ chỗ.`;
      return res.json({ intent: 'inventory', reply, navigateTo: 'inventory', engine: 'local-sql' });
    }

    // 3. Maintenance / garage query
    if (q.includes('bảo dưỡng') || q.includes('gara') || q.includes('sửa chữa')) {
      const gr = db.prepare('SELECT COUNT(*) AS cnt FROM GarageServiceOrders').get().cnt;
      const active = db.prepare(`SELECT COUNT(*) AS cnt FROM GarageServiceOrders WHERE status != 'Đã bàn giao'`).get().cnt;
      const reply = `Trung tâm Gara Service Center đang có ${gr} phiếu dịch vụ (${active} xe đang xử lý). Tôi đã mở bảng quản lý Gara cho bạn.`;
      return res.json({ intent: 'garage', reply, openModal: 'garage', engine: 'local-sql' });
    }

    // 4. Busiest employee
    if (q.includes('nhiều nhiệm vụ') || q.includes('bận nhất')) {
      const top = db.prepare(`
        SELECT e.name, e.role, COUNT(t.id) AS taskCount
        FROM Employees e
        LEFT JOIN Tasks t ON e.id = t.assigneeId
        GROUP BY e.id
        ORDER BY taskCount DESC, e.tasksCompleted DESC
        LIMIT 1
      `).get();
      const reply = top
        ? `Nhân viên đang phụ trách nhiều nhiệm vụ nhất là ${top.name} (${top.role}) với ${top.taskCount} nhiệm vụ trên hệ thống.`
        : 'Hiện chưa có dữ liệu nhiệm vụ.';
      return res.json({ intent: 'top_employee', reply, navigateTo: 'employees', engine: 'local-sql' });
    }

    // 5. Organize company meeting
    if (q.includes('cuộc họp') || q.includes('họp toàn công ty') || q.includes('mở phòng họp')) {
      if (q.includes('tổ chức') || q.includes('tạo')) {
        const id = `mtg-voice-${Date.now()}`;
        const now = new Date().toISOString();
        const when = new Date(Date.now() + 3600_000).toISOString().slice(0, 16).replace('T', ' ');
        db.prepare(`
          INSERT INTO Meetings (id, title, meetingType, departmentId, organizerId, scheduledAt, status, agenda, notes, minutes, aiSummary, createdAt)
          VALUES (?, 'Cuộc họp khẩn toàn công ty (Voice AI)', 'company', 'dept-exec', 'emp-duy', ?, 'ongoing', 'Khởi tạo trực tiếp qua trợ lý giọng nói.', '', '', '', ?)
        `).run(id, when, now);
        const emps = db.prepare('SELECT id FROM Employees').all();
        const insP = db.prepare(`INSERT INTO MeetingParticipants (meetingId, employeeId, attendance, note) VALUES (?, ?, 'invited', '')`);
        for (const e of emps) insP.run(id, e.id);
        logActivity('Voice AI', 'Tổ chức cuộc họp toàn công ty', 'Meeting', id, raw);
        return res.json({
          intent: 'create_meeting',
          reply: `Đã khởi tạo cuộc họp toàn công ty với ${emps.length} thành viên lúc ${when}. Đang mở Phòng họp thông minh.`,
          openModal: 'meeting',
          engine: 'local-sql'
        });
      }
      return res.json({ intent: 'open_meeting', reply: 'Đang mở giao diện Phòng họp thông minh.', openModal: 'meeting', engine: 'local-sql' });
    }

    // 6. Search car model (e.g. Mercedes GLC, BMW, VF 8, Camry, Porsche...)
    if (q.includes('tìm') || q.includes('mercedes') || q.includes('glc') || q.includes('bmw') || q.includes('vinfast') || q.includes('camry') || q.includes('porsche') || q.includes('lexus') || q.includes('audi') || q.includes('santa fe') || q.includes('cr-v')) {
      const cars = db.prepare(`
        SELECT c.*, i.quantity, i.reserved
        FROM Cars c LEFT JOIN CarInventory i ON c.id = i.carId
      `).all();
      const hit = cars.find((c) => {
        const label = `${c.brand} ${c.model}`.toLowerCase();
        return label.split(/\s+/).some((w) => w.length >= 2 && q.includes(w));
      });
      if (hit) {
        const reply = `Tìm thấy ${hit.brand} ${hit.model} ${hit.variant}, giá ${formatVnd(hit.priceVnd)}, màu ${hit.color}, động cơ ${hit.fuelType} ${hit.powerHp} mã lực. Tồn kho hiện có ${hit.quantity || 0} xe.`;
        return res.json({ intent: 'find_car', reply, navigateTo: 'office3d', carId: hit.id, engine: 'local-sql' });
      }
    }

    // 7. Marketing progress
    if (q.includes('marketing')) {
      const mkt = db.prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(leadsGenerated),0) AS leads, COALESCE(SUM(conversions),0) AS conv FROM MarketingCampaigns').get();
      const reply = `Phòng Marketing đang quản lý ${mkt.cnt} chiến dịch, mang về ${mkt.leads} khách hàng tiềm năng và ${mkt.conv} lượt chuyển đổi.`;
      return res.json({ intent: 'marketing', reply, openRoomId: 'room-06', engine: 'local-sql' });
    }

    // 8. Navigate to specific department / showroom
    if (q.includes('showroom')) {
      return res.json({ intent: 'nav_showroom', reply: 'Đang đưa camera tới khu vực Showroom ô tô cao cấp.', navigateTo: 'office3d', cameraPreset: 'showroom', engine: 'local-sql' });
    }
    if (q.includes('giám đốc') || q.includes('ceo')) {
      return res.json({ intent: 'nav_ceo', reply: 'Đang mở Trung tâm điều hành Phòng Giám đốc.', openRoomId: 'room-02', engine: 'local-sql' });
    }
    if (q.includes('kinh doanh')) {
      return res.json({ intent: 'nav_sales', reply: 'Đang mở Phòng Kinh doanh ô tô.', openRoomId: 'room-04', engine: 'local-sql' });
    }

    // 9. Create task via existing Vietnamese AI Orchestrator
    if (q.includes('tạo nhiệm vụ') || q.includes('giao việc')) {
      const out = orchestrateVietnameseCommand(raw);
      return res.json({
        intent: 'dispatch_task',
        reply: out.analysis || 'Đã tiếp nhận và phân công nhiệm vụ cho nhân viên AI.',
        navigateTo: 'tasks',
        engine: 'local-ai-engine'
      });
    }

    // Default helpful response
    return res.json({
      intent: 'help',
      reply: `Tôi đã nghe: "${raw}". Bạn có thể hỏi: "Doanh thu là bao nhiêu?", "Có bao nhiêu xe trong kho?", "Hôm nay có bao nhiêu lịch bảo dưỡng?", "Tổ chức cuộc họp toàn công ty", "Tìm xe Mercedes GLC", hoặc "Kiểm tra tiến độ phòng marketing".`,
      engine: 'local-sql'
    });
  });
}
