'use client';
import type { LucideIcon } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';

export type Company = {
  id?: string; // id is optional as it's embedded
  name: string;
  logoUrl?: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: 'admin' | 'gestor' | 'vendedor';
  active: boolean;
  company?: Company;
};

export type Tag = {
  id: string;
  name: string;
  color: string;
};

export type PipelineStage = {
  id: string;
  name: string;
  order: number;
  userId: string;
};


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
  stage: string; // The name of the pipeline stage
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
  direction: 'in' | 'out';
  text: string;
  timestamp: Timestamp;
  status?: 'sent' | 'delivered' | 'read';
  pushName?: string;
  raw?: object;
};

export type Conversation = {
  id: string;
  contact: Contact;
  tags: Tag[];
  stage: string; // The name of the pipeline stage
  owner: User;
  origin: string;
  lastContactISO: string;
  slaStatus: 'verde' | 'amarelo' | 'vermelho';
  unreadCount: number;
  status: 'novo' | 'aguardando' | 'respondido' | 'resolvido';
  lastMessage?: string;
  value: number;
  userId: string;
};

export type Kpi = {
  title: string;
  value: string;
  change: string;
  icon: LucideIcon;
};

export type WhatsappInstance = {
  id: string;
  userId: string;
  instanceName: string;
  isConnected: boolean;
};

export type Template = {
  id: string;
  category: string;
  title: string;
  body: string;
  userId: string;
  shortcut?: string;
};
