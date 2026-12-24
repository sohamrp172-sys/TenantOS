
const express = require("express");
const router = express.Router();

const tenantResolver = require("../middleware/tenantResolver");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const {registerUser, loginUser} = require("../controllers/authcontroller");
router.use(tenantResolver);

router.post("/register", registerUser);
router.post("/login", loginUser);

// Authenticated route
router.get("/profile", authMiddleware, (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Profile accessed successfully",
        user: req.user
    });
});

// Admin only
router.get("/admin", authMiddleware, authorizeRoles("Admin"), (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Welcome Admin"
    });
});

// Admin and Manager
router.get("/manager", authMiddleware, authorizeRoles("Admin", "Manager"), (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Welcome Admin/Manager"
    });
});

module.exports = router;
