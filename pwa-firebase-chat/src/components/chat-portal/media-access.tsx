// Adjust the import paths as necessary

import MediaAction from "@/utils/common-dialog/media-action";
import CameraCapture from "../camera-capture";
import VoiceMessageRecorder from "../voice-message-recorder";
import { RefObject } from "react";

interface MediaAccessProps {
    isMediaActionOpen: boolean;
    isCameraOpen: boolean;
    isRecording: boolean;
    setIsMediaActionOpen: React.Dispatch<React.SetStateAction<boolean>>;
    handleTakePhoto: () => void;
    handlePhotoLibrary: () => void;
    handleCameraClose: () => void;
    handlePhotoCapture: (photoData: string, caption?: string) => void;
    handleVideoCapture: (videoUrl: string, videoType: string) => void;
    handleVoiceMessageSend: (audioBlob: Blob, duration: number) => void;
    handleVoiceMessageCancel: () => void;
    fileInputRef: RefObject<HTMLInputElement | null>;
    handleFileSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

const MediaAccess: React.FC<MediaAccessProps> = ({
    isMediaActionOpen,
    isCameraOpen,
    isRecording,
    setIsMediaActionOpen,
    handleTakePhoto,
    handlePhotoLibrary,
    handleCameraClose,
    handlePhotoCapture,
    handleVideoCapture,
    handleVoiceMessageSend,
    handleVoiceMessageCancel,
    fileInputRef,
    handleFileSelect
}) => {
    return (
        <>
            <input
                type="file"
                ref={fileInputRef}
                accept="image/*,video/*,image/heic,image/heif"
                multiple
                style={{ display: "none" }}
                onChange={handleFileSelect}
            />
            <MediaAction
                isOpen={isMediaActionOpen}
                onClose={() => setIsMediaActionOpen(false)}
                onTakePhoto={handleTakePhoto}
                onPhotoLibrary={handlePhotoLibrary}
            />

            {isCameraOpen && (
                <CameraCapture
                    isOpen={isCameraOpen}
                    onClose={handleCameraClose}
                    onCapture={handlePhotoCapture}
                    onVideoCapture={handleVideoCapture}
                />
            )}

            <VoiceMessageRecorder
                isRecording={isRecording}
                onSend={handleVoiceMessageSend}
                onCancel={handleVoiceMessageCancel}
            />
        </>
    );
};

export default MediaAccess;
