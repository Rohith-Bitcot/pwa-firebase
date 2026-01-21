"use client";

import { collection, getDocs, query, where, Timestamp } from "firebase/firestore";
import { db } from "./config";
import { FIREBASE_COLLECTION_PATH, FIREBASE_FIELDS_NAME, ROLES_MAP } from "@/utils/constant";
import { Conversation, UserInfo } from "@/types/chatType";
import { serializeValue, processChatDocument } from "./chat-helpers";

export async function getUserChatList(userId: string): Promise<Conversation[]> {
  const list: Conversation[] = [];

  try {
    const chatQuery = query(
      collection(db, FIREBASE_COLLECTION_PATH.CHATS),
      where(FIREBASE_FIELDS_NAME.MEMBERS_ID, "array-contains", userId)
    );

    const querySnapshot = await getDocs(chatQuery);

    for (const q of querySnapshot.docs) {
      const conversation = await processChatDocument(q, userId);
      list.push(conversation);
    }

    // Sort by updated_at (most recent first)
    list.sort((a, b) => {
      const aTime = a.updated_at;
      const bTime = b.updated_at;
      return (bTime as number) - (aTime as number);
    });

  } catch (error) {
    console.error("Error getting user chat list:", error);
  }
  return list;
}


export async function getAllUsers(currentUserId: string): Promise<UserInfo[]> {
  const users: UserInfo[] = [];

  try {
    const usersQuery = query(collection(db, FIREBASE_COLLECTION_PATH.USERS));
    const querySnapshot = await getDocs(usersQuery);

    querySnapshot.forEach((docSnapshot) => {
      const userData = docSnapshot.data();
      // Exclude current user from the list

      if (userData.uid !== currentUserId && userData.role === ROLES_MAP.PRACTITIONER) {
        users.push(userData as UserInfo);
      }
    });
  } catch (error) {
    console.error("Error fetching users: ", error);
  }
  const sortedUsers = serializeValue(users)
  return sortedUsers;
}

