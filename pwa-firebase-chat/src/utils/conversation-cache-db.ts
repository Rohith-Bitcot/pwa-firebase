const DB_NAME = "conversation_cache_db";
const STORE_NAME = "conversations";
const DB_VERSION = 2; // Incremented version to trigger upgrade

export const openConversationDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        if (typeof window === "undefined") {
            reject("Window is undefined");
            return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);

        request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
            const db = (event.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "chat_id" });
            }
            if (!db.objectStoreNames.contains("users")) {
                db.createObjectStore("users", { keyPath: "uid" });
            }
        };
    });
};

export const saveConversationsToCache = async (conversations: any[]) => {
    try {
        const db = await openConversationDB();
        const transaction = db.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);

        // Clear old data and save new
        store.clear();
        conversations.forEach((conv) => {
            store.put(conv);
        });

        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => reject(transaction.error);
        });
    } catch (error) {
        console.error("Failed to save conversations to cache:", error);
    }
};

export const getConversationsFromCache = async (): Promise<any[]> => {
    try {
        const db = await openConversationDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, "readonly");
            const store = transaction.objectStore(STORE_NAME);
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error("Failed to get conversations from cache:", error);
        return [];
    }
};

export const getUsersFromCache = async (): Promise<any[]> => {
    try {
        const db = await openConversationDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction("users", "readonly");
            const store = transaction.objectStore("users");
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error("Failed to get users from cache:", error);
        return [];
    }
};

export const saveUsersToCache = async (users: any[]) => {
    try {
        const db = await openConversationDB();
        const transaction = db.transaction("users", "readwrite");
        const store = transaction.objectStore("users");

        store.clear();
        users.forEach((user) => {
            store.put(user);
        });

        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => reject(transaction.error);
        });
    } catch (error) {
        console.error("Failed to save users to cache:", error);
    }
};
