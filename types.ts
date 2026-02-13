export enum ViewState {
  OVERVIEW = 'OVERVIEW',
  ARCHITECTURE = 'ARCHITECTURE',
  DATABASE = 'DATABASE',
  AUTH = 'AUTH',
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