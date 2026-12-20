import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerSystemTools } from './system'
import { registerPostTools } from './posts'

export function registerAllTools(server: McpServer) {
  registerSystemTools(server)
  registerPostTools(server)
}
