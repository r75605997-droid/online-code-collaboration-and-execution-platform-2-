import { useCallback, useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';
import {
  Awareness,
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
} from 'y-protocols/awareness';
import { createSocketConnection } from '../services/socket';

export function useCollaborativeEditor({
  roomId,
  user,
  onLanguageSync,
  onSystemNotice,
  onRoomRemoved,
}) {
  const [connected, setConnected] = useState(false);
  const [synced, setSynced] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [myColor, setMyColor] = useState('#7C3AED');

  const docRef = useRef(null);
  const awarenessRef = useRef(null);
  const bindingRef = useRef(null);
  const socketRef = useRef(null);
  const editorRef = useRef(null);
  const styleTagRef = useRef(null);
  const onLanguageSyncRef = useRef(onLanguageSync);
  const onSystemNoticeRef = useRef(onSystemNotice);
  const onRoomRemovedRef = useRef(onRoomRemoved);

  useEffect(() => {
    onLanguageSyncRef.current = onLanguageSync;
    onSystemNoticeRef.current = onSystemNotice;
    onRoomRemovedRef.current = onRoomRemoved;
  }, [onLanguageSync, onSystemNotice, onRoomRemoved]);

  const updateRemoteCursorStyles = useCallback((awareness) => {
    if (!styleTagRef.current) {
      const style = document.createElement('style');
      style.id = 'codesync-yjs-cursors';
      document.head.appendChild(style);
      styleTagRef.current = style;
    }

    const rules = [];
    awareness.getStates().forEach((state, clientId) => {
      if (clientId === awareness.clientID || !state?.user) return;
      const color = state.user.color || '#06B6D4';
      const safeName = String(state.user.name || 'User').replace(/['"\\]/g, '');
      rules.push(`
        .yRemoteSelection-${clientId} {
          background-color: ${color}33 !important;
        }
        .yRemoteSelectionHead-${clientId} {
          border-color: ${color} !important;
        }
        .yRemoteSelectionHead-${clientId}::after {
          content: "${safeName}" !important;
          background-color: ${color} !important;
          color: #ffffff !important;
        }
      `);
    });
    styleTagRef.current.textContent = rules.join('\n');
  }, []);

  useEffect(() => {
    if (!roomId || !user) return undefined;

    const upperRoomId = roomId.toUpperCase();
    const doc = new Y.Doc();
    const awareness = new Awareness(doc);
    docRef.current = doc;
    awarenessRef.current = awareness;

    awareness.setLocalStateField('user', {
      id: String(user._id),
      name: user.fullName || user.username,
      color: myColor,
    });

    const socket = createSocketConnection();
    socketRef.current = socket;

    const handleDocUpdate = (update, origin) => {
      if (origin === 'remote-sync') return;
      if (socket.connected) {
        socket.emit('code-update', {
          roomId: upperRoomId,
          update: Array.from(update),
        });
      }
    };

    const handleAwarenessUpdate = ({ added, updated, removed }, origin) => {
      updateRemoteCursorStyles(awareness);
      if (origin === 'remote-sync') return;
      const changed = added.concat(updated).concat(removed);
      if (changed.length === 0 || !socket.connected) return;
      const encoded = encodeAwarenessUpdate(awareness, changed);
      socket.emit('awareness-update', {
        roomId: upperRoomId,
        update: Array.from(encoded),
      });
    };

    doc.on('update', handleDocUpdate);
    awareness.on('update', handleAwarenessUpdate);

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join-room', { roomId: upperRoomId }, (ack) => {
        if (!ack?.ok) {
          onRoomRemovedRef.current?.(ack?.message || 'Unable to join room');
          return;
        }
        if (ack.color) {
          setMyColor(ack.color);
          awareness.setLocalStateField('user', {
            id: String(user._id),
            name: user.fullName || user.username,
            color: ack.color,
          });
        }
        if (Array.isArray(ack.onlineUsers)) {
          setOnlineUsers(ack.onlineUsers);
        }
        if (ack.language) {
          onLanguageSyncRef.current?.(ack.language);
        }
      });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('code-sync', ({ update, language, reset, changedBy }) => {
      if (Array.isArray(update)) {
        Y.applyUpdate(doc, new Uint8Array(update), 'remote-sync');
      }
      if (language) {
        onLanguageSyncRef.current?.(language);
      }
      if (reset && changedBy) {
        onSystemNoticeRef.current?.(`${changedBy} switched/reset the workspace code`);
      }
      setSynced(true);
    });

    socket.on('code-update', ({ update }) => {
      if (Array.isArray(update)) {
        Y.applyUpdate(doc, new Uint8Array(update), 'remote-sync');
      }
    });

    socket.on('language-changed', ({ language, changedBy }) => {
      if (language) onLanguageSyncRef.current?.(language);
      if (changedBy) onSystemNoticeRef.current?.(`${changedBy} switched language to ${language}`);
    });

    socket.on('awareness-update', ({ update }) => {
      if (Array.isArray(update)) {
        applyAwarenessUpdate(awareness, new Uint8Array(update), 'remote-sync');
      }
    });

    socket.on('participant-update', ({ onlineUsers: updatedUsers }) => {
      if (Array.isArray(updatedUsers)) {
        setOnlineUsers(updatedUsers);
      }
    });

    socket.on('user-joined', ({ user: joinedUser, onlineUsers: updatedUsers }) => {
      if (Array.isArray(updatedUsers)) setOnlineUsers(updatedUsers);
      if (joinedUser && String(joinedUser.userId) !== String(user._id)) {
        onSystemNoticeRef.current?.(`${joinedUser.fullName} joined the session`);
      }
    });

    socket.on('user-left', ({ user: leftUser, onlineUsers: updatedUsers }) => {
      if (Array.isArray(updatedUsers)) setOnlineUsers(updatedUsers);
      if (leftUser && String(leftUser.userId) !== String(user._id)) {
        onSystemNoticeRef.current?.(`${leftUser.fullName} left the session`);
      }
    });

    socket.on('new-message', (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });

    return () => {
      if (bindingRef.current) {
        bindingRef.current.destroy();
        bindingRef.current = null;
      }
      doc.off('update', handleDocUpdate);
      awareness.off('update', handleAwarenessUpdate);
      socket.emit('leave-room', { roomId: upperRoomId });
      socket.disconnect();
      awareness.destroy();
      doc.destroy();
      if (styleTagRef.current) {
        styleTagRef.current.remove();
        styleTagRef.current = null;
      }
    };
  }, [roomId, user?._id, updateRemoteCursorStyles]);

  const bindMonacoEditor = useCallback((editor) => {
    editorRef.current = editor;
    if (!docRef.current || !awarenessRef.current) return;

    if (bindingRef.current) {
      bindingRef.current.destroy();
      bindingRef.current = null;
    }

    const yText = docRef.current.getText('monaco');
    const model = editor.getModel();
    if (!model) return;

    bindingRef.current = new MonacoBinding(
      yText,
      model,
      new Set([editor]),
      awarenessRef.current
    );
  }, []);

  const getCode = useCallback(() => {
    if (docRef.current) {
      return docRef.current.getText('monaco').toString();
    }
    return editorRef.current?.getValue() || '';
  }, []);

  const replaceCode = useCallback((newCode) => {
    if (!docRef.current) return;
    const yText = docRef.current.getText('monaco');
    docRef.current.transact(() => {
      yText.delete(0, yText.length);
      yText.insert(0, newCode);
    });
  }, []);

  const changeLanguage = useCallback(
    (newLanguage, resetToStarter = true) => {
      if (!socketRef.current) return;
      socketRef.current.emit('language-change', {
        roomId: roomId.toUpperCase(),
        language: newLanguage,
        resetToStarter,
      });
    },
    [roomId]
  );

  const resetToStarterCode = useCallback(() => {
    if (!socketRef.current) return;
    socketRef.current.emit('reset-code', {
      roomId: roomId.toUpperCase(),
    });
  }, [roomId]);

  const sendChatMessage = useCallback(
    (messageText) =>
      new Promise((resolve, reject) => {
        if (!socketRef.current) {
          reject(new Error('Not connected to chat'));
          return;
        }
        socketRef.current.emit(
          'chat-message',
          { roomId: roomId.toUpperCase(), message: messageText },
          (ack) => {
            if (ack?.ok) resolve(ack.message);
            else reject(new Error(ack?.message || 'Failed to send message'));
          }
        );
      }),
    [roomId]
  );

  return {
    connected,
    synced,
    onlineUsers,
    messages,
    setMessages,
    bindMonacoEditor,
    getCode,
    replaceCode,
    changeLanguage,
    resetToStarterCode,
    sendChatMessage,
  };
}
