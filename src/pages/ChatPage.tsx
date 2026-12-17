import { useWS } from '../contexts/WebSocketContext';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
    EMPTY_MESSAGES,
    addChat,
    addMessage,
    pushHistoryQueue,
    setAddError,
    setCurrentChat,
    setOnlineStatus,
    setShowFriends,
    startLoadMore,
    removeChat,
} from '../store/chatSlice';
import { useEffect, useRef, useState } from 'react';
// import ServerRail from '../components/ServerRail';
import Sidebar from '../components/Sidebar';
import MessageList from '../components/MessageList';
import ChatInput from '../components/ChatInput';
import MemberList from '../components/MemberList';
import { encodeEmoji } from '../services/messageUtils';
import { Hash, AtSign, Menu, Users, LogOut } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import type { Message, CurrentChat } from '../types/message';
import FriendsPage from '../components/FriendsPage';
import type { Member } from '../types/Member';
import NewMessageNotifier from '../components/NewMessageNotifier';
import { showToast } from '../store/uiSlice';
export default function ChatPage() {
    const dispatch = useAppDispatch();
    const { status, sendEvent, lastMessage } = useWS();
    const { isAuthenticated, username: authUsername } = useAppSelector((state) => state.auth);

    const currentChat = useAppSelector((s) => s.chat.currentChat);
    const chats = useAppSelector((s) => s.chat.chats);
    const showFriends = useAppSelector((s) => s.chat.showFriends);
    const onlineMap = useAppSelector((s) => s.chat.onlineMap);
    const roomInfo = useAppSelector((s) => s.chat.roomInfo);
    const addError = useAppSelector((s) => s.chat.addError);

    const username = authUsername || 'PIGGY';
    const currentKey = `${currentChat.type}:${currentChat.name}`;
    const messages = useAppSelector((s) => s.chat.messagesByChat[currentKey] ?? EMPTY_MESSAGES);
    const pageInfo = useAppSelector((s) => s.chat.pageInfo[currentKey]);
    // mobile: mở/đóng drawer
    const [navOpen, setNavOpen] = useState(false);
    const [membersOpen, setMembersOpen] = useState(false);

    const checkingUser = useRef('');
    const onlineQueue = useRef<string[]>([]);
    const checkingOnline = useRef('');

    const [leaveOpen, setLeaveOpen] = useState(false);
    const leavingRoom = useRef('');

    const askNextOnline = () => {
        const name = onlineQueue.current.shift();
        if (name === undefined) {
            checkingOnline.current = '';
            return;
        }
        checkingOnline.current = name;
        sendEvent('CHECK_USER_ONLINE', { user: name });
    };

    const enqueueOnlineCheck = (names: string[]) => {
        names.forEach((n) => {
            if (n && n !== username && n !== checkingOnline.current && !onlineQueue.current.includes(n)) {
                onlineQueue.current.push(n);
            }
        });
        if (checkingOnline.current === '') {
            askNextOnline();
        }
    };

    useEffect(() => {
        if (status !== 'open') {
            checkingOnline.current = '';
            onlineQueue.current = [];
        }
    }, [status]);

    useEffect(() => {
        if (isAuthenticated) {
            sendEvent('GET_USER_LIST');
        }
    }, [isAuthenticated, sendEvent]);

    useEffect(() => {
        if (!lastMessage) return;

        if (lastMessage.event === 'CHECK_USER_EXIST') {
            if (lastMessage.status === 'success') {
                const result = lastMessage.data as { status: boolean };
                const name = checkingUser.current;

                if (result.status) {
                    const newChat: CurrentChat = { name: name, type: 'people' };
                    dispatch(addChat(newChat));
                    dispatch(setCurrentChat(newChat));
                } else {
                    dispatch(setAddError('Không tìm thấy người dùng "' + name + '"'));
                }
            } else {
                dispatch(setAddError(lastMessage.mes ?? 'Có lỗi xảy ra'));
            }
        }

        if (lastMessage.event === 'CHECK_USER_ONLINE' && checkingOnline.current !== '') {
            if (lastMessage.status === 'success') {
                const result = lastMessage.data as { status: boolean };
                const name = checkingOnline.current;
                dispatch(setOnlineStatus({ user: name, status: result.status }));
            }
            askNextOnline();
        }

        if (lastMessage.event === 'OUT_ROOM' && leavingRoom.current !== '') {
            const name = leavingRoom.current;
            leavingRoom.current = '';
            if (lastMessage.status === 'success') {
                dispatch(removeChat({ name, type: 'room' }));
                dispatch(setShowFriends(true));
                dispatch(showToast('Đã rời phòng "' + name + '"'));
            } else {
                dispatch(showToast('Không thể rời phòng: phòng không tồn tại, bạn không phải thành viên hoặc bạn là chủ phòng'));
            }
        }

    }, [lastMessage, dispatch]);

    useEffect(() => {
        if (currentChat.type !== 'people') return;
        dispatch(pushHistoryQueue(`people:${currentChat.name}`));
        sendEvent('GET_PEOPLE_CHAT_MES', { name: currentChat.name, page: 1 });
    }, [currentChat, sendEvent, dispatch]);

    useEffect(() => {
        if (showFriends) return;
        if (currentChat.type !== 'room') return;
        sendEvent('JOIN_ROOM', { name: currentChat.name });
        sendEvent('GET_ROOM_CHAT_MES', { name: currentChat.name, page: 1 });
    }, [currentChat, showFriends, sendEvent]);

    useEffect(() => {
        if (!showFriends) return;
        enqueueOnlineCheck(chats.filter((c) => c.type === 'people').map((c) => c.name));
    }, [showFriends, chats]);

    const info = roomInfo[currentChat.name];
    const isOwner = info?.own === username;

    useEffect(() => {
        if (showFriends || currentChat.type !== 'room' || !info) return;
        const memberNames = [info.own, ...info.users.map((u) => u.name)];
        enqueueOnlineCheck(memberNames);
    }, [showFriends, currentChat, info]);

    const handleSend = (text: string) => {
        if (!navigator.onLine || status !== 'open') {
            dispatch(showToast('Chưa kết nối tới máy chủ, không thể gửi tin nhắn'));
            return false;
        }
        sendEvent('SEND_CHAT', {
            type: currentChat.type,
            to: currentChat.name,
            mes: encodeEmoji(text),
        });
        const myMsg: Message = {
            id: crypto.randomUUID(),
            user: username,
            text: text,
            time: new Date().toISOString(),
            to: currentChat.name,
            type: currentChat.type === 'room' ? 1 : 0,
        };
        dispatch(addMessage({ message: myMsg, currentUsername: username }));
        return true;
    };
    const handleLeaveRoom = () => {
        setLeaveOpen(false);
        if (!navigator.onLine || status !== 'open') {
            dispatch(showToast('Chưa kết nối tới máy chủ, không thể rời phòng'));
            return;
        }
        leavingRoom.current = currentChat.name;
        sendEvent('OUT_ROOM', { name: currentChat.name });
    };
    const handleLoadMore = () => {
        if (!pageInfo || pageInfo.noMore || pageInfo.loadingMore) return;
        dispatch(startLoadMore(currentKey));
        if (currentChat.type === 'people') {
            dispatch(pushHistoryQueue(currentKey));
            sendEvent('GET_PEOPLE_CHAT_MES', { name: currentChat.name, page: pageInfo.nextPage });
        } else {
            sendEvent('GET_ROOM_CHAT_MES', { name: currentChat.name, page: pageInfo.nextPage });
        }
    };
    const handleSelectChat = (chat: CurrentChat) => {
        dispatch(setCurrentChat(chat));
        setNavOpen(false);
        setMembersOpen(false);
    };

    const handleAddFriend = (name: string) => {
        dispatch(setAddError(''));
        if (name === username) {
            dispatch(setAddError('Không thể nhắn tin cho chính bạn'));
            return;
        }
        checkingUser.current = name;
        sendEvent('CHECK_USER_EXIST', { user: name });
    };

    const members: Member[] = [];
    if (currentChat.type === 'room' && info) {
        members.push({
            id: 'own',
            name: info.own,
            status: info.own === username || onlineMap[info.own] ? 'online' : 'offline',
            customStatus: 'Chủ phòng',
        });
        info.users.forEach((u) => {
            if (u.name !== info.own) {
                members.push({
                    id: String(u.id),
                    name: u.name,
                    status: u.name === username || onlineMap[u.name] ? 'online' : 'offline',
                });
            }
        });
    }

    return (
        <div className="chat-page d-flex vh-100 overflow-hidden">
            <NewMessageNotifier />
            <div
                className={`chat-backdrop ${navOpen || membersOpen ? 'chat-backdrop--show' : ''}`}
                onClick={() => {
                    setNavOpen(false);
                    setMembersOpen(false);
                }}
            />
            <div className={`chat-nav ${navOpen ? 'chat-nav--open' : ''}`}>
                {/*<ServerRail />*/}
                <Sidebar
                    currentChat={currentChat}
                    chats={chats}
                    onSelectChat={handleSelectChat}
                    showFriends={showFriends}
                    onShowFriends={() => {
                        dispatch(setShowFriends(true));
                        setNavOpen(false);
                    }}
                    onlineMap={onlineMap}
                />
            </div>
            <main className="chat-main d-flex flex-column flex-grow-1">
                <div className="chat-mobile-bar">
                    <button type="button" className="chat-mobile-bar__btn" title="Menu" onClick={() => setNavOpen(true)}>
                        <Menu size={22} />
                    </button>
                    {!showFriends && (
                        <span className="chat-mobile-bar__title">
                            {currentChat.type === 'room' ? (
                                <Hash size={18} className="text-secondary flex-shrink-0" />
                            ) : (
                                <AtSign size={18} className="text-secondary flex-shrink-0" />
                            )}
                            <span className="chat-mobile-bar__name">{currentChat.name}</span>
                            <span className={`chat-main__dot chat-main__dot--${status} flex-shrink-0`}></span>
                        </span>
                    )}
                    {showFriends && <span className="flex-grow-1"></span>}
                    {!showFriends && currentChat.type === 'room' && (
                        <button type="button" className="chat-mobile-bar__btn" title="Thành viên" onClick={() => setMembersOpen(true)}>
                            <Users size={20} />
                        </button>
                    )}
                </div>
                {showFriends ? (
                    <FriendsPage
                        friends={chats.filter((c) => c.type === 'people')}
                        onOpenChat={handleSelectChat}
                        onAddFriend={handleAddFriend}
                        addError={addError}
                        onlineMap={onlineMap}
                    />
                ) : (
                    <>
                        <header className="chat-main__header d-flex align-items-center gap-2">
                            <span className="chat-main__title d-flex align-items-center gap-1">
                                {currentChat.type === 'room' ? (
                                    <Hash size={18} className="text-secondary" />
                                ) : (
                                    <AtSign size={18} className="text-secondary" />
                                )}
                                {currentChat.name}
                            </span>
                            {currentChat.type === 'room' && !isOwner && (
                                <button className="chat-main__leave" title="Rời phòng" onClick={() => setLeaveOpen(true)}>
                                    <LogOut size={18} />
                                </button>
                            )}
                            <span className={`chat-main__dot chat-main__dot--${status}`}></span>
                            <span className="chat-main__status">{status}</span>
                        </header>

                        <MessageList
                            messages={messages}
                            username={username}
                            currentChat={currentChat}
                            onLoadMore={handleLoadMore}
                        />
                        <ChatInput onSend={handleSend} currentChat={currentChat} />
                    </>
                )}
            </main>
            {!showFriends && currentChat.type === 'room' && (
                <div className={`chat-members ${membersOpen ? 'chat-members--open' : ''}`}>
                    <MemberList members={members} />
                </div>
            )}
            <ConfirmDialog
                isOpen={leaveOpen}
                title="Rời phòng"
                message={`Bạn sẽ không còn nhận tin nhắn từ phòng "${currentChat.name}" nữa. Muốn quay lại phải tham gia lại.`}
                confirmText="Rời phòng"
                cancelText="Ở lại"
                onConfirm={handleLeaveRoom}
                onCancel={() => setLeaveOpen(false)}
            />
        </div>
    );
}