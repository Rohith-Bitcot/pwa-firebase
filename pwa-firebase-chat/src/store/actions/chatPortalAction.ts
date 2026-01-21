"use client";
import { AppDispatch } from "../store";
import * as chatPortalReducer from "../reducers/chatPortalReducer";
import { isMobileDevice, isIOS, isAndroid } from "@/utils/mobile-detection";
import { saveOfflineMessage } from "@/utils/offline-chat-message";
import { Message } from "../reducers/chatPortalReducer";
import { ROUTES_PATH } from "@/utils/constant";

export const sendBotNotification = async (
  title: string,
  message: string,
  subscription?: PushSubscription | null
): Promise<void> => {
  try {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const iconUrl = `${origin}/icons/app_Logo.png`;
    const isMobile = isMobileDevice();
    const isIOSDevice = isIOS();
    const isAndroidDevice = isAndroid();

    if (isMobile) {
      if (isIOSDevice) {
        const isStandalone =
          window.matchMedia("(display-mode: standalone)").matches ||
          (window.navigator as any).standalone === true;

        if (!isStandalone) {
          console.warn(
            "iOS notifications require app to be installed to home screen"
          );
          console.info("Go to Safari → Share → Add to Home Screen");
        }
      }
    }

    if ("serviceWorker" in navigator && "Notification" in window) {
      if (Notification.permission === "granted") {
        try {
          const registration = await navigator.serviceWorker.ready;

          const notificationOptions: NotificationOptions & {
            vibrate?: number[];
          } = {
            body: message,
            icon: iconUrl,
            badge: iconUrl,
            tag: `bot-message-${Date.now()}`,
            requireInteraction: false,
            vibrate: isMobile ? [200, 100, 200, 100, 200] : [200, 100, 200],
            data: {
              url: `${origin}/${ROUTES_PATH.CHAT_BOT}`,
              timestamp: Date.now(),
            },
            silent: false,
          };

          if (isMobile) {
            (notificationOptions as any).renotify = true;
            (notificationOptions as any).timestamp = Date.now();
          }

          await registration.showNotification(title, notificationOptions);

          return;
        } catch (swError: any) {
          console.error("Full error:", swError);

          if (isMobile) {
            if (swError.message.includes("permission")) {
              console.error("Permission issue on mobile - check settings");
            } else if (
              isIOSDevice &&
              swError.message.includes("not supported")
            ) {
              console.error(
                "iOS notification blocked - app must be installed to home screen"
              );
            }
          }
        }
      } else if (Notification.permission === "default") {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
          return sendBotNotification(title, message, subscription);
        } else {
          console.warn("Permission denied by user");
        }
      } else {
        console.warn("Notification permission denied");
        if (isMobile) {
          if (isIOSDevice) {
            console.info("iOS: Settings → Safari → Allow Notifications");
          } else if (isAndroidDevice) {
            console.info("Android: Settings → Apps → Browser → Notifications");
          }
        }
      }
    }

    if (subscription) {
      const payload = {
        subscription: subscription.toJSON(),
        title: title,
        message: message,
        options: {
          icon: iconUrl,
          badge: iconUrl,
          image: iconUrl,
          vibrate: [200, 100, 200],
          requireInteraction: false,
        },
      };

      const isMobile = isMobileDevice();

      if (isMobile) {
        const response = await fetch("/api/web-push/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          keepalive: true,
        });

        if (response.ok) {
          return;
        }
      } else {
        const blob = new Blob([JSON.stringify(payload)], {
          type: "application/json",
        });
        const sent = navigator.sendBeacon("/api/web-push/send", blob);

        if (!sent) {
          const response = await fetch("/api/web-push/send", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });

          if (response.ok) {
            return;
          }
        }
      }
    }

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, {
        body: message,
        icon: iconUrl,
        tag: `bot-message-${Date.now()}`,
      });
    }
  } catch (error) {
    console.warn("All notification strategies failed:", error);
  }
};

export const sendMessageAndGetResponse =
  (
    userMessage: string,
    markAsRead: boolean = false,
    subscription?: PushSubscription | null,
    isOffline?: boolean
  ) =>
  async (dispatch: AppDispatch) => {
    const tempId = Date.now();
    const messageObject = {
      id: tempId,
      text: userMessage,
      sender: "user",
      time: new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isPending: isOffline,
    };
    dispatch(chatPortalReducer.addMessage(messageObject as Message));

    if (isOffline) {
      await saveOfflineMessage(messageObject);
      return;
    }

    try {
      dispatch(chatPortalReducer.setTyping(true));

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const botResponses = [
        "I understand. Can you tell me more about that?",
        "That's helpful information. What else can you share?",
        "I see. Let me help you with that.",
        "Thank you for sharing. I recommend consulting with a healthcare professional.",
        "Based on what you've told me, here are some suggestions...",
      ];

      const randomResponse =
        botResponses[Math.floor(Math.random() * botResponses.length)];

      dispatch(
        chatPortalReducer.addBotMessage({
          text: randomResponse,
          markAsRead: markAsRead,
        })
      );

      dispatch(chatPortalReducer.setTyping(false));

      await sendBotNotification(
        "You have a New Message",
        randomResponse,
        subscription
      );
    } catch (error) {
      console.error("Error sending message:", error);
      dispatch(chatPortalReducer.setTyping(false));
    }
  };

export const initializeChatSession =
  (chatId?: string) => async (dispatch: AppDispatch) => {
    try {
      dispatch(chatPortalReducer.setCurrentChatId(chatId));
    } catch (error) {
      console.error("Error initializing chat session:", error);
    }
  };

export const sendImageAndGetResponse =
  (
    _imageUrl: string | string[],
    _caption?: string,
    subscription?: PushSubscription | null,
    isOffline: boolean = false
  ) =>
  async (dispatch: AppDispatch) => {
    const tempId = Date.now();
    const isMultipleImages = Array.isArray(_imageUrl);
    const imageUrls = isMultipleImages ? _imageUrl : [_imageUrl];
    const imageCount = imageUrls.length;

    const messageObject: any = {
      id: tempId,
      caption: _caption,
      sender: "user",
      time: new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isPending: isOffline,
    };

    if (isMultipleImages && imageCount > 1) {
      messageObject.mediaUrls = imageUrls;
      messageObject.mediaTypes = new Array(imageCount).fill("image");
      messageObject.mediaCount = imageCount;
      messageObject.hasMixedMedia = false;
      messageObject.imageUrl = imageUrls[0];
      messageObject.imageUrls = imageUrls;
      messageObject.multipleImages = true;
      messageObject.imageCount = imageCount;
    } else {
      messageObject.imageUrl = imageUrls[0];
    }

    dispatch(chatPortalReducer.addMessage(messageObject as Message));

    if (isOffline) {
      await saveOfflineMessage(messageObject);
      return;
    }

    try {
      dispatch(chatPortalReducer.setTyping(true));

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const isMultipleImages = Array.isArray(_imageUrl);
      const imageCount = isMultipleImages ? _imageUrl.length : 1;

      let botResponses: string[];

      if (isMultipleImages && imageCount > 1) {
        botResponses = [
          `Thank you for sharing ${imageCount} images. I can see them all clearly and they provide great context.`,
          `I've received all ${imageCount} images. This comprehensive view is very helpful.`,
          `Great! I can see all ${imageCount} images you shared. They give me a complete picture of the situation.`,
          `Thank you for the ${imageCount} images. Based on what I see, I have a better understanding of your concern.`,
          `I've reviewed all ${imageCount} images. Can you tell me more about what you'd like me to focus on?`,
          `Thanks for sharing these ${imageCount} images. They're very clear and informative.`,
        ];
      } else {
        botResponses = [
          "Thank you for sharing the image. I can see it clearly.",
          "I've received your image. This is helpful information.",
          "I understand. The image you shared provides good context.",
          "Thank you for the image. Based on what I see, I recommend consulting with a healthcare professional.",
          "I've reviewed your image. Can you tell me more about what you'd like me to focus on?",
        ];
      }

      const randomResponse =
        botResponses[Math.floor(Math.random() * botResponses.length)];

      dispatch(
        chatPortalReducer.addBotMessage({
          text: randomResponse,
        })
      );

      dispatch(chatPortalReducer.setTyping(false));

      const notificationTitle =
        isMultipleImages && imageCount > 1
          ? `${imageCount} Images Response`
          : "Image Response";

      await sendBotNotification(
        notificationTitle,
        randomResponse,
        subscription
      );
    } catch (error) {
      console.error("Error processing image:", error);
      dispatch(chatPortalReducer.setTyping(false));
    }
  };

export const sendVoiceAndGetResponse =
  (
    _audioUrl: string,
    _duration: number,
    subscription?: PushSubscription | null,
    isOffline: boolean = false
  ) =>
  async (dispatch: AppDispatch) => {
    const tempId = Date.now();
    const messageObject = {
      id: tempId,
      audioUrl: _audioUrl,
      audioDuration: _duration,
      sender: "user",
      time: new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isPending: isOffline,
    };

    dispatch(chatPortalReducer.addMessage(messageObject as Message));

    if (isOffline) {
      await saveOfflineMessage(messageObject);
      return;
    }

    try {
      dispatch(chatPortalReducer.setTyping(true));

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const botResponses = [
        "Thank you for the voice message. I've listened to it.",
        "I've received your voice message. That's helpful information.",
        "I understand from your voice message. Can you tell me more?",
        "Thank you for sharing. Based on your voice message, I recommend consulting with a healthcare professional.",
        "I've heard your voice message. What else would you like to share?",
      ];

      const randomResponse =
        botResponses[Math.floor(Math.random() * botResponses.length)];

      dispatch(
        chatPortalReducer.addBotMessage({
          text: randomResponse,
        })
      );

      dispatch(chatPortalReducer.setTyping(false));

      await sendBotNotification(
        "Voice Message Response",
        randomResponse,
        subscription
      );
    } catch (error) {
      console.error("Error processing voice message:", error);
      dispatch(chatPortalReducer.setTyping(false));
    }
  };

export const sendVideoAndGetResponse =
  (
    _videoUrl: string,
    _videoType?: string,
    subscription?: PushSubscription | null,
    isOffline: boolean = false
  ) =>
  async (dispatch: AppDispatch) => {
    const tempId = Date.now();
    const messageObject = {
      id: tempId,
      videoUrl: _videoUrl,
      videoType: _videoType,
      sender: "user",
      time: new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isPending: isOffline,
    };

    dispatch(chatPortalReducer.addMessage(messageObject as Message));

    if (isOffline) {
      await saveOfflineMessage(messageObject);
      return;
    }

    try {
      dispatch(chatPortalReducer.setTyping(true));

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const botResponses = [
        "Thank you for sharing the video. I've received it.",
        "I've received your video. This provides helpful context.",
        "Thank you for the video. I can see what you're sharing.",
        "I've reviewed your video. Based on what I see, I recommend consulting with a healthcare professional.",
        "Thank you for the video. Can you tell me more about what you'd like me to focus on?",
      ];

      const randomResponse =
        botResponses[Math.floor(Math.random() * botResponses.length)];

      dispatch(
        chatPortalReducer.addBotMessage({
          text: randomResponse,
        })
      );

      dispatch(chatPortalReducer.setTyping(false));

      await sendBotNotification("Video Response", randomResponse, subscription);
    } catch (error) {
      console.error("Error processing video:", error);
      dispatch(chatPortalReducer.setTyping(false));
    }
  };

export const sendMediaAndGetResponse =
  (
    mediaUrls: string[],
    mediaTypes: string[],
    subscription?: PushSubscription | null,
    isOffline: boolean = false
  ) =>
  async (dispatch: AppDispatch) => {
    const tempId = Date.now();
    const imageCount = mediaTypes.filter((type) => type === "image").length;
    const videoCount = mediaTypes.filter((type) => type === "video").length;
    const totalCount = mediaUrls.length;
    const hasMixedMedia = imageCount > 0 && videoCount > 0;

    const messageObject: any = {
      id: tempId,
      mediaUrls: mediaUrls,
      mediaTypes: mediaTypes,
      mediaCount: totalCount,
      hasMixedMedia: hasMixedMedia,
      sender: "user",
      time: new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isPending: isOffline,
    };

    if (mediaUrls.length > 0) {
      if (mediaTypes[0] === "image") {
        messageObject.imageUrl = mediaUrls[0];
      } else if (mediaTypes[0] === "video") {
        messageObject.videoUrl = mediaUrls[0];
        messageObject.videoType = "video/mp4";
      }
    }

    if (imageCount > 1 && videoCount === 0) {
      messageObject.imageUrls = mediaUrls;
      messageObject.multipleImages = true;
      messageObject.imageCount = imageCount;
    }

    dispatch(chatPortalReducer.addMessage(messageObject as Message));

    if (isOffline) {
      await saveOfflineMessage(messageObject);
      return;
    }

    try {
      dispatch(chatPortalReducer.setTyping(true));

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const imageCount = mediaTypes.filter((type) => type === "image").length;
      const videoCount = mediaTypes.filter((type) => type === "video").length;
      const totalCount = mediaUrls.length;

      let botResponses: string[];

      if (imageCount > 0 && videoCount > 0) {
        botResponses = [
          `Thank you for sharing ${imageCount} image${
            imageCount > 1 ? "s" : ""
          } and ${videoCount} video${
            videoCount > 1 ? "s" : ""
          }. I can see them all clearly.`,
          `I've received all ${totalCount} media files (${imageCount} image${
            imageCount > 1 ? "s" : ""
          }, ${videoCount} video${
            videoCount > 1 ? "s" : ""
          }). This is very comprehensive.`,
          `Great! I can see all ${imageCount} image${
            imageCount > 1 ? "s" : ""
          } and ${videoCount} video${
            videoCount > 1 ? "s" : ""
          } you shared. They provide excellent context.`,
          `Thank you for the ${totalCount} media files. Based on what I see, I have a better understanding of your concern.`,
          `I've reviewed all the media you shared (${imageCount} image${
            imageCount > 1 ? "s" : ""
          } and ${videoCount} video${
            videoCount > 1 ? "s" : ""
          }). Can you tell me more?`,
        ];
      } else if (videoCount > 1) {
        botResponses = [
          `Thank you for sharing ${videoCount} videos. I've received them all.`,
          `I've received all ${videoCount} videos. This provides excellent context.`,
          `Great! I can see all ${videoCount} videos you shared.`,
          `Thank you for the ${videoCount} videos. Based on what I see, I recommend consulting with a healthcare professional.`,
        ];
      } else if (imageCount > 1) {
        botResponses = [
          `Thank you for sharing ${imageCount} images. I can see them all clearly.`,
          `I've received all ${imageCount} images. This comprehensive view is very helpful.`,
          `Great! I can see all ${imageCount} images you shared.`,
        ];
      } else {
        botResponses = [
          "Thank you for sharing. I can see it clearly.",
          "I've received your media. This is helpful information.",
        ];
      }

      const randomResponse =
        botResponses[Math.floor(Math.random() * botResponses.length)];

      dispatch(
        chatPortalReducer.addBotMessage({
          text: randomResponse,
        })
      );

      dispatch(chatPortalReducer.setTyping(false));

      const notificationTitle =
        imageCount > 0 && videoCount > 0
          ? "Mixed Media Response"
          : totalCount > 1
          ? `${totalCount} Media Files Response`
          : "Media Response";

      await sendBotNotification(
        notificationTitle,
        randomResponse,
        subscription
      );
    } catch (error) {
      console.error("Error processing media:", error);
      dispatch(chatPortalReducer.setTyping(false));
    }
  };
