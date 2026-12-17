import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Message, CurrentChat } from '../types/message';
import { logout } from './authSlice';

export interface ChatState {
    messagesByChat: Record<string, Message[]>;
    currentChat: CurrentChat;
    chats: CurrentChat[];
    showFriends: boolean;
    onlineMap: Record<string, boolean>;
    roomInfo: Record<string, { own: string; users: { id: number; name: string }[] }>;
    addError: string;
    pendingHistoryQueue: string[];
    pageInfo: Record<string, { nextPage: number; noMore: boolean; loadingMore: boolean }>;
}

const initialState: ChatState = {
    messagesByChat: {},
    currentChat: { name: 'chat-chung', type: 'room' },
    chats: [],
    showFriends: true,
    onlineMap: {},
    roomInfo: {},
    addError: '',
    pendingHistoryQueue: [],
    pageInfo: {},
};

export const EMPTY_MESSAGES: Message[] = [];

const chatSlice = createSlice({
    name: 'chat',
    initialState,
    reducers: {
        pushHistoryQueue(state, action: PayloadAction<string>) {
            state.pendingHistoryQueue.push(action.payload);
        },
        shiftHistoryQueue(state) {
            state.pendingHistoryQueue.shift();
        },
        addMessage(state, action: PayloadAction<{ message: Message; currentUsername: string }>) {
            const { message: msg, currentUsername } = action.payload;
            let key = '';
            if (msg.type === 1) {
                key = `room:${msg.to ?? ''}`;
            } else {
                key = msg.user === currentUsername ? `people:${msg.to ?? ''}` : `people:${msg.user}`;
            }

            if (!key || key === 'room:' || key === 'people:') return;

            if (!state.messagesByChat[key]) {
                state.messagesByChat[key] = [];
            }

            const exists = state.messagesByChat[key].some((m) => m.id === msg.id);
            if (!exists) {
                state.messagesByChat[key].push(msg);
            }
        },
        setHistory(state, action: PayloadAction<{ key: string; history: Message[]; page?: number }>) {
            const { key, history, page = 1 } = action.payload;
            if (!key) return;

            const current = [...(state.messagesByChat[key] ?? [])];
            if (page === 1) {
                history.forEach((h) => {
                    const i = current.findIndex(
                        (m) => m.id.includes('-') && m.user === h.user && m.text.trim() === h.text.trim()
                    );
                    if (i !== -1) current.splice(i, 1);
                });
            }

            const map = new Map<string, Message>();
            if (page > 1) {
                history.forEach((m) => map.set(m.id, m));
                current.forEach((m) => map.set(m.id, m));
            } else {
                current.forEach((m) => map.set(m.id, m));
                history.forEach((m) => map.set(m.id, m));
            }

            // const merged = Array.from(map.values()).sort(
            //     (a, b) => new Date(a.time).getTime() - new Date(b.time).getTime()
            // );
            state.messagesByChat[key] = Array.from(map.values()).sort((a, b) => {
                const diff = new Date(a.time).getTime() - new Date(b.time).getTime();
                if (diff !== 0) return diff;
                return (Number(a.id) || 0) - (Number(b.id) || 0);
            });
            const info = state.pageInfo[key] ?? { nextPage: 2, noMore: false, loadingMore: false };
            if (page === 1) {
                if (!state.pageInfo[key]) info.noMore = history.length < 50;
            } else {
                info.nextPage = page + 1;
                info.noMore = history.length < 50;
                info.loadingMore = false;
            }
            state.pageInfo[key] = info;
        },
        startLoadMore(state, action: PayloadAction<string>) {
            const info = state.pageInfo[action.payload];
            if (info) info.loadingMore = true;
        },
        setChats(state, action: PayloadAction<CurrentChat[]>) {
            state.chats = action.payload;
        },
        addChat(state, action: PayloadAction<CurrentChat>) {
            const exists = state.chats.some(
                (c) => c.name === action.payload.name && c.type === action.payload.type
            );
            if (!exists) {
                state.chats.push(action.payload);
            }
        },
        removeChat(state, action: PayloadAction<CurrentChat>) {
            const { name, type } = action.payload;
            state.chats = state.chats.filter((c) => !(c.name === name && c.type === type));
            const key = `${type}:${name}`;
            delete state.messagesByChat[key];
            delete state.pageInfo[key];
            if (type === 'room') delete state.roomInfo[name];
        },
        setCurrentChat(state, action: PayloadAction<CurrentChat>) {
            state.currentChat = action.payload;
            state.showFriends = false;
        },
        setShowFriends(state, action: PayloadAction<boolean>) {
            state.showFriends = action.payload;
        },
        setOnlineStatus(state, action: PayloadAction<{ user: string; status: boolean }>) {
            state.onlineMap[action.payload.user] = action.payload.status;
        },
        setRoomInfo(
            state,
            action: PayloadAction<{ roomName: string; own: string; users: { id: number; name: string }[] }>
        ) {
            state.roomInfo[action.payload.roomName] = {
                own: action.payload.own,
                users: action.payload.users,
            };
        },
        setAddError(state, action: PayloadAction<string>) {
            state.addError = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder.addCase(logout, () => initialState);
    },
});

export const {
    pushHistoryQueue,
    shiftHistoryQueue,
    addMessage,
    setHistory,
    setChats,
    addChat,
    setCurrentChat,
    setShowFriends,
    setOnlineStatus,
    setRoomInfo,
    setAddError,
    startLoadMore,
    removeChat,
} = chatSlice.actions;

export default chatSlice.reducer;
