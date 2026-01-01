import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { authAPI } from '../api/auth';
import { reviewAPI, type ReviewSchedule, getStatusText, getStatusColor, ReviewStatus } from '../api/review';

export default function ReviewManagement() {
  const [nickname, setNickname] = useState('');
  const [dueSchedules, setDueSchedules] = useState<ReviewSchedule[]>([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState<ReviewSchedule[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'due' | 'upcoming'>('due');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [user, dueData, upcomingData, statsData] = await Promise.all([
        authAPI.getCurrentUser(),
        reviewAPI.getDue(),
        reviewAPI.getUpcoming(20),
        reviewAPI.getStats(),
      ]);
      setNickname((user as any).nickname || (user as any).username);
      setDueSchedules((dueData as any).schedules || []);
      setUpcomingSchedules((upcomingData as any).schedules || []);
      setStats(statsData);
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async (scheduleId: number) => {
    try {
      await reviewAPI.complete(scheduleId);
      fetchData();
    } catch (error) {
      alert('操作失败');
    }
  };

  const handleSkip = async (scheduleId: number) => {
    try {
      await reviewAPI.skip(scheduleId);
      fetchData();
    } catch (error) {
      alert('操作失败');
    }
  };

  const handleDelay = async (scheduleId: number) => {
    const delay = prompt('延期多少分钟？', '60');
    if (!delay) return;

    try {
      await reviewAPI.delay(scheduleId, parseInt(delay));
      fetchData();
    } catch (error) {
      alert('操作失败');
    }
  };

  const renderSchedule = (schedule: ReviewSchedule) => {
    const scheduledDate = new Date(schedule.scheduled_at);
    const now = new Date();
    const isPast = scheduledDate < now;
    const isCompleted = schedule.status === ReviewStatus.COMPLETED;

    return (
      <div
        key={schedule.id}
        className={`p-6 rounded-lg border ${
          isCompleted
            ? 'bg-green-50 border-green-200'
            : isPast
            ? 'bg-red-50 border-red-200'
            : 'bg-gray-50 border-gray-200'
        }`}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <Link
              to={`/knowledge/${schedule.knowledge_point_id}`}
              className="text-lg font-semibold text-gray-900 hover:text-indigo-600 transition-colors"
            >
              {schedule.KnowledgePoint?.title || '知识点'}
            </Link>
            <div className="flex items-center gap-3 mt-2">
              <span className="px-2 py-1 text-xs font-medium bg-indigo-100 text-indigo-800 rounded">
                第 {schedule.review_round} 次复习
              </span>
              {schedule.KnowledgePoint?.category && (
                <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                  {schedule.KnowledgePoint.category}
                </span>
              )}
              <span className={`px-2 py-1 text-xs font-medium rounded ${getStatusColor(schedule.status)}`}>
                {getStatusText(schedule.status)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>计划时间：{scheduledDate.toLocaleString('zh-CN')}</span>
            </div>
            {schedule.completed_at && (
              <div className="flex items-center gap-2 mt-1">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
                <span>完成时间：{new Date(schedule.completed_at).toLocaleString('zh-CN')}</span>
              </div>
            )}
          </div>

          {!isCompleted && (
            <div className="flex gap-2">
              <button
                onClick={() => handleComplete(schedule.id)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
              >
                完成
              </button>
              <button
                onClick={() => handleDelay(schedule.id)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                延期
              </button>
              <button
                onClick={() => handleSkip(schedule.id)}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
              >
                跳过
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
      <Navbar nickname={nickname} dueCount={stats.due || 0} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900">复习计划管理</h2>
          <p className="text-gray-600 mt-1">基于艾宾浩斯遗忘曲线的科学复习</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-indigo-500">
            <div className="text-sm text-gray-600">总计划</div>
            <div className="text-2xl font-bold text-gray-900">{stats.total || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-red-500">
            <div className="text-sm text-gray-600">需复习</div>
            <div className="text-2xl font-bold text-gray-900">{stats.due || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-yellow-500">
            <div className="text-sm text-gray-600">待复习</div>
            <div className="text-2xl font-bold text-gray-900">{stats.pending || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-green-500">
            <div className="text-sm text-gray-600">已完成</div>
            <div className="text-2xl font-bold text-gray-900">{stats.completed || 0}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <div className="flex">
              <button
                onClick={() => setActiveTab('due')}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === 'due'
                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                需要复习 ({dueSchedules.length})
              </button>
              <button
                onClick={() => setActiveTab('upcoming')}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === 'upcoming'
                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                即将到来 ({upcomingSchedules.length})
              </button>
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="text-gray-500">加载中...</div>
              </div>
            ) : (
              <div className="space-y-4">
                {activeTab === 'due' ? (
                  dueSchedules.length > 0 ? (
                    dueSchedules.map(renderSchedule)
                  ) : (
                    <div className="text-center py-12">
                      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="mt-4 text-gray-500">暂无需要复习的内容</p>
                    </div>
                  )
                ) : (
                  upcomingSchedules.length > 0 ? (
                    upcomingSchedules.map(renderSchedule)
                  ) : (
                    <div className="text-center py-12">
                      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="mt-4 text-gray-500">暂无即将到来的复习</p>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
