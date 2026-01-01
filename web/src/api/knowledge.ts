import api from './axios';

export interface KnowledgePoint {
  id: number;
  title: string;
  description: string;
  category: string;
  difficulty: number;
  status: number;
  original_content: string;
  created_at: string;
  updated_at: string;
  total_reviews: number;
  completed_reviews: number;
}

export interface CreateKnowledgeData {
  title: string;
  description?: string;
  category?: string;
  difficulty?: number;
  original_content?: string;
}

export const knowledgeAPI = {
  list: (params?: { category?: string; status?: number; page?: number }) =>
    api.get<{knowledge: KnowledgePoint[], total: number}>('/api/knowledge', { params }),
  get: (id: number) => api.get<KnowledgePoint>(`/api/knowledge/${id}`),
  create: (data: CreateKnowledgeData) => api.post('/api/knowledge', data),
  update: (id: number, data: Partial<CreateKnowledgeData>) => api.put(`/api/knowledge/${id}`, data),
  delete: (id: number) => api.delete(`/api/knowledge/${id}`),
  getStats: () => api.get('/api/knowledge/stats'),
  getCategories: () => api.get<string[]>('/api/knowledge/categories'),
};
