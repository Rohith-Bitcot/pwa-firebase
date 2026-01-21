"use client";
import { openDB, DBSchema } from "idb";
import { useMemo } from "react";

export type HealthData = {
  id?: number;
  data: string;
  timestamp: number;
  title: string;
  amount: number;
  category: string;
  date: string;
  img?: string;
};

interface PWADatabase extends DBSchema {
  "pending-sync": {
    key: number;
    value: {
      id?: number;
      data: HealthData;
      timestamp: number;
    };
  };
  "health-information": {
    key: number;
    value: HealthData & { synced?: boolean };
  };
  "shared-content": {
    key: number;
    value: {
      id?: number;
      type: "image" | "video" | "audio" | "text";
      data: string;
      title?: string;
      text?: string;
      url?: string;
      fileName?: string;
      mimeType?: string;
      timestamp: number;
      consumed?: boolean;
    };
  };
}

export const useDB = () => {
  const dbPromise = useMemo(() => {
    return openDB<PWADatabase>("PWADatabase", 3, {
      upgrade(db, oldVersion) {
        if (!db.objectStoreNames.contains("pending-sync")) {
          db.createObjectStore("pending-sync", {
            keyPath: "id",
            autoIncrement: true,
          });
        }
        if (!db.objectStoreNames.contains("health-information")) {
          db.createObjectStore("health-information", {
            keyPath: "id",
            autoIncrement: true,
          });
        }
        if (oldVersion < 3 && !db.objectStoreNames.contains("shared-content")) {
          db.createObjectStore("shared-content", {
            keyPath: "id",
            autoIncrement: true,
          });
        }
      },
    });
  }, []);

  const addToPendingSync = async (data: HealthData): Promise<number> => {
    const db = await dbPromise;
    const id = await db.add("pending-sync", { data, timestamp: Date.now() });
    return id;
  };

  const getPendingSync = async (): Promise<
    Array<{ id?: number; data: HealthData; timestamp: number }>
  > => {
    const db = await dbPromise;
    return db.getAll("pending-sync");
  };

  const removeFromPendingSync = async (id: number) => {
    const db = await dbPromise;
    await db.delete("pending-sync", id);
  };

  const removeMatchingFromPendingSync = async (expenseData: HealthData) => {
    const db = await dbPromise;
    const items = await db.getAll("pending-sync");
    const match = items.find(
      (item) =>
        item.data.title === expenseData.title &&
        item.data.amount === expenseData.amount &&
        item.data.category === expenseData.category &&
        item.data.date === expenseData.date &&
        (item.data.img || "") === (expenseData.img || "")
    );
    if (match?.id != null) {
      await db.delete("pending-sync", match.id);
    }
  };

  const clearPendingSync = async () => {
    const db = await dbPromise;
    await db.clear("pending-sync");
  };

  const getPendingSyncCount = async (): Promise<number> => {
    const db = await dbPromise;
    return db.count("pending-sync");
  };

  const addHealthInformation = async (
    healthInfo: HealthData
  ): Promise<number> => {
    const db = await dbPromise;
    const id = await db.add("health-information", {
      ...healthInfo,
      synced: false,
    });
    return id;
  };

  const getAllHealthInformation = async (): Promise<HealthData[]> => {
    const db = await dbPromise;
    return db.getAll("health-information");
  };

  const getHealthInformationById = async (
    id: number
  ): Promise<HealthData | undefined> => {
    const db = await dbPromise;
    return db.get("health-information", id);
  };

  const markHealthInformationAsSynced = async (healthInfoData: HealthData) => {
    const db = await dbPromise;
    const tx = db.transaction("health-information", "readwrite");
    const store = tx.objectStore("health-information");
    const allHealthInfo = await store.getAll();

    const healthInfoToUpdate = allHealthInfo.find(
      (info) =>
        info.title === healthInfoData.title &&
        info.amount === healthInfoData.amount &&
        info.category === healthInfoData.category &&
        info.date === healthInfoData.date &&
        !info.synced
    );

    if (healthInfoToUpdate) {
      await store.put({ ...healthInfoToUpdate, synced: true });
    }
  };

  const deleteHealthInformation = async (id: number) => {
    const db = await dbPromise;
    await db.delete("health-information", id);
  };

  const addSharedContent = async (content: {
    type: "image" | "video" | "audio" | "text";
    data: string;
    title?: string;
    text?: string;
    url?: string;
    fileName?: string;
    mimeType?: string;
  }): Promise<number> => {
    const db = await dbPromise;
    const id = await db.add("shared-content", {
      ...content,
      timestamp: Date.now(),
      consumed: false,
    });
    return id;
  };

  const getUnconsumedSharedContent = async () => {
    const db = await dbPromise;
    const allContent = await db.getAll("shared-content");
    return allContent.filter((item) => !item.consumed);
  };

  const markSharedContentAsConsumed = async (id: number) => {
    const db = await dbPromise;
    const content = await db.get("shared-content", id);
    if (content) {
      await db.put("shared-content", { ...content, consumed: true });
    }
  };

  const clearOldSharedContent = async () => {
    const db = await dbPromise;
    const allContent = await db.getAll("shared-content");
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

    for (const item of allContent) {
      if (item.timestamp < oneDayAgo || item.consumed) {
        await db.delete("shared-content", item.id!);
      }
    }
  };

  return {
    addToPendingSync,
    getPendingSync,
    removeFromPendingSync,
    removeMatchingFromPendingSync,
    clearPendingSync,
    getPendingSyncCount,
    addHealthInformation,
    getAllHealthInformation,
    getHealthInformationById,
    markHealthInformationAsSynced,
    deleteHealthInformation,
    addSharedContent,
    getUnconsumedSharedContent,
    markSharedContentAsConsumed,
    clearOldSharedContent,
  };
};
