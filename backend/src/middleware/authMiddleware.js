const jwt = require("jsonwebtoken");

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Access denied. No token provided."
            });
        }

        const token = authHeader.split(" ")[1];

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing");
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!req.tenant || !req.tenantDb) {
            return res.status(403).json({
                success: false,
                message: "Tenant context missing"
            });
        }

        // Token must belong to the resolved tenant
        if (
            !decoded.tenantId ||
            decoded.tenantId.toString() !== req.tenant._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "Cross-tenant access forbidden"
            });
        }

        // Find user inside the current tenant's database
        const User = req.tenantDb.model("User");

        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User no longer exists"
            });
        }

        req.user = {
            id: user._id,
            email: user.email,
            roleId: user.roleId,
            tenantId: req.tenant._id
        };

        next();

    } catch (error) {
        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token"
            });
        }

        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed"
        });
    }
};

module.exports = authMiddleware;