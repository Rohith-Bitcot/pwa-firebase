"use client"
export const requestNotificationPermission = async () => {
    if (!("Notification" in window)) return;

    if (Notification.permission !== "granted") {
        try {
            await Notification.requestPermission();
        } catch (error) {
            console.log("Error requesting notification permission:", error);
        }
    }
};
