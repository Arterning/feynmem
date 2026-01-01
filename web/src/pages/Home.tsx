import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { authAPI } from '../api/auth';
import { reviewAPI, type ReviewSchedule } from '../api/review';
import { knowledgeAPI } from '../api/knowledge';

export default function Home() {
  const [nickname, setNickname] = useState('');
  const [stats, setStats] = useState<any>({});
  const [reviewStats, setReviewStats] = useState<any>({});
  const [upcomingReviews, setUpcomingReviews] = useState<ReviewSchedule[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [user, kpStats, rvStats, upcoming] = await Promise.all([
        authAPI.getCurrentUser(),
        knowledgeAPI.getStats(),
        reviewAPI.getStats(),
        reviewAPI.getUpcoming(5),
      ]);
      setNickname((user as any).nickname || (user as any).username);
      setStats(kpStats);
      setReviewStats(rvStats);
      setUpcomingReviews((upcoming as any).schedules || []);
    } catch (error) {
      console.error('获取数据失败:', error);
      window.location.href = '/login';
    }
  };

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
      <Navbar nickname={nickname} dueCount={reviewStats.due || 0} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8 fade-in">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">欢迎回来，{nickname}！</h2>
          <p className="text-gray-600">开始你的费曼学习之旅，科学高效地掌握知识点</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6 fade-in hover:shadow-md transition-shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-indigo-100 rounded-lg p-3">
                <svg className="h-6 w-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">总知识点</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 fade-in hover:shadow-md transition-shadow" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-green-100 rounded-lg p-3">
                <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">已掌握</p>
                <p className="text-2xl font-bold text-gray-900">{stats.mastered || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 fade-in hover:shadow-md transition-shadow" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-yellow-100 rounded-lg p-3">
                <svg className="h-6 w-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">待复习</p>
                <p className="text-2xl font-bold text-gray-900">{reviewStats.due || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 fade-in hover:shadow-md transition-shadow" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-purple-100 rounded-lg p-3">
                <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">复习计划</p>
                <p className="text-2xl font-bold text-gray-900">{reviewStats.total || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link
            to="/knowledge/create"
            className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-md p-6 text-white fade-in hover:shadow-lg transition-all transform hover:scale-[1.02] cursor-pointer"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">添加知识点</h3>
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <p className="text-indigo-100">支持文字、图片、PDF、音视频、URL 等多种格式</p>
          </Link>

          <Link
            to="/review"
            className="bg-gradient-to-br from-green-500 to-teal-600 rounded-lg shadow-md p-6 text-white fade-in hover:shadow-lg transition-all transform hover:scale-[1.02] cursor-pointer"
            style={{ animationDelay: '0.1s' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">开始复习</h3>
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-green-100">基于艾宾浩斯遗忘曲线的科学复习计划</p>
          </Link>

          <div className="bg-gradient-to-br from-orange-500 to-red-600 rounded-lg shadow-md p-6 text-white fade-in hover:shadow-lg transition-all transform hover:scale-[1.02] cursor-pointer" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">费曼复述</h3>
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <p className="text-orange-100">用自己的话复述，AI 分析简化度</p>
          </div>
        </div>

        {/* Upcoming Reviews */}
        <div className="bg-white rounded-lg shadow-sm p-6 fade-in">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-900">即将到来的复习</h3>
            <Link to="/review" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
              查看全部
            </Link>
          </div>
          {upcomingReviews.length > 0 ? (
            <div className="space-y-3">
              {upcomingReviews.map((review) => {
                const scheduledDate = new Date(review.scheduled_at);
                const now = new Date();
                const isPast = scheduledDate < now;

                return (
                  <Link
                    key={review.id}
                    to={`/knowledge/${review.knowledge_point_id}`}
                    className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                        isPast ? 'bg-red-500 text-white' : 'bg-indigo-500 text-white'
                      }`}>
                        {review.review_round}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          {review.KnowledgePoint?.title || '知识点'}
                        </div>
                        <div className="text-sm text-gray-600">
                          {scheduledDate.toLocaleString('zh-CN')}
                        </div>
                      </div>
                    </div>
                    {isPast && (
                      <span className="px-3 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">
                        需要复习
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="mt-4 text-gray-500">暂无即将到来的复习</p>
              <p className="text-sm text-gray-400 mt-2">添加知识点后将自动生成复习计划</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
