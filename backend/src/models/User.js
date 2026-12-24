const bcrypt = require("bcryptjs");

const createUserModel = (tenantDb) => {
    const User = tenantDb.model("User");

    return User;
};

module.exports = createUserModel;