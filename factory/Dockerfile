# Code, Rollen, Vertraege und Skills. Secrets und Laufzeit bleiben draussen.
FROM node:24-alpine

# Modus und NODE_ENV sind hier beide gesetzt: `NODE_ENV` steuert Vite-Builds,
# `FACTORY_MODE` steuert den Daemon (Datenort, Fehlerform, CORS, Testhaken).
# Ohne `FACTORY_DATA_DIR` verweigert der Start im Produktionsmodus: das Image
# legt keine Datenbank im Programmbaum an. Compose setzt /data, ein nacktes
# `docker run` muss es selbst tun und erfaehrt den Grund im Log.
ENV NODE_ENV=production
ENV FACTORY_MODE=production
WORKDIR /app

COPY package.json ./
COPY factory ./factory
COPY skill ./skill

# Named Volume wird beim ersten Start mit diesem Besitz initialisiert.
RUN mkdir -p /data && chown -R node:node /data

USER node
EXPOSE 7717

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:7717/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "factory/server.mjs"]
