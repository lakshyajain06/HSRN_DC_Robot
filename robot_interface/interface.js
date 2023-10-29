/* eslint-disable no-undef */

const config = require('../../../config/configure')
const corelink = require('../../../clients/javascript/corelink.lib')

const workspace = 'Holodeck'
const protocol = 'udp'
const credentials = { username: 'Testuser', password: 'Testpassword' }
const typeSender = 'robotControl'
const typeRecevier = ['robotVideo']

let left = 0
let right = 0

const video = document.getElementById('video')
const mediaSource = new MediaSource()
video.src = URL.createObjectURL(mediaSource)
// eslint-disable-next-line no-unused-vars
let sourcebuffer

console.log('hello')

const config = {}
config.username = 'Testuser'
config.password = 'Testpassword'
config.host = 'corelink.hpc.nyu.edu'
config.port = 20012

const run = async () => {
  console.log("Called run function.")
  sourceBuffer = mediaSource.addSourceBuffer('video/webm;codecs=vp9')

  console.log('in async')
  if (await corelink.connect(credentials, config).catch((err) => { console.log(err) })) {
    console.log('connected')
    const sender = await corelink.createSender({
      workspace,
      protocol,
      type: typeSender,
    }).catch((err) => { console.log(err) })
    console.log('sender')

    await corelink.createReceiver({
      workspace, protocol, type: typeRecevier, echo: true, alert: false,
    }).catch((err) => { console.log(err) })

    corelink.on('data', (streamID, data) => {
      console.log('streamID', streamID)
      sourceBuffer.appendBuffer(data)
    })

    const stdin = process.openStdin()
    if (stdin.isTTY) stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')

    stdin.on('data', (key) => {
      console.log(key.charCodeAt(0))
      console.log(key.charCodeAt(1))
      console.log(key.charCodeAt(2))
      console.log(key.charCodeAt(3))
      if (key === '\u0003') process.exit()

      if (key.charCodeAt(0) === 100) {
        corelink.send(sender, Buffer.from(JSON.stringify({ left, right, dock: true })))
      }

      if ((key.charCodeAt(0) === 27) && (key.charCodeAt(1) === 91)) {
        if ((key.charCodeAt(2) === 65)) {
          left += 40
          right += 40
          console.log(sender, 'Faster', left, right)
          console.log(JSON.stringify({ left, right }))
          corelink.send(sender, Buffer.from(JSON.stringify({ left, right })))
        }
        if ((key.charCodeAt(2) === 66)) {
          left -= 40
          right -= 40
          console.log('Slower', left, right)
          corelink.send(sender, Buffer.from(JSON.stringify({ left, right })))
        }
        if ((key.charCodeAt(2) === 67)) {
          left += 10
          right -= 10
          console.log('Left', left, right)
          corelink.send(sender, Buffer.from(JSON.stringify({ left, right })))
        }
        if ((key.charCodeAt(2) === 68)) {
          left -= 10
          right += 10
          console.log('Right', left, right)
          corelink.send(sender, Buffer.from(JSON.stringify({ left, right })))
        }
      }
    })

    setInterval(() => {
      console.log('Timeout', left, right)
      corelink.send(sender, Buffer.from(JSON.stringify({ left, right })))
    }, 20000)
  }
}

// mediaSource.addEventListener('sourceopen', run)
run()
