import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center text-center px-6">
      <div className="w-14 h-14 rounded-lg bg-[#FBF6EE] dark:bg-[#2B2216] border border-[#E6D3B3] dark:border-[#5C4426] flex items-center justify-center text-[#B5844A] mb-5">
        <Compass className="w-7 h-7" />
      </div>
      <div className="text-xs font-semibold uppercase tracking-widest text-[#B5844A]">
        Error 404
      </div>
      <h1 className="mt-2 font-serif text-3xl font-bold text-[#1A2230] dark:text-[#EFECE6]">
        Page Not Found
      </h1>
      <p className="mt-2 text-sm text-[#5A6577] dark:text-[#9BA6B5] max-w-md">
        The requested desk route does not exist or has been moved. Return to the main dashboard to continue.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] text-white text-sm font-medium shadow-sm transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Return to Dashboard
      </Link>
    </div>
  );
}
