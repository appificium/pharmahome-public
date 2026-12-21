# PharmaHome — immagine demo self-hosted
# Build statica Vite servita da nginx. Nessuna chiave nel bundle: la
# configurazione Supabase avviene a runtime dal setup guidato in-app
# (in alternativa si possono passare VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
# come build args, ma il setup guidato ha precedenza).

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_SUPABASE_URL=""
ARG VITE_SUPABASE_ANON_KEY=""
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
