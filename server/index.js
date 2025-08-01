import http from "http";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { validateUsername, validatePhoneNumber, validatePassword } from "./validateRegisterForm.js";

const PORT = process.env.PORT;
const MONGO_ADDRESS = process.env.MONGO_ADDRESS;
const DATABASE = process.env.DATABASE;
const SECRET_KEY = process.env.SECRET_KEY;
const TOKEN_EXPIRATION = process.env.TOKEN_EXPIRATION;

const userSchema = new mongoose.Schema({
    username: String,
    phoneNumber: String,
    salt: String,
    password: String,
    accountType: { type: String, default: "user"}
});

const User = mongoose.model("User", userSchema);

async function userExists(checkUsername) {
    const checkUser = await User.find({ username: checkUsername});

    if (checkUser.length >= 1) {
        return true;
    }

    return false;
}

// route handler for GET /getUser/:id
const getUserHandler = async (req, res) => {
    const id = req.url.split("/getUser/")[1];

    // check for permission to access this user data
    if (req.user.accountType === "admin" || req.user.id === id) {
        try {
            const user = await User.findById(id);

            const userObj = {
                id: id,
                username: user.username,
                phoneNumber: user.phoneNumber,
                accountType: user.accountType
            };

            res.setHeader("Content-Type", "application/json");
            res.write(JSON.stringify(userObj));
            res.statusCode = 200;
            res.end();
        }
        catch (error) {
            res.statusCode = 404;
            res.end();
        }
    }
    else {
        res.statusCode = 403;
        res.end();
    }
};

// route handler for PUT /updateUser/:id
const updateUserHandler = async (req, res) => {
    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });
    req.on('end', async () => {
        const id = req.url.split("/updateUser/")[1];

        const newUserData = JSON.parse(body);

        const respMessageObj = {
            messages: []
        };

        // check for permission to access this user data
        if (req.user.accountType === "admin" || req.user.id === id) {
            try {
                const user = await User.findById(id);
                
                let changed = false;
                let invalidData = false;

                if (newUserData.username && newUserData.username != user.username) {
                    if (validateUsername(newUserData.username, respMessageObj.messages)) {
                        user.username = newUserData.username;
                        changed = true;
                    } 
                    else {
                        invalidData = true;
                    }
                }

                if (newUserData.phoneNumber && newUserData.phoneNumber != user.phoneNumber) {
                    if (validatePhoneNumber(newUserData.phoneNumber, respMessageObj.messages)) {
                        user.phoneNumber = newUserData.phoneNumber;
                        changed = true;
                    }
                    else {
                        invalidData = true;
                    }
                }

                if (req.user.accountType === "admin" && newUserData.accountType && newUserData.accountType != user.accountType) {
                    if (newUserData.accountType === "user" || newUserData.accountType === "admin") {
                        user.accountType = newUserData.accountType;
                        changed = true;
                    }
                    else {
                        respMessageObj.messages.push("Invalid user account type!");
                        invalidData = true;
                    }
                }

                if (changed && !invalidData) {
                    user.save();
                    console.log("user updated");
                    respMessageObj.messages = ["User data updated successfully!"];
                    res.statusCode = 200;
                }
                else {
                    console.log("Invalid or no data to change user!");
                    res.statusCode = 400;
                    respMessageObj.messages.push("User has not been changed!");
                }
            }
            catch (error) {
                res.statusCode = 404;
                respMessageObj.messages = ["User does not exist!"];
            }
        }
        else {
            respMessageObj.messages = ["No permission to update this user!"];
            res.statusCode = 403;
        }


        res.setHeader("Content-Type", "application/json");
        res.write(JSON.stringify(respMessageObj));
        res.end();
    });
};

// route handler for DELETE /deleteUser/:id
const deleteUserHandler = async (req, res) => {
    const id = req.url.split("/deleteUser/")[1];

    // check for permission to remove this user
    if (req.user.accountType === "admin" || req.user.id === id) {
        try {
            const user = await User.deleteOne({_id: `${id}`});

            res.statusCode = 200;
            res.end();
        }
        catch (error) {
            res.statusCode = 404;
            res.end();
        }
    }
    else {
        res.statusCode = 403;
        res.end();
    }
};

// route handler for GET /verifyDecodeJWT
const getJWTData = (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.write(JSON.stringify(req.user));
    res.statusCode = 200;
    res.end();
};

// route handler for POST /createUser
const createUserHandler = (req, res) => {
    res.setHeader("Content-Type", "application/json");

    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });
    
    req.on('end', async () => {
        const userObj = await JSON.parse(body);

        const messageObj = {
            messages: []
        };
        
        try {
            if (await userExists(userObj.username)) {
                console.log("User already exists!");
                messageObj.messages.push("User already exists!");
                res.statusCode = 400;
            }
            else {

                validateUsername(userObj.username, messageObj.messages);
                validatePhoneNumber(userObj.phoneNumber, messageObj.messages);
                validatePassword(userObj.password, userObj.confirmPassword, messageObj.messages);

                // if there is no error messages create user
                if (messageObj.messages.length === 0) {
                    // prepare new user object
                    const newUserObj = {
                        username: userObj.username,
                        phoneNumber: userObj.phoneNumber,
                        salt: "",
                        password: ""
                    };

                    // generate salt and password hash 
                    const saltRounds = 10;
                    const salt = bcrypt.genSaltSync(saltRounds);
                    const passwordHash = bcrypt.hashSync(userObj.password, salt);
                    
                    newUserObj.salt = salt;
                    newUserObj.password = passwordHash;

                    const currUser = new User(newUserObj);
                    await currUser.save();
                    console.log("Successfully added user to database");

                    messageObj.messages.push("Successfully added user to database!");
                    res.statusCode = 201;
                }
                else {
                    res.statusCode = 400;
                }
            }
        }
        catch (err) {
            console.log(`Error while trying to save user: ${err}`);
            messageObj.messages = ["Internal server error!"];
            res.statusCode = 500;
        }
        
        res.write(JSON.stringify(messageObj));
        res.end();
    });
};

// route handler for GET /login
const loginUserHandler = (req, res) => {

    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });

    req.on('end', async () => {
        const loginData = JSON.parse(body);

        const respMessageObj = {
            message: "",
            token: "",
            user: {}
        };

        try {
            const user = await User.find({ username: loginData.username}); // returns array

            if (user.length === 0) {
                respMessageObj.message = "Invalid username or password!";
                res.statusCode = 404;
            }
            else {
                const salt = user[0].salt;
                const passwordHash = bcrypt.hashSync(loginData.password, salt);

                if (user[0].password === passwordHash) {
                    respMessageObj.message = "Correct password!";
                    res.statusCode = 202;
                    
                    const token = jwt.sign({id: user[0].id, username: user[0].username, accountType: user[0].accountType}, SECRET_KEY, {expiresIn: `${TOKEN_EXPIRATION}`});

                    const userData = jwt.verify(token, SECRET_KEY);

                    respMessageObj.token = token;
                    respMessageObj.user = userData;
                }
                else {
                    respMessageObj.message = "Invalid username or password!";
                    res.statusCode = 401;
                }
            }
        }
        catch (err) {
            console.log(`Error while trying verify user credentials: ${err}`);
            respMessageObj.message = "Internal server error!";
            res.stautsCode = 500;
        }

        res.setHeader("Content-Type", "application/json");
        res.write(JSON.stringify(respMessageObj));
        res.end();
    });
};

// route handler for GET /allUsers
const getAllUsersHandler = async (req,res) => {
    try {
        const users = await User.find();

        for (let i = 0; i < users.length; i++) {
            const currUser = {
                id: users[i].id,
                username: users[i].username,
                phoneNumber: users[i].phoneNumber,
                accountType: users[i].accountType
            };

            users[i] = currUser;
        }

        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.write(JSON.stringify(users));
    }
    catch (error) {
        console.log(`Error while trying to get all users: ${error}`);
        res.statusCode = 500;
    }
    res.end();
};

// middleware to check if token exists and then verify it
const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    console.log("verifying");

    if (!authHeader) { // no authorization header
        console.log("no authorization header");
        res.statusCode = 403;
        res.end();
        return;
    }

    const token = authHeader.split(' ')[1];

    if (token) {
        try {
            const decoded = jwt.verify(token, SECRET_KEY);
            req.user = decoded;
            console.log("token valid");
            next();
        }
        catch (error) { // invalid token
            console.log("invalid token");
            res.statusCode = 403;
            res.end();
        }
    }
    else { // token does not exist
        console.log("token does not exist");
        res.statusCode = 403;
        res.end();
    }
};

// middleware to verify admin
const isAdmin = (req, res, next) => {
    if (req.user.accountType === "admin") { 
        next();
    } else {
        res.statusCode = 403;
        res.end();
    }
};

// not found Handler
const notFoundHandler = (req, res) => {
    res.statusCode = 404;
    res.setHeader("Content-type", "application/json");

    const messageObj = {
        message: "404 Not Found"
    };

    res.write(JSON.stringify(messageObj));
    res.end();
};

const server = http.createServer(async (req, res) => {
    console.log(`${req.url} ${req.method}`); 

    if (req.url === "/createUser" && req.method === "POST" && req.headers["content-type"] === "application/json") {
        createUserHandler(req, res);
    }
    else if (req.url === "/login" && req.method === "GET" && req.headers["content-type"] === "application/json") {
        loginUserHandler(req, res);
    }
    else if (req.url === "/getAllUsers" && req.method === "GET") {
        verifyToken(req, res, () => {
            isAdmin(req, res, () => {
                getAllUsersHandler(req, res);
            });
        });
    }
    else if (req.url.includes("/getUser/") && req.method === "GET") {
        verifyToken(req, res, () => {
            getUserHandler(req, res);
        });
    }
    else if (req.url.includes("/deleteUser/") && req.method === "DELETE") {
        verifyToken(req, res, () => {
            deleteUserHandler(req, res);
        });
    }
    else if (req.url.includes("/updateUser/") && req.method === "PUT" && req.headers["content-type"] === "application/json") {
        verifyToken(req, res, () => {
            updateUserHandler(req, res);
        });
    }
    else if (req.url === "/verifyDecodeJWT" && req.method === "GET") {
        verifyToken(req, res, () => {
            getJWTData(req, res);
        });
    }   
    else {
        notFoundHandler(req, res);
    }
});

server.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);
    try {
        await mongoose.connect(`mongodb://${MONGO_ADDRESS}/${DATABASE}`);
        console.log("Successfully connected to database");
    }
    catch (error) {
        console.log(`Error while trying to connect to database: ${error}`);
    }
});