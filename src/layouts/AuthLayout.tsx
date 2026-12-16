import { Outlet } from "react-router-dom";
import { Navbar } from "../components/common/Navbar";

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-md items-start justify-center px-4 py-12 sm:px-6">
        <div className="w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
