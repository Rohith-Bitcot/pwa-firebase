import {
  Action,
  configureStore,
  ThunkAction,
} from "@reduxjs/toolkit";
import chatPortalReducer from "./reducers/chatPortalReducer";
import audioReducer from "./reducers/audioReducer";
import cameraReducer from "./reducers/cameraReducer";
import userReducer from "./reducers/userReducer";
import sessionReducer from "./reducers/sessionReducer";
import chatReducer from "./reducers/chatReducer";

export const store = configureStore({
  reducer: {
    chatPortal: chatPortalReducer,
    audio: audioReducer,
    camera: cameraReducer,
    user: userReducer,
    session: sessionReducer,
    chat: chatReducer
  },
  middleware: (getDefault) =>
    getDefault({ serializableCheck: false }),
});

export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof store.getState>;
export type AppStore = ReturnType<typeof configureStore>;
export type AppThunk<ReturnType = void> = ThunkAction<
  ReturnType,
  RootState,
  unknown,
  Action<string>
>;
