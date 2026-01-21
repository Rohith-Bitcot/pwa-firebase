import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface Message {
  id: number | string;
  text?: string;
  sender: "bot" | "user";
  time: string;
  showLargeTime?: boolean;
  imageUrl?: string;
  imageUrls?: string[];
  caption?: string;
  videoUrl?: string;
  videoType?: string;
  audioUrl?: string;
  audioDuration?: number;
  multipleImages?: boolean;
  imageCount?: number;
  mediaUrls?: string[];
  mediaTypes?: string[];
  mediaMimeTypes?: string[];
  mediaCount?: number;
  hasMixedMedia?: boolean;
  isPending?: boolean;
}

export interface ChatPortalState {
  messages: Message[];
  isTyping: boolean;
  currentChatId?: string;
  unreadCount: number;
  lastReadMessageId: number;
}

const CHAT_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
};

const initialMessages: Message[] = [
  {
    id: "1",
    text: "Hello, Sarah! How are you feeling today?",
    sender: "bot",
    time: "10:20 AM",
  },
  {
    id: "2",
    text: "I'm feeling a lot of pain in my thumb...",
    sender: "user",
    time: "10:22 AM",
  },
  {
    id: "3",
    text: "I see. Can you describe the pain? Is it constant or does it come and go?",
    sender: "bot",
    time: "10:23 AM",
  },
  {
    id: "4",
    text: "It's constant.",
    sender: "user",
    time: "10:24 AM",
  },
  {
    id: "5",
    text: "Thank you for sharing. I recommend applying a cold compress. Would you like me to send you more details on how to do this?",
    sender: "bot",
    time: "10:25 AM",
  },
  {
    id: "6",
    text: "Yes",
    sender: "user",
    time: "10:25 AM",
  },
  {
    id: "7",
    text: "Thank you for sharing. I recommend applying a cold compress. Would you like me to send you more details on how to do this?",
    sender: "bot",
    time: "10:20 AM",
    showLargeTime: true,
  },
  {
    id: "8",
    text: "Hello, Sarah! How are you feeling today?",
    sender: "bot",
    time: "10:20 AM",
  },
  {
    id: "9",
    text: "I'm feeling a lot of pain in my thumb...",
    sender: "user",
    time: "10:22 AM",
  },
  {
    id: "10",
    text: "I see. Can you describe the pain? Is it constant or does it come and go?",
    sender: "bot",
    time: "10:23 AM",
  },
  {
    id: "11",
    text: "It's constant.",
    sender: "user",
    time: "10:24 AM",
  },
  {
    id: "12",
    text: "Thank you for sharing. I recommend applying a cold compress. Would you like me to send you more details on how to do this?",
    sender: "bot",
    time: "10:25 AM",
  },
  {
    id: "13",
    text: "Yes",
    sender: "user",
    time: "10:25 AM",
  },
  {
    id: "14",
    text: "Thank you for sharing. I recommend applying a cold compress. Would you like me to send you more details on how to do this?",
    sender: "bot",
    time: "10:20 AM",
    showLargeTime: true,
  },
  {
    id: "15",
    text: "Hello, Sarah! How are you feeling today?",
    sender: "bot",
    time: "10:20 AM",
  },
  {
    id: "16",
    text: "I'm feeling a lot of pain in my thumb...",
    sender: "user",
    time: "10:22 AM",
  },
  {
    id: "17",
    text: "I see. Can you describe the pain? Is it constant or does it come and go?",
    sender: "bot",
    time: "10:23 AM",
  },
  {
    id: "18",
    text: "It's constant.",
    sender: "user",
    time: "10:24 AM",
  },
  {
    id: "19",
    text: "Thank you for sharing. I recommend applying a cold compress. Would you like me to send you more details on how to do this?",
    sender: "bot",
    time: "10:25 AM",
  },
  {
    id: "20",
    text: "Yes",
    sender: "user",
    time: "10:25 AM",
  },
  {
    id: "21",
    text: "Thank you for sharing. I recommend applying a cold compress. Would you like me to send you more details on how to do this?",
    sender: "bot",
    time: "10:20 AM",
    showLargeTime: true,
  },
];

const getLastMessageId = () => {
  if (initialMessages.length === 0) return "";
  return Math.max(...initialMessages.map((m) => Number(m.id)));
};

const initialState: ChatPortalState = {
  messages: initialMessages,
  isTyping: false,
  currentChatId: undefined,
  unreadCount: 0,
  lastReadMessageId: Number(getLastMessageId()),
};

export const chatPortalSlice = createSlice({
  name: "chatPortal",
  initialState,
  reducers: {
    addMessage: (state, action: PayloadAction<Message>) => {
      const newId =
        action.payload.id !== undefined
          ? action.payload.id
          : state.messages.length > 0
          ? Math.max(...state.messages.map((m) => Number(m.id))) + 1
          : 1;
      const newMessage: Message = {
        ...action.payload,
        id: newId,
        sender: "user",
        time: new Date().toLocaleTimeString("en-US", CHAT_TIME_OPTIONS),
      };
      state.messages.push(newMessage);
    },

    addUserMessage: (state, action: PayloadAction<string>) => {
      const newMessage: Message = {
        id:
          state.messages.length > 0
            ? Math.max(...state.messages.map((m) => Number(m.id))) + 1
            : 1,
        text: action.payload,
        sender: "user",
        time: new Date().toLocaleTimeString("en-US", CHAT_TIME_OPTIONS),
      };
      state.messages.push(newMessage);
    },

    addBotMessage: (
      state,
      action: PayloadAction<{
        text: string;
        showLargeTime?: boolean;
        markAsRead?: boolean;
      }>
    ) => {
      const newMessage: Message = {
        id:
          state.messages.length > 0
            ? Math.max(...state.messages.map((m) => Number(m.id))) + 1
            : 1,
        text: action.payload.text,
        sender: "bot",
        time: new Date().toLocaleTimeString("en-US", CHAT_TIME_OPTIONS),
        showLargeTime: action.payload.showLargeTime,
      };
      state.messages.push(newMessage);

      if (!action.payload.markAsRead) {
        state.unreadCount += 1;
      } else {
        state.lastReadMessageId = Number(newMessage.id);
      }
    },

    deleteMessage: (state, action: PayloadAction<number | string>) => {
      state.messages = state.messages.filter(
        (msg) => msg.id !== action.payload
      );
    },

    removeMessage: (state, action: PayloadAction<number | string>) => {
      state.messages = state.messages.filter(
        (msg) => msg.id !== action.payload
      );
    },

    clearMessages: (state) => {
      state.messages = [];
    },

    setTyping: (state, action: PayloadAction<boolean>) => {
      state.isTyping = action.payload;
    },

    loadMessages: (state, action: PayloadAction<Message[]>) => {
      state.messages = action.payload;
    },

    setCurrentChatId: (state, action: PayloadAction<string | undefined>) => {
      state.currentChatId = action.payload;
    },

    resetChat: (state) => {
      state.messages = initialMessages;
      state.isTyping = false;
      state.currentChatId = undefined;
      state.unreadCount = 0;
      state.lastReadMessageId = Number(getLastMessageId());
    },

    markAllAsRead: (state) => {
      if (state.messages.length > 0) {
        const lastMessageId = Math.max(
          ...state.messages.map((m) => Number(m.id))
        );
        state.lastReadMessageId = Number(lastMessageId);
      }
      state.unreadCount = 0;
    },

    incrementUnreadCount: (state) => {
      state.unreadCount += 1;
    },
  },
});

export const {
  addMessage,
  addUserMessage,
  addBotMessage,
  deleteMessage,
  clearMessages,
  setTyping,
  loadMessages,
  setCurrentChatId,
  resetChat,
  markAllAsRead,
  incrementUnreadCount,
  removeMessage,
} = chatPortalSlice.actions;

export default chatPortalSlice.reducer;
