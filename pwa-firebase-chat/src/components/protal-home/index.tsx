"use client";

import React, { useEffect, useMemo } from "react";
import HealthTipCard from "./health-tip-card";
import PractitionerCard from "./practitioner-card";
import styles from "./portal-home.module.scss";
import { useRouter } from "next/navigation";
import { ROLES_MAP, ROUTES_PATH, SEARCH_TYPES } from "@/utils/constant";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { RootState } from "@/store/store";
import { MessageSquarePlus, PlusIcon } from "lucide-react";
import * as userReducer from "@/store/reducers/userReducer";
import { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { getAllUsers, getUserChatList } from "@/firebase-service/action";
import { Modal } from "@/components/ui/Modal";
import { UserInfo } from "@/types/chatType";
import {
  createNewChat,
  getUserMessages,
  resetUnreadCount,
  subscribeToUserChatList,
  unsubscribeFromUserChatList,
} from "@/store/actions/chat-action";
import { setActiveChat, setConversations } from "@/store/reducers/chatReducer";
// import { ChatContext } from "@/utils/context-api";
import { RenderSkeleton } from "@/utils/skeleton";
import { getOfflineMessages } from "@/utils/offline-chat-message";
import { getConversationsFromCache, getUsersFromCache, saveUsersToCache } from "@/utils/conversation-cache-db";

const PortalHome = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  // const context = useContext(ChatContext);

  const { user, isLoading } = useAppSelector((state: RootState) => state.user);
  const [loading, setLoading] = React.useState(false);
  const { conversation_list, active_chat } = useAppSelector(
    (state: RootState) => state.chat
  );
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [allPractitioners, setAllPractitioners] = React.useState<UserInfo[]>([]);
  const [isModalLoading, setIsModalLoading] = React.useState(false);
  const [visibleCount, setVisibleCount] = React.useState(10);
  const [offlineMessages, setOfflineMessages] = React.useState<any[]>([]);
  const [isOffline, setIsOffline] = React.useState(false);
  const ITEMS_PER_PAGE = 10;


  const handleRedirect = (data: any, user: any) => {
    const isHealthInfoCompleted = localStorage.getItem("healthInfoCompleted");
    if (user?.role === ROLES_MAP.CLIENT && isHealthInfoCompleted !== "true") {
      router.push(ROUTES_PATH.HEALTH_INFORMATION);
      return;
    }

    const chatPath = data?.chat_id
      ? `${ROUTES_PATH.CHAT_BOT}?chatId=${data.chat_id}`
      : ROUTES_PATH.CHAT_BOT;
    router.push(chatPath);
  };

  const handleMessage = async (e: React.MouseEvent, data: any) => {
    setLoading(true);
    e.preventDefault();
    e.stopPropagation();
    const currentUserId = String(user?.id);
    if (!currentUserId) {
      console.error("User IDs missing");
      return;
    }
    try {
      const existingChat = conversation_list.find(
        (conv) =>
          conv.members_ids?.includes(currentUserId) &&
          conv.members_ids?.includes(data?.partnerInfo?.uid || data?.uid || data?.id)
      );

      if (existingChat) {
        // Use existing chat
        dispatch(setActiveChat(existingChat));
        if (existingChat?.chat_id) {
          dispatch(getUserMessages(existingChat.chat_id));
          // Reset unread count to 0 when chat is clicked
          if (existingChat?.myInfo?.badgeCount > 0) {
            dispatch(resetUnreadCount(existingChat.chat_id));
          }
        }
        handleRedirect(existingChat, user);
        setLoading(false);
        return;
      }

      // Create new chat
      const newConversation = await dispatch(createNewChat(data?.uid)) as any;

      if (newConversation) {
        // Set as active chat and load messages
        dispatch(setActiveChat(newConversation));
        if (newConversation?.chat_id) {
          dispatch(getUserMessages(newConversation.chat_id));
        }
        handleRedirect(newConversation, user);
        setLoading(false);
        return
      }

    } catch (error) {
      console.error("Error creating/selecting chat: ", error);
      // Still close the modal on error
    }

    // context?.createSession(data);
    // dispatch(setActiveChat(data));
    // if (data?.chat_id) {
    //   dispatch(getUserMessages(data.chat_id));
    //   if (data?.myInfo?.badgeCount > 0) {
    //     dispatch(resetUnreadCount(data.chat_id));
    //   }
    // }
    // localStorage.setItem("practitionerId", data?.chat_id?.toString());
    // if (user?.role === ROLES_MAP.CLIENT) {
    //   router.push(ROUTES_PATH.HEALTH_INFORMATION);
    // } else {
    //   router.push(ROUTES_PATH.CHAT_BOT);
    // }
  };

  const fetchAllPractitioners = async () => {
    setIsModalLoading(true);
    try {
      const users = await getAllUsers(user?.id);
      setAllPractitioners(users);
      saveUsersToCache(users); // Save to cache
    } catch (error) {
      console.error("Error fetching all practitioners:", error);
    } finally {
      setIsModalLoading(false);
    }
  };

  const handlePlusClick = async () => {
    setIsModalOpen(true);
    if (allPractitioners.length === 0) {
      // Load from cache first
      const cachedUsers = await getUsersFromCache();
      if (cachedUsers && cachedUsers.length > 0) {
        setAllPractitioners(cachedUsers);
      }
      fetchAllPractitioners();
    }
  };

  const filteredPractitioners = useMemo(() => {
    return allPractitioners?.filter(
      (p) =>
        p.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.role?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [allPractitioners, searchTerm]);

  useEffect(() => {
    if (isModalOpen) {
      setVisibleCount(ITEMS_PER_PAGE);
    }
  }, [isModalOpen, searchTerm, filteredPractitioners.length]);

  const paginatedPractitioners = useMemo(
    () => filteredPractitioners.slice(0, visibleCount),
    [filteredPractitioners, visibleCount]
  );

  const handlePractitionerScroll = React.useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      if (isModalLoading) return;
      const target = event.currentTarget;
      const threshold = 24; // px from bottom
      if (
        target.scrollTop + target.clientHeight >=
        target.scrollHeight - threshold &&
        visibleCount < filteredPractitioners.length
      ) {
        setVisibleCount((prev) =>
          Math.min(prev + ITEMS_PER_PAGE, filteredPractitioners.length)
        );
      }
    },
    [filteredPractitioners.length, visibleCount, isModalLoading]
  );

  const formatUserForCard = (listUser: any, myRole: string) => {
    const formattedData: any = {
      active_status: listUser.partnerInfo?.active_status || false,
      avatar: listUser.partnerInfo?.avatar || "",
      created_at: listUser.partnerInfo?.created_at || "",
      email: listUser.partnerInfo?.email || "",
      name: listUser.partnerInfo?.name,
      phone: listUser.partnerInfo?.phone || "",
      role: listUser.partnerInfo?.role || "",
      id: listUser.chat_id,
      uid: listUser.partnerInfo?.uid,
      updated_at: listUser.partnerInfo?.updated_at || "",
    };
    if (myRole === ROLES_MAP.CLIENT) {
      formattedData.specialization =
        listUser.partnerInfo?.specialization || "General Practitioner";
    } else if (myRole === ROLES_MAP.PRACTITIONER) {
      const records = listUser.partnerInfo?.healthRecords
        ?.map((r: any) => (r.record ? "File" : "No File"))
        .join(", ");
      formattedData.data = records
        ? `Records: ${records}`
        : "No health records";
    }
    return formattedData;
  };


  useEffect(() => {
    if (user?.id) {
      (async () => {
        dispatch(userReducer.userManageLoad(true));

        // Load from cache first for immediate display
        const cachedList = await getConversationsFromCache();
        if (cachedList && cachedList.length > 0) {
          dispatch(setConversations(cachedList));
        }

        const chatList = await getUserChatList(String(user?.id));
        dispatch(subscribeToUserChatList(String(user?.id)));
        dispatch(setConversations(chatList));
        dispatch(userReducer.userManageLoad(false));
      })();
    }

    const fetchOffline = async () => {
      setIsOffline(false);
      const msgs = await getOfflineMessages();
      setOfflineMessages(msgs || []);
    };

    const handleOffline = () => setIsOffline(true);

    fetchOffline();

    window.addEventListener("online", fetchOffline);
    window.addEventListener("offline", handleOffline);

    return () => {
      unsubscribeFromUserChatList();
      window.removeEventListener("online", fetchOffline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);


  const renderAddNewChat = () => {
    if ((!conversation_list || conversation_list?.length === 0) && !isLoading) {
      return (
        <div className={styles.emptyState}>
          <MessageSquarePlus className={styles.emptyIcon} />
          <h2 className={styles.emptyTitle}>No conversations yet</h2>
          {user?.role === ROLES_MAP.CLIENT ? (
            <>
              <p className={styles.emptyText}>
                Start your health journey by connecting with a practitioner.
              </p>
              <button
                className={styles.startChatButton}
                onClick={handlePlusClick}
              >
                New Chat
              </button>
            </>
          ) : (
            <p className={styles.emptyText}>
              {`You haven't interacted with any clients yet`}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="home-page">
      <main className="main-content">
        <div className={styles.futureGridWrapper}></div>
        <div className={styles.portalHomeContainer}>
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>AI Health Tips</h2>
              {isOffline && (
                <div className={styles.offlineBadge}>
                  <div className={styles.offlineDot}></div>
                  Offline Mode (Using Cache)
                </div>
              )}
            </div>
            <div className={styles.healthTipsContainer}>
              <HealthTipCard
                message="Did you know? Regular walking can help reduce high blood pressure."
                linkText="Learn More"
                linkUrl="#"
                linkType="learn-more"
              />
              <HealthTipCard
                message="You haven't had a flu shot in the past year. It might be a good idea to get vaccinated."
                linkText="Find a Provider"
                linkUrl="#"
                linkType="find-provider"
              />
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                {user?.role === ROLES_MAP.CLIENT
                  ? "Available Practitioners"
                  : "Interacted Clients"}
              </h2>
              {user?.role === ROLES_MAP.CLIENT && conversation_list?.length > 0 && (
                <button className={styles.plusButton} onClick={handlePlusClick}>
                  <PlusIcon />
                </button>
              )}
            </div>
            {renderAddNewChat()}
            <SkeletonTheme baseColor="#f0f0f0" highlightColor="#f8f8f8">
              <div className={styles.practitionersContainer}>
                {isLoading || loading
                  ? Array.from({ length: 5 }).map((_, index) => (
                    <RenderSkeleton key={index} />
                  ))
                  :
                  conversation_list?.length > 0 &&
                  conversation_list?.map((listUser: any) => {
                    const pendingForThisChat = offlineMessages.filter(m => m.chatId === listUser.chat_id);
                    return (
                      <PractitionerCard
                        key={listUser?.chat_id}
                        practitioner={formatUserForCard(listUser, user?.role)}
                        conv={listUser}
                        onMessage={handleMessage}
                        pendingMessage={pendingForThisChat.at(-1)}
                      />
                    );
                  })}
              </div>
            </SkeletonTheme>
          </section>
        </div>
      </main>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          user?.role === ROLES_MAP.CLIENT ? SEARCH_TYPES.PRACTITIONER : SEARCH_TYPES.CLIENT
        }
      >
        <div className={styles.modalContent}>
          <div className={styles.searchContainer}>
            <input
              type="text"
              placeholder="Search..."
              className={styles.searchInput}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div
            className={styles.modalUserList}
            onScroll={handlePractitionerScroll}
          >
            {isModalLoading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <RenderSkeleton key={index} />
              ))
            ) : paginatedPractitioners.length > 0 ? (
              paginatedPractitioners?.map((practitioner) => (
                <PractitionerCard
                  key={practitioner?.uid}
                  practitioner={practitioner}
                  onMessage={handleMessage}
                />
              ))
            ) : (
              <p className={styles.noResults}>No results found</p>
            )}
            {!isModalLoading &&
              visibleCount < filteredPractitioners.length && (
                <p className={styles.loadMoreHint}>Scroll to load more…</p>
              )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default React.memo(PortalHome);
