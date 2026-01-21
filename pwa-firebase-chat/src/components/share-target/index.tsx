"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TailSpin } from "react-loader-spinner";
import { getSharedContent } from "@/utils/shared-content-db";
import { ROUTES_PATH } from "@/utils/constant";

const ShareTarget = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    try {
      sessionStorage.setItem("app-from-share-target", "true");
    } catch (e) {
      console.error("Failed to set share target flag:", e);
    }

    const processShare = async () => {
      try {
        const shareId = searchParams.get("shareId");
        if (!shareId) {
          setTimeout(() => {
            router.replace(`${ROUTES_PATH.CHAT_BOT}`);
          }, 1500);
          return;
        }

        await new Promise((resolve) => setTimeout(resolve, 300));
        let sharedData = null;
        const maxRetries = 3;
        const retryDelay = 200;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          console.log(
            `Attempting to read from IndexedDB (attempt ${attempt}/${maxRetries}) for shareId:`,
            shareId
          );
          sharedData = await getSharedContent(shareId);

          if (sharedData) {
            console.log(
              " Successfully retrieved sharedData from IndexedDB:",
              sharedData
            );
            break;
          }

          if (attempt < maxRetries) {
            console.log(
              ` Not found in IndexedDB, waiting ${retryDelay}ms before retry...`
            );
            await new Promise((resolve) => setTimeout(resolve, retryDelay));
          } else {
            console.log(" Not found in IndexedDB after all retries");
          }
        }

        if (!sharedData) {
          console.log("Not found in IndexedDB, trying API as fallback...");
          try {
            const response = await fetch(
              `/api/share-target?shareId=${shareId}`
            );
            console.log(
              "API response status:",
              response.status,
              response.statusText
            );
            console.log("API response ok:", response.ok);
            console.log(
              "API response headers:",
              Object.fromEntries(response.headers.entries())
            );

            if (!response.ok) {
              if (response.status === 404) {
                console.warn(
                  "API returned 404 - data likely only in IndexedDB. Retrying IndexedDB read..."
                );
                await new Promise((resolve) => setTimeout(resolve, 500));
                sharedData = await getSharedContent(shareId);

                if (!sharedData) {
                  throw new Error(
                    "Shared content not found in IndexedDB or API. The share may have expired or failed to save."
                  );
                }
              } else {
                throw new Error(
                  `Failed to fetch shared content: ${response.status} ${response.statusText}`
                );
              }
            } else {
              const contentType = response.headers.get("content-type");
              if (contentType?.includes("application/json")) {
                sharedData = await response.json();
                console.log(" sharedData from API", sharedData);
              } else {
                throw new Error(
                  "Shared content not available - API returned non-JSON response"
                );
              }
            }
          } catch (fetchError: any) {
            console.error("Error fetching from API:", fetchError);
            if (
              fetchError.message.includes("404") ||
              fetchError.message.includes("Failed to fetch")
            ) {
              console.log("Final attempt: checking IndexedDB again...");
              await new Promise((resolve) => setTimeout(resolve, 300));
              sharedData = await getSharedContent(shareId);

              if (!sharedData) {
                throw new Error(
                  "Shared content not found. Please try sharing again."
                );
              }
            } else {
              throw fetchError;
            }
          }
        }

        if (!sharedData) {
          throw new Error("No shared content found after all attempts");
        }
        await new Promise((resolve) => setTimeout(resolve, 300));
        sessionStorage.setItem("pendingShareId", shareId);
        setTimeout(() => {
          router.replace("/chats");
        }, 800);
        console.log("redirecting to chat");
      } catch (error) {
        console.error("Error processing shared content:", error);
      }
    };

    processShare();
  }, [searchParams, router]);

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        width: "100%",
      }}
    >
      <TailSpin
        visible={true}
        height="80"
        width="80"
        color="#3b82f6"
        ariaLabel="tail-spin-loading"
        radius="1"
        wrapperStyle={{}}
        wrapperClass=""
      />
    </div>
  );
};

export default ShareTarget;
