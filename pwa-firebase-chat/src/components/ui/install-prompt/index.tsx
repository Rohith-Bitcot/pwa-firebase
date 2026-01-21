import React, { SetStateAction } from "react";
import styles from './intallprompt.module.scss';

interface InstallPromptProps {
    setShowInstallPrompt: React.Dispatch<SetStateAction<boolean>>
    handleInstallClick: () => Promise<void>
}


const InstallPrompt = ({ setShowInstallPrompt, handleInstallClick }: InstallPromptProps) => {

  const handleClose = () => {
    setShowInstallPrompt(false);
  }

    return (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <p>You can install it for a better experience!</p>
            <div className={styles.modalBtnWrapper}>
              <button onClick={() => handleClose()} className={styles.modalCancelBtn}>&times;</button>
              <button onClick={()=> handleInstallClick()} className={styles.modalInstallBtn}>Install</button>
            </div>
          </div>
        </div>
    )
}

export default InstallPrompt;