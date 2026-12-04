import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/modules/shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { Input } from '@/modules/shared/components/ui/input';
import { Label } from '@/modules/shared/components/ui/label';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { authService } from '@/modules/shared/services/authService';
import { useAppDispatch } from '@/redux/hooks';
import { setSession } from '@/redux/slices/authSlice';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';

const loginSchema = z.object({
  username: z.string().min(2, 'Enter a valid username'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: 'admin',
      password: 'password123',
    },
  });

  const performLogin = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      const session = await authService.login(values);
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
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = (username: string) => {
    setValue('username', username);
    setValue('password', 'password123');
    void performLogin({ username, password: 'password123' });
  };

  return (
    <div className="w-full max-w-md space-y-4">
      <div className="flex flex-col items-center text-center space-y-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#123B32] text-white shadow-sm">
          <ShieldCheck className="h-7 w-7 text-[#16A36A]" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">VisionGuard AI</h1>
        <p className="text-sm text-slate-500">
          Centralized AI Camera Monitoring &amp; Fault Detection
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sign in to your account</CardTitle>
          <CardDescription>
            Data Mode: <span className="font-semibold uppercase text-[#123B32]">{env.dataMode}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(performLogin)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input id="username" type="text" placeholder="Enter username" {...register('username')} />
              {errors.username && <p className="text-xs text-red-600">{errors.username.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" {...register('password')} />
              {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          {env.dataMode === 'mock' && (
            <div className="mt-5 border-t border-[#E2E8F0] pt-4">
              <p className="mb-2.5 text-xs font-medium text-slate-500">Quick Demo Access (Mock Mode):</p>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => quickLogin('admin')}
                  disabled={submitting}
                >
                  Super Admin
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => quickLogin('sophia.alvarez')}
                  disabled={submitting}
                >
                  Admin
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => quickLogin('customer')}
                  disabled={submitting}
                >
                  User
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
