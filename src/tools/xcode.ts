import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { XcodeHandlers } from '../handlers/xcode.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

export function registerXcodeTools(server: McpServer): void {
  const handlers = new XcodeHandlers();

  server.registerTool(
    'list_schemes',
    {
      description: 'List all Xcode schemes in a project (.xcodeproj) or workspace (.xcworkspace)',
      inputSchema: z.object({
        projectPath: z.string().describe('Path to the .xcodeproj or .xcworkspace directory')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: false
      }
    },
    wrapToolHandler((args) => handlers.listSchemes(args))
  );
}
