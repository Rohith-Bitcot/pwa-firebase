/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import React, { useRef, useEffect, useState } from "react";
import Image from "next/image";
import styles from "./camera-capture.module.scss";

type CaptureMode = "photo" | "video";

interface CameraCaptureProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (photoData: string, caption?: string) => void;
  onVideoCapture?: (videoUrl: string, videoType: string) => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({
  isOpen,
  onClose,
  onCapture,
  onVideoCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const videoOverlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string>("");
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>("");
  const [hasFrontCamera, setHasFrontCamera] = useState<boolean>(false);
  const [cameraCount, setCameraCount] = useState<number>(0);
  const [mode, setMode] = useState<CaptureMode>("photo");
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingTime, setRecordingTime] = useState<number>(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);
  const [isSwitchingCamera, setIsSwitchingCamera] = useState<boolean>(false);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const switchCameraTimeoutRef = useRef<NodeJS.Timeout | null>(null);


  const isMobileDevice = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
  };

  const getInitialFacingMode = (): "user" | "environment" => {
    return isMobileDevice() ? "user" : "environment";
  };

  const initialFacingMode = getInitialFacingMode();
  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    initialFacingMode
  );
  const [activeFacingMode, setActiveFacingMode] = useState<
    "user" | "environment"
  >(initialFacingMode);
  const [recordedFacingMode, setRecordedFacingMode] = useState<
    "user" | "environment"
  >(initialFacingMode);
  const recordingFacingModeRef = useRef<"user" | "environment">(
    initialFacingMode
  );

  useEffect(() => {
    if (stream && mode === "video") {
      initializeMediaRecorder(stream);
    }
  }, [mode, stream]);

  useEffect(() => { 
    if (isOpen) {
      startCamera();
      setCapturedPhoto(null);
      setRecordedVideo(null);
      setCaption("");
      setIsRecording(false);
      setRecordingTime(0);
    } 

    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, facingMode, mode]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (switchCameraTimeoutRef.current) {
        clearTimeout(switchCameraTimeoutRef.current);
      }
    };
  }, []);

const checkCameras = async () => {
  let tempStream: MediaStream | null = null;

  try {
    tempStream = await navigator.mediaDevices.getUserMedia({ video: true });

    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoDevices = devices.filter(d => d.kind === "videoinput");

    setCameraCount(videoDevices.length);

    if (isMobileDevice()) {
      setHasFrontCamera(videoDevices.length >= 2);
    } else {
      setHasFrontCamera(videoDevices.length > 1);
    }
  } catch (err) {
    console.error("Camera access denied:", err);
  } finally {
    if (tempStream) {
      tempStream.getTracks().forEach(track => track.stop());
    }
  }
};


useEffect(() => {
  checkCameras();
  return () => {
      stopCamera();
      stopRecording();
    };
}, []);

 useEffect(() => {
  if (!isOpen) return;

  const handleBack = (e: PopStateEvent) => {
    e.preventDefault();

    window.history.pushState(null, "", window.location.href);
  };

  window.history.pushState(null, "", window.location.href);
  window.addEventListener("popstate", handleBack);

  return () => {
    window.removeEventListener("popstate", handleBack);
  };
}, [isOpen]);



  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facingMode },
        audio:
          mode === "video"
            ? {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              }
            : false,
      })

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStream(mediaStream);
      const videoTrack = mediaStream.getVideoTracks()[0];
      const trackSettings = videoTrack?.getSettings?.();
      const settingsFacingMode =
        typeof trackSettings?.facingMode === "string"
          ? trackSettings.facingMode.toLowerCase()
          : undefined;
      const trackLabel =
        typeof videoTrack?.label === "string"
          ? videoTrack.label.toLowerCase()
          : "";
      const lowerLabel = trackLabel.toLowerCase();
      const labelIndicatesFront = [
        "front",
        "user",
        "face",
        "self",
        "integrated",
        "built-in",
        "builtin",
        "webcam",
      ].some((token) => lowerLabel.includes(token));
      const labelIndicatesBack = [
        "back",
        "rear",
        "environment",
        "world",
        "document",
      ].some((token) => lowerLabel.includes(token));

      const resolvedFacingMode: "user" | "environment" =
        settingsFacingMode === "user" ||
        settingsFacingMode === "front" ||
        labelIndicatesFront
          ? "user"
          : settingsFacingMode === "environment" ||
            settingsFacingMode === "rear" ||
            labelIndicatesBack
          ? "environment"
          : facingMode;
      const adjustedFacingMode =
        resolvedFacingMode === facingMode &&
        !isMobileDevice() &&
        (cameraCount <= 1 ||
          (!labelIndicatesBack &&
            lowerLabel.length > 0 &&
            !labelIndicatesFront))
          ? "user"
          : resolvedFacingMode;
      setActiveFacingMode(adjustedFacingMode);
      setError("");

      if (isSwitchingCamera && switchCameraTimeoutRef.current) {
        clearTimeout(switchCameraTimeoutRef.current);
        switchCameraTimeoutRef.current = setTimeout(() => {
          setIsSwitchingCamera(false);
        }, 500);
      }

      if (mode === "video") {
        initializeMediaRecorder(mediaStream);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Unable to access camera. Please check permissions.");
      setIsSwitchingCamera(false);
    }
  };

  const initializeMediaRecorder = (mediaStream: MediaStream) => {
    try {
      const options: MediaRecorderOptions = {
        mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : MediaRecorder.isTypeSupported("video/mp4")
          ? "video/mp4"
          : "",
      };

      if (!options.mimeType) {
        console.warn("No supported video MIME type found");
        return;
      }

      const mediaRecorder = new MediaRecorder(mediaStream, options);
      mediaRecorderRef.current = mediaRecorder;
      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: options.mimeType,
        });
        const videoUrl = URL.createObjectURL(blob);
        setRecordedVideo(videoUrl);
        setRecordedFacingMode(recordingFacingModeRef.current);
        setIsRecording(false);
        setRecordingTime(0);
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
        }
      };

      mediaRecorder.onerror = (event) => {
        console.error("MediaRecorder error:", event);
        setError("Error recording video. Please try again.");
        setIsRecording(false);
        setRecordingTime(0);
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
        }
      };
    } catch (err) {
      console.error("Error initializing MediaRecorder:", err);
      setError("Video recording not supported on this device.");
    }
  };

  const stopCamera = () => {
    console.log("stream",stream)
    if (stream) {
      stream.getTracks().forEach((track) => {
        track.stop();
        track.enabled = false;
      });
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setStream(null);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setRecordingTime(0);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    }
  };

  const switchCamera = async () => {
    if (isSwitchingCamera) {
      return;
    }

    setIsSwitchingCamera(true);

    try {
      stopRecording();
      stopCamera();

      await new Promise((resolve) => setTimeout(resolve, 300));

      setFacingMode((prev) =>
        prev === "environment" ? "user" : "environment"
      );

      switchCameraTimeoutRef.current = setTimeout(() => {
        setIsSwitchingCamera(false);
      }, 1000);
    } catch (err) {
      console.error("Error switching camera:", err);
      setIsSwitchingCamera(false);
      setError("Error switching camera. Please try again.");
    }
  };

  const toggleMode = () => {
    if (isRecording) {
      stopRecording();
    }
    stopCamera();
    setMode((prev) => (prev === "photo" ? "video" : "photo"));
    setCapturedPhoto(null);
    setRecordedVideo(null);
    setRecordedFacingMode(activeFacingMode);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");
      if (context) {
        context.save();
        if (activeFacingMode === "user") {
          context.translate(canvas.width, 0);
          context.scale(-1, 1);
        }
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        context.restore();
        const photoData = canvas.toDataURL("image/jpeg", 0.8);
        setCapturedPhoto(photoData);
        stopCamera();
        stopRecording();
      }
    }
  };

  const startRecording = () => {
    if (mediaRecorderRef.current && stream && !isRecording) {
      recordedChunksRef.current = [];
      recordingFacingModeRef.current = activeFacingMode;
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    }
  };

  const stopRecordingAndPreview = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      stopCamera();
      stopRecording();
    }
  };

  const handleRetake = () => {
    if (previewVideoRef.current) {
      previewVideoRef.current.pause();
      previewVideoRef.current.currentTime = 0;
    }
    setCapturedPhoto(null);
    setRecordedVideo(null);
    setRecordedFacingMode(activeFacingMode);
    recordingFacingModeRef.current = activeFacingMode;
    setCaption("");
    setIsVideoPlaying(false);
    recordedChunksRef.current = [];
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current = null;
    }
    startCamera();
  };

  const toggleVideoPlayPause = async () => {
    if (previewVideoRef.current) {
      if (isVideoPlaying) {
        previewVideoRef.current.pause();
        setIsVideoPlaying(false);
      } else {
        try {
          previewVideoRef.current.volume = 1;
          await previewVideoRef.current.play();
          setIsVideoPlaying(true);
        } catch (error) {
          console.error("Error playing video:", error);
          setIsVideoPlaying(false);
        }
      }
    }
  };

  useEffect(() => {
    if (previewVideoRef.current && recordedVideo) {
      const video = previewVideoRef.current;

      video.volume = 1.0;
      video.muted = false;

      const handlePlay = () => setIsVideoPlaying(true);
      const handlePause = () => setIsVideoPlaying(false);
      const handleEnded = () => setIsVideoPlaying(false);

      const handleLoadedMetadata = () => {
        video.volume = 1.0;
        video.muted = false;
      };

      video.addEventListener("play", handlePlay);
      video.addEventListener("pause", handlePause);
      video.addEventListener("ended", handleEnded);
      video.addEventListener("loadedmetadata", handleLoadedMetadata);

      return () => {
        video.removeEventListener("play", handlePlay);
        video.removeEventListener("pause", handlePause);
        video.removeEventListener("ended", handleEnded);
        video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      };
    }
  }, [recordedVideo]);

  const handleSend = () => {
    if (mode === "photo" && capturedPhoto) {
      onCapture(capturedPhoto, caption);
    } else if (mode === "video" && recordedVideo && mediaRecorderRef.current) {
      const videoType = mediaRecorderRef.current.mimeType || "video/webm";
      if (onVideoCapture) {
        onVideoCapture(recordedVideo, videoType);
      }
    }
    handleClose();
  };

  const handleClose = () => {
    stopRecording();
    stopCamera();

    if (switchCameraTimeoutRef.current) {
      clearTimeout(switchCameraTimeoutRef.current);
      switchCameraTimeoutRef.current = null;
    }

    setCapturedPhoto(null);
    setRecordedVideo(null);
    setRecordedFacingMode(activeFacingMode);
    recordingFacingModeRef.current = activeFacingMode;
    setCaption("");
    setIsRecording(false);
    setRecordingTime(0);
    setIsSwitchingCamera(false);
    onClose();
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  if (!isOpen) return null;

  return (
    <div className={styles.cameraOverlay}>
      <div className={styles.cameraContainer}>
        <button
          className={styles.backButton}
          onClick={handleClose}
          aria-label="Close camera"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M15 19L8 12L15 5"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {isRecording && (
          <div className={styles.recordingIndicator}>
            <div className={styles.recordingDot}></div>
            <span className={styles.recordingTime}>
              {formatTime(recordingTime)}
            </span>
          </div>
        )}

        {error ? (
          <div className={styles.errorMessage}>{error}</div>
        ) : capturedPhoto ? (
          <div className={styles.photoPreview}>
            <Image
              src={capturedPhoto}
              alt="Captured photo"
              fill
              className={styles.previewImage}
              style={{ objectFit: "contain" }}
            />
          </div>
        ) : recordedVideo ? (
          <div
            className={styles.videoPreviewContainer}
            onClick={toggleVideoPlayPause}
            onMouseEnter={() => {
              if (isVideoPlaying && videoOverlayRef.current) {
                videoOverlayRef.current.style.opacity = "1";
              }
            }}
            onMouseLeave={() => {
              if (isVideoPlaying && videoOverlayRef.current) {
                videoOverlayRef.current.style.opacity = "0";
              }
            }}
          >
            <video
              ref={previewVideoRef}
              src={recordedVideo}
              className={`${styles.previewVideo} ${
                recordedFacingMode === "user" ? styles.frontCameraFlip : ""
              }`}
              playsInline
              preload="metadata"
            />
            <div
              ref={videoOverlayRef}
              className={`${styles.videoPlayPauseOverlay} ${
                isVideoPlaying ? styles.hidden : ""
              }`}
            >
              <button
                className={styles.playPauseButton}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleVideoPlayPause();
                }}
                aria-label={isVideoPlaying ? "Pause video" : "Play video"}
              >
                {isVideoPlaying ? (
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="white">
                    <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                  </svg>
                ) : (
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="white">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`${styles.videoPreview} ${
                activeFacingMode === "user" ? styles.frontCameraFlip : ""
              }`}
            />
            <canvas ref={canvasRef} style={{ display: "none" }} />
          </>
        )}

        {capturedPhoto || recordedVideo ? (
          <div className={styles.previewControls}>
            <div className={styles.previewActions}>
              <button className={styles.retakeButton} onClick={handleRetake}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"
                    fill="white"
                  />
                </svg>
                Retake
              </button>
              <button className={styles.sendButton} onClick={handleSend}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"
                    fill="white"
                  />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.cameraControls}>
            <div className={styles.modeToggle}>
              <button
                className={`${styles.modeButton} ${
                  mode === "photo" ? styles.active : ""
                }`}
                onClick={toggleMode}
                disabled={isRecording}
              >
                Photo
              </button>
              <button
                className={`${styles.modeButton} ${
                  mode === "video" ? styles.active : ""
                }`}
                onClick={toggleMode}
                disabled={isRecording}
              >
                Video
              </button>
            </div>

            <div className={styles.captureButtonContainer}>
              {mode === "photo" ? (
                <button
                  className={styles.captureButton}
                  onClick={capturePhoto}
                  disabled={!!error || isRecording}
                >
                  <div className={styles.captureButtonInner} />
                </button>
              ) : (
                <>
                  {!isRecording ? (
                    <button
                      className={styles.recordButton}
                      onClick={startRecording}
                      disabled={!!error}
                    >
                      <div className={styles.recordButtonInner} />
                    </button>
                  ) : (
                    <button
                      className={styles.stopButton}
                      onClick={stopRecordingAndPreview}
                    >
                      <div className={styles.stopButtonInner} />
                    </button>
                  )}
                </>
              )}
              {hasFrontCamera && !isRecording && (
              <button
                className={styles.switchButton}
                onClick={switchCamera}
                disabled={isSwitchingCamera}
                aria-label="Switch Camera"
                title={
                  isSwitchingCamera
                    ? "Switching camera..."
                    : activeFacingMode === "user"
                    ? "Switch to Back Camera"
                    : "Switch to Front Camera"
                }
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                  <path d="M20 4h-3.17L15 2H9L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-5 11.5V13H9v2.5L5.5 12 9 8.5V11h6V8.5l3.5 3.5-3.5 3.5z" />
                </svg>
              </button>
            )}
            </div>
            
          </div>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;
