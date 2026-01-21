import React, { useEffect, useState, useContext } from "react";
import styles from "./chat-portal.module.scss";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import moment from "moment";
import { FaTrash } from 'react-icons/fa';
import { deleteDocumentById, deleteFileApi } from "@/store/actions/chat-action";
import CommonDialogModal from "@/utils/common-dialog";
import { ChatContext } from "@/utils/context-api";

// Define types for the props
interface Message {
    id: string;
    sender: "user" | "bot";
    content: string;
}

interface ChatContainerProps {
    isOffline: boolean;
    isMediaActionOpen: boolean;
    messages: any;
    isTyping: boolean;
    isUploading?: boolean;
    renderMessageContent: (message: Message) => React.ReactNode;
    messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

const ChatContainer: React.FC<ChatContainerProps> = ({
    isOffline,
    isMediaActionOpen,
    messages,
    isTyping,
    isUploading,
    renderMessageContent,
    messagesEndRef,
}) => {
    const { user } = useAppSelector(state => state.user);
    const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
    const dispatch = useAppDispatch();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [messagePendingDelete, setMessagePendingDelete] = useState<any>(null);

    const context = useContext(ChatContext);
    const cryptoSession = context?.sessionRef;

    const getFileNameFromUrl = (url: string) => {
        if (!url || typeof url !== 'string') return null;
        const parts = url.split('/uploads/');
        if (parts.length > 1) {
            return parts[1].split('?')[0]; // Handle query params if any
        }
        return null;
    };

    const requestDeleteMessage = (message: any) => {
        setMessagePendingDelete(message);
        setDeleteDialogOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (messagePendingDelete) {
            const filesToDelete: string[] = [];

            const extractFiles = async (data: any) => {
                const urls: string[] = [];

                if (data.media?.filesUrl) {
                    if (Array.isArray(data.media.filesUrl)) {
                        urls.push(...data.media.filesUrl);
                    } else {
                        urls.push(data.media.filesUrl);
                    }
                }
                if (data.imageUrl) urls.push(data.imageUrl);
                if (data.videoUrl) urls.push(data.videoUrl);
                if (data.audioUrl) urls.push(data.audioUrl);
                if (data.mediaUrls && Array.isArray(data.mediaUrls)) {
                    urls.push(...data.mediaUrls);
                }

                for (const url of urls) {
                    let decryptedUrl = url;
                    if (cryptoSession && typeof url === 'string' && url.trim().startsWith('{')) {
                        try {
                            decryptedUrl = await cryptoSession.decrypt(url);
                        } catch (e) {
                            console.error("Failed to decrypt URL for deletion:", e);
                        }
                    }

                    const fileName = getFileNameFromUrl(decryptedUrl);
                    if (fileName) {
                        filesToDelete.push(fileName);
                    }
                }
            };

            await extractFiles(messagePendingDelete);

            if (filesToDelete.length > 0) {
                try {
                    await deleteFileApi(filesToDelete);
                    console.log("Deleted files from storage:", filesToDelete);
                } catch (error) {
                    console.error("Error deleting files from storage:", error);
                }
            }

            await dispatch(
                deleteDocumentById(
                    messagePendingDelete?.chatId,
                    messagePendingDelete?.messageId || messagePendingDelete?.id
                )
            );
        }
        setDeleteDialogOpen(false);
        setMessagePendingDelete(null);
    };

    const handleCancelDelete = () => {
        setDeleteDialogOpen(false);
        setMessagePendingDelete(null);
    };


    return (
        <div
            className={`${styles.chatContainer} ${isMediaActionOpen ? styles.blurred : ""}`}
        >
            <div className={styles.messagesContainer}>
                <div className={styles.todayLabel}>Today</div>

                <div
                    className={`${styles.messageBlurWrapper} ${isOffline ? styles.offline : ""}`}
                >
                    {messages?.length > 0 && messages?.map((message: any, index: number) => {
                        const isMe = message.senderId === String(user?.id);

                        return (
                            <div
                                key={`${index}-${message?.id}`}
                                className={`${styles.messageWrapper} ${isMe
                                    ? styles.userMessageWrapper
                                    : styles.botMessageWrapper
                                    } ${isOffline ? styles.offline : ""}`}
                            >
                                <div
                                    className={`${styles.message} ${isMe
                                        ? styles.userMessage
                                        : styles.botMessage
                                        }`}
                                    onMouseEnter={() => setHoveredMessageId(message?.messageId || message?.id || `message-${index}`)}
                                    onMouseLeave={() => setHoveredMessageId(null)}
                                >
                                    {renderMessageContent(message)}
                                    {isMe && hoveredMessageId === (message?.messageId || message?.id || `message-${index}`) && (
                                        <button
                                            className={styles.messageDeleteButton}
                                            onClick={() => requestDeleteMessage(message)}
                                            title="Delete message"
                                        >
                                            <FaTrash color="red" size={12} />
                                        </button>
                                    )}

                                </div>
                            </div>
                        )
                    })}
                </div>

                {isTyping && (
                    <div
                        className={`${styles.messageWrapper} ${styles.botMessageWrapper}`}
                    >
                        <div className={`${styles.message} ${styles.botMessage}`}>
                            <p className={styles.messageText}>Typing...</p>
                        </div>
                    </div>
                )}

                {isUploading && (
                    <div className={styles.uploadingWrapper}>
                        <div className={styles.uploadingPlaceholder}>
                            <div className={styles.uploadingSpinner} aria-label="Uploading" />
                        </div>
                        {/* <span className={styles.uploadingLabel}>Uploading...</span> */}
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>
            <CommonDialogModal
                isOpen={deleteDialogOpen}
                title="Delete message?"
                onConfirm={handleConfirmDelete}
                onCancel={handleCancelDelete}
                cancelText="Cancel"
                confirmText="Delete"
            />
        </div>
    );
};

export default ChatContainer;
