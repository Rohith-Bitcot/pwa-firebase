import React from "react";
import Image from "next/image";
import styles from "./portal-home.module.scss";
import learnMoreIcon from "@/../public/icons/learnmore.svg";
import providerIcon from "@/../public/icons/provider.svg";
import shareIcon from "@/../public/icons/share-file.svg";
import { UseShareHealthTip } from "@/hooks/health-tip-share";

interface HealthTipCardProps {
  message: string;
  linkText: string;
  linkUrl: string;
  linkType: "learn-more" | "find-provider";
}

const HealthTipCard: React.FC<HealthTipCardProps> = ({
  message,
  linkText,
  linkUrl,
  linkType,
}) => {
  const isLearnMore = linkType === "learn-more";
  const linkStyle = {
    color: isLearnMore ? "#007AFF" : "#22C55E",
  };
  const icon = isLearnMore ? learnMoreIcon : providerIcon;

  const handleShare = async () => {
    await UseShareHealthTip(message);
  };

  return (
    <div className={styles.healthTipCard}>
      <p className={styles.tipMessage}>{message}</p>
      <div className={styles.tipFooter}>
        <a href={linkUrl} className={styles.tipLink} style={linkStyle}>
          {linkText}
          <Image
            src={icon}
            alt="arrow-right"
            className={styles.linkIcon}
            unoptimized
          />
        </a>
        <button
          className={styles.shareButton}
          aria-label="Share"
          onClick={handleShare}
        >
          <Image src={shareIcon} alt="Share" unoptimized />
        </button>
      </div>
    </div>
  );
};

export default HealthTipCard;
