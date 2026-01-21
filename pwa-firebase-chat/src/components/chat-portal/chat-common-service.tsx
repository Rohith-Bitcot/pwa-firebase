import Image from "next/image";
import DecryptedContent, { useDecrypted } from "./decrypted-content";
import React, { useCallback } from "react";
import moment from "moment";
import AudioMessagePlayer from "../audio-message-player";
import { convertFileToBase64 } from "@/utils/helper-functions/page";
import { uploadFileApi } from "@/store/actions/chat-action";
import { Dispatch } from "@reduxjs/toolkit";
import { MediaFile } from "../multi-image-preview";

interface MessageProps {
    message: any;
    styles: any;
}

export const RenderTextMessage = React.memo(({ message, styles }: MessageProps) => {
    const formattedTime = message.time || (message.sentAt ? (typeof message.sentAt === "number" ? moment(message.sentAt).format("hh:mm A") : moment(message.sentAt.seconds * 1000).format("hh:mm A")) : "");

    return (
        <>
            <p className={styles.messageText}>
                <DecryptedContent content={message.text} />
            </p>
            <span className={message.showLargeTime ? styles.messageLargeTime : styles.messageTime}>
                {message.isPending ? (
                    <div className={styles.pendingWrapper}>
                        <div className={styles.pendingSpinner}></div>
                        <span>{formattedTime}</span>
                    </div>
                ) : (
                    formattedTime
                )}
            </span>
        </>
    );
});
RenderTextMessage.displayName = "RenderTextMessage";

export const RenderLegacyImageMessage = React.memo(({ message, styles, imageUrl, onOpenMultiple }: MessageProps & { imageUrl?: string; onOpenMultiple: (urls: string[], caption?: string) => void }) => {
    const urlToUse = imageUrl || message.imageUrl;
    const decryptedUrl = useDecrypted(urlToUse);
    const isMultiple = message?.multipleImages && message?.imageUrls?.length > 1;
    const formattedTime = message.time || (message.sentAt ? (typeof message.sentAt === "number" ? moment(message.sentAt).format("hh:mm A") : moment(message.sentAt.seconds * 1000).format("hh:mm A")) : "");

    return (
        <div className={styles.imageMessageWrapper}>
            <div
                className={`${styles.imageMessage} ${message.multipleImages ? styles.clickableImage : ""
                    }`}
                onClick={() => {
                    if (isMultiple) {
                        onOpenMultiple(message?.imageUrls, message?.caption);
                    }
                }}
                style={{
                    cursor: message.multipleImages ? "pointer" : "default",
                }}
            >
                {decryptedUrl && decryptedUrl !== "..." && (
                    <Image
                        src={decryptedUrl}
                        alt="Shared photo"
                        fill
                        className={styles.chatImage}
                        style={{ objectFit: "contain" }}
                    />
                )}
                {message.multipleImages &&
                    message.imageCount &&
                    message.imageCount > 1 && (
                        <div className={styles.multipleImageBadge}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                <rect x="5" y="5" width="14" height="14" rx="2" stroke="white" strokeWidth="2" />
                                <rect x="9" y="9" width="14" height="14" rx="2" fill="white" stroke="white" strokeWidth="2" />
                            </svg>
                            <span>{message.imageCount}</span>
                        </div>
                    )}
            </div>
            {message.caption && (
                <p className={styles.captionText}>
                    <DecryptedContent content={message.caption} />
                </p>
            )}
            <span className={styles.messageTime}>
                {message.isPending ? (
                    <div className={styles.pendingWrapper}>
                        <div className={styles.pendingSpinner}></div>
                        <span>{formattedTime}</span>
                    </div>
                ) : (
                    formattedTime
                )}
            </span>
        </div>
    );
});
RenderLegacyImageMessage.displayName = "RenderLegacyImageMessage";

export const RenderVideoMessage = React.memo(({ message, styles, videoUrl }: MessageProps & { videoUrl?: string }) => {
    const urlToUse = videoUrl || message.videoUrl;
    const decryptedUrl = useDecrypted(urlToUse);
    const formattedTime = message.time || (message.sentAt ? (typeof message.sentAt === "number" ? moment(message.sentAt).format("hh:mm A") : moment(message.sentAt.seconds * 1000).format("hh:mm A")) : "");

    return (
        <div className={styles.imageMessageWrapper}>
            <div className={styles.imageMessage}>
                {decryptedUrl && decryptedUrl !== "..." && (
                    <video
                        className={styles.chatVideo}
                        controls
                        preload="metadata"
                        playsInline
                        style={{
                            width: "100%",
                            maxHeight: "400px",
                            objectFit: "contain",
                        }}
                    >
                        <source src={decryptedUrl} type={message.videoType || "video/mp4"} />
                        Your browser does not support the video tag.
                    </video>
                )}
            </div>
            <span className={styles.messageTime}>
                {message.isPending ? (
                    <div className={styles.pendingWrapper}>
                        <div className={styles.pendingSpinner}></div>
                        <span>{formattedTime}</span>
                    </div>
                ) : (
                    formattedTime
                )}
            </span>
        </div>
    );
});
RenderVideoMessage.displayName = "RenderVideoMessage";

export const RenderAudioMessage = React.memo(({ message, styles, audioUrl, userId }: MessageProps & { audioUrl?: string, userId?: string | number }) => {
    const urlToUse = audioUrl || message.audioUrl;
    const decryptedUrl = useDecrypted(urlToUse);
    const formattedTime = message.time || (message.sentAt ? (typeof message.sentAt === "number" ? moment(message.sentAt).format("hh:mm A") : moment(message.sentAt.seconds * 1000).format("hh:mm A")) : "");

    return (
        <>
            {decryptedUrl && decryptedUrl !== "..." && (
                <AudioMessagePlayer
                    audioUrl={decryptedUrl}
                    duration={message.audioDuration}
                    sender={message.senderId === String(userId) ? "user" : "bot"}
                />
            )}
            <span className={styles.messageTime}>
                {message.isPending ? (
                    <div className={styles.pendingWrapper}>
                        <div className={styles.pendingSpinner}></div>
                        <span>{formattedTime}</span>
                    </div>
                ) : (
                    formattedTime
                )}
            </span>
        </>
    );
});
RenderAudioMessage.displayName = "RenderAudioMessage";

export const RenderNewMediaMessage = React.memo(({ message, styles, onOpenMedia }: MessageProps & { onOpenMedia: (urls: string[], types: string[], caption?: string, mimes?: string[]) => void }) => {
    const firstMediaType = message.mediaTypes[0];
    const firstMediaUrl = message.mediaUrls[0];
    const decryptedUrl = useDecrypted(firstMediaUrl);
    const formattedTime = message.time || (message.sentAt ? (typeof message.sentAt === "number" ? moment(message.sentAt).format("hh:mm A") : moment(message.sentAt.seconds * 1000).format("hh:mm A")) : "");

    return (
        <div className={styles.imageMessageWrapper}>
            <button
                className={`${styles.imageMessage} ${styles.clickableImage}`}
                onClick={() => {
                    onOpenMedia(
                        message.mediaUrls,
                        message.mediaTypes,
                        message.caption,
                        message.mediaMimeTypes
                    );
                }}
                style={{ cursor: "pointer" }}
            >
                {decryptedUrl && decryptedUrl !== "..." && (
                    firstMediaType === "video" ? (
                        <video
                            src={decryptedUrl}
                            className={styles.chatVideo}
                            preload="metadata"
                            style={{
                                width: "100%",
                                maxHeight: "400px",
                                objectFit: "contain",
                            }}
                        />
                    ) : (
                        <Image
                            src={decryptedUrl}
                            alt="Shared media"
                            fill
                            className={styles.chatImage}
                            style={{ objectFit: "contain" }}
                        />
                    )
                )}
                {message.mediaCount > 1 && (
                    <div className={styles.multipleImageBadge}>
                        {message.hasMixedMedia ? (
                            <>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                    <rect x="3" y="3" width="10" height="10" rx="1" stroke="white" strokeWidth="2" />
                                    <path d="M14 10l6-3v10l-6-3z" fill="white" stroke="white" strokeWidth="1" />
                                </svg>
                                <span>{message.mediaCount}</span>
                            </>
                        ) : (
                            <>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                    <rect x="5" y="5" width="14" height="14" rx="2" stroke="white" strokeWidth="2" />
                                    <rect x="9" y="9" width="14" height="14" rx="2" fill="white" stroke="white" strokeWidth="2" />
                                </svg>
                                <span>{message.mediaCount}</span>
                            </>
                        )}
                    </div>
                )}
            </button>
            {message.caption && (
                <p className={styles.captionText}>
                    <DecryptedContent content={message.caption} />
                </p>
            )}
            <span className={styles.messageTime}>
                {message.isPending ? (
                    <div className={styles.pendingWrapper}>
                        <div className={styles.pendingSpinner}></div>
                        <span>{formattedTime}</span>
                    </div>
                ) : (
                    formattedTime
                )}
            </span>
        </div>
    );
});
RenderNewMediaMessage.displayName = "RenderNewMediaMessage";

export const getMessagePreview = (message: any) => {
    if (!message) return "New message";
    if (typeof message.text === "string" && message.text.trim().length > 0) {
        return message.text;
    }
    if (message.caption) return message.caption;
    if (message.media?.fileType === "audio" || message.audioUrl) {
        return "Sent a voice message";
    }
    if (message.media?.fileType === "video" || message.videoUrl) {
        return "Sent a video";
    }
    if (
        message.media?.fileType === "image" ||
        message.imageUrl ||
        message.media?.filesUrl
    ) {
        return "Sent an attachment";
    }
    return "Sent a message";
}

export const processAndUploadFile = async (
    item: { fileName: string; fileType: string; blob: Blob }[]
): Promise<string[]> => {
    try {
        const convertedPayload = await Promise.all(
            item.map(async (item) => ({
                fileName: item.fileName,
                fileType: item.fileType,
                file: await convertFileToBase64(item.blob),
            }))
        );

        const payload = {
            files: convertedPayload,
        };
        const res = await uploadFileApi(payload);
        if (res.status === 200) {
            const uploadedUrls = res?.data?.fileUrls;
            return Array.isArray(uploadedUrls) ? uploadedUrls : [uploadedUrls];
        }
        return [];
    } catch (error) {
        console.log("Error uploading files:", error);
        return [];
    }
};

export const handleCapturePhoto = async (dispatch: Dispatch, cameraReducer: any) => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
        });
        stream.getTracks().forEach((track) => track.stop());
        dispatch(cameraReducer.setPermission(true));
        dispatch(cameraReducer.setCameraOpen(true));
    } catch (error) {
        dispatch(cameraReducer.setPermission(false));
        console.log("Camera permission denied:", error);
    }
};

export const handleFilesSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
    setMediaItems: React.Dispatch<React.SetStateAction<MediaFile[]>>,
    setPreviewMode: React.Dispatch<React.SetStateAction<"upload" | "view">>,
    setIsMediaPreviewOpen: React.Dispatch<React.SetStateAction<boolean>>
) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const mediaFiles: MediaFile[] = [];

    for (const file of fileArray) {
        if (file.type.startsWith("image/")) {
            const reader = new FileReader();
            const url = await new Promise<string>((resolve) => {
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(file);
            });
            mediaFiles.push({
                id: `${Date.now()}_${Math.random()}`,
                url,
                file,
                type: "image",
                mimeType: file.type,
            });
        } else if (file.type.startsWith("video/")) {
            const reader = new FileReader();
            const url = await new Promise<string>((resolve) => {
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(file);
            });
            mediaFiles.push({
                id: `${Date.now()}_${Math.random()}`,
                url,
                file,
                type: "video",
                mimeType: file.type,
            });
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

    event.target.value = "";
};


export const handleMicrophoneData = async (dispatch: Dispatch, audioReducer: any) => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
        });
        stream.getTracks().forEach((track) => track.stop());
        dispatch(audioReducer.setAudioPermission(true));
        dispatch(audioReducer.setRecording(true));
    } catch (error) {
        dispatch(audioReducer.setAudioPermission(false));
        console.log("Microphone permission denied:", error);
    }
};
