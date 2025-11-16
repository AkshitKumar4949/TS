import React, { useState, useContext, useEffect } from 'react';
import { SocketContext } from '../context/SocketContext';
import { AuthContext } from '../context/AuthContext';
import { useMessages } from '../context/MessagesContext';
import api from '../api/axiosConfig';

const ChatBox = ({ toUserId, isOwner }) => {
  const socket = useContext(SocketContext);
  const { user } = useContext(AuthContext);
  const { messages, dispatch } = useMessages();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [chatPartnerId, setChatPartnerId] = useState(toUserId);

  // Use global messages context for chat history
  const conversationMessages = messages[chatPartnerId] || [];

  useEffect(() => {
    if (!socket) {
      setError('Chat is unavailable. Please make sure you are logged in and connected.');
      return;
    }
    setError('');
    const handleReceiveMessage = (data) => {
      if (isOwner && data.fromUserId) {
        setChatPartnerId(data.fromUserId); // Owner replies to last user who messaged
      }
    };
    socket.on('receive_message', handleReceiveMessage);
    return () => {
      socket.off('receive_message', handleReceiveMessage);
    };
  }, [socket, isOwner]);

  useEffect(() => {
    // Fetch chat history from backend when chatPartnerId changes
    async function fetchMessages() {
      if (user && chatPartnerId) {
        try {
          const { data } = await api.get(`/chat/messages?userA=${user._id}&userB=${chatPartnerId}`);
          // Format messages for local state
          const formatted = data.map(msg => ({
            message: msg.text,
            fromUserId: msg.sender,
            incoming: msg.sender !== user._id
          }));
          dispatch({ type: 'LOAD_CONVERSATION', payload: { userId: chatPartnerId, messages: formatted } });
        } catch (err) {
          console.log(err)
        }
      }
    }
    fetchMessages();
  }, [chatPartnerId, user, dispatch]);

  const sendMessage = async () => {
    if (!socket) {
      setError('Socket not connected.');
      return;
    }
    if (!user) {
      setError('You must be logged in to send messages.');
      return;
    }
    if (message.trim()) {
      socket.emit('send_message', {
        toUserId: chatPartnerId,
        message,
        fromUserId: user._id,
      });
      dispatch({ type: 'SEND_MESSAGE', payload: { toUserId: chatPartnerId, message, fromUserId: user._id } });
      // Save to backend
      try {
        await api.post('/chat/message', {
          sender: user._id,
          receiver: chatPartnerId,
          text: message
        });
      } catch (err) {
        console.log(err)
      }
      setMessage('');
      setError('');
    }
  };

  return (
    <div style={{ border: '1px solid #ccc', padding: 16, borderRadius: 8 }}>
      <div style={{ maxHeight: 200, overflowY: 'auto', marginBottom: 8 }}>
        {conversationMessages.map((msg, idx) => (
          <div key={idx} style={{ textAlign: msg.incoming ? 'left' : 'right', marginBottom: 4 }}>
            <span style={{ background: msg.incoming ? '#eee' : '#cce5ff', padding: 4, borderRadius: 4 }}>
              {msg.message}
            </span>
          </div>
        ))}
      </div>
      {error && <div style={{ color: 'red', marginBottom: 8 }}>{error}</div>}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type a message..."
          style={{ width: '80%' }}
          disabled={!socket || !user}
        />
        <button onClick={sendMessage} style={{ padding: '8px 16px', background: '#007bff', color: '#fff', border: 'none', borderRadius: 4 }} disabled={!socket || !user || !message.trim()}>
          Send
        </button>
      </div>
      {isOwner && chatPartnerId && (
        <div style={{ marginTop: 8, fontSize: 12, color: '#555' }}>
          Replying to user: {chatPartnerId}
        </div>
      )}
    </div>
  );
};

export default ChatBox;
