# Pinned to a major version, so a new Bun release cannot change the build.
FROM oven/bun:1

RUN apt-get update && apt-get install -y docker.io && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install exactly what bun.lock names. Without the lockfile every build took
# the newest version of each package, untested.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY src ./src

ENV PORT=3001
EXPOSE 3001

CMD ["bun", "run", "deploy"]
