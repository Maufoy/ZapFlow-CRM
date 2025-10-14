'use client';
import AppLayout from '@/components/app/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import type { Conversation } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart as PieChartIcon, BarChart2, Users } from 'lucide-react';

const COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

function ReportsSkeleton() {
    return (
        <div className="grid gap-6 md:grid-cols-2">
            {[...Array(4)].map((_, i) => (
                <Card key={i}>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/2" />
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <Skeleton className="h-full w-full" />
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}


export default function ReportsPage() {
    const { user, isAuthLoading } = useAuth();
    const router = useRouter();
    const firestore = useFirestore();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const conversationsQuery = useMemoFirebase(() => {
        if (!user || !firestore) return null;
        return query(collection(firestore, `users/${user.uid}/conversations`));
    }, [firestore, user]);

    const { data: conversations, isLoading: isConversationsLoading } = useCollection<Conversation>(conversationsQuery);

    const leadsByOrigin = useMemo(() => {
        if (!conversations) return [];
        const counts = conversations.reduce((acc, conv) => {
            const origin = conv.origin || 'Desconhecida';
            acc[origin] = (acc[origin] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [conversations]);
    
    const leadsByStage = useMemo(() => {
        if (!conversations) return [];
        const counts = conversations.reduce((acc, conv) => {
            const stage = conv.stage || 'Sem etapa';
            acc[stage] = (acc[stage] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [conversations]);

    const leadsByOwner = useMemo(() => {
        if (!conversations) return [];
        const counts = conversations.reduce((acc, conv) => {
            const ownerName = conv.owner?.name || 'Sem responsável';
            acc[ownerName] = (acc[ownerName] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [conversations]);


    useEffect(() => {
        if (isClient && !isAuthLoading && !user) {
            router.push('/login');
        }
    }, [user, isAuthLoading, isClient, router]);

    if (!isClient || isAuthLoading || !user || isConversationsLoading) {
        return (
             <AppLayout>
                <div className="space-y-6">
                    <h1 className="text-3xl font-bold tracking-tight">Relatórios</h1>
                    <ReportsSkeleton />
                </div>
            </AppLayout>
        )
    }
    
    const reports = [
        {
            title: 'Leads por Canal de Origem',
            icon: PieChartIcon,
            component: (
                 <PieChart>
                    <Tooltip
                        contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        borderColor: 'hsl(var(--border))',
                        }}
                    />
                    <Pie data={leadsByOrigin} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                        {leadsByOrigin.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Legend />
                </PieChart>
            )
        },
        {
            title: 'Leads por Etapa do Funil',
            icon: BarChart2,
            component: (
                <BarChart data={leadsByStage}>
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
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}>
                         {leadsByStage.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Bar>
                </BarChart>
            )
        },
        {
            title: 'Leads por Responsável',
            icon: Users,
            component: (
                <BarChart data={leadsByOwner} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" stroke="hsl(var(--muted-foreground))" />
                    <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" width={80} />
                    <Tooltip
                        cursor={{ fill: 'hsl(var(--accent))', opacity: 0.1 }}
                        contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        borderColor: 'hsl(var(--border))',
                        }}
                    />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]}>
                         {leadsByOwner.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Bar>
                </BarChart>
            )
        }
    ]

    return (
        <AppLayout>
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Relatórios</h1>
            {conversations && conversations.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2">
                {reports.map((report) => (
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
                                {report.component}
                            </ResponsiveContainer>
                        </div>
                        </CardContent>
                    </Card>
                ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 text-center">
                    <BarChart2 className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-semibold">Sem dados para exibir</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                       Ainda não há conversas para gerar relatórios. Comece a interagir com os leads!
                    </p>
                </div>
            )}
        </div>
        </AppLayout>
    );
}
