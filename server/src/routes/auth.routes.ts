import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/db.config";
import { register, login, logout, forgotPassword, resetPassword, refreshAccessToken } from "../controllers/auth/index.controller.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/refresh-access-token", refreshAccessToken);

router.get("/verify/:token", async (req: Request, res: Response): Promise<void> => {
    try {
        const { token } = req.params;
        const verificationTokenSecret = process.env.VERIFICATION_TOKEN_SECRET;
        if (!verificationTokenSecret) {
            throw new Error("Missing VERIFICATION_TOKEN_SECRET in environment variables.");
        }

        const decoded = jwt.verify(
            token,
            verificationTokenSecret
        ) as { sub?: string };

        if (!decoded?.sub) {
            res.status(400).send("Invalid verification token");
            return;
        }

        await prisma.user.update({
            where: { email: decoded.sub },
            data: { isVerified: true },
        });

        const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, "");
        if (!frontendUrl) {
            throw new Error("Missing FRONTEND_URL in environment variables.");
        }

        res.redirect(`${frontendUrl}/auth?verified=true`);
    } catch (error) {
        console.error("Email verification error:", error);
        res.status(400).send("Verification link is invalid or has expired.");
    }
});

export default router;