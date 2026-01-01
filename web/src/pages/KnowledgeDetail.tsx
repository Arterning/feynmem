import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { knowledgeAPI, type KnowledgePoint } from '../api/knowledge';
import { authAPI } from '../api/auth';

export default function KnowledgeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [knowledge, setKnowledge] = useState<KnowledgePoint | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [user, kpData] = await Promise.all([
        authAPI.getCurrentUser(),
        knowledgeAPI.get(parseInt(id!)),
      ]);
      setNickname((user as any).nickname || (user as any).username);
      setKnowledge(kpData as any);
    } catch (error) {
      console.error('获取数据失败:', error);
      alert('知识点不存在');
      navigate('/knowledge');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('确定要删除这个知识点吗？此操作无法撤销。')) return;

    try {
      await knowledgeAPI.delete(parseInt(id!));
      navigate('/knowledge');
    } catch (error) {
      alert('删除失败，请稍后重试');
    }
  };

  const getStatusText = (status: number) => {
    switch (status) {
      case 1: return '学习中';
      case 2: return '已掌握';
      case 3: return '需加强';
      default: return '未知';
    }
  };

  const getStatusColor = (status: number) => {
    switch (status) {
      case 1: return 'bg-yellow-100 text-yellow-800';
      case 2: return 'bg-green-100 text-green-800';
      case 3: return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
        <Navbar nickname={nickname} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="text-gray-500">加载中...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!knowledge) {
    return null;
  }

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
      <Navbar nickname={nickname} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center text-sm text-gray-600">
          <Link to="/knowledge" className="hover:text-indigo-600">知识点管理</Link>
          <svg className="h-4 w-4 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
          <span className="text-gray-900">{knowledge.title}</span>
        </div>

        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">{knowledge.title}</h1>
              <div className="flex items-center gap-3 mb-4">
                <span className={`px-3 py-1 text-sm font-medium rounded ${getStatusColor(knowledge.status)}`}>
                  {getStatusText(knowledge.status)}
                </span>
                {knowledge.category && (
                  <span className="px-3 py-1 text-sm font-medium bg-blue-100 text-blue-800 rounded">
                    {knowledge.category}
                  </span>
                )}
                <span className="text-sm text-gray-500">难度：{knowledge.difficulty}/5</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Link
                to={`/knowledge/${id}/edit`}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                编辑
              </Link>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                删除
              </button>
            </div>
          </div>

          {knowledge.description && (
            <p className="text-gray-700 mb-4">{knowledge.description}</p>
          )}

          <div className="flex items-center gap-6 text-sm text-gray-500">
            <span>复习进度：{knowledge.completed_reviews}/{knowledge.total_reviews}</span>
            <span>创建于 {new Date(knowledge.created_at).toLocaleString()}</span>
            <span>更新于 {new Date(knowledge.updated_at).toLocaleString()}</span>
          </div>
        </div>

        {/* Original Content */}
        {knowledge.original_content && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">原始内容</h2>
            <div className="prose max-w-none">
              <pre className="whitespace-pre-wrap bg-gray-50 p-4 rounded-lg text-sm">
                {knowledge.original_content}
              </pre>
            </div>
          </div>
        )}

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to={`/knowledge/${id}/feynman`}
            className="bg-gradient-to-br from-orange-500 to-red-600 rounded-lg shadow-md p-6 text-white hover:shadow-lg transition-all transform hover:scale-[1.02] cursor-pointer"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">费曼复述</h3>
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <p className="text-orange-100">用自己的话复述，AI 分析简化度</p>
          </Link>

          <div className="bg-gradient-to-br from-green-500 to-teal-600 rounded-lg shadow-md p-6 text-white hover:shadow-lg transition-all transform hover:scale-[1.02] cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">开始复习</h3>
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-green-100">基于艾宾浩斯曲线的复习</p>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg shadow-md p-6 text-white hover:shadow-lg transition-all transform hover:scale-[1.02] cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">上传素材</h3>
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <p className="text-purple-100">添加图片、PDF、音视频等</p>
          </div>
        </div>
      </div>
    </div>
  );
}
