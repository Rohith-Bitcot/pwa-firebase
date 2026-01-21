"use client";
import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  isNotificationSupported,
  isPermissionDenied,
  isPermissionGranted,
  registerAndSubscribe,
} from "../components/push-notification/notifications-component/notification-subscribe";

interface NotificationContextType {
  isSupported: boolean;
  isSubscribed: boolean;
  isGranted: boolean;
  isDenied: boolean;
  subscription: PushSubscription | null;
  errorMessage: string | null;
  handleSubscribe: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [isSupported, setIsSupported] = useState<boolean>(false);
  const [isGranted, setIsGranted] = useState<boolean>(false);
  const [isDenied, setIsDenied] = useState<boolean>(false);
  const [isSubscribed, setIsSubscribed] = useState<boolean>(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isNotificationSupported()) {
      setIsSupported(true);
      const granted = isPermissionGranted();
      setIsGranted(granted);
      setIsDenied(isPermissionDenied());
      if (granted) {
        handleSubscribe();
      }
    }
  }, []);

  const handleSubscribe = () => {
    const onSubscribe = async (subscription: PushSubscription | null) => {
      if (subscription) {
        setIsSubscribed(true);
        setSubscription(subscription);

        try {
          const response = await fetch("/api/web-push/subscribe", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              subscription: subscription.toJSON(),
              userId: `user_${Date.now()}`,
            }),
          });

          if (response.ok) {
            const data = await response.json();
            console.log(" Subscription stored on server:", data);
          } else {
            console.log("Failed to store subscription on server");
          }
        } catch (error) {
          console.log("Error storing subscription:", error);
        }
      } else {
        setIsSubscribed(false);
      }
      setIsGranted(isPermissionGranted());
      setIsDenied(isPermissionDenied());
    };
    const onError = (e: Error) => {
      console.log("Error subscribing:", e.message);
      setIsGranted(isPermissionGranted());
      setIsDenied(isPermissionDenied());
      setIsSubscribed(false);
      setErrorMessage(e?.message);
    };
    registerAndSubscribe(onSubscribe, onError);
  };

  const contextValue = useMemo(
    () => ({
      isSupported,
      isSubscribed,
      isGranted,
      isDenied,
      subscription,
      errorMessage,
      handleSubscribe,
    }),
    [isSupported, isSubscribed, isGranted, isDenied, subscription, errorMessage]
  );

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error(
      "useNotification must be used within a NotificationProvider"
    );
  }
  return context;
};
