import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, User } from 'lucide-react';
import { Socket } from 'socket.io-client';

interface Comment {
  id: string;
  content: string;
  username: string;
  avatar?: string;
  timestamp: string;
}

interface CommentSectionProps {
  trackId: string;
  userId: string;
  username: string;
  socket: Socket | null;
}

export const CommentSection: React.FC<CommentSectionProps> = ({ trackId, userId, username, socket }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    fetch(`/api/community/tracks/${trackId}/comments`)
      .then(res => res.json())
      .then(data => setComments(data));

    if (socket) {
      socket.on('comment:new', ({ trackId: incomingTrackId, comment }) => {
        if (incomingTrackId === trackId) {
          setComments(prev => [...prev, comment]);
        }
      });
    }

    return () => {
      socket?.off('comment:new');
    };
  }, [trackId, socket]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    socket?.emit('comment:post', {
      trackId,
      userId,
      username,
      content: newComment
    });
    setNewComment('');
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
        <AnimatePresence mode="popLayout">
          {comments.map((comment) => (
            <motion.div
              key={comment.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex gap-3"
            >
              <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center border border-white/10 flex-shrink-0">
                {comment.avatar ? (
                  <img src={comment.avatar} alt={comment.username} className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <User className="w-4 h-4 text-white/40" />
                )}
              </div>
              <div className="flex-1 p-2 bg-white/5 rounded-lg border border-white/5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-orange-500">{comment.username}</span>
                  <span className="text-[10px] text-white/20">
                    {new Date(comment.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-white/80">{comment.content}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <form onSubmit={handleSubmit} className="relative">
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-4 pr-10 text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-orange-500/50 transition-all"
        />
        <button
          type="submit"
          disabled={!newComment.trim()}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-orange-500 hover:text-orange-400 disabled:opacity-50 transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
