import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { knowledgeAPI, type KnowledgePoint } from '../api/knowledge';
import { authAPI } from '../api/auth';
import { reviewAPI } from '../api/review';

export default function KnowledgeEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    difficulty: 3,
    original_content: '',
    status: 1,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [user, kpData, categoriesData, reviewStats] = await Promise.all([
        authAPI.getCurrentUser(),
        knowledgeAPI.get(parseInt(id!)),
        knowledgeAPI.getCategories(),
        reviewAPI.getStats(),
      ]);
      setNickname((user as any).nickname || (user as any).username);
      setCategories((categoriesData as any) || []);
      setDueCount((reviewStats as any).due || 0);

      const kp = kpData as any as KnowledgePoint;
      setFormData({
        title: kp.title,
        description: kp.description || '',
        category: kp.category || '',
        difficulty: kp.difficulty,
        original_content: kp.original_content || '',
        status: kp.status,
      });
    } catch (error) {
      console.error('获取数据失败:', error);
      alert('知识点不存在');
      navigate('/knowledge');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      alert('请输入知识点标题');
      return;
    }

    setSubmitting(true);
    try {
      await knowledgeAPI.update(parseInt(id!), formData);
      navigate(`/knowledge/${id}`);
    } catch (error) {
      alert('更新失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'difficulty' || name === 'status' ? parseInt(value) : value,
    }));
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
        <Navbar nickname={nickname} dueCount={dueCount} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="text-gray-500">加载中...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
      <Navbar nickname={nickname} dueCount={dueCount} />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center text-sm text-gray-600">
          <Link to="/knowledge" className="hover:text-indigo-600">知识点管理</Link>
          <svg className="h-4 w-4 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
          <Link to={`/knowledge/${id}`} className="hover:text-indigo-600">{formData.title}</Link>
          <svg className="h-4 w-4 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
          <span className="text-gray-900">编辑</span>
        </div>

        {/* Header */}
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900">编辑知识点</h2>
          <p className="text-gray-600 mt-1">修改知识点信息</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-6">
          {/* Title */}
          <div className="mb-6">
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              标题 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="输入知识点标题"
            />
          </div>

          {/* Description */}
          <div className="mb-6">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              描述
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="简要描述这个知识点"
            />
          </div>

          {/* Category, Difficulty, and Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {/* Category */}
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
                分类
              </label>
              <input
                type="text"
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                list="categories"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="输入或选择分类"
              />
              <datalist id="categories">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            {/* Status */}
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                状态
              </label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value={1}>学习中</option>
                <option value={2}>已掌握</option>
                <option value={3}>需加强</option>
              </select>
            </div>

            {/* Difficulty */}
            <div>
              <label htmlFor="difficulty" className="block text-sm font-medium text-gray-700 mb-2">
                难度：{formData.difficulty}/5
              </label>
              <input
                type="range"
                id="difficulty"
                name="difficulty"
                min="1"
                max="5"
                value={formData.difficulty}
                onChange={handleChange}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>简单</span>
                <span>困难</span>
              </div>
            </div>
          </div>

          {/* Original Content */}
          <div className="mb-6">
            <label htmlFor="original_content" className="block text-sm font-medium text-gray-700 mb-2">
              原始内容
            </label>
            <textarea
              id="original_content"
              name="original_content"
              value={formData.original_content}
              onChange={handleChange}
              rows={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
              placeholder="粘贴原始学习资料、笔记或文本内容"
            />
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? '保存中...' : '保存修改'}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/knowledge/${id}`)}
              className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            >
              取消
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
