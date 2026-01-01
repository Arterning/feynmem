import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import KnowledgeList from './pages/KnowledgeList';
import KnowledgeCreate from './pages/KnowledgeCreate';
import KnowledgeDetail from './pages/KnowledgeDetail';
import KnowledgeEdit from './pages/KnowledgeEdit';
import ReviewManagement from './pages/ReviewManagement';
import FeynmanExplain from './pages/FeynmanExplain';
import Statistics from './pages/Statistics';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<Home />} />
        <Route path="/knowledge" element={<KnowledgeList />} />
        <Route path="/knowledge/create" element={<KnowledgeCreate />} />
        <Route path="/knowledge/:id" element={<KnowledgeDetail />} />
        <Route path="/knowledge/:id/edit" element={<KnowledgeEdit />} />
        <Route path="/knowledge/:id/feynman" element={<FeynmanExplain />} />
        <Route path="/review" element={<ReviewManagement />} />
        <Route path="/stats" element={<Statistics />} />
        {/* 其他路由待添加 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
