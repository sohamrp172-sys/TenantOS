const authorizeRoles = (...allowedRoles) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required"
                });
            }

            if (!req.tenantDb || !req.user.roleId) {
                return res.status(403).json({
                    success: false,
                    message: "Role or tenant context missing"
                });
            }

            const Role = req.tenantDb.model("Role");

            const role = await Role.findById(req.user.roleId);

            if (!role) {
                return res.status(403).json({
                    success: false,
                    message: "User role not found"
                });
            }

            if (!allowedRoles.includes(role.name)) {
                return res.status(403).json({
                    success: false,
                    message: "Access forbidden. Insufficient permissions."
                });
            }

            req.user.role = role.name;
            req.user.permissions = role.permissions;

            next();

        } catch (error) {
            console.error(error);

            res.status(500).json({
                success: false,
                message: "Role authorization failed"
            });
        }
    };
};

module.exports = authorizeRoles;