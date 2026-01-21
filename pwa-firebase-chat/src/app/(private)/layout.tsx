"use client";
import { NotificationProvider } from "@/utils/notification-hook";
import Header from "@/components/ui/header";
import styles from "./layout.module.scss";
import { AuthGuard } from "@/components/splash-screen";
import { usePathname } from "next/navigation";
import { ROUTES_PATH } from "@/utils/constant";

interface PrivateLayoutProps {
  readonly children: React.ReactNode;
}

const PrivateLayout: React.FC<PrivateLayoutProps> = ({ children }) => {
  const pathname = usePathname();
  const isHealthInformationPage = pathname === ROUTES_PATH.HEALTH_INFORMATION;
  return (
    <AuthGuard>
      <div
        className={`${styles.pwaMainWrapper} ${
          isHealthInformationPage ? styles.darkBg : ""
        }`}
      >
        <main className={styles.pwaInnerWrapper}>
          <Header />
          <NotificationProvider>{children}</NotificationProvider>
        </main>
      </div>
    </AuthGuard>
  );
};

export default PrivateLayout;
