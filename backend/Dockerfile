FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN DATABASE_URL="postgresql://pariksha:pariksha_dev_password@postgres:5432/parikshahub?schema=public" npx prisma generate
RUN npm run build

EXPOSE 5000 5001 5002 5003

CMD ["npm", "start"]
