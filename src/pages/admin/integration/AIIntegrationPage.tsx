import { Cpu, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useAIIntegrationStatus } from '@/queries/systemQueries';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatRelativeTime } from '@/utils/formatters';

export function AIIntegrationPage() {
  const { data = [], isLoading, isError, error, refetch, isFetching } = useAIIntegrationStatus();

  if (isLoading) return <LoadingSkeleton rows={4} />;
  if (isError) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load AI integration status.')}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Integration Status"
        description="External R&D video ingestion and AI fault-detection pipeline health reported by backend APIs."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'AI Integration Status' },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.map((svc) => (
          <Card key={svc.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#123B32]/10 text-[#123B32]">
                  <Cpu className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm">{svc.serviceName}</CardTitle>
                  <p className="text-xs text-slate-500">
                    {svc.provider} • {svc.version}
                  </p>
                </div>
              </div>
              <StatusBadge status={svc.status} />
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2 pt-2 text-xs">
              <div className="rounded-[8px] bg-slate-50 p-2.5">
                <p className="text-slate-500">Latency</p>
                <p className="font-semibold text-slate-900">{svc.latencyMs} ms</p>
              </div>
              <div className="rounded-[8px] bg-slate-50 p-2.5">
                <p className="text-slate-500">Active Streams</p>
                <p className="font-semibold text-slate-900">{svc.activeStreams}</p>
              </div>
              <div className="rounded-[8px] bg-slate-50 p-2.5">
                <p className="text-slate-500">Heartbeat</p>
                <p className="font-semibold text-slate-900">{formatRelativeTime(svc.lastHeartbeat)}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
