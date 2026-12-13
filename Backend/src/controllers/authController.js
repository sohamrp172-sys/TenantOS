const User=require('../models/User');

const registerUser = async (req, res) => {
    try {
        const { name, email, password, tenantId } = req.body;
        if (!name || !email || !password || !tenantId) {
    return res.status(400).json({
        success: false,
        message: "All fields are required"
    
    });
}

    const existingUser = await User.findOne({ email });

if (existingUser) {
    return res.status(409).json({
        success: false,
        message: "Email already registered"
    });
}
const newUser = await User.create({
    name,
    email,
    password,
    tenantId
});

res.status(201).json({
    success: true,
    message: "User registered successfully",
    user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
    }
});
}

    catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

module.exports = { registerUser };