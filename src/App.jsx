import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import ToastContainer from './components/ToastContainer';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import NewProject from './pages/NewProject';
import RequirementsAnalysis from './pages/RequirementsAnalysis';
import FeatureRecommendations from './pages/FeatureRecommendations';
import Documentation from './pages/Documentation';
import DemoPreviewPage from './pages/DemoPreview';
import GeneratedWebsite from './pages/GeneratedWebsite';
import MyProjects from './pages/MyProjects';
import ProjectDetails from './pages/ProjectDetails';
import Settings from './pages/Settings';

function ProtectedRoute({ children }) {
  const { auth } = useApp();
  if (!auth?.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicOnlyLogin() {
  const { auth } = useApp();
  if (auth?.isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Login />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicOnlyLogin />} />

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/projects" element={<MyProjects />} />
            <Route path="/projects/new" element={<NewProject />} />
            <Route path="/projects/:id" element={<ProjectDetails />} />
            <Route path="/projects/:id/requirements" element={<RequirementsAnalysis />} />
            <Route path="/projects/:id/features" element={<FeatureRecommendations />} />
            <Route path="/projects/:id/documentation" element={<Documentation />} />
            <Route path="/projects/:id/demo" element={<DemoPreviewPage />} />
            <Route path="/projects/:id/website" element={<GeneratedWebsite />} />

            {/* Convenience top-nav routes that open the active project */}
            <Route path="/requirements" element={<RequirementsAnalysis />} />
            <Route path="/features" element={<FeatureRecommendations />} />
            <Route path="/documentation" element={<Documentation />} />
            <Route path="/demo-preview" element={<DemoPreviewPage />} />
            <Route path="/website" element={<GeneratedWebsite />} />

            <Route path="/settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
