// User information types
export type UserInfo = {
  uid: string;
  name: string;
  email: string;
  avatar: string;
  role: string;
  [key: string]: any;
};

// Message types
export type Message = {
  text: string;
  sentAt:
    | {
        seconds: number;
        nanoseconds?: number;
      }
    | number; // Can be Firestore Timestamp object or serialized millis
  senderId: string;
  doc_id?: string;
  [key: string]: any;
};

// Recent message in conversation list
export type RecentMessage = {
  messageText?: string;
  sent_at?: number | Date;
  sentAt?: number;
  sentBy?: string;
};

// Participant in a chat
export type ChatParticipant = {
  user_ref: string;
  last_seen?: number | Date;
  [key: string]: any;
};

// Full conversation/chat object
export type Conversation = {
  chat_id: string;
  participants?: ChatParticipant[];
  myInfo?: UserInfo;
  partnerInfo?: UserInfo;
  recent_message?: RecentMessage;
  unread?: number;
  avatar?: string;
  updated_at?: number | Date;
  created_at?: number | Date;
  members_ids?: string[];
  created_by: string;
  [key: string]: any;
};

// Chat state for Redux
export type ChatInitialState = {
  conversation_list: Conversation[];
  active_chat: Conversation | null;
  messages: Message[];
};

export type FileUplaod = {
  files: {
    fileName: string;
    fileType: string;
    file: string;
  }[];
};
