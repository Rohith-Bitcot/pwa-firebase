import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface AudioState {
  hasPermission: boolean | null;
  isDialogOpen: boolean;
  isRecording: boolean;
  recordedAudio: string | null;
  hasSeenDialog: boolean;
  recordingTime: number;
}

const getInitialDialogState = (): boolean => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("audio-dialog-seen") === "true";
  }
  return false;
};

const initialState: AudioState = {
  hasPermission: null,
  isDialogOpen: false,
  isRecording: false,
  recordedAudio: null,
  hasSeenDialog: getInitialDialogState(),
  recordingTime: 0,
};

const audioSlice = createSlice({
  name: "audio",
  initialState,
  reducers: {
    setAudioPermission: (state, action: PayloadAction<boolean>) => {
      state.hasPermission = action.payload;
    },
    setAudioDialogOpen: (state, action: PayloadAction<boolean>) => {
      state.isDialogOpen = action.payload;
      if (action.payload === false && typeof window !== "undefined") {
        localStorage.setItem("audio-dialog-seen", "true");
        state.hasSeenDialog = true;
      }
    },
    setRecording: (state, action: PayloadAction<boolean>) => {
      state.isRecording = action.payload;
      if (!action.payload) {
        state.recordingTime = 0;
      }
    },
    setRecordedAudio: (state, action: PayloadAction<string | null>) => {
      state.recordedAudio = action.payload;
    },
    setRecordingTime: (state, action: PayloadAction<number>) => {
      state.recordingTime = action.payload;
    },
    resetAudio: (state) => {
      state.isRecording = false;
      state.recordedAudio = null;
      state.recordingTime = 0;
    },
  },
});

export const {
  setAudioPermission,
  setAudioDialogOpen,
  setRecording,
  setRecordedAudio,
  setRecordingTime,
  resetAudio,
} = audioSlice.actions;

export default audioSlice.reducer;
