FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN mkdir -p uploads/avatars uploads/logos uploads/media uploads/videos uploads/csv
EXPOSE 5000
CMD ["node", "server.js"]
