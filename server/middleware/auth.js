import { clerkClient } from "@clerk/express";

export const protectUser = async (req, res, next) => {
    try {
        const { userId } = req.auth();
        if (!userId) {
            return res.json({ success: false, message: "Not Authorized" });
        }
        next();
    } catch (error) {
        return res.json({ success: false, message: "Not Authorized" });
    }
};

export const protectAdmin = async (req, res, next)=>{
    try {
        const { userId } = req.auth();
        const user = await clerkClient.users.getUser(userId);
        if(user.privateMetadata.role !== 'admin'){
            return res.json({success: false, message: "not authorized"})
        }
        next();
    } catch (error) {
        return res.json({success: false, message: "Not Authorized"});
    }
}