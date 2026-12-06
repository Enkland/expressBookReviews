const express = require('express');
const jwt = require('jsonwebtoken');
const session = require('express-session')
const customer_routes = require('./router/auth_users.js').authenticated;
const JWT_SECRET = require('./router/auth_users.js').JWT_SECRET;
const genl_routes = require('./router/general.js').general;

const app = express();

app.use(express.json());

app.use("/customer",session({secret:"fingerprint_customer",resave: true, saveUninitialized: true}))

// Every /customer/auth/* route needs a logged-in session.
// On login the JWT is stored in req.session.authorization; here it is verified
// and the username is attached to the request for the review handlers.
app.use("/customer/auth/*", function auth(req,res,next){
    const authorization = req.session.authorization;
    if (!authorization || !authorization.accessToken) {
        return res.status(403).json({ message: "User not logged in" });
    }
    jwt.verify(authorization.accessToken, JWT_SECRET, (err, payload) => {
        if (err) {
            return res.status(403).json({ message: "User not authenticated" });
        }
        req.user = payload.username;
        next();
    });
});

const PORT = process.env.PORT || 5000;

app.use("/customer", customer_routes);
app.use("/", genl_routes);

app.listen(PORT,()=>console.log("Server is running on port " + PORT));
