import type { LucideIcon } from 'lucide-react';

export type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: 'admin' | 'gestor' | 'vendedor';
  active: boolean;
};

export type Tag = {
  id: string;
  name: string;
  color: string;
};

export type PipelineStage = 'Novo' | 'Qualificando' | 'Negociação' | 'Ganhou' | 'Perdido';

export type Lead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  stage: PipelineStage;
  owner: User;
  value: number;
  origin: string;
  utms: {
    source: string;
    medium: string;
    campaign: string;
  };
  tags: Tag[];
  lastContactISO: string;
  slaStatus: 'verde' | 'amarelo' | 'vermelho';
};

export type Message = {
  id: string;
  type: 'in' | 'out';
  text: string;
  timeISO: string;
  status: 'sent' | 'delivered' | 'read';
  attachments?: {
    type: 'img' | 'pdf' | 'doc';
    url: string;
    name: string;
  }[];
};

export type Conversation = {
  id: string;
  contact: {
    name: string;
    phone: string;
    avatarUrl: string;
  };
  tags: Tag[];
  stage: PipelineStage;
  owner: User;
  origin: string;
  lastContactISO: string;
  slaStatus: 'verde' | 'amarelo' | 'vermelho';
  unreadCount: number;
  messages: Message[];
  status: 'novo' | 'aguardando' | 'respondido' | 'resolvido';
};

export type Template = {
  id: string;
  category: 'Boas-vindas' | 'Follow-up' | 'Lembrete';
  title: string;
  body: string;
};

export type Kpi = {
  title: string;
  value: string;
  change: string;
  icon: LucideIcon;
};
