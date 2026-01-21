import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface CameraState {
  hasPermission: boolean | null;
  isDialogOpen: boolean;
  isCameraOpen: boolean;
  capturedPhoto: string | null;
  hasSeenDialog: boolean;
}

const getInitialDialogState = (): boolean => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("camera-dialog-seen") === "true";
  }
  return false;
};

const initialState: CameraState = {
  hasPermission: null,
  isDialogOpen: false,
  isCameraOpen: false,
  capturedPhoto: null,
  hasSeenDialog: getInitialDialogState(),
};

const cameraSlice = createSlice({
  name: "camera",
  initialState,
  reducers: {
    setPermission: (state, action: PayloadAction<boolean>) => {
      state.hasPermission = action.payload;
    },
    setDialogOpen: (state, action: PayloadAction<boolean>) => {
      state.isDialogOpen = action.payload;
      if (action.payload === false && typeof window !== "undefined") {
        localStorage.setItem("camera-dialog-seen", "true");
        state.hasSeenDialog = true;
      }
    },
    setCameraOpen: (state, action: PayloadAction<boolean>) => {
      state.isCameraOpen = action.payload;
    },
    setCapturedPhoto: (state, action: PayloadAction<string | null>) => {
      state.capturedPhoto = action.payload;
    },
    resetCamera: (state) => {
      state.isCameraOpen = false;
      state.capturedPhoto = null;
    },
  },
});

export const {
  setPermission,
  setDialogOpen,
  setCameraOpen,
  setCapturedPhoto,
  resetCamera,
} = cameraSlice.actions;

export default cameraSlice.reducer;
