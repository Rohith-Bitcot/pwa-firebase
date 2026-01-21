"use client";
import React, { useState, useEffect, useContext } from "react";
import { ChatContext } from "@/utils/context-api";
import createEncryptedSession from "@/utils/crypto-helper";
import { useAppSelector } from "@/store/hooks";

interface DecryptedContentProps {
    content: string;
    fallback?: string;
    className?: string;
    seed?: string;
}

export const useDecrypted = (content: string, seed?: string) => {
    const [decryptedText, setDecryptedText] = useState<string>("...");
    const context = useContext(ChatContext);
    const { user } = useAppSelector((state) => state.user);
    const cryptoSession = context?.sessionRef;

    useEffect(() => {
        async function decrypt() {
            if (!content) {
                setDecryptedText("");
                return;
            }

            if (typeof content === "string" && content.trim().startsWith("{")) {
                try {
                    const parsed = JSON.parse(content);
                    if (parsed.data && parsed.sessionId) {
                        let session = cryptoSession;

                        if (!session && seed) {
                            try {
                                // For sidebar/list, use the provided seed
                                session = await createEncryptedSession({ userID: user?.id || "", roomID: seed });
                            } catch (e) { }
                        }

                        if (session) {
                            const decrypted = await session.decrypt(content);
                            setDecryptedText(decrypted);
                            return;
                        }
                    }
                } catch (e) {
                    console.debug("Failed to decrypt content:", e);
                }
            }
            setDecryptedText(content);
        }

        decrypt();
    }, [content, cryptoSession, seed]);

    return decryptedText;
};

const DecryptedContent: React.FC<DecryptedContentProps> = ({ content, fallback, className, seed }) => {
    const decryptedText = useDecrypted(content, seed);
    return <span className={className}>{decryptedText === "..." ? (fallback || "...") : decryptedText}</span>;
};

export default DecryptedContent;
