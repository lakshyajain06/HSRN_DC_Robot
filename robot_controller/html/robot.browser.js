/* eslint-disable */
// let document
console.log('Starting robot CoreLink setup.')
document.getElementById('startdiv').style.visibility = 'visible'

let networkname = null
const token = ''
const config = {}
config.username = 'Testuser'
config.password = 'Testpassword'
config.host = 'corelink.hpc.nyu.edu'
config.port = 20012
let connected = false
let tryCorelink = false
let statusData = {}

const workspace = 'Holodeck'
const protocol = 'ws'
const datatype = ['robotDataBus']

const videoDatatype = 'robotVideo'

const video = document.querySelector('video')
const mediaSource = new MediaSource()
video.src = URL.createObjectURL(mediaSource)
// eslint-disable-next-line no-unused-vars
let senderid

// eslint-disable-next-line no-multi-assign
const constraints = window.constraints = {
  audio: false,
  video: true,
}

if (localStorage.getItem('server') == null) { localStorage.setItem('server', 'corelink.hpc.nyu.edu') }
localStorage.setItem('server', 'corelink.hpc.nyu.edu')
console.log("localStorage server: ", localStorage.getItem('server'))
if (localStorage.getItem('port') == null) { localStorage.setItem('port', '20012') }
localStorage.setItem('port', '20012')
if (localStorage.getItem('username') == null) { localStorage.setItem('username', '') }
localStorage.setItem('username', 'Testuser')
if (localStorage.getItem('password') == null) { localStorage.setItem('password', '') }
localStorage.setItem('password', 'Testpassword')
if (localStorage.getItem('token') == null) { localStorage.setItem('token', '') }
document.getElementById('server').setAttribute('value', localStorage.getItem('server'))
document.getElementById('port').setAttribute('value', localStorage.getItem('port'))
document.getElementById('username').setAttribute('value', localStorage.getItem('username'))
document.getElementById('password').setAttribute('value', localStorage.getItem('password'))

function clean() {
  document.getElementById('startdiv').style.visibility = 'hidden'
  document.getElementById('logindiv').style.visibility = 'hidden'
  document.getElementById('setupdiv').style.visibility = 'hidden'
  document.getElementById('connectdiv').style.visibility = 'hidden'
  document.getElementById('corelinkdiv').style.visibility = 'hidden'
  document.getElementById('readydiv').style.visibility = 'hidden'
  document.getElementById('videodiv').style.visibility = 'hidden'
  document.getElementById('inusediv').style.visibility = 'hidden'
}

function errorMsg(msg, error) {
  const errorElement = document.getElementById('statusdiv')
  errorElement.innerHTML = `<error>${msg}</error>`
  if (typeof error !== 'undefined') {
    console.error(error)
  }
  document.getElementById('statusdiv').style.visibility = 'visible'
}

function handleError(error) {
  if (error.name === 'ConstraintNotSatisfiedError') {
    const v = constraints.video
    errorMsg(`The resolution ${v.width.exact}x${v.height.exact} px is not supported by your device.`)
  } else if (error.name === 'NotAllowedError') {
    errorMsg('Permissions have not been granted to use your camera and '
      + 'microphone, you need to allow the page access to your devices in '
      + 'order for the demo to work.')
  }
  errorMsg(`getUserMedia error: ${error.name}`, error)
}


async function initVideo() {
  senderid = await corelink.createSender({
    workspace, protocol, type: videoDatatype, echo: true, alert: true,
  }).catch((err) => { console.log(err) })

  try {
    console.log('constraints', constraints)
    const stream = await navigator.mediaDevices.getUserMedia(constraints)
    const options = {
      audioBitsPerSecond: 128000,
      videoBitsPerSecond: 2500000,
      mimeType: 'video/webm;codecs=vp9',
    }
    const mediaRecorder = new MediaRecorder(stream, options)
    mediaRecorder.ondataavailable = (data) => {
      data.data.arrayBuffer().then((buffer) => {
        corelink.send(senderid, buffer)
      })
    }
    mediaRecorder.start(50)
    const videoTracks = stream.getVideoTracks()
    console.log('Got stream with constraints:', constraints)
    console.log(`Using video device: ${videoTracks[0].label}`)
  } catch (er) {
    handleError(er)
  }
}

function cleanError() {
  document.getElementById('statusdiv').style.visibility = 'hidden'
}

async function ready() {
  clean()
  console.log('ready')
  document.getElementById('readydiv').style.visibility = 'visible'
  // send the login information to the robot controller
  // console.log(await fetch('login', {
  //   method: 'POST',
  //   cache: 'no-cache',
  //   headers: {
  //     // server: localStorage.getItem('server'),
  //     // port: localStorage.getItem('port'),
  //     // username: localStorage.getItem('username'),
  //     // password: localStorage.getItem('password'),
  //     server: 'corelink.hpc.nyu.edu',
  //     port: 20012,
  //     username: 'Testuser',
  //     password: 'Testpassword',
  //   },
  // }))
  await corelink.createReceiver({
    workspace, protocol, type: datatype, echo: true, alert: true,
  }).catch((err) => { console.log(err) })

  corelink.on('receiver', async (data) => {
    console.log('new stream', data.streamID)
    await corelink.subscribe({ streamIDs: [data.streamID] }).catch((err) => { console.log(err) })
  })

  
  corelink.on('data', (streamID, data) => {
    const { left, right } = JSON.parse(data)
    const { dock } = JSON.parse(data)
    console.log('data', left, right)
  })
  console.log('Robot data bus ready.')
}

async function tryLogin() {
  clean()
  console.log('Corelink login check.')
  document.getElementById('corelinkdiv').style.visibility = 'visible'
  localStorage.setItem('server', document.getElementById('server').value)
  localStorage.setItem('port', document.getElementById('port').value)
  localStorage.setItem('username', document.getElementById('username').value)
  localStorage.setItem('password', document.getElementById('password').value)
  try {
    console.log('Trying to log in')
    tryCorelink = true
    corelink.connect({ username: localStorage.getItem('username'), password: localStorage.getItem('password') }, { ControlPort: localStorage.getItem('port'), ControlIP: localStorage.getItem('server') })
      .catch((e, b) => {
        console.log('This is an Error', e, b)
        login()
      })
      .then(() => {
        connected = true
        tryCorelink = false
        console.log('Done logging in.')
        ready()
      })
  } catch (e) {
    console.log('Error loggin in')
    return false
  }
}

async function login() {
  console.log('Login screen.')
  clean()
  cleanError()
  if (tryCorelink
      || localStorage.getItem('username') == ''
      || localStorage.getItem('password') == ''
      || localStorage.getItem('server') == ''
      || localStorage.getItem('port') == '') {
    console.log('Ask login.')
    document.getElementById('logindiv').style.visibility = 'visible'
    tryCorelink = false
  } else tryLogin()
}

async function setup() {
  console.log('Setup')
  if (navigator.onLine) {
    console.log('In Setup.')
    if (await tryLogin()) ready()
    else login()
  } else {
    clean()
    document.getElementById('networkpassword').value = ''
    document.getElementById('startdiv').style.visibility = 'visible'
    console.log('Setup network')
    const networks = await (await fetch('networks')).json()
    // Put networks in the dropdown box
    const select = document.getElementById('networkname')
    const length = select.options.length - 1
    for (i = length; i >= 0; i -= 1) select.options[i] = null
    const el = document.createElement('option')
    el.textContent = 'Please select a network'
    select.appendChild(el)
    for (i in networks) {
      if (networks[i][1] !== '') {
        const el = document.createElement('option')
        el.textContent = `${networks[i][1]} (${networks[i][2]}) ${networks[i][0]}`
        el.value = networks[i][1]
        if (networks[i][1] === networkname) el.setAttribute('selected', 'selected')
        select.appendChild(el)
      }
    }
    clean()
    document.getElementById('setupdiv').style.visibility = 'visible'
  }
}

// async function disconnect() {
//   clean()
//   tryCorelink = false
//   await fetch('disconnect')
// }

// async function poweroff() {
//   console.log("hello")
//   clean()
//   await fetch('poweroff')
// }

async function poweroff() {
  console.log("powered off")
  clean();
  await fetch('poweroff');
}

async function disconnect() {
  console.log("disconnected")
  // Implement the disconnect function as needed
}

// Add event listeners to the buttons
document.getElementById('poweroffButton').addEventListener('click', poweroff);
document.getElementById('disconnectButton').addEventListener('click', disconnect);


async function connect() {
  clean()
  console.log('connect')
  document.getElementById('connectdiv').style.visibility = 'visible'
  networkname = document.getElementById('networkname')
  networkname = networkname.options[networkname.selectedIndex].value
  const networkpassword = document.getElementById('networkpassword').value
  setTimeout(() => { if (!navigator.onLine) setup() }, 10000)
  const connect = await (await fetch('connect', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json;charset=utf-8',
      networkname,
      networkpassword,
    },
  })).text()
}

window.addEventListener('online', (e) => {
  console.log('And we\'re back :).')
  login()
}, false)

window.addEventListener('offline', (e) => {
  console.log('Connection is down.')
  setup()
}, false)

corelink.on('close', (e) => {
  if (tryCorelink) document.getElementById('statusdiv').innerHTML = '<error>Login unsuccessful. Please make sure server and port are correct.</error>'
  else document.getElementById('statusdiv').innerHTML = '<error>Is there still a connection to the server?</error>'
  connected = false
  document.getElementById('statusdiv').style.visibility = 'visible'
  if (navigator.onLine) login()
  else setup()
})

setup()

async function robotStatus() {
  statusData = await (await fetch('status')).json()
  // console.log("I'm here.")
  if (statusData.status == 'use') {
    if (document.getElementById('readydiv').style.visibility == 'visible') {
      console.log('Robot now in use.')
      clean()
      document.getElementById('inusediv').style.visibility = 'visible'
      // starting to send video, so users can see the video
      initVideo()
    }
    document.getElementById('user').innerText = `Robot in use by ${statusData.user}.`
  }
  if (statusData.status == 'ready') {
    if (document.getElementById('inusediv').style.visibility == 'visible') {
      clean()
      document.getElementById('readydiv').style.visibility = 'visible'
    }
  }
  setTimeout(robotStatus, 3000)
}

setTimeout(robotStatus, 3000)
