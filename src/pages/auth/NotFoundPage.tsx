import { FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/config/routes';

export function NotFoundPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const homePath = !isAuthenticated
    ? ROUTES.LOGIN
    : isAdmin
    ? ROUTES.ADMIN.DASHBOARD
    : ROUTES.USER.DASHBOARD;

  return (
    <Card className="max-w-md p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
        <FileQuestion className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-bold text-slate-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-500">
        The page you requested does not exist or may have been moved.
      </p>
      <Button asChild className="mt-5">
        <Link to={homePath}>{isAuthenticated ? 'Return to Dashboard' : 'Go to Login'}</Link>
      </Button>
    </Card>
  );
}
