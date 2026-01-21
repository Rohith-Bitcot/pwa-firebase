import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface SessionState {
  selectedSession: any | null;
  sessionList?: any[];
}

const initialState: SessionState = {
  selectedSession: null,
  sessionList: [],
};

const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    setSelectedSession: (state, action: PayloadAction<any | null>) => {
      state.selectedSession = action.payload;
    },
    setSessionList: (state, action: PayloadAction<any[]>) => {
      state.sessionList = action.payload;
    },
  },
});

export const { setSelectedSession, setSessionList } = sessionSlice.actions;
export default sessionSlice.reducer;
