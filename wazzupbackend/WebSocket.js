const { Server } = require("socket.io");
const moment = require("moment");
const { getModels } = require("./config/multidb");

let io;

const rooms = {}; // Store rooms with roomId as key and room details as value

module.exports = {
  init: (server) => {
    io = new Server(server, {
      cors: {
        origin: "*", // Change this if you want to restrict access
        methods: ["GET", "POST"],
      },
    });

    io.use((socket, next) => {
      // Get dbType from handshake query
      const dbType = socket.handshake.query.dbType;
      socket.dbType = dbType;
      console.log(`Socket connected with dbType: ${dbType}`);
      next();
    });

    io.on("connection", (socket) => {
      console.log(`New client connected: ${socket.id} (dbType: ${socket.dbType})`);
if (socket.dbType) {
    socket.join(socket.dbType);
    console.log(`${socket.id} joined DB room ${socket.dbType}`);
}
      // 🔥 WhatsApp Messaging Events
      socket.on("joinRoom", ({ roomId }) => {
        socket.join(roomId);
        console.log(`User ${socket.id} joined room ${roomId}`);
      });

      socket.on("leaveRoom", ({ roomId }) => {
        socket.leave(roomId);
        console.log(`User ${socket.id} left room ${roomId}`);
      });

      // 🔥 Handle sending messages
      socket.on("sendMessage", async (data) => {
        const { roomId, message, user } = data;
        
        // Get the correct Whatsapp model based on socket's dbType
        const { Whatsapp } = getModels(socket.dbType);
        
        try {
          // Save message to database
          const existingDoc = await Whatsapp.findOne({ From: user.from });
          
          const newMessage = {
            timestamp: Math.floor(Date.now() / 1000).toString(),
            body: message.body,
            id: message.id || `socket_${Date.now()}`,
            userType: user.userType,
            status: "sent",
          };
          
          if (existingDoc) {
            existingDoc.Messages.push(newMessage);
            existingDoc.lastTimeStamp = newMessage.timestamp;
            if (user.userType === "User") {
              existingDoc.adminReadLast = false;
            }
            await existingDoc.save();
          } else {
            await Whatsapp.create({
              From: user.from,
              profile: user.profile,
              Messages: [newMessage],
              lastTimeStamp: newMessage.timestamp,
              To: user.to || "",
            });
          }
          
          // Emit to room
          io.to(roomId).emit("receiveMessage", {
            message: newMessage,
            user: user,
            roomId,
          });
        } catch (error) {
          console.error("Error saving message:", error);
          socket.emit("messageError", { error: "Failed to save message" });
        }
      });

      // 🔥 Handle status updates
      socket.on("updateReadStatus", async (data) => {
        const { roomId, messageId, from } = data;
        
        const { Whatsapp } = getModels(socket.dbType);
        
        try {
          const updatedDoc = await Whatsapp.findOneAndUpdate(
            { From: from, "Messages.id": messageId },
            { $set: { "Messages.$.status": "read" } },
            { new: true }
          );
          
          if (updatedDoc) {
            io.to(roomId).emit("statusUpdated", {
              messageId,
              status: "read",
              from,
            });
          }
        } catch (error) {
          console.error("Error updating read status:", error);
        }
      });

      // 🔥 Handle typing indicators
      socket.on("typing", ({ roomId, from, isTyping }) => {
        socket.to(roomId).emit("userTyping", { from, isTyping });
      });

      // 🔥 Original Challenge Room Events
      socket.on("joinChallenge", ({ roomId }) => {
        socket.join(roomId);
        console.log(`User with ID ${socket.id} joined room ${roomId}`);
        io.to(roomId).emit("playerJoined", { userId: socket.id });
      });
      
      socket.on("getRoomDetails", (roomId) => {
        const roomDetails = rooms[roomId];
        if (roomDetails) {
          socket.emit("roomDetails", { success: true, room: roomDetails });
        } else {
          socket.emit("roomDetails", { success: false, message: "Room not found." });
        }
      });

      socket.on("acceptChallenge", (data) => {
        const { roomId, playerId } = data;
        if (rooms[roomId]) {
          rooms[roomId].membersAccepted.push(playerId);
          io.to(roomId).emit("memberAccepted", { playerId });
        }
      });

      // Event for leaving a challenge room
      socket.on("leaveChallengeRoom", ({ roomId, playerId }) => {
        if (rooms[roomId]) {
          socket.leave(roomId);
          rooms[roomId].players = rooms[roomId].players.filter(
            (id) => id !== playerId
          );
          io.to(roomId).emit("playerLeft", { playerId });
          socket.emit("leaveSuccess", { message: "You have left the room." });
        }
      });

      // Event for disconnecting
      socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
      });
    });

    return io;
  },
  
  getIo: () => {
    if (!io) {
      throw new Error("Socket.io not initialized!");
    }
    return io;
  },

  createChallengeRoom: (
    roomId,
    creatorRole,
    teamName,
    players,
    creatorId,
    allowedMembers,
    challengeDate,
    maxAccepts
  ) => {
    rooms[roomId] = {
      creatorRole,
      teamName,
      creatorId,
      allowedMembers,
      players,
      membersAccepted: [],
      challengeDate: moment(challengeDate).format("YYYY-MM-DD"),
      maxAccepts,
    };

    io.to(roomId).emit("roomCreated", { roomId, creatorRole, challengeDate, teamName });
  },

  getRooms: () => rooms,
  
  // 🔥 Helper function to emit updates from your AdminController
emitUpdate: (eventName, data, dbType) => {
    if (!io) {
        console.log("IO NOT INITIALIZED");
        return;
    }

    console.log("Emitting", eventName, "to", dbType);

    io.to(dbType).emit(eventName, {
        ...data,
        dbType,
    });
},
  
  emitToRoom: (roomId, eventName, data) => {
    if (io) {
      io.to(roomId).emit(eventName, data);
    }
  },
};