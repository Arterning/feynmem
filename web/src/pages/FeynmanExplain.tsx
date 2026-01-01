import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { knowledgeAPI, type KnowledgePoint } from '../api/knowledge';
import { authAPI } from '../api/auth';
import { reviewAPI } from '../api/review';

export default function FeynmanExplain() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [knowledge, setKnowledge] = useState<KnowledgePoint | null>(null);
  const [dueCount, setDueCount] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [user, kpData, reviewStats] = await Promise.all([
        authAPI.getCurrentUser(),
        knowledgeAPI.get(parseInt(id!)),
        reviewAPI.getStats(),
      ]);
      setNickname((user as any).nickname || (user as any).username);
      setKnowledge(kpData as any);
      setDueCount((reviewStats as any).due || 0);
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

    if (!explanation.trim()) {
      alert('请输入你的复述内容');
      return;
    }

    setAnalyzing(true);
    setResult(null);

    try {
      // 调用费曼复述 API
      const response = await fetch('http://localhost:8080/api/feynman/explain', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          knowledge_point_id: parseInt(id!),
          explanation_text: explanation,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setResult(data);
        setExplanation(''); // 清空输入框
      } else {
        alert(data.error || '分析失败');
      }
    } catch (error) {
      console.error('分析失败:', error);
      alert('分析失败，请稍后重试');
    } finally {
      setAnalyzing(false);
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
          <Link to={`/knowledge/${id}`} className="hover:text-indigo-600">{knowledge.title}</Link>
          <svg className="h-4 w-4 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
          <span className="text-gray-900">费曼复述</span>
        </div>

        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{knowledge.title}</h1>
          <p className="text-gray-600">用自己的话解释这个知识点，AI 将分析你的表达是否足够简单</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Input Form */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">开始复述</h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label htmlFor="explanation" className="block text-sm font-medium text-gray-700 mb-2">
                  用简单的话复述这个知识点
                </label>
                <textarea
                  id="explanation"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  rows={12}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="想象你在向一个完全不懂这个领域的朋友解释这个概念..."
                  disabled={analyzing}
                />
                <div className="mt-2 text-sm text-gray-500">
                  提示：避免使用专业术语，用日常语言和类比来解释
                </div>
              </div>

              <button
                type="submit"
                disabled={analyzing || !explanation.trim()}
                className="w-full bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {analyzing ? '分析中...' : '提交并分析'}
              </button>
            </form>
          </div>

          {/* Right: Analysis Result */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">分析结果</h2>
            {result ? (
              <div className="space-y-4">
                {/* Complexity Score */}
                <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">简化度评分</span>
                    <span className="text-2xl font-bold text-indigo-600">{result.complexity_score}/100</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-indigo-600 h-2 rounded-full transition-all"
                      style={{ width: `${result.complexity_score}%` }}
                    />
                  </div>
                  <div className="mt-2">
                    {result.is_simple_enough ? (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        表达足够简单
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        可以更简单
                      </span>
                    )}
                  </div>
                </div>

                {/* Feedback */}
                {result.feedback && (
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">反馈建议</h3>
                    <p className="text-sm text-gray-700">{result.feedback}</p>
                  </div>
                )}

                {/* Technical Terms */}
                {result.technical_terms && result.technical_terms.length > 0 && (
                  <div className="p-4 bg-yellow-50 rounded-lg">
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">发现的专业术语</h3>
                    <div className="flex flex-wrap gap-2">
                      {result.technical_terms.map((term: string, index: number) => (
                        <span key={index} className="px-2 py-1 bg-yellow-200 text-yellow-800 rounded text-sm">
                          {term}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Positive Aspects */}
                {result.positive_aspects && result.positive_aspects.length > 0 && (
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">做得好的地方</h3>
                    <ul className="space-y-1">
                      {result.positive_aspects.map((aspect: string, index: number) => (
                        <li key={index} className="text-sm text-gray-700 flex items-start">
                          <svg className="w-4 h-4 text-green-600 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          {aspect}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Suggestions */}
                {result.suggestions && result.suggestions.length > 0 && (
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">改进建议</h3>
                    <ul className="space-y-1">
                      {result.suggestions.map((suggestion: string, index: number) => (
                        <li key={index} className="text-sm text-gray-700 flex items-start">
                          <svg className="w-4 h-4 text-purple-600 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <p className="mt-4 text-gray-500">提交复述后，AI 将在这里显示分析结果</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
