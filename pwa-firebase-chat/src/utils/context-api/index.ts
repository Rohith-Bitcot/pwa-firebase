"use client"
import React from 'react'
import { EncryptedSession } from '../crypto-helper';
import { Conversation } from '@/types/chatType';

export const ChatContext = React.createContext<{sessionRef: EncryptedSession | null, createSession: (active_chat: Conversation) => Promise<void> } | null>(null);

// export const ContextProvider = Context.Provider
// export const ContextConsumer = Context.Consumer