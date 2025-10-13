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

export type PipelineStage = string;

export type Contact = {
    id: string;
    name: string;
    phone: string;
    avatarUrl?: string;
    email?: string;
}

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
  contact: Contact;
  tags: Tag[];
  stage: PipelineStage;
  owner: User;
  origin: string;
  lastContactISO: string;
  slaStatus: 'verde' | 'amarelo' | 'vermelho';
  unreadCount: number;
  messages?: Message[]; // Tornando opcional, pois virá de subcoleção
  status: 'novo' | 'aguardando' | 'respondido' | 'resolvido';
};

export type Kpi = {
  title: string;
  value: string;
  change: string;
  icon: LucideIcon;
};

export type WhatsappInstance = {
  id?: string;
  userId: string;
  instanceName: string;
  apiKey: string;
  isConnected: boolean;
};
