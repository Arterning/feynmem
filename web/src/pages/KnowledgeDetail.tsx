import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { knowledgeAPI, type KnowledgePoint, type Material } from '../api/knowledge';
import { authAPI } from '../api/auth';
import { reviewAPI, type ReviewSchedule, getStatusText, getStatusColor } from '../api/review';

export default function KnowledgeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [knowledge, setKnowledge] = useState<KnowledgePoint | null>(null);
  const [schedules, setSchedules] = useState<ReviewSchedule[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadType, setUploadType] = useState<'text' | 'url' | 'file'>('text');
  const [uploadData, setUploadData] = useState({ content: '', url: '', file: null as File | null });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [user, kpData, schedulesData, reviewStats] = await Promise.all([
        authAPI.getCurrentUser(),
        knowledgeAPI.get(parseInt(id!)),
        reviewAPI.getSchedulesByKnowledge(parseInt(id!)),
        reviewAPI.getStats(),
      ]);
      setNickname((user as any).nickname || (user as any).username);
      setKnowledge(kpData as any);
      setSchedules((schedulesData as any).schedules || []);
      setDueCount((reviewStats as any).due || 0);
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

  const handleUpload = async () => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('material_type', uploadType);

      if (uploadType === 'text') {
        if (!uploadData.content.trim()) {
          alert('请输入文本内容');
          return;
        }
        formData.append('content', uploadData.content);
      } else if (uploadType === 'url') {
        if (!uploadData.url.trim()) {
          alert('请输入 URL');
          return;
        }
        formData.append('url', uploadData.url);
      } else if (uploadType === 'file') {
        if (!uploadData.file) {
          alert('请选择文件');
          return;
        }
        formData.append('file', uploadData.file);
      }

      const response = await fetch(`http://localhost:8080/api/knowledge/${id}/materials`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        alert('上传成功');
        setShowUploadModal(false);
        setUploadData({ content: '', url: '', file: null });
        fetchData(); // 重新加载数据
      } else {
        alert(result.error || '上传失败');
      }
    } catch (error) {
      console.error('上传失败:', error);
      alert('上传失败，请稍后重试');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMaterial = async (materialId: number) => {
    if (!confirm('确定要删除这个素材吗？')) return;

    try {
      await knowledgeAPI.deleteMaterial(materialId);
      fetchData(); // 重新加载数据
    } catch (error) {
      alert('删除失败，请稍后重试');
    }
  };

  const renderMaterial = (material: Material) => {
    // 支持通过 material_type 或 mime_type 判断类型
    const isImage = material.material_type === 'image' ||
                    (material.mime_type && material.mime_type.startsWith('image/'));
    const isPDF = material.material_type === 'pdf' ||
                  material.mime_type === 'application/pdf';
    const isURL = material.material_type === 'url';
    const isText = material.material_type === 'text';

    return (
      <div key={material.id} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition-colors">
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 text-xs font-medium bg-indigo-100 text-indigo-800 rounded">
              {material.material_type.toUpperCase()}
            </span>
            {material.file_name && (
              <span className="text-sm text-gray-600">{material.file_name}</span>
            )}
          </div>
          <button
            onClick={() => handleDeleteMaterial(material.id)}
            className="text-red-600 hover:text-red-800 transition-colors"
            title="删除"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>

        {isImage && material.file_path && (
          <img
            src={`http://localhost:8080/${material.file_path}`}
            alt={material.file_name || 'Image'}
            className="w-full rounded-lg"
          />
        )}

        {isPDF && material.file_path && (
          <iframe
            src={`http://localhost:8080${material.file_path}`}
            className="w-full h-96 rounded-lg border border-gray-300"
            title={material.file_name || 'PDF'}
          />
        )}

        {isURL && material.url && (
          <div className="space-y-2">
            <a
              href={material.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 hover:text-indigo-800 text-sm break-all"
            >
              {material.url}
            </a>
            <iframe
              src={material.url}
              className="w-full h-96 rounded-lg border border-gray-300"
              title="URL Preview"
            />
          </div>
        )}

        {isText && material.text_content && (
          <div className="bg-gray-50 p-4 rounded-lg">
            <pre className="whitespace-pre-wrap text-sm text-gray-700">
              {material.text_content}
            </pre>
          </div>
        )}

        {!isImage && !isPDF && !isURL && !isText && material.file_path && (
          <a
            href={`http://localhost:8080${material.file_path}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            查看/下载文件
          </a>
        )}
      </div>
    );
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
        <Navbar nickname={nickname} dueCount={dueCount} />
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
      <Navbar nickname={nickname} dueCount={dueCount} />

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

        {/* Materials */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">学习素材</h2>
            <button
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
            >
              <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              添加素材
            </button>
          </div>
          {knowledge.materials && knowledge.materials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {knowledge.materials.map(renderMaterial)}
            </div>
          ) : (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              <p className="mt-4 text-gray-500">还没有上传素材</p>
              <button
                onClick={() => setShowUploadModal(true)}
                className="mt-4 inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                上传第一个素材
              </button>
            </div>
          )}
        </div>

        {/* Review Schedule */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">复习计划（艾宾浩斯曲线）</h2>
            <Link
              to="/review"
              className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
            >
              查看所有复习
            </Link>
          </div>
          {schedules.length > 0 ? (
            <div className="space-y-3">
              {schedules.map((schedule, index) => {
                const scheduledDate = new Date(schedule.scheduled_at);
                const now = new Date();
                const isPast = scheduledDate < now;
                const isCompleted = schedule.status === 1;

                return (
                  <div
                    key={schedule.id}
                    className={`flex items-center justify-between p-4 rounded-lg border ${
                      isCompleted
                        ? 'bg-green-50 border-green-200'
                        : isPast
                        ? 'bg-red-50 border-red-200'
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                        isCompleted
                          ? 'bg-green-500 text-white'
                          : isPast
                          ? 'bg-red-500 text-white'
                          : 'bg-indigo-500 text-white'
                      }`}>
                        {schedule.review_round}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          第 {schedule.review_round} 次复习
                        </div>
                        <div className="text-sm text-gray-600">
                          {scheduledDate.toLocaleString('zh-CN')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 text-xs font-medium rounded ${getStatusColor(schedule.status)}`}>
                        {getStatusText(schedule.status)}
                      </span>
                      {!isCompleted && isPast && (
                        <button
                          onClick={async () => {
                            try {
                              await reviewAPI.complete(schedule.id);
                              fetchData();
                            } catch (error) {
                              alert('操作失败');
                            }
                          }}
                          className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                        >
                          完成
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              暂无复习计划
            </div>
          )}
        </div>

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

          <div
            onClick={() => setShowUploadModal(true)}
            className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg shadow-md p-6 text-white hover:shadow-lg transition-all transform hover:scale-[1.02] cursor-pointer"
          >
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

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">上传素材</h2>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Upload Type Tabs */}
              <div className="flex gap-2 mb-6 border-b border-gray-200">
                <button
                  onClick={() => setUploadType('text')}
                  className={`px-4 py-2 font-medium transition-colors ${
                    uploadType === 'text'
                      ? 'border-b-2 border-indigo-600 text-indigo-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  文本
                </button>
                <button
                  onClick={() => setUploadType('url')}
                  className={`px-4 py-2 font-medium transition-colors ${
                    uploadType === 'url'
                      ? 'border-b-2 border-indigo-600 text-indigo-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  URL
                </button>
                <button
                  onClick={() => setUploadType('file')}
                  className={`px-4 py-2 font-medium transition-colors ${
                    uploadType === 'file'
                      ? 'border-b-2 border-indigo-600 text-indigo-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  文件
                </button>
              </div>

              {/* Upload Form */}
              <div className="mb-6">
                {uploadType === 'text' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      文本内容
                    </label>
                    <textarea
                      value={uploadData.content}
                      onChange={(e) => setUploadData({ ...uploadData, content: e.target.value })}
                      rows={8}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="输入或粘贴文本内容..."
                    />
                  </div>
                )}

                {uploadType === 'url' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      URL 地址
                    </label>
                    <input
                      type="url"
                      value={uploadData.url}
                      onChange={(e) => setUploadData({ ...uploadData, url: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="https://example.com/resource"
                    />
                    <p className="mt-2 text-sm text-gray-500">
                      支持网页链接、视频链接等
                    </p>
                  </div>
                )}

                {uploadType === 'file' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      选择文件
                    </label>
                    <input
                      type="file"
                      onChange={(e) => setUploadData({ ...uploadData, file: e.target.files?.[0] || null })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.ppt,.pptx"
                    />
                    <p className="mt-2 text-sm text-gray-500">
                      支持图片、PDF、音视频、文档等格式
                    </p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-4">
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {uploading ? '上传中...' : '上传'}
                </button>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
