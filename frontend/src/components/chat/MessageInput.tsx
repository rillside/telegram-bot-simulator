import React, { useRef, useState } from 'react';
import { Send, Paperclip, X, FileText, Film } from 'lucide-react';
import { ReplyKeyboard } from '../messages/ReplyKeyboard';
import { ReplyKeyboardMarkup } from '../../types';

type MediaType = 'photo' | 'video' | 'document';

interface Props {
  onSendMessage: (text: string) => void;
  onSendMedia: (file: File, mediaType: MediaType, caption?: string) => void;
  replyMarkup?: ReplyKeyboardMarkup | null;
  placeholder?: string;
  disabled?: boolean;
}

const detectMediaType = (file: File): MediaType => {
  if (file.type.startsWith('image/')) return 'photo';
  if (file.type.startsWith('video/')) return 'video';
  return 'document';
};

export const MessageInput: React.FC<Props> = ({
  onSendMessage,
  onSendMedia,
  replyMarkup,
  placeholder = 'Написать сообщение...',
  disabled = false,
}) => {
  const [text, setText] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clearAttachment = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    const mediaType = detectMediaType(file);
    if (mediaType === 'photo' || mediaType === 'video') {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleSend = () => {
    if (disabled) return;

    if (pendingFile) {
      const mediaType = detectMediaType(pendingFile);
      onSendMedia(pendingFile, mediaType, text.trim() || undefined);
      setText('');
      clearAttachment();
      return;
    }

    if (!text.trim()) return;
    onSendMessage(text.trim());
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const customPlaceholder =
    replyMarkup && replyMarkup.input_field_placeholder
      ? replyMarkup.input_field_placeholder
      : placeholder;

  const canSend = !disabled && (!!pendingFile || !!text.trim());

  return (
    <div className="bg-tg-sidebar border-t border-tg-border flex flex-col flex-shrink-0">
      {/* Reply Keyboard if active */}
      {replyMarkup && (
        <ReplyKeyboard
          markup={replyMarkup}
          onButtonClick={(btnText) => onSendMessage(btnText)}
        />
      )}

      {/* Attachment preview */}
      {pendingFile && (
        <div className="px-3 pt-3 flex items-start">
          <div className="relative flex items-center gap-2.5 p-2 pr-3 rounded-lg bg-slate-900 border border-tg-border max-w-xs">
            {previewUrl && pendingFile.type.startsWith('image/') && (
              <img src={previewUrl} alt="preview" className="w-12 h-12 rounded object-cover flex-shrink-0" />
            )}
            {previewUrl && pendingFile.type.startsWith('video/') && (
              <div className="w-12 h-12 rounded bg-black/40 flex items-center justify-center flex-shrink-0">
                <Film className="w-5 h-5 text-tg-accent" />
              </div>
            )}
            {!previewUrl && (
              <div className="w-12 h-12 rounded bg-black/40 flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5 text-tg-accent" />
              </div>
            )}
            <span className="text-xs text-tg-text truncate max-w-[9rem]">{pendingFile.name}</span>
            <button
              onClick={clearAttachment}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-700 hover:bg-slate-600 flex items-center justify-center text-white"
              title="Убрать вложение"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Input row */}
      <div className="p-3 flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*,.pdf,.doc,.docx,.zip,.txt"
          className="hidden"
          onChange={handleFileChange}
          disabled={disabled}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          className="w-11 h-11 rounded-xl bg-slate-900 border border-tg-border hover:border-tg-accent text-tg-textMuted hover:text-tg-accent flex items-center justify-center transition-colors disabled:opacity-40 flex-shrink-0"
          title="Прикрепить фото, видео или файл"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={pendingFile ? 'Добавить подпись...' : customPlaceholder}
          disabled={disabled}
          className="flex-1 max-h-32 min-h-[42px] bg-slate-900 border border-tg-border rounded-xl px-4 py-2.5 text-sm text-tg-text placeholder-tg-textMuted focus:outline-none focus:border-tg-accent resize-none transition-colors"
        />

        <button
          onClick={handleSend}
          disabled={!canSend}
          className="w-11 h-11 rounded-xl bg-tg-accent hover:bg-sky-400 active:bg-sky-500 text-slate-900 flex items-center justify-center transition-all disabled:opacity-40 disabled:hover:bg-tg-accent shadow flex-shrink-0"
          title="Отправить (Enter)"
        >
          <Send className="w-5 h-5 ml-0.5" />
        </button>
      </div>
    </div>
  );
};
