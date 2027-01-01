/* jshint camelcase: false */

import Protocol from 'bittorrent-protocol'
import utPex from '../index.js'
import test from 'tape'
import string2compact from 'string2compact'
import bencode from 'bencode'

test('wire.use(ut_pex())', (t) => {
  const wire = new Protocol()
  wire.pipe(wire)

  wire.use(utPex())

  t.ok(wire.ut_pex)
  t.ok(wire.ut_pex.start)
  t.ok(wire.ut_pex.stop)
  t.ok(wire.ut_pex.reset)
  t.ok(wire.ut_pex.addPeer)
  t.ok(wire.ut_pex.dropPeer)
  t.ok(wire.ut_pex.on)
  t.notOk(wire.ut_pex.peers)
  t.end()
})

// addPeer

test('should ignore when addPeer receives an invalid peer', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '?'
  pex.addPeer(peer)

  t.notOk(pex._localAddedPeers[peer])
  t.end()
})

test('should ignore when addPeer receives a peer that remote wire already sent us', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex._remoteAddedPeers[peer] = { ip: 4 }
  pex.addPeer(peer)

  t.notOk(pex._localAddedPeers[peer])
  t.end()
})

test('should add to localAddedPeers when addPeer', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex.addPeer(peer)

  t.ok(pex._localAddedPeers[peer])
  t.equal(pex._localAddedPeers[peer].flags, 0x00)
  t.end()
})

test('should add to localAddedPeers when addPeer with flags', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  const encodedFlags = 0x06
  const decodedFlags = {
    prefersEncryption: false,
    isSender: true,
    supportsUtp: true,
    supportsUtHolepunch: false,
    isReachable: false
  }

  pex.addPeer(peer, decodedFlags)

  t.ok(pex._localAddedPeers[peer])
  t.equal(pex._localAddedPeers[peer].flags, encodedFlags)
  t.end()
})

test('should add to localAddedPeers when addPeer6', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '[::1]:6889'
  pex.addPeer6(peer)

  t.ok(pex._localAddedPeers[peer])
  t.equal(pex._localAddedPeers[peer].flags, 0x00)
  t.end()
})

test('should add to localAddedPeers when addPeer6 with flags', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '[::1]:6889'
  const encodedFlags = 0x06
  const decodedFlags = {
    prefersEncryption: false,
    isSender: true,
    supportsUtp: true,
    supportsUtHolepunch: false,
    isReachable: false
  }

  pex.addPeer6(peer, decodedFlags)

  t.ok(pex._localAddedPeers[peer])
  t.equal(pex._localAddedPeers[peer].flags, encodedFlags)
  t.end()
})

test('should only remove from localDroppedPeers when addPeer receives a peer that the remote wire still has', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex._localDroppedPeers[peer] = { ip: 4 }
  pex.addPeer(peer)

  t.notOk(pex._localDroppedPeers[peer])
  t.notOk(pex._localAddedPeers[peer])
  t.end()
})

// dropPeer

test('should ignore when dropPeer receives an invalid peer', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '?'
  pex.dropPeer(peer)

  t.notOk(pex._localDroppedPeers[peer])
  t.end()
})

test('should ignore when dropPeer receives a peer that remote wire already sent us', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex._remoteDroppedPeers[peer] = { ip: 4 }
  pex.dropPeer(peer)

  t.notOk(pex._localDroppedPeers[peer])
  t.end()
})

test('should add to localDroppedPeers when dropPeer', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex.dropPeer(peer)

  t.ok(pex._localDroppedPeers[peer])
  t.end()
})

test('should add to localDroppedPeers when dropPeer6', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '[::1]:6889'
  pex.dropPeer6(peer)

  t.ok(pex._localDroppedPeers[peer])
  t.end()
})

test('should only remove from localAddedPeers when dropPeer receives a peer that the remote wire never got', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex._localAddedPeers[peer] = { ip: 4 }
  pex.dropPeer(peer)

  t.notOk(pex._localAddedPeers[peer])
  t.notOk(pex._localDroppedPeers[peer])
  t.end()
})

// onExtendedHandshake

test('should emit warning when onExtendedHandshake receives an invalid handshake', t => {
  t.plan(1)
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  pex.on('warning', (err) => {
    t.ok(err)
  })

  const handshake = {}
  pex.onExtendedHandshake(handshake)
})

test('should pass when onExtendedHandshake receives a valid handshake', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  pex.on('warning', (err) => {
    t.fail(err)
  })

  const handshake = { m: { ut_pex: 1 } }
  pex.onExtendedHandshake(handshake)

  t.end()
})

// onMessage

test('should ignore when onMessage invalid message', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  pex.on('peer', () => {
    t.fail()
  })

  pex.on('dropped', () => {
    t.fail()
  })

  const buf = Buffer.from([0x00])
  pex.onMessage(buf)

  t.end()
})

test('hould ignore when onMessage added and address already in remoteAddedPeers', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  const flags = 0x06
  pex._remoteAddedPeers[peer] = { ip: 4, flags }

  pex.on('peer', () => {
    t.fail()
  })

  const message = bencode.encode({ added: string2compact(peer), 'added.f': [flags] })
  const buf = Buffer.from(message)
  pex.onMessage(buf)

  t.end()
})

test('should add to remoteAddedPeers when onMessage added', t => {
  t.plan(6)
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  const encodedFlags = 0x06
  const decodedFlags = {
    prefersEncryption: false,
    isSender: true,
    supportsUtp: true,
    supportsUtHolepunch: false,
    isReachable: false
  }

  pex.on('peer', (_peer, _flags) => {
    t.equal(_peer, peer)
    t.deepEqual(_flags, decodedFlags)
  })

  const message = bencode.encode({ added: string2compact(peer), 'added.f': [encodedFlags] })
  const buf = Buffer.from(message)
  pex.onMessage(buf)

  t.notOk(pex._remoteDroppedPeers[peer])
  t.ok(pex._remoteAddedPeers[peer])
  t.equal(pex._remoteAddedPeers[peer].ip, 4)
  t.equal(pex._remoteAddedPeers[peer].flags, encodedFlags)
})

test('should add to remoteAddedPeers when onMessage includes added without flags', t => {
  t.plan(6)
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  const decodedFlags = {
    prefersEncryption: false,
    isSender: false,
    supportsUtp: false,
    supportsUtHolepunch: false,
    isReachable: false
  }

  pex.on('peer', (_peer, _flags) => {
    t.equal(_peer, peer)
    t.deepEqual(_flags, decodedFlags)
  })

  const message = bencode.encode({ added: string2compact(peer) })
  const buf = Buffer.from(message)
  pex.onMessage(buf)

  t.notOk(pex._remoteDroppedPeers[peer])
  t.ok(pex._remoteAddedPeers[peer])
  t.equal(pex._remoteAddedPeers[peer].ip, 4)
  t.equal(pex._remoteAddedPeers[peer].flags, undefined)
})

test('should add to remoteAddedPeers when onMessage added6', t => {
  t.plan(6)

  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '[::1]:6889'
  const encodedFlags = 0x06
  const decodedFlags = {
    prefersEncryption: false,
    isSender: true,
    supportsUtp: true,
    supportsUtHolepunch: false,
    isReachable: false
  }

  pex.on('peer', (_peer, _flags) => {
    t.equal(_peer, peer)
    t.deepEqual(_flags, decodedFlags)
  })

  const message = bencode.encode({ added6: string2compact(peer), 'added6.f': [encodedFlags] })
  const buf = Buffer.from(message)
  pex.onMessage(buf)

  t.notOk(pex._remoteDroppedPeers[peer])
  t.ok(pex._remoteAddedPeers[peer])
  t.equal(pex._remoteAddedPeers[peer].ip, 6)
  t.equal(pex._remoteAddedPeers[peer].flags, encodedFlags)
})

test('should add to removeAddedPeers when onMessage includes added6 without flags', t => {
  t.plan(6)

  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '[::1]:6889'
  const decodedFlags = {
    prefersEncryption: false,
    isSender: false,
    supportsUtp: false,
    supportsUtHolepunch: false,
    isReachable: false
  }

  pex.on('peer', (_peer, _flags) => {
    t.equal(_peer, peer)
    t.deepEqual(_flags, decodedFlags)
  })

  const message = bencode.encode({ added6: string2compact(peer) })
  const buf = Buffer.from(message)
  pex.onMessage(buf)

  t.notOk(pex._remoteDroppedPeers[peer])
  t.ok(pex._remoteAddedPeers[peer])
  t.equal(pex._remoteAddedPeers[peer].ip, 6)
  t.equal(pex._remoteAddedPeers[peer].flags, undefined)
})

test('should ignore when onMessage dropped and address already in remoteDroppedPeers', t => {
  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex._remoteDroppedPeers[peer] = { ip: 4 }

  pex.on('dropped', () => {
    t.fail()
  })

  const message = bencode.encode({ dropped: string2compact(peer) })
  const buf = Buffer.from(message)
  pex.onMessage(buf)

  t.end()
})

test('should add to remoteDroppedPeers when onMessage dropped', t => {
  t.plan(3)

  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex._remoteAddedPeers[peer] = { ip: 4 }

  pex.on('dropped', (_peer) => {
    t.equal(_peer, peer)
  })

  const message = bencode.encode({ dropped: string2compact(peer) })
  const buf = Buffer.from(message)
  pex.onMessage(buf)

  t.notOk(pex._remoteAddedPeers[peer])
  t.ok(pex._remoteDroppedPeers[peer])
})

test('should add to remoteDroppedPeers when onMessage dropped6', t => {
  t.plan(3)

  const Extension = utPex()
  const wire = new Protocol()
  const pex = new Extension(wire)

  const peer = '[::1]:6889'
  pex._remoteAddedPeers[peer] = { ip: 6 }

  pex.on('dropped', (_peer) => {
    t.equal(_peer, peer)
  })

  const message = bencode.encode({ dropped6: string2compact(peer) })
  const buf = Buffer.from(message)
  pex.onMessage(buf)

  t.notOk(pex._remoteAddedPeers[peer])
  t.ok(pex._remoteDroppedPeers[peer])
})

// _sendMessage

test('should not _sendMessage with empty added and empty dropped', t => {
  class ProtocolMock {
    extended () {
      t.fail('no message must be sent')
    }
  }

  const Extension = utPex()
  const wire = new ProtocolMock()
  const pex = new Extension(wire)

  pex._sendMessage()
  t.end()
})

test('should _sendMessage when a localAdded has an IPv4 address', t => {
  t.plan(2)

  class ProtocolMock {
    extended (ext, obj) {
      t.equal(ext, 'ut_pex')
      t.deepEqual(obj, {
        added: Buffer.from(string2compact(peer)),
        'added.f': Buffer.from([0x06]),
        dropped: Buffer.alloc(0),
        added6: Buffer.alloc(0),
        'added6.f': Buffer.alloc(0),
        dropped6: Buffer.alloc(0)
      })
    }
  }

  const Extension = utPex()
  const wire = new ProtocolMock()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex._localAddedPeers[peer] = { ip: 4, flags: 0x06 }

  pex._sendMessage()
})

test('should _sendMessage when multiple localAdded IPv4 addresses', t => {
  t.plan(2)

  class ProtocolMock {
    extended (ext, obj) {
      t.equal(ext, 'ut_pex')
      t.deepEqual(obj, {
        added: Buffer.from(string2compact([peerA, peerB])),
        'added.f': Buffer.from([0x06, 0x06]),
        dropped: Buffer.alloc(0),
        added6: Buffer.alloc(0),
        'added6.f': Buffer.alloc(0),
        dropped6: Buffer.alloc(0)
      })
    }
  }

  const Extension = utPex()
  const wire = new ProtocolMock()
  const pex = new Extension(wire)

  const peerA = '127.0.0.1:6889'
  pex._localAddedPeers[peerA] = { ip: 4, flags: 0x06 }

  const peerB = '127.0.0.1:6890'
  pex._localAddedPeers[peerB] = { ip: 4, flags: 0x06 }

  pex._sendMessage()
})

test('should _sendMessage when a localAdded has an IPv6 address', t => {
  t.plan(2)

  class ProtocolMock {
    extended (ext, obj) {
      t.equal(ext, 'ut_pex')
      t.deepEqual(obj, {
        added: Buffer.alloc(0),
        'added.f': Buffer.alloc(0),
        dropped: Buffer.alloc(0),
        added6: Buffer.from(string2compact(peer)),
        'added6.f': Buffer.from([0x06]),
        dropped6: Buffer.alloc(0)
      })
    }
  }

  const Extension = utPex()
  const wire = new ProtocolMock()
  const pex = new Extension(wire)

  const peer = '[::1]:6889'
  pex._localAddedPeers[peer] = { ip: 6, flags: 0x06 }

  pex._sendMessage()
})

test('should _sendMessage when multiple localAdded IPv6 addresses', t => {
  t.plan(2)

  class ProtocolMock {
    extended (ext, obj) {
      t.equal(ext, 'ut_pex')
      t.deepEqual(obj, {
        added: Buffer.alloc(0),
        'added.f': Buffer.alloc(0),
        dropped: Buffer.alloc(0),
        added6: Buffer.from(string2compact([peerA, peerB])),
        'added6.f': Buffer.from([0x06, 0x06]),
        dropped6: Buffer.alloc(0)
      })
    }
  }

  const Extension = utPex()
  const wire = new ProtocolMock()
  const pex = new Extension(wire)

  const peerA = '[::1]:6889'
  pex._localAddedPeers[peerA] = { ip: 6, flags: 0x06 }

  const peerB = '[::1]:6890'
  pex._localAddedPeers[peerB] = { ip: 6, flags: 0x06 }

  pex._sendMessage()
})

test('should _sendMessage when a localDropped has an IPv4 address', t => {
  t.plan(2)

  class ProtocolMock {
    extended (ext, obj) {
      t.equal(ext, 'ut_pex')
      t.deepEqual(obj, {
        added: Buffer.alloc(0),
        'added.f': Buffer.alloc(0),
        dropped: Buffer.from(string2compact(peer)),
        added6: Buffer.alloc(0),
        'added6.f': Buffer.alloc(0),
        dropped6: Buffer.alloc(0)
      })
    }
  }

  const Extension = utPex()
  const wire = new ProtocolMock()
  const pex = new Extension(wire)

  const peer = '127.0.0.1:6889'
  pex._localDroppedPeers[peer] = { ip: 4 }

  pex._sendMessage()
})

test('should _sendMessage when a localDropped has an IPv6 address', t => {
  t.plan(2)

  class ProtocolMock {
    extended (ext, obj) {
      t.equal(ext, 'ut_pex')
      t.deepEqual(obj, {
        added: Buffer.alloc(0),
        'added.f': Buffer.alloc(0),
        dropped: Buffer.alloc(0),
        added6: Buffer.alloc(0),
        'added6.f': Buffer.alloc(0),
        dropped6: Buffer.from(string2compact(peer))
      })
    }
  }

  const Extension = utPex()
  const wire = new ProtocolMock()
  const pex = new Extension(wire)

  const peer = '[::1]:6889'
  pex._localDroppedPeers[peer] = { ip: 6 }

  pex._sendMessage()
})

// limits

const addresses = (count, prefix = '10.0') => Array.from({ length: count }, (_, i) => `${prefix}.${i >> 8}.${i & 255}:6881`)
const addresses6 = count => Array.from({ length: count }, (_, i) => `[2001:db8::${(i + 1).toString(16)}]:6881`)

function setup () {
  const wire = new Protocol()
  wire.use(utPex())
  const peers = []
  wire.ut_pex.on('peer', peer => peers.push(peer))
  return { wire, pex: wire.ut_pex, peers }
}

test('should accept messages that the network delivers close together', t => {
  const { pex, peers } = setup()
  pex.on('warning', err => t.fail(err))

  for (const peer of addresses(6)) pex.onMessage(bencode.encode({ added: string2compact(peer) }))

  t.equal(peers.length, 6)
  t.end()
})

test('should disconnect a peer that sends too many messages', t => {
  t.plan(2)
  const { wire, pex } = setup()
  wire.on('close', () => t.pass('disconnected'))
  pex.on('warning', err => t.equal(err.message, 'Peer disconnected for sending PEX messages too frequently'))

  for (const peer of addresses(7)) pex.onMessage(bencode.encode({ added: string2compact(peer) }))
})

test('should accept a limited number of peers, and more when the remote peer drops some', t => {
  const { pex, peers } = setup()

  pex.onMessage(bencode.encode({ added: string2compact(addresses(20000)), added6: string2compact(addresses6(100)) }))
  t.equal(peers.length, 100, '50 for each IP version')

  pex.onMessage(bencode.encode({ added: string2compact(addresses(20, '10.1')), dropped: string2compact(addresses(20)) }))
  t.deepEqual(peers.slice(100), addresses(20, '10.1'))
  t.end()
})

test('should ignore dropped peers that the remote peer never sent', t => {
  const { pex } = setup()
  let dropped = 0
  pex.on('dropped', () => { dropped++ })

  pex.onMessage(bencode.encode({ dropped: string2compact(addresses(1000)), dropped6: string2compact(addresses6(1000)) }))

  t.equal(dropped, 0)
  t.equal(Object.keys(pex._remoteDroppedPeers).length, 0)
  t.end()
})

test('should send the first message immediately', t => {
  const wire1 = new Protocol()
  const wire2 = new Protocol()
  wire1.pipe(wire2).pipe(wire1)
  wire1.use(utPex())
  wire2.use(utPex())

  wire1.ut_pex.start() // does nothing before the handshake, but must not throw
  wire1.ut_pex.addPeer('127.0.0.1:6889')
  wire1.once('extended', () => wire1.ut_pex.start())
  wire2.ut_pex.on('peer', peer => {
    t.equal(peer, '127.0.0.1:6889')
    wire1.ut_pex.stop()
    t.end()
  })

  wire2.on('handshake', () => wire2.handshake(Buffer.from('01234567890123456789'), Buffer.from('12345678901234567890')))
  wire1.handshake(Buffer.from('01234567890123456789'), Buffer.from('01234567890123456789'))
})
