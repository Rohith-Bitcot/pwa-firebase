"use client";
import axios from "axios";
import { AppDispatch, store } from "../store";
import * as chatReducer from "../reducers/chatReducer";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../firebase-service/config";
import {
  FIREBASE_COLLECTION_PATH,
  FIREBASE_FIELDS_NAME,
} from "@/utils/constant";
import { Message, Conversation, FileUplaod } from "@/types/chatType";
import {
  serializeValue,
  enrichChatWithUserDetails,
} from "../../firebase-service/chat-helpers";
import config from "@/utils/config";
import { saveConversationsToCache } from "@/utils/conversation-cache-db";

let userChatUnsubscribe: (() => void) | null = null;

export const setUserOnfirebase = (user: any) => async (dispatch: any) => {
  try {
    // console.log(user, "user");
    const userRef = doc(db, FIREBASE_COLLECTION_PATH.USERS, String(user?.id));
    const userSnapshot = await getDoc(userRef);
    // if (!userSnapshot.exists()) {
    const userObj = {
      name: user?.fullname,
      email: user?.email,
      avatar: user?.avatarUrl,
      role: user?.role,
      uid: String(user?.id),
      phone: user?.phone || "",
      active_status: user?.active ?? true,
      specialization: user?.specialization || null,
      created_at: Timestamp.now(),
      updated_at: Timestamp.now(),
    };
    await setDoc(userRef, userObj);
    // }
  } catch (error) {
    console.error("Error in firebaseLogin:", error);
  }
};

export const createNewChat =
  (secondUserId: string) =>
    async (dispatch: AppDispatch): Promise<Conversation | null> => {
      try {
        const { user: auth } = store.getState();
        const currentUserId = String(auth?.user?.id || auth?.user?.uid);

        if (!currentUserId || !secondUserId) {
          console.error("User IDs not found");
          return null;
        }

        // Check if chat already exists
        const existingChatQuery = query(
          collection(db, FIREBASE_COLLECTION_PATH.CHATS),
          where(FIREBASE_FIELDS_NAME.MEMBERS_ID, "array-contains", String(currentUserId))
        );

        const existingChatSnapshot = await getDocs(existingChatQuery);

        for (const docSnapshot of existingChatSnapshot.docs) {
          const chatData = docSnapshot.data();
          if (chatData.members_ids?.includes(String(secondUserId))) {
            // Chat already exists, return it
            const raw: any = { ...chatData, chat_id: docSnapshot.id };
            await enrichChatWithUserDetails(raw, String(currentUserId));
            const data = serializeValue(raw);
            return data as Conversation;
          }
        }

        const chatObj = {
          participants: [
            {
              user_id: String(currentUserId),
            },
            {
              user_id: String(secondUserId),
            },
          ],
          members_ids: [String(currentUserId), String(secondUserId)],
          type: "private",
          created_at: Timestamp.now(),
          updated_at: Timestamp.now(),
          created_by: String(currentUserId),
        };

        const newDocRef = doc(collection(db, FIREBASE_COLLECTION_PATH.CHATS));
        await setDoc(newDocRef, { ...chatObj, chat_id: newDocRef.id });

        // Fetch the newly created chat with user details
        const newDocSnapshot = await getDoc(newDocRef);

        if (newDocSnapshot.exists()) {
          const raw: any = { ...newDocSnapshot.data(), chat_id: newDocRef.id };
          await enrichChatWithUserDetails(raw, currentUserId);
          const data = serializeValue(raw);
          return data as Conversation;
        }
        return null;
      } catch (err: any) {
        console.error("Error creating chat: ", err.message);
        return null;
      }
    };
export const getUserMessages =
  (id: string) => async (dispatch: AppDispatch) => {
    try {
      if (userChatUnsubscribe) {
        userChatUnsubscribe();
        userChatUnsubscribe = null;
      }
      userChatUnsubscribe = onSnapshot(
        query(
          collection(
            db,
            FIREBASE_COLLECTION_PATH.CHATS,
            String(id),
            FIREBASE_COLLECTION_PATH.MESSAGES
          ),
          orderBy("sentAt")
        ),
        async (querySnapshot: any) => {
          const messageArray: Message[] = [];
          querySnapshot.forEach((doc: any) => {
            messageArray.push({ ...doc.data(), messageId: doc.id } as any);
          });
          dispatch(chatReducer.set_messages(messageArray));
          // dispatch(updateLastView(id));
        }
      );
    } catch (err: unknown) {
      const error = err as Error;
      console.log(error.message);
    }
  };

export const sendMessage = (chatId: string, text: string, media?: any) => async () => {
  try {
    const { user: auth } = store.getState();
    const userId = String(auth?.user?.id);
    if (!userId) {
      console.error("User ID not found");
      return;
    }

    const chatRef = doc(db, FIREBASE_COLLECTION_PATH.CHATS, String(chatId));
    const now = Timestamp.now();

    const mediaData = media || {
      fileType: null,
      filesUrl: null,
      duration: null,
    };

    // Add new message
    await addDoc(
      collection(
        db,
        FIREBASE_COLLECTION_PATH.CHATS,
        String(chatId),
        FIREBASE_COLLECTION_PATH.MESSAGES
      ),
      {
        text,
        sentAt: now,
        senderId: String(userId),
        chatId: String(chatId),
        media: mediaData,
      }
    );

    // Get current chat data and update participants' unread counts
    const chatSnap = await getDoc(chatRef);
    const chatData = chatSnap.data();

    // Defensive: Ensure participants is array
    const participants = Array.isArray(chatData?.participants)
      ? chatData.participants
      : [];

    const updatedParticipants = participants.map((member: any) => ({
      ...member,
      unread_count:
        member?.user_id !== String(userId)
          ? typeof member?.unread_count === "number"
            ? member?.unread_count + 1
            : 1
          : 0,
    }));

    // Update chat's recent_message, updated_at, and participants
    await updateDoc(chatRef, {
      participants: updatedParticipants,
      recent_message: {
        messageText: text,
        sentAt: now,
        sentBy: String(userId),
        media: mediaData
      },
      updated_at: now,
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("Error sending message:", error.message);
  }
};

// Real-time subscription to user chat list
let chatListUnsubscribe: (() => void) | null = null;

export const subscribeToUserChatList =
  (userId: string) => async (dispatch: AppDispatch) => {
    try {
      // Unsubscribe from previous listener if exists
      if (chatListUnsubscribe) {
        chatListUnsubscribe();
        chatListUnsubscribe = null;
      }

      if (!userId) {
        console.error("User ID not found");
        return;
      }

      const chatQuery = query(
        collection(db, FIREBASE_COLLECTION_PATH.CHATS),
        where(FIREBASE_FIELDS_NAME.MEMBERS_ID, "array-contains", String(userId))
      );

      chatListUnsubscribe = onSnapshot(
        chatQuery,
        async (querySnapshot: any) => {
          const list: Conversation[] = [];

          // Process all chat documents
          for (const q of querySnapshot.docs) {
            const raw: any = { ...q.data(), chat_id: q.id };

            // Enrich with user details
            await enrichChatWithUserDetails(raw, String(userId));

            // Serialize entire doc (handles updated_at, created_at, participants[*].last_seen,
            // recent_message.sent_at and recentMessage.sentAt, etc.)
            const data = serializeValue(raw);

            // Ensure avatar is set if not already present

            list.push(data as Conversation);
          }

          // Sort by updated_at (most recent first)
          list.sort((a, b) => {
            const aTime = a.updated_at;
            const bTime = b.updated_at;
            return (bTime as number) - (aTime as number);
          });

          // Cache the list for offline use
          saveConversationsToCache(list);

          dispatch(chatReducer.setConversations(list));
        },
        (error: any) => {
          console.error("Error in chat list snapshot: ", error);
        }
      );
    } catch (err: unknown) {
      const error = err as Error;
      console.error("Error subscribing to chat list: ", error.message);
    }
  };

export const resetUnreadCount = (chatId: string) => async () => {
  try {
    const { user: auth } = store.getState();
    const userId = auth?.user?.id || auth?.user?.uid;
    if (!userId || !chatId) {
      console.error("User ID or Chat ID not found");
      return;
    }

    const chatRef = doc(db, FIREBASE_COLLECTION_PATH.CHATS, String(chatId));
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) {
      console.error("Chat not found");
      return;
    }

    const chatData = chatSnap.data();
    const participants = Array.isArray(chatData?.participants)
      ? chatData.participants
      : [];

    // Update unread_count to 0 for the current user
    const updatedParticipants = participants.map((member: any) => ({
      ...member,
      unread_count: member?.user_id === String(userId) ? 0 : member?.unread_count,
    }));

    // Update Firebase
    await updateDoc(chatRef, {
      participants: updatedParticipants,
      updated_at: Timestamp.now(),
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("Error resetting unread count:", error.message);
  }
};

export const unsubscribeFromUserChatList = () => {
  if (chatListUnsubscribe) {
    chatListUnsubscribe();
    chatListUnsubscribe = null;
  }
  if (userChatUnsubscribe) {
    userChatUnsubscribe();
    userChatUnsubscribe = null;
  }
};

export const deleteDocumentById =
  (documentId: string, messageId: string) => async () => {
    try {
      const docRef = doc(
        db,
        FIREBASE_COLLECTION_PATH.CHATS,
        documentId,
        FIREBASE_COLLECTION_PATH.MESSAGES,
        messageId
      );
      await deleteDoc(docRef);
      console.log(`Document with ID ${messageId} deleted successfully.`);
    } catch (error) {
      console.error("Error deleting document: ", error);
    }
  };

export const uploadFileApi = async (payload: FileUplaod) => {
  const res = await axios.post(
    `${config.FILE_UPLOAD_API}`,
    payload
  );
  return res;
};
export const deleteFileApi = async (payload: string[]) => {
  const res = await axios.post(
    `${config.FILE_DELETE_API}`,
    payload
  );
  return res;
};
