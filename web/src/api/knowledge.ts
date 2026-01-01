import api from './axios';

export interface Material {
  id: number;
  knowledge_point_id: number;
  material_type: string;
  file_path?: string;
  file_name?: string;
  file_size?: number;
  mime_type?: string;
  url?: string;
  text_content?: string;
  created_at: string;
}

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
  materials?: Material[];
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
  deleteMaterial: (materialId: number) => api.delete(`/api/materials/${materialId}`),
};
