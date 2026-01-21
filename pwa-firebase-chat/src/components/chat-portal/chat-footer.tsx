import React, { RefObject } from "react";
import Image, { StaticImageData } from "next/image";
import styles from "./chat-portal.module.scss";// Adjust the import based on your file structure
import { Button } from "../ui/Button";

// Define types for the props
interface FooterProps {
    isOffline: boolean;
    inputValue: string;
    setInputValue: React.Dispatch<React.SetStateAction<string>>;
    handleKeyPress: (e: React.KeyboardEvent<HTMLInputElement>) => void;
    handleSendMessage: () => void;
    setIsMediaActionOpen: React.Dispatch<React.SetStateAction<boolean>>;
    handleMicrophoneClick: () => void;
    cameraIcon: StaticImageData;
    micIcon: StaticImageData;
    endOfMessagesRef: RefObject<HTMLDivElement | null>;
}

const Footer: React.FC<FooterProps> = ({
    isOffline,
    inputValue,
    setInputValue,
    handleKeyPress,
    handleSendMessage,
    setIsMediaActionOpen,
    handleMicrophoneClick,
    cameraIcon,
    micIcon,
    endOfMessagesRef,
}) => {
    return (
        <div className={styles.footerContainer}>
            <div className={styles.inputWrapper}>
                <input
                    type="text"
                    className={styles.inputField}
                    placeholder={isOffline ? "You are offline..." : "Choose from below or type..."}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyPress}
                />
                {inputValue.trim() ? (
                    <Button
                        className={styles.iconButton}
                        aria-label="Send message"
                        onClick={handleSendMessage}
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className={styles.icon}
                        >
                            <path
                                d="M22 2L11 13M22 2L15 22L11 13M22 2L2 8L11 13"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </Button>
                ) : (
                    <>
                        <button
                            className={styles.iconButton}
                            aria-label="Camera"
                            onClick={() => setIsMediaActionOpen(true)}
                        >
                            <Image
                                src={cameraIcon}
                                alt="Camera"
                                width={20}
                                height={20}
                                className={styles.icon}
                            />
                        </button>
                        <button
                            className={styles.iconButton}
                            aria-label="Microphone"
                            onClick={handleMicrophoneClick}
                        >
                            <Image
                                src={micIcon}
                                alt="Microphone"
                                width={20}
                                height={20}
                                className={styles.icon}
                            />
                        </button>
                        <div ref={endOfMessagesRef} />
                    </>
                )}
            </div>
        </div>
    );
};

export default Footer;
