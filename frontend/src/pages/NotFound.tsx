import { Link } from 'react-router-dom';
import { ArrowLeft, SearchX } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
        <SearchX className="h-8 w-8" />
      </span>
      <h1 className="mt-6 text-5xl font-bold text-white">404</h1>
      <p className="mt-2 text-sm text-slate-400">
        This page could not be found. It may have been moved or deleted.
      </p>
      <Link to="/" className="btn-primary mt-8">
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>
    </div>
  );
}
