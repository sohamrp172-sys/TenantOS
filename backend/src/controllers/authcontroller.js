
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");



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

        // Assign default Viewer role
        const defaultRole = await Role.findOne({
            name: "Viewer"
        });

        if (!defaultRole) {
            return res.status(500).json({
                success: false,
                message: "Default role not found"
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user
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


// ================= LOGIN USER =================

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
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

        // Find user
        const user = await User.findOne({
            email: normalizedEmail
        }).select("+passwordHash");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Compare password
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

        // Find user's role
        const role = await Role.findById(user.roleId);

        if (!role) {
            return res.status(403).json({
                success: false,
                message: "User role not found"
            });
        }

        // Generate JWT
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

        // Send response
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


// ================= EXPORT =================

module.exports = {
    registerUser,
    loginUser
};
