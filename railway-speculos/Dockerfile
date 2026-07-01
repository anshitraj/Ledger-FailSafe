FROM alpine:3.20 AS ethereum-app

ARG ETHEREUM_APP_VERSION=1.22.1

RUN apk add --no-cache ca-certificates curl
RUN mkdir -p /apps \
  && curl -fL "https://github.com/LedgerHQ/app-ethereum/releases/download/${ETHEREUM_APP_VERSION}/app-${ETHEREUM_APP_VERSION}-nanos2.elf" \
    -o /apps/ethereum.elf

FROM ghcr.io/ledgerhq/speculos:latest

COPY --from=ethereum-app /apps/ethereum.elf /apps/ethereum.elf

EXPOSE 5000

# Deterministic demo seed only. Do not use this for real funds.
ENV SPECULOS_SEED="glory promote mansion idle axis finger extra february uncover one trip resource lawn turtle enact monster seven myth punch hobby comfort wild raise skin"

ENTRYPOINT []
CMD ["sh", "-c", "python /speculos/speculos.py /apps/ethereum.elf --model nanosp --display headless --api-port ${PORT:-5000} --seed \"$SPECULOS_SEED\""]
