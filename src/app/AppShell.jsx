import { Toaster } from "sonner";
import { ErrorBoundary } from "../components/ui/ErrorBoundary";
import { ErrorLogPage } from "../features/error-logging";
import bluestarLogo from "../assets/BLUE STAR LOGO 1.png";

export function AppShell() {
  return (
    <>
      <Toaster position="bottom-right" />
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Error Log Diagnostic</h1>
            <p className="text-sm text-gray-500">Industrial Diagnostic Software</p>
          </div>
          <div className="flex gap-3">
            <img src={bluestarLogo} alt="Blue Star Logo" className="h-10 object-contain" />
          </div>
        </header>

        <ErrorBoundary>
          <ErrorLogPage />
        </ErrorBoundary>
      </div>
    </>
  );
}
