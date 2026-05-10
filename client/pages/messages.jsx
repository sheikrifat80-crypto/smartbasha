import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import { initializeSocket, getSocket, disconnectSocket } from '../utils/socket';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Messages() {
  const router = useRouter();
  const { listingId } = router.query;
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [typing, setTyping] = useState(false);
  const [activeUsers, setActiveUsers] = useState(0);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  // Initialize Socket.io
  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const socket = initializeSocket(token);

    // Listen for active users
    socket.on('active-users', (count) => {
      setActiveUsers(count);
    });

    // Listen for new messages
    socket.on('new-message', (message) => {
      if (selectedChat && message.chat === selectedChat._id) {
        setMessages((prev) => [...prev, message]);
      }
    });

    // Listen for typing indicator
    socket.on('user-typing', (data) => {
      if (data.userId !== localStorage.getItem('userId')) {
        setTyping(true);
      }
    });

    // Listen for stop typing
    socket.on('user-stop-typing', (data) => {
      setTyping(false);
    });

    return () => {
      // Don't disconnect on component unmount - keep connection alive
    };
  }, [token, router, selectedChat]);

  // Auto scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch chats
  useEffect(() => {
    const fetchChats = async () => {
      if (!token) return;

      try {
        const response = await axios.get(`${API_URL}/chats/my-chats`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.data.success) {
          setChats(response.data.data);

          // If listingId is provided, find or create chat for that listing
          if (listingId && !selectedChat) {
            const chatForListing = response.data.data.find(
              (chat) => chat.listing?._id === listingId
            );
            if (chatForListing) {
              setSelectedChat(chatForListing);
            }
          } else if (response.data.data.length > 0 && !selectedChat) {
            // Select first chat by default
            setSelectedChat(response.data.data[0]);
          }
        }
      } catch (error) {
        console.error('Error fetching chats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchChats();
  }, [token, listingId]);

  // Fetch messages for selected chat
  useEffect(() => {
    const fetchMessages = async () => {
      if (!selectedChat || !token) return;

      try {
        const response = await axios.get(
          `${API_URL}/chats/${selectedChat._id}/messages`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data.success) {
          setMessages(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching messages:', error);
      }
    };

    fetchMessages();
  }, [selectedChat, token]);

  // Join chat room via socket
  useEffect(() => {
    if (selectedChat) {
      const socket = getSocket();
      if (socket) {
        socket.emit('join-chat', { chatId: selectedChat._id });

        // Mark chat as read
        axios.post(
          `${API_URL}/chats/${selectedChat._id}/mark-read`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        ).catch((error) => console.error('Error marking chat as read:', error));
      }
    }
  }, [selectedChat, token]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedChat || !token) return;

    setSendingMessage(true);

    try {
      const response = await axios.post(
        `${API_URL}/chats/${selectedChat._id}/send`,
        {
          content: messageText,
          messageType: 'text',
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        const socket = getSocket();
        if (socket) {
          socket.emit('send-message', {
            chatId: selectedChat._id,
            content: messageText,
            messageType: 'text',
          });
        }

        setMessageText('');

        // Emit stop typing
        socket.emit('stop-typing', { chatId: selectedChat._id });
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleTyping = (e) => {
    setMessageText(e.target.value);

    const socket = getSocket();
    if (socket && selectedChat) {
      socket.emit('typing', { chatId: selectedChat._id });

      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Set new timeout to emit stop typing
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop-typing', { chatId: selectedChat._id });
      }, 3000);
    }
  };

  const handleCreateNewChat = async () => {
    // Redirect to listings to start a new conversation
    router.push('/listings');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading messages...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen">
      <div className="max-w-6xl mx-auto h-screen flex flex-col">
        {/* Header */}
        <div className="bg-white border-b p-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">💬 Messages</h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              👥 {activeUsers} active users
            </span>
            <button
              onClick={handleCreateNewChat}
              className="btn-primary"
            >
              ➕ New Chat
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Chat List */}
          <div className="w-full md:w-80 bg-white border-r overflow-y-auto">
            {chats.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                <p className="mb-4">No conversations yet 😔</p>
                <button
                  onClick={handleCreateNewChat}
                  className="btn-primary"
                >
                  Start Messaging
                </button>
              </div>
            ) : (
              <div className="divide-y">
                {chats.map((chat) => (
                  <button
                    key={chat._id}
                    onClick={() => setSelectedChat(chat)}
                    className={`w-full text-left p-4 hover:bg-gray-50 transition border-l-4 ${
                      selectedChat?._id === chat._id
                        ? 'border-primary bg-primary/5'
                        : 'border-transparent'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-sm">
                          {chat.participants
                            ?.find(
                              (p) =>
                                p._id !== localStorage.getItem('userId')
                            )
                            ?.name || 'Unknown User'}
                        </p>
                        {chat.listing && (
                          <p className="text-xs text-gray-500">
                            📍 {chat.listing.title}
                          </p>
                        )}
                      </div>
                      {unreadCounts[chat._id] > 0 && (
                        <span className="bg-primary text-white text-xs rounded-full px-2 py-1">
                          {unreadCounts[chat._id]}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-gray-600 line-clamp-1">
                      {chat.lastMessage || 'No messages yet'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {chat.lastMessageTime
                        ? new Date(chat.lastMessageTime).toLocaleTimeString()
                        : ''}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Chat Area */}
          {selectedChat ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Chat Header */}
              <div className="bg-white border-b p-4 flex justify-between items-center">
                <div>
                  <h2 className="font-bold text-lg">
                    {selectedChat.participants
                      ?.find(
                        (p) => p._id !== localStorage.getItem('userId')
                      )
                      ?.name || 'User'}
                  </h2>
                  {selectedChat.listing && (
                    <p className="text-sm text-gray-600">
                      📍 {selectedChat.listing.title}
                    </p>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                {messages.map((message) => {
                  const isOwn =
                    message.sender._id === localStorage.getItem('userId');

                  return (
                    <div
                      key={message._id}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          isOwn
                            ? 'bg-primary text-white'
                            : 'bg-white text-gray-900 border border-gray-200'
                        }`}
                      >
                        {!isOwn && (
                          <p className="text-xs font-bold mb-1 opacity-75">
                            {message.sender.name}
                          </p>
                        )}

                        <p className="text-sm break-words">
                          {message.content}
                        </p>

                        {message.isEdited && (
                          <p className="text-xs opacity-75 mt-1">
                            (edited)
                          </p>
                        )}

                        <p className="text-xs opacity-75 mt-1">
                          {new Date(message.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {typing && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-gray-200 px-4 py-2 rounded-lg">
                      <p className="text-sm text-gray-600">
                        ✏️ Typing...
                      </p>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="bg-white border-t p-4">
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={handleTyping}
                    placeholder="Type a message..."
                    className="input flex-1"
                  />
                  <button
                    type="submit"
                    disabled={sendingMessage || !messageText.trim()}
                    className="btn-primary disabled:opacity-50"
                  >
                    {sendingMessage ? '⏳' : '📤'}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <p className="text-2xl mb-4">Select a chat to start messaging 💬</p>
                <button
                  onClick={handleCreateNewChat}
                  className="btn-primary"
                >
                  Browse Listings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}