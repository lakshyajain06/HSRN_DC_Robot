import express from 'express';
const app = express();

import 'dotenv/config';
import Agenda from 'agenda';

const mongoConnectionString = process.env.MONGO_URI;

const agenda = new Agenda({ db: { address: mongoConnectionString } });

agenda.define('welcomeMessage', () => {
  console.log('Sending a welcome message every few seconds');
});

await agenda.start();

await agenda.every('5 seconds', 'welcomeMessage');

app.get('/', (req, res) => {
    res.send('Hello World');
})

app.post('/new_booking', (req, res) => {
  console.log('new_booking');
  console.log('body = ', req.body);
  res.send(req.body);
})

const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Running on PORT ${PORT}`);
})

