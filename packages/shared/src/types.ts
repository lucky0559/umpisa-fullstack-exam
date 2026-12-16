import type {
  ExpenseCategory,
  LeaveType,
  NotificationType,
  RequestStatus,
  RequestType,
  Role,
  StepStatus,
} from './constants';

export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: Role;
  department: string;
}

export interface ApprovalStepDto {
  level: number;
  status: StepStatus;
  approver: { id: string; name: string };
  comment: string | null;
  decidedAt: string | null;
}

export interface RequestSummary {
  id: string;
  reference: string; // "REQ-0042"
  type: RequestType;
  status: RequestStatus;
  title: string;
  requester: { id: string; name: string };
  leaveType: LeaveType | null;
  startDate: string | null;
  endDate: string | null;
  days: number | null;
  expenseCategory: ExpenseCategory | null;
  amount: string | null;
  currentLevel: number;
  totalLevels: number;
  createdAt: string;
}

export interface RequestDetail extends RequestSummary {
  reason: string;
  steps: ApprovalStepDto[];
  decidedAt: string | null;
  canCancel: boolean;
  canDecide: boolean;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  requestId: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  myPending: number;
  myApproved: number;
  myRejected: number;
  awaitingMyAction: number;
  recent: RequestSummary[];
}

export interface AnalyticsOverview {
  byStatus: Record<RequestStatus, number>;
  byType: Record<RequestType, number>;
  approvedExpenseTotal: string;
  avgDecisionHours: number | null;
  monthly: { month: string; submitted: number; approved: number }[];
}

export interface ApiErrorBody {
  statusCode: number;
  message: string;
  errors?: { path: string; message: string }[];
}
export interface PageViewStats {
  byPath: { path: string; views: number; uniqueUsers: number }[];
  daily: { date: string; views: number }[];
}
