import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import FormField from '../components/FormField';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@hotel.local');
  const [password, setPassword] = useState('admin123');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast.success(`Signed in as ${user.name}`);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen min-w-[1280px] bg-[#162436] dark:bg-[#0B121B] flex items-center justify-center p-8">
      <div className="w-full max-w-md bg-white dark:bg-[#172231] rounded-lg shadow-2xl border border-[#E5E0D8] dark:border-[#253447] overflow-hidden">
        <div className="bg-[#111C2B] px-8 py-6 text-white flex items-center gap-3.5 border-b border-[#22354D]">
          <div className="w-11 h-11 rounded-md bg-[#B5844A] flex items-center justify-center shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif text-xl font-bold tracking-tight">GrandStay PMS</h1>
            <p className="text-xs text-[#9BA6B5]">Front Desk &amp; Property Management</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-[#9B2C2C] dark:text-rose-300">
              {error}
            </div>
          )}

          <FormField
            label="Staff Email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@hotel.local"
            required
          />

          <FormField
            label="Password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] dark:hover:bg-[#9E6F36] text-white text-sm font-semibold shadow-sm disabled:opacity-50 transition-colors"
          >
            <Lock className="w-4 h-4" />
            {submitting ? 'Signing in...' : 'Sign In to Desk'}
          </button>

          <div className="pt-4 border-t border-[#E5E0D8] dark:border-[#253447]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5] mb-2">
              Staff Accounts
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('admin@hotel.local', 'admin123')}
                className="text-left px-3 py-2 rounded-md border border-[#E5E0D8] dark:border-[#253447] hover:bg-[#FAF9F6] dark:hover:bg-[#1D2B3D] text-xs transition-colors"
              >
                <div className="font-semibold text-[#1A2230] dark:text-white">Admin Manager</div>
                <div className="text-[#5A6577] dark:text-[#9BA6B5] truncate">admin@hotel.local</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('reception@hotel.local', 'reception123')}
                className="text-left px-3 py-2 rounded-md border border-[#E5E0D8] dark:border-[#253447] hover:bg-[#FAF9F6] dark:hover:bg-[#1D2B3D] text-xs transition-colors"
              >
                <div className="font-semibold text-[#1A2230] dark:text-white">Receptionist</div>
                <div className="text-[#5A6577] dark:text-[#9BA6B5] truncate">reception@hotel.local</div>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
