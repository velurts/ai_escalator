import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/modules/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/modules/shared/components/ui/dialog';
import { Input } from '@/modules/shared/components/ui/input';
import { Label } from '@/modules/shared/components/ui/label';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { authService } from '@/modules/shared/services/authService';
import { getReadableErrorMessage, normalizeApiError } from '@/modules/shared/utils/errorHandler';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(6, 'New password must be at least 6 characters')
      .max(64, 'New password must be at most 64 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pendingValues, setPendingValues] = useState<ChangePasswordFormValues | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = (values: ChangePasswordFormValues) => {
    setPendingValues(values);
  };

  const handleConfirmChange = async () => {
    if (!pendingValues) return;
    setSubmitting(true);
    try {
      const res = await authService.changePassword({
        currentPassword: pendingValues.currentPassword,
        newPassword: pendingValues.newPassword,
      });
      setPendingValues(null);
      reset();
      onOpenChange(false);
      setSuccessMessage(res?.message ?? 'Password changed successfully.');
    } catch (err) {
      setPendingValues(null);
      const normalized = normalizeApiError(err);
      const msg = getReadableErrorMessage(err, 'Unable to change password.');
      if (normalized.status === 400 && msg.toLowerCase().includes('current password')) {
        setError('currentPassword', { message: msg });
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) reset();
          onOpenChange(next);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="space-y-5">
            <div className="space-y-1">
              <div className="space-y-2">
                <Label htmlFor="current-password">Current Password</Label>
                <div className="relative">
                  <Input
                    id="current-password"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="pr-10"
                    {...register('currentPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                    aria-label={showCurrent ? 'Hide password' : 'Show password'}
                  >
                    {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {errors.currentPassword && (
                <p className="text-[13px] font-medium text-red-600">{errors.currentPassword.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="pr-10"
                    {...register('newPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                    aria-label={showNew ? 'Hide password' : 'Show password'}
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {errors.newPassword && (
                <p className="text-[13px] font-medium text-red-600">{errors.newPassword.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  {...register('confirmPassword')}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-[13px] font-medium text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Updating...' : 'Update Password'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingValues)}
        onOpenChange={(next) => !next && setPendingValues(null)}
        title="Confirm Password Change"
        description="Are you sure you want to update your account password?"
        confirmLabel="Change Password"
        variant="warning"
        isLoading={submitting}
        onConfirm={handleConfirmChange}
      />

      <SuccessDialog
        open={Boolean(successMessage)}
        onOpenChange={(next) => !next && setSuccessMessage(null)}
        title="Password Changed"
        message={successMessage ?? ''}
      />
    </>
  );
}
