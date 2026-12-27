# --- Step 1: build. This part is thrown away afterwards. ---
FROM node:24-alpine AS build
WORKDIR /app

# Install packages first. Docker reuses this step until package.json changes.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# The website calls the API at the same address it was loaded from.
ENV VITE_API_URL=/api
RUN npx vite build

# Pack the server and its packages into one JavaScript file.
RUN npx esbuild server/index.ts --bundle --platform=node --outfile=server.cjs

# --- Step 2: run. Only the finished files, so the image stays small. ---
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY --from=build /app/server.cjs ./
USER node
EXPOSE 5000
CMD ["node", "server.cjs"]
