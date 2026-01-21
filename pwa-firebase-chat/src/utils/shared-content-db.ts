import { openDB, IDBPDatabase } from "idb";

interface SharedContentData {
  hasMedia: boolean;
  mediaType: "image" | "video" | "audio" | "text";
  files?: Array<{
    fileData: string;
    fileName: string;
    mimeType: string;
    contentType: "image" | "video" | "audio" | "text";
    size: number;
  }>;
  fileCount: number;
  fileData?: string | null;
  fileName?: string | null;
  mimeType?: string | null;
  title?: string | null;
  text?: string | null;
  url?: string | null;
  timestamp: number;
}

interface SharedContentDB {
  "pending-shares": {
    key: string;
    value: {
      id: string;
      data: SharedContentData;
      timestamp: number;
    };
  };
}

const DB_NAME = "SharedContentDB";
const DB_VERSION = 1;
const STORE_NAME = "pending-shares";

let dbPromise: Promise<IDBPDatabase<SharedContentDB>> | null = null;

function getDB(): Promise<IDBPDatabase<SharedContentDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SharedContentDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function storeSharedContent(
  shareId: string,
  data: SharedContentData
): Promise<void> {
  try {
    const db = await getDB();
    await db.put(STORE_NAME, {
      id: shareId,
      data,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.log("Error storing shared content:", error);
    throw error;
  }
}

export async function getSharedContent(
  shareId: string
): Promise<SharedContentData | null> {
  try {
    const db = await getDB();
    const record = await db.get(STORE_NAME, shareId);

    if (record) {
      return record.data;
    }

    return null;
  } catch (error) {
    console.log("Error getting shared content:", error);
    return null;
  }
}

export async function deleteSharedContent(shareId: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete(STORE_NAME, shareId);
  } catch (error) {
    console.log("Error deleting shared content:", error);
  }
}

export async function clearOldSharedContent(): Promise<void> {
  try {
    const db = await getDB();
    const allRecords = await db.getAll(STORE_NAME);
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

    for (const record of allRecords) {
      if (record.timestamp < oneDayAgo) {
        await db.delete(STORE_NAME, record.id);
      }
    }
  } catch (error) {
    console.log("Error clearing old shared content:", error);
  }
}
