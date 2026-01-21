export const isMobileDevice = (): boolean => {
  if (typeof window === "undefined") return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
};

export const isIOS = (): boolean => {
  if (typeof window === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
};

export const isAndroid = (): boolean => {
  if (typeof window === "undefined") return false;
  return /Android/i.test(navigator.userAgent);
};

export const getDeviceInfo = () => {
  return {
    isMobile: isMobileDevice(),
    isIOS: isIOS(),
    isAndroid: isAndroid(),
    userAgent: typeof window !== "undefined" ? navigator.userAgent : "unknown",
    platform: typeof window !== "undefined" ? navigator.platform : "unknown",
  };
};

export const debugPushNotificationSupport = async () => {
  const deviceInfo = getDeviceInfo();

  if (typeof window === "undefined") {
    return;
  }

  const checks = {
    serviceWorkerSupported: "serviceWorker" in navigator,
    pushManagerSupported: "PushManager" in window,
    notificationSupported: "Notification" in window,
    notificationPermission: Notification?.permission || "unknown",
    serviceWorkerReady: false,
    serviceWorkerActive: false,
    pushSubscription: null as PushSubscription | null,
  };

  if (checks.serviceWorkerSupported) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        checks.serviceWorkerReady = true;
        checks.serviceWorkerActive = !!registration.active;
        checks.pushSubscription =
          await registration.pushManager.getSubscription();
      }
    } catch (error) {
      console.log("Error checking service worker:", error);
    }
  }

  if (deviceInfo.isIOS) {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (!isStandalone) {
      console.log(
        "iOS push notifications require app to be installed to home screen"
      );
    }
  }

  return checks;
};
