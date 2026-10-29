import { BrowserRouter, Routes, Route } from "react-router-dom";

import LandingPage from "../pages/landing/LandingPage";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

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
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  );
}