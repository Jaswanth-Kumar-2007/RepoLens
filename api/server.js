// Deprecated entry point. The old unauthenticated server that lived here trusted
// a client-supplied X-User-Id header and allowed any origin; it was removed.
// This file now starts the real server so nothing can run the insecure one.
import { createApp } from './server-auth.js'

const { server, port } = createApp()
server.listen(port, () => console.log(`Repo Lens API listening on http://localhost:${port}`))
