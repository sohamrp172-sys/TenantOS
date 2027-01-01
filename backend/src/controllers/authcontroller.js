const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if ( typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid input format"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters long"
            });
        }

        if (!req.tenant || !req.tenantDb) {
            return res.status(500).json({
                success: false,
                message: "Tenant database not connected"
            });
        }

        const User = req.tenantDb.model("User");
        const Role = req.tenantDb.model("Role");

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedName = name.trim();

        if (!normalizedName || !normalizedEmail) {
            return res.status(400).json({
                success: false,
                message: "Name and email cannot be empty"
            });
        }


        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        
        const defaultRole = await Role.findOne({
            name: "Viewer"
        });

        if (!defaultRole) {
            return res.status(500).json({
                success: false,
                message: "Default role not found"
            });
        }

       
        const passwordHash = await bcrypt.hash(password, 10);

        
        const newUser = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            passwordHash,
            roleId: defaultRole._id
        });

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: defaultRole.name
            }
        });

    } catch (error) {
        console.error("Register Error:", error);

        return res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
};


const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        if (typeof email !== "string" ||
            typeof password !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid input format"
            });
        }

        if (!req.tenant || !req.tenantDb) {
            return res.status(500).json({
                success: false,
                message: "Tenant context missing"
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing");
        }

        const User = req.tenantDb.model("User");
        const Role = req.tenantDb.model("Role");

        const normalizedEmail = email.trim().toLowerCase();

      
        const user = await User.findOne({
            email: normalizedEmail
        }).select("+passwordHash");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        if (user.isActive === false) {
    return res.status(403).json({
        success: false,
        message: "Your account has been deactivated"
    });
}

    
        const isMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

      
        const role = await Role.findById(user.roleId);

        if (!role) {
            return res.status(403).json({
                success: false,
                message: "User role not found"
            });
        }

       
        const token = jwt.sign(
            {
                id: user._id,
                tenantId: req.tenant._id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

       
        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: role.name,
                permissions: role.permissions
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
};

const getAllUsers = async (req, res) => {
    try {
        if (!req.tenantDb) {
            return res.status(500).json({
                success: false,
                message: "Tenant database not connected"
            });
        }

        const User = req.tenantDb.model("User");
        const Role = req.tenantDb.model("Role");

        const users = await User.find()
            .select("_id name email roleId")
            .sort({ name: 1 });

        const userList = await Promise.all(
            users.map(async (user) => {
                const role = await Role.findById(user.roleId);

                return {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: role ? role.name : "Unknown"
                };
            })
        );

        return res.status(200).json({
            success: true,
            message: "Users fetched successfully",
            count: userList.length,
            users: userList
        });

    } catch (error) {
        console.error("Get Users Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch users"
        });
    }
};

const inviteUser = async (req, res) => {
    try {
        const { name, email } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                success: false,
                message: "Name and email are required"
            });
        }

        const User = req.tenantDb.model("User");
        const Role = req.tenantDb.model("Role");

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User already exists"
            });
        }

        const viewerRole = await Role.findOne({
            name: "Viewer"
        });

        if (!viewerRole) {
            return res.status(500).json({
                success: false,
                message: "Default Viewer role not found"
            });
        }

        const newUser = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            roleId: viewerRole._id
        });

        return res.status(201).json({
            success: true,
            message: "User invited successfully",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: viewerRole.name
            }
        });

    } catch (error) {
        console.error("Invite User Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to invite user"
        });
    }
};

const updateUserRole = async (req, res) => {
    try {
        const { userId, roleName } = req.body;

        if (!userId || !roleName) {
            return res.status(400).json({
                success: false,
                message: "User ID and role name are required"
            });
        }

        const User = req.tenantDb.model("User");
        const Role = req.tenantDb.model("Role");

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const role = await Role.findOne({
            name: roleName
        });

        if (!role) {
            return res.status(404).json({
                success: false,
                message: "Role not found"
            });
        }

        user.roleId = role._id;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "User role updated successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: role.name
            }
        });

    } catch (error) {
        console.error("Update User Role Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update user role"
        });
    }
};

const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({
        success: false,
        message: "Invalid user ID"
    });
}

        const User = req.tenantDb.model("User");

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        await User.findByIdAndDelete(userId);

        return res.status(200).json({
            success: true,
            message: "User deleted successfully"
        });

    } catch (error) {
        console.error("Delete User Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete user"
        });
    }
};

const updateUserStatus = async (req, res) => {
    try {
        const { userId, isActive } = req.body;

        if (!userId || typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "User ID and valid account status are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        const User = req.tenantDb.model("User");

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user._id.toString() === req.user.id.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot change your own account status"
            });
        }

        user.isActive = isActive;
        await user.save();

        return res.status(200).json({
            success: true,
            message: isActive
                ? "User activated successfully"
                : "User deactivated successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                isActive: user.isActive
            }
        });

    } catch (error) {
        console.error("Update User Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update user status"
        });
    }
};

const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current and new password are required"
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters"
            });
        }

        const User = req.tenantDb.model("User");
        const user = await User.findById(req.user.id).select("+passwordHash");

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.passwordHash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        user.passwordHash = await bcrypt.hash(newPassword, 10);
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully"
        });

    } catch (error) {
        console.error("Change Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to change password"
        });
    }
};

const updateProfile = async (req, res) => {
    try {
        const { name, email } = req.body;

        if (!name && !email) {
            return res.status(400).json({
                success: false,
                message: "Name or email is required"
            });
        }

        if (name !== undefined && typeof name !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid name format"
            });
        }

        if (email !== undefined && typeof email !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid email format"
            });
        }

        const User = req.tenantDb.model("User");

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (name !== undefined) {
            const normalizedName = name.trim();

            if (!normalizedName) {
                return res.status(400).json({
                    success: false,
                    message: "Name cannot be empty"
                });
            }

            user.name = normalizedName;
        }

        if (email !== undefined) {
            const normalizedEmail = email.trim().toLowerCase();

            if (!normalizedEmail) {
                return res.status(400).json({
                    success: false,
                    message: "Email cannot be empty"
                });
            }

            const existingUser = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: user._id }
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "Email already registered"
                });
            }

            user.email = normalizedEmail;
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update profile"
        });
    }
};



module.exports = {registerUser,loginUser,getAllUsers,inviteUser,updateUserRole,deleteUser,updateUserStatus,changePassword,updateProfile};
