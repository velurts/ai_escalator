import { Ban } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Card } from '@/modules/shared/components/ui/card';

export function ForbiddenPage() {
  const navigate = useNavigate();
  return (
    <Card className="max-w-md p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
        <Ban className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-bold text-slate-900">Access Restricted</h1>
      <p className="mt-2 text-sm text-slate-500">
        You do not have permission to view this section. Contact your administrator if you require access.
      </p>
      <Button variant="outline" className="mt-5" onClick={() => navigate(-1)}>
        Go Back
      </Button>
    </Card>
  );
}
