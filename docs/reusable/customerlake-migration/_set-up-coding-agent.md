### Set up your coding agent

A coding agent is recommended. It does most of the work in copying your events and checking the data. You can do every step without one.

1. Use [Claude Code](https://claude.com/product/claude-code), [Cursor](https://cursor.com/), or [Codex](https://openai.com/codex).
2. Install the Snowplow plugin:

   ```bash
   npx plugins add snowplow/skills
   ```

3. The first time the agent uses it, a browser window opens. Log in to [Snowplow Console](https://console.snowplowanalytics.com) to authorize it.

![Snowplow Console home page, showing the Snowplow Assistant prompt box and the install command for the Snowplow MCP server and skills](images/console-home-agent-setup.png)

*The Console home page, where you'll find the install command for the Snowplow MCP server and skills.*

The plugin installs the [Snowplow MCP server](/docs/ai/snowplow-mcp/index.md), which connects the agent to your Snowplow account, and the Snowplow [skills](/docs/ai/skills/index.mdx), which hold Snowplow's tested setup steps and tracking design guidance.
