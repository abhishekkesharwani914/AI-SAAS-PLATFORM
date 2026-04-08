const mongoose = require('mongoose');

const dbURI = process.env.MONGODB_URI;

const connectedDB = async () => {
    try{
        mongoose.connection.on('connected', () => {
            console.log('Connected to Database');
        });
        await mongoose.connect(dbURI);
    } catch (error) {
        console.error('Error connecting to Database:', error);
    }
}

module.exports = connectedDB;
