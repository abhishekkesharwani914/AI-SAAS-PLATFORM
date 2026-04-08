const express = require('express');
const app = express();
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');
const session = require('express-session');
const errorHandler = require('./middlewares/errorHandler.js');

const authRoutes = require('./routes/authroutes.js');

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(helmet());
app.use(session({
    secret:process.env.SESSION_SECRET, // Replace with a strong secret
    resave: false,
    saveUninitialized: false,
}));

const baseUrl = '/api/v1';
app.use(`${baseUrl}/auth`, authRoutes);

app.use(errorHandler);
app.use(morgan('combined'));
module.exports = app;
