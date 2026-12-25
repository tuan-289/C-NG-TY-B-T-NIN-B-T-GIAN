import { db } from './db.js';

export function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS cnt FROM Employees').get().cnt;
  if (count > 0) {
    syncBrandAndStaffMigrations();
    seedEnterpriseModulesIfEmpty();
    return;
  }

  const now = new Date().toISOString();

  db.exec('BEGIN TRANSACTION;');
  try {
    // 1. Company Settings
    db.prepare(`
      INSERT INTO CompanySettings (id, companyName, shortName, industry, slogan, primaryColors, autoExecuteTasks, simulationSpeed, updatedAt)
      VALUES (1, ?, ?, ?, ?, ?, 1, 'normal', ?)
    `).run(
      'ANH TUẤN AUTO',
      'AT AUTO',
      'Kinh doanh và phân phối ô tô',
      'Dẫn đầu hành trình – Kiến tạo tương lai',
      JSON.stringify(['#070B14', '#FFFFFF', '#0B1730', '#D4AF37']),
      now
    );

    // 2. Departments
    const departments = [
      ['dept-exec', 'Ban Giám Đốc & Điều Hành', 'EXEC', 'Hoạch định chiến lược, phân công nhiệm vụ và điều phối toàn doanh nghiệp ANH TUẤN AUTO.', 'emp-duy', 4, 98.5, 4500000000],
      ['dept-sales', 'Khối Kinh Doanh & Tư Vấn Ô Tô', 'SALES', 'Tư vấn dòng xe, phân tích doanh số, lập báo giá và chốt đơn hàng mô phỏng.', 'emp-anna', 1, 95.2, 2800000000],
      ['dept-fin', 'Phòng Kế Toán & Tài Chính', 'FIN', 'Quản lý hóa đơn, phân tích chi phí, lập ngân sách và báo cáo tài chính doanh nghiệp.', 'emp-michael', 3, 94.8, 1900000000],
      ['dept-hr', 'Phòng Nhân Sự', 'HR', 'Quản lý nhân sự AI, đánh giá hiệu suất làm việc và đào tạo nghiệp vụ.', 'emp-sophia', 3, 93.4, 950000000],
      ['dept-data', 'Phòng Phân Tích Dữ Liệu & CNTT', 'DATA', 'Phân tích dữ liệu kinh doanh, trực quan hóa KPI và vận hành hạ tầng số 3D.', 'emp-daniel', 2, 96.1, 1650000000],
      ['dept-mkt', 'Phòng Marketing', 'MKT', 'Xây dựng chiến lược thương hiệu ANH TUẤN AUTO và sáng tạo nội dung quảng cáo.', 'emp-emma', 2, 92.7, 2100000000],
      ['dept-ops', 'Phòng Vận Hành & Kho Xe', 'OPS', 'Quản lý tồn kho xe, điều phối và giao nhận xe toàn quốc.', 'emp-ryan', 1, 94.0, 2400000000],
      ['dept-tech', 'Phòng Kỹ Thuật & Bảo Dưỡng', 'TECH', 'Kiểm tra kỹ thuật, chẩn đoán thông số và lập lịch bảo dưỡng xe định kỳ.', 'emp-alex', 1, 95.6, 1750000000],
      ['dept-cs', 'Phòng Chăm Sóc Khách Hàng', 'CS', 'Tiếp nhận phản hồi, hỗ trợ sau bán hàng và xử lý khiếu nại chuyên nghiệp.', 'emp-kevin', 2, 93.9, 1100000000]
    ];
    const insertDept = db.prepare(`
      INSERT INTO Departments (id, name, code, description, headEmployeeId, floor, performanceScore, budgetVnd)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of departments) insertDept.run(...d);

    // 3. Rooms (18 khu vực across 4 floors)
    const rooms = [
      ['room-01', 1, 'Sảnh chính và quầy lễ tân', 'dept-exec', 1, 'lobby', 'Không gian đón tiếp khách hàng VIP, quầy lễ tân đá marble và khu trưng bày xe flagship.', 0, 0, 0, 9.6, 20.0, '#D4AF37'],
      ['room-02', 2, 'Phòng giám đốc', 'dept-exec', 4, 'executive', 'Văn phòng làm việc của Giám đốc điều hành AI Anh Tuấn với bàn chủ tịch, màn hình điều hành toàn cảnh.', -10.5, 13.8, 0, 11.0, 18.0, '#D4AF37'],
      ['room-03', 3, 'Phòng phó giám đốc', 'dept-exec', 4, 'executive', 'Văn phòng Phó giám đốc Chí Hiếu – điều hành chiến lược kinh doanh và đối tác.', 0, 13.8, -5.0, 8.6, 9.0, '#38BDF8'],
      ['room-04', 4, 'Phòng kinh doanh ô tô', 'dept-sales', 1, 'office', 'Trung tâm điều hành doanh số, báo giá và chốt hợp đồng phân phối xe.', -11.0, 0, 5.2, 10.6, 9.4, '#F59E0B'],
      ['room-05', 5, 'Phòng tư vấn khách hàng', 'dept-sales', 1, 'consulting', 'Khu vực tiếp khách, cấu hình xe theo nhu cầu và tư vấn thông số kỹ thuật.', -11.0, 0, -5.2, 10.6, 9.4, '#FBBF24'],
      ['room-06', 6, 'Phòng marketing', 'dept-mkt', 2, 'creative', 'Studio sáng tạo chiến dịch truyền thông, hình ảnh và nội dung quảng cáo ô tô.', -11.0, 4.6, 5.2, 10.6, 9.4, '#EC4899'],
      ['room-07', 7, 'Phòng chăm sóc khách hàng', 'dept-cs', 2, 'support', 'Trung tâm tiếp nhận phản hồi, hậu mãi và nâng cao trải nghiệm khách hàng.', -11.0, 4.6, -5.2, 10.6, 9.4, '#10B981'],
      ['room-08', 8, 'Phòng kế toán', 'dept-fin', 3, 'finance', 'Khu vực xử lý hóa đơn GTGT, chứng từ bán xe và báo cáo kế toán.', -11.0, 9.2, 5.2, 10.6, 9.4, '#60A5FA'],
      ['room-09', 9, 'Phòng tài chính', 'dept-fin', 3, 'finance', 'Phân tích chi phí nhập xe, biên lợi nhuận và hoạch định ngân sách.', -11.0, 9.2, -5.2, 10.6, 9.4, '#3B82F6'],
      ['room-10', 10, 'Phòng nhân sự', 'dept-hr', 3, 'hr', 'Quản lý hồ sơ nhân viên AI, đánh giá KPI và phát triển đội ngũ.', 11.0, 9.2, 5.2, 10.6, 9.4, '#A855F7'],
      ['room-11', 11, 'Phòng quản lý kho xe', 'dept-ops', 2, 'inventory', 'Trung tâm giám sát số VIN, tồn kho theo từng dòng xe và khu bãi.', 0, 4.6, 5.2, 9.6, 9.4, '#14B8A6'],
      ['room-12', 12, 'Phòng điều phối và giao nhận xe', 'dept-ops', 1, 'logistics', 'Điều phối lịch giao xe, kiểm tra xuất xưởng và bàn giao xe cho khách.', 11.0, 0, 5.2, 10.6, 9.4, '#06B6D4'],
      ['room-13', 13, 'Phòng kỹ thuật và bảo dưỡng', 'dept-tech', 1, 'service', 'Khu vực cầu nâng kiểm tra kỹ thuật, chẩn đoán lỗi và lập lịch bảo dưỡng.', 11.0, 0, -5.2, 10.6, 9.4, '#EF4444'],
      ['room-14', 14, 'Phòng công nghệ thông tin', 'dept-data', 2, 'it', 'Hệ thống máy chủ, an ninh dữ liệu và vận hành nền tảng số AT AUTO.', 11.0, 4.6, 5.2, 10.6, 9.4, '#6366F1'],
      ['room-15', 15, 'Phòng phân tích dữ liệu', 'dept-data', 2, 'analytics', 'Trung tâm BI trực quan hóa dữ liệu doanh số, xu hướng thị trường ô tô.', 11.0, 4.6, -5.2, 10.6, 9.4, '#8B5CF6'],
      ['room-16', 16, 'Phòng họp hội đồng quản trị', 'dept-exec', 4, 'boardroom', 'Phòng họp cấp cao với bàn hội nghị bầu dục, màn hình LED trình chiếu chiến lược.', 10.5, 13.8, 0, 11.0, 18.0, '#D4AF37'],
      ['room-17', 17, 'Phòng điều hành trung tâm', 'dept-exec', 3, 'command', 'Trung tâm giám sát tác vụ AI đa phòng ban theo thời gian thực.', 11.0, 9.2, -5.2, 10.6, 9.4, '#F59E0B'],
      ['room-18', 18, 'Khu vực nghỉ ngơi nhân viên', 'dept-hr', 2, 'lounge', 'Không gian thư giãn, quầy cà phê espresso và sofa cao cấp cho nhân viên.', 0, 4.6, -5.2, 9.6, 9.4, '#22C55E']
    ];
    const insertRoom = db.prepare(`
      INSERT INTO Rooms (id, roomNumber, name, departmentId, floor, roomType, description, posX, posY, posZ, width, depth, accentColor)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of rooms) insertRoom.run(...r);

    // 4. 16 Employees (including CEO Anh Tuấn, VP Chí Hiếu & new staff)
    const employees = [
      ['emp-duy', 'AT-001', 'Anh Tuấn', 'Giám đốc điều hành AI', 'dept-exec', 'room-02', 'Working', 'Hoạch định chiến lược doanh số quý và điều phối các phòng ban ANH TUẤN AUTO', 82, '#D4AF37', '#0F172A', '#1E1B18', 'male', 'working', 99.1, 20, -10.5, 13.8, -0.5],
      ['emp-chihieu', 'AT-002', 'Chí Hiếu', 'Phó giám đốc', 'dept-exec', 'room-03', 'Working', 'Điều hành vận hành toàn khối và phát triển đối tác chiến lược', 75, '#0EA5E9', '#0B1730', '#1C1917', 'male', 'typing', 97.8, 16, 0, 13.8, -5.0],
      ['emp-quang', 'AT-003', 'Quang', 'Trợ lý giám đốc', 'dept-exec', 'room-17', 'Working', 'Tổng hợp tiến độ công việc toàn công ty và đồng bộ lịch họp', 64, '#38BDF8', '#1E293B', '#27272A', 'male', 'typing', 96.4, 15, 11.0, 9.2, -5.2],
      ['emp-anna', 'AT-004', 'Anna', 'Trưởng phòng kinh doanh', 'dept-sales', 'room-04', 'Working', 'Phân tích doanh số các dòng xe SUV & Sedan tháng hiện tại', 82, '#F59E0B', '#172554', '#4A2C2A', 'female', 'typing', 95.8, 14, -11.0, 0, 5.2],
      ['emp-david', 'AT-005', 'David', 'Chuyên viên tư vấn ô tô', 'dept-sales', 'room-05', 'Online', 'Tư vấn thông số VinFast VF 8 và Mercedes-Benz GLC cho khách VIP', 55, '#FBBF24', '#1E3A5F', '#2C221E', 'male', 'walking', 94.5, 12, -11.0, 0, -5.2],
      ['emp-lisa', 'AT-006', 'Lisa', 'Chuyên viên kế toán', 'dept-fin', 'room-08', 'Working', 'Đối soát hóa đơn bán xe và lập báo cáo kế toán định kỳ', 71, '#60A5FA', '#1E293B', '#3B2314', 'female', 'typing', 95.1, 13, -11.0, 9.2, 5.2],
      ['emp-michael', 'AT-007', 'Michael', 'Chuyên viên tài chính', 'dept-fin', 'room-09', 'Working', 'Phân tích chi phí nhập khẩu lô xe mới và dự toán ngân sách Q4', 60, '#3B82F6', '#0F172A', '#18181B', 'male', 'typing', 94.9, 11, -11.0, 9.2, -5.2],
      ['emp-sophia', 'AT-008', 'Sophia', 'Trưởng phòng nhân sự', 'dept-hr', 'room-10', 'Meeting', 'Đánh giá hiệu suất KPI của nhân viên AI ANH TUẤN AUTO', 85, '#A855F7', '#312E81', '#2E1A16', 'female', 'meeting', 93.7, 10, 11.0, 9.2, 5.2],
      ['emp-daniel', 'AT-009', 'Daniel', 'Chuyên viên phân tích dữ liệu', 'dept-data', 'room-15', 'Working', 'Xây dựng biểu đồ xu hướng nhu cầu xe điện & hybrid', 74, '#8B5CF6', '#1E1B4B', '#1F2937', 'male', 'typing', 96.3, 16, 11.0, 4.6, -5.2],
      ['emp-emma', 'AT-010', 'Emma', 'Chuyên viên marketing', 'dept-mkt', 'room-06', 'Working', 'Thiết kế chiến dịch lái thử xe cao cấp cuối tuần', 68, '#EC4899', '#3B0764', '#7C2D12', 'female', 'typing', 93.2, 11, -11.0, 4.6, 5.2],
      ['emp-ryan', 'AT-011', 'Ryan', 'Trưởng phòng vận hành', 'dept-ops', 'room-12', 'Working', 'Kiểm tra tồn kho xe tại 3 bãi và điều phối lịch bàn giao', 76, '#06B6D4', '#0F172A', '#1C1917', 'male', 'walking', 94.4, 13, 11.0, 0, 5.2],
      ['emp-alex', 'AT-012', 'Alex', 'Chuyên viên kỹ thuật ô tô', 'dept-tech', 'room-13', 'Working', 'Chẩn đoán thông số pin, động cơ và sắp xếp lịch bảo dưỡng', 88, '#EF4444', '#18181B', '#292524', 'male', 'working', 95.9, 15, 11.0, 0, -5.2],
      ['emp-kevin', 'AT-013', 'Kevin', 'Trưởng phòng chăm sóc khách hàng', 'dept-cs', 'room-07', 'Online', 'Tổng hợp khảo sát hài lòng sau giao xe và hỗ trợ khách hàng', 50, '#10B981', '#064E3B', '#1E293B', 'male', 'idle', 94.1, 12, -11.0, 4.6, -5.2],
      ['emp-linh', 'AT-014', 'Linh', 'Lễ tân & Điều phối sảnh VIP', 'dept-sales', 'room-01', 'Online', 'Đón tiếp khách hàng showroom và sắp xếp chuyên viên tư vấn', 65, '#F472B6', '#0F2557', '#3B2314', 'female', 'walking', 95.0, 9, 0, 0, -4.2],
      ['emp-minh', 'AT-015', 'Minh', 'Chuyên viên Công nghệ thông tin', 'dept-data', 'room-14', 'Working', 'Giám sát máy chủ dữ liệu 3D và bảo mật hệ thống AT AUTO', 72, '#6366F1', '#0F172A', '#18181B', 'male', 'typing', 95.5, 10, 11.0, 4.6, 5.2],
      ['emp-trang', 'AT-016', 'Trang', 'Chuyên viên Quản lý kho xe', 'dept-ops', 'room-11', 'Working', 'Kiểm soát mã số VIN và tối ưu vị trí xe tại các bãi', 70, '#14B8A6', '#172554', '#2E1A16', 'female', 'typing', 94.6, 11, 0, 4.6, 5.2]
    ];
    const insertEmp = db.prepare(`
      INSERT INTO Employees (id, code, name, role, departmentId, roomId, status, currentTask, taskProgress, avatarColor, suitColor, hairColor, gender, animationMode, performanceScore, tasksCompleted, posX, posY, posZ)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const e of employees) insertEmp.run(...e);

    // 5. Employee Skills (2 per employee = 32 skills)
    const skills = [
      ['sk-duy-1', 'emp-duy', 1, 'Strategic Planning', 'Strategic Planning – Lập chiến lược kinh doanh', 'Phân tích thị trường ô tô, đề ra mục tiêu doanh thu, định hướng phân khúc xe chủ lực.', 99],
      ['sk-duy-2', 'emp-duy', 2, 'Task Delegation', 'Task Delegation – Phân tích và phân công công việc', 'Đọc hiểu yêu cầu tiếng Việt, phân rã đầu việc và giao đúng nhân viên phụ trách.', 99],
      ['sk-hieu-1', 'emp-chihieu', 1, 'Executive Operations', 'Executive Operations – Điều hành vận hành doanh nghiệp', 'Giám sát hoạt động liên khối, tối ưu quy trình giao xe và chất lượng dịch vụ.', 98],
      ['sk-hieu-2', 'emp-chihieu', 2, 'Partner Development', 'Partner Development – Phát triển đối tác & chiến lược', 'Mở rộng mạng lưới phân phối, đàm phán hãng xe và hoạch định tăng trưởng.', 97],
      ['sk-quang-1', 'emp-quang', 1, 'Report Management', 'Report Management – Tổng hợp báo cáo', 'Tổng hợp dữ liệu nhiệm vụ, tiến độ từ tất cả các phòng ban thành báo cáo điều hành.', 97],
      ['sk-quang-2', 'emp-quang', 2, 'Workflow Coordination', 'Workflow Coordination – Điều phối công việc', 'Giám sát luồng phối hợp liên phòng ban, đảm bảo tiến độ bàn giao đúng hạn.', 96],
      ['sk-anna-1', 'emp-anna', 1, 'Sales Consulting', 'Sales Consulting – Tư vấn bán hàng', 'Xây dựng phương án chốt đơn, ưu đãi tài chính và chính sách giá bán cạnh tranh.', 96],
      ['sk-anna-2', 'emp-anna', 2, 'Sales Analysis', 'Sales Analysis – Phân tích doanh số', 'Theo dõi doanh thu, tỷ lệ chuyển đổi đơn hàng và cơ cấu xe bán chạy.', 95],
      ['sk-david-1', 'emp-david', 1, 'Car Consulting', 'Car Consulting – Tư vấn thông tin và thông số xe', 'Giải thích chi tiết công suất, động cơ, an toàn, tiện nghi của từng mẫu xe.', 96],
      ['sk-david-2', 'emp-david', 2, 'Customer Matching', 'Customer Matching – Đề xuất xe theo nhu cầu khách hàng', 'Đối chiếu ngân sách, mục đích sử dụng của khách để gợi ý mẫu xe tối ưu nhất.', 95],
      ['sk-lisa-1', 'emp-lisa', 1, 'Invoice Management', 'Invoice Management – Quản lý hóa đơn', 'Kiểm soát hóa đơn GTGT, chứng từ đặt cọc và thanh toán đơn hàng mô phỏng.', 96],
      ['sk-lisa-2', 'emp-lisa', 2, 'Financial Reporting', 'Financial Reporting – Lập báo cáo kế toán', 'Tổng hợp sổ sách, doanh thu ghi nhận, thuế và công nợ doanh nghiệp.', 95],
      ['sk-michael-1', 'emp-michael', 1, 'Cost Analysis', 'Cost Analysis – Phân tích chi phí', 'Phân tích giá vốn xe nhập, chi phí lưu kho, marketing và vận hành showroom.', 95],
      ['sk-michael-2', 'emp-michael', 2, 'Budget Planning', 'Budget Planning – Lập kế hoạch ngân sách', 'Lập dự toán phân bổ ngân sách cho từng phòng ban và chiến dịch kinh doanh.', 94],
      ['sk-sophia-1', 'emp-sophia', 1, 'Employee Management', 'Employee Management – Quản lý nhân viên', 'Theo dõi trạng thái làm việc, phân bổ tải công việc và điều phối nhân sự.', 95],
      ['sk-sophia-2', 'emp-sophia', 2, 'Performance Evaluation', 'Performance Evaluation – Đánh giá hiệu suất', 'Chấm điểm KPI, tỷ lệ hoàn thành nhiệm vụ và đề xuất tối ưu năng suất đội ngũ.', 94],
      ['sk-daniel-1', 'emp-daniel', 1, 'Business Analytics', 'Business Analytics – Phân tích dữ liệu kinh doanh', 'Khai thác dữ liệu đơn hàng, tồn kho, khách hàng để tìm xu hướng tăng trưởng.', 97],
      ['sk-daniel-2', 'emp-daniel', 2, 'Data Visualization', 'Data Visualization – Trực quan hóa dữ liệu', 'Thiết kế chỉ số biểu đồ doanh số, hiệu suất phòng ban và cảnh báo sớm.', 96],
      ['sk-emma-1', 'emp-emma', 1, 'Marketing Strategy', 'Marketing Strategy – Xây dựng chiến lược marketing', 'Hoạch định chiến dịch quảng bá thương hiệu ANH TUẤN AUTO theo phân khúc.', 94],
      ['sk-emma-2', 'emp-emma', 2, 'Content Creation', 'Content Creation – Sáng tạo nội dung quảng cáo', 'Soạn thông điệp truyền thông, bài giới thiệu xe và kịch bản sự kiện lái thử.', 95],
      ['sk-ryan-1', 'emp-ryan', 1, 'Inventory Management', 'Inventory Management – Quản lý kho xe', 'Kiểm soát số lượng xe sẵn sàng, xe đặt cọc và cảnh báo mẫu xe sắp hết hàng.', 95],
      ['sk-ryan-2', 'emp-ryan', 2, 'Operations Planning', 'Operations Planning – Lập kế hoạch vận hành', 'Lên lịch điều phối vận chuyển, kiểm tra PDI và bàn giao xe cho khách.', 94],
      ['sk-alex-1', 'emp-alex', 1, 'Vehicle Diagnostics', 'Vehicle Diagnostics – Phân tích thông tin kỹ thuật xe', 'Kiểm tra thông số kỹ thuật, hệ thống động cơ, pin và đánh giá tình trạng xe.', 96],
      ['sk-alex-2', 'emp-alex', 2, 'Maintenance Scheduling', 'Maintenance Scheduling – Lập lịch bảo dưỡng', 'Tổ chức lịch bảo dưỡng định kỳ, phân công kỹ thuật và dự trù phụ tùng.', 95],
      ['sk-kevin-1', 'emp-kevin', 1, 'Customer Support', 'Customer Support – Hỗ trợ khách hàng', 'Tiếp nhận thắc mắc, tư vấn hậu mãi và đồng hành cùng chủ xe ANH TUẤN AUTO.', 95],
      ['sk-kevin-2', 'emp-kevin', 2, 'Complaint Resolution', 'Complaint Resolution – Xử lý phản hồi và khiếu nại', 'Phân loại phản hồi, đưa ra phương án xử lý nhanh và nâng cao chỉ số hài lòng.', 94],
      ['sk-linh-1', 'emp-linh', 1, 'VIP Reception', 'VIP Reception – Đón tiếp khách hàng showroom', 'Chào đón, ghi nhận nhu cầu ban đầu và điều hướng khách tới phòng tư vấn.', 96],
      ['sk-linh-2', 'emp-linh', 2, 'Showroom Coordination', 'Showroom Coordination – Điều phối sảnh trưng bày', 'Sắp xếp lịch lái thử tại sảnh chính và trải nghiệm xe mẫu.', 95],
      ['sk-minh-1', 'emp-minh', 1, 'IT Infrastructure', 'IT Infrastructure – Quản trị hạ tầng số 3D', 'Duy trì API, cơ sở dữ liệu SQLite và hiệu năng hệ thống doanh nghiệp 3D.', 96],
      ['sk-minh-2', 'emp-minh', 2, 'System Security', 'System Security – An ninh và sao lưu dữ liệu', 'Giám sát nhật ký hoạt động, bảo toàn dữ liệu khách hàng và đơn hàng.', 95],
      ['sk-trang-1', 'emp-trang', 1, 'VIN Tracking', 'VIN Tracking – Quản lý định danh VIN & lô xe', 'Theo dõi tình trạng từng mã VIN nhập kho và xe đã giữ chỗ.', 95],
      ['sk-trang-2', 'emp-trang', 2, 'Stock Optimization', 'Stock Optimization – Tối ưu phân bổ kho bãi', 'Phân bổ xe giữa các bãi trưng bày và đề xuất nhập bổ sung kịp thời.', 94]
    ];
    const insertSkill = db.prepare(`
      INSERT INTO EmployeeSkills (id, employeeId, skillOrder, skillCode, skillName, description, proficiency)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of skills) insertSkill.run(...s);

    // 6. Cars
    const cars = [
      ['car-vf9', 'VinFast', 'VF 9', 'Plus Eco-Luxury AWD', 'SUV Điện Hạng Sang', 2026, 'Điện (EV)', 402, 7, 'Tự động 1 cấp', 1589000000, 1410000000, 'Xanh Navy Đậm', '#0F2557', 'Pin 123 kWh, tầm hoạt động 602 km, ADAS cấp độ 2+, ghế cơ trưởng massage.', 1],
      ['car-vf8', 'VinFast', 'VF 8', 'Lux Plus AWD', 'SUV Điện Cỡ Trung', 2026, 'Điện (EV)', 402, 5, 'Tự động 1 cấp', 1299000000, 1140000000, 'Trắng Ngọc Trai', '#F8FAFC', 'Pin 87.7 kWh, tăng tốc 0-100 km/h trong 5.5s, trợ lý ảo tiếng Việt.', 1],
      ['car-glc', 'Mercedes-Benz', 'GLC 300', '4MATIC AMG Line', 'SUV Hạng Sang', 2026, 'Mild-Hybrid', 258, 5, '9G-TRONIC 9 cấp', 2799000000, 2490000000, 'Đen Obsidian', '#111827', 'Động cơ 2.0L Turbo 48V, đèn Digital Light, âm thanh Burmester 3D 15 loa.', 1],
      ['car-camry', 'Toyota', 'Camry', '2.5HEV Top', 'Sedan Doanh Nhân', 2026, 'Hybrid', 228, 5, 'e-CVT', 1530000000, 1365000000, 'Bạc Titan', '#94A3B8', 'Tiêu thụ 4.2L/100km, gói an toàn Toyota Safety Sense 3.0, rèm che nắng điện.', 0],
      ['car-santafe', 'Hyundai', 'Santa Fe', 'Calligraphy 2.5 Turbo', 'SUV 7 Chỗ', 2026, 'Xăng Turbo', 281, 7, 'Ly hợp kép 8 cấp', 1365000000, 1210000000, 'Vàng Ánh Kim', '#D4AF37', 'Thiết kế Boxy mới, màn hình cong kép 12.3 inch, dẫn động HTRAC.', 0],
      ['car-cx5', 'Mazda', 'CX-5', '2.0L Signature Exclusive', 'Crossover', 2026, 'Xăng SkyActiv', 154, 5, 'Tự động 6 cấp', 869000000, 775000000, 'Đỏ Pha Lê', '#991B1B', 'Nội thất da Nappa, HUD kính lái, hệ thống i-Activsense toàn diện.', 0],
      ['car-bmw5', 'BMW', '530i', 'M Sport LCI', 'Sedan Hạng Sang', 2026, 'Xăng TwinPower', 252, 5, 'Steptronic 8 cấp', 2989000000, 2670000000, 'Xanh Phytonic', '#1D4ED8', 'Đèn Adaptive LED, loa Harman Kardon, đánh lái bánh sau chủ động.', 1],
      ['car-crv', 'Honda', 'CR-V', 'e:HEV RS', 'SUV Hybrid', 2026, 'Hybrid', 204, 5, 'e-CVT', 1259000000, 1115000000, 'Xám Meteoroid', '#475569', 'Honda Sensing, cửa sổ trời toàn cảnh Panorama, âm thanh Bose 12 loa.', 0]
    ];
    const insertCar = db.prepare(`
      INSERT INTO Cars (id, brand, model, variant, category, year, fuelType, powerHp, seats, transmission, priceVnd, costVnd, color, hexColor, specs, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of cars) insertCar.run(...c);

    // 7. Car Inventory
    const inventory = [
      ['inv-1', 'car-vf9', 'AT-VF9-2026', 'Bãi A – Showroom Flagship', 6, 2, 'Sẵn sàng giao', now],
      ['inv-2', 'car-vf8', 'AT-VF8-2026', 'Bãi A – Showroom Flagship', 9, 3, 'Sẵn sàng giao', now],
      ['inv-3', 'car-glc', 'AT-GLC-2026', 'Khu VIP – Tầng 1', 4, 1, 'Sẵn sàng giao', now],
      ['inv-4', 'car-camry', 'AT-CAM-2026', 'Bãi B – Kho Trung Tâm', 7, 1, 'Sẵn sàng giao', now],
      ['inv-5', 'car-santafe', 'AT-STF-2026', 'Bãi B – Kho Trung Tâm', 5, 2, 'Sẵn sàng giao', now],
      ['inv-6', 'car-cx5', 'AT-CX5-2026', 'Bãi C – Kho Phân Phối', 11, 2, 'Sẵn sàng giao', now],
      ['inv-7', 'car-bmw5', 'AT-BMW-2026', 'Khu VIP – Tầng 1', 2, 1, 'Sắp hết hàng', now],
      ['inv-8', 'car-crv', 'AT-CRV-2026', 'Bãi B – Kho Trung Tâm', 8, 1, 'Sẵn sàng giao', now]
    ];
    const insertInv = db.prepare(`
      INSERT INTO CarInventory (id, carId, vinPrefix, warehouseZone, quantity, reserved, status, lastUpdated)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const i of inventory) insertInv.run(...i);

    // 8. Customers
    const customers = [
      ['cus-01', 'Nguyễn Minh Hoàng', '0903 888 112', 'hoang.nguyen@corp.vn', 'Hà Nội', 'Mercedes-Benz GLC 300', 2900000000, 'Đã đặt cọc', 'emp-david', 5, 'Khách doanh nhân ưu tiên giao xe trong tháng, chọn màu đen Obsidian.', now],
      ['cus-02', 'Trần Thị Lan Anh', '0912 456 789', 'lananh.tran@gmail.com', 'TP. Hồ Chí Minh', 'VinFast VF 8', 1350000000, 'Tư vấn', 'emp-david', 5, 'Quan tâm xe điện gia đình 5 chỗ và chính sách sạc miễn phí.', now],
      ['cus-03', 'Lê Quốc Bảo', '0988 224 556', 'quocbao.le@tech.vn', 'Đà Nẵng', 'BMW 530i M Sport', 3100000000, 'Đã giao xe', 'emp-anna', 5, 'Đã nhận xe, phản hồi rất tốt về dịch vụ bàn giao của AT AUTO.', now],
      ['cus-04', 'Phạm Hữu Tín', '0936 771 990', 'huutin.pham@auto.vn', 'Hải Phòng', 'Toyota Camry 2.5HEV', 1600000000, 'Báo giá', 'emp-anna', 4, 'Đang cân nhắc giữa Camry Hybrid và Honda CR-V e:HEV.', now],
      ['cus-05', 'Vũ Ngọc Mai', '0977 311 204', 'ngocmai.vu@design.vn', 'Hà Nội', 'Mazda CX-5', 920000000, 'Đã giao xe', 'emp-kevin', 5, 'Khách hàng thân thiết, chuẩn bị bảo dưỡng mốc 5.000 km.', now],
      ['cus-06', 'Đặng Văn Khải', '0909 654 321', 'khai.dang@build.vn', 'Bình Dương', 'Hyundai Santa Fe', 1420000000, 'Tư vấn', 'emp-david', 4, 'Cần xe 7 chỗ đi công tác tỉnh, đề xuất bản Calligraphy.', now]
    ];
    const insertCus = db.prepare(`
      INSERT INTO Customers (id, fullName, phone, email, city, interestModel, budgetVnd, stage, assignedEmployeeId, satisfaction, notes, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of customers) insertCus.run(...c);

    // 9. Orders
    const orders = [
      ['ord-01', 'ATA-2026-001', 'cus-03', 'car-bmw5', 'emp-anna', 1, 2989000000, 40000000, 2949000000, 'Hoàn tất giao xe', '2026-11-18T09:30:00Z', '2026-11-25T14:00:00Z'],
      ['ord-02', 'ATA-2026-002', 'cus-05', 'car-cx5', 'emp-anna', 1, 869000000, 19000000, 850000000, 'Hoàn tất giao xe', '2026-11-21T10:15:00Z', '2026-11-27T10:00:00Z'],
      ['ord-03', 'ATA-2026-003', 'cus-01', 'car-glc', 'emp-david', 1, 2799000000, 30000000, 2769000000, 'Đã đặt cọc', '2026-12-01T11:00:00Z', '2026-12-12T09:00:00Z'],
      ['ord-04', 'ATA-2026-004', 'cus-04', 'car-camry', 'emp-anna', 1, 1530000000, 15000000, 1515000000, 'Đã báo giá', '2026-12-04T15:20:00Z', null],
      ['ord-05', 'ATA-2026-005', 'cus-02', 'car-vf8', 'emp-david', 1, 1299000000, 25000000, 1274000000, 'Chờ ký hợp đồng', '2026-12-06T08:45:00Z', null]
    ];
    const insertOrd = db.prepare(`
      INSERT INTO Orders (id, orderCode, customerId, carId, salesEmployeeId, quantity, quotedPriceVnd, discountVnd, totalVnd, status, orderDate, deliveryDate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const o of orders) insertOrd.run(...o);

    // 10. Maintenance Schedules
    const maint = [
      ['mnt-01', 'cus-05', 'Mazda CX-5 Signature', '30K-886.99', 'Bảo dưỡng định kỳ 5.000 km & kiểm tra phanh', '2026-12-09 09:00', 'emp-alex', 'Đã đặt lịch', 'Kiểm tra dầu nhớt tổng hợp, lọc gió và cân chỉnh góc đặt bánh xe.', 2450000],
      ['mnt-02', 'cus-03', 'BMW 530i M Sport', '43A-668.88', 'Kiểm tra hệ thống treo & cập nhật phần mềm iDrive', '2026-12-10 14:00', 'emp-alex', 'Đang kiểm tra', 'Chẩn đoán OBD-II đạt chuẩn 100%, chuẩn bị bàn giao.', 3800000],
      ['mnt-03', 'cus-01', 'Mercedes-Benz GLC 300', '30L-555.68', 'Kiểm tra PDI trước giao xe mới', '2026-12-11 10:30', 'emp-alex', 'Hoàn thành', 'Đã kiểm tra 42 hạng mục xuất xưởng, phủ ceramic bảo vệ sơn.', 0]
    ];
    const insertMnt = db.prepare(`
      INSERT INTO MaintenanceSchedules (id, customerId, carModel, plateNumber, serviceType, scheduledDate, technicianId, status, diagnosticNote, estimatedCostVnd)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of maint) insertMnt.run(...m);

    // 11. Marketing Campaigns
    const campaigns = [
      ['cmp-01', 'Lái thử đẳng cấp – Dẫn đầu hành trình 2026', 'Sự kiện Showroom & Facebook Ads', 'VinFast VF 9 & GLC 300', 350000000, 240000000, 148, 19, 'Đang chạy', 'emp-emma', '2026-11-15', '2026-12-31'],
      ['cmp-02', 'Ưu đãi vàng Doanh nhân – Sedan & Hybrid', 'Google Search & LinkedIn', 'Camry 2.5HEV & BMW 530i', 220000000, 185000000, 92, 11, 'Đang chạy', 'emp-emma', '2026-11-20', '2026-12-25'],
      ['cmp-03', 'Chăm sóc xe mùa lễ hội AT AUTO Care', 'Zalo OA & SMS Khách cũ', 'Tất cả dòng xe', 80000000, 76000000, 210, 48, 'Hoàn thành', 'emp-kevin', '2026-11-01', '2026-11-30']
    ];
    const insertCmp = db.prepare(`
      INSERT INTO MarketingCampaigns (id, name, channel, targetModel, budgetVnd, spentVnd, leadsGenerated, conversions, status, ownerId, startDate, endDate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of campaigns) insertCmp.run(...c);

    // 12. Initial Tasks & History
    const tasks = [
      ['task-init-1', null, 'Lập kế hoạch kinh doanh tháng 12 ANH TUẤN AUTO', 'Xây dựng chỉ tiêu phân phối 25 xe, tập trung vào phân khúc SUV điện và xe hạng sang.', 'Ban Điều Hành', 'emp-duy', 'dept-exec', 'Strategic Planning', 'high', 'completed', 100, 'Anh Tuấn đã ban hành mục tiêu 25 xe/tháng (tương đương ~42 tỷ VNĐ doanh số mô phỏng) và phân bổ chỉ tiêu cho 9 phòng ban.', JSON.stringify({ targetUnits: 25, projectedRevenueVnd: 42000000000 }), '2026-12-01T08:00:00Z', '2026-12-01T09:15:00Z', '2026-12-01T09:15:00Z'],
      ['task-init-2', null, 'Kiểm kê tồn kho xe và cảnh báo mẫu sắp hết hàng', 'Kiểm tra số lượng xe sẵn sàng giao tại 3 bãi kho và cảnh báo BMW 530i còn ít.', 'Anh Tuấn', 'emp-ryan', 'dept-ops', 'Inventory Management', 'high', 'in_progress', 76, 'Đã xác nhận tổng 52 xe tại kho, trong đó BMW 530i còn 2 chiếc (1 đã đặt giữ).', JSON.stringify({ totalStock: 52, lowStock: ['BMW 530i'] }), '2026-12-06T09:00:00Z', now, null],
      ['task-init-3', null, 'Phân tích doanh số & hiệu suất chuyển đổi đơn hàng', 'Tổng hợp doanh số 5 đơn hàng mô phỏng gần nhất và đề xuất đẩy mạnh dòng Hybrid.', 'Anh Tuấn', 'emp-anna', 'dept-sales', 'Sales Analysis', 'medium', 'in_progress', 82, 'Doanh số đã ghi nhận đạt 9.357 tỷ VNĐ từ 5 đơn hàng, tỷ lệ chốt đạt 40%.', JSON.stringify({ totalOrders: 5, totalRevenueVnd: 9357000000 }), '2026-12-07T10:00:00Z', now, null],
      ['task-init-4', null, 'Lên lịch bảo dưỡng định kỳ tuần này', 'Sắp xếp kỹ thuật viên cho các xe Mazda CX-5, BMW 530i và kiểm tra PDI GLC 300.', 'Chí Hiếu', 'emp-alex', 'dept-tech', 'Maintenance Scheduling', 'medium', 'pending', 20, null, null, '2026-12-08T07:30:00Z', now, null]
    ];
    const insertTask = db.prepare(`
      INSERT INTO Tasks (id, parentTaskId, title, description, assignedBy, assigneeId, departmentId, skillUsed, priority, status, progress, resultSummary, resultData, createdAt, updatedAt, completedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of tasks) insertTask.run(...t);

    const history = [
      ['task-init-1', 'emp-duy', 'Tạo nhiệm vụ', 'Anh Tuấn khởi tạo kế hoạch kinh doanh tháng 12 cho ANH TUẤN AUTO.', 15, '2026-12-01T08:00:00Z'],
      ['task-init-1', 'emp-duy', 'Thực thi Strategic Planning', 'Phân tích cơ cấu 8 dòng xe và tồn kho 52 xe từ database.', 65, '2026-12-01T08:40:00Z'],
      ['task-init-1', 'emp-duy', 'Hoàn thành nhiệm vụ', 'Hoàn tất kế hoạch doanh số tháng 12 và thông báo toàn hệ thống.', 100, '2026-12-01T09:15:00Z'],
      ['task-init-2', 'emp-ryan', 'Kiểm tra kho xe', 'Quét dữ liệu bảng CarInventory qua kỹ năng Inventory Management.', 76, '2026-12-06T14:20:00Z'],
      ['task-init-3', 'emp-anna', 'Phân tích doanh số', 'Tổng hợp dữ liệu bảng Orders và tính biên lợi nhuận tạm tính.', 82, '2026-12-07T15:10:00Z'],
      ['task-init-4', 'emp-alex', 'Tiếp nhận lịch hẹn', 'Đưa 3 xe vào hàng đợi bảo dưỡng & PDI.', 20, '2026-12-08T07:30:00Z']
    ];
    const insertHist = db.prepare(`
      INSERT INTO TaskHistory (taskId, employeeId, action, detail, progress, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const h of history) insertHist.run(...h);

    // 13. Reports
    db.prepare(`
      INSERT INTO Reports (id, title, reportType, departmentId, authorId, summary, metricsJson, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'rep-init-1',
      'Báo cáo Điều hành Khởi tạo Hệ thống ANH TUẤN AUTO',
      'executive',
      'dept-exec',
      'emp-chihieu',
      'Toàn bộ 18 khu vực phòng ban, 16 nhân viên AI với 32 kỹ năng chuyên môn và 52 xe trong kho đã sẵn sàng vận hành dưới sự chỉ đạo của Giám đốc Anh Tuấn & Phó giám đốc Chí Hiếu.',
      JSON.stringify({ employees: 16, skills: 32, rooms: 18, inventoryCars: 52, simulatedRevenueVnd: 9357000000 }),
      now
    );

    // 14. Notifications
    const notifs = [
      ['warning', 'Cảnh báo tồn kho thấp', 'Mẫu BMW 530i M Sport chỉ còn 2 xe tại Khu VIP – Tầng 1 (1 xe đã giữ chỗ).', 'Kho xe (Ryan & Trang)', 0, now],
      ['info', 'Lịch bảo dưỡng sắp tới', 'Mazda CX-5 (30K-886.99) có lịch bảo dưỡng 5.000 km vào 09:00 ngày 09/12.', 'Kỹ thuật (Alex)', 0, now],
      ['success', 'Hoàn thành chiến lược tháng 12', 'Giám đốc Anh Tuấn và Phó giám đốc Chí Hiếu đã hoàn tất phân bổ mục tiêu doanh số 25 xe.', 'Ban Giám Đốc (Anh Tuấn)', 0, now]
    ];
    const insertNotif = db.prepare(`
      INSERT INTO Notifications (level, title, message, source, isRead, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const n of notifs) insertNotif.run(...n);

    // 15. Activity Logs
    db.prepare(`
      INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Hệ thống AT AUTO', 'Khởi tạo doanh nghiệp 3D', 'Company', '1', 'Khởi tạo thành công ANH TUẤN AUTO với 18 khu vực 3D, 16 nhân viên AI và dữ liệu ô tô mẫu.', now);

    // 16. Initial Central Chat Greeting
    db.prepare(`
      INSERT INTO ChatMessages (channel, employeeId, sender, message, metadataJson, createdAt)
      VALUES ('central', 'emp-duy', 'Anh Tuấn – Giám đốc điều hành AI', ?, ?, ?)
    `).run(
      'Chào mừng bạn đến với Trung tâm Điều hành ANH TUẤN AUTO ("Dẫn đầu hành trình – Kiến tạo tương lai"). Hãy nhập yêu cầu bằng tiếng Việt (ví dụ: "Anh Tuấn, hãy lập kế hoạch kinh doanh", "Chí Hiếu, hãy điều phối vận hành", hoặc "Anna, hãy lập báo cáo doanh số"), tôi sẽ phân tích, phân công đúng nhân viên và thực thi dựa trên dữ liệu thực của doanh nghiệp.',
      JSON.stringify({ role: 'assistant' }),
      now
    );

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

/**
 * Idempotent migration for existing SQLite databases when upgrading from HIẾU TUẤN AUTO -> ANH TUẤN AUTO,
 * renaming CEO to Anh Tuấn, adding Phó giám đốc Chí Hiếu and additional staff.
 */
export function syncBrandAndStaffMigrations() {
  const now = new Date().toISOString();
  const settings = db.prepare('SELECT companyName FROM CompanySettings WHERE id = 1').get();
  const needsBrandSync = settings && settings.companyName !== 'ANH TUẤN AUTO';
  const hasChiHieu = db.prepare("SELECT id FROM Employees WHERE id = 'emp-chihieu'").get();

  if (!needsBrandSync && hasChiHieu) return;

  db.exec('BEGIN TRANSACTION;');
  try {
    // Update Brand & Settings
    db.prepare(`
      UPDATE CompanySettings
      SET companyName = 'ANH TUẤN AUTO', shortName = 'AT AUTO', updatedAt = ?
      WHERE id = 1
    `).run(now);

    // Update CEO Duy -> Anh Tuấn
    db.prepare(`
      UPDATE Employees
      SET name = 'Anh Tuấn', code = 'AT-001', role = 'Giám đốc điều hành AI',
          currentTask = 'Hoạch định chiến lược doanh số quý và điều phối các phòng ban ANH TUẤN AUTO'
      WHERE id = 'emp-duy'
    `).run();

    // Update other employee codes HT- -> AT-
    db.prepare(`UPDATE Employees SET code = REPLACE(code, 'HT-', 'AT-') WHERE code LIKE 'HT-%'`).run();

    // Update Room & Department descriptions
    db.prepare(`
      UPDATE Rooms
      SET description = REPLACE(REPLACE(REPLACE(description, 'HIẾU TUẤN AUTO', 'ANH TUẤN AUTO'), 'HT AUTO', 'AT AUTO'), 'AI Duy', 'AI Anh Tuấn')
    `).run();
    db.prepare(`
      UPDATE Rooms
      SET description = 'Văn phòng Phó giám đốc Chí Hiếu – điều hành chiến lược kinh doanh và đối tác.'
      WHERE id = 'room-03'
    `).run();
    db.prepare(`
      UPDATE Departments
      SET description = REPLACE(description, 'HIẾU TUẤN AUTO', 'ANH TUẤN AUTO')
    `).run();

    // Update text references in Tasks, Reports, ChatMessages, Notifications, Marketing, Orders, Inventory
    db.prepare(`UPDATE Tasks SET assignedBy = 'Anh Tuấn – Giám đốc điều hành AI' WHERE assignedBy LIKE '%Duy%'`).run();
    db.prepare(`UPDATE Tasks SET title = REPLACE(title, 'HIẾU TUẤN AUTO', 'ANH TUẤN AUTO'), resultSummary = REPLACE(COALESCE(resultSummary, ''), 'Duy ', 'Anh Tuấn ')`).run();
    db.prepare(`UPDATE TaskHistory SET detail = REPLACE(REPLACE(detail, 'HIẾU TUẤN AUTO', 'ANH TUẤN AUTO'), 'Duy ', 'Anh Tuấn ')`).run();
    db.prepare(`UPDATE Reports SET title = REPLACE(title, 'HIẾU TUẤN AUTO', 'ANH TUẤN AUTO'), summary = REPLACE(summary, 'HIẾU TUẤN AUTO', 'ANH TUẤN AUTO')`).run();
    db.prepare(`UPDATE Notifications SET message = REPLACE(message, 'Duy', 'Anh Tuấn'), source = REPLACE(source, 'Duy', 'Anh Tuấn')`).run();
    db.prepare(`UPDATE MarketingCampaigns SET name = REPLACE(name, 'HT AUTO', 'AT AUTO')`).run();
    db.prepare(`UPDATE CarInventory SET vinPrefix = REPLACE(vinPrefix, 'HT-', 'AT-') WHERE vinPrefix LIKE 'HT-%'`).run();
    db.prepare(`UPDATE Orders SET orderCode = REPLACE(orderCode, 'HTA-', 'ATA-') WHERE orderCode LIKE 'HTA-%'`).run();
    db.prepare(`UPDATE ChatMessages SET sender = REPLACE(sender, 'Duy', 'Anh Tuấn'), message = REPLACE(REPLACE(message, 'HIẾU TUẤN AUTO', 'ANH TUẤN AUTO'), 'Duy', 'Anh Tuấn')`).run();

    // Insert Phó giám đốc Chí Hiếu & 3 new employees if not yet added
    const newEmployees = [
      ['emp-chihieu', 'AT-013', 'Chí Hiếu', 'Phó giám đốc', 'dept-exec', 'room-03', 'Working', 'Điều hành vận hành toàn khối và phát triển đối tác chiến lược', 75, '#0EA5E9', '#0B1730', '#1C1917', 'male', 'typing', 97.8, 16, 0, 13.8, -5.0],
      ['emp-linh', 'AT-014', 'Linh', 'Lễ tân & Điều phối sảnh VIP', 'dept-sales', 'room-01', 'Online', 'Đón tiếp khách hàng showroom và sắp xếp chuyên viên tư vấn', 65, '#F472B6', '#0F2557', '#3B2314', 'female', 'walking', 95.0, 9, 0, 0, -4.2],
      ['emp-minh', 'AT-015', 'Minh', 'Chuyên viên Công nghệ thông tin', 'dept-data', 'room-14', 'Working', 'Giám sát máy chủ dữ liệu 3D và bảo mật hệ thống AT AUTO', 72, '#6366F1', '#0F172A', '#18181B', 'male', 'typing', 95.5, 10, 11.0, 4.6, 5.2],
      ['emp-trang', 'AT-016', 'Trang', 'Chuyên viên Quản lý kho xe', 'dept-ops', 'room-11', 'Working', 'Kiểm soát mã số VIN và tối ưu vị trí xe tại các bãi', 70, '#14B8A6', '#172554', '#2E1A16', 'female', 'typing', 94.6, 11, 0, 4.6, 5.2]
    ];
    const insertEmp = db.prepare(`
      INSERT OR IGNORE INTO Employees (id, code, name, role, departmentId, roomId, status, currentTask, taskProgress, avatarColor, suitColor, hairColor, gender, animationMode, performanceScore, tasksCompleted, posX, posY, posZ)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const e of newEmployees) insertEmp.run(...e);

    const newSkills = [
      ['sk-hieu-1', 'emp-chihieu', 1, 'Executive Operations', 'Executive Operations – Điều hành vận hành doanh nghiệp', 'Giám sát hoạt động liên khối, tối ưu quy trình giao xe và chất lượng dịch vụ.', 98],
      ['sk-hieu-2', 'emp-chihieu', 2, 'Partner Development', 'Partner Development – Phát triển đối tác & chiến lược', 'Mở rộng mạng lưới phân phối, đàm phán hãng xe và hoạch định tăng trưởng.', 97],
      ['sk-linh-1', 'emp-linh', 1, 'VIP Reception', 'VIP Reception – Đón tiếp khách hàng showroom', 'Chào đón, ghi nhận nhu cầu ban đầu và điều hướng khách tới phòng tư vấn.', 96],
      ['sk-linh-2', 'emp-linh', 2, 'Showroom Coordination', 'Showroom Coordination – Điều phối sảnh trưng bày', 'Sắp xếp lịch lái thử tại sảnh chính và trải nghiệm xe mẫu.', 95],
      ['sk-minh-1', 'emp-minh', 1, 'IT Infrastructure', 'IT Infrastructure – Quản trị hạ tầng số 3D', 'Duy trì API, cơ sở dữ liệu SQLite và hiệu năng hệ thống doanh nghiệp 3D.', 96],
      ['sk-minh-2', 'emp-minh', 2, 'System Security', 'System Security – An ninh và sao lưu dữ liệu', 'Giám sát nhật ký hoạt động, bảo toàn dữ liệu khách hàng và đơn hàng.', 95],
      ['sk-trang-1', 'emp-trang', 1, 'VIN Tracking', 'VIN Tracking – Quản lý định danh VIN & lô xe', 'Theo dõi tình trạng từng mã VIN nhập kho và xe đã giữ chỗ.', 95],
      ['sk-trang-2', 'emp-trang', 2, 'Stock Optimization', 'Stock Optimization – Tối ưu phân bổ kho bãi', 'Phân bổ xe giữa các bãi trưng bày và đề xuất nhập bổ sung kịp thời.', 94]
    ];
    const insertSkill = db.prepare(`
      INSERT OR IGNORE INTO EmployeeSkills (id, employeeId, skillOrder, skillCode, skillName, description, proficiency)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of newSkills) insertSkill.run(...s);

    db.prepare(`
      INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
      VALUES ('Hệ thống AT AUTO', 'Cập nhật thương hiệu & nhân sự', 'Company', '1', 'Đổi tên thành ANH TUẤN AUTO; Giám đốc: Anh Tuấn; Phó giám đốc: Chí Hiếu; bổ sung nhân sự mới.', ?)
    `).run(now);

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

/**
 * Idempotently seeds Smart Enterprise modules (Meetings, Garage Service Center,
 * Parts, FinanceTransactions, DepartmentNotes, TestDriveBookings) without
 * modifying or deleting any existing records.
 */
export function seedEnterpriseModulesIfEmpty() {
  const now = new Date().toISOString();

  if (db.prepare('SELECT COUNT(*) AS cnt FROM Meetings').get().cnt === 0) {
    const insertMeeting = db.prepare(`
      INSERT INTO Meetings (id, title, meetingType, departmentId, organizerId, scheduledAt, status, agenda, notes, minutes, aiSummary, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertMeeting.run(
      'mtg-01',
      'Họp chiến lược doanh số Quý 4 toàn công ty',
      'company',
      'dept-exec',
      'emp-duy',
      '2026-12-22 14:00',
      'scheduled',
      '1. Rà soát doanh số showroom\n2. Đẩy mạnh bàn giao dòng xe SUV điện & Hybrid\n3. Tối ưu công suất Tòa nhà Gara Service Center',
      'Tập trung kiểm tra tồn kho BMW 530i và Mercedes-Benz GLC 300. Cần tăng ngân sách quảng cáo sự kiện lái thử cuối tuần.',
      'Thống nhất chỉ tiêu 28 xe/tháng cho tháng 12. Phòng Kinh doanh và Marketing phối hợp triển khai gói ưu đãi doanh nhân.',
      'Tóm tắt điều hành: Ưu tiên chốt các đơn đặt cọc Mercedes-Benz GLC & VinFast VF 8; tăng cường kiểm tra PDI tại Gara riêng biệt.',
      now
    );
    insertMeeting.run(
      'mtg-02',
      'Họp giao ban Khối Kinh Doanh & Showroom',
      'department',
      'dept-sales',
      'emp-anna',
      '2026-12-23 09:00',
      'completed',
      'Cập nhật tình trạng khách hàng VIP và tiến độ các đơn hàng ATA-2026.',
      'Khách hàng Nguyễn Minh Hoàng đã đặt cọc GLC 300, dự kiến bàn giao trong tuần.',
      'Phân công David theo dõi khách lái thử VF 8 và Linh bố trí lịch tiếp đón tại sảnh VIP.',
      'Biên bản hoàn tất: 5 đơn hàng đang xử lý với tổng giá trị > 9 tỷ VNĐ.',
      now
    );

    const insertPart = db.prepare(`
      INSERT INTO MeetingParticipants (meetingId, employeeId, attendance, note)
      VALUES (?, ?, ?, ?)
    `);
    for (const empId of ['emp-duy', 'emp-chihieu', 'emp-anna', 'emp-emma', 'emp-ryan', 'emp-alex']) {
      insertPart.run('mtg-01', empId, 'present', '');
    }
    for (const empId of ['emp-anna', 'emp-david', 'emp-linh']) {
      insertPart.run('mtg-02', empId, 'present', '');
    }

    db.prepare(`
      INSERT INTO MeetingActionItems (id, meetingId, title, assigneeId, taskId, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('act-01', 'mtg-01', 'Rà soát lịch bàn giao lô xe Mercedes-Benz GLC 300', 'emp-ryan', null, 'pending', now);
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM GarageServiceOrders').get().cnt === 0) {
    const insertSrv = db.prepare(`
      INSERT INTO GarageServiceOrders (id, orderCode, customerId, carModel, plateNumber, vin, bayName, zoneType, initialCondition, workItemsJson, technicianId, status, progress, estimatedCostVnd, finalCostVnd, invoiceCreated, scheduledDate, updatedAt, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const orders = [
      ['srv-01', 'GR-2026-001', 'cus-01', 'Mercedes-Benz GLC 300', '30L-555.68', 'W1N2546471F109211', 'Khoang tiếp nhận 1', 'reception', 'Kiểm tra PDI trước bàn giao xe mới, bề mặt sơn nguyên vẹn.', JSON.stringify(['Kiểm tra 42 hạng mục PDI', 'Phủ ceramic bảo vệ sơn']), 'emp-alex', 'Đang kiểm tra', 45, 3500000, 0, 0, '2026-12-22 09:00'],
      ['srv-02', 'GR-2026-002', 'cus-03', 'BMW 530i M Sport', '43A-668.88', 'WBA53BH08MWX11022', 'Khoang sửa chữa 1', 'repair', 'Rung nhẹ vô-lăng ở tốc độ 90 km/h, báo lỗi cảm biến áp suất lốp.', JSON.stringify(['Cân bằng động 4 bánh', 'Thay cảm biến TPMS', 'Cập nhật phần mềm iDrive']), 'emp-alex', 'Đang sửa chữa', 65, 8900000, 0, 0, '2026-12-22 10:30'],
      ['srv-03', 'GR-2026-003', 'cus-05', 'Mazda CX-5 Signature', '30K-886.99', 'JM3KFBDM9N0552100', 'Khoang bảo dưỡng 1', 'maintenance', 'Bảo dưỡng định kỳ 5.000 km, dầu máy sẫm màu.', JSON.stringify(['Thay dầu tổng hợp 5W-30', 'Thay lọc dầu', 'Vệ sinh lọc gió điều hòa']), 'emp-alex', 'Đang bảo dưỡng', 80, 2450000, 0, 0, '2026-12-22 11:00'],
      ['srv-04', 'GR-2026-004', 'cus-02', 'VinFast VF 8', '51K-912.34', 'RLLV8A291PH004812', 'Khoang chăm sóc xe', 'detailing', 'Khách yêu cầu rửa xe khoang máy, vệ sinh nội thất da và phủ nano kính.', JSON.stringify(['Rửa xe chi tiết', 'Dưỡng da ghế Nappa', 'Phủ nano kính lái']), 'emp-alex', 'Đang chăm sóc xe', 75, 3200000, 0, 0, '2026-12-22 13:00'],
      ['srv-05', 'GR-2026-005', 'cus-04', 'Toyota Camry 2.5HEV', '15A-772.18', 'JTNBA3HKX03018744', 'Khoang kiểm tra tổng quát', 'inspection', 'Kiểm tra hệ thống pin Hybrid và phanh tái tạo.', JSON.stringify(['Chẩn đoán OBD-II Hybrid', 'Kiểm tra má phanh trước/sau']), 'emp-alex', 'Chờ duyệt báo giá', 30, 4600000, 0, 0, '2026-12-22 14:30'],
      ['srv-06', 'GR-2026-006', 'cus-06', 'Hyundai Santa Fe', '61A-345.90', 'KMHS581DDNU449102', 'Khoang bàn giao xe', 'handover', 'Hoàn thành bảo dưỡng 20.000 km, đã kiểm tra cuối đạt chuẩn.', JSON.stringify(['Bảo dưỡng cấp 20.000 km', 'Rửa xe bàn giao']), 'emp-alex', 'Hoàn thành', 100, 5100000, 5100000, 0, '2026-12-21 16:00']
    ];
    for (const o of orders) insertSrv.run(...o, now, now);
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM GarageParts').get().cnt === 0) {
    const insertPart = db.prepare(`
      INSERT INTO GarageParts (id, partCode, name, category, quantity, minStock, unitPriceVnd, supplier, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const parts = [
      ['pt-01', 'OIL-5W30', 'Dầu động cơ tổng hợp Castrol 5W-30 (4L)', 'Dầu nhớt', 42, 10, 890000, 'Castrol Việt Nam'],
      ['pt-02', 'FLT-OIL-01', 'Lọc dầu động cơ chính hãng', 'Lọc & Bảo dưỡng', 68, 15, 320000, 'Bosch Auto'],
      ['pt-03', 'BRK-PAD-F', 'Bộ má phanh trước gốm cao cấp', 'Hệ thống phanh', 14, 6, 2450000, 'Brembo Asia'],
      ['pt-04', 'TPMS-SENS', 'Cảm biến áp suất lốp TPMS', 'Điện & Cảm biến', 4, 8, 1650000, 'BMW Genuine Parts'],
      ['pt-05', 'FLT-AIR-AC', 'Lọc gió điều hòa than hoạt tính', 'Điều hòa', 29, 10, 480000, 'Denso Vietnam'],
      ['pt-06', 'BAT-AGM-90', 'Ắc quy AGM 12V-90Ah Start/Stop', 'Điện & Ắc quy', 7, 5, 5800000, 'Varta Germany'],
      ['pt-07', 'CER-9H-SET', 'Bộ dung dịch phủ Ceramic 9H', 'Chăm sóc xe', 16, 6, 1900000, 'Gyeon Quartz'],
      ['pt-08', 'SPK-IRD-4', 'Bộ bugi Iridium hiệu suất cao (4 chiếc)', 'Động cơ', 22, 8, 1120000, 'NGK Spark']
    ];
    for (const p of parts) insertPart.run(...p, now);
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM FinanceTransactions').get().cnt === 0) {
    const insertTx = db.prepare(`
      INSERT INTO FinanceTransactions (id, txCode, txType, category, departmentId, amountVnd, referenceType, referenceId, description, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertTx.run('tx-01', 'TC-2026-001', 'income', 'Doanh thu bán xe', 'dept-sales', 2949000000, 'Order', 'ord-01', 'Thanh toán hợp đồng ATA-2026-001 (BMW 530i M Sport)', now);
    insertTx.run('tx-02', 'TC-2026-002', 'income', 'Doanh thu bán xe', 'dept-sales', 850000000, 'Order', 'ord-02', 'Thanh toán hợp đồng ATA-2026-002 (Mazda CX-5)', now);
    insertTx.run('tx-03', 'TC-2026-003', 'deposit', 'Tiền đặt cọc xe', 'dept-sales', 200000000, 'Order', 'ord-03', 'Đặt cọc giữ xe Mercedes-Benz GLC 300 (ATA-2026-003)', now);
    insertTx.run('tx-04', 'TC-2026-004', 'expense', 'Chi phí Marketing', 'dept-mkt', 185000000, 'Marketing', 'cmp-02', 'Ngân sách chạy quảng cáo Google & LinkedIn Q4', now);
    insertTx.run('tx-05', 'TC-2026-005', 'expense', 'Vận hành & Phụ tùng Gara', 'dept-tech', 68000000, 'Garage', 'pt-01', 'Nhập bổ sung dầu động cơ, lọc dầu và má phanh quý 4', now);
    insertTx.run('tx-06', 'TC-2026-006', 'payroll', 'Lương & Thưởng nhân sự', 'dept-hr', 310000000, 'HR', 'dept-hr', 'Chi trả lương tháng hiện tại cho khối nhân sự', now);
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM DepartmentNotes').get().cnt === 0) {
    const insertNote = db.prepare(`
      INSERT INTO DepartmentNotes (id, roomId, departmentId, authorName, noteType, title, content, status, metadataJson, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertNote.run('dn-01', 'room-02', 'dept-exec', 'Anh Tuấn', 'approval', 'Đề xuất tăng ngân sách sự kiện lái thử cuối tuần', 'Phòng Marketing đề xuất bổ sung 50 triệu VNĐ cho trải nghiệm VF 9 & GLC 300.', 'pending', '{}', now);
    insertNote.run('dn-02', 'room-06', 'dept-mkt', 'Emma', 'social', 'Video giới thiệu Mercedes-Benz GLC 300 4MATIC', 'Lên lịch đăng Reels Facebook & TikTok lúc 19:00 thứ Sáu.', 'scheduled', JSON.stringify({ channel: 'TikTok & Facebook' }), now);
    insertNote.run('dn-03', 'room-07', 'dept-cs', 'Kevin', 'ticket', 'Nhắc lịch bảo dưỡng 5.000 km khách Vũ Ngọc Mai', 'Xe Mazda CX-5 (30K-886.99) đã đặt lịch tại Tòa nhà Gara.', 'open', '{}', now);
    insertNote.run('dn-04', 'room-10', 'dept-hr', 'Sophia', 'schedule', 'Ca trực Showroom & Gara cuối tuần', 'Sắp xếp 2 ca sáng/chiều cho đội tư vấn bán hàng và kỹ thuật viên.', 'active', '{}', now);
    insertNote.run('dn-05', 'room-14', 'dept-data', 'Minh', 'asset', 'Máy chủ SQLite Enterprise & Hệ thống 3D WebGL', 'Uptime 99.98%, API port 3001 phản hồi < 15ms.', 'healthy', '{}', now);
    insertNote.run('dn-06', 'room-14', 'dept-data', 'Minh', 'asset', 'Hệ thống Camera AI & Màn hình LED Showroom', 'Toàn bộ 14 màn hình thông số xe hoạt động ổn định.', 'healthy', '{}', now);
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM TestDriveBookings').get().cnt === 0) {
    const insertBk = db.prepare(`
      INSERT INTO TestDriveBookings (id, customerName, phone, carId, carName, bookingType, preferredDate, assignedEmployeeId, status, notes, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertBk.run('bk-01', 'Hoàng Đức Anh', '0915 222 889', 'car-glc', 'Mercedes-Benz GLC 300', 'test_drive', '2026-12-23 10:00', 'emp-david', 'Đã xác nhận', 'Khách muốn lái thử tuyến đường đại lộ.', now);
    insertBk.run('bk-02', 'Nguyễn Thu Hà', '0904 778 123', 'car-vf8', 'VinFast VF 8', 'consultation', '2026-12-23 15:00', 'emp-anna', 'Chờ xác nhận', 'Tư vấn gói trả góp 0% trong 12 tháng.', now);
  }

  // Ensure Mega Showroom has 22 diverse luxury models connected to real Cars table
  const extraCars = [
    ['car-merc-s', 'Mercedes-Benz', 'S-Class', 'S450 4MATIC Luxury', 'Sedan Hạng Sang', 2026, 'Mild-Hybrid', 367, 5, '9G-TRONIC 9 cấp', 5199000000, 4650000000, 'Đen Obsidian', '#0F172A', 'Đèn Digital Light, ghế thương gia ngả 43.5°, âm thanh Burmester 4D.', 1],
    ['car-bmw-x5', 'BMW', 'X5', 'xDrive40i M Sport', 'SUV Hạng Sang', 2026, 'Mild-Hybrid', 381, 5, 'Steptronic 8 cấp', 4159000000, 3720000000, 'Trắng Ngọc Trai', '#F1F5F9', 'Động cơ I6 3.0L TwinPower Turbo, treo khí nén thích ứng 2 trục.', 1],
    ['car-porsche-911', 'Porsche', '911 Carrera', 'GT Showcase Edition', 'Xe Thể Thao', 2026, 'Xăng Twin-Turbo', 394, 4, 'PDK 8 cấp', 8870000000, 7950000000, 'Đỏ Racing', '#DC2626', 'Tăng tốc 0-100 km/h 3.9s, gói Sport Chrono, ống xả thể thao.', 1],
    ['car-lexus-rx', 'Lexus', 'RX 350', 'Luxury AWD', 'SUV Hạng Sang', 2026, 'Xăng Turbo', 275, 5, 'Tự động 8 cấp', 4330000000, 3890000000, 'Xanh Ngọc Đậm', '#0F766E', 'Nội thất da Semi-Aniline, Lexus Safety System+ 3.0, loa Mark Levinson.', 1],
    ['car-audi-q5', 'Audi', 'Q5', '45 TFSI Quattro S Line', 'SUV Cỡ Trung', 2026, 'Mild-Hybrid', 245, 5, 'S tronic 7 cấp', 2590000000, 2320000000, 'Xám Daytona', '#475569', 'Hệ dẫn động Quattro danh tiếng, đèn Matrix LED, âm thanh Bang & Olufsen.', 0],
    ['car-fortuner', 'Toyota', 'Fortuner', 'Legender 4x4 AT', 'SUV 7 Chỗ', 2026, 'Dầu Turbo', 201, 7, 'Tự động 6 cấp', 1350000000, 1210000000, 'Đỏ Đô Ánh Kim', '#7F1D1D', 'Khung gầm rời bền bỉ, camera 360°, đá cốp rảnh tay.', 0],
    ['car-merc-e', 'Mercedes-Benz', 'E-Class', 'E300 AMG Line', 'Sedan Doanh Nhân', 2026, 'Mild-Hybrid', 258, 5, '9G-TRONIC 9 cấp', 3209000000, 2860000000, 'Bạc Mojave', '#CBD5E1', 'Màn hình MBUX Superscreen, đèn viền 64 màu, âm thanh Burmester 4D.', 1],
    ['car-merc-gle', 'Mercedes-Benz', 'GLE 450', '4MATIC Exclusive', 'SUV Hạng Sang', 2026, 'Mild-Hybrid', 381, 7, '9G-TRONIC 9 cấp', 4669000000, 4180000000, 'Xanh Emerald', '#065F46', 'Treo khí nén AIRMATIC, ghế thông gió sưởi, cửa sổ trời Panorama.', 1],
    ['car-bmw-7', 'BMW', '7 Series', '740i Pure Excellence', 'Sedan Đỉnh Cao', 2026, 'Mild-Hybrid', 381, 5, 'Steptronic 8 cấp', 6599000000, 5920000000, 'Đen Sapphire', '#111827', 'Màn hình rạp hát 31.3 inch phía sau, cửa đóng mở tự động.', 1],
    ['car-bmw-xm', 'BMW', 'XM', 'V8 M Hybrid', 'SUV Hiệu Suất Cao', 2026, 'Plug-in Hybrid', 653, 5, 'M Steptronic 8 cấp', 10999000000, 9850000000, 'Xanh Navy Đậm', '#0B1F3A', 'Động cơ V8 Hybrid 653 mã lực, nội thất da Merino Vintage.', 1],
    ['car-porsche-cayenne', 'Porsche', 'Cayenne', 'Coupe S AWD', 'SUV Thể Thao', 2026, 'Xăng V8 Turbo', 474, 5, 'Tiptronic 8 cấp', 6850000000, 6120000000, 'Bạc Dolomite', '#94A3B8', 'Phanh gốm carbon, treo chủ động PASM, gói thể thao SportDesign.', 1],
    ['car-porsche-taycan', 'Porsche', 'Taycan', '4S Electric Fastback', 'EV Thể Thao', 2026, 'Điện (EV)', 571, 4, 'Tự động 2 cấp', 5720000000, 5120000000, 'Trắng Carrara', '#F8FAFC', 'Sạc siêu nhanh 800V, tăng tốc 0-100 km/h 3.7s.', 1],
    ['car-lexus-lx', 'Lexus', 'LX 600', 'VIP 4 Chỗ', 'SUV Siêu Sang', 2026, 'Xăng V6 Twin-Turbo', 409, 4, 'Tự động 10 cấp', 9610000000, 8650000000, 'Đen Sonic', '#090D16', 'Khoang thương gia VIP 2 ghế sau, treo thủy lực AHC.', 1],
    ['car-audi-rs7', 'Audi', 'RS7', 'Sportback Performance', 'Coupe 4 Cửa', 2026, 'Xăng V8 Twin-Turbo', 630, 5, 'Tiptronic 8 cấp', 7250000000, 6500000000, 'Xám Nardo', '#64748B', 'Hệ dẫn động Quattro Sport, tăng tốc 0-100 km/h 3.4s.', 1]
  ];
  const insertCar = db.prepare(`
    INSERT OR IGNORE INTO Cars (id, brand, model, variant, category, year, fuelType, powerHp, seats, transmission, priceVnd, costVnd, color, hexColor, specs, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertInv = db.prepare(`
    INSERT OR IGNORE INTO CarInventory (id, carId, vinPrefix, warehouseZone, quantity, reserved, status, lastUpdated)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of extraCars) {
    const info = insertCar.run(...c);
    if (info.changes > 0) {
      insertInv.run(`inv-${c[0]}`, c[0], `AT-${c[1].slice(0, 3).toUpperCase()}-2026`, 'Khu Showroom Flagship', 4, 1, 'Sẵn sàng giao', now);
    }
  }
}
