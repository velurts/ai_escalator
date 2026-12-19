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
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setAuthError, setSession } from '@/redux/slices/authSlice';
import logo from '../../../../assets/icons/aiescalator_logo.svg';

const supportsTextSecurity =
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('-webkit-text-security', 'disc');

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const persistedAuthError = useAppSelector((s) => s.auth.authError);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [usernameUnlocked, setUsernameUnlocked] = useState(false);
  const [passwordUnlocked, setPasswordUnlocked] = useState(false);

  const {
    register,
    handleSubmit,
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
    let target: string = ROUTES.USER.DASHBOARD;
    if (role === 'Super Admin') {
      target = ROUTES.SUPER_ADMIN.ORGANIZATIONS;
    } else if (role === 'Admin') {
      const orgs = session.user.orgs ?? [];
      target =
        orgs.length === 1
          ? ROUTES.ADMIN.DASHBOARD
          : ROUTES.ADMIN.SELECT_ORGANIZATION;
    }

    navigate(target, { replace: true });
  };

  const performLogin = async (values: LoginFormValues) => {
    setSubmitting(true);
    setServerError(null);
    dispatch(setAuthError(null));
    try {
      const session = await authService.login(values);
      completeLogin(session);
    } catch (err) {
      setServerError(getReadableErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = serverError || persistedAuthError;

  const inputClass =
    'h-12 w-full rounded-xl border border-emerald-200/80 bg-white pl-11 pr-11 text-sm text-[#0E2F28] placeholder:text-slate-400 shadow-xs outline-none transition focus:border-[#16A36A] focus:ring-2 focus:ring-[#16A36A]/20';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-[#081F1A] via-[#0F352C] to-[#134639]">
      {/* Architectural grid + emerald glow backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(167, 243, 208, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(167, 243, 208, 0.14) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#16A36A]/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1360px] flex-col justify-between gap-10 p-6 md:p-10 lg:flex-row lg:items-stretch">
        {/* Left: Brand & Editorial Headline */}
        <div className="flex flex-1 flex-col justify-between lg:py-3">
          <div className="flex items-center gap-3">
            <div>
              <img className="w-12" src={logo} alt="" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">AI Escalator</span>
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
            </div>

            <form onSubmit={handleSubmit(performLogin)} autoComplete="off" className="mt-6 space-y-4">
              {/* Username */}
              <div className="space-y-2">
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
                  <p className="!mt-1 text-xs text-red-600">{errors.username.message}</p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-2">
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
                  <p className="!mt-1 text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              {displayError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 animate-dropdown-in"
                >
                  {displayError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="!mt-6 h-12 w-full rounded-xl bg-gradient-to-r from-[#123B32] to-[#16A36A] text-sm font-semibold text-white shadow-md shadow-emerald-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Logging in...' : 'Log in'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
