const Tenant = require("../../../server/src/models/Tenant");
const { getTenantDb } = require("../../../server/src/db/tenantConnection");

const tenantResolver = async (req, res, next) => {
    try {
        const hostname = req.hostname;
        const subdomain = hostname.includes("localhost")
    ? req.headers["x-tenant"]
    : hostname.split(".")[0];

        const tenant = await Tenant.findOne({
            subdomain,
            status: "active"
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "Organization not found"
            });
        }

        req.tenant = tenant;
        req.tenantDb = getTenantDb(tenant);

        next();

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Tenant resolution failed"
        });
    }
};

module.exports = tenantResolver;