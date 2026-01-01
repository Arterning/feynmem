import api from './axios';

export interface ReviewSchedule {
  id: number;
  knowledge_point_id: number;
  user_id: number;
  review_round: number;
  scheduled_at: string;
  status: number;
  completed_at?: string;
  created_at: string;
  updated_at: string;
  KnowledgePoint?: {
    id: number;
    title: string;
    category: string;
    difficulty: number;
  };
}

export const reviewAPI = {
  // 获取知识点的复习计划
  getSchedulesByKnowledge: (knowledgeId: number) =>
    api.get<{ schedules: ReviewSchedule[] }>(`/api/knowledge/${knowledgeId}/schedules`),

  // 获取即将到来的复习计划
  getUpcoming: (limit?: number) =>
    api.get<{ schedules: ReviewSchedule[] }>('/api/review/upcoming', {
      params: { limit }
    }),

  // 获取已到期的复习计划
  getDue: () =>
    api.get<{ schedules: ReviewSchedule[] }>('/api/review/due'),

  // 获取复习统计
  getStats: () =>
    api.get<{
      total: number;
      pending: number;
      completed: number;
      due: number;
    }>('/api/review/stats'),

  // 完成复习
  complete: (scheduleId: number) =>
    api.post(`/api/review/${scheduleId}/complete`),

  // 跳过复习
  skip: (scheduleId: number) =>
    api.post(`/api/review/${scheduleId}/skip`),

  // 延期复习
  delay: (scheduleId: number, delayMinutes: number) =>
    api.post(`/api/review/${scheduleId}/delay`, { delay_minutes: delayMinutes }),
};

// 复习状态
export const ReviewStatus = {
  PENDING: 0,
  COMPLETED: 1,
  SKIPPED: 2,
  DELAYED: 3,
};

export const getStatusText = (status: number) => {
  switch (status) {
    case ReviewStatus.PENDING: return '待复习';
    case ReviewStatus.COMPLETED: return '已完成';
    case ReviewStatus.SKIPPED: return '已跳过';
    case ReviewStatus.DELAYED: return '已延期';
    default: return '未知';
  }
};

export const getStatusColor = (status: number) => {
  switch (status) {
    case ReviewStatus.PENDING: return 'bg-yellow-100 text-yellow-800';
    case ReviewStatus.COMPLETED: return 'bg-green-100 text-green-800';
    case ReviewStatus.SKIPPED: return 'bg-gray-100 text-gray-800';
    case ReviewStatus.DELAYED: return 'bg-blue-100 text-blue-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};
