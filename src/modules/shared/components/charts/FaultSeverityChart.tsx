import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import type { DistributionItem } from '@/modules/shared/types';

const DEFAULT_COLORS = ['#16A36A', '#DC2626', '#D97706', '#0EA5E9', '#64748B'];

interface FaultSeverityChartProps {
  data: DistributionItem[];
  title?: string;
  description?: string;
}

export function FaultSeverityChart({
  data,
  title = 'Distribution Overview',
  description = 'Breakdown by category',
}: FaultSeverityChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="48%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {data.map((entry, idx) => (
                  <Cell key={entry.name} fill={entry.color ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
