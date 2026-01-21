"use client";
import { useOnlineStatus } from "@/hooks/online-status";
import Link from "next/link";
import Image from "next/image";
import styles from "./header.module.scss";
import { usePathname, useRouter } from "next/navigation";
import { FEATURES, practitionersDetails, PRIVATE_PATH, ROUTES_PATH } from "@/utils/constant";
import landmarkIcon from "/public/icons/land-marker.svg";
import patientIcon from "/public/icons/patient-icon.svg";
import backIcon from "/public/icons/backArrow.png";
import backForChat from "/public/icons/backbutton.png";
import { useLocation } from "@/hooks/use-location-permission";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { RootState } from "@/store/store";
import { logout } from "@/store/reducers/userReducer";
import { forSuccess } from "@/utils/CommonService";
import OnlineIcon from "../../../../public/icons/wi-fi.png";

const Header = () => {
  const { isOnline } = useOnlineStatus();
  const { user } = useAppSelector((state: RootState) => state.user);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathName = usePathname();
  const isHomePage = pathName === ROUTES_PATH.HOME;
  const isPortalHomePage = pathName === ROUTES_PATH.HOME;
  const isHealthInformationPage = pathName === ROUTES_PATH.HEALTH_INFORMATION;
  const isProfilePage = pathName === ROUTES_PATH.PROFILE;
  const isChatPage = pathName === ROUTES_PATH.CHAT_BOT;
  const { isCameraOpen } = useAppSelector((state: RootState) => state.camera);
  const { active_chat } = useAppSelector((state) => state.chat);
  const practitionerId = localStorage.getItem("practitionerId");
  const practitioner = practitionersDetails.find(
    (feature) => feature.id.toString() === practitionerId
  );
  const pageTitle = isHomePage
    ? "PWA Features"
    : isProfilePage
      ? "My Profile"
      : FEATURES?.find((feature) => feature.path === pathName)?.title;
  const { location, isLoading } = useLocation();

  const handleLogout = () => {
    dispatch(logout());
    forSuccess("Logged out successfully");
    router.push("/login");
  };

  const getLocationDisplay = () => {
    if (isLoading) {
      return "Getting location...";
    }

    if (!location) {
      return "";
    }

    const parts = [];

    if (location.city) parts.push(location.city);
    if (location.state) parts.push(location.state);
    if (location.country) parts.push(location.country);

    return parts.length > 0 ? parts.join(", ") : "Location unavailable";
  };
  if (isPortalHomePage) {
    return (
      <header className={styles.portalHeaderWrapper}>
        <div className={styles.userInfo}>
          <div className={styles.userAvatar}>
            <Link href={PRIVATE_PATH.PROFILE}>
              <Image
                src={user?.avatarUrl ?? patientIcon}
                alt="User Avatar"
                width={40}
                height={40}
                className={styles.avatarImage}
                unoptimized
              />
            </Link>
          </div>
          <div className={styles.userDetails}>
            <h2 className={styles.userName}>{user?.fullname}</h2>
            {getLocationDisplay() && (
              <div className={styles.userLocation}>
                <Image
                  src={landmarkIcon}
                  alt="Location"
                  width={12}
                  height={12}
                  unoptimized
                />
                <span>{getLocationDisplay()}</span>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  if (isHealthInformationPage) {
    return (
      <header className={styles.healthInfoHeaderWrapper}>
        <Link href="/" className={styles.backButton}>
          <Image src={backIcon} alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.healthInfoTitle}>Basic Health Information</h1>
        {/* <button
          onClick={handleLogout}
          className={styles.logoutBtn}
          style={{ color: 'white' }}
          title="Logout"
        >
          <FiLogOut size={20} />
        </button> */}
      </header>
    );
  }

  if (isChatPage && !isCameraOpen) {
    const { partnerInfo } = active_chat || {};
    return (
      <header className={styles.chatHeaderWrapper}>
        <Link href="/" className={styles.chatBackButton}>
          <Image src={backForChat} alt="Back" width={24} height={24} />
        </Link>

        <div className={styles.chatDoctorInfo}>
          <div className={styles.chatDoctorAvatar}>
            <img
              src={partnerInfo?.avatar || patientIcon}
              alt="practitioner Avatar"
              width={40}
              height={40}
              className={styles.chatAvatarImage}
            />
          </div>
          <div className={styles.chatDoctorDetails}>
            <h2 className={styles.chatDoctorName}>{practitioner?.name}</h2>
            {partnerInfo?.name && (
              <>
                <p className={styles.chatDoctorSpecialty}>
                  {partnerInfo?.name}
                </p>
                <p className={styles.chatDoctorSpecialty}>
                  {partnerInfo?.specialization || "Client"}
                </p>
              </>
            )}
          </div>
        </div>
        {/* <button
          onClick={handleLogout}
          className={styles.logoutBtn}
          title="Logout"
        >
          <FiLogOut size={20} />
        </button> */}
      </header>
    );
  }

  return (
    <>
      {!isCameraOpen && (
        <header className={styles.pwaHeaderWrapper}>
          {!isHomePage && (
            <Link
              href={isProfilePage ? "/" : "/"}
              onClick={(e) => {
                if (isProfilePage) {
                  e.preventDefault();
                  window.history.back();
                }
              }}
              className={styles.pwaHeaderBackBtn}
            >
              <svg
                width="11"
                height="21"
                viewBox="0 0 11 21"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M9.12354 0.540512C9.4028 0.540512 9.67258 0.637117 9.88721 0.811996L9.97607 0.892075C10.0893 1.0044 10.1794 1.1384 10.2407 1.28563C10.302 1.43277 10.3335 1.59109 10.3335 1.75047C10.3334 1.90969 10.3019 2.06735 10.2407 2.21434C10.1794 2.36156 10.0893 2.49557 9.97607 2.60789L9.9751 2.60887L3.28271 9.28661C3.1226 9.44542 2.99542 9.63507 2.90869 9.84325C2.82198 10.0514 2.77686 10.275 2.77686 10.5005C2.77692 10.7258 2.82205 10.9487 2.90869 11.1567C2.99524 11.3645 3.12209 11.5528 3.28174 11.7114V11.7124L9.9751 18.3911L9.97607 18.3921C10.0893 18.5044 10.1794 18.6384 10.2407 18.7856C10.302 18.9328 10.3335 19.0911 10.3335 19.2505C10.3334 19.4097 10.3019 19.5673 10.2407 19.7143C10.1794 19.8616 10.0893 19.9956 9.97607 20.1079C9.86317 20.2199 9.72876 20.3085 9.58154 20.3686C9.43442 20.4287 9.27657 20.4594 9.11768 20.4585C8.84032 20.4573 8.57311 20.3606 8.35986 20.187L8.27197 20.1079L1.57861 13.4145C0.806491 12.6412 0.372683 11.5932 0.372559 10.5005C0.372559 9.40752 0.806369 8.35884 1.57861 7.58543L8.27197 0.892075C8.49828 0.667111 8.80445 0.540613 9.12354 0.540512Z"
                  fill="black"
                  stroke="white"
                  strokeWidth="0.5"
                />
              </svg>
            </Link>
          )}
          <h1>{pageTitle}</h1>
          <div className={styles.headerRightActions}>
            {/* <div
              className={`${styles.statusIndicator} ${
                isOnline ? styles.online : styles.offline
              }`}
            > */}
            {/* <span
                className={`${styles.statusDot} ${
                  isOnline ? styles.online : styles.offline
                }`}
              ></span> */}
            <span className={styles.statusText}>
              {isOnline ? (
                <Image src={OnlineIcon} alt="Online" width={25} height={25} />
              ) : (
                <Image
                  src="../../../../public/icons/no-wifi.png"
                  alt="Offline"
                  width={25}
                  height={25}
                />
              )}
            </span>
          </div>
          {/* <button
              onClick={handleLogout}
              className={styles.logoutBtn}
              title="Logout"
            >
              <FiLogOut size={20} />
            </button> */}
          {/* </div> */}
        </header>
      )}
    </>
  );
};

export default Header;
