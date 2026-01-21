"use client";
import {
  PushNotificationOptions,
  UsePushNotificationReturn,
} from "@/types/notificationTypes";
import { useEffect, useCallback, useRef } from "react";

const SERVICE_WORKER_FILE_PATH = "/notification-sw-mobile-optimized.js";
export const usePushNotification = (): UsePushNotificationReturn => {
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const isSupportedRef = useRef<boolean>(false);
  const isPermissionGrantedRef = useRef<boolean>(false);

  const checkSupport = useCallback(() => {
    if (typeof window === "undefined") return false;

    const supported =
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "showNotification" in ServiceWorkerRegistration.prototype &&
      "Notification" in window;

    isSupportedRef.current = supported;
    return supported;
  }, []);

  const checkPermission = useCallback(() => {
    if (typeof window === "undefined") return false;
    const granted = Notification.permission === "granted";
    isPermissionGrantedRef.current = granted;
    return granted;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const registerServiceWorker = async () => {
      if (!checkSupport()) {
        console.warn("Push notifications are not supported in this browser");
        return;
      }

      try {
        const registration = await navigator.serviceWorker.register(
          SERVICE_WORKER_FILE_PATH
        );
        registrationRef.current = registration;

        await navigator.serviceWorker.ready;

        checkPermission();
      } catch (error) {
        console.error("❌ Failed to register service worker:", error);
      }
    };

    registerServiceWorker();
  }, [checkSupport, checkPermission]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (typeof window === "undefined") return false;

    if (!checkSupport()) {
      console.warn("Push notifications are not supported");
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      const granted = permission === "granted";
      isPermissionGrantedRef.current = granted;
      return granted;
    } catch (error) {
      throw error;
    }
  }, [checkSupport]);

  const sendNotification = useCallback(
    async (options: PushNotificationOptions): Promise<void> => {
      if (typeof window === "undefined") {
        console.warn("Cannot send notification: window is undefined");
        return;
      }

      if (!checkSupport()) {
        console.warn("Push notifications are not supported");
        return;
      }

      if (!checkPermission()) {
        console.warn("Notification permission not granted");
        const granted = await requestPermission();
        if (!granted) {
          console.warn("User denied notification permission");
          return;
        }
      }

      try {
        if (!registrationRef.current) {
          const registration = await navigator.serviceWorker.ready;
          registrationRef.current = registration;
        }

        if (!registrationRef.current) {
          throw new Error("Service worker registration not available");
        }

        const notificationOptions: NotificationOptions = {
          body: options.body,
          icon: options.icon || "/logo.svg",
          badge: options.badge || "/logo.svg",
          tag: options.tag || `notification-${Date.now()}`,
          requireInteraction: options.requireInteraction || false,
          silent: options.silent || false,
          data: options.data || {},
          actions: options.actions || [],
        } as NotificationOptions & { image?: string };

        if (options.image) {
          (notificationOptions as any).image = options.image;
        }

        await registrationRef.current.showNotification(
          options.title || "New Message",
          notificationOptions
        );
      } catch (error) {
        throw error;
      }
    },
    [checkSupport, checkPermission, requestPermission]
  );

  return {
    isSupported: isSupportedRef.current,
    isPermissionGranted: isPermissionGrantedRef.current,
    sendNotification,
    requestPermission,
  };
};
