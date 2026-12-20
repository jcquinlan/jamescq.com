import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerSystemTools } from './system'
import { registerJournalTools } from './journal'

export function registerAllTools(server: McpServer) {
  registerSystemTools(server)
  registerJournalTools(server)
}
