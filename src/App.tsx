import { lazy, Suspense } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import "./styles/site.css";
import { AuthProvider } from "./contexts/AuthContext";
import { AboutPage } from "./site/AboutPage";
import { ForgotPasswordPage, LoginPage, RegisterPage } from "./site/AuthPages";
import { FindPage } from "./site/FindPage";
import { HomePage } from "./site/HomePage";
import { SiteLayout } from "./site/Layout";
import { PropertyPage } from "./site/PropertyPage";
import { SiteProvider } from "./site/SiteContext";

// Staff portal, map and dashboards load on demand so the first visit on a phone stays light.
const AdminPortal = lazy(() => import("./admin/AdminPortal").then((m) => ({ default: m.AdminPortal })));
const MapPage = lazy(() => import("./site/MapPage").then((m) => ({ default: m.MapPage })));
const DashboardPage = lazy(() => import("./site/DashboardPage").then((m) => ({ default: m.DashboardPage })));

function NotFound() {
  return <main className="ss-page"><div className="ss-empty"><b>Page not found</b><p>The link may be old or mistyped.</p><Link className="ss-btn ss-btn-primary" to="/">Go home</Link></div></main>;
}

function App() {
  return (
    <AuthProvider>
      <SiteProvider>
        <Suspense fallback={<div className="ss-loading">Loading…</div>}>
        <Routes>
          <Route path="/admin/*" element={<AdminPortal />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="find" element={<FindPage />} />
            <Route path="map" element={<MapPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<Navigate to="/about#contact" replace />} />
            <Route path="accommodation/:id" element={<PropertyPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        </Suspense>
      </SiteProvider>
    </AuthProvider>
  );
}

export default App;
