/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from "react";
import { NotificationPermissionReturn } from "@/types/notificationTypes";
import { isMobileDevice } from "@/utils/mobile-detection";

const SERVICE_WORKER_FILE_PATH = "/notification-sw-mobile-optimized.js";

function isNotificationSupported(): boolean {
  if (typeof window === "undefined") return false;

  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "showNotification" in ServiceWorkerRegistration.prototype
  );
}

function urlBase64ToUint8Array(base64String: string): BufferSource {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export const useNotificationPermission = (): NotificationPermissionReturn => {
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isGranted, setIsGranted] = useState(false);
  const [isDenied, setIsDenied] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supported = isNotificationSupported();
    setIsSupported(supported);

    if (!supported) return;

    if ("Notification" in window) {
      const currentPermission = Notification.permission;

      if (currentPermission === "granted") {
        setIsGranted(true);
        subscribeToNotifications();
      } else if (currentPermission === "denied") {
        setIsDenied(true);
      }
    }
  }, []);

  const subscribeToNotifications = async () => {
    try {
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        throw new Error(
          "Missing NEXT_PUBLIC_VAPID_PUBLIC_KEY environment variable"
        );
      }

      const isMobile = isMobileDevice();
      if (isMobile) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      let registration = await navigator.serviceWorker.getRegistration();

      if (!registration) {
        registration = await navigator.serviceWorker.register(
          SERVICE_WORKER_FILE_PATH
        );
      }

      registration.update();

      await navigator.serviceWorker.ready;

      if (Notification.permission !== "granted") {
        throw new Error("Notification permission not granted");
      }

      const existingSubscription =
        await registration.pushManager.getSubscription();
      if (existingSubscription) {
        await existingSubscription.unsubscribe();
      }

      let newSubscription: PushSubscription | null = null;
      const retries = isMobile ? 3 : 1;

      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          const applicationServerKey = urlBase64ToUint8Array(publicKey);
          newSubscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: applicationServerKey,
          });
          break;
        } catch (subscribeError: any) {
          console.warn(`Subscribe attempt ${attempt} failed:`, subscribeError);
          if (attempt < retries) {
            await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
          } else {
            throw subscribeError;
          }
        }
      }

      if (!newSubscription) {
        throw new Error("Failed to create push subscription after retries");
      }

      setSubscription(newSubscription);
      setIsSubscribed(true);
      setIsGranted(true);

      await storeSubscriptionOnServer(newSubscription);
    } catch (err: any) {
      console.error("Failed to subscribe to notifications:", err);
      setError(err?.message || "Failed to subscribe to notifications");
      setIsGranted(Notification.permission === "granted");
      setIsDenied(Notification.permission === "denied");
      setIsSubscribed(false);
    }
  };

  const storeSubscriptionOnServer = async (subscription: PushSubscription) => {
    try {
      const isMobile = isMobileDevice();

      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        isMobile ? 10000 : 5000
      );

      const response = await fetch("/api/web-push/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          userId: `user_${Date.now()}`,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
      } else {
        console.warn(
          `Failed to store subscription on server (status: ${response.status})`
        );
      }
    } catch (error: any) {
      console.error("Error storing subscription:", error);
    }
  };

  const requestPermission = async () => {
    try {
      if (!isNotificationSupported()) {
        throw new Error("Notifications are not supported in this browser");
      }

      if ("Notification" in window) {
        const permission = await Notification.requestPermission();

        if (permission === "granted") {
          setIsGranted(true);
          setIsDenied(false);
          await subscribeToNotifications();
        } else if (permission === "denied") {
          setIsDenied(true);
          setIsGranted(false);
        } else {
          throw new Error("User dismissed notification permission dialog");
        }

        return permission;
      }

      return "denied";
    } catch (err: any) {
      setError(err?.message || "Failed to request permission");
      return "denied";
    }
  };

  return {
    isSupported,
    isSubscribed,
    isGranted,
    isDenied,
    subscription,
    error,
    requestPermission,
  };
};
