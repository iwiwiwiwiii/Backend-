const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { db } = require('./src/models');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/products', require('./src/routes/products'));
app.use('/api/orders', require('./src/routes/orders'));

db.sync().then(function() {
  app.listen(process.env.PORT || 5000, function() {
    console.log('Сервер работает');
  });
}).catch(function(e) {
  console.log(e);
});