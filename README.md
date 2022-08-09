# Shopee Translation Tool for Visual Studio Code

Transify is a translation tool. It allows developers to quickly query, create, organize translation directly in VSCode.

## Installation

1. Install through VS Code extensions. Search for `Transify`.

2. Visit [transify](https://transify.sea.com/me) to generate your own token.

3. Open VSCode Setting Configuration and set **transify.token** that generated from step 2. eg:

```json
{
  "transify": {
  "token": "Token xxxxxxx"
}
```

4. Create a file named 'module.json' under your project root dir and add resources and collections config. eg:

```json
{
  "translator": {
    "resources": [996],
    "collections": [123]
  }
}
```

## Features

### Quick Search

Support search transify keys by resource name and transify key.

### Quick Add

#### Add normal key

Support add key by input key and content.

#### Add plural keys

Support add plural keys, Trasnfiy will auto add suffix for plural keys.

## Extension Settings

Update settings through the `contributes.configuration` extension point.

This extension contributes the following settings:

- `transify.token`: required, generate from [transify](https://transify.sea.com/me)

---
