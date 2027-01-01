
const express = require("express");
const router = express.Router();

const tenantResolver = require("../middleware/tenantResolver");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const {registerUser, loginUser,getAllUsers,inviteUser,updateUserRole,deleteUser,updateUserStatus,changePassword,updateProfile} = require("../controllers/authcontroller");
const authorizePermissions = require("../middleware/permissionMiddleware");
router.use(tenantResolver);

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/users",authMiddleware,authorizePermissions("users:read"),getAllUsers);

router.get("/profile", authMiddleware, (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Profile accessed successfully",
        user: req.user
    });
});
router.patch(
    "/profile",
    authMiddleware,
    updateProfile
);


router.get("/admin", authMiddleware, authorizeRoles("Admin"), (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Welcome Admin"
    });
});


router.get("/manager", authMiddleware, authorizeRoles("Admin", "Manager"), (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Welcome Admin/Manager"
    });
});

router.post(
    "/invite",
    authMiddleware,
    authorizePermissions("users:invite"),
    inviteUser
);
router.patch(
    "/users/role",
    authMiddleware,
    authorizeRoles("Admin"),
    updateUserRole
);

router.delete(
    "/users/:userId",
    authMiddleware,
    authorizeRoles("Admin"),
    deleteUser
);

router.patch(
    "/users/status",
    authMiddleware,
    authorizeRoles("Admin"),
    updateUserStatus
);

router.patch(
    "/change-password",
    authMiddleware,
    changePassword
);



module.exports = router;
