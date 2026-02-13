import React from 'react';

export enum ViewState {
  OVERVIEW = 'OVERVIEW',
  ARCHITECTURE = 'ARCHITECTURE',
  DATABASE = 'DATABASE',
  AUTH = 'AUTH',
  BOOKING = 'BOOKING',
  BILLING = 'BILLING',
  STAFF = 'STAFF',
  INVENTORY = 'INVENTORY',
  MULTI_BRANCH = 'MULTI_BRANCH',
  CRM = 'CRM',
  ANALYTICS = 'ANALYTICS',
  SERVICES = 'SERVICES',
  DEPLOYMENT = 'DEPLOYMENT',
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