FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY mcp ./mcp
COPY bin ./bin
ENTRYPOINT ["node", "mcp/server.js"]
