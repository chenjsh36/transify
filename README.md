# Shopee Translation Tool for Visual Studio Code

More detail please refer to [transify extension document](https://confluence.shopee.io/display/SellerCenter/Transify+VSCode+Extension)

Transify is a translation tool. It allows developers to quickly query, create, organize translation directly in VSCode.

![](https://img.sp.mms.shopee.sg/sg-11134299-22080-wdqob67r1jgv67)

## 1 Features

### 1.1 Quick Search

Support search transify filter by **language, resource ID, key name and content**.

### 1.2 Quick Add

#### 1.2.1 Add normal key

Support add key by input key and content.

#### 1.2.2 Add plural keys

Support add plural keys, Trasnfiy will auto add suffix for plural keys.

### 1.3 Sync to Goggle Sheet
Support sync to Google sheet after key added.

![](https://img.sp.mms.shopee.sg/sg-11134299-22080-9yqo1u8o1jgvbd)


## 2 Extension Settings

Update settings through the `contributes.configuration` extension point.

This extension contributes the following settings:

- `transify.token`: required, generate from [transify](https://transify.sea.com/me)
- `transify.keyPrefix`: optional, default key prefix used to search.
- `transify.spreadsheetId`: optional, spreadsheet id used to aync transify keys.

## Installation 

Pls follow this [doc](https://confluence.shopee.io/display/SellerCenter/Transify+VSCode+Extension#heading-3InstallationConfiguration%E5%AE%89%E8%A3%85%E9%85%8D%E7%BD%AE) to install.