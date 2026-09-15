# PlatFarm market-index

Plugin index for [PlatFarm](https://github.com/platfarmai/platfarm). `pctl market`
reads this repo (raw over HTTPS, or a local `file://` path) to discover and
install third-party plugins, digest-locked.

## Layout

```
catalog.yaml               # flat list for `pctl market search`
plugins/<id>/index.yaml    # all published versions of one plugin
```

## Publish (M1: manual PR)

1. Push your plugin image to a registry and get its digest:
   `docker buildx imagetools inspect <image>:<tag>` → `sha256:...`
2. Add/extend `plugins/<id>/index.yaml` with the new version (digest **required**).
3. Add the plugin to `catalog.yaml` if new.
4. Open a PR. Merge = published.

## Consume

```bash
pctl market search <keyword>
pctl market info <id>[@version]
pctl market install <id>[@version]     # writes plugin.yaml (image@digest) + runs the install gate
```

Index source: default `https://raw.githubusercontent.com/platfarmai/market-index/main`,
or `PF_MARKET_INDEX=file:///path/to/checkout` / `--index`.

cosign signature verification lands in M1.5.
