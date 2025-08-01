import http from "http";
import fs from "fs/promises";
import url from "url";
import path from "path";
import querystring from "querystring";
import axios from "axios";

const PORT = process.env.PORT;
const ADDRESS = process.env.ADDRESS;
const SERVER_PORT = process.env.SERVER_PORT;
const SERVER_ADDRESS = process.env.SERVER_ADDRESS;

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// route handler for GET /
const getIndexHandler = async (req, res) => {
    res.setHeader("Content-type", "text/html");
    res.statusCode = 200;
    const filePath = path.join(__dirname, "public", "main", "index.html");
    const data = await fs.readFile(filePath);
    res.write(data);
    res.end();
};

// route handler for GET /login
const getLoginHandler = async (req, res) => {
    res.setHeader("Content-type", "text/html");
    res.statusCode = 200;
    const filePath = path.join(__dirname, "public", "auth", "login.html");
    const data = await fs.readFile(filePath);
    res.write(data);
    res.end();
};

// route handler for GET /userPage
const getUserPageHandler = async (req, res) => {
    res.statusCode = 200;
    res.setHeader("Content-type", "text/html");
    const filePath = path.join(__dirname, "public", "main", "user.html");
    const data = await fs.readFile(filePath);
    res.write(data);
    res.end();
};

// route handler for GET /userPage/protected
const getUserProtectedHandler = async (req, res) => {
    res.setHeader("Content-type", "text/html");

    try {
        const resp = await axios({
            method: "GET",
            url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/getUser/${req.user.id}`,
            headers: {
                "Authorization": `Bearer ${req.token}`
            }
        });

        const userData = resp.data;
        
        res.write(`
            <h1>Update your data</h1>
            <div id="error-messages"></div>
            <div id="success-messages"></div>
            <form id="updateForm">
                <label>Id<input type="text" id="id" name="id" value="${userData.id}" readonly></label>
                <label>Username<input type="text" id="username" name="username" value="${userData.username}"></label>
                <label>Phone number<input type="text" id="phone" name="phoneNumber" value="${userData.phoneNumber}"></label>
                <button type="submit">Update</button>
            </form>
            <button class="deleteButton" onclick="deleteUser('${userData.id}')">Delete your account</button>`);

        res.statusCode = 200;
    }
    catch (error) {
        console.log(`Error while trying to get /userPageProtected data: ${error}`);
        res.write("<h2>Error while trying to load user data!</h2>");
        res.statusCode = 500;
    }

    res.end();
};

// route handler for DELETE /deleteUser/:id
const deleteUserHandler = async (req, res) => {
    console.log("preparing to delete user");
    try {
        const id = req.url.split("/deleteUser/")[1];

        const resp = await axios({
            method: "DELETE",
            url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/deleteUser/${id}`,
            headers: {
                "Authorization": `Bearer ${req.token}`
            }
        });

        res.statusCode = 200;
    }
    catch (error) {
        res.statusCode = error.status || 500;
    }

    res.end();
};

// route handler for POST /updateUser
const updateUserHandler = async (req, res) => {
    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });

    req.on('end', async () => {
        res.setHeader("Content-Type", "application/json");

        try {
            const resp = await axios({
                method: "PUT",
                url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/updateUser/${req.user.id}`,
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${req.token}`
                },
                data: body
            });

            res.write(JSON.stringify(resp.data) || "{ messages: ['User updated']}");
            res.statusCode = 200;
        }
        catch (error) {
            console.log(`Error while trying to update user data: ${error}`);
            res.statusCode = error.status || 500;
            res.write(JSON.stringify(error.response.data) || "{messages: ['Cant update user!']}");
        }

        res.end();
    });
};

// route handler for GET /adminPage
const getAdminPageHandler = async (req, res) => {
    res.statusCode = 200;
    res.setHeader("Content-type", "text/html");
    const filePath = path.join(__dirname, "public", "main", "admin.html");
    const data = await fs.readFile(filePath);
    res.write(data);
    res.end();
};

// route handler for GET /adminPage/protected
const getAdminProtectedHandler = async (req, res) => {
    res.setHeader("Content-type", "text/html");

    try {
        const resp = await axios({
            method: "GET",
            url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/getAllUsers`,
            headers: {
                "Authorization": `Bearer ${req.token}`
            }
        });

        const usersData = resp.data;

        let htmlData = `
            <h1>Users</h1>
            <table>
            <tr><th>id</th><th>username</th><th>phone number</th><th>account type</th></tr>
        `;

        for (const user of usersData) {
            htmlData += `<tr><td>${user.id}</td>
            <td>${user.username}</td>
            <td>${user.phoneNumber}</td>
            <td>${user.accountType}</td>
            <td><a href="/updateUser/${user.id}">Edit</a></td></tr>`;
        }

        htmlData += `</table>`;
        
        res.write(htmlData);

        res.statusCode = 200;
    }
    catch (error) {
        console.log(`Error while trying to get /adminPage/protected data: ${error}`);
        res.write("<h2>Error while trying to load users data!</h2>");
        res.statusCode = 500;
    }

    res.end();
};

// route handler for GET /updateUser/:id
const getUpdateUserIdHandler = async (req, res) => {
    res.setHeader("Content-type", "text/html");
    res.statusCode = 200;
    const filePath = path.join(__dirname, "public", "main", "updateUser.html");
    const data = await fs.readFile(filePath);
    res.write(data);
    res.end();
};

// route handler for GET /updateUserForm/:id
const getUpdateUserFormHandler = async (req, res) => {
    res.setHeader("Content-type", "text/html");
    try {
        const id = req.url.split("/updateUserForm/")[1];

        const resp = await axios({
            method: "GET",
            url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/getUser/${id}`,
            headers: {
                "Authorization": `Bearer ${req.token}`
            }
        });

        const userData = resp.data;

        res.write(`
            <h1>Update your data</h1>
            <div id="error-messages"></div>
            <div id="success-messages"></div>
            <form id="updateForm">
                <label>Id<input type="text" id="id" name="id" value="${userData.id}" readonly></label>
                <label>Username<input type="text" id="username" name="username" value="${userData.username}"></label>
                <label>Phone number<input type="text" id="phone" name="phoneNumber" value="${userData.phoneNumber}"></label>
                <label>Account type<input type="text" id="accountType" name="accountType" value="${userData.accountType}"></label>
                <button type="submit">Update</button>
            </form>`);
        
        res.statusCode = 200;
    }
    catch (error) {
        res.statusCode = error.status || 500;
        res.write("<h2>Failed to load user data!</h2>");
    }

    res.end();
};

// route handler for POST /updateUser/:id
const updateUserIdHandler = async (req, res) => {
    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });

    req.on('end', async () => {
        res.setHeader("Content-Type", "application/json");

        try {
            const id = req.url.split("/updateUser/")[1];

            const resp = await axios({
                method: "PUT",
                url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/updateUser/${id}`,
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${req.token}`
                },
                data: body
            }); 

            res.write(JSON.stringify(resp.data) || "{ messages: ['User updated']}");
            res.statusCode = 200;
        }
        catch (error) {
            console.log(`Error while trying to update user data: ${error}`);
            res.statusCode = error.status || 500;
            res.write(JSON.stringify(error.response.data) || "{messages: ['Cant update user!']}");
        }

        res.end();
    });
};

// route handler for POST /login
const loginHandler = (req, res) => {

    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });

    req.on('end', async () => {
        const bodyObj = querystring.parse(body);
        const loginData = {
            username: bodyObj.username,
            password: bodyObj.password
        };

        let errorMessage = "";
        let token = "";
        let destination = "";

        try {
            const resp = await axios({
                method: "GET",
                url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/login`,
                headers: {
                    "Content-Type": "application/json",
                },
                data: loginData
            });

            token = resp.data.token;
            const userData = resp.data.user;

            if (userData.accountType === "user") {
                destination = "/userPage";
            }
            else {
                destination = "/adminPage";
            }
        }
        catch (err) {
            try {
                errorMessage = `<div id=\"error-messages\">${err.response.data.message}`;
            }
            catch (err1) {
                errorMessage = `<div id=\"error-messages\"> Internal server error!`;
            }
        }

        const filePath = path.join(__dirname, "public", "auth", "login.html");

        res.setHeader("Content-Type", "text/html");
        let data = await fs.readFile(filePath, "utf-8");

        if (errorMessage.length >= 1) {
            data = data.replace("<div id=\"error-messages\">", errorMessage);
        }

        if (token.length >= 1) {
            // save token to local storage and redirect
            data = data.replace("<body>", `<body><script>localStorage.setItem('token', "${token}"); window.location.href="${destination}"</script>`);
        }

        res.write(data);
        res.end();
    });
};

// route handler for GET /register
const getRegisterHandler = async (req, res) => {
    res.setHeader("Content-type", "text/html");
    res.statusCode = 200;
    const filePath = path.join(__dirname, "public", "auth", "register.html");
    const data = await fs.readFile(filePath);
    res.write(data);
    res.end();
};

// route handler for POST /register
const createUserHandler = (req, res) => {
    // load body to string
    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });

    req.on('end',async () => { 

        const filePath = path.join(__dirname, "public", "auth", "register.html");

        const errors = [];
        const successes = [];
        
        try {
            // parse request body to obj
            const bodyObj = querystring.parse(body);

            const userObj = {
                username: bodyObj.username,
                phoneNumber: bodyObj.phone,
                password: bodyObj.password,
                confirmPassword: bodyObj.confirmPassword
            };

            const resp = await axios({
                method: "POST",
                url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/createUser`,
                headers: {
                    "Content-Type": "application/json",
                },
                data: userObj
            });
        
            if (resp.status >= 201 && resp.status <= 299) {
                successes.push("Successfully created account!");
            }
        } 
        catch (err) {
            if (err.status >= 400 && err.status <= 599) {
                const arr = err.response.data.messages;
                for (const message of arr) {
                    errors.push(message);
                }
            }
            else {
                console.log(err);
                errors.push("Internal server error!");
            }
        }
        
        // prepare HTML back with messages

        let errorsHTML = "<div id=\"error-messages\">";
        for (let err of errors) {
            errorsHTML += `<p>${err}</p>`;
        }

        let successesHTML = "<div id=\"success-messages\">";
        for (let success of successes) {
            successesHTML += `<p>${success}</p>`;
        }
        
        let data = await fs.readFile(filePath, "utf-8");

        // insert error messages
        data = data.replace("<div id=\"error-messages\">", errorsHTML);

        // insert success messages
        data = data.replace("<div id=\"success-messages\">", successesHTML);

        res.setHeader("Content-type", "text/html");
        res.write(data);
        res.end();
    });
};

// route handler for GET /verifyDecodeJWT
const getDecodeJWT = (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.statusCode = 200;
    res.write(JSON.stringify(req.user));
    res.end();
};

// route handler for GET styles
const getStylesHandler = async (req, res) => {
    try {
        const filePath = path.join(__dirname, "public", "styles", req.url);
        const data = await fs.readFile(filePath);
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/css");
        res.write(data);
        res.end();    
    }
    catch (err) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "text/plain");
        res.write("styles not found");
        res.end();    
    }
};

// not found Handler
const notFoundHandler = async (req, res) => {
    res.statusCode = 404;
    res.setHeader("Content-type", "text/html");
    const filePath = path.join(__dirname, "public", "main", "notFound.html");
    const data = await fs.readFile(filePath);
    res.write(data);
    res.end();
};

// middleware to verify token and get user data if token valid
const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader.split(' ')[1];

        const resp = await axios({
            method: "GET",
            url: `http://${SERVER_ADDRESS}:${SERVER_PORT}/verifyDecodeJWT`,
            headers: {
                "Authorization": `Bearer ${token}`,
            }
        });
        
        req.user = resp.data;
        req.token = token;
        console.log("Verified token");
        next();
    }
    catch (error) {
        console.log("Token invalid");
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

// middleware to verify user
const isUser = (req, res, next) => {
    if (req.user.accountType === "user") { 
        next();
    } else {
        res.statusCode = 403;
        res.end();
    }
};

const server = http.createServer(async (req, res) => {
    console.log(`${req.url} ${req.method}`);

    if (req.url === "/" && req.method === "GET") {
        getIndexHandler(req, res);
    }
    else if (req.url === "/register" && req.method === "GET") {
        getRegisterHandler(req, res);
    }
    else if (req.url === "/register" && req.method === "POST") {
        createUserHandler(req, res);
    }
    else if (req.url === "/login" && req.method === "GET") {
        getLoginHandler(req, res);
    }
    else if (req.url === "/login" && req.method === "POST") {
        loginHandler(req, res);
    }
    else if (req.url === "/userPage" && req.method === "GET") {
        getUserPageHandler(req, res);
    }
    else if (req.url === "/userPage/protected" && req.method === "GET") {
        verifyToken(req, res, () => {
            isUser(req, res, () => {
                getUserProtectedHandler(req, res);
            });
        });
    }
    else if (req.url === "/adminPage/protected" && req.method === "GET") {
        verifyToken(req, res, () => {
            isAdmin(req, res, () => {
                getAdminProtectedHandler(req, res);
            });
        });
    }
    else if (req.url === "/verifyDecodeJWT" && req.method === "GET") {
        verifyToken(req, res, () => {
            getDecodeJWT(req, res);
        });
    }
    else if (req.url === "/updateUser" && req.method === "POST") {
        verifyToken(req, res, () => {
            updateUserHandler(req, res);
        });
    }
    else if (req.url.includes("/deleteUser/") && req.method === "DELETE") {
        verifyToken(req, res, () => {
            deleteUserHandler(req, res);
        });
    }
    else if (req.url.includes("/updateUser/") && req.method === "GET") {
        getUpdateUserIdHandler(req, res);
    }
    else if (req.url.includes("/updateUser/") && req.method === "POST") {
        verifyToken(req, res, () => {
            isAdmin(req, res, () => {
                updateUserIdHandler(req, res);
            });
        });
    }
    else if (req.url.includes("/updateUserForm/") && req.method === "GET") {
        verifyToken(req, res, () => {
            isAdmin(req, res, () => {
                getUpdateUserFormHandler(req, res);
            });
        });
    }
    else if (req.url === "/adminPage" && req.method === "GET") {
        getAdminPageHandler(req, res);
    }
    else if (req.url.includes(".css") && req.method === "GET") {
        getStylesHandler(req, res);
    }
    else {
        notFoundHandler(req, res);
    }
});

server.listen(PORT, ADDRESS, () => {
    console.log(`Server running on port ${PORT}`);
});