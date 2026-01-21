"use client";
import React, { useState, useEffect } from "react";

interface AuthGuardProps {
  children: React.ReactNode;
}

const STORAGE_KEY = "app-biometric-setup";
const CRED_ID_KEY = "app-biometric-credential-id";
const SESSION_KEY = "app-biometric-authenticated";
const SHARE_TARGET_FLAG = "app-from-share-target";

const isInStandaloneMode = (): boolean => {
  if (typeof window === "undefined") return false;
  const isStandaloneDisplay = window.matchMedia(
    "(display-mode: standalone)"
  ).matches;
  const isIOSStandalone = (window.navigator as any)?.standalone === true;
  return isStandaloneDisplay || isIOSStandalone;
};

const AuthGuard: React.FC<AuthGuardProps> = ({ children }) => {
  const checkSessionAuth = (): boolean => {
    if (typeof window === "undefined") return false;
    try {
      const sessionAuth = sessionStorage.getItem(SESSION_KEY);
      return sessionAuth === "true";
    } catch (e) {
      console.log("Error", e);
      return false;
    }
  };

  const [isReady, setIsReady] = useState(false);

  const base64UrlToBuffer = (base64UrlString: string): ArrayBuffer => {
    const padding = "=".repeat((4 - (base64UrlString.length % 4)) % 4);
    const base64 = (base64UrlString + padding)
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const rawData = atob(base64);
    const buffer = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      buffer[i] = rawData.charCodeAt(i);
    }
    return buffer.buffer;
  };

  const bufferToBase64Url = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  };

  const closeApp = () => {
    if (typeof window !== "undefined") {
      try {
        window.close();
      } catch (e) {
        console.log("Unable to close app", e);
      }
      setTimeout(() => {
        try {
          window.location.replace("about:blank");
        } catch (e) {
          console.log("Unable to close app", e);
          try {
            window.location.href = "about:blank";
          } catch (err) {
            console.log("Unable to close app", err);
          }
        }
      }, 100);
    }
  };

  const setupBiometric = async () => {
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "Bitcot PWA" },
          user: {
            id: new Uint8Array(16),
            name: "pwa-user",
            displayName: "PWA User",
          },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }],
          timeout: 60000,
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
          },
        },
      })) as PublicKeyCredential;

      if (!credential || !(credential instanceof PublicKeyCredential)) {
        throw new Error("Setup failed - invalid credential");
      }

      if (!credential.id || !credential.rawId) {
        throw new Error("Setup failed - incomplete credential");
      }

      localStorage.setItem(STORAGE_KEY, "true");
      localStorage.setItem(CRED_ID_KEY, bufferToBase64Url(credential.rawId));
      sessionStorage.setItem(SESSION_KEY, "true");
      setIsReady(true);
    } catch (err: any) {
      console.log("Biometric setup failed:", err);

      setIsReady(false);

      if (err?.name === "NotAllowedError" || err?.name === "AbortError") {
        closeApp();
      }
    }
  };

  const authenticateBiometric = async (credIdBase64: string) => {
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      const credId = base64UrlToBuffer(credIdBase64);

      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [
            {
              id: credId,
              type: "public-key",
              transports: ["internal"],
            },
          ],
          userVerification: "required",
          timeout: 60000,
        },
      });

      if (!assertion || !(assertion instanceof PublicKeyCredential)) {
        throw new Error("Authentication failed - invalid assertion");
      }

      if (!assertion.response || !assertion.id) {
        throw new Error("Authentication failed - incomplete assertion");
      }

      sessionStorage.setItem(SESSION_KEY, "true");
      setIsReady(true);
    } catch (err: any) {
      console.log("Biometric auth failed:", err);
      setIsReady(false);
      if (err?.name === "NotAllowedError" || err?.name === "AbortError") {
        closeApp();
      }
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      if (!isInStandaloneMode()) {
        setIsReady(true);
        return;
      }

      try {
        const fromShareTarget = sessionStorage.getItem(SHARE_TARGET_FLAG);
        if (fromShareTarget === "true") {
          sessionStorage.removeItem(SHARE_TARGET_FLAG);
          sessionStorage.setItem(SESSION_KEY, "true");
          setIsReady(true);
          return;
        }
      } catch (e) {
        console.log("Error checking share target flag:", e);
      }

      if (checkSessionAuth()) {
        setIsReady(true);
        return;
      }

      if (!window.PublicKeyCredential) {
        setIsReady(true);
        return;
      }

      const isSetup = localStorage.getItem(STORAGE_KEY) === "true";
      const savedCredIdBase64 = localStorage.getItem(CRED_ID_KEY);

      if (!isSetup || !savedCredIdBase64) {
        await setupBiometric();
      } else {
        await authenticateBiometric(savedCredIdBase64);
      }
    };

    initializeAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isReady) {
    return (
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
        }}
      ></div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
