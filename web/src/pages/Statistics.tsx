import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { authAPI } from '../api/auth';
import { knowledgeAPI } from '../api/knowledge';
import { reviewAPI } from '../api/review';

export default function Statistics() {
  const [nickname, setNickname] = useState('');
  const [knowledgeStats, setKnowledgeStats] = useState<any>({});
  const [reviewStats, setReviewStats] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [user, kpStats, rvStats] = await Promise.all([
        authAPI.getCurrentUser(),
        knowledgeAPI.getStats(),
        reviewAPI.getStats(),
      ]);
      setNickname((user as any).nickname || (user as any).username);
      setKnowledgeStats(kpStats);
      setReviewStats(rvStats);
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const completionRate = knowledgeStats.total > 0
    ? Math.round((knowledgeStats.mastered / knowledgeStats.total) * 100)
    : 0;

  const reviewCompletionRate = reviewStats.total > 0
    ? Math.round((reviewStats.completed / reviewStats.total) * 100)
    : 0;

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
      <Navbar nickname={nickname} dueCount={reviewStats.due || 0} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900">学习统计</h2>
          <p className="text-gray-600 mt-1">全面了解你的学习进度</p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-500">加载中...</div>
          </div>
        ) : (
          <>
            {/* Knowledge Points Statistics */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">知识点统计</h3>

              {/* Overview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border-l-4 border-indigo-500">
                  <div className="text-sm text-indigo-700 font-medium">总知识点</div>
                  <div className="text-3xl font-bold text-indigo-900 mt-2">
                    {knowledgeStats.total || 0}
                  </div>
                </div>
                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-4 border-l-4 border-yellow-500">
                  <div className="text-sm text-yellow-700 font-medium">学习中</div>
                  <div className="text-3xl font-bold text-yellow-900 mt-2">
                    {knowledgeStats.learning || 0}
                  </div>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border-l-4 border-green-500">
                  <div className="text-sm text-green-700 font-medium">已掌握</div>
                  <div className="text-3xl font-bold text-green-900 mt-2">
                    {knowledgeStats.mastered || 0}
                  </div>
                </div>
                <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border-l-4 border-red-500">
                  <div className="text-sm text-red-700 font-medium">需加强</div>
                  <div className="text-3xl font-bold text-red-900 mt-2">
                    {knowledgeStats.need_review || 0}
                  </div>
                </div>
              </div>

              {/* Completion Rate */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">掌握率</span>
                  <span className="text-sm font-bold text-indigo-600">{completionRate}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-indigo-500 to-purple-600 h-3 rounded-full transition-all"
                    style={{ width: `${completionRate}%` }}
                  />
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex gap-4">
                <Link
                  to="/knowledge"
                  className="flex-1 text-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  查看所有知识点
                </Link>
                <Link
                  to="/knowledge/create"
                  className="flex-1 text-center px-4 py-2 border border-indigo-600 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors"
                >
                  添加知识点
                </Link>
              </div>
            </div>

            {/* Review Statistics */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">复习统计</h3>

              {/* Review Overview */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border-l-4 border-purple-500">
                  <div className="text-sm text-purple-700 font-medium">总复习计划</div>
                  <div className="text-3xl font-bold text-purple-900 mt-2">
                    {reviewStats.total || 0}
                  </div>
                </div>
                <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border-l-4 border-red-500">
                  <div className="text-sm text-red-700 font-medium">需要复习</div>
                  <div className="text-3xl font-bold text-red-900 mt-2">
                    {reviewStats.due || 0}
                  </div>
                </div>
                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-4 border-l-4 border-yellow-500">
                  <div className="text-sm text-yellow-700 font-medium">待复习</div>
                  <div className="text-3xl font-bold text-yellow-900 mt-2">
                    {reviewStats.pending || 0}
                  </div>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border-l-4 border-green-500">
                  <div className="text-sm text-green-700 font-medium">已完成</div>
                  <div className="text-3xl font-bold text-green-900 mt-2">
                    {reviewStats.completed || 0}
                  </div>
                </div>
              </div>

              {/* Review Completion Rate */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">复习完成率</span>
                  <span className="text-sm font-bold text-green-600">{reviewCompletionRate}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-green-500 to-teal-600 h-3 rounded-full transition-all"
                    style={{ width: `${reviewCompletionRate}%` }}
                  />
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex gap-4">
                <Link
                  to="/review"
                  className="flex-1 text-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  开始复习
                </Link>
              </div>
            </div>

            {/* Learning Insights */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">学习洞察</h3>

              <div className="space-y-4">
                {/* Achievement */}
                {knowledgeStats.mastered > 0 && (
                  <div className="flex items-start p-4 bg-green-50 rounded-lg">
                    <div className="flex-shrink-0">
                      <svg className="h-6 w-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h4 className="text-sm font-semibold text-green-900">
                        已掌握 {knowledgeStats.mastered} 个知识点
                      </h4>
                      <p className="text-sm text-green-700 mt-1">
                        继续保持，你正在稳步前进！
                      </p>
                    </div>
                  </div>
                )}

                {/* Needs Attention */}
                {reviewStats.due > 0 && (
                  <div className="flex items-start p-4 bg-red-50 rounded-lg">
                    <div className="flex-shrink-0">
                      <svg className="h-6 w-6 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h4 className="text-sm font-semibold text-red-900">
                        有 {reviewStats.due} 个复习任务已到期
                      </h4>
                      <p className="text-sm text-red-700 mt-1">
                        及时复习可以巩固记忆，建议尽快完成。
                      </p>
                    </div>
                  </div>
                )}

                {/* Learning Tips */}
                {knowledgeStats.learning > 0 && (
                  <div className="flex items-start p-4 bg-blue-50 rounded-lg">
                    <div className="flex-shrink-0">
                      <svg className="h-6 w-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h4 className="text-sm font-semibold text-blue-900">
                        正在学习 {knowledgeStats.learning} 个知识点
                      </h4>
                      <p className="text-sm text-blue-700 mt-1">
                        使用费曼技巧，用简单的话复述可以帮助你更好地理解。
                      </p>
                    </div>
                  </div>
                )}

                {/* Empty State */}
                {knowledgeStats.total === 0 && (
                  <div className="text-center py-12">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="mt-4 text-gray-500">还没有学习数据</p>
                    <Link
                      to="/knowledge/create"
                      className="mt-4 inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      开始添加知识点
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
