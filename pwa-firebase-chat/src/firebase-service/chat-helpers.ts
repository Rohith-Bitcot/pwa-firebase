import { Timestamp, doc, getDoc } from "firebase/firestore";
import { db } from "./config";
import { Conversation } from "@/types/chatType";
import { FIREBASE_COLLECTION_PATH } from "@/utils/constant";

/**
 * Serializes Firestore Timestamp values to milliseconds
 * Handles circular references and Firestore-specific objects
 */
export function serializeValue(value: any, seen = new WeakSet<any>()): any {
  // Handle null and undefined
  if (value == null) {
    return value;
  }

  // Handle primitives
  if (typeof value !== "object") {
    return value;
  }

  // Handle Firestore Timestamp
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  
  // Check for Firestore Timestamp in client-side (has toMillis method)
  if (typeof value.toMillis === "function") {
    return value.toMillis();
  }

  // Handle DocumentReference and other Firestore types - convert to string path
  // DocumentReference objects have path property and usually have id or parent property
  if (value && typeof value === "object" && typeof value.path === "string" && 
      (value.id !== undefined || value.parent !== undefined || value.constructor?.name === "DocumentReference")) {
    return value.path; // Return the path as string instead of serializing the object
  }

  // Handle Date objects
  if (value instanceof Date) {
    return value.getTime();
  }

  // Prevent circular references
  if (seen.has(value)) {
    return "[Circular]";
  }

  // Handle arrays
  if (Array.isArray(value)) {
    seen.add(value);
    const result = value.map(item => serializeValue(item, seen));
    seen.delete(value);
    return result;
  }

  // Handle plain objects (but exclude functions and other special types)
  if (value.constructor === Object || value.constructor === undefined) {
    seen.add(value);
    const out: any = {};
    
    for (const key of Object.keys(value)) {
      // Skip functions
      if (typeof value[key] === "function") {
        continue;
      }
      out[key] = serializeValue(value[key], seen);
    }
    
    seen.delete(value);
    return out;
  }

  // For other object types, return a string representation
  return String(value);
}

/**
 * Fetches user details for chat participants and enriches the raw chat data
 */
export async function enrichChatWithUserDetails(
  raw: any,
  userId: string
): Promise<void> {
  if (!raw?.participants || !Array.isArray(raw.participants)) {
    return;
  }

  // Optimization: Only fetch myInfo once, always refetch partnerInfo
  const myInfoExists = !!raw.myInfo;
  
  // Use Set to track which users we've fetched to avoid duplicates
  const fetchedUserIds = new Set<string>();
  
  const userDetailsPromises = raw.participants.map(async (participant: any) => {
    try {
      // Handle both user_id (new format) and user_ref (old format) paths
      let participantUserId: string | null = null;
      
      if (participant?.user_id) {
        participantUserId = participant?.user_id;
      } 
      
      if (!participantUserId || fetchedUserIds.has(participantUserId)) {
        return participant;
      }
      
      fetchedUserIds.add(participantUserId);
      
      const isCurrentUser = participantUserId === userId;

      // Only fetch myInfo user data if it doesn't exist, but always update badgeCount from participant
      if (isCurrentUser) {
        if (!myInfoExists) {
          const userDocRef = doc(db, FIREBASE_COLLECTION_PATH.USERS, participantUserId);
          const userDocSnapshot = await getDoc(userDocRef);
          if (userDocSnapshot.exists()) {
            raw.myInfo = {...userDocSnapshot.data(), badgeCount:participant?.unread_count || 0};
          }
        }
      } else {
        // Always refresh partnerInfo
        const userDocRef = doc(db, FIREBASE_COLLECTION_PATH.USERS, participantUserId);
        const userDocSnapshot = await getDoc(userDocRef);
        if (userDocSnapshot.exists()) {
          raw.partnerInfo = userDocSnapshot.data();
        }
      }
    } catch (error) {
      console.error("Error fetching user details: ", error);
    }
    return participant;
  });

  await Promise.all(userDetailsPromises);
}

/**
 * Processes a chat document and returns a Conversation object
 */
export async function processChatDocument(
  chatDoc: any,
  userId: string
): Promise<Conversation> {
  const raw = { ...chatDoc.data(), chat_id: chatDoc.id };
  
  // Enrich with user details
  await enrichChatWithUserDetails(raw, userId);
  
  // Serialize the data
  const data = serializeValue(raw);
  
  return data as Conversation;
}

