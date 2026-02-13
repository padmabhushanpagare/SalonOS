import React from 'react';

export enum ViewState {
  OVERVIEW = 'OVERVIEW',
  ARCHITECTURE = 'ARCHITECTURE',
  BACKEND_STRUCTURE = 'BACKEND_STRUCTURE',
  API_SPEC = 'API_SPEC',
  DATABASE = 'DATABASE',
  AUTH = 'AUTH',
  SUBSCRIPTION = 'SUBSCRIPTION',
  MULTI_BRANCH = 'MULTI_BRANCH',
  UI_UX = 'UI_UX',
  GTM = 'GTM',
  BOOKING = 'BOOKING',
  BILLING = 'BILLING',
  STAFF = 'STAFF',
  INVENTORY = 'INVENTORY',
  CRM = 'CRM',
  ANALYTICS = 'ANALYTICS',
  SERVICES = 'SERVICES',
  DEPLOYMENT = 'DEPLOYMENT',
  BACKGROUND_JOBS = 'BACKGROUND_JOBS',
  CHAT = 'CHAT'
}

export interface NavItem {
  id: ViewState;
  label: string;
  icon: React.ReactNode;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isThinking?: boolean;
}