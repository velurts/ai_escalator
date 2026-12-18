import { useState, type CSSProperties } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { ROUTES } from '@/config/routes';
import { authService } from '@/modules/shared/services/authService';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { useAppDispatch } from '@/redux/hooks';
import { setSession } from '@/redux/slices/authSlice';
import logo from "../../../../assets/icons/aiescalator_logo.svg"

const supportsTextSecurity =
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('-webkit-text-security', 'disc');

const loginSchema = z.object({
  username: z.string().min(2, 'Enter a valid username'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [usernameUnlocked, setUsernameUnlocked] = useState(false);
  const [passwordUnlocked, setPasswordUnlocked] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const completeLogin = (session: Awaited<ReturnType<typeof authService.login>>) => {
    dispatch(setSession(session));
    toast.success(`Welcome back, ${session.user.fullName}`);

    const role = session.user.role;
    const target =
      role === 'Super Admin'
        ? ROUTES.SUPER_ADMIN.DASHBOARD
        : role === 'Admin'
          ? ROUTES.ADMIN.DASHBOARD
          : ROUTES.USER.DASHBOARD;

    navigate(target, { replace: true });
  };

  const performLogin = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      const session = await authService.login(values);
      completeLogin(session);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (username: string) => {
    setValue('username', username);
    setValue('password', 'password123');
    setSubmitting(true);
    try {
      const session = await authService.demoLogin(username);
      completeLogin(session);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'h-12 w-full rounded-xl border border-emerald-200/80 bg-white pl-11 pr-11 text-sm text-[#0E2F28] placeholder:text-slate-400 shadow-xs outline-none transition focus:border-[#16A36A] focus:ring-2 focus:ring-[#16A36A]/20';

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-gradient-to-br from-[#081F1A] via-[#0F352C] to-[#134639]">
      {/* Architectural grid + emerald glow backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(167, 243, 208, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(167, 243, 208, 0.14) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div className="pointer-events-none fixed -left-24 -top-24 h-96 w-96 rounded-full bg-[#16A36A]/25 blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />

      <div className="relative mx-auto flex min-h-full w-full max-w-[1360px] flex-col justify-between gap-10 p-6 md:p-10 lg:flex-row lg:items-stretch">
        {/* Left: Brand & Editorial Headline */}
        <div className="flex flex-1 flex-col justify-between lg:py-3">
          <div className="flex items-center gap-3">
            {/* <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A36A] text-white shadow-lg shadow-emerald-950/40">
              <ShieldCheck className="h-5 w-5" />
            </div> */}
            <div>
              <img className='w-12' src={logo} alt="" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">AI Escalator</span>
              {/* <p className="text-[11px] font-medium uppercase tracking-widest text-emerald-300/80">
                VisionGuard Platform
              </p> */}
            </div>
          </div>

          <div className="my-10 max-w-xl lg:my-0">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-950/50 px-3.5 py-1.5 text-xs font-medium text-emerald-200 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
              Intelligent Lift &amp; Escalator Monitoring
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl md:text-6xl">
              Automating Vertical
              <br />
              <span className="text-emerald-300">Mobility with Smart Technology</span>
            </h1>

            <p className="mt-5 max-w-md text-base leading-relaxed text-emerald-100/80 md:text-lg">
              Monitor every lift and escalator camera, track usage and faults, and manage sites in
              one unified green-tech command center.
            </p>
          </div>

          <div className="hidden flex-wrap items-center gap-3 lg:flex">
            {['Multi-Site Camera Control', 'Lift & Escalator Telemetry', 'Role-Based Access'].map(
              (tag) => (
                <span
                  key={tag}
                  className="rounded-xl border border-emerald-300/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-emerald-100/85 backdrop-blur-sm"
                >
                  {tag}
                </span>
              )
            )}
          </div>
        </div>

        {/* Right: Floating Mint-White Login Card */}
        <div className="flex w-full items-center justify-center lg:w-[460px] lg:flex-none">
          <div className="w-full rounded-[28px] border border-emerald-200/60 bg-[#F4FAF6] px-7 py-9 shadow-2xl shadow-black/30 sm:px-10 sm:py-10">
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-[#0E2F28]">
                Log in to your account
              </h2>
              <p className="mt-1.5 text-xs text-slate-500">
                Enter your credentials to access your role workspace
              </p>
            </div>

            <form onSubmit={handleSubmit(performLogin)} autoComplete="off" className="mt-8 space-y-5">
              {/* Username */}
              <div className="space-y-1.5">
                <label htmlFor="login-user-field" className="text-xs font-semibold text-[#123B32]">
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/70" />
                  <input
                    id="login-user-field"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    readOnly={!usernameUnlocked}
                    onFocus={() => setUsernameUnlocked(true)}
                    placeholder="Enter your username"
                    className={inputClass}
                    {...register('username')}
                  />
                </div>
                {errors.username && (
                  <p className="text-xs text-red-600">{errors.username.message}</p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label htmlFor="login-secret-field" className="text-xs font-semibold text-[#123B32]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700/70" />
                  <input
                    id="login-secret-field"
                    type={showPassword || supportsTextSecurity ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    readOnly={!passwordUnlocked}
                    onFocus={() => setPasswordUnlocked(true)}
                    style={
                      !showPassword && supportsTextSecurity
                        ? ({ WebkitTextSecurity: 'disc' } as CSSProperties)
                        : undefined
                    }
                    placeholder="Enter your password"
                    className={inputClass}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-[#123B32]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="!mt-7 h-12 w-full rounded-xl bg-gradient-to-r from-[#123B32] to-[#16A36A] text-sm font-semibold text-white shadow-md shadow-emerald-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Logging in...' : 'Log in'}
              </button>
            </form>

            {/* <div className="mt-7 border-t border-emerald-200/70 pt-5">
              <p className="mb-2.5 text-center text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Quick Demo Login (Mock Data)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Super Admin', user: 'admin' },
                  { label: 'Admin', user: 'sophia.alvarez' },
                  { label: 'User', user: 'customer' },
                ].map((d) => (
                  <button
                    key={d.user}
                    type="button"
                    onClick={() => void quickDemoLogin(d.user)}
                    disabled={submitting}
                    className="h-9 rounded-lg border border-emerald-200 bg-white text-xs font-semibold text-[#123B32] shadow-2xs transition hover:border-[#16A36A] hover:bg-emerald-50 disabled:opacity-60 cursor-pointer"
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
}
