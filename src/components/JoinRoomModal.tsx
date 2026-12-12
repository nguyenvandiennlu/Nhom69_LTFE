import { useState, useEffect, useRef } from 'react';
import { Hash, X } from 'lucide-react';
import { useWS } from '../contexts/WebSocketContext';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { addChat, setCurrentChat } from '../store/chatSlice';
import { normalizeRoomName } from '../services/messageUtils';

const LINE = '1px solid rgba(0, 0, 0, 0.3)';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSwitchToCreate: () => void;
}

export default function JoinRoomModal({ isOpen, onClose, onSwitchToCreate }: Props) {
    const [roomName, setRoomName] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isSubmittingRef = useRef(false);
    const sentNameRef = useRef('');

    const dispatch = useAppDispatch();
    const chats = useAppSelector((state) => state.chat.chats);
    const { status, sendEvent, lastMessage } = useWS();

    const handleClose = () => {
        if (isSubmittingRef.current) return;
        onClose();
    };

    // mở modal -> xóa data cũ
    useEffect(() => {
        if (isOpen) {
            setRoomName('');
            setErrorMessage('');
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            sentNameRef.current = '';
        }
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isSubmittingRef.current) {
                onClose();
            }
        };
        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    // JOIN_ROOM từ server
    useEffect(() => {
        if (!isSubmittingRef.current || lastMessage?.event !== 'JOIN_ROOM') return;

        if (lastMessage.status === 'success') {
            const room = lastMessage.data as { name?: string };
            const name = room.name ?? sentNameRef.current;
            isSubmittingRef.current = false;
            setIsSubmitting(false);
            dispatch(addChat({ name, type: 'room' }));
            dispatch(setCurrentChat({ name, type: 'room' }));
            onClose();
        } else {
            isSubmittingRef.current = false;
            setIsSubmitting(false);
            setErrorMessage('Kênh không tồn tại.');
        }
    }, [lastMessage, dispatch, onClose]);

    useEffect(() => {
        if (!isSubmitting) return;
        const timer = setTimeout(() => {
            if (!isSubmittingRef.current) return;
            isSubmittingRef.current = false;
            setIsSubmitting(false);
            setErrorMessage('Máy chủ không phản hồi, vui lòng thử lại sau.');
        }, 10000);
        return () => clearTimeout(timer);
    }, [isSubmitting]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        const trimmed = normalizeRoomName(roomName);
        if (!trimmed) {
            setErrorMessage('Tên kênh không được để trống.');
            return;
        }

        const joined = chats.find((c) => c.type === 'room' && c.name === trimmed);
        if (joined) {
            dispatch(setCurrentChat(joined));
            onClose();
            return;
        }

        if (status !== 'open') {
            setErrorMessage('Chưa kết nối được tới máy chủ.');
            return;
        }

        setErrorMessage('');
        setIsSubmitting(true);
        isSubmittingRef.current = true;
        sentNameRef.current = trimmed;
        sendEvent('JOIN_ROOM', { name: trimmed });
    };

    return (
        <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.7)', zIndex: 1050 }}
            onClick={handleClose}
        >
            <div
                className="rounded-3 overflow-hidden"
                style={{
                    width: '440px',
                    maxWidth: '90vw',
                    backgroundColor: '#313338',
                    color: '#dbdee1',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)'
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="d-flex" style={{ height: '56px', borderBottom: LINE }}>
                    <button
                        type="button"
                        className="btn btn-link p-0 rounded-0 fw-bold text-decoration-none text-nowrap"
                        style={{ flex: 1, fontSize: '1.1rem', color: '#949ba4', borderRight: LINE }}
                        onClick={onSwitchToCreate}
                        disabled={isSubmitting}
                    >
                        Tạo kênh
                    </button>
                    <div
                        className="d-flex align-items-center justify-content-center fw-bold text-white text-nowrap"
                        style={{ flex: 1, fontSize: '1.1rem', borderRight: LINE, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
                    >
                        Tham gia kênh
                    </div>
                    <button
                        type="button"
                        className="btn btn-link text-secondary p-0 rounded-0 text-decoration-none d-flex align-items-center justify-content-center"
                        style={{ width: '56px', flexShrink: 0 }}
                        onClick={handleClose}
                        disabled={isSubmitting}
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="p-3">
                        <label className="d-block text-uppercase fw-bold mb-2" style={{ fontSize: '12px', color: '#b5bac1' }}>
                            Tên kênh
                        </label>
                        <div
                            className="d-flex align-items-center rounded-2 px-2"
                            style={{ backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)' }}
                        >
                            <Hash size={18} className="text-secondary me-2" />
                            <input
                                type="text"
                                className="form-control bg-transparent border-0 text-white shadow-none px-0"
                                placeholder="nhập tên kênh"
                                autoFocus
                                value={roomName}
                                disabled={isSubmitting}
                                onChange={(e) => {
                                    setRoomName(e.target.value);
                                    setErrorMessage('');
                                }}
                            />
                        </div>

                        {errorMessage && (
                            <div className="text-danger mt-2 fw-medium" style={{ fontSize: '13px' }}>
                                {errorMessage}
                            </div>
                        )}
                    </div>

                    <div
                        className="d-flex align-items-center justify-content-end gap-2 p-3"
                        style={{ backgroundColor: '#2b2d31' }}
                    >
                        <button
                            type="button"
                            className="btn btn-link text-white text-decoration-none px-3"
                            onClick={handleClose}
                            disabled={isSubmitting}
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary px-4 fw-medium"
                            style={{ backgroundColor: '#5865f2', borderColor: '#5865f2' }}
                            disabled={!roomName.trim() || isSubmitting}
                        >
                            {isSubmitting ? 'Đang tham gia...' : 'Tham gia'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}