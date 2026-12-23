const mongoose = require("mongoose");

const roleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },

    tenantId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },

    permissions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Permission"
    }],

    isSystemRole: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

const Role = mongoose.model("Role", roleSchema);

module.exports = Role;