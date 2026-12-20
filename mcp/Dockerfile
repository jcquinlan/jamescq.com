# Pinned to a major version, so a new Bun release cannot change the build.
FROM oven/bun:1

WORKDIR /app

# Install exactly what bun.lock names. Without the lockfile every build took
# the newest version of each package, untested.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY src ./src

ENV MCP_PORT=3002
EXPOSE 3002

CMD ["bun", "run", "deploy"]
