import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import { useMessages } from '../context/MessagesContext';
import ChatBox from './ChatBox';
import { useAuth } from '../context/AuthContext';

const MessagesBox = () => {
  const { messages, dispatch } = useMessages();
  const { user } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [userNames, setUserNames] = useState({});


  // On mount, fetch all chat partners for the logged-in user (owner)
  useEffect(() => {
    async function fetchPartnersAndConversations() {
      if (!user?._id) return;
      try {
        // Fetch all chat partners for this user
        const { data: partners } = await api.get(`/chat/partners?userId=${user._id}`);
        const names = {};
        for (const partnerId of partners) {
          // Fetch user name from backend
          try {
            const { data: userData } = await api.get(`/users/${partnerId}`);
            names[partnerId] = userData.name || userData.username || partnerId;
          } catch {
            names[partnerId] = partnerId;
          }
          // Fetch conversation with each partner
          const { data: conv } = await api.get(`/chat/messages?userA=${user._id}&userB=${partnerId}`);
          const formatted = conv.map(msg => ({
            message: msg.text,
            fromUserId: msg.sender,
            incoming: msg.sender !== user._id
          }));
          // Dispatch to context
          dispatch({ type: 'LOAD_CONVERSATION', payload: { userId: partnerId, messages: formatted } });
        }
        setUserNames(names);
      } catch {
        // Optionally handle error
      }
    }
    fetchPartnersAndConversations();
    // Only run on mount or user change
  }, [user, dispatch]);

  const userList = Object.keys(messages).filter(id => id !== user._id);

  return (
    <div style={{ position: 'absolute', top: 60, right: 20, background: '#fff', border: '1px solid #ccc', borderRadius: 8, width: 320, zIndex: 1000 }}>
      <h3 style={{ padding: 8, borderBottom: '1px solid #eee' }}>Messages</h3>
      <div style={{ maxHeight: 200, overflowY: 'auto', borderBottom: '1px solid #eee' }}>
        {userList.length === 0 && <div style={{ padding: 8 }}>No messages yet.</div>}
        {userList.map(id => (
          <div key={id} style={{ padding: 8, cursor: 'pointer', background: selectedUserId === id ? '#f0f8ff' : 'transparent' }} onClick={() => setSelectedUserId(id)}>
            {userNames[id] || id}
          </div>
        ))}
      </div>
      {selectedUserId && (
        <div style={{ padding: 8 }}>
          {/* Remount ChatBox when selectedUserId changes to reset its state */}
          <ChatBox key={selectedUserId} toUserId={selectedUserId} />
        </div>
      )}
    </div>
  );
};

export default MessagesBox;
