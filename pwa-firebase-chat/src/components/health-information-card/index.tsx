"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import styles from "./health-information.module.scss";
import { useHealthSync } from "@/hooks/health-sync-adapter";
import CommonDialogModal from "@/utils/common-dialog";
import { ROUTES_PATH } from "@/utils/constant";

interface SyncEvent {
  type: "SYNC_SUCCESS" | "CONTENT_UPDATED" | string;
  data?: any;
}

const HealthInformationCard: React.FC = () => {
  const router = useRouter();
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [showOfflineModal, setShowOfflineModal] = useState<boolean>(false);

  const {
    submitHealthConditions,
    syncNow,
    forceBackgroundSync,
    getPendingCount,
    listenForSyncEvents,
  } = useHealthSync();

  const conditions: string[] = [
    "Diabetes / High Blood Sugar",
    "Heart-related Conditions",
    "High Blood Pressure (Hypertension)",
    "Asthma / Respiratory Conditions",
    "Cancer (Past Diagnosis)",
    "Autoimmune Disorders",
    "None of the above",
  ];

  useEffect(() => {
    const completed = localStorage.getItem("healthInfoCompleted");
    if (completed === "true") {
      router.push(ROUTES_PATH.CHAT_BOT);
    }
  }, [router]);

  const handleConditionClick = (condition: string): void => {
    if (condition === "None of the above") {
      setSelectedConditions(
        selectedConditions.includes(condition) ? [] : [condition]
      );
    } else {
      setSelectedConditions((prev: string[]) => {
        const filtered = prev.filter((c: string) => c !== "None of the above");
        if (filtered.includes(condition)) {
          return filtered.filter((c: string) => c !== condition);
        } else {
          return [...filtered, condition];
        }
      });
    }
  };

  const handlePrevious = (): void => {
    router.back();
  };

  const saveDataAndNavigate = async (): Promise<void> => {
    try {
      setLoading(true);
      await submitHealthConditions(selectedConditions);
      router.push(ROUTES_PATH.CHAT_BOT);
    } catch (error) {
      console.log("Save error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async (): Promise<void> => {
    if (selectedConditions.length === 0) {
      return;
    }

    if (!navigator.onLine) {
      setShowOfflineModal(true);
      return;
    }

    await saveDataAndNavigate();
    localStorage.setItem("healthInfoCompleted", "true");
  };

  const handleSyncNow = async (): Promise<void> => {
    try {
      setShowOfflineModal(false);
      setLoading(true);

      await submitHealthConditions(selectedConditions);

      if (navigator.onLine) {
        await syncNow();
      }
      router.push(ROUTES_PATH.CHAT_BOT);
    } catch (error) {
      console.log("Sync Now error:", error);
      router.push(ROUTES_PATH.CHAT_BOT);
    } finally {
      setLoading(false);
    }
  };

  const handleDontAllow = (): void => {
    setShowOfflineModal(false);
    router.push(ROUTES_PATH.CHAT_BOT);
  };

  useEffect(() => {
    const onlineHandler = async () => {
      try {
        await forceBackgroundSync();
        await syncNow();
        await getPendingCount();
      } catch (error) {
        console.log("Sync error:", error);
      }
    };

    const offlineHandler = () => {
      console.log("Device is offline");
    };

    window.addEventListener("online", onlineHandler);
    window.addEventListener("offline", offlineHandler);

    getPendingCount();

    const cleanup = listenForSyncEvents((event: SyncEvent) => {
      if (event.type === "SYNC_SUCCESS") {
        getPendingCount();
      }
    });

    return () => {
      window.removeEventListener("online", onlineHandler);
      window.removeEventListener("offline", offlineHandler);
      cleanup();
    };
  }, [forceBackgroundSync, syncNow, getPendingCount, listenForSyncEvents]);

  return (
    <>
      <div className={styles.content}>
        <h1 className={styles.title}>
          Which of the following conditions apply to you?
        </h1>
        <p className={styles.subtitle}>Select all that apply</p>

        <div className={styles.conditionsList}>
          {conditions?.map((condition: string) => (
            <button
              key={condition}
              className={`${styles.conditionItem} ${selectedConditions.includes(condition) ? styles.selected : ""
                }`}
              onClick={() => handleConditionClick(condition)}
              disabled={loading}
            >
              {condition}
            </button>
          ))}
        </div>

        <div className={styles.buttonGroup}>
          <button
            className={styles.previousButton}
            onClick={handlePrevious}
            disabled={loading}
          >
            Previous
          </button>
          <button
            className={styles.nextButton}
            onClick={handleNext}
            disabled={loading || selectedConditions.length === 0}
          >
            {loading ? "Saving..." : "Proceed to Chat"}
          </button>
        </div>
      </div>
      <CommonDialogModal
        isOpen={showOfflineModal}
        onConfirm={handleSyncNow}
        onCancel={handleDontAllow}
        title="You're offline, Would you like to save your data."
        cancelText="Don't Allow"
        confirmText="Sync Now"
      />
    </>
  );
};

export default HealthInformationCard;
