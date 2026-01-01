import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { knowledgeAPI, type KnowledgePoint } from '../api/knowledge';
import { authAPI } from '../api/auth';
import { reviewAPI } from '../api/review';

export default function KnowledgeList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [nickname, setNickname] = useState('');
  const [knowledge, setKnowledge] = useState<KnowledgePoint[]>([]);
  const [stats, setStats] = useState<any>({});
  const [categories, setCategories] = useState<string[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const category = searchParams.get('category') || '';
  const status = searchParams.get('status') || '';

  useEffect(() => {
    fetchData();
  }, [category, status]);

  const fetchData = async () => {
    try {
      const [user, kpData, statsData, categoriesData, reviewStats] = await Promise.all([
        authAPI.getCurrentUser(),
        knowledgeAPI.list({ category: category || undefined, status: status ? parseInt(status) : undefined }),
        knowledgeAPI.getStats(),
        knowledgeAPI.getCategories(),
        reviewAPI.getStats(),
      ]);
      setNickname((user as any).nickname || (user as any).username);
      setKnowledge((kpData as any).knowledge || []);
      setStats(statsData);
      setCategories((categoriesData as any) || []);
      setDueCount((reviewStats as any).due || 0);
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个知识点吗？此操作无法撤销。')) return;

    try {
      await knowledgeAPI.delete(id);
      fetchData();
    } catch (error) {
      alert('删除失败，请稍后重试');
    }
  };

  const handleFilterChange = (type: 'category' | 'status', value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(type, value);
    } else {
      params.delete(type);
    }
    setSearchParams(params);
  };

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
      <Navbar nickname={nickname} dueCount={dueCount} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">知识点管理</h2>
            <p className="text-gray-600 mt-1">管理你的所有学习内容</p>
          </div>
          <Link
            to="/knowledge/create"
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            添加知识点
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-indigo-500">
            <div className="text-sm text-gray-600">总计</div>
            <div className="text-2xl font-bold text-gray-900">{stats.total || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-yellow-500">
            <div className="text-sm text-gray-600">学习中</div>
            <div className="text-2xl font-bold text-gray-900">{stats.learning || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-green-500">
            <div className="text-sm text-gray-600">已掌握</div>
            <div className="text-2xl font-bold text-gray-900">{stats.mastered || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-red-500">
            <div className="text-sm text-gray-600">需加强</div>
            <div className="text-2xl font-bold text-gray-900">{stats.need_review || 0}</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">分类</label>
              <select
                value={category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="w-full rounded-lg border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">全部分类</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
              <select
                value={status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full rounded-lg border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">全部状态</option>
                <option value="1">学习中</option>
                <option value="2">已掌握</option>
                <option value="3">需加强</option>
              </select>
            </div>
          </div>
        </div>

        {/* Knowledge List */}
        <div className="bg-white rounded-lg shadow-sm">
          {loading ? (
            <div className="text-center py-12">
              <div className="text-gray-500">加载中...</div>
            </div>
          ) : knowledge.length > 0 ? (
            <div className="divide-y divide-gray-200">
              {knowledge.map((kp) => (
                <div key={kp.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Link to={`/knowledge/${kp.id}`} className="text-xl font-semibold text-gray-900 hover:text-indigo-600 transition-colors">
                          {kp.title}
                        </Link>
                        {kp.status === 1 && <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded">学习中</span>}
                        {kp.status === 2 && <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">已掌握</span>}
                        {kp.status === 3 && <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">需加强</span>}
                        {kp.category && <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">{kp.category}</span>}
                      </div>
                      {kp.description && <p className="text-gray-600 text-sm mb-2 line-clamp-2">{kp.description}</p>}
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>难度：{kp.difficulty}/5</span>
                        <span>复习：{kp.completed_reviews}/{kp.total_reviews}</span>
                        <span>创建于 {new Date(kp.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <Link to={`/knowledge/${kp.id}`} className="p-2 text-gray-600 hover:text-indigo-600 transition-colors" title="查看">
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </Link>
                      <Link to={`/knowledge/${kp.id}/edit`} className="p-2 text-gray-600 hover:text-green-600 transition-colors" title="编辑">
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </Link>
                      <button onClick={() => handleDelete(kp.id)} className="p-2 text-gray-600 hover:text-red-600 transition-colors" title="删除">
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="mt-4 text-gray-500">还没有知识点</p>
              <Link to="/knowledge/create" className="mt-4 inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                添加第一个知识点
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
