'use client';
import AppLayout from '@/components/app/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { reports } from '@/lib/mock-data';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

const chartComponents = {
  BarChart: ({ data }: { data: any[] }) => (
    <BarChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
      <YAxis stroke="hsl(var(--muted-foreground))" />
      <Tooltip
        cursor={{ fill: 'hsl(var(--accent))', opacity: 0.1 }}
        contentStyle={{
          backgroundColor: 'hsl(var(--background))',
          borderColor: 'hsl(var(--border))',
        }}
      />
      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
    </BarChart>
  ),
  PieChart: ({ data }: { data: any[] }) => (
    <PieChart>
      <Tooltip
        contentStyle={{
          backgroundColor: 'hsl(var(--background))',
          borderColor: 'hsl(var(--border))',
        }}
      />
      <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100}>
        {data.map((entry, index) => (
          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
        ))}
      </Pie>
    </PieChart>
  ),
  LineChart: ({ data }: { data: any[] }) => (
    <LineChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
      <YAxis stroke="hsl(var(--muted-foreground))" />
      <Tooltip
        contentStyle={{
          backgroundColor: 'hsl(var(--background))',
          borderColor: 'hsl(var(--border))',
        }}
      />
      <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} />
    </LineChart>
  ),
};


// Mapeia os nomes dos componentes para os componentes reais
const componentMap = {
    'BarChart2': chartComponents.BarChart,
    'PieChart': chartComponents.PieChart,
    'LineChartIcon': chartComponents.LineChart
}

export default function ReportsPage() {
    const { user, isAuthLoading } = useAuth();
    const router = useRouter();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    useEffect(() => {
        if (isClient && !isAuthLoading && !user) {
        router.push('/login');
        }
    }, [user, isAuthLoading, isClient, router]);

    if (!isClient || isAuthLoading || !user) {
        return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
    }
    
    const reportList = Object.values(reports);

    return (
        <AppLayout>
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Relatórios</h1>
            <div className="grid gap-6 md:grid-cols-2">
            {reportList.map((report) => {
                const ChartComponent = componentMap[report.type.displayName as keyof typeof componentMap];
                if (!ChartComponent) return null;
                
                return (
                <Card key={report.title}>
                    <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <report.icon className="h-5 w-5 text-muted-foreground" />
                        {report.title}
                    </CardTitle>
                    </CardHeader>
                    <CardContent>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                        <ChartComponent data={report.data} />
                        </ResponsiveContainer>
                    </div>
                    </CardContent>
                </Card>
                );
            })}
            </div>
        </div>
        </AppLayout>
    );
}
