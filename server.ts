import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database("community.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    avatar TEXT
  );

  CREATE TABLE IF NOT EXISTS tracks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    user_id TEXT NOT NULL,
    likes INTEGER DEFAULT 0,
    genre TEXT,
    bpm INTEGER,
    key TEXT,
    mood TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    track_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(track_id) REFERENCES tracks(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS track_likes (
    user_id TEXT,
    track_id TEXT,
    PRIMARY KEY(user_id, track_id)
  );
`);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/community/tracks", (req, res) => {
    const userId = req.query.userId;
    const tracks = db.prepare(`
      SELECT t.*, u.username, u.avatar,
      (SELECT COUNT(*) FROM comments WHERE track_id = t.id) as comment_count,
      (SELECT COUNT(*) FROM track_likes WHERE track_id = t.id AND user_id = ?) as is_liked
      FROM tracks t
      JOIN users u ON t.user_id = u.id
      ORDER BY t.timestamp DESC
    `).all(userId);
    res.json(tracks);
  });

  app.post("/api/community/share", async (req, res) => {
    const { id, title, url, userId, username, genre, discordWebhook, bpm, key, mood } = req.body;
    
    // Ensure user exists
    const userExists = db.prepare("SELECT id FROM users WHERE id = ?").get(userId);
    if (!userExists) {
      db.prepare("INSERT INTO users (id, username) VALUES (?, ?)").run(userId, username);
    }

    db.prepare("INSERT INTO tracks (id, title, url, user_id, genre, bpm, key, mood) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(id, title, url, userId, genre, bpm, key, mood);
    
    const track = db.prepare(`
      SELECT t.*, u.username, u.avatar 
      FROM tracks t 
      JOIN users u ON t.user_id = u.id 
      WHERE t.id = ?
    `).get(id);
    
    io.emit("track:shared", track);

    // Discord Webhook Notification
    if (discordWebhook && discordWebhook.startsWith('https://discord.com/api/webhooks/')) {
      try {
        await fetch(discordWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: `🎵 **New Track Shared!**`,
            embeds: [{
              title: title,
              description: `A new **${genre}** masterpiece by **${username}** is now available on Stanshop G-star!`,
              url: url,
              color: 0xF97316, // Orange
              fields: [
                { name: 'Artist', value: username, inline: true },
                { name: 'Genre', value: genre, inline: true }
              ],
              footer: { text: 'Stanshop G-star Community' },
              timestamp: new Date().toISOString()
            }]
          })
        });
      } catch (e) {
        console.error("Failed to send Discord webhook:", e);
      }
    }

    res.json({ success: true, track });
  });

  app.get("/api/community/tracks/:trackId/comments", (req, res) => {
    const comments = db.prepare(`
      SELECT c.*, u.username, u.avatar
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.track_id = ?
      ORDER BY c.timestamp ASC
    `).all(req.params.trackId);
    res.json(comments);
  });

  // Socket.io Logic
  io.on("connection", (socket) => {
    socket.on("like:track", ({ trackId, userId }) => {
      try {
        const alreadyLiked = db.prepare("SELECT 1 FROM track_likes WHERE user_id = ? AND track_id = ?").get(userId, trackId);
        
        if (alreadyLiked) {
          db.prepare("DELETE FROM track_likes WHERE user_id = ? AND track_id = ?").run(userId, trackId);
          db.prepare("UPDATE tracks SET likes = likes - 1 WHERE id = ?").run(trackId);
        } else {
          db.prepare("INSERT INTO track_likes (user_id, track_id) VALUES (?, ?)").run(userId, trackId);
          db.prepare("UPDATE tracks SET likes = likes + 1 WHERE id = ?").run(trackId);
        }

        const track = db.prepare("SELECT id, likes FROM tracks WHERE id = ?").get(trackId) as { id: string, likes: number };
        // Broadcast to everyone EXCEPT the sender to avoid double optimistic update
        socket.broadcast.emit("track:liked", { trackId, likes: track.likes });
        // Send back to sender just the confirmed count (optional, but good for sync)
        socket.emit("track:liked", { trackId, likes: track.likes });
      } catch (e) {
        console.error(e);
      }
    });

    socket.on("comment:post", ({ trackId, userId, content, username }) => {
      const id = Math.random().toString(36).substr(2, 9);
      
      // Ensure user exists
      const userExists = db.prepare("SELECT id FROM users WHERE id = ?").get(userId);
      if (!userExists) {
        db.prepare("INSERT INTO users (id, username) VALUES (?, ?)").run(userId, username);
      }

      db.prepare("INSERT INTO comments (id, track_id, user_id, content) VALUES (?, ?, ?, ?)").run(id, trackId, userId, content);
      
      const comment = db.prepare(`
        SELECT c.*, u.username, u.avatar
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.id = ?
      `).get(id);
      
      io.emit("comment:new", { trackId, comment });
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
