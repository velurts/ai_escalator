import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Card } from '@/modules/shared/components/ui/card';
import { ROUTES } from '@/config/routes';

export function UnauthorizedPage() {
  return (
    <Card className="max-w-md p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-bold text-slate-900">Session Required</h1>
      <p className="mt-2 text-sm text-slate-500">
        Your session has expired or you are not signed in. Please sign in to continue.
      </p>
      <Button asChild className="mt-5">
        <Link to={ROUTES.LOGIN}>Go to Login</Link>
      </Button>
    </Card>
  );
}
