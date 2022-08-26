# Shopee Translation Tool for Visual Studio Code

More detail please refer to [Document](https://confluence.shopee.io/display/SellerCenter/Transify+VSCode+Extension)

Transify is a translation tool. It allows developers to quickly query, create, organize translation directly in VSCode.

![](https://img.sp.mms.shopee.sg/sg-11134299-22080-wdqob67r1jgv67)

## 1 Installation

1. Install through VS Code extensions. Search for `Transify`.

2. Generate your own token from [transify](https://transify.sea.com/me).

3. Open VSCode Setting Configuration and set **transify.token** that generated from step 2.

```json
{
  "transify": {
    "token": "Token xxxxxxx",
  }
}
```

4. Create a file named 'module.json' under your project root dir and add resources and collections config.

```json
{
  "translator": {
    "resources": [996], // Use your own resource id 
    "collections": [123], // Use your own collection id
  }
}
```

5. Enjoy search and create transify key in VSCode.

## 2 Features

### 2.1 Quick Search

Support search transify keys by resource name and transify key.

### 2.2 Quick Add

#### 2.2.1 Add normal key

Support add key by input key and content.

#### 2.2.2 Add plural keys

Support add plural keys, Trasnfiy will auto add suffix for plural keys.

### 2.3 Sync to Goggle Sheet


![](https://img.sp.mms.shopee.sg/sg-11134299-22080-9yqo1u8o1jgvbd)


1. Create Credentials, [Using OAuth 2.0 to Access Google APIs](https://developers.google.com/identity/protocols/oauth2#basicsteps)

2. Download credentials token file.
![](https://img.sp.mms.shopee.sg/sg-11134299-22080-kwomr3zi2jgv3b)

3. Click "Yes" or run command "transify.google.configureCredentials" to configure Goggle Drive API token file

![](https://img.sp.mms.shopee.sg/sg-11134299-22080-5vxwjpcc2jgva6)

4. Open VSCode Setting Configuration and set **transify.spreadsheetId** of the spreadsheet that used to sync your transify keys.

```json
{
  "transify": {
    "spreadsheetId": "your spread id"
  }
}
```

## 3 Extension Settings

Update settings through the `contributes.configuration` extension point.

This extension contributes the following settings:

- `transify.token`: required, generate from [transify](https://transify.sea.com/me)
- `transify.keyPrefix`: optional, default key prefix used to search.
- `transify.spreadsheetId`: optional, spreadsheet id used to aync transify keys.

---
