const path = require('path');

if (process.env.NODE_ENV !== 'production') {
    require('dotenv').config({ path: path.resolve(__dirname, '.env') });
}

const app = require('./app.js');
const PORT = process.env.PORT || 5000;
const connectedDB = require('./config/mongodb.js');

connectedDB();

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Your app is running at http://localhost:${PORT}`);
})
