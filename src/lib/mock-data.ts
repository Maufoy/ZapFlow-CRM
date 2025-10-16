'use client';
import {
  Users,
  MessageSquare,
  Clock,
  MessageCircle,
} from 'lucide-react';
import type { User, Tag, Conversation, Template, Kpi } from './types';
import { COMPANY } from './company';

const now = new Date();

const mockDataTenant = {
  "fisk-macapa": {
    initialUsers: [
      { id: 'u1', name: 'Marcos', email: 'marcos@example.com', avatarUrl: 'https://picsum.photos/seed/1/40/40', role: 'vendedor', active: true },
      { id: 'u2', name: 'Ana', email: 'ana@example.com', avatarUrl: 'https://picsum.photos/seed/2/40/40', role: 'gestor', active: true },
      { id: 'celmcp', name: 'Carlos', email: 'a.alfaia@yahoo.com', avatarUrl: 'https://picsum.photos/seed/3/40/40', role: 'admin', active: true },
      { id: 'u4', name: 'Sofia', email: 'sofia@example.com', avatarUrl: 'https://picsum.photos/seed/4/40/40', role: 'vendedor', active: false },
    ],
    tags: [
      { id: 't1', name: 'Inglês Adulto', color: 'bg-blue-100 text-blue-700 border-blue-200' },
      { id: 't2', name: 'Inglês Kids', color: 'bg-pink-100 text-pink-700 border-pink-200' },
      { id: 't3', name: 'Espanhol', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
      { id: 't4', name: 'Promoção', color: 'bg-green-100 text-green-700 border-green-200' },
      { id: 't5', name: 'Prioridade', color: 'bg-purple-100 text-purple-700 border-purple-200' },
    ],
    conversations: [
       {
        id: 'c1',
        contact: { name: 'Mariana Silva', phone: '+55 96 98765-4321', avatarUrl: 'https://picsum.photos/seed/101/40/40' },
        tags: [{ id: 't1', name: 'Inglês Adulto', color: 'bg-blue-100 text-blue-700 border-blue-200' }, { id: 't5', name: 'Prioridade', color: 'bg-purple-100 text-purple-700 border-purple-200' }],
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
        tags: [{ id: 't2', name: 'Inglês Kids', color: 'bg-pink-100 text-pink-700 border-pink-200' }],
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
  }
}

const currentCompanyId = COMPANY.id as keyof typeof mockDataTenant;
const tenantData = mockDataTenant[currentCompanyId];

if (!tenantData) {
  throw new Error(`Dados da empresa não encontrados para o ID: ${COMPANY.id}`);
}

export const users: User[] = tenantData.initialUsers;
export const tags: Tag[] = tenantData.tags;
export const conversations: Conversation[] = tenantData.conversations;
export const templates: Template[] = tenantData.templates;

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
