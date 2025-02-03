const express = require('express');
const fs = require('fs');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 5000;
const saveFile = 'data/meetings.json';

// Middleware
app.use(cors());
app.use(bodyParser.json());

app.post('/tmp/save', (req, res) => {
    const newData = req.body;

    fs.readFile(saveFile, 'utf-8', (err, data) => {
        if (err) {
            return res.status(500).send('Failed to read data');
        }
        const saved = data ? JSON.parse(data) : [];

        if (newData.newUser && newData.meetingID) {
            saved.map(entry => {
                if (newData.meetingID == entry.meetingID) {
                    entry.users.push(newData.newUser);
                    return entry;
                } 
                return entry;
            })
            fs.writeFile(saveFile, JSON.stringify(saved, null, 2), err => {
                if (err) {
                    return res.status(500).send('Failed to save data');
                }
                res.send('Data saved successfully!');
            });
        }
        else {
            saved.push(newData);
            fs.writeFile(saveFile, JSON.stringify(saved, null, 2), err => {
                if (err) {
                    return res.status(500).send('Failed to save data');
                }
                res.send('Data saved successfully!');
            });
        }
    })
});

app.get('/tmp/save', (req, res) => {

    fs.readFile(saveFile, 'utf8', (err, data) => {
        if (err) {
            return res.status(500).send('Failed to read the data file');
        }
        const jsonData = data ? JSON.parse(data) : [];
        res.json(jsonData);
    });

});

app.get("/", function(request,response) {
    response.send("Server Running!");
})

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});