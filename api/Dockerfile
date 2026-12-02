FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
# 服务器在 CN，npmjs 直连经常在 tarball 阶段断流（npm error Exit handler never called!）；
# 默认走 npmmirror，锁文件里的 integrity 不变，需要时可用 --build-arg NPM_REGISTRY=... 覆盖。
ARG NPM_REGISTRY=https://registry.npmmirror.com
RUN npm ci --omit=dev --registry=$NPM_REGISTRY
COPY index.js auth.js schemes.js study.js prefs.js ./
CMD ["node", "index.js"]
