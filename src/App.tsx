import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { CvPage } from "./pages/CvPage";
import { HomePage } from "./pages/HomePage";
import { PhotosPage } from "./pages/PhotosPage";
import { Bomb } from "./components/Bomb/Bomb";

// Only Dexter uses it, so nobody else downloads it.
const DashboardPage = lazy(() => import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));

export function App() {
  if (useLocation().pathname.startsWith("/dashboard")) return <Suspense><DashboardPage /></Suspense>;
  return (
    <>
      {/* Everything except the bomb lives in the wrapper so the bomb can shake
          and explode the page without blowing up itself. */}
      <div id="pageWrapper">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/cv" element={<CvPage />} />
          <Route path="/photos" element={<PhotosPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <Bomb />
    </>
  );
}
