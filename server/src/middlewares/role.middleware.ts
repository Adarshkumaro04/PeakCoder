import { NextFunction, Request, Response } from "express";
import { prisma } from "../config/db.config";
import { responseCodes } from "../utils/response-codes.util";

// Must run AFTER isAuthorized (which sets req.body.id)
export const isAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.body.id },
            select: { role: true },
        });
        if (!user || user.role !== "ADMIN") {
            return responseCodes.clientError.forbidden(res, "Admin access required");
        }
        next();
    } catch (error) {
        console.error(error);
        return responseCodes.serverError.internalServerError(res, "Internal server error");
    }
};

