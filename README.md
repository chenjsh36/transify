# Shopee Translation Tool for Visual Studio Code

Transify is a translation tool. It allows developers to quickly query, create, organize translation directly in VSCode.

## Installation

1. Install through VS Code extensions. Search for `Transify`.

2. Go to [transify](https://transify.sea.com/me) to generate your own token.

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

5. Click Transify icon to start fetch, create, generate transify keys.

## Features

### Quick Search

Support search transify keys by resource name and transify key.

![Search Transify keys](/docs/images/search_keys.jpg)

### Quick Add

#### Add normal key

Support add key by input key and content.
![Add normal keys](/docs/images/add_normal_keys.jpg)

#### Add plural keys

Support add plural keys, Trasnfiy will auto add suffix for plural keys.
![Add plural keys](/docs/images/add_plural_keys.jpg)

## Extension Settings

Update settings through the `contributes.configuration` extension point.

This extension contributes the following settings:

- `transify.token`: required, generate from [transify](https://transify.sea.com/me)

## Release Notes

### 0.0.1

1. Quick search
2. Quick add normal keys
3. Quick add plural keys

---
