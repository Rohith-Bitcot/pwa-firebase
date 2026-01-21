import { NotificationPayloadT } from "@/utils/types";
import webpush, { PushSubscription } from "web-push";

let vapidConfigured = false;

function ensureVapidConfigured(): void {
  if (vapidConfigured) return;

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    throw new Error(
      "Missing VAPID keys. Please set NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in .env.local"
    );
  }

  webpush.setVapidDetails(
    "mailto:blog@davidrandoll.com",
    publicKey,
    privateKey
  );

  vapidConfigured = true;
}

export const sendNotification = async (
  subscription: PushSubscription,
  title: string,
  message: string,
  options?: Partial<NotificationPayloadT>
) => {
  ensureVapidConfigured();

  const pushPayload: NotificationPayloadT = {
    title: title,
    body: message,
    icon: options?.icon ?? "/user.png",
    image: options?.image,
    badge: options?.badge ?? "/logo.svg",
    url: options?.url ?? "/",
    timestamp: options?.timestamp ?? Date.now(),
    actions: options?.actions ?? [],
    requireInteraction: options?.requireInteraction ?? false,
    tag: options?.tag ?? "notification-" + Date.now(),
    data: options?.data ?? {},
  };

  try {
    await webpush.sendNotification(subscription, JSON.stringify(pushPayload));
  } catch (error) {
    throw error;
  }
};
