const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const { registerUser,loginUser } = require("../controllers/authcontroller");

router.post("/register", registerUser);
router.post("/login", loginUser);

router.get("/profile", authMiddleware, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Profile accessed successfully",
        user: req.user
    });
});
router.get(
    "/admin",
    authMiddleware,
    authorizeRoles("Admin"),
    (req, res) => {
        res.json({
            success: true,
            message: "Welcome Admin"
        });
    }
);
router.get(
    "/manager",
    authMiddleware,
    authorizeRoles("Admin", "Manager"),
    (req, res) => {
        res.json({
            success: true,
            message: "Welcome Admin/Manager"
        });
    }
);


module.exports = router;