# Етап 1: встановлюємо залежності та збираємо React-застосунок.
FROM node:22-alpine AS build

WORKDIR /app

# Копіюємо маніфест залежностей окремо, щоб Docker міг кешувати цей шар.
COPY package*.json ./
RUN npm install

# Копіюємо код та створюємо оптимізовану production-збірку.
COPY . .
RUN npm run build

# Етап 2: використовуємо стабільний образ Nginx для роздачі статичних файлів.
FROM nginx:stable-alpine

# Замінюємо стандартну конфігурацію Nginx нашою конфігурацією.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Переносимо зібраний сайт із першого етапу в папку Nginx.
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
