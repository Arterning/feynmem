import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../api/auth';

interface NavbarProps {
  nickname?: string;
  dueCount?: number;
}

export default function Navbar({ nickname, dueCount = 0 }: NavbarProps) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await authAPI.logout();
      navigate('/login');
    } catch (error) {
      console.error('退出登录失败:', error);
    }
  };

  return (
    <nav className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <h1 className="text-2xl font-bold text-indigo-600">FeynMem</h1>
            <div className="ml-10 flex space-x-4">
              <Link to="/" className="text-gray-600 hover:text-indigo-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">
                首页
              </Link>
              <Link to="/knowledge" className="text-gray-600 hover:text-indigo-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">
                知识点
              </Link>
              <Link to="/review" className="text-gray-600 hover:text-indigo-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">
                复习计划
              </Link>
              <Link to="/stats" className="text-gray-600 hover:text-indigo-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">
                学习统计
              </Link>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {/* 复习通知铃铛 */}
            <Link
              to="/review"
              className="relative p-2 text-gray-600 hover:text-indigo-600 transition-colors"
              title={dueCount > 0 ? `有 ${dueCount} 个知识点需要复习` : '暂无需要复习的知识点'}
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {dueCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-500 rounded-full min-w-[20px]">
                  {dueCount > 99 ? '99+' : dueCount}
                </span>
              )}
            </Link>
            <span className="text-sm text-gray-700">
              欢迎，<span className="font-medium">{nickname || '用户'}</span>
            </span>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-600 hover:text-indigo-600 transition-colors"
            >
              退出登录
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
