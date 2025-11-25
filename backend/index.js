import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import Question from "./models/Question.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: "*" }, // allow all origins
});

// ✅ MongoDB Connection
mongoose
    .connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
    })
    .then(() => console.log("✅ MongoDB connected successfully"))
    .catch((err) => console.error("❌ MongoDB connection failed:", err.message));
//MONGO_URI=mongodb+srv://abhisheksaxena505_db_user:rU8NEC2vmsqBrz19@cluster0.gpo0ema.mongodb.net/quizApp

// ----------------------------
// Variables
// ----------------------------
let connectedUsers = []; // {id, username, score}
let currentQuestion = null;
let correctAnswer = null;

// ----------------------------
// Socket Events
// ----------------------------
io.on("connection", (socket) => {
    console.log("🟢 New client connected:", socket.id);

    // ✅ User joins quiz
    socket.on("joinQuiz", async (username) => {
        let user = await User.findOne({ username });
        if (!user) {
            user = await User.create({ username, score: 0 });
        }

        // Keep previous score if user rejoins
        connectedUsers.push({
            id: socket.id,
            username,
            score: user.score || 0,
        });

        console.log(`👤 ${username} joined (score: ${user.score})`);
        io.emit("userList", connectedUsers);
    });

    // ✅ Admin sends new question
    socket.on("sendQuestion", async (questionData) => {
        currentQuestion = questionData;
        correctAnswer = questionData.correctAnswer;

        await Question.create({
            text: questionData.text,
            options: questionData.options,
            correctAnswer: questionData.correctAnswer,
        });

        io.emit("receiveQuestion", {
            text: questionData.text,
            options: questionData.options,
        });

        console.log("📢 New question sent:", questionData.text);
    });

    // ✅ Admin starts timer
    socket.on("startTimer", (time) => {
        io.emit("startCountdown", time);
    });

    // ✅ User submits answer
    socket.on("submitAnswer", async (data) => {
        const { username, answer } = data;
        const user = connectedUsers.find((u) => u.username === username);

        const userAnswer = answer.trim().toLowerCase();
        const correct = correctAnswer?.trim().toLowerCase();

        if (userAnswer === correct) {
            if (user) user.score += 10;
            await User.updateOne({ username }, { $inc: { score: 10 } });
            console.log(`✅ ${username} answered correctly! +10 points`);
        } else {
            console.log(`❌ ${username} answered incorrectly.`);
        }

        // Emit updated leaderboard
        io.emit("leaderboard", connectedUsers);
    });

    // ✅ Admin or user requests leaderboard (from DB)
    socket.on("getLeaderboard", async () => {
        const leaderboard = await User.find().sort({ score: -1 });
        io.emit("leaderboard", leaderboard);
    });

    // ✅ User disconnects
    socket.on("disconnect", () => {
        connectedUsers = connectedUsers.filter((u) => u.id !== socket.id);
        io.emit("userList", connectedUsers);
        console.log("🔴 User disconnected:", socket.id);
    });
});

// ----------------------------
// Start Server
// ----------------------------
const PORT = process.env.PORT || 5000;
server.listen(PORT, () =>
    console.log(`🚀 Server running on http://localhost:${PORT}`)
);

