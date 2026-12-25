async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Lỗi kết nối API');
  }
  return res.json();
}

export function formatVnd(amount: number | undefined | null): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount || 0)) + ' ₫';
}

export function formatBillionVnd(amount: number | undefined | null): string {
  const b = (amount || 0) / 1_000_000_000;
  return b >= 1 ? `${b.toFixed(2)} tỷ ₫` : formatVnd(amount);
}

export const api = {
  getDashboard: () => request<import('./types').DashboardData>('/api/dashboard'),
  getRooms: () => request<import('./types').Room[]>('/api/rooms'),
  getDepartments: () => request<import('./types').Department[]>('/api/departments'),
  getEmployees: () => request<import('./types').Employee[]>('/api/employees'),
  createEmployee: (payload: Record<string, unknown>) =>
    request<import('./types').Employee>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getEmployeeDetail: (id: string) =>
    request<
      import('./types').Employee & {
        tasks: import('./types').Task[];
        history: import('./types').TaskHistoryItem[];
        chat: import('./types').ChatMessage[];
      }
    >(`/api/employees/${id}`),
  updateEmployeeStatus: (id: string, status: string, animationMode?: string) =>
    request<import('./types').Employee>(`/api/employees/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, animationMode })
    }),
  chatWithEmployee: (id: string, message: string) =>
    request<{ reply: string; data: unknown; chat: import('./types').ChatMessage[] }>(`/api/employees/${id}/chat`, {
      method: 'POST',
      body: JSON.stringify({ message })
    }),
  getCentralChat: () => request<import('./types').ChatMessage[]>('/api/ai/chat'),
  dispatchAiCommand: (prompt: string) =>
    request<{ analysis: string; tasks: Array<{ taskId: string; empId: string; empName: string; role: string; title: string }> }>(
      '/api/ai/dispatch',
      { method: 'POST', body: JSON.stringify({ prompt }) }
    ),
  getTasks: () => request<import('./types').Task[]>('/api/tasks'),
  createTask: (payload: { title: string; description?: string; assigneeId: string; priority?: string }) =>
    request<import('./types').Task>('/api/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  executeTask: (id: string) => request<import('./types').Task>(`/api/tasks/${id}/execute`, { method: 'POST' }),
  getTaskHistory: (id: string) => request<import('./types').TaskHistoryItem[]>(`/api/tasks/${id}/history`),
  getCars: () => request<import('./types').Car[]>('/api/cars'),
  createCar: (payload: Record<string, unknown>) =>
    request<{ id: string }>('/api/cars', { method: 'POST', body: JSON.stringify(payload) }),
  updateInventory: (id: string, payload: { quantity?: number; reserved?: number; warehouseZone?: string }) =>
    request('/api/inventory/' + id, { method: 'PATCH', body: JSON.stringify(payload) }),
  getCustomers: () => request<import('./types').Customer[]>('/api/customers'),
  createCustomer: (payload: Record<string, unknown>) =>
    request<import('./types').Customer>('/api/customers', { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: () => request<import('./types').Order[]>('/api/orders'),
  createOrder: (payload: Record<string, unknown>) =>
    request<import('./types').Order>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getMaintenance: () => request<import('./types').MaintenanceSchedule[]>('/api/maintenance'),
  createMaintenance: (payload: Record<string, unknown>) =>
    request<import('./types').MaintenanceSchedule>('/api/maintenance', { method: 'POST', body: JSON.stringify(payload) }),
  getMarketing: () => request<import('./types').MarketingCampaign[]>('/api/marketing'),
  createMarketing: (payload: Record<string, unknown>) =>
    request<import('./types').MarketingCampaign>('/api/marketing', { method: 'POST', body: JSON.stringify(payload) }),
  getReports: () => request<import('./types').Report[]>('/api/reports'),
  getLogs: () => request<import('./types').ActivityLog[]>('/api/logs'),
  getNotifications: () => request<import('./types').NotificationItem[]>('/api/notifications'),
  markNotificationsRead: () => request('/api/notifications/read-all', { method: 'PATCH' }),
  getSettings: () => request<Record<string, unknown>>('/api/settings'),
  updateSettings: (payload: Record<string, unknown>) =>
    request('/api/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
  updateOrderStatus: (id: string, status: string) =>
    request<import('./types').Order>(`/api/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Smart Room Workspaces & Notes
  getRoomWorkspace: (roomId: string) =>
    request<import('./types').RoomWorkspaceData>(`/api/rooms/${roomId}/workspace`),
  createDepartmentNote: (payload: Record<string, unknown>) =>
    request<import('./types').DepartmentNote>('/api/department-notes', { method: 'POST', body: JSON.stringify(payload) }),
  updateDepartmentNote: (id: string, payload: Record<string, unknown>) =>
    request<import('./types').DepartmentNote>(`/api/department-notes/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteDepartmentNote: (id: string) =>
    request<{ ok: boolean }>(`/api/department-notes/${id}`, { method: 'DELETE' }),

  // Smart Meeting Room
  getMeetings: () => request<import('./types').Meeting[]>('/api/meetings'),
  createMeeting: (payload: Record<string, unknown>) =>
    request<import('./types').Meeting>('/api/meetings', { method: 'POST', body: JSON.stringify(payload) }),
  updateMeeting: (id: string, payload: Record<string, unknown>) =>
    request<import('./types').Meeting>(`/api/meetings/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  updateAttendance: (meetingId: string, employeeId: string, attendance: 'invited' | 'present' | 'absent') =>
    request<import('./types').Meeting>(`/api/meetings/${meetingId}/attendance`, {
      method: 'PATCH',
      body: JSON.stringify({ employeeId, attendance })
    }),
  createMeetingActionItem: (meetingId: string, title: string, assigneeId: string) =>
    request<import('./types').Meeting>(`/api/meetings/${meetingId}/action-items`, {
      method: 'POST',
      body: JSON.stringify({ title, assigneeId })
    }),
  summarizeMeeting: (meetingId: string) =>
    request<{ aiSummary: string; meeting: import('./types').Meeting }>(`/api/meetings/${meetingId}/ai-summarize`, {
      method: 'POST'
    }),
  startCompanyMeeting: () =>
    request<{ meeting: import('./types').Meeting; summonedCount: number }>('/api/meetings/company/start', {
      method: 'POST'
    }),
  endCompanyMeeting: (meetingId: string, notes?: string, minutes?: string) =>
    request<{ ok: boolean; meeting: import('./types').Meeting }>(`/api/meetings/${meetingId}/end`, {
      method: 'POST',
      body: JSON.stringify({ notes, minutes })
    }),
  requestDepartmentReport: (meetingId: string, payload: { employeeId?: string; deptKey?: string }) =>
    request<{ employee: import('./types').Employee | null; code: string; report: string }>(
      `/api/meetings/${meetingId}/department-report`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  // Separate Garage / Service Center
  getGarageOrders: () => request<import('./types').GarageServiceOrder[]>('/api/garage/orders'),
  createGarageOrder: (payload: Record<string, unknown>) =>
    request<import('./types').GarageServiceOrder>('/api/garage/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateGarageOrder: (id: string, payload: Record<string, unknown>) =>
    request<import('./types').GarageServiceOrder>(`/api/garage/orders/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  createGarageInvoice: (id: string, finalCostVnd?: number) =>
    request<{ ok: boolean; txCode: string; amount: number }>(`/api/garage/orders/${id}/invoice`, {
      method: 'POST',
      body: JSON.stringify({ finalCostVnd })
    }),
  getGarageParts: () => request<import('./types').GaragePart[]>('/api/garage/parts'),
  createGaragePart: (payload: Record<string, unknown>) =>
    request<import('./types').GaragePart>('/api/garage/parts', { method: 'POST', body: JSON.stringify(payload) }),
  updateGaragePartQty: (id: string, quantity: number) =>
    request<import('./types').GaragePart>(`/api/garage/parts/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),

  // Finance & Accounting
  getFinanceTransactions: () => request<import('./types').FinanceTransaction[]>('/api/finance/transactions'),
  getFinanceSummary: () => request<import('./types').FinanceSummary>('/api/finance/summary'),
  createFinanceTransaction: (payload: Record<string, unknown>) =>
    request<import('./types').FinanceTransaction>('/api/finance/transactions', { method: 'POST', body: JSON.stringify(payload) }),

  // Showroom Bookings
  getBookings: () => request<import('./types').TestDriveBooking[]>('/api/bookings'),
  createBooking: (payload: Record<string, unknown>) =>
    request<import('./types').TestDriveBooking>('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  updateBookingStatus: (id: string, status: string) =>
    request<import('./types').TestDriveBooking>(`/api/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Voice AI
  sendVoiceCommand: (transcript: string) =>
    request<import('./types').VoiceCommandResponse>('/api/voice/command', {
      method: 'POST',
      body: JSON.stringify({ transcript })
    })
};
