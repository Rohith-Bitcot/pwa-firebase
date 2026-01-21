"use client";
import { store } from "@/store/store";
import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { ToastContainer } from "react-toastify";
import InstallPrompt from "../ui/install-prompt";
function isAppleDevice() {
  return /iphone|ipad|ipod|macintosh|mac os/i.test(window.navigator.userAgent);
}

function isSafari() {
  const ua = navigator.userAgent;
  return (
    /safari/i.test(ua) &&
    !/chrome|crios|android|edge|edg|opr|opera|fxios|firefox/i.test(ua)
  );
}

function isChromeOnIOS() {
  return /crios/i.test(navigator.userAgent);
}

function isInStandaloneMode() {
  const isStandaloneDisplay = window.matchMedia(
    "(display-mode: standalone)"
  ).matches;
  const isIOSStandalone = window.navigator?.standalone === true;
  return isStandaloneDisplay || isIOSStandalone;
}

function isAndroid() {
  return /android/i.test(navigator.userAgent);
}

function isChrome() {
  return (
    /chrome|crios/i.test(navigator.userAgent) &&
    !/edge|edg|opr|opera/i.test(navigator.userAgent)
  );
}

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [showIosPrompt, setShowIosPrompt] = useState(false);
  const [isPromptAddressed, setIsPromptAddressed] = useState(false);

  const savePromptAddressed = () => {
    try {
      if (
        typeof window !== "undefined" &&
        typeof sessionStorage !== "undefined"
      ) {
        sessionStorage.setItem("installPromptAddressed", "true");
        setIsPromptAddressed(true);
      }
    } catch (err) {
      console.warn("sessionStorage setItem failed:", err);
    }
  };

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      typeof sessionStorage !== "undefined"
    ) {
      try {
        const v = sessionStorage.getItem("installPromptAddressed");
        const addressed = v === "true";
        setIsPromptAddressed(addressed);
      } catch (err) {
        console.warn("sessionStorage access failed:", err);
      }
    }
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator && window !== undefined) {
      (async () => {
        try {
          const isSecure = window.isSecureContext;

          if (!isSecure) {
            return;
          }

          const reg = await navigator.serviceWorker.register("/sw.js", {
            scope: "/",
            updateViaCache: "none",
          });

          if (reg.installing) {
            reg.installing.addEventListener("statechange", (e: Event) => {
              const sw = e.target as ServiceWorker;
              console.log("📡 SW state changed:", sw.state);
            });
          }

          await navigator.serviceWorker.ready;
        } catch (err) {
          console.error(" Service Worker registration failed:", err);
        }
      })();
    }
  }, []);

  useEffect(() => {
  console.log('listener registered');

  const handler = (e: any) => {
    e.preventDefault();
    console.log('beforeinstallprompt fired');
    setDeferredPrompt(e);
  };

  window.addEventListener('beforeinstallprompt', handler);
  return () => window.removeEventListener('beforeinstallprompt', handler);
}, []);


useEffect(() => {
  console.log('deferredPrompt', deferredPrompt);
  if(!deferredPrompt) return;
  if (isPromptAddressed || isInStandaloneMode()) return;

  const isStandalone = isInStandaloneMode();
  const isApple = isAppleDevice();
  const isSafariBrowser = isSafari();
  const isChromeIOS = isChromeOnIOS();

  // iOS manual install prompt
  if (isApple && (isSafariBrowser || isChromeIOS) && !isStandalone) {
    const t = setTimeout(() => {
      setShowIosPrompt(true);
    }, 1000);

    return () => clearTimeout(t);
  }

  // Android / Chrome install prompt
  if ((isAndroid() || isChrome()) && !isStandalone && deferredPrompt) {
    const t = setTimeout(() => {
      setShowInstallPrompt(true);
    }, 1000);

    return () => clearTimeout(t);
  }
}, [deferredPrompt]);



  useEffect(() => {
    if ("serviceWorker" in navigator && typeof window !== "undefined") {
      const handleMessage = (event: MessageEvent) => {
        if (!event.data) return;

        if (event.data.type === "PLAY_NOTIFICATION_SOUND") {
          const audio = new Audio(event.data.sound || "/notification.wav");
          audio.play().catch(function (e) {
            console.warn("Audio play failed:", e);
          });
        }

        if (event.data.type === "SW_READY") {
          console.log("App is ready for offline use!");
        }
      };

      navigator.serviceWorker.addEventListener("message", handleMessage);

      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: "CHECK_STATUS",
        });
      }

      return () => {
        navigator.serviceWorker.removeEventListener("message", handleMessage);
      };
    }
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        console.log("User accepted the install prompt");
      } else {
        console.log("User dismissed the install prompt");
      }
      setShowInstallPrompt(false);
      savePromptAddressed();
      setDeferredPrompt(null);
    }
  };

  const handleDismissIosPrompt = () => {
    setShowIosPrompt(false);
    savePromptAddressed();
  };

  const handleCloseInstallPrompt = () => {
    setShowInstallPrompt(false);
    savePromptAddressed();
  };
  return (
    <>
      <ToastContainer />
      {showInstallPrompt && !isPromptAddressed && (
        <InstallPrompt
          handleInstallClick={handleInstallClick}
          setShowInstallPrompt={handleCloseInstallPrompt}
        />
      )}
      {showIosPrompt && (
        <div className="modal-overlay hidden">
          <div className="modal-content">
            <p>
              To install it on your IOS device, tap the <strong>Share</strong>{" "}
              button and then <strong>Add to Home Screen</strong>.
            </p>
            <button onClick={handleDismissIosPrompt}>Cancel</button>
          </div>
        </div>
      )}
      <Provider store={store}>{children}</Provider>
    </>
  );
};

export default AppLayout;
