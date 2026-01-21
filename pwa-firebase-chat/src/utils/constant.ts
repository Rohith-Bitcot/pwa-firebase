import {
  BackgroundSyncIcon,
  AudioIcon,
  BiometricAuthIcon,
  BluetoothIcon,
  LocationIcon,
  ShareTargetIcon,
  VideoIcon,
  WebShareIcon,
  BadgeCountIcon,
  ChatIcon,
} from "@/components/ui/icons";

export const PUBLIC_PATH = {
  LOGIN: "/login",
  SIGNUP: "/signup",
};

export const PRIVATE_PATH = {
  HOME: "/",
  HEALTH_INFORMATION: "/auth/health-information",
  CHAT_BOT: "/auth/chats",
  PROFILE: "/auth/profile",
};

export const ROUTES_PATH = {
  ...PUBLIC_PATH,
  ...PRIVATE_PATH,
};

export const API_ENDPOINTS = {
  SIGN_UP: "/auth/signup",
  SIGN_IN: "/auth/signin",
  GET_PROFILE: "/auth/profile",
  IMAGE_UPLOAD: "/image/image-upload",
  UPDATE_PROFILE: "/auth/update-profile",
  GET_ALL_USERS: "/auth/get-all-users",
};

export const pagePerOptions = [5, 10, 25];
export const limit = 10;

export const FIREBASE_COLLECTION_PATH = {
  CHATS: "chats-v2",
  MESSAGES: "messages",
  USERS: "users-v2",
};

export const FIREBASE_FIELDS_NAME = {
  MEMBERS_ID: "members_ids",
};

export const FIREBASE_QUERY_NAME = {
  ARRAY_CONTAINS: "array-contains",
};

export const STORAGE_KEYS = {
  ACCESS_TOKEN: "access_token",
  REFRESH_TOKEN: "refresh_token",
  USER: "user",
};
export const ROLES_MAP = {
  CLIENT: "client",
  PRACTITIONER: "practitioner",
}

export const SEARCH_TYPES = {
  PRACTITIONER: "Search Practitioners",
  CLIENT: "Search Clients",
};

export const FEATURES = [
  {
    id: "location",
    title: "Location Tracker",
    description: "Track your location and find nearby places",
    icon: LocationIcon,
    color: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
    path: "/location",
    customClass: "",
  },
  {
    id: "bluetooth",
    title: "Bluetooth Scanner",
    description: "Scan and connect to nearby Bluetooth devices",
    icon: BluetoothIcon,
    color: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
    path: "/bluetooth",
    customClass: "",
  },
  {
    id: "video",
    title: "Video Recorder",
    description: "Record video with your device",
    icon: VideoIcon,
    color: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
    path: "/video-record",
    customClass: "strok-icon",
  },
  {
    id: "audio",
    title: "Audio Recorder",
    description: "Record audio with your device",
    icon: AudioIcon,
    color:
      "linear-gradient(135deg, rgb(126 102 109) 0%, rgb(254, 225, 64) 100%)",
    path: "/audio-record",
    customClass: "strok-icon",
  },
  {
    id: "webshare",
    title: "Web Share API",
    description: "Share content using native share dialog",
    icon: WebShareIcon,
    color: "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
    path: "/webshare",
    customClass: "strok-icon",
  },
  {
    id: "sharetarget",
    title: "Web Share Target",
    description: "Receive content shared from other apps",
    icon: ShareTargetIcon,
    color: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
    path: "/share-target",
    customClass: "strok-icon",
  },
  {
    id: "background-sync",
    title: "Background Sync",
    description: "Sync data in the background when connectivity is restored",
    icon: BackgroundSyncIcon,
    color: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    path: "/background-sync",
    customClass: "",
  },
  {
    id: "biometric-auth",
    title: "Biometric Auth",
    description: "Setup and use Biometric Authentication for this App",
    icon: BiometricAuthIcon,
    color:
      "linear-gradient(135deg, rgb(41, 166, 182) 0%, rgb(254, 225, 64) 100%)",
    path: "/biometric-auth",
    customClass: "strok-icon",
  },
  {
    id: "badge-count",
    title: "Badge Count",
    description: "Set and get badge count for this App",
    icon: BadgeCountIcon,
    color:
      "linear-gradient(135deg, rgb(249, 115, 22) 0%, rgb(239, 68, 68) 100%)",
    path: "/badge-count",
    customClass: "",
  },
  // {
  //   id: 'pushNotification',
  //   title: 'Push Notification',
  //   description: 'To send push notifications',
  //   icon: PushNotificationIcon,
  //   color: 'linear-gradient(135deg, #162715ff 0%, #961f2fff 100%)',
  //   path: '/push-notification',
  // customClass:""
  // },
  {
    id: "chat",
    title: "Chat",
    description: "Interactive chat with push notifications",
    icon: ChatIcon, // We'll use the same icon for now
    color: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    path: "/chat",
    customClass: "strok-icon",
  },
  {
    id: "home",
    title: "Home",
    description: "Home page",
    icon: ChatIcon, // We'll use the same icon for now
    color: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    path: "/portal-home",
    customClass: "strok-icon",
  },
];

export const responses = [
  "Hey there! How can I help you today?",
  "Hi! What would you like to do today?",
  "Hello! Ready to get started?",
  "Hello! How may I assist you?",
  "Hi! How can I support you?",
];

export const newRoutesPath = ["health-information", "chats"];

export const practitionersDetails = [
  {
    id: 1,
    name: "Dr. Mary Terry",
    specialty: "Cardiologist",
    url: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?ixid=M3w4MjcwNjd8MHwxfHNlYXJjaHw1fHxkb2N0b3J8ZW58MHx8fHwxNzY2OTg2Nzg1fDA&ixlib=rb-4.1.0&fit=max&q=80",
  },
  {
    id: 2,
    name: "Dr. John Smith",
    specialty: "General Physician",
    url: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?ixid=M3w4MjcwNjd8MHwxfHNlYXJjaHw5fHxkb2N0b3J8ZW58MHx8fHwxNzY2OTg2Nzg1fDA&ixlib=rb-4.1.0&fit=max&q=80",
  },
  {
    id: 3,
    name: "Dr. Kelly James",
    specialty: "Pediatrician",
    url: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?ixid=M3w4MjcwNjd8MHwxfHNlYXJjaHwxfHxkb2N0b3J8ZW58MHx8fHwxNzY2OTg2Nzg1fDA&ixlib=rb-4.1.0&fit=max&q=80",
  },
];

export const getTimeString = () => {
  const CHAT_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };
  return new Date().toLocaleTimeString("en-US", CHAT_TIME_OPTIONS);
};
