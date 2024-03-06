const control = require('./corelink.lib.js')
const express = require('express')
const app = express()
const port = 3000
const path = require('path');

app.get('/connect', async (req, res) => {
    console.log("run()");
    if (await control.connect({username: "Testuser", password: "Testpassword"}, {ControlPort: 20012, ControlIP: "127.0.0.1"}).catch((err) => { console.log('Error:', err) })) {
        console.log('Corelink connected.')
    }

})

app.get('/', function(req, res) {
    res.sendFile(path.join(__dirname, '/html/index2.html'));
  });

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})