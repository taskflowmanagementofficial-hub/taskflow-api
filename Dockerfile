FROM node:20-slim

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm install --production

# Copy source code
COPY . .

# Expose port (Hugging Face requires 7860)
EXPOSE 7860

# Environment variables
ENV PORT=7860
ENV NODE_ENV=production

# Start the server
CMD ["node", "server.js"]
