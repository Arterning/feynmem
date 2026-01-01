import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import KnowledgeList from './pages/KnowledgeList';
import KnowledgeCreate from './pages/KnowledgeCreate';
import KnowledgeDetail from './pages/KnowledgeDetail';
import KnowledgeEdit from './pages/KnowledgeEdit';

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
        {/* 其他路由待添加 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
