import { ReactElement } from "react";

export type BoxProps = {
  children: ReactElement;
};

export type DefaultFormDataT = {
  title: string;
  amount: string | number;
  category: string;
  img: string;
};

export type FormDataT = {
  setMessage: any;
  isOnline: boolean;
  loadExpenses: any;
  updatePendingCount: any;
};

export type StatusBarT = {
  isOnline: boolean;
  message: string;
  pendingCount: number;
};

export type NotificationActionT = {
  action: string;
  title: string;
  icon?: string;
  url?: string;
};

export type NotificationPayloadT = {
  title: string;
  body: string;
  icon?: string;
  image?: string;
  badge?: string;
  url?: string;
  timestamp?: number;
  actions?: NotificationActionT[];
  requireInteraction?: boolean;
  tag?: string;
  data?: any;
};

export type MessageType = {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
};

export type SharedFile = {
  name: string;
  type: string;
  size: number;
  lastModified?: number;
  file?: File;
};
