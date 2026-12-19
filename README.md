<p align="center">
  <a href="https://codz.com/developers">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/codz-com/codz-sdk/main/.github/assets/readme-dark.webp">
      <img src="https://raw.githubusercontent.com/codz-com/codz-sdk/main/.github/assets/readme-light.webp" width="880" alt="A model kit still on its frame: a left brace, the Codz mark and a right brace, with moulded labels reading codz-sdk and TS.">
    </picture>
  </a>
</p>

# `codz-sdk`

Official zero-dependency TypeScript/JavaScript client for the [Codz](https://codz.com) REST API.

## Usage

```ts
import { CodzClient } from "codz-sdk";

// Production (with an API key from https://codz.com/dashboard/api)
const codz = new CodzClient({ apiKey: process.env.CODZ_API_KEY });
const account = await codz.getAccount();
const { issues } = await codz.listIssues({ project: "COD", limit: 20 });

// Zero-auth stateless sandbox
const sandbox = new CodzClient({ sandbox: true });
const sample = await sandbox.listIssues();
```

## Documentation

- [Developer Portal](https://codz.com/developers)
- [OpenAPI 3.1 Spec](https://codz.com/openapi.json)
- [API & MCP Docs](https://codz.com/docs/account/api)
- [MCP Servers](https://github.com/codz-com/codz-mcp)
