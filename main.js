const mongoConnectionString = 'mongodb://127.0.0.1/agenda';

const agenda = new Agenda({ db: { address: "mongodb://127.0.0.1/agenda" } });

agenda.define('startMeeting', async job => {
  
});
