/* eslint-disable no-unused-vars */
/* eslint-disable max-len */
/* eslint-disable import/no-unresolved */

const express = require('express')
const app = express()
const port = 80

const create = require('create2')
// const http = require('http')
const staticFileServer = require('node-static')
const csv = require('csv-string')
const { exec } = require('child_process')
const control = require('./corelink.lib.js')
const cors = require('cors');

process.chdir(__dirname)

const robotClientConfig = {
  login : {username: "Testuser", password: "Testpassword"},
  workspace : 'Holodeck',
  protocol : {},
  portIPConfigs : {ControlPort: 20012, ControlIP: '127.0.0.1'},
  datatype : ['robotControl']
}
// const workspace = 'Holodeck'
// const protocol = 'udp'
let credentials = {}
// const config = { ControlPort: 20012 }
// const datatype = ['robotControl']
const options = {}
let networks = []
let disconnect = ''
let robot = null
// const robotReady = false
let corelinkReady = false
const status = { status: 'booting', user: 'none' }
let left = 0
let right = 0
let leftSpeed = 0
let rightSpeed = 0
let dock = 'dock'

let precisionTime = process.hrtime.bigint()

function driveRobot() {
  robot.full()
  if (process.hrtime.bigint() - precisionTime > 130000000) {
    left = 0
    right = 0
  }
  // console.log('rightdiff', Math.round((right - rightSpeed) / 10))
  if (left > leftSpeed) leftSpeed += (Math.round((left - leftSpeed) / 2) < 1 ? 1 : Math.round((left - leftSpeed) / 2))
  if (left < leftSpeed) leftSpeed += (Math.round((left - leftSpeed) / 2) > -1 ? -1 : Math.round((left - leftSpeed) / 2))
  if (right > rightSpeed) rightSpeed += (Math.round((right - rightSpeed) / 2) < 1 ? 1 : Math.round((right - rightSpeed) / 2))
  if (right < rightSpeed) rightSpeed += (Math.round((right - rightSpeed) / 2) > -1 ? -1 : Math.round((right - rightSpeed) / 2))
  console.log(left, leftSpeed, right, rightSpeed)
  // console.log(dock)
  // if (dock !== 'dock') robot.driveSpeed(leftSpeed, rightSpeed)
  robot.driveSpeed(leftSpeed, rightSpeed)
  setTimeout(driveRobot, 100)
}

// setTimeout(driveRobot, 2000)

const robotConnected = async (robotHandle) => {
  console.log('Robot connected')
  robot = robotHandle
  robot.full()
  // console.log(robot)
  const robotReady = true
  status.status = 'ready'
  driveRobot()
}

create.debug = true
create.inputMode = 0
create.serial = {
  baudRate: 57600, dataBits: 8, parity: 'none', stopBits: 1, flowControl: 0,
}
console.log('Connecting to Robot.')
const SerialPort = require('serialport');
const { rootCertificates } = require('tls')

SerialPort.list()
  .then(ports => {
    console.log("Available Serial Ports:");
    ports.forEach((port, index) => {
      console.log(`${index + 1}. ${port.path}`);
    });

    // Ask the user to choose a port
    const readline = require('readline').createInterface({
      input: process.stdin,
      output: process.stdout
    });

    readline.question('Choose a serial port (enter the number): ', choice => {
      const chosenPort = ports[parseInt(choice) - 1];
      if (chosenPort) {
        create.open(`${chosenPort.path}`, robotConnected)
      } else {
        console.log('Invalid choice. Exiting...');
      }
      readline.close();
    });
  })
  .catch(err => {
    console.error(err);
  });


/**
 * Executes a shell command and return it as a Promise.
 * @param cmd {string}
 * @return {Promise<string>}
 */
function execCommand(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, (error, stdout, stderr) => {
      if (error) {
        console.warn(error)
        reject(stderr)
      }
      resolve(stdout)
    })
  })
}

const run = async () => {
  console.log('running')
  try {
    robot.safe()
  } catch (e) {
    const robotReaady = false
  }
  console.log('credentials', credentials)
  console.log('config', config)
  if (await control.connect(credentials, config).catch((err) => { console.log('Error:', err) })) {
    console.log('Corelink connected.')
    await control.createReceiver({
      workspace, protocol, type: datatype, echo: true, alert: true,
    }).catch((err) => { console.log(err) })


    console.log("RECEIVER (ROBOT) TESTING:", workspace, protocol, datatype)
    
    control.on('receiver', async (data) => {
      console.log("IN RECEIVER")
      console.log('new stream', data.streamID)
      await control.subscribe({ streamIDs: [data.streamID] }).catch((err) => { console.log(err) })
      status.user = data.user
      status.status = 'use'
    })

    control.on('data', (streamID, data) => {
      // console.log("IN DATA ")
      precisionTime = process.hrtime.bigint()
      const decodedData = JSON.parse(data)
      left = decodedData.left
      right = decodedData.right
      dock = decodedData.dock
      if (typeof dock !== 'undefined') {
        if (dock === 'dock') {
          console.log("Robot is docked")
          robot.autoDock()
        }
        if (dock === 'undock') {
          console.log("Robot is undocked")
          robot.safe()
        }
      }
      console.log('data', left, right, dock)
    })
    corelinkReady = true
    console.log('Ready.')
  } else console.log('Corelink not connected.')
}

app.get('/connect', async (req, res) => {
  console.log("run()");
  if (await control.connect(robotClientConfig.login, robotClientConfig.config).catch((err) => { console.log('Error:', err) })) {
      console.log('Corelink connected.')
  }

})

app.get('/', function(req, res) {
  res.sendFile(path.join(__dirname, '/html/index.html'));
});

app.listen(port, () => {
console.log(`Example app listening on port ${port}`)
})


const fileServer = new staticFileServer.Server('./html')

const httpServer = http.createServer(options, async (req, res) => {
  // console.log(`New Request... ${req.connection.remoteAddress} ${req.method} ${req.url}`)
  cors()(req, res, async () => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type');
    res.setHeader('Access-Control-Allow-Credentials', true);

    switch (req.url) {
      case '/networks':
        networks = ''
        networks = await execCommand('nmcli -g in-use,ssid,rate -c no device wifi list').catch((e) => {
          console.log(`error: ${e}`)
          process.exit()
        })
        if (typeof networks === 'undefined') networks = []
        else {
          console.log('networks', networks)
          networks = csv.parse(networks, ':')
          console.log(networks)
        }

        res.writeHead(200)
        res.end(JSON.stringify(networks))
        return
      case '/connect':
        console.log('Connecting to network:', req.headers.networkname)
        try {
          await execCommand(`nmcli device wifi connect ${req.headers.networkname} password ${req.headers.networkpassword}`)
          res.writeHead(200)
          res.end('ok.')
        } catch (e) {
          console.log(`error: ${e}`)
          res.writeHead(200)
          res.end(e)
        }
        break
      case '/disconnect':
        disconnect = await execCommand('iwgetid -r')
        console.log('Disconnecting network:', disconnect)
        try {
          await execCommand(`nmcli con down id ${disconnect}`)
          res.writeHead(200)
          res.end('ok.')
        } catch (e) {
          console.log(`error: ${e}`)
          res.writeHead(200)
          res.end(e)
        }
        break
      case '/poweroff':
        console.log('Poweroff.')
        try {
          await execCommand('poweroff')
          res.writeHead(200)
          res.end('ok.')
        } catch (e) {
          console.log(`error: ${e}`)
          res.writeHead(200)
          res.end(e)
        }
        break
      case '/login':
        console.log('corelinkReady', corelinkReady)
        if (!corelinkReady) {
          console.log('Connecting to Corelink')
          credentials = { username: 'Testuser', password: 'Testpassword' }
          config.ControlIP = '127.0.0.1'
          // credentials = { username: req.headers.username, password: req.headers.password }
          // config.ControlIP = req.headers.server
          console.log('credentials', credentials)
          console.log('config', config)
          // if (robotReady)
          run()
        }
        res.writeHead(200)
        res.end('ok.')
        break
      case '/status':
        res.writeHead(200)
        res.end(JSON.stringify(status))
        break
      case '/':
      case '/index.html':
        fileServer.serveFile('/index.html', 200, {}, req, res)
        return
      case '/style.css':
      case '/robot.browser.js':
      case '/poweroff.png':
      case '/settings.png':
        fileServer.serveFile(req.url, 200, {}, req, res)
        return
      default:
        res.writeHead(404, { 'Content-Type': 'text/plain' })
        res.end('404 - file not found')
    }
  });
})

console.log('Trying to bind 80.')
httpServer.listen(80, () => {
  console.log(`Server is running on localhost 80`);
});