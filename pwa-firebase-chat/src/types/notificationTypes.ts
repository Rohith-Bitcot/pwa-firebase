export type NotificationPermissionReturn = {
  isSupported: boolean;
  isSubscribed: boolean;
  isGranted: boolean;
  isDenied: boolean;
  subscription: PushSubscription | null;
  error: string | null;
  requestPermission: () => Promise<NotificationPermission>;
};

export type PushNotificationOptions = {
  title?: string;
  body: string;
  icon?: string;
  badge?: string;
  image?: string;
  tag?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  data?: any;
  actions?: NotificationAction[];
};

export type NotificationAction = {
  action: string;
  title: string;
  icon?: string;
};

export type UsePushNotificationReturn = {
  isSupported: boolean;
  isPermissionGranted: boolean;
  sendNotification: (options: PushNotificationOptions) => Promise<void>;
  requestPermission: () => Promise<boolean>;
};
