import { useState } from "react";
import { Hash, Users, ChevronRight, Plus } from "lucide-react";
import type { CurrentChat } from '../types/message';
import UserProfileBar from "./UserProfileBar";
import CreateRoomModal from "./CreateRoomModal";
import JoinRoomModal from "./JoinRoomModal";
import '../styles/sidebar.scss';

interface Props {
    currentChat: CurrentChat;
    chats: CurrentChat[];
    onSelectChat: (chat: CurrentChat) => void;
    showFriends: boolean;
    onShowFriends: () => void;
    onlineMap: Record<string, boolean>;
}

export default function Sidebar({ currentChat, chats, onSelectChat, showFriends, onShowFriends,onlineMap }: Props) {
    const [isOpen, setIsOpen] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);

    const rooms = chats.filter((c) => c.type === 'room');
    const people = chats.filter((c) => c.type === 'people');

    return (
        <aside className="sidebar">
            <div className="sidebar__header">
                <div className={showFriends ? 'sidebar__friends sidebar__friends--active' : 'sidebar__friends'} onClick={onShowFriends}>
                    <Users size={20} />
                    <span>Bạn bè</span>
                </div>
            </div>
            <div className="sidebar__content">
                <div className="titleSidebar titleSidebar--click" onClick={() => setIsOpen(!isOpen)}>
                    <span className="titleSidebar__label">
                        <ChevronRight size={14} strokeWidth={4} className={isOpen ? 'titleSidebar__arrow titleSidebar__arrow--open' : 'titleSidebar__arrow'} />
                        Kênh trò chuyện
                    </span>
                    <span
                        className="addRoom"
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsCreateModalOpen(true);
                        }}
                        title="Thêm kênh trò chuyện"
                    >
                        <Plus size={20} />
                    </span>
                </div>
                {isOpen && rooms.map(room => (
                    <div
                        key={room.name}
                        className={!showFriends && currentChat.type === 'room' && currentChat.name === room.name ? 'room roomActive' : 'room'}
                        onClick={() => onSelectChat(room)}
                    >
                        <Hash size={16} />
                        <span>{room.name}</span>
                    </div>
                ))}

                <div className="titleSidebar">Tin nhắn riêng - {people.length}</div>
                {people.map(person => (
                    <div
                        key={person.name}
                        className={!showFriends && currentChat.type === 'people' && currentChat.name === person.name ? 'user userActive' : 'user'}
                        onClick={() => onSelectChat(person)}
                    >
                        <span className={onlineMap[person.name] ? 'dotSidebar' : 'dotSidebar dotSidebar--offline'}></span>
                        <span>{person.name}</span>
                    </div>
                ))}
            </div>

            <UserProfileBar />

            <CreateRoomModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSwitchToJoin={() => {
                    setIsCreateModalOpen(false);
                    setIsJoinModalOpen(true);
                }}
            />

            <JoinRoomModal
                isOpen={isJoinModalOpen}
                onClose={() => setIsJoinModalOpen(false)}
                onSwitchToCreate={() => {
                    setIsJoinModalOpen(false);
                    setIsCreateModalOpen(true);
                }}
            />
        </aside>
    );
}