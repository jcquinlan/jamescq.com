import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { api } from '../api-client'
import { log } from '../logger'

export function registerPostTools(server: McpServer) {
  server.tool(
    'post_list',
    'List blog posts, drafts included, with pagination',
    {
      page: z.number().int().positive().default(1).describe('Page number (default: 1)'),
      limit: z.number().int().positive().max(50).default(20).describe('Posts per page (default: 20, max: 50)'),
    },
    async ({ page, limit }) => {
      log('tool_invocation', { tool: 'post_list', page, limit })
      const data = await api.get(`/api/posts?page=${page}&limit=${limit}`)
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
    }
  )

  server.tool(
    'post_get',
    'Get a single blog post with full content',
    {
      id: z.number().int().positive().describe('Post ID'),
    },
    async ({ id }) => {
      log('tool_invocation', { tool: 'post_get', id })
      const data = await api.get(`/api/posts/${id}`)
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
    }
  )

  server.tool(
    'post_create',
    '[WRITE] Create a new blog post. It is a draft until is_public=true publishes it.',
    {
      title: z.string().describe('Post title'),
      content: z.string().describe('Post content (markdown supported)'),
      is_public: z.boolean().default(false).describe('Publish the post'),
      slug: z.string().optional().describe('URL slug (auto-generated from title if public and not provided)'),
      excerpt: z.string().optional().describe('Short excerpt for blog listing'),
    },
    async (params) => {
      log('tool_invocation', { tool: 'post_create', title: params.title })
      const data = await api.post('/api/posts', params)
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
    }
  )

  server.tool(
    'post_update',
    '[WRITE] Update an existing blog post',
    {
      id: z.number().int().positive().describe('Post ID'),
      title: z.string().describe('Updated title'),
      content: z.string().describe('Updated content'),
      is_public: z.boolean().optional().describe('Update public visibility'),
      slug: z.string().optional().describe('Update URL slug'),
      excerpt: z.string().optional().describe('Update excerpt'),
    },
    async ({ id, ...body }) => {
      log('tool_invocation', { tool: 'post_update', id })
      const data = await api.put(`/api/posts/${id}`, body)
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
    }
  )

  server.tool(
    'post_delete',
    '[WRITE] Permanently delete a blog post',
    {
      id: z.number().int().positive().describe('Post ID to delete'),
    },
    async ({ id }) => {
      log('tool_invocation', { tool: 'post_delete', id })
      const data = await api.delete(`/api/posts/${id}`)
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
    }
  )
}
