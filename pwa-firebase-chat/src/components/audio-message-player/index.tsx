"use client";
import React, { useState, useRef, useEffect } from "react";
import styles from "./audio-message-player.module.scss";

interface AudioMessagePlayerProps {
  audioUrl: string;
  duration: number;
  sender: "bot" | "user";
}

let currentlyPlayingAudio: HTMLAudioElement | null = null;

const AudioMessagePlayer: React.FC<AudioMessagePlayerProps> = ({
  audioUrl,
  duration,
  sender,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(duration);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      if (currentlyPlayingAudio === audio) {
        currentlyPlayingAudio = null;
      }
    };
    const handlePause = () => {
      setIsPlaying(false);
    };
    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setAudioDuration(audio.duration);
      }
    };
    const handleCanPlay = () => {};
    const handleError = () => {
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("error", handleError);

    audio.load();

    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("error", handleError);
      
      if (currentlyPlayingAudio === audio) {
        currentlyPlayingAudio = null;
      }
    };
  }, [audioUrl, duration]);

  const togglePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
        if (currentlyPlayingAudio === audio) {
          currentlyPlayingAudio = null;
        }
      } else {
        if (currentlyPlayingAudio && currentlyPlayingAudio !== audio) {
          currentlyPlayingAudio.pause();
          currentlyPlayingAudio.currentTime = 0;
        }
        
        await audio.play();
        setIsPlaying(true);
        currentlyPlayingAudio = audio;
      }
    } catch {
      setIsPlaying(false);
      if (audio.error) {
        audio.load();
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = audioDuration > 0 ? (currentTime / audioDuration) * 100 : 0;
  const totalBars = 25;

  return (
    <div className={`${styles.audioPlayer} ${styles[sender]}`}>
      <audio 
        ref={audioRef} 
        src={audioUrl} 
        preload="metadata"
        style={{ display: 'none' }}
      />
      
      <button
        className={styles.playButton}
        onClick={togglePlayPause}
        aria-label={isPlaying ? "Pause" : "Play"}
      >
        {isPlaying ? (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/>
            <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/>
          </svg>
        ) : (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M8 5V19L19 12L8 5Z"
              fill="currentColor"
            />
          </svg>
        )}
      </button>

      <div className={styles.audioInfo}>
        <div className={styles.waveformContainer}>
          <div className={styles.waveform}>
            {Array.from({ length: totalBars }).map((_, index) => {
              const barProgress = (index / totalBars) * 100;
              const isPlayed = barProgress <= progress;
              return (
                <span
                  key={index}
                  className={`${styles.waveformBar} ${isPlayed ? styles.played : ""}`}
                />
              );
            })}
          </div>
        </div>
        <span className={styles.duration}>
          {formatTime(isPlaying ? currentTime : audioDuration)}
        </span>
      </div>
    </div>
  );
};

export default AudioMessagePlayer;

