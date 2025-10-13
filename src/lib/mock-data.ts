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
import { COMPANY } from './company';

const now = new Date();

const mockDataTenant = {
  "fisk-macapa": {
    users: [
      { id: 'u1', name: 'Marcos', email: 'marcos@example.com', avatarUrl: 'https://picsum.photos/seed/1/40/40', role: 'vendedor', active: true },
      { id: 'u2', name: 'Ana', email: 'ana@example.com', avatarUrl: 'https://picsum.photos/seed/2/40/40', role: 'gestor', active: true },
      { id: 'celmcp', name: 'Carlos', email: 'a.alfaia@yahoo.com', avatarUrl: 'https://picsum.photos/seed/3/40/40', role: 'admin', active: true },
      { id: 'u4', name: 'Sofia', email: 'sofia@example.com', avatarUrl: 'https://picsum.photos/seed/4/40/40', role: 'vendedor', active: false },
    ],
    tags: [
      { id: 't1', name: 'Inglês Adulto', color: 'bg-blue-500' },
      { id: 't2', name: 'Inglês Kids', color: 'bg-pink-500' },
      { id: 't3', name: 'Espanhol', color: 'bg-yellow-500' },
      { id: 't4', name: 'Promoção', color: 'bg-green-500' },
      { id: 't5', name: 'Prioridade', color: 'bg-purple-500' },
    ],
    pipelineStages: ['Novo Lead', 'Contato', 'Visita Agendada', 'Matriculado', 'Perdido'],
    conversations: [
       {
        id: 'c1',
        contact: { name: 'Mariana Silva', phone: '+55 96 98765-4321', avatarUrl: 'https://picsum.photos/seed/101/40/40' },
        tags: [{ id: 't1', name: 'Inglês Adulto', color: 'bg-blue-500' }, { id: 't5', name: 'Prioridade', color: 'bg-purple-500' }],
        stage: 'Contato',
        owner: { id: 'u1', name: 'Marcos', email: 'marcos@example.com', avatarUrl: 'https://picsum.photos/seed/1/40/40', role: 'vendedor', active: true },
        origin: 'Meta Lead Ads',
        lastContactISO: new Date(now.getTime() - 10 * 60 * 1000).toISOString(),
        slaStatus: 'verde',
        unreadCount: 2,
        status: 'aguardando',
        messages: [
          { id: 'm1-1', type: 'out', text: 'Olá! Vimos seu interesse em nossos cursos de inglês na Fisk Macapá.', timeISO: new Date(now.getTime() - 20 * 60 * 1000).toISOString(), status: 'read' },
          { id: 'm1-2', type: 'in', text: 'Oi, sim. Gostaria de saber mais sobre os horários.', timeISO: new Date(now.getTime() - 12 * 60 * 1000).toISOString(), status: 'read' },
          { id: 'm1-3', type: 'in', text: 'E os preços também, por favor.', timeISO: new Date(now.getTime() - 11 * 60 * 1000).toISOString(), status: 'read' },
        ],
      },
       {
        id: 'c2',
        contact: { name: 'João Pereira', phone: '+55 96 91234-5678', avatarUrl: 'https://picsum.photos/seed/102/40/40' },
        tags: [{ id: 't2', name: 'Inglês Kids', color: 'bg-pink-500' }],
        stage: 'Novo Lead',
        owner: { id: 'u1', name: 'Marcos', email: 'marcos@example.com', avatarUrl: 'https://picsum.photos/seed/1/40/40', role: 'vendedor', active: true },
        origin: 'WhatsApp',
        lastContactISO: new Date(now.getTime() - 35 * 60 * 1000).toISOString(),
        slaStatus: 'amarelo',
        unreadCount: 1,
        status: 'novo',
        messages: [
          { id: 'm2-1', type: 'in', text: 'Bom dia, gostaria de informações sobre o curso para crianças.', timeISO: new Date(now.getTime() - 35 * 60 * 1000).toISOString(), status: 'delivered' },
        ],
      },
    ],
    templates: [
      { id: 'tp1', category: 'Boas-vindas', title: 'Saudação Fisk', body: 'Olá! Seja bem-vindo(a) à Fisk Macapá. Como posso te ajudar hoje?' },
      { id: 'tp2', category: 'Follow-up', title: 'Lembrete de Proposta', body: 'Olá! Passando para saber se você teve a chance de avaliar nossa proposta do curso. Alguma dúvida que eu possa esclarecer?' },
      { id: 'tp3', category: 'Agendamento', title: 'Confirmação de Visita', body: 'Olá! Só para confirmar sua visita à nossa escola amanhã às 14h. Até lá!' },
    ],
     reports: {
      conversionByStage: {
        title: 'Conversão por Etapa',
        icon: TrendingUp,
        type: BarChart2,
        data: [
          { name: 'Novo', value: 100 },
          { name: 'Contato', value: 80 },
          { name: 'Visita', value: 50 },
          { name: 'Matriculado', value: 30 },
        ],
      },
      messagesByChannel: {
        title: 'Leads por Canal',
        icon: PieChart,
        type: PieChart,
        data: [
          { name: 'WhatsApp', value: 250 },
          { name: 'Instagram', value: 150 },
          { name: 'Site', value: 100 },
          { name: 'Meta Lead Ads', value: 200 },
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
          { name: 'Inglês Adulto', value: 80 },
          { name: 'Prioridade', value: 65 },
          { name: 'Inglês Kids', value: 50 },
          { name: 'Espanhol', value: 30 },
          { name: 'Promoção', value: 20 },
        ],
      },
    },
  }
}

const currentCompanyId = COMPANY.id as keyof typeof mockDataTenant;
const tenantData = mockDataTenant[currentCompanyId];

if (!tenantData) {
  throw new Error(`Dados da empresa não encontrados para o ID: ${COMPANY.id}`);
}

export const users: User[] = tenantData.users;
export const tags: Tag[] = tenantData.tags;
export const pipelineStages: PipelineStage[] = tenantData.pipelineStages;
export const conversations: Conversation[] = tenantData.conversations;
export const templates: Template[] = tenantData.templates;
export const reports = tenantData.reports;

export const leads: Lead[] = [
  ...conversations.map((c, i) => ({
    id: `l${i+1}`,
    name: c.contact.name,
    phone: c.contact.phone,
    email: `${c.contact.name.toLowerCase().replace(/\s/g, '.')}@email.com`,
    stage: c.stage,
    owner: c.owner,
    value: Math.floor(Math.random() * 500) + 50, // Valor de mensalidade
    origin: c.origin,
    utms: { source: 'google', medium: 'cpc', campaign: 'volta_aulas_2024' },
    tags: c.tags,
    lastContactISO: c.lastContactISO,
    slaStatus: c.slaStatus,
  })),
   {
    id: 'l5',
    name: 'Ana Costa',
    phone: '+55 96 98765-1111',
    email: 'ana.costa@email.com',
    stage: 'Visita Agendada',
    owner: users[1],
    value: 250,
    origin: 'Facebook',
    utms: { source: 'facebook', medium: 'cpc', campaign: 'verao_2024' },
    tags: [tags[4]],
    lastContactISO: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    slaStatus: 'verde',
  },
];

export const kpiData: Kpi[] = [
  { title: 'Novos leads', value: '125', change: '+15.2%', icon: MessageSquare },
  { title: 'Respostas pendentes', value: '8', change: '-5.5%', icon: Clock },
  { title: 'Visitas agendadas', value: '12', change: '+10.0%', icon: Users },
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
