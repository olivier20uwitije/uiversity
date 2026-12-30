import { Link, Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center text-white">
          <Link to="/" className="text-3xl font-extrabold tracking-tight">
            UNI360
          </Link>
          <p className="mt-2 text-sm text-slate-300">Your University Life. Connected. Intelligent. Empowered.</p>
        </div>
        <div className="card p-6 sm:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
