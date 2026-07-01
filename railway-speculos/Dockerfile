FROM alpine:3.20 AS ethereum-app

ARG ETHEREUM_APP_VERSION=1.22.1

RUN apk add --no-cache ca-certificates curl
RUN mkdir -p /apps \
  && curl -fL "https://github.com/LedgerHQ/app-ethereum/releases/download/${ETHEREUM_APP_VERSION}/app-${ETHEREUM_APP_VERSION}-nanos2.elf" \
    -o /apps/ethereum.elf

FROM ghcr.io/ledgerhq/speculos:latest

COPY --from=ethereum-app /apps/ethereum.elf /apps/ethereum.elf

EXPOSE 5000

CMD ["/apps/ethereum.elf", "--model", "nanosp", "--display", "headless", "--api-port", "5000"]
