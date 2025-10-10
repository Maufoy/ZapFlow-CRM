import {
  Users,
  MessageSquare,
  Clock,
  MessageCircle,
  TrendingUp,
  TrendingDown,
  BarChart2,
  PieChart,
  LineChart as LineChartIcon,
} from 'lucide-react';
import type { User, Tag, Lead, Conversation, Template, Kpi, PipelineStage } from './types';

export const users: User[] = [
  { id: 'u1', name: 'Marcos', email: 'marcos@example.com', avatarUrl: 'https://picsum.photos/seed/1/40/40', role: 'vendedor', active: true },
  { id: 'u2', name: 'Ana', email: 'ana@example.com', avatarUrl: 'https://picsum.photos/seed/2/40/40', role: 'gestor', active: true },
  { id: 'u3', name: 'Carlos', email: 'carlos@example.com', avatarUrl: 'https://picsum.photos/seed/3/40/40', role: 'admin', active: true },
  { id: 'u4', name: 'Sofia', email: 'sofia@example.com', avatarUrl: 'https://picsum.photos/seed/4/40/40', role: 'vendedor', active: false },
];

export const tags: Tag[] = [
  { id: 't1', name: 'Fisk', color: 'bg-blue-500' },
  { id: 't2', name: 'Piticas XP', color: 'bg-red-500' },
  { id: 't3', name: 'Kopenhagen', color: 'bg-yellow-500' },
  { id: 't4', name: 'Forte Imobiliária', color: 'bg-green-500' },
  { id: 't5', name: 'Prioridade', color: 'bg-purple-500' },
];

export const pipelineStages: PipelineStage[] = ['Novo', 'Qualificando', 'Negociação', 'Ganhou', 'Perdido'];

const now = new Date();

export const conversations: Conversation[] = [
  {
    id: 'c1',
    contact: { name: 'Cliente Fisk', phone: '+55 11 98765-4321', avatarUrl: 'https://picsum.photos/seed/101/40/40' },
    tags: [tags[0], tags[4]],
    stage: 'Qualificando',
    owner: users[0],
    origin: 'Meta Lead Ads',
    lastContactISO: new Date(now.getTime() - 10 * 60 * 1000).toISOString(),
    slaStatus: 'verde',
    unreadCount: 2,
    status: 'aguardando',
    messages: [
      { id: 'm1-1', type: 'out', text: 'Olá! Vimos seu interesse em nossos cursos de inglês.', timeISO: new Date(now.getTime() - 20 * 60 * 1000).toISOString(), status: 'read' },
      { id: 'm1-2', type: 'in', text: 'Oi, sim. Gostaria de saber mais sobre os horários.', timeISO: new Date(now.getTime() - 12 * 60 * 1000).toISOString(), status: 'read' },
      { id: 'm1-3', type: 'in', text: 'E os preços também, por favor.', timeISO: new Date(now.getTime() - 11 * 60 * 1000).toISOString(), status: 'read' },
    ],
  },
  {
    id: 'c2',
    contact: { name: 'Lead Piticas', phone: '+55 21 91234-5678', avatarUrl: 'https://picsum.photos/seed/102/40/40' },
    tags: [tags[1]],
    stage: 'Novo',
    owner: users[0],
    origin: 'WhatsApp',
    lastContactISO: new Date(now.getTime() - 35 * 60 * 1000).toISOString(),
    slaStatus: 'amarelo',
    unreadCount: 1,
    status: 'novo',
    messages: [
      { id: 'm2-1', type: 'in', text: 'E aí, blz? Vi a camiseta do Star Wars no site. Ainda tem M?', timeISO: new Date(now.getTime() - 35 * 60 * 1000).toISOString(), status: 'delivered' },
    ],
  },
  {
    id: 'c3',
    contact: { name: 'Interessado Kopenhagen', phone: '+55 31 98888-7777', avatarUrl: 'https://picsum.photos/seed/103/40/40' },
    tags: [tags[2]],
    stage: 'Negociação',
    owner: users[1],
    origin: 'Site',
    lastContactISO: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
    slaStatus: 'vermelho',
    unreadCount: 0,
    status: 'respondido',
    messages: [
      { id: 'm3-1', type: 'in', text: 'Queria encomendar uma cesta de dia dos namorados.', timeISO: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(), status: 'read' },
      { id: 'm3-2', type: 'out', text: 'Olá! Claro, temos opções maravilhosas. Vou te mandar o catálogo.', timeISO: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(), status: 'read' },
    ],
  },
    {
    id: 'c4',
    contact: { name: 'Investidor Imobiliário', phone: '+55 41 99999-8888', avatarUrl: 'https://picsum.photos/seed/104/40/40' },
    tags: [tags[3]],
    stage: 'Ganhou',
    owner: users[2],
    origin: 'Instagram',
    lastContactISO: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
    slaStatus: 'verde',
    unreadCount: 0,
    status: 'resolvido',
    messages: [
       { id: 'm4-1', type: 'in', text: 'Vi um anúncio de um apartamento. Podemos agendar uma visita?', timeISO: new Date(now.getTime() - 25 * 60 * 60 * 1000).toISOString(), status: 'read' },
       { id: 'm4-2', type: 'out', text: 'Com certeza! Qual o melhor dia e horário para você?', timeISO: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), status: 'read' },
    ],
  },
];

export const leads: Lead[] = [
  ...conversations.map((c, i) => ({
    id: `l${i+1}`,
    name: c.contact.name,
    phone: c.contact.phone,
    email: `${c.contact.name.toLowerCase().replace(/\s/g, '.')}@email.com`,
    stage: c.stage,
    owner: c.owner,
    value: Math.floor(Math.random() * 5000) + 500,
    origin: c.origin,
    utms: { source: 'google', medium: 'cpc', campaign: 'promo_inverno' },
    tags: c.tags,
    lastContactISO: c.lastContactISO,
    slaStatus: c.slaStatus,
  })),
   {
    id: 'l5',
    name: 'Joana Silva',
    phone: '+55 51 98765-1111',
    email: 'joana.silva@email.com',
    stage: 'Qualificando',
    owner: users[1],
    value: 1200,
    origin: 'Facebook',
    utms: { source: 'facebook', medium: 'cpc', campaign: 'verao_2024' },
    tags: [tags[4]],
    lastContactISO: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    slaStatus: 'verde',
  },
];

export const templates: Template[] = [
  { id: 'tp1', category: 'Boas-vindas', title: 'Saudação Inicial', body: 'Olá! Seja bem-vindo(a) à ZapFlow. Como posso te ajudar hoje?' },
  { id: 'tp2', category: 'Follow-up', title: 'Lembrete Amigável', body: 'Olá! Passando para saber se você teve a chance de avaliar nossa proposta. Alguma dúvida que eu possa esclarecer?' },
  { id: 'tp3', category: 'Lembrete', title: 'Agendamento', body: 'Olá! Só para confirmar nosso agendamento para amanhã às 14h. Até lá!' },
];

export const kpiData: Kpi[] = [
  { title: 'Novas conversas', value: '125', change: '+15.2%', icon: MessageSquare },
  { title: 'Respostas pendentes', value: '8', change: '-5.5%', icon: Clock },
  { title: 'Conversas ativas', value: '32', change: '+10.0%', icon: Users },
  { title: 'Tempo médio 1º contato', value: '12m 45s', change: '-8.2%', icon: MessageCircle },
];

export const messagesByDay = [
  { day: 'Seg', count: 120 },
  { day: 'Ter', count: 180 },
  { day: 'Qua', count: 150 },
  { day: 'Qui', count: 210 },
  { day: 'Sex', count: 250 },
  { day: 'Sáb', count: 190 },
  { day: 'Dom', count: 90 },
];

export const reports = {
  conversionByStage: {
    title: 'Conversão por Etapa',
    icon: TrendingUp,
    type: BarChart2,
    data: [
      { name: 'Novo', value: 100 },
      { name: 'Qualificando', value: 75 },
      { name: 'Negociação', value: 40 },
      { name: 'Ganhou', value: 25 },
    ],
  },
  messagesByChannel: {
    title: 'Mensagens por Canal',
    icon: PieChart,
    type: PieChart,
    data: [
      { name: 'WhatsApp', value: 400 },
      { name: 'Instagram', value: 300 },
      { name: 'Site', value: 200 },
      { name: 'Meta Lead Ads', value: 100 },
    ],
  },
  avgFirstContact: {
    title: 'Tempo Médio até 1º Contato (min)',
    icon: Clock,
    type: LineChartIcon,
    data: [
      { name: 'Jan', value: 15 },
      { name: 'Fev', value: 12 },
      { name: 'Mar', value: 10 },
      { name: 'Abr', value: 11 },
      { name: 'Mai', value: 9 },
    ],
  },
  topTags: {
    title: 'Top Tags',
    icon: TrendingDown,
    type: BarChart2,
    data: [
      { name: 'Fisk', value: 80 },
      { name: 'Prioridade', value: 65 },
      { name: 'Piticas XP', value: 50 },
      { name: 'Kopenhagen', value: 30 },
      { name: 'Forte Imobiliária', value: 20 },
    ],
  },
};
