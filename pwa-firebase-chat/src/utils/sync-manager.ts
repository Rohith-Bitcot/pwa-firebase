import { useRef } from "react";
import { useDB } from "@/utils/index-db";

export function useSyncManager() {
  const db = useDB();
  const syncInProgress = useRef(false);

  const registerBackgroundSync = async (): Promise<void> => {
    if ("serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready;

        if ("sync" in window.ServiceWorkerRegistration.prototype) {
          await (registration as any).sync.register("sync-expenses");
        } else {
          if (navigator.onLine) {
            await syncNow();
          }
        }
      } catch (error) {
        console.log("Failed to register background sync:", error);
        if (navigator.onLine) {
          await syncNow();
        }
      }
    } else {
      if ((navigator as any).onLine) {
        await syncNow();
      }
    }
  };

  const forceBackgroundSync = async (): Promise<void> => {
    if ("serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready;
        if ("sync" in window.ServiceWorkerRegistration.prototype) {
          await (registration as any).sync.register("sync-expenses");
        } else {
          await syncNow();
        }
      } catch (error) {
        console.log("Failed to force background sync:", error);
        await syncNow();
      }
    } else {
      await syncNow();
    }
  };

  const syncNow = async (): Promise<void> => {
    if (syncInProgress.current) {
      return;
    }

    syncInProgress.current = true;

    try {
      if (!navigator.onLine) {
        syncInProgress.current = false;
        return;
      }

      const pendingItems = await db.getPendingSync();

      if (pendingItems.length === 0) {
        syncInProgress.current = false;
        return;
      }

      for (const item of pendingItems) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);
          const response = await fetch("/api/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item.data),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (response.ok) {
            if (item.id) {
              await db.removeFromPendingSync(item.id);
              await db.markHealthInformationAsSynced(item.data);
            }
            notifySyncSuccess(item.data);
          }
        } catch (error: any) {
          console.log(" Sync error:", error);
        }
      }
    } catch (error) {
      console.log("Error syncing now:", error);
    } finally {
      syncInProgress.current = false;
    }
  };

  const notifySyncSuccess = (data: any) => {
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: "SYNC_SUCCESS",
        data,
      });
    }
  };

  const submitData = async (
    data: any
  ): Promise<{ success: boolean; offline: boolean }> => {
    await db.addHealthInformation(data);

    if (navigator.onLine) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          await db.markHealthInformationAsSynced(data);
          return { success: true, offline: false };
        } else {
          await db.addToPendingSync(data);
          await registerBackgroundSync();
          return { success: true, offline: true };
        }
      } catch (error: any) {
        console.log("Error submitting data:", error);
        await db.addToPendingSync(data);
        await registerBackgroundSync();
        return { success: true, offline: true };
      }
    }

    await db.addToPendingSync(data);
    await registerBackgroundSync();

    return { success: true, offline: true };
  };

  const deleteExpense = async (
    id: number
  ): Promise<{ success: boolean; offline: boolean }> => {
    const existing = await db
      .getHealthInformationById(id)
      .catch(() => undefined);
    await db.deleteHealthInformation(id);
    if (existing)
      await db.removeMatchingFromPendingSync(existing).catch(() => {});

    if (navigator.onLine) {
      try {
        const response = await fetch(`/api/sync?id=${id}`, {
          method: "DELETE",
        });
        if (response.ok) return { success: true, offline: false };
      } catch (error) {
        console.log("Failed to delete from server:", error);
      }
    }

    return { success: true, offline: true };
  };

  const listenForSyncEvents = (callback: (data: any) => void) => {
    if ("serviceWorker" in navigator) {
      const handler = (event: MessageEvent) => {
        if (
          ["SYNC_SUCCESS", "CONTENT_UPDATED", "NEWS_UPDATED"].includes(
            event.data.type
          )
        ) {
          callback(event.data);
        }
      };
      navigator.serviceWorker.addEventListener("message", handler);

      return () => {
        navigator.serviceWorker.removeEventListener("message", handler);
      };
    }

    return () => {};
  };

  const getPendingCount = async (): Promise<number> => db.getPendingSyncCount();

  return {
    registerBackgroundSync,
    forceBackgroundSync,
    syncNow,
    submitData,
    deleteExpense,
    listenForSyncEvents,
    getPendingCount,
  };
}
