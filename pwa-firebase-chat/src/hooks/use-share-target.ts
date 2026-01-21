import { useCallback } from "react";
import { openDB, IDBPDatabase } from "idb";

interface SharedContent {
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
}

interface PWADatabase {
  "shared-content": {
    key: number;
    value: SharedContent;
  };
}

export const useShareTarget = () => {
  const getDB = useCallback(async (): Promise<IDBPDatabase<PWADatabase>> => {
    return await openDB<PWADatabase>("PWADatabase", 3, {
      upgrade(db, oldVersion) {
        if (oldVersion < 3 && !db.objectStoreNames.contains("shared-content")) {
          db.createObjectStore("shared-content", {
            keyPath: "id",
            autoIncrement: true,
          });
        }
      },
    });
  }, []);

  const getUnconsumedSharedContent = useCallback(async (): Promise<
    SharedContent[]
  > => {
    try {
      const db = await getDB();

      if (!db.objectStoreNames.contains("shared-content")) {
        return [];
      }

      const allContent = await db.getAll("shared-content");
      return allContent.filter((item) => !item.consumed);
    } catch (error) {
      console.error("Error getting unconsumed shared content:", error);
      return [];
    }
  }, [getDB]);

  const markAsConsumed = useCallback(
    async (id: number): Promise<void> => {
      try {
        const db = await getDB();

        if (!db.objectStoreNames.contains("shared-content")) {
          return;
        }

        const content = await db.get("shared-content", id);
        if (content) {
          await db.put("shared-content", { ...content, consumed: true });
        }
      } catch (error) {
        console.error("Error marking content as consumed:", error);
      }
    },
    [getDB]
  );

  const clearOldContent = useCallback(async (): Promise<void> => {
    try {
      const db = await getDB();

      if (!db.objectStoreNames.contains("shared-content")) {
        return;
      }

      const allContent = await db.getAll("shared-content");
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

      for (const item of allContent) {
        if (item.timestamp < oneDayAgo || item.consumed) {
          if (item.id) {
            await db.delete("shared-content", item.id);
          }
        }
      }
    } catch (error) {
      console.error("Error clearing old content:", error);
    }
  }, [getDB]);

  return {
    getUnconsumedSharedContent,
    markAsConsumed,
    clearOldContent,
  };
};
