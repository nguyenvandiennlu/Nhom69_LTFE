import { useState, useRef } from 'react';
import { Send, Paperclip } from 'lucide-react';
import EmojiPickerButton from './EmojiPickerButton';
import type { CurrentChat } from '../types/message';
import { useAppDispatch } from '../store/hooks';
import { showToast } from '../store/uiSlice';

interface Props {
    onSend: (text: string) => boolean | void;
    currentChat: CurrentChat;
}

export default function ChatInput({ onSend, currentChat }: Props) {
    const [text, setText] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const dispatch = useAppDispatch();

    const handleSend = () => {
        if (!text.trim()) return;
        const sent = onSend(text);
        if (sent !== false) {
            setText('');
        }
    };

    const handleSelectEmoji = (emoji: string) => {
        setText((prev) => prev + emoji);
        textareaRef.current?.focus();
    };

    const fileRef = useRef<HTMLInputElement>(null);
    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) {
            dispatch(showToast('File quá lớn, tối đa 10MB'));
            e.target.value = '';
            return;
        }
        const name = file.name.toLowerCase();
        if (name.endsWith('.exe') || name.endsWith('.bat') || name.endsWith('.msi') || name.endsWith('.js')) {
            dispatch(showToast('Loại file này không được phép gửi'));
            e.target.value = '';
            return;
        }


        const form = new FormData();
        form.append('file', file);
        form.append('upload_preset', 'appchat');

        fetch('https://api.cloudinary.com/v1_1/w99ceyxk/upload', {
            method: 'POST',
            body: form
        })
            .then(res => res.json())
            .then(data => {
                if (file.type.startsWith('image/')) {
                    onSend(`[img]${data.secure_url}`);
                } else {
                    onSend(`[file]${data.secure_url}|${file.name}`);
                }

                e.target.value = '';
            });
    };

    return (
        <div className="chat-input px-3 pb-3">
            <div className="chat-input__bar d-flex align-items-center gap-2">
                <textarea
                    ref={textareaRef}
                    className="chat-input__field flex-grow-1"
                    rows={1}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                        }
                    }}
                    placeholder={`Nhắn ${currentChat.type === 'room' ? '#' : '@'}${currentChat.name}`}
                />
                <EmojiPickerButton onSelectEmoji={handleSelectEmoji} />
                <input ref={fileRef} type="file" hidden onChange={handleFile} />
                <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
                    <Paperclip size={18} />
                </button>
                <button 
                    type="button"
                    className="btn btn-primary btn-sm d-flex align-items-center gap-1" 
                    onClick={handleSend} 
                    disabled={!text.trim()}
                >
                    <Send size={15} />
                    <span>Gửi</span>
                </button>
            </div>
        </div>
    );
}
