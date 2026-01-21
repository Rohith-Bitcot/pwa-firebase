const SERVICE_WORKER_FILE_PATH = "/notification-sw-mobile-optimized.js";

export function isNotificationSupported(): boolean {
    let unsupported = false;
    if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("showNotification" in ServiceWorkerRegistration.prototype)
    ) {
        unsupported = true;
    }
    return !unsupported;
}

export function isPermissionGranted(): boolean {
    return Notification.permission === "granted";
}

export function isPermissionDenied(): boolean {
    return Notification.permission === "denied";
}

function urlBase64ToUint8Array(base64String: string): BufferSource {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export async function registerAndSubscribe(onSubscribe: (subs: PushSubscription | null) => void,
                                           onError: (e: Error) => void): Promise<void> {
    try {
        const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        const isLocalhost = typeof window !== 'undefined' && 
                           (window.location.hostname === 'localhost' || 
                            window.location.hostname === '127.0.0.1');
        
        if (!publicKey) {
            await navigator.serviceWorker.register(SERVICE_WORKER_FILE_PATH);
            await navigator.serviceWorker.ready;
            
            onSubscribe(null);
            return;
        }

        // Register service worker with update checking
        const registration = await navigator.serviceWorker.register(SERVICE_WORKER_FILE_PATH);
        
        // Force update check
        registration.update();
        
        //subscribe to notification
        navigator.serviceWorker.ready
            .then(async (registration: ServiceWorkerRegistration) => {
                // Request permission if not granted
                if (Notification.permission === "default") {
                    await Notification.requestPermission();
                }
                
                if (Notification.permission !== "granted") {
                    throw new Error("Notification permission denied");
                }
                
                // Check for existing subscription and unsubscribe if it exists
                const existingSubscription = await registration.pushManager.getSubscription();
                if (existingSubscription) {
                    console.info("Unsubscribing from existing subscription...");
                    await existingSubscription.unsubscribe();
                }
                
                const applicationServerKey = urlBase64ToUint8Array(publicKey);
                return registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: applicationServerKey,
                });
            })
            .then((subscription: PushSubscription) => {
                onSubscribe(subscription);
            })
            .catch((e) => {
                if (isLocalhost) {
                    onSubscribe(null); // Still succeed but without push subscription
                } else {
                    onError(e);
                }
            });
    } catch (e: any) {
        const isLocalhost = typeof window !== 'undefined' && 
                           (window.location.hostname === 'localhost' || 
                            window.location.hostname === '127.0.0.1');
        
        if (isLocalhost) {
            onSubscribe(null);
        } else {
            onError(e);
        }
    }
}