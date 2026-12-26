const authorizePermissions = (...requiredPermissions) => {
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

            const permissions = role.permissions || [];

            if (permissions.includes("*")) {
                req.user.role = role.name;
                req.user.permissions = permissions;
                return next();
            }

            const hasPermission = requiredPermissions.every(
                permission => permissions.includes(permission)
            );

            if (!hasPermission) {
                return res.status(403).json({
                    success: false,
                    message: "Access forbidden. Insufficient permissions."
                });
            }

            req.user.role = role.name;
            req.user.permissions = permissions;

            next();

        } catch (error) {
            console.error(error);

            return res.status(500).json({
                success: false,
                message: "Permission authorization failed"
            });
        }
    };
};

module.exports = authorizePermissions;