const jwt = require("jsonwebtoken");
require('dotenv').config();

const jwtKey = process.env.JWT_SECRET

// Long enough that a weekly user stays signed in; the client renews it on use
const SESSION_LENGTH = process.env.SESSION_LENGTH || "7d"

const generateToken = (payload) => {
    return jwt.sign(
        payload,
        jwtKey,
        { expiresIn: SESSION_LENGTH }
    )
}

module.exports = {
    generateToken
}