import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import {Response, Request} from "express";
import dotenv from "dotenv";
import { startRunConsumer } from './config/runQueue.config.js';
import { startSubmissionConsumer } from './config/submissionQueue.config.js';
import { isAuthorized } from './middlewares/auth.middleware.js';
import { initializeWebSocket } from "./utils/ws.util";
import http from "http";

dotenv.config();

const app = express();
startRunConsumer();
startSubmissionConsumer();
const PORT = process.env.PORT || 8000;
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({extended: true}));

const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, "");
if (!frontendUrl) {
    throw new Error("Missing FRONTEND_URL in environment variables.");
}

app.use(cors({
    origin: frontendUrl,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    exposedHeaders: ["Authorization"]
}));

const server = http.createServer(app); 

initializeWebSocket(server);

app.get("/", (req: Request, res: Response)=>{
    res.send("server is running");
})

import auth from "./routes/auth.routes.js";
app.use("/auth", auth);
app.use("/api/v1/auth", auth);   // <-- ADDED: makes old /api/v1/auth/verify/<token> email links work too
import { verifyEmail } from './controllers/otp/verify-email.controller.js';
app.get('/verify-email', verifyEmail);
import otp from "./routes/otp.routes.js";
app.use("/otp", otp);
import user from "./routes/user.routes.js";
app.use("/user", user);
import problem from "./routes/problem.routes.js";
app.use("/problems", problem);
import submission from "./routes/submission.routes.js";
app.use("/submissions", isAuthorized, submission);

app.get("/protected-route", isAuthorized, (req, res)=>{
    res.send("This is a protected route");
    return;
})

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});