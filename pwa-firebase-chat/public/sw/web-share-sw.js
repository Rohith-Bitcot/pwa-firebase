const SHARE_DB_NAME = "SharedContentDB";
const SHARE_STORE_NAME = "pending-shares";
const SHARE_DB_VERSION = 1;

function openShareDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(SHARE_DB_NAME, SHARE_DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
        db.createObjectStore(SHARE_STORE_NAME, { keyPath: "id" });
      }
    };
  });
}

async function saveShareToIDB(item) {
  const db = await openShareDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SHARE_STORE_NAME, "readwrite");
    const store = tx.objectStore(SHARE_STORE_NAME);
    const request = store.put(item);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const ShareTargetHandler = {
  handleShare: async (event) => {
    try {
      const formData = await event.request.formData();
      const title = formData.get("title");
      const text = formData.get("text");
      const url = formData.get("url");
      const mediaFiles = formData.getAll("media");

      const processedFiles = [];
      let mediaType = "text";

      for (const file of mediaFiles) {
        if (file.size > 0) {
          if (file.type.startsWith("image/")) mediaType = "image";
          else if (file.type.startsWith("video/")) mediaType = "video";
          else if (file.type.startsWith("audio/")) mediaType = "audio";

          const arrayBuffer = await file.arrayBuffer();

          const bytes = new Uint8Array(arrayBuffer);
          let binary = "";
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);
          const fileData = `data:${file.type};base64,${base64}`;

          processedFiles.push({
            fileData: fileData,
            fileName: file.name,
            mimeType: file.type,
            contentType: mediaType,
            size: arrayBuffer.byteLength,
          });
        }
      }

      const shareId = `share_${Date.now()}_sw`;

      const sharedContentData = {
        hasMedia: processedFiles.length > 0,
        mediaType,
        files: processedFiles,
        fileCount: processedFiles.length,
        fileData: processedFiles.length > 0 ? processedFiles[0].fileData : null,
        fileName: processedFiles.length > 0 ? processedFiles[0].fileName : null,
        mimeType: processedFiles.length > 0 ? processedFiles[0].mimeType : null,
        title,
        text,
        url,
        timestamp: Date.now(),
      };

      const dbRecord = {
        id: shareId,
        data: sharedContentData,
        timestamp: Date.now(),
      };
      await saveShareToIDB(dbRecord);
      return Response.redirect(`/share-target?shareId=${shareId}`, 303);
    } catch (error) {
      console.log("Share Error:", error);
      return Response.redirect("/share-target?error=true", 303);
    }
  },
};

self.ShareTargetHandler = ShareTargetHandler;
