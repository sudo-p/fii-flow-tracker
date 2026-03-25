import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import MarketDetail from './pages/MarketDetail';
import Settings from './pages/Settings';
import IndiaIntelligence from './pages/IndiaIntelligence';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/india" element={<IndiaIntelligence />} />
        <Route path="/market/:id" element={<MarketDetail />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  );
}
