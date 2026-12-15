import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import LandingPage from "../pages/landing/LandingPage";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import PricingPage from "../pages/pricing/PricingPage";
import Profile from "../pages/dashboard/Profile";
import AdminDashboard from "../pages/admin/AdminDashboard";

import MainLayout from "../layouts/MainLayout";

import DashboardPage from "../pages/dashboard/DashboardPage";
import NotFound from "../pages/NotFound";
import AIChat from "../pages/dashboard/AIChat";
import PDFChat from "../pages/dashboard/PDFChat";
import TranslatorPage from "../pages/dashboard/TranslatorPage";
import ImageAI from "../pages/dashboard/ImageAI";
import EmailGenerator from "../pages/dashboard/EmailGenerator";
import VoiceAssistant from "../pages/dashboard/VoiceAssistant";
import ResumeBuilder from "../pages/dashboard/ResumeBuilder";

// Data Analyzer
import DataAnalyzer from "../pages/dashboard/DataAnalyzer";

// Data Cleaning workspace
import DataCleaning from "../pages/dashboard/Laddlo";

// Global Laddlo guide (all public + protected pages)
import LaddloAssistant from "../components/assistant/LaddloAssistant";

import ProtectedRoute from "./ProtectedRoute";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ========================= */}
        {/* Public Routes */}
        {/* ========================= */}

        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/pricing" element={<PricingPage />} />

        {/* ========================= */}
        {/* Protected Dashboard */}
        {/* ========================= */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard Home */}
          <Route index element={<DashboardPage />} />

          {/* Account: profile, security, subscription, activity */}
          <Route path="profile" element={<Profile />} />

          {/* Administration (role-checked on the server too) */}
          <Route path="admin" element={<AdminDashboard />} />

          {/* AI Tools */}
          <Route path="chat" element={<AIChat />} />
          <Route path="pdf" element={<PDFChat />} />
          <Route path="translator" element={<TranslatorPage />} />
          <Route path="image" element={<ImageAI />} />
          <Route path="email" element={<EmailGenerator />} />
          <Route path="voice" element={<VoiceAssistant />} />
          <Route path="resume" element={<ResumeBuilder />} />

          {/* Data Analyzer */}
          <Route
            path="data-analyzer"
            element={<DataAnalyzer />}
          />

          {/* Data Cleaning */}
          <Route path="data-cleaning" element={<DataCleaning />} />

          {/* Old bookmark: keep it working without showing "Laddlo" as a module. */}
          <Route
            path="laddlo"
            element={<Navigate to="/dashboard/data-cleaning" replace />}
          />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<NotFound />} />

      </Routes>

      {/* Laddlo is the product guide, available on the landing page and in
          every protected module. It is mounted outside <Routes> so its
          conversation survives navigation. */}
      <LaddloAssistant />
    </BrowserRouter>
  );
}