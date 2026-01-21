"use client";
import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { RootState } from "@/store/store";
import {
  sendMessageAndGetResponse,
  sendImageAndGetResponse,
  sendVoiceAndGetResponse,
  sendVideoAndGetResponse,
  sendMediaAndGetResponse,
  sendBotNotification,
} from "@/store/actions/chatPortalAction";
import styles from "./chat-portal.module.scss";
import * as audioReducer from "@/store/reducers/audioReducer";
import * as cameraReducer from "@/store/reducers/cameraReducer";
import * as chatPortalReducer from "@/store/reducers/chatPortalReducer";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useNotification } from "@/utils/notification-hook";
import {
  debugPushNotificationSupport,
  isMobileDevice,
} from "@/utils/mobile-detection";
import { useSearchParams } from "next/navigation";
import {
  getSharedContent,
  deleteSharedContent,
  clearOldSharedContent,
} from "@/utils/shared-content-db";
import MultiImagePreview, { MediaFile } from "../multi-image-preview";
import {
  deleteOfflineMessage,
  getOfflineMessages,
  saveOfflineMessage,
} from "@/utils/offline-chat-message";
import loadingIcon from "../../../public/images/offline-message-icon.png";
import cameraIcon from "../../../public/icons/camera.png";
import micIcon from "../../../public/icons/Vector.png";
import { getTimeString } from "@/utils/constant";
import { ChatContext } from "@/utils/context-api";
import { sendMessage, subscribeToUserChatList, unsubscribeFromUserChatList, uploadFileApi, getUserMessages, resetUnreadCount } from "@/store/actions/chat-action";
import ChatFooter from "./chat-footer";
import ChatContainer from "./chat-body";
import MediaAccess from "./media-access";
import { requestNotificationPermission } from "./common-service";
import createEncryptedSession, { EncryptedSession, EncryptedSessionSeed } from "@/utils/crypto-helper";
import { Conversation } from "@/types/chatType";
import { setActiveChat, add_message, remove_message } from "@/store/reducers/chatReducer";
import { getMessagePreview, handleCapturePhoto, handleFilesSelect, handleMicrophoneData, processAndUploadFile, RenderAudioMessage, RenderLegacyImageMessage, RenderNewMediaMessage, RenderTextMessage, RenderVideoMessage } from "./chat-common-service";


const ChatPortal = () => {
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const { messages } = useAppSelector(
    (state: RootState) => state.chatPortal
  );
  const { conversation_list, active_chat } = useAppSelector(
    (state) => state.chat
  );

  const { user } = useAppSelector((state) => state.user);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const { messages: firebaseMessages } = useAppSelector((state) => state.chat);
  const { isCameraOpen } = useAppSelector((state) => state.camera);
  const { isRecording } = useAppSelector((state) => state.audio);
  const [cryptoSession, setCryptoSession] = useState<EncryptedSession | null>(null);
  const { subscription } = useNotification();
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isMediaActionOpen, setIsMediaActionOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [hasCheckedSharedContent, setHasCheckedSharedContent] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaFile[]>([]);
  const [isMediaPreviewOpen, setIsMediaPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"upload" | "view">("upload");
  const [viewCaption, setViewCaption] = useState<string>("");
  const [isOffline, setIsOffline] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const isSyncingRef = useRef(false);
  const [queryChatId, setQueryChatId] = useState<string | null>(null);
  const lastNotifiedMessageRef = useRef<string | null>(null);

  useEffect(() => {
    setQueryChatId(searchParams?.get("chatId"));
  }, [searchParams]);


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (user?.id) {
      dispatch(subscribeToUserChatList(String(user.id)));
    }
  }, [user?.id, dispatch]);

  useEffect(() => {
    if (!conversation_list || conversation_list.length === 0) return;

    if (queryChatId) {
      const requestedChat = conversation_list.find(
        (conv) => conv.chat_id === queryChatId
      );
      if (requestedChat && requestedChat.chat_id !== active_chat?.chat_id) {
        dispatch(setActiveChat(requestedChat));
        return;
      }
    }

    if (!active_chat) {
      dispatch(setActiveChat(conversation_list[0]));
    }
  }, [conversation_list, queryChatId, active_chat?.chat_id, dispatch]);

  useEffect(() => {
    if (active_chat?.chat_id) {
      dispatch(getUserMessages(active_chat.chat_id));
      if (active_chat?.myInfo?.badgeCount > 0) {
        dispatch(resetUnreadCount(active_chat.chat_id));
      }
    }
  }, [active_chat?.chat_id, dispatch]);

  useEffect(() => {
    requestNotificationPermission();
    scrollToBottom();
    return () => {
      unsubscribeFromUserChatList();
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [firebaseMessages, messages, isUploading]);

  const prevMessagesLengthRef = useRef(0);

  useEffect(() => {
    if (!firebaseMessages?.length) {
      prevMessagesLengthRef.current = 0;
      return;
    }

    const isDeletion = firebaseMessages.length < prevMessagesLengthRef.current;
    prevMessagesLengthRef.current = firebaseMessages.length;

    if (isDeletion) {
      // Don't notify on deletion
      const lastMessage = firebaseMessages[firebaseMessages.length - 1];
      const lastMessageId = lastMessage?.messageId || lastMessage?.id;
      if (lastMessageId) {
        lastNotifiedMessageRef.current = lastMessageId;
      }
      return;
    }

    const lastMessage = firebaseMessages[firebaseMessages?.length - 1];
    const lastMessageId = lastMessage?.messageId || lastMessage?.id;
    if (!lastMessageId) return;

    const currentUserId = user?.id ? String(user.id) : null;
    const isFromPartner =
      lastMessage?.senderId &&
      currentUserId &&
      lastMessage.senderId !== currentUserId;
    const alreadyHandled = lastNotifiedMessageRef.current === lastMessageId;

    if (
      isFromPartner &&
      !alreadyHandled &&
      active_chat?.partnerInfo?.name
    ) {
      const title = `${active_chat.partnerInfo.name}`;

      (async () => {
        let body = getMessagePreview(lastMessage);
        const isEncrypted = typeof body === 'string' && body.trim().startsWith('{');

        // If it looks encrypted but session isn't ready yet, wait for it (effect will re-run)
        if (isEncrypted && !cryptoSession) {
          return;
        }

        // Try to decrypt if it looks like an encrypted payload
        if (isEncrypted && cryptoSession) {
          try {
            const parsed = JSON.parse(body);
            if (parsed.data && parsed.sessionId) {
              body = await cryptoSession.decrypt(body);
            }
          } catch (e) {
            console.debug("Failed to decrypt notification body:", e);
          }
        }

        sendBotNotification(title, body, subscription).catch((err) =>
          console.error("Failed to send notification:", err)
        );

        // Mark as handled after processing (even if decryption failed)
        lastNotifiedMessageRef.current = lastMessageId;
      })();
    } else {
      // If it's not from partner or already handled, just mark as handled to avoid re-checks
      lastNotifiedMessageRef.current = lastMessageId;
    }
  }, [
    firebaseMessages,
    user?.id,
    active_chat?.partnerInfo?.name,
    subscription,
    getMessagePreview,
    cryptoSession,
  ]);


  useEffect(() => {
    // Use setTimeout to ensure DOM is fully rendered before scrolling
    const timer = setTimeout(() => {
      endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
    return () => clearTimeout(timer);
  }, [messages]);

  const syncOfflineMessages = useCallback(async () => {
    if (isOffline || isSyncingRef.current) return;

    try {
      isSyncingRef.current = true;
      const offlineMsgs = await getOfflineMessages();

      if (offlineMsgs.length === 0) {
        isSyncingRef.current = false;
        return;
      }

      for (const msg of offlineMsgs) {
        try {
          const chatId = msg.chatId;
          if (!chatId) {
            console.warn("Offline message missing chatId, skipping:", msg);
            dispatch(remove_message(msg.id));
            await deleteOfflineMessage(msg.id);
            continue;
          }

          if (msg.text) {
            await dispatch(sendMessage(chatId, msg.text));
            dispatch(sendMessageAndGetResponse(msg.text, false, subscription));
          } else if (msg.audioUrl || msg.imageUrl || msg.videoUrl || msg.mediaUrls) {
            let mediaData = null;
            let text = "Media message";

            if (msg.audioUrl) {
              mediaData = { fileType: "audio", filesUrl: msg.audioUrl, duration: msg.audioDuration };
              text = "Voice Message";
              dispatch(sendVoiceAndGetResponse(msg.audioUrl, msg.audioDuration, subscription));
            } else if (msg.imageUrl) {
              mediaData = { fileType: "image", filesUrl: msg.imageUrl, duration: null };
              text = msg.caption || "Image message";
              dispatch(sendImageAndGetResponse(msg.imageUrl, msg.caption, subscription));
            } else if (msg.videoUrl) {
              mediaData = { fileType: "video", filesUrl: msg.videoUrl, duration: null };
              text = "Video Message";
              dispatch(sendVideoAndGetResponse(msg.videoUrl, msg.videoType, subscription));
            } else if (msg.mediaUrls) {
              mediaData = {
                fileType: msg.mediaUrls.length > 1 ? "multiple" : msg.mediaTypes[0],
                filesUrl: msg.mediaUrls,
                mediaTypes: msg.mediaTypes,
                duration: null
              };
              text = msg.mediaUrls.length > 1 ? "Multiple Media" : "Media message";
              dispatch(sendMediaAndGetResponse(msg.mediaUrls, msg.mediaTypes, subscription));
            }

            if (mediaData) {
              await dispatch(sendMessage(chatId, text, mediaData));
            }
          }

          dispatch(remove_message(msg.id));
          dispatch(chatPortalReducer.removeMessage(msg.id));
          await deleteOfflineMessage(msg.id);
        } catch (msgError) {
          console.error("Failed to sync offline message", msg?.id, msgError);
        }
      }
    } catch (error) {
      console.log("Error during offline sync:", error);
    } finally {
      isSyncingRef.current = false;
    }
  }, [dispatch, subscription]);


  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      syncOfflineMessages();
    };

    const handleOffline = () => setIsOffline(true);

    setIsOffline(!navigator.onLine);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if (navigator.onLine) {
      syncOfflineMessages();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [syncOfflineMessages]);

  useEffect(() => {
    const debugMobilePush = async () => {
      if (isMobileDevice()) {
        await debugPushNotificationSupport();
      }
    };

    debugMobilePush();
  }, [subscription]);

  useEffect(() => {
    if (hasCheckedSharedContent) return;

    const checkForSharedContent = async () => {
      try {
        let sharedData = null;
        const shareId = searchParams.get("shareId");
        const isOffline = !navigator.onLine;

        if (shareId && !isOffline) {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000);

          try {
            const response = await fetch(
              `/api/share-target?shareId=${shareId}`,
              {
                signal: controller.signal,
              }
            );

            clearTimeout(timeoutId);

            if (response.ok) {
              sharedData = await response.json();
              console.log("Fetched shared data from API:", sharedData);
            }
          } catch (fetchError: any) {
            clearTimeout(timeoutId);
            if (fetchError.name !== "AbortError") {
              console.warn(
                "API fetch failed (may be offline):",
                fetchError.message
              );
            }
          }
        }

        if (!sharedData) {
          const pendingShareId =
            sessionStorage.getItem("pendingShareId") || shareId;
          if (pendingShareId) {
            if (sessionStorage.getItem("pendingShareId")) {
              sessionStorage.removeItem("pendingShareId");
            }

            sharedData = await getSharedContent(pendingShareId);

            if (sharedData) {
              await deleteSharedContent(pendingShareId);
            }
          }
        }

        clearOldSharedContent().catch((err) =>
          console.log("Error clearing old content:", err)
        );

        if (!sharedData) {
          setHasCheckedSharedContent(true);
          return;
        }

        if (
          sharedData.hasMedia &&
          sharedData.files &&
          Array.isArray(sharedData.files) &&
          sharedData.files.length > 0
        ) {
          const mediaFiles: MediaFile[] = [];
          const audioFiles: any[] = [];

          for (let i = 0; i < sharedData.files.length; i++) {
            const file = sharedData.files[i];
            if (file.contentType === "image") {
              const blob = await fetch(file.fileData).then((r) => r.blob());
              const imageFile = new File(
                [blob],
                file.fileName || `shared_image_${i}.jpg`,
                { type: file.mimeType || "image/jpeg" }
              );
              mediaFiles.push({
                id: `shared_${Date.now()}_${i}`,
                url: file.fileData,
                file: imageFile,
                type: "image",
                mimeType: file.mimeType || "image/jpeg",
              });
            } else if (file.contentType === "video") {
              const blob = await fetch(file.fileData).then((r) => r.blob());
              const videoFile = new File(
                [blob],
                file.fileName || `shared_video_${i}.mp4`,
                { type: file.mimeType || "video/mp4" }
              );
              mediaFiles.push({
                id: `shared_${Date.now()}_${i}`,
                url: file.fileData,
                file: videoFile,
                type: "video",
                mimeType: file.mimeType || "video/mp4",
              });
            } else if (file.contentType === "audio") {
              audioFiles.push(file);
            }
          }

          if (mediaFiles.length > 1) {
            setMediaItems(mediaFiles);
            setPreviewMode("upload");
            setIsMediaPreviewOpen(true);
          } else if (mediaFiles.length === 1) {
            setMediaItems(mediaFiles);
            setPreviewMode("upload");
            setIsMediaPreviewOpen(true);
          }

          for (let i = 0; i < audioFiles.length; i++) {
            const file = audioFiles[i];
            const newMessage: any = {
              id: Date.now() + Math.random() + i,
              audioUrl: file.fileData,
              audioDuration: 0,
              sender: "user",
              time: new Date().toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              }),
            };
            dispatch(chatPortalReducer.addMessage(newMessage));
            dispatch(sendVoiceAndGetResponse(file.fileData, 0, subscription));
            if (i < audioFiles.length - 1) {
              await new Promise((resolve) => setTimeout(resolve, 200));
            }
          }
        } else if (
          sharedData.hasMedia &&
          sharedData.fileData &&
          sharedData.mediaType
        ) {
          if (
            sharedData.mediaType === "image" ||
            sharedData.mediaType === "video"
          ) {
            const blob = await fetch(sharedData.fileData).then((r) => r.blob());
            const fileName =
              sharedData.fileName ??
              `shared_${sharedData.mediaType}.${sharedData.mediaType === "image" ? "jpg" : "mp4"
              }`;
            const mediaFile = new File([blob], fileName, {
              type: sharedData.mimeType ?? `${sharedData.mediaType}/*`,
            });
            const mediaItem: MediaFile = {
              id: `shared_single_${Date.now()}`,
              url: sharedData.fileData,
              file: mediaFile,
              type: sharedData.mediaType,
              mimeType: sharedData.mimeType,
            };
            setMediaItems([mediaItem]);
            setPreviewMode("upload");
            setIsMediaPreviewOpen(true);
          } else if (sharedData.mediaType === "audio") {
            const newMessage: any = {
              id: Date.now() + Math.random(),
              audioUrl: sharedData.fileData,
              audioDuration: 0,
              sender: "user",
              time: new Date().toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              }),
            };
            dispatch(chatPortalReducer.addMessage(newMessage));
            dispatch(
              sendVoiceAndGetResponse(sharedData.fileData, 0, subscription)
            );
          }
        } else if (sharedData.text || sharedData.title || sharedData.url) {
          const newMessage: any = {
            id: Date.now() + Math.random(),
            sender: "user",
            time: new Date().toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          };
          newMessage.text =
            sharedData.text || sharedData.title || sharedData.url || "";
          dispatch(chatPortalReducer.addMessage(newMessage));
          dispatch(
            sendMessageAndGetResponse(newMessage.text, false, subscription)
          );
        }

        if (shareId && window.history.replaceState) {
          const newUrl = window.location.pathname;
          window.history.replaceState({}, "", newUrl);
        }

        setHasCheckedSharedContent(true);
      } catch (error) {
        console.log("Error checking for shared content:", error);
        setHasCheckedSharedContent(true);
      }
    };

    checkForSharedContent();
  }, [dispatch, hasCheckedSharedContent, searchParams, subscription]);

  const lastMessageData: any = messages.at(-1);

  const handleSendMessage = async () => {
    if (inputValue.trim() === "" || !active_chat?.chat_id) return;

    let messageToSend = inputValue;

    // Encrypt message if crypto session is available
    if (cryptoSession) {
      try {
        messageToSend = await cryptoSession.encrypt(inputValue);
      } catch (error) {
        console.error("Encryption failed:", error);
      }
    }

    if (isOffline) {
      const tempId = Date.now();
      const newMessage: any = {
        id: tempId,
        text: messageToSend,
        senderId: String(user?.id),
        sender: "user",
        time: getTimeString(),
        sentAt: Date.now(),
        isPending: true,
        chatId: active_chat.chat_id,
      };

      setInputValue("");
      dispatch(add_message(newMessage));
      dispatch(chatPortalReducer.addMessage(newMessage));
      await saveOfflineMessage(newMessage);
    } else {
      setInputValue("");
      dispatch(sendMessage(active_chat.chat_id, messageToSend));
      // Also send to bot/notification if needed
      dispatch(sendMessageAndGetResponse(messageToSend, false, subscription));
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSendMessage();
    }
  };

  const handleTakePhoto = async () => {
    setIsMediaActionOpen(false);
    handleCapturePhoto(dispatch, cameraReducer);
  };

  const handlePhotoCapture = async (photoData: string, caption?: string) => {
    dispatch(cameraReducer.resetCamera());
    if (isOffline) {
      const tempId = Date.now();
      const newMessage: any = {
        id: tempId,
        imageUrl: photoData,
        caption: caption,
        senderId: String(user?.id),
        sender: "user",
        time: getTimeString(),
        sentAt: Date.now(),
        isPending: true,
        chatId: active_chat?.chat_id,
      };
      dispatch(add_message(newMessage));
      dispatch(chatPortalReducer.addMessage(newMessage));
      await saveOfflineMessage(newMessage);
    } else {
      setIsUploading(true);
      const res = await fetch(photoData);
      const blob = await res.blob();
      const fileType = blob.type;
      const fileName = `captured_${Date.now()}.jpg`;

      const uploadedUrls = await processAndUploadFile([
        { blob, fileName, fileType },
      ]);

      if (uploadedUrls && uploadedUrls.length > 0) {
        let finalUrl = uploadedUrls[0];
        let finalCaption = caption;

        if (cryptoSession) {
          try {
            finalUrl = await cryptoSession.encrypt(finalUrl);
            if (finalCaption) {
              finalCaption = await cryptoSession.encrypt(finalCaption);
            }
          } catch (e) {
            console.error("Encryption failed:", e);
          }
        }

        dispatch(
          sendImageAndGetResponse(uploadedUrls[0], caption, subscription, false)
        );

        if (active_chat?.chat_id) {
          const media = {
            fileType: "image",
            filesUrl: finalUrl,
            duration: null,
          };
          dispatch(sendMessage(active_chat.chat_id, finalCaption || "Image message", media));
        }
      }
      setIsUploading(false);
    }
  };

  const handleVideoCapture = async (videoUrl: string, videoType: string) => {
    dispatch(cameraReducer.resetCamera());

    if (isOffline) {
      const tempId = Date.now();
      const newMessage: any = {
        id: tempId,
        videoUrl: videoUrl,
        videoType: videoType,
        senderId: String(user?.id),
        sender: "user",
        time: getTimeString(),
        sentAt: Date.now(),
        isPending: true,
        chatId: active_chat?.chat_id,
      };
      dispatch(add_message(newMessage));
      dispatch(chatPortalReducer.addMessage(newMessage));
      await saveOfflineMessage(newMessage);
    } else {
      setIsUploading(true);
      const res = await fetch(videoUrl);
      const blob = await res.blob();
      const finalType = videoType || "video/mp4";
      const fileName = `captured_${Date.now()}.mp4`;

      const uploadedUrls = await processAndUploadFile([
        { fileName, fileType: finalType, blob },
      ]);

      if (uploadedUrls && uploadedUrls.length > 0) {
        let finalUrl = uploadedUrls[0];
        if (cryptoSession) {
          try {
            finalUrl = await cryptoSession.encrypt(finalUrl);
          } catch (e) {
            console.error("Encryption failed:", e);
          }
        }

        dispatch(
          sendMediaAndGetResponse(
            uploadedUrls,
            [finalType],
            subscription,
            false
          )
        );

        if (active_chat?.chat_id) {
          const media = {
            fileType: "video",
            filesUrl: finalUrl,
            duration: null, // Could potentially calculate duration if needed
          };
          dispatch(sendMessage(active_chat.chat_id, "Video Message", media));
        }
      }
      setIsUploading(false);
    }
  };

  const handleCameraClose = () => {
    dispatch(cameraReducer.setCameraOpen(false));
  };

  const handlePhotoLibrary = () => {
    setIsMediaActionOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    handleFilesSelect(event, setMediaItems, setPreviewMode, setIsMediaPreviewOpen);

  };

  const handleMicrophoneClick = async () => {
    handleMicrophoneData(dispatch, audioReducer);

  };

  const handleVoiceMessageSend = async (audioBlob: Blob, duration: number) => {
    try {
      if (duration <= 0) {
        dispatch(audioReducer.resetAudio());
        return;
      }

      const audioUrl = URL.createObjectURL(audioBlob);
      dispatch(audioReducer.resetAudio());

      if (isOffline) {
        const tempId = Date.now();
        const newMessage: any = {
          id: tempId,
          audioUrl: audioUrl,
          audioDuration: duration,
          senderId: String(user?.id),
          sender: "user",
          time: getTimeString(),
          sentAt: Date.now(),
          isPending: true,
          chatId: active_chat?.chat_id,
        };
        dispatch(add_message(newMessage));
        dispatch(chatPortalReducer.addMessage(newMessage));
        await saveOfflineMessage(newMessage);
      } else {
        setIsUploading(true);
        const fileType = audioBlob.type || "audio/webm";
        const ext = fileType.includes("mp3") ? "mp3" : "webm";
        const fileName = `voice_${Date.now()}.${ext}`;
        const uploadedUrls = await processAndUploadFile([
          { fileName, fileType, blob: audioBlob },
        ]);

        if (uploadedUrls && uploadedUrls.length > 0) {
          dispatch(
            sendVoiceAndGetResponse(
              uploadedUrls[0],
              duration,
              subscription,
              false
            )
          );

          if (active_chat?.chat_id) {
            let finalUrl = uploadedUrls[0];
            if (cryptoSession) {
              try {
                finalUrl = await cryptoSession.encrypt(finalUrl);
              } catch (e) {
                console.error("Encryption failed:", e);
              }
            }

            const media = {
              fileType: "audio",
              filesUrl: finalUrl,
              duration: duration,
            };
            dispatch(sendMessage(active_chat.chat_id, "Voice Message", media));
          }
        }
        setIsUploading(false);
      }
    } catch (error) {
      console.log("Error sending voice message:", error);
      dispatch(audioReducer.resetAudio());
    }
  };

  const handleVoiceMessageCancel = () => {
    dispatch(audioReducer.resetAudio());
  };

  const handleMediaSend = async (items: MediaFile[]) => {
    if (items.length === 0) return;

    const validItems = items.filter(
      (item) => item.url && item.url.trim() !== ""
    );

    if (validItems.length === 0) {
      console.log("No valid media items to send");
      setIsMediaPreviewOpen(false);
      setMediaItems([]);
      setViewCaption("");
      return;
    }

    // Close preview immediately so chat view is visible while uploading happens
    setIsMediaPreviewOpen(false);
    setMediaItems([]);
    setViewCaption("");

    const mediaUrls = validItems.map((item) => item.url);
    const mediaTypes = validItems.map((item) => item.type);
    const mediaMimeTypes = validItems.map(
      (item) =>
        item.mimeType || (item.type === "video" ? "video/mp4" : "image/jpeg")
    );

    const imageCount = mediaTypes.filter((type) => type === "image").length;
    const videoCount = mediaTypes.filter((type) => type === "video").length;
    const totalCount = validItems.length;

    const hasMixedMedia = imageCount > 0 && videoCount > 0;
    const hasMultipleMedia = totalCount > 1;

    if (isOffline) {
      const tempId = Date.now();
      if (hasMultipleMedia) {
        const newMessage: any = {
          id: tempId,
          senderId: String(user?.id),
          sender: "user",
          time: getTimeString(),
          sentAt: Date.now(),
          isPending: true,
          chatId: active_chat?.chat_id,
          mediaUrls,
          mediaTypes,
          mediaMimeTypes,
          mediaCount: totalCount,
          hasMixedMedia,
          imageUrl: validItems[0].url,
          multipleImages: totalCount > 1,
          imageCount: totalCount,
        };
        dispatch(add_message(newMessage));
        dispatch(chatPortalReducer.addMessage(newMessage));
        await saveOfflineMessage(newMessage);
      } else {
        const singleItem = validItems[0];
        const newMessage: any = {
          id: tempId,
          senderId: String(user?.id),
          sender: "user",
          time: getTimeString(),
          sentAt: Date.now(),
          isPending: true,
          chatId: active_chat?.chat_id,
        };

        if (singleItem.type === "image") {
          newMessage.imageUrl = singleItem.url;
        } else if (singleItem.type === "video") {
          newMessage.videoUrl = singleItem.url;
          newMessage.videoType = singleItem.mimeType || "video/mp4";
        }
        dispatch(add_message(newMessage));
        dispatch(chatPortalReducer.addMessage(newMessage));
        await saveOfflineMessage(newMessage);
      }
      return;
    }

    try {
      setIsUploading(true);
      const itemsToUpload = [];
      const mediaTypes = validItems.map((item) => item?.type);

      for (const item of validItems) {
        let blob: Blob;
        let fileName = "";
        let fileType = "";

        if (item.file) {
          blob = item.file;
          fileName = item.file.name;
          fileType = item.file.type;
        } else {
          blob = await fetch(item.url).then((response) => response.blob());
          const ext = item.type === "video" ? "mp4" : "jpg";
          fileName = `upload_${Date.now()}.${ext}`;
        }

        itemsToUpload.push({ fileName, fileType, blob });
      }

      const uploadedUrls = await processAndUploadFile(itemsToUpload);

      if (uploadedUrls && uploadedUrls.length > 0) {
        let finalUrls: string | string[] = uploadedUrls;
        if (cryptoSession) {
          try {
            if (uploadedUrls.length > 1) {
              finalUrls = await Promise.all(uploadedUrls.map(url => cryptoSession.encrypt(url)));
            } else {
              finalUrls = await cryptoSession.encrypt(uploadedUrls[0]);
            }
          } catch (e) {
            console.error("Encryption failed:", e);
          }
        }

        if (uploadedUrls.length > 1) {
          dispatch(
            sendMediaAndGetResponse(
              uploadedUrls,
              mediaTypes,
              subscription,
              false
            )
          );
        } else {
          const singleUrl = uploadedUrls[0];
          const singleType = mediaTypes[0];

          if (singleType === "image") {
            dispatch(
              sendImageAndGetResponse(singleUrl, undefined, subscription, false)
            );
          } else if (singleType === "video") {
            dispatch(
              sendVideoAndGetResponse(
                singleUrl,
                validItems[0].mimeType || "video/mp4",
                subscription,
                false
              )
            );
          }
        }

        if (active_chat?.chat_id) {
          const media = {
            fileType: uploadedUrls?.length > 1 ? "multiple" : mediaTypes[0],
            filesUrl: finalUrls,
            mediaTypes: mediaTypes,
            duration: null,
          };
          dispatch(
            sendMessage(
              active_chat.chat_id,
              uploadedUrls.length > 1 ? "Multiple Media" : "Media message",
              media
            )
          );
        }
      }
      setIsUploading(false);
    } catch (error) {
      console.error("Failed to upload media:", error);
      setIsUploading(false);
    }
  };

  const handleRemoveMedia = (mediaId: string) => {
    setMediaItems((prev) => prev.filter((item) => item.id !== mediaId));
  };

  const handleCloseMediaPreview = () => {
    setIsMediaPreviewOpen(false);
    setMediaItems([]);
    setViewCaption("");
  };


  const handleViewMultipleImages = useCallback(async (imageUrls: string[], caption?: string) => {
    const decryptedUrls = await Promise.all(
      imageUrls.map(async (url) => {
        if (cryptoSession && typeof url === "string" && url.trim().startsWith("{")) {
          try {
            return await cryptoSession.decrypt(url);
          } catch (e) {
            return url;
          }
        }
        return url;
      })
    );

    const images: MediaFile[] = decryptedUrls.map((url, index) => ({
      id: `view_${Date.now()}_${index}`,
      url,
      file: new File([], `image_${index}.jpg`),
      type: "image",
    }));

    setMediaItems(images);
    setViewCaption(caption || "");
    setPreviewMode("view");
    setIsMediaPreviewOpen(true);
  }, [cryptoSession]);

  const handleViewMultipleMedia = useCallback(async (
    mediaUrls: string[],
    mediaTypes: string[],
    caption?: string,
    mediaMimeTypes?: string[]
  ) => {
    const decryptedUrls = await Promise.all(
      mediaUrls.map(async (url) => {
        if (cryptoSession && typeof url === "string" && url.trim().startsWith("{")) {
          try {
            return await cryptoSession.decrypt(url);
          } catch (e) {
            return url;
          }
        }
        return url;
      })
    );

    const mediaFiles: MediaFile[] = decryptedUrls.map((url, index) => {
      const type = mediaTypes[index] as "image" | "video";
      let mimeType = type === "video" ? "video/mp4" : "image/jpeg";
      let extension = type === "video" ? "mp4" : "jpg";

      if (mediaMimeTypes && mediaMimeTypes[index]) {
        mimeType = mediaMimeTypes[index];
        const extMatch = mimeType.match(/\/(.*)/);
        if (extMatch && extMatch[1]) {
          extension = extMatch[1];
        }
      } else if (url.startsWith("data:")) {
        const matches = url.match(/data:([^;]+);/);
        if (matches && matches[1]) {
          mimeType = matches[1];
          const extMatch = mimeType.match(/\/(.*)/);
          if (extMatch && extMatch[1]) {
            extension = extMatch[1];
          }
        }
      }

      return {
        id: `view_${Date.now()}_${index}`,
        url,
        file: new File([], `${type}_${index}.${extension}`),
        type,
        mimeType,
      };
    });

    setMediaItems(mediaFiles);
    setViewCaption(caption || "");
    setPreviewMode("view");
    setIsMediaPreviewOpen(true);
  }, [cryptoSession]);

  const renderMessageContent = useCallback((message: any) => {
    // Handle Firebase media format
    if (message?.media && message?.media?.filesUrl) {
      const { fileType, filesUrl, duration } = message.media;

      if (fileType === "image") {
        return <RenderLegacyImageMessage message={message} styles={styles} imageUrl={filesUrl} onOpenMultiple={handleViewMultipleImages} />;
      }
      if (fileType === "video") {
        return <RenderVideoMessage message={message} styles={styles} videoUrl={filesUrl} />;
      }
      if (fileType === "audio") {
        return <RenderAudioMessage message={{ ...message, audioDuration: duration, userId: user?.id }} styles={styles} audioUrl={filesUrl} userId={user?.id} />;
      }
      if (fileType === "multiple") {
        const mediaUrls = Array.isArray(filesUrl) ? filesUrl : [filesUrl];
        const types = message.media.mediaTypes || new Array(mediaUrls.length).fill("image");
        return <RenderNewMediaMessage message={{
          ...message,
          mediaUrls: mediaUrls,
          mediaTypes: types,
          mediaCount: mediaUrls.length,
        }} styles={styles} onOpenMedia={handleViewMultipleMedia} />;
      }
    }

    if (
      message.mediaUrls &&
      message.mediaTypes &&
      message.mediaCount &&
      message.mediaCount > 0 &&
      message.mediaUrls.length > 0 &&
      message.mediaTypes.length > 0 &&
      message.mediaUrls[0] &&
      message.mediaTypes[0]
    ) {
      return <RenderNewMediaMessage message={message} styles={styles} onOpenMedia={handleViewMultipleMedia} />;
    }
    if (message?.imageUrl) {
      return <RenderLegacyImageMessage message={message} styles={styles} onOpenMultiple={handleViewMultipleImages} />;
    }
    if (message.videoUrl) {
      return <RenderVideoMessage message={message} styles={styles} />;
    }
    if (message.audioUrl && message.audioDuration !== undefined) {
      return <RenderAudioMessage message={message} styles={styles} userId={user?.id} />;
    }
    return <RenderTextMessage message={message} styles={styles} />;
  }, [user?.id, handleViewMultipleImages, handleViewMultipleMedia]);

  const createSession = async (active_chat: Conversation | null) => {
    if (user?.id) {
      const seed: EncryptedSessionSeed = {
        userID: active_chat?.created_by ?? "",
        roomID: active_chat?.chat_id ?? ""
      }
      const session = await createEncryptedSession(seed);
      setCryptoSession(session);
    }
  }


  useEffect(() => {
    (async function () {
      if (user?.id && active_chat) {
        setCryptoSession(null);
        await createSession(active_chat);
      }
    })()
  }, [active_chat]);

  const session = useMemo(() => ({ sessionRef: cryptoSession, createSession: createSession }), [cryptoSession]);

  return (
    <div>
      <ChatContext.Provider value={session}>
        <div className={styles.chatWrapper}>
          <ChatContainer
            isOffline={isOffline}
            isMediaActionOpen={isMediaActionOpen}
            messages={firebaseMessages}
            isTyping={false}
            isUploading={isUploading}
            renderMessageContent={renderMessageContent}
            messagesEndRef={messagesEndRef}
          />

          <MediaAccess
            isMediaActionOpen={isMediaActionOpen}
            isCameraOpen={isCameraOpen}
            isRecording={isRecording}
            setIsMediaActionOpen={setIsMediaActionOpen}
            handleTakePhoto={handleTakePhoto}
            handlePhotoLibrary={handlePhotoLibrary}
            handleCameraClose={handleCameraClose}
            handlePhotoCapture={handlePhotoCapture}
            handleVideoCapture={handleVideoCapture}
            handleVoiceMessageSend={handleVoiceMessageSend}
            handleVoiceMessageCancel={handleVoiceMessageCancel}
            fileInputRef={fileInputRef}
            handleFileSelect={handleFileSelect}
          />

          <MultiImagePreview
            isOpen={isMediaPreviewOpen}
            images={mediaItems}
            onClose={handleCloseMediaPreview}
            onSend={previewMode === "upload" ? handleMediaSend : undefined}
            onRemove={previewMode === "upload" ? handleRemoveMedia : undefined}
            viewOnly={previewMode === "view"}
            initialCaption={viewCaption}
          />
        </div>
        <ChatFooter
          isOffline={isOffline}
          inputValue={inputValue}
          setInputValue={setInputValue}
          handleKeyPress={handleKeyPress}
          handleSendMessage={handleSendMessage}
          setIsMediaActionOpen={setIsMediaActionOpen}
          handleMicrophoneClick={handleMicrophoneClick}
          cameraIcon={cameraIcon}
          micIcon={micIcon}
          endOfMessagesRef={endOfMessagesRef}
        />
      </ChatContext.Provider>
    </div>
  );
};

export default ChatPortal;
